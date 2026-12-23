import type { TransactionSql } from 'postgres'
import { CHRISTMAS } from '../../src/data/christmas'
import { GOAL_STAGES, STALL_FURNITURE, XMAS_ECONOMY } from '../../src/data/christmasEconomy'
import { isFurnitureId, type FurnitureId } from '../../src/data/furniture'
import { presentStanding, type PresentGoal } from '../../src/game/christmasGoal'
import { presentsLeft, spendPresents } from '../../src/game/christmasSave'
import { brasiliaDay, type DayKey } from '../../src/game/day'
import { parseSaveData, type Save } from '../../src/game/meta'
import { isRecord } from '../../src/game/parse'
import { stallOn } from '../../src/game/stalls'
import type { Sql } from './db'
import { rateLimiter } from './rateLimit'
import { sharedRead } from './sharedRead'

type Q = Sql | TransactionSql

/** How long a goal's sum is kept per instance: it reads every stored save (seconds at peak), and the bar needn't move faster. One sum runs at a time (`sharedRead`). */
export const GOAL_CACHE_MS = 120_000

/**
 * One count of every stored save summed (`data-><event>->><field>`), each
 * account counting up to `cap`, banned players' left out: what a community
 * goal counts (`game/communityGoal.ts`). A count only grows on a save
 * (`mergeSaves` keeps the larger one), so the sum does too, but for a ban or
 * a save reset.
 */
export const sumCapped = async (q: Q, event: string, field: string, cap: number) => {
  const [row] = await q<{ n: number }[]>`
    select coalesce(sum(least((s.data->${event}::text->>${field}::text)::float8, ${cap})), 0)::float8 as n
    from saves s join users u on u.id = s.user_id
    where u.banned_at is null and jsonb_typeof(s.data->${event}::text->${field}::text) = 'number'`
  return Math.floor(row?.n ?? 0)
}

/** The row of `community_goals` that keeps Natal 2026's highest sum. */
const NATAL = 'natal2026'

/**
 * What the API keeps of Natal's goal, as a push vouches for the stages' gifts
 * (`goalGiftsVouched`): the highest sum stored and the API's own day at
 * `now`. One row read; zero before any sum was stored.
 */
export const presentGoalKept = async (q: Q, now: Date): Promise<Pick<PresentGoal, 'presents' | 'day'>> => {
  const [row] = await q<{ total: string | number }[]>`select total from community_goals where goal = ${NATAL}`
  return { presents: Number(row?.total ?? 0), day: brasiliaDay(now) }
}

/** Why a piece of the stall's furniture didn't sell: not on its shelf (`unsold`), the stall isn't up (`closed`), no @handle (`profile`), no save stored (`nosave`), a `base` behind the stored revision (`stale`) or too few presents (`funds`). */
export type StallBuyError = 'unsold' | 'closed' | 'profile' | 'nosave' | 'stale' | 'funds'

export type StallBought = { ok: true; save: Save; revision: number; count: number } | { ok: false; error: StallBuyError }

/** `POST /christmas/stall/furniture`'s body (`{ id, base }`), or null. */
export const parseStallBuy = (v: unknown): { id: FurnitureId; base: number } | null =>
  isRecord(v) && isFurnitureId(v.id) && typeof v.base === 'number' && Number.isSafeInteger(v.base) && v.base >= 0 ? { id: v.id, base: v.base } : null

/** What the stall asks for a piece of furniture (`STALL_FURNITURE`), or null when it isn't on its shelf. */
export const stallFurniturePrice = (id: string) => STALL_FURNITURE.find((f) => f.id === id)?.presents ?? null

/** Writes per account: only a brake on a script (the presents are the real limit). */
const BUY_LIMIT = { n: 20, ms: 60_000 } as const

/**
 * Natal 2026's economy on the API (`game/christmasGoal.ts`): the Meta da
 * comunidade's sum and the stall's furniture.
 *
 * The goal: every account's presents summed (`sumCapped`, each up to
 * `XMAS_ECONOMY.goal.cap`), from the opening day on. The highest sum ever
 * seen is stored (`community_goals`), with the moment each stage was first
 * reached, so a stage never falls back; after the grace the stored sum is
 * answered as it stands. Its gifts are the game's own, made on the device
 * from this answer and vouched for on every push (`presentGoalKept`).
 */
export const presentGoalStore = (sql: Sql, now = () => new Date()) => {
  const buys = rateLimiter(BUY_LIMIT.n, BUY_LIMIT.ms)

  /** The day each stage was reached, as stored. */
  const reachedDays = async (): Promise<(DayKey | null)[]> => {
    const rows = await sql<{ stage: number; reached_at: Date }[]>`select stage, reached_at from community_goal_stages where goal = ${NATAL}`
    return Array.from({ length: GOAL_STAGES }, (_, i) => {
      const row = rows.find((r) => r.stage === i + 1)
      return row ? brasiliaDay(row.reached_at) : null
    })
  }

  /** Sums the presents now and stores the highest sum and the stages it newly reached. The sum kept. */
  const count = async () => {
    const sum = await sumCapped(sql, 'christmas', 'presents', XMAS_ECONOMY.goal.cap)
    const [row] = await sql<{ total: string | number }[]>`
      insert into community_goals (goal, total) values (${NATAL}, ${sum})
      on conflict (goal) do update set total = greatest(community_goals.total, excluded.total), updated_at = now()
      returning total`
    const total = Number(row?.total ?? sum)
    const stage = presentStanding(total).stage
    if (stage > 0) await sql`
      insert into community_goal_stages (goal, stage, reached_at) select ${NATAL}, s, ${now()} from generate_series(1, ${stage}) s
      on conflict (goal, stage) do nothing`
    return total
  }

  return {
    /**
     * `GET /present-goal`: the presents counted, the API's Brasília day and
     * the day each stage was reached. Nothing is counted before the opening
     * day; after the grace the stored sum stands. Kept `GOAL_CACHE_MS`, one
     * count at a time, the last answer served while the next is counted (`sharedRead`).
     */
    status: sharedRead(
      async (): Promise<PresentGoal> => {
        const day = brasiliaDay(now())
        const presents = day < CHRISTMAS.from ? 0 : day > CHRISTMAS.grace ? (await presentGoalKept(sql, now())).presents : await count()
        return { presents, day, reached: day < CHRISTMAS.from ? Array.from({ length: GOAL_STAGES }, () => null) : await reachedDays() }
      },
      GOAL_CACHE_MS,
      () => now().getTime(),
      'present goal',
    ),

    /** Whether `userId` may try a stall purchase now (`BUY_LIMIT`). */
    takeBuy: (userId: string) => buys.take([userId], now().getTime()),

    /**
     * `POST /christmas/stall/furniture`: one piece of `id` for `price`
     * presents, in one transaction behind the account's row lock: out of the
     * stored save's presents at revision `base` (into Natal's `spent`, so a
     * merge never refunds it), the new save stored at the next revision and
     * sent back for the device to keep, like a furniture bought with ₽
     * (`realm.buy`). Only while Delibird's stall is up.
     */
    buyFurniture: (userId: string, id: FurnitureId, price: number, base: number): Promise<StallBought> =>
      sql.begin(async (tx): Promise<StallBought> => {
        if (stallOn(brasiliaDay(now())) !== 'christmas') return { ok: false, error: 'closed' }
        const [user] = await tx<{ handle: string | null }[]>`select handle from users where id = ${userId} for update`
        if (!user?.handle) return { ok: false, error: 'profile' }
        const [row] = await tx<{ data: unknown; revision: number }[]>`select data, revision from saves where user_id = ${userId} for update`
        if (!row) return { ok: false, error: 'nosave' }
        if (base !== row.revision) return { ok: false, error: 'stale' }
        const save = parseSaveData(row.data)
        if (presentsLeft(save.christmas) < price) return { ok: false, error: 'funds' }
        const next = spendPresents(save, price)
        const revision = row.revision + 1
        await tx`insert into furniture_buys (user_id, furniture, pay, price) values (${userId}, ${id}, 'presents', ${price})`
        await tx`update saves set version = ${next.version}, revision = ${revision}, data = ${tx.json(next)}, updated_at = now() where user_id = ${userId}`
        const [owned] = await tx<{ count: number }[]>`
          insert into furniture_owned (user_id, furniture, source, count) values (${userId}, ${id}, 'buy', 1)
          on conflict (user_id, furniture, source) do update set count = furniture_owned.count + 1
          returning count`
        console.log(`natal 2026: ${userId} bought ${id} for ${price} presents`)
        return { ok: true, save: next, revision, count: owned?.count ?? 1 }
      }),
  }
}

export type PresentGoalStore = ReturnType<typeof presentGoalStore>
