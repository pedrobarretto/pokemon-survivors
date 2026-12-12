import type { TransactionSql } from 'postgres'
import { SEAL_DEADLINE, SNOM_GIFT, snomDue, snomOpen, type SupportFacts } from '../../src/game/christmasSupport'
import { brasiliaDay } from '../../src/game/day'
import { parseTier } from '../../src/game/supporters'
import type { Sql } from './db'
import { sendGift } from './gifts'

/** How often the job looks (and on boot): a patron who joins mid-event waits this long at most when no tier change tells of them. */
const EVERY_MS = 10 * 60_000

/**
 * Whether the user row aliased `alias` wears Natal 2026's snowflake seal, as
 * a SQL fragment: its Snom went out by the event's last day (`sealEarned`).
 * The gift's row is the record, so nothing else is stored, and a seal is
 * never taken back (a pledge that ends later keeps it).
 */
export const snowSeal = (q: Sql | TransactionSql, alias = 'u') =>
  q`exists (select 1 from gifts xg where xg.user_id = ${q(alias)}.id and xg.key = ${SNOM_GIFT.key} and xg.created_at < ${SEAL_DEADLINE}::timestamptz)`

/** An account with support on record (or Snom): what the API knows of its support (`SupportFacts`) and whether Snom went out to it. */
export type SupportRow = { id: string; handle: string | null; facts: SupportFacts; snom: boolean }

/**
 * Every account with a Patreon tier, an OG tier, a confirmed payment or
 * Snom (`SNOM_GIFT`), but those that already hold gift `without` (only
 * `userId` when given), with its `SupportFacts`: what `snomDue` and
 * `knitDue` judge. Nothing here decides who's due.
 */
export const supportRows = async (q: Sql | TransactionSql, without: string, userId: string | null = null): Promise<SupportRow[]> => {
  const rows = await q<{ id: string; handle: string | null; og_tier: string | null; patreon_tier: string | null; donated: Date | null; snom: boolean }[]>`
    select u.id, u.handle, u.og_tier, u.patreon_tier,
      (select min(d.paid_at) from donations d where d.user_id = u.id and d.paid_at is not null) as donated,
      exists (select 1 from gifts s where s.user_id = u.id and s.key = ${SNOM_GIFT.key}) as snom
    from users u
    where (u.patreon_tier is not null or u.og_tier is not null
        or u.id in (select d.user_id from donations d where d.user_id is not null and d.paid_at is not null)
        or u.id in (select s.user_id from gifts s where s.key = ${SNOM_GIFT.key}))
      and not exists (select 1 from gifts g where g.user_id = u.id and g.key = ${without})
      ${userId === null ? q`` : q`and u.id = ${userId}`}
    order by u.id`
  return rows.map((r) => ({ id: r.id, handle: r.handle, snom: r.snom, facts: { patreon: parseTier(r.patreon_tier), og: parseTier(r.og_tier), donated: r.donated?.toISOString() ?? null } }))
}

/**
 * Natal 2026's thank-you to the supporters (`game/christmasSupport.ts`):
 * from the opening through the grace, sends Snom (`SNOM_GIFT`) to every
 * account whose support earns it (`snomDue`: an active Patreon pledge, an OG
 * tier, or a payment confirmed by `CHRISTMAS.support.donatedBy`) and hasn't
 * got it. The API sends it, never the device, so it waits in the gift box of
 * a supporter who doesn't open the game during the event. The gift's key
 * keeps it to one per account, so every tick and every instance may run it;
 * one sent by the event's last day is also the account's snowflake seal
 * (`snowSeal`). Nothing is ever taken back.
 */
export const createChristmasSupport = (sql: Sql) => {
  /** Sends Snom to whoever is due at `now` (only `userId` when given). How many landed. */
  const settle = async (now = new Date(), userId: string | null = null) => {
    const day = brasiliaDay(now)
    if (!snomOpen(day)) return 0
    const due = (await supportRows(sql, SNOM_GIFT.key, userId)).filter((r) => snomDue(r.facts, day))
    if (due.length === 0) return 0
    return sql.begin(async (tx) => {
      let sent = 0
      for (const u of due) if (await sendGift(tx, u.id, SNOM_GIFT.content, SNOM_GIFT.reason, SNOM_GIFT.key)) sent++
      return sent
    })
  }

  const tick = async (now = new Date(), userId: string | null = null) => {
    try {
      const sent = await settle(now, userId)
      if (sent > 0) console.log(`natal 2026: Snom sent to ${sent} supporters`)
    } catch (err) {
      console.error('natal 2026 supporters failed', err)
    }
  }

  return {
    settle,
    tick,
    /** An account's tier just changed (a new patron): looks at it now instead of waiting for the next tick. */
    changed: (userId: string) => void tick(new Date(), userId),
    /** Runs `tick` now and every `EVERY_MS`, without keeping the process alive. */
    start: () => {
      void tick()
      setInterval(() => void tick(), EVERY_MS).unref()
    },
  }
}
