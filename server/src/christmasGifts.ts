import type { TransactionSql } from 'postgres'
import { chaletPrize, isChaletBox, type ChaletBoxId, type ChaletPrize } from '../../src/data/chaletGifts'
import { openBlock, openedDeed, type ChaletBlock, type ChaletOpened, type ChaletState } from '../../src/game/chaletGifts'
import { brasiliaDay, msToNextDay, type DayKey } from '../../src/game/day'
import type { Gift, GiftReason } from '../../src/game/gifts'
import { isRecord } from '../../src/game/parse'
import type { Sql } from './db'
import { moveGems } from './gems'
import { sendGift } from './gifts'
import { rateLimiter } from './rateLimit'
import type { EarnDeeds } from './realmDeeds'

/**
 * Natal 2026's Chalé do Delibird, the API's side (`game/chaletGifts.ts` has
 * the rules, `data/chaletGifts.ts` what each box holds): the account's opened
 * boxes, and opening one. The day is Brasília's by this server's clock, never
 * the device's, so a wrong clock opens no other day's present. A box's prize
 * goes out in the same transaction: a Mystery Gift under a key of its own
 * (`chalet:<box>`, so it lands once), which the game applies to the save at
 * once (`landGifts`), gems on the account's ledger, or a piece of furniture
 * among the account's (`furniture_owned`, source `gift`). Then the Realm's
 * deed the box stands for (`openedDeed`), for Natal's Estampas.
 */

type Q = Sql | TransactionSql

/** Calls an account may make in a window: opening takes one a day, the rest is a client retrying. */
const LIMIT = { n: 30, ms: 60_000 } as const

/** Why the gift came, on its card in the gift box. */
const REASON: GiftReason = { kind: 'chalet' }

/** A `date` column as a day key, whichever way the driver brought it. */
const dayOf = (v: Date | string): DayKey => (typeof v === 'string' ? v.slice(0, 10) : v.toISOString().slice(0, 10))

/** `POST /christmas/open`'s body. */
export const parseChaletOpen = (v: unknown): { box: ChaletBoxId } | null => (isRecord(v) && isChaletBox(v.box) ? { box: v.box } : null)

/** What opening a box answers: the chalet after it, the gift to land (null for a prize that isn't one, or a gift sent before) and the gems it brought (`earned`, and the balance after); a piece of furniture brings neither (the game names it from the box). */
export type ChaletOpenedBox = { state: ChaletState; gift: Gift | null; gems: { earned: number; balance: number } | null }

export type ChaletRefusal = ChaletBlock

type Out = ({ ok: true } & ChaletOpenedBox) | { ok: false; error: ChaletRefusal }

export const chaletStore = (
  sql: Sql,
  deps: {
    now?: () => Date
    /**
     * A box was opened: the Realm's deed it stands for (`openedDeed`:
     * `natal:gift`, `natal:golden`) goes to the Estampas' pipeline
     * (`realm.earn`, `api.ts`) once the opening is committed, so a failure
     * there costs only the deed, never the present.
     */
    earn?: EarnDeeds
  } = {},
) => {
  const now = deps.now ?? (() => new Date())
  const limit = rateLimiter(LIMIT.n, LIMIT.ms)

  const openedOf = async (q: Q, userId: string): Promise<ChaletOpened[]> =>
    (await q<{ box: string; day: Date | string }[]>`select box, day from christmas_gifts where user_id = ${userId} order by opened_at`).flatMap((r) => (isChaletBox(r.box) ? [{ box: r.box, day: dayOf(r.day) }] : []))

  const stateOf = async (q: Q, userId: string, at: Date): Promise<ChaletState> => ({ day: brasiliaDay(at), opened: await openedOf(q, userId), nextMs: msToNextDay(at) })

  /** Sends a box's prize: the gift to land, the gems credited, or the piece of furniture given. */
  const grant = async (tx: TransactionSql, userId: string, box: ChaletBoxId, prize: ChaletPrize): Promise<Pick<ChaletOpenedBox, 'gift' | 'gems'>> => {
    const key = `chalet:${box}`
    switch (prize.kind) {
      case 'gift': {
        await sendGift(tx, userId, prize.content, REASON, key)
        const [g] = await tx<{ id: string }[]>`select id from gifts where user_id = ${userId} and key = ${key}`
        return { gift: g ? { id: g.id, content: prize.content, reason: REASON } : null, gems: null }
      }
      case 'gems': {
        const landed = await moveGems(tx, userId, prize.amount, 'grant', `${key}:${userId}`)
        const [u] = await tx<{ gems: number }[]>`select gems from users where id = ${userId}`
        return { gift: null, gems: { earned: landed ? prize.amount : 0, balance: u?.gems ?? 0 } }
      }
      case 'furniture': {
        // A box opens once (`christmas_gifts`' key), so this is one more piece, once.
        await tx`
          insert into furniture_owned (user_id, furniture, source, count) values (${userId}, ${prize.id}, 'gift', 1)
          on conflict (user_id, furniture, source) do update set count = furniture_owned.count + 1`
        return { gift: null, gems: null }
      }
    }
  }

  return {
    /** Whether `userId` may call now (a burst limit; counts the call). */
    take: (userId: string) => limit.take([userId], now().getTime()),

    /** `GET /christmas`: the day and the account's opened boxes. */
    state: (userId: string): Promise<ChaletState> => stateOf(sql, userId, now()),

    /**
     * `POST /christmas/open`: opens `box` if today allows it (`openBlock`,
     * with the account's row locked so two calls take turns) and sends what's inside.
     */
    open: async (userId: string, box: ChaletBoxId): Promise<Out> => {
      const out = await sql.begin(async (tx): Promise<Out> => {
        // A brand-new account opens its first present before anything else made its row.
        await tx`insert into users (id) values (${userId}) on conflict (id) do nothing`
        await tx`select id from users where id = ${userId} for update`
        const at = now()
        const day = brasiliaDay(at)
        const blocked = openBlock(box, await openedOf(tx, userId), day)
        if (blocked) return { ok: false, error: blocked }
        await tx`insert into christmas_gifts (user_id, box, day) values (${userId}, ${box}, ${day}::date)`
        const sent = await grant(tx, userId, box, chaletPrize(box))
        console.log(`chalet: ${userId} opened ${box} on ${day}`)
        return { ok: true, state: await stateOf(tx, userId, at), ...sent }
      })
      // From this opening only: a refused call (a repeat among them) counts nothing.
      if (out.ok) await deps.earn?.(userId, new Map([[openedDeed(box), 1]]))
      return out
    },
  }
}

export type ChaletStore = ReturnType<typeof chaletStore>
