import type { TransactionSql } from 'postgres'
import { isSkinId, SKINS, type SkinId } from '../../src/data/skinCatalog'
import { EXTRA_SKIN, KNIT_GEMS, KNIT_GIFT, knitDue } from '../../src/game/christmasSupport'
import { brasiliaDay } from '../../src/game/day'
import { supportRows } from './christmasSupport'
import type { Sql } from './db'
import { moveGems } from './gems'
import { sendGift } from './gifts'

/**
 * Natal 2026's skins for the supporters, sent by hand (`supporterSkinsRun.ts`),
 * never by a boot, a job or a route:
 *
 * - the Charmander de Tricô (`KNIT_GIFT`) for everyone Snom's thank-you
 *   reaches (`knitDue`), or `KNIT_GEMS` for an account that already holds the
 *   skin (`holdsLook`): one or the other, once;
 * - one more skin, chosen by hand, for a given account (`EXTRA_SKIN`), once.
 *
 * Each account goes in a transaction of its own behind its row's lock (the
 * one the gem shop's `buy` takes), and everything is checked again under it,
 * so two runs at once, a run repeated or one cut short never send twice.
 */

type Q = Sql | TransactionSql

/** What an account gets from the Charmander de Tricô's send: the skin, or the gems for one it holds already. */
export type KnitPlan = { userId: string; handle: string | null; gives: 'skin' | 'gems' }

/**
 * Whether `userId` holds look `id` or has it coming: owned (`cosmetics_owned`,
 * bought or given), or carried by any of its presents, opened or still in the
 * box (an opened one becomes owned on the save's next push, `giftedLooks`).
 */
export const holdsLook = async (q: Q, userId: string, id: string) => {
  const [row] = await q<{ held: boolean }[]>`
    select exists (select 1 from cosmetics_owned where user_id = ${userId} and cosmetic = ${id})
      or exists (select 1 from gifts where user_id = ${userId} and kind = 'cosmetic' and payload->>'id' = ${id}) as held`
  return row?.held === true
}

/** Whether the Charmander de Tricô's send already reached `userId`: its skin or its gems. */
const knitSent = async (q: Q, userId: string) => {
  const [row] = await q<{ sent: boolean }[]>`
    select exists (select 1 from gifts where user_id = ${userId} and key = ${KNIT_GIFT.key})
      or exists (select 1 from gem_ledger where ref = ${KNIT_GEMS.ref(userId)}) as sent`
  return row?.sent === true
}

/**
 * Who the Charmander de Tricô's send reaches at `now` and with what, without
 * writing anything: the accounts `knitDue` names (Snom's, or due Snom on the
 * Brasília day) that it hasn't reached yet, sorted by id.
 */
export const dueKnits = async (sql: Sql, now = new Date()): Promise<KnitPlan[]> => {
  const day = brasiliaDay(now)
  const paid = new Set((await sql<{ user_id: string }[]>`select user_id from gem_ledger where ref like 'natal2026:knit:gems:%' and user_id is not null`).map((r) => r.user_id))
  const plans: KnitPlan[] = []
  for (const r of await supportRows(sql, KNIT_GIFT.key)) {
    if (paid.has(r.id) || !knitDue(r.facts, r.snom, day)) continue
    plans.push({ userId: r.id, handle: r.handle, gives: (await holdsLook(sql, r.id, KNIT_GIFT.content.id)) ? 'gems' : 'skin' })
  }
  return plans
}

/**
 * Sends the Charmander de Tricô (or its gems) to everyone `dueKnits` lists,
 * each account in its own transaction behind its row's lock, checking again
 * there whether it was reached and whether it holds the skin. What this run sent.
 */
export const sendKnits = async (sql: Sql, now = new Date()): Promise<KnitPlan[]> => {
  const sent: KnitPlan[] = []
  for (const due of await dueKnits(sql, now)) {
    const done = await sql.begin(async (tx): Promise<KnitPlan | null> => {
      await tx`select id from users where id = ${due.userId} for update`
      if (await knitSent(tx, due.userId)) return null
      if (await holdsLook(tx, due.userId, KNIT_GIFT.content.id)) {
        return (await moveGems(tx, due.userId, KNIT_GEMS.gems, 'grant', KNIT_GEMS.ref(due.userId))) ? { ...due, gives: 'gems' } : null
      }
      return (await sendGift(tx, due.userId, KNIT_GIFT.content, KNIT_GIFT.reason, KNIT_GIFT.key)) ? { ...due, gives: 'skin' } : null
    })
    if (done) sent.push(done)
  }
  return sent
}

/**
 * Why an extra skin can't go out: `account`, no account by that id or
 * handle; `skin`, not a skin the catalog has; `gift`, a skin never sold
 * (`price: null`: another present's, like the chalet's golden one); `owned`,
 * the account holds it or has it coming (`holdsLook`); `sent`, the account's
 * extra skin went out already, whichever it was.
 */
export type ExtraRefusal = 'account' | 'skin' | 'gift' | 'owned' | 'sent'

/** The extra skin that may go out: the account (by id) and its handle, and the skin. */
export type ExtraPlan = { userId: string; handle: string | null; skin: SkinId }

type ExtraCheck = ({ ok: true } & ExtraPlan) | { ok: false; error: ExtraRefusal }

/** Why the catalog refuses `id` as an extra skin (`ExtraRefusal`'s `skin` and `gift`), or null. */
export const extraSkinRefusal = (id: string): 'skin' | 'gift' | null => {
  if (!isSkinId(id)) return 'skin'
  return (SKINS[id] as { price?: number | null }).price === null ? 'gift' : null
}

/** The account `who` names: a user id, or a handle (with or without its @). */
const accountOf = async (q: Q, who: string) => {
  const handle = who.replace(/^@/, '').toLowerCase()
  const rows = await q<{ id: string; handle: string | null }[]>`select id, handle from users where id = ${who} or handle = ${handle} limit 2`
  return rows.length === 1 ? rows[0]! : null
}

/** Whether `skin` may go out to the account `who` names as its extra skin (`ExtraRefusal`), and to whom. Writes nothing. */
const checkExtra = async (q: Q, who: string, skin: string): Promise<ExtraCheck> => {
  const refused = extraSkinRefusal(skin)
  if (refused || !isSkinId(skin)) return { ok: false, error: refused ?? 'skin' }
  const account = await accountOf(q, who)
  if (!account) return { ok: false, error: 'account' }
  const [sent] = await q`select 1 from gifts where user_id = ${account.id} and key = ${EXTRA_SKIN.key}`
  if (sent) return { ok: false, error: 'sent' }
  if (await holdsLook(q, account.id, skin)) return { ok: false, error: 'owned' }
  return { ok: true, userId: account.id, handle: account.handle, skin }
}

/** Checks the extra skin `skin` for the account `who` names, without writing anything. */
export const planExtra = (sql: Sql, who: string, skin: string) => checkExtra(sql, who, skin)

/**
 * Sends `skin` to the account `who` names as its extra skin, if `checkExtra`
 * allows it, checked again behind the account's row lock, so a repeat, or two
 * at once, send one. What it sent, or why not.
 */
export const sendExtra = (sql: Sql, who: string, skin: string): Promise<ExtraCheck> =>
  sql.begin(async (tx) => {
    const first = await checkExtra(tx, who, skin)
    if (!first.ok) return first
    await tx`select id from users where id = ${first.userId} for update`
    const check = await checkExtra(tx, who, skin)
    if (!check.ok) return check
    const landed = await sendGift(tx, check.userId, { kind: 'cosmetic', id: check.skin }, EXTRA_SKIN.reason, EXTRA_SKIN.key)
    return landed ? check : ({ ok: false, error: 'sent' } as const)
  })

/** What `supporterSkinsRun.ts` was asked: the Charmander de Tricô's send, or one account's extra skin; `send` false only lists or checks. */
export type SkinCommand = { kind: 'knit'; send: boolean } | { kind: 'extra'; who: string; skin: string; send: boolean }

/**
 * Reads the command line: `knit [--send]` or `extra <account> <skin> [--send]`.
 * Anything else, an unknown flag or a missing argument included, is an error,
 * so a mistyped command sends nothing.
 */
export const parseSkinCommand = (args: readonly string[]): SkinCommand | { error: string } => {
  const flags = args.filter((a) => a.startsWith('-'))
  const words = args.filter((a) => !a.startsWith('-'))
  const send = flags.includes('--send')
  if (flags.some((f) => f !== '--send') || flags.length > 1) return { error: `unknown option: ${flags.join(' ')} (only --send)` }
  if (words[0] === 'knit' && words.length === 1) return { kind: 'knit', send }
  if (words[0] === 'extra' && words.length === 3) return { kind: 'extra', who: words[1]!, skin: words[2]!, send }
  return { error: 'usage: knit [--send] | extra <account id or @handle> <skin id> [--send]' }
}
