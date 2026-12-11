import { GEM_PATREON } from '../../src/data/gems'
import type { SupporterTier } from '../../src/game/supporters'
import type { Sql } from './db'
import { moveGems } from './gems'
import { patreonGemsRef } from './webhooks'

/**
 * Natal 2026 raised `GEM_PATREON`: the patrons whose December gems had
 * already landed at the old amounts (`was`) get the difference, once per
 * account. Nothing calls this but `patreonTopUpRun.ts`, run by hand: never
 * a boot, a migration or a webhook.
 */
export const PATREON_TOP_UP = { month: '2026-12', was: { supporter: 550, gold: 1200, diamond: 2600 } } as const satisfies { month: string; was: Record<SupporterTier, number> }

/** The ledger ref of `userId`'s top-up, unique like every ref: what keeps it to one per account. */
export const topUpRef = (userId: string) => `patreon-topup:${PATREON_TOP_UP.month}:${userId}`

/** An account's top-up: the month's gems it got (`got`), the tier they were, and what's missing (`gems`). */
export type TopUp = { userId: string; tier: SupporterTier; got: number; gems: number }

/** The tier whose old monthly gems were `got`, or null. */
const oldTier = (got: number) => (Object.keys(PATREON_TOP_UP.was) as SupporterTier[]).find((tier) => PATREON_TOP_UP.was[tier] === got) ?? null

/**
 * The top-ups due now: the accounts the ledger credited the month's Patreon
 * gems (`patreon-gems:<member>:<month>`) for a charge recorded at the old
 * amounts (`donations.gems_tier` null, the same gems), and not topped up yet.
 * A charge recorded since already brought the new ones, so it never shows
 * here. An account credited for two patrons gets the bigger one's.
 */
export const dueTopUps = async (sql: Sql): Promise<TopUp[]> => {
  const charges = await sql<{ ref: string; gems: number }[]>`
    select ref, gems from donations where provider = 'patreon' and gems is not null and gems_tier is null`
  const old = new Map<string, Set<number>>()
  for (const c of charges) {
    const ref = patreonGemsRef(c.ref)
    if (ref?.endsWith(`:${PATREON_TOP_UP.month}`)) old.set(ref, (old.get(ref) ?? new Set()).add(c.gems))
  }
  const credits = await sql<{ user_id: string; ref: string; amount: number }[]>`
    select l.user_id, l.ref, l.amount from gem_ledger l
    where l.reason = 'patreon' and l.user_id is not null and l.ref = any(${[...old.keys()]}::text[])
      and not exists (select 1 from gem_ledger t where t.ref = ${`patreon-topup:${PATREON_TOP_UP.month}:`} || l.user_id)`
  const due = new Map<string, TopUp>()
  for (const c of credits) {
    const tier = old.get(c.ref)?.has(c.amount) ? oldTier(c.amount) : null
    const gems = tier ? GEM_PATREON[tier] - c.amount : 0
    if (tier && gems > (due.get(c.user_id)?.gems ?? 0)) due.set(c.user_id, { userId: c.user_id, tier, got: c.amount, gems })
  }
  return [...due.values()].sort((a, b) => a.userId.localeCompare(b.userId))
}

/**
 * Pays the top-ups due (`dueTopUps`), each in its own transaction under its
 * account's ref, so a run repeated, cut short or beside another pays nobody
 * twice. The ones this run paid.
 */
export const payTopUps = async (sql: Sql): Promise<TopUp[]> => {
  const paid: TopUp[] = []
  for (const due of await dueTopUps(sql)) {
    if (await sql.begin((tx) => moveGems(tx, due.userId, due.gems, 'patreon', topUpRef(due.userId)))) paid.push(due)
  }
  return paid
}
