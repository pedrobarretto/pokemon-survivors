import type { TransactionSql } from 'postgres'
import { isCosmeticId, type Look, type CosmeticId } from '../../src/data/cosmetics'
import { GEM_CHECKOUT, GEM_PACK_IDS, GEM_PLAY, oncePack, type GemMarket, type GemPackId } from '../../src/data/gems'
import type { BundleId } from '../../src/data/lookBundles'
import {
  bundleMissing,
  bundlePrice,
  checkoutRefusal,
  knownOwned,
  lockedCosmetics,
  playGems,
  purchaseStatus,
  refundedGems,
  wearableLook,
  type GemBuyResponse,
  type GemCheckoutRefusal,
  type GemLedgerEntry,
  type GemPurchaseResponse,
  type GemReason,
  type GemsStatus,
  type PurchaseState,
  type RunGems,
} from '../../src/game/gems'
import { addDays, DAY_TIME_ZONE, weekStart, type DayKey } from '../../src/game/day'
import type { Sql } from './db'
import { textArray } from './pgArray'
import { rateLimiter } from './rateLimit'
import type { Revenue } from './revenue'

/**
 * Gems: every account's ledger, the packs bought with money, the cosmetics
 * bought with gems and the equipped Arena look. The rules (prices, the play
 * gems and their cap, the checkout's brakes, what a look keeps) are
 * `../src/game/gems.ts`; this file stores what they decide. Every credit and debit is a `gem_ledger` row with a unique
 * `ref` (`moveGems`), and `users.gems` moves with it in the same
 * transaction, so a webhook, a report or a click that comes twice lands once.
 */

type Q = Sql | TransactionSql

/**
 * Moves `userId`'s gems by `amount` (signed) under `ref`, once: a ref the
 * ledger already holds changes nothing. The account's row must exist.
 * Whether it landed.
 */
export const moveGems = async (tx: TransactionSql, userId: string, amount: number, reason: GemReason, ref: string, day: DayKey | null = null) => {
  if (amount === 0) return false
  const [row] = await tx<{ id: string }[]>`
    insert into gem_ledger (user_id, amount, reason, ref, day) values (${userId}, ${amount}, ${reason}, ${ref}, ${day})
    on conflict (ref) do nothing returning id`
  if (!row) return false
  await tx`update users set gems = gems + ${amount} where id = ${userId}`
  return true
}

/** `owned`: each cosmetic's id, source and `at` (ms); `since`: when the earliest pack a refund or dispute took gems from was paid (ms), or null. */
type StatusRow = { id: string; gems: number; arena_look: unknown; owned: { id: string; source: 'buy' | 'gift'; at: number }[]; since: number | null }

/** Each account's balance, owned cosmetics, stored look and what `lockedCosmetics` needs, by user id (absent: no row yet). */
const statusRows = (q: Q, userIds: readonly string[]) => q<StatusRow[]>`
  select u.id, u.gems, u.arena_look,
    coalesce((select json_agg(json_build_object('id', c.cosmetic, 'source', c.source, 'at', extract(epoch from c.at) * 1000)) from cosmetics_owned c where c.user_id = u.id), '[]') as owned,
    (select extract(epoch from min(p.paid_at)) * 1000 from gem_purchases p
      where p.user_id = u.id and p.taken_back > 0 and p.state in ('refunded', 'disputed'))::float8 as since
  from users u where u.id = any(${textArray(userIds)}::text[])`

/**
 * An account's gems as `GET /gems` answers them: the locked cosmetics
 * (`lockedCosmetics`) are owned but left out of the look, so nothing that
 * reads a look through here (the matchmaker's tickets, `POST /looks`) shows them.
 */
const toStatus = (r: StatusRow | undefined, taken: readonly GemPackId[] = []): GemsStatus => {
  const rows = (r?.owned ?? []).flatMap((c) => (isCosmeticId(c.id) ? [{ ...c, id: c.id }] : []))
  const owned = knownOwned(rows.map((c) => c.id))
  const balance = r?.gems ?? 0
  const locked = lockedCosmetics(balance, rows, r?.since ?? null)
  return { balance, owned, locked, look: wearableLook(r?.arena_look, wearable(owned, locked)), taken }
}

/** What of `owned` may be worn: all but the `locked`. */
const wearable = (owned: readonly string[], locked: readonly string[]) => new Set(owned.filter((id) => !locked.includes(id)))

/** The `once` packs (`GEM_PACKS`), which the checkout sells an account once. */
const ONCE_PACKS = GEM_PACK_IDS.filter(oncePack)

/**
 * Purchases that count against the checkout's brakes (`GEM_CHECKOUT`): paid
 * (or held for their amount, money taken) and pending, an unpaid one only for
 * `holdMinutes` after it opened (a checkout given up stops counting).
 * Refunded and disputed ones count for a `once` pack (`ever`): it isn't sold
 * again, so a refund can't be bought back, nor a chargeback repeated.
 */
const counting = (q: Q, ever: boolean) =>
  q`(state in ${q(ever ? ['paid', 'mismatch', 'refunded', 'disputed'] : ['paid', 'mismatch'])}
    or (state = 'open' and created_at > now() - make_interval(mins => ${GEM_CHECKOUT.holdMinutes})))`

/** The `once` packs `userId` bought, or is paying for (`counting`). */
const takenPacks = async (q: Q, userId: string): Promise<GemPackId[]> => {
  if (ONCE_PACKS.length === 0) return []
  const rows = await q<{ pack: string }[]>`
    select distinct pack from gem_purchases where user_id = ${userId} and pack in ${q(ONCE_PACKS)} and ${counting(q, true)}`
  return ONCE_PACKS.filter((p) => rows.some((r) => r.pack === p))
}

/**
 * The looks the accounts may wear, as the API vouches for them (stored and
 * read back through what each owns), by user id: the matchmaker's ticket
 * lookup sends them so queue matches show these instead of a client's word.
 */
export const vouchedLooks = async (q: Q, userIds: readonly string[]): Promise<Map<string, Look>> => {
  const rows = userIds.length > 0 ? await statusRows(q, userIds) : []
  return new Map(rows.map((r) => [r.id, toStatus(r).look] as const))
}

/**
 * Grants `userId` cosmetic `id` as a gift (one never sold, like an event's
 * skin, or a prize): owned from then on, no gems moved, never locked by a
 * refund. Once: whether this call is the one that granted it. The account's
 * row must exist.
 */
export const grantCosmetic = async (q: Q, userId: string, id: CosmeticId) => {
  const rows = await q`insert into cosmetics_owned (user_id, cosmetic, source) values (${userId}, ${id}, 'gift') on conflict do nothing returning 1`
  return rows.length > 0
}

/** One Arena seat that played its match out, for its play gems. */
export type PlaySeat = { userId: string; won: boolean }

/**
 * Credits each seat's play gems for public Arena match (`room`, `run`) ended
 * on Brasília `day` (`playGems`, capped per day by the day's play rows so
 * far; the caller leaves private rooms out). The
 * accounts' rows are locked in id order first, so two reports sharing a
 * player take turns and the cap holds.
 */
export const creditPlay = async (tx: TransactionSql, seats: readonly PlaySeat[], room: string, run: number, day: DayKey) => {
  const ids = [...new Set(seats.map((s) => s.userId))].sort()
  if (ids.length === 0) return
  await tx`select id from users where id = any(${textArray(ids)}::text[]) order by id for update`
  const earned = await tx<{ user_id: string; n: number }[]>`
    select user_id, sum(amount)::int as n from gem_ledger where reason = 'play' and day = ${day} and user_id = any(${textArray(ids)}::text[]) group by user_id`
  for (const s of seats) {
    const n = playGems(s.won, earned.find((e) => e.user_id === s.userId)?.n ?? 0)
    await moveGems(tx, s.userId, n, 'play', `play:${room}:${run}:${s.userId}`, day)
  }
}

/**
 * Credits the run gems (`GEM_PLAY.run`) to each of `userIds` for a long
 * enough run (`runEarnsGems`, the caller's check) recorded on Brasília
 * `day`: the day's first only (`run:<user>:<day>`), and, once its week
 * (Monday to Sunday) holds `GEM_PLAY.week.days` such days, the week's gems
 * (`week:<user>:<Monday>`). The accounts' rows must exist; they're locked in
 * id order, so two reports of one account take turns and the week counts right.
 * Returns the gems each account got now and its balance after, for those
 * that got any (a run's report answers with its own: `RunGems`).
 */
export const creditRun = async (tx: TransactionSql, userIds: readonly string[], day: DayKey): Promise<Map<string, RunGems>> => {
  const ids = [...new Set(userIds)].sort()
  const credited = new Map<string, RunGems>()
  if (ids.length === 0) return credited
  await tx`select id from users where id = any(${textArray(ids)}::text[]) order by id for update`
  const monday = weekStart(day)
  for (const id of ids) {
    if (!(await moveGems(tx, id, GEM_PLAY.run.gems, 'run', `run:${id}:${day}`, day))) continue
    const [week] = await tx<{ days: number }[]>`
      select count(distinct day)::int as days from gem_ledger where user_id = ${id} and reason = 'run' and day between ${monday} and ${addDays(monday, 6)}`
    const weekly = (week?.days ?? 0) >= GEM_PLAY.week.days && (await moveGems(tx, id, GEM_PLAY.week.gems, 'week', `week:${id}:${monday}`, day))
    const [u] = await tx<{ gems: number }[]>`select gems from users where id = ${id}`
    credited.set(id, { earned: GEM_PLAY.run.gems + (weekly ? GEM_PLAY.week.gems : 0), balance: u?.gems ?? 0 })
  }
  return credited
}

/** Which purchase a payment event is about: our ref (AbacatePay's `externalId`) or the provider's payment (Stripe's PaymentIntent). */
export type PurchaseKey = { ref: string } | { payment: string }

export type GemProvider = 'stripe' | 'abacatepay'

/**
 * What a payment webhook says about a gem pack (`stripeGems`, `abacateGems`
 * in `webhooks.ts`): paid (`amount` cents of `currency` charged, null when
 * the payload didn't say); refunded (`share`: `refunded` cents of `amount`
 * back so far, or `all` of it); disputed; or a dispute won back. `key` is
 * the event's ledger ref.
 */
export type GemEvent =
  | { kind: 'paid'; provider: GemProvider; ref: string; session: string | null; payment: string | null; amount: number | null; currency: string | null }
  | { kind: 'refund'; provider: GemProvider; purchase: PurchaseKey; share: { refunded: number; amount: number } | 'all'; key: string }
  | { kind: 'dispute'; provider: GemProvider; purchase: PurchaseKey; key: string }
  | { kind: 'disputeWon'; provider: GemProvider; purchase: PurchaseKey; dispute: string; key: string }

/** A checkout about to open: the pack, the price it's bought at (`market`; `amount` centavos, always reais) and who buys it. */
export type GemOrder = { ref: string; userId: string; pack: GemPackId; gems: number; provider: GemProvider; market: GemMarket; amount: number }

export type BuyOutcome = ({ ok: true } & GemBuyResponse) | { ok: false; error: 'gems' | 'owned' }

/** Ledger lines `GET /gems/ledger` shows. */
const LEDGER_PAGE = 50

/** Brakes for a script: checkouts per 10 minutes (each opens a session at the provider), buys and look changes per minute. */
const LIMITS = { checkout: { n: 6, ms: 600_000 }, buy: { n: 30, ms: 60_000 }, look: { n: 30, ms: 60_000 } } as const

/** A purchase as the webhooks read it: `user_id` null once its account was deleted (the row stays, for the payment's trail). */
type PurchaseRow = { ref: string; user_id: string | null; pack: GemPackId; gems: number; provider: string; currency: string; amount: number; taken_back: number; state: PurchaseState }

export const gemStore = (sql: Sql) => {
  const limits = {
    checkout: rateLimiter(LIMITS.checkout.n, LIMITS.checkout.ms),
    buy: rateLimiter(LIMITS.buy.n, LIMITS.buy.ms),
    look: rateLimiter(LIMITS.look.n, LIMITS.look.ms),
  }

  /** The purchase `key` names, of `provider`, locked for the rest of the transaction. */
  const lockPurchase = async (tx: TransactionSql, provider: GemProvider, key: PurchaseKey) => {
    const [p] = await tx<PurchaseRow[]>`
      select ref, user_id, pack, gems, provider, currency, amount, taken_back, state from gem_purchases
      where provider = ${provider} and ${'ref' in key ? tx`ref = ${key.ref}::uuid` : tx`payment = ${key.payment}`}
      for update`
    return p ?? null
  }

  /**
   * Takes up to `target` gems back from purchase `p` in all (what earlier
   * refunds and disputes took counts), under `ref`, and marks it refunded or
   * disputed. Only from a pack that was credited (`pack:<ref>`): one held
   * for its amount, or whose account is gone, has nothing to take.
   */
  const takeBack = async (tx: TransactionSql, p: PurchaseRow, target: number, reason: 'refund' | 'dispute', ref: string) => {
    const state = reason === 'refund' ? 'refunded' : 'disputed'
    await tx`update gem_purchases set state = ${state} where ref = ${p.ref}::uuid`
    const [credited] = await tx`select 1 from gem_ledger where ref = ${`pack:${p.ref}`}`
    const n = Math.min(p.gems, target) - p.taken_back
    if (!credited || !p.user_id || n <= 0 || !(await moveGems(tx, p.user_id, -n, reason, ref))) return
    await tx`update gem_purchases set taken_back = taken_back + ${n} where ref = ${p.ref}::uuid`
    console.log(`gems: ${reason} took ${n} back from ${p.user_id} (purchase ${p.ref})`)
  }

  return {
    /** `GET /gems`. */
    status: async (userId: string): Promise<GemsStatus> => {
      const [rows, taken] = await Promise.all([statusRows(sql, [userId]), takenPacks(sql, userId)])
      return toStatus(rows[0], taken)
    },

    /**
     * `GET /gems/purchase/:ref`: where the account's own pack `ref` stands
     * (`purchaseStatus`), the gems it brings and the balance now; null for a
     * ref that isn't a uuid, or isn't this account's.
     */
    purchase: async (userId: string, ref: string): Promise<GemPurchaseResponse | null> => {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(ref)) return null
      const [p] = await sql<{ gems: number; state: PurchaseState; balance: number }[]>`
        select p.gems, p.state, u.gems as balance from gem_purchases p join users u on u.id = p.user_id
        where p.ref = ${ref}::uuid and p.user_id = ${userId}`
      return p ? { status: purchaseStatus(p.state), gems: p.gems, balance: p.balance } : null
    },

    /** The looks a room's accounts may wear, co-op or Arena (`vouchedLooks`), for `POST /looks`. */
    looks: (userIds: readonly string[]) => vouchedLooks(sql, userIds),

    /** `GET /gems/ledger`: the account's latest lines, newest first. */
    ledger: async (userId: string): Promise<GemLedgerEntry[]> => {
      const rows = await sql<{ amount: number; reason: GemReason; ref: string; at: Date }[]>`
        select amount, reason, ref, at from gem_ledger where user_id = ${userId} order by id desc limit ${LEDGER_PAGE}`
      return rows.map((r) => ({ amount: r.amount, reason: r.reason, ref: r.ref, at: r.at.getTime() }))
    },

    /**
     * Buys cosmetic `id` for `price` gems: the debit and the ownership in one
     * transaction, behind the account's row lock, so a double click buys once
     * (the second sees it owned). `gems` when the balance is short (or
     * negative), `owned` when it's had already.
     */
    buy: (userId: string, id: CosmeticId, price: number): Promise<BuyOutcome> =>
      sql.begin(async (tx) => {
        await tx`insert into users (id) values (${userId}) on conflict (id) do nothing`
        const [u] = await tx<{ gems: number }[]>`select gems from users where id = ${userId} for update`
        const [had] = await tx`select 1 from cosmetics_owned where user_id = ${userId} and cosmetic = ${id}`
        if (had) return { ok: false, error: 'owned' } as const
        if ((u?.gems ?? 0) < price) return { ok: false, error: 'gems' } as const
        if (!(await moveGems(tx, userId, -price, 'buy', `buy:${userId}:${id}`))) return { ok: false, error: 'owned' } as const
        await tx`insert into cosmetics_owned (user_id, cosmetic, source) values (${userId}, ${id}, 'buy')`
        const { balance, owned, locked } = toStatus((await statusRows(tx, [userId]))[0])
        return { ok: true, balance, owned, locked } as const
      }),

    /**
     * Buys bundle `id` (`SKIN_BUNDLES`, `LOOK_BUNDLES`): the items the account lacks,
     * for what they cost it now (`bundlePrice`), in one transaction behind
     * the account's row lock, as `buy` does. The debit's ref names the items
     * it brings, so a double click lands once (the second finds them owned).
     * `owned` once it holds them all, `gems` when the balance is short.
     */
    buyBundle: (userId: string, id: BundleId): Promise<BuyOutcome> =>
      sql.begin(async (tx) => {
        await tx`insert into users (id) values (${userId}) on conflict (id) do nothing`
        const [u] = await tx<{ gems: number }[]>`select gems from users where id = ${userId} for update`
        const rows = await tx<{ cosmetic: string }[]>`select cosmetic from cosmetics_owned where user_id = ${userId}`
        const owned = new Set(rows.map((r) => r.cosmetic))
        const price = bundlePrice(id, owned)
        const missing = bundleMissing(id, owned)
        if (price === null || missing.length === 0) return { ok: false, error: 'owned' } as const
        if ((u?.gems ?? 0) < price) return { ok: false, error: 'gems' } as const
        if (!(await moveGems(tx, userId, -price, 'buy', `bundle:${userId}:${id}:${missing.join('+')}`))) return { ok: false, error: 'owned' } as const
        for (const item of missing) await tx`insert into cosmetics_owned (user_id, cosmetic, source) values (${userId}, ${item}, 'buy') on conflict do nothing`
        const { balance, owned: now, locked } = toStatus((await statusRows(tx, [userId]))[0])
        return { ok: true, balance, owned: now, locked } as const
      }),

        /** `PUT /gems/look`: stores the look the account may wear (`wearableLook`: owned, not locked) and returns it. */
    setLook: (userId: string, raw: unknown): Promise<Look> =>
      sql.begin(async (tx) => {
        await tx`insert into users (id) values (${userId}) on conflict (id) do nothing`
        const { owned, locked } = toStatus((await statusRows(tx, [userId]))[0])
        const look = wearableLook(raw, wearable(owned, locked))
        await tx`update users set arena_look = ${tx.json(look)} where id = ${userId}`
        return look
      }),

    /**
     * A checkout about to open: its purchase row, unpaid, unless the brakes
     * turn it down (`checkoutRefusal`): a `once` pack the account holds, or
     * past the Brasília day's limit in reais, paid and pending packs counted
     * (`counting`; dollar packs from before 2026-11-20 don't). Behind the account's row lock, so two
     * checkouts at once take turns. The refusal, or null once it's open.
     */
    open: (o: GemOrder): Promise<Exclude<GemCheckoutRefusal, 'market'> | null> =>
      sql.begin(async (tx) => {
        await tx`insert into users (id) values (${o.userId}) on conflict (id) do nothing`
        await tx`select id from users where id = ${o.userId} for update`
        const today = tx`(now() at time zone ${DAY_TIME_ZONE})::date`
        const [spent] = await tx<{ cents: number }[]>`
          select coalesce(sum(amount), 0)::int as cents from gem_purchases
          where user_id = ${o.userId} and currency = 'brl' and (created_at at time zone ${DAY_TIME_ZONE})::date = ${today} and ${counting(tx, false)}`
        const taken = oncePack(o.pack) && (await takenPacks(tx, o.userId)).includes(o.pack)
        const refusal = checkoutRefusal(o.pack, o.amount, spent?.cents ?? 0, taken)
        if (refusal) return refusal
        await tx`
          insert into gem_purchases (ref, user_id, pack, gems, provider, currency, amount)
          values (${o.ref}::uuid, ${o.userId}, ${o.pack}, ${o.gems}, ${o.provider}, 'brl', ${o.amount})`
        return null
      }),

    /** The provider's session for purchase `ref` (Stripe's Checkout Session), once it's made. */
    opened: async (ref: string, session: string) => {
      await sql`update gem_purchases set session = ${session} where ref = ${ref}::uuid`
    },

    /**
     * A payment webhook's word on a pack (`GemEvent`): paid credits the pack
     * (`pack:<ref>`) when it charged exactly the price its row stored as the
     * checkout opened (whatever the table, the day or a promotion say by then), else holds it
     * (`state` `mismatch`, logged, for support); a refund takes back its share
     * of the gems (`refundedGems`, all of them for `all`), a dispute the whole
     * pack, each counting what earlier ones took; a dispute won gives back
     * what that dispute took. Events about payments that aren't gem packs (a
     * donation's refund) change nothing, nor does anything about a pack whose
     * account was deleted but its row's state. The pack's payment when this
     * event is the one that credited it (`Revenue`), else null.
     */
    event: (e: GemEvent): Promise<Revenue | null> =>
      sql.begin(async (tx) => {
        const p = await lockPurchase(tx, e.provider, e.kind === 'paid' ? { ref: e.ref } : e.purchase)
        if (!p) {
          if (e.kind === 'paid') console.warn(`gems: ${e.provider} paid an unknown purchase ${e.ref}`)
          return null
        }
        if (e.kind === 'paid') {
          const exact = e.amount === p.amount && e.currency === p.currency
          // A pack already settled (a retried webhook, or one refunded since) keeps its state.
          const state = p.state !== 'open' ? p.state : exact ? 'paid' : 'mismatch'
          await tx`
            update gem_purchases set paid_at = coalesce(paid_at, now()), session = coalesce(session, ${e.session}), payment = coalesce(payment, ${e.payment}),
              paid_amount = coalesce(paid_amount, ${e.amount}), paid_currency = coalesce(paid_currency, ${e.currency}), state = ${state}
            where ref = ${p.ref}::uuid`
          if (!exact) {
            console.warn(`gems: ${e.provider} purchase ${p.ref} charged ${e.amount ?? '?'} ${e.currency ?? '?'}, not ${p.amount} ${p.currency}: held`)
            return null
          }
          // Refunded or disputed before this word came: nothing to credit.
          if (state !== 'paid') return null
          if (!p.user_id) {
            console.warn(`gems: purchase ${p.ref} paid for a deleted account`)
            return null
          }
          // A retried webhook finds the pack credited already: no second payment.
          if (!(await moveGems(tx, p.user_id, p.gems, 'pack', `pack:${p.ref}`))) return null
          console.log(`gems: pack ${p.ref} paid, ${p.gems} to ${p.user_id}`)
          return { source: 'gems', provider: e.provider, amount: p.amount, currency: p.currency, pack: p.pack, userId: p.user_id, ref: p.ref }
        } else if (e.kind === 'refund') {
          await takeBack(tx, p, e.share === 'all' ? p.gems : refundedGems(p.gems, e.share.amount, e.share.refunded), 'refund', e.key)
        } else if (e.kind === 'dispute') {
          await takeBack(tx, p, p.gems, 'dispute', e.key)
        } else {
          const [taken] = await tx<{ amount: number }[]>`select amount from gem_ledger where ref = ${e.dispute}`
          const n = taken ? -taken.amount : 0
          if (!p.user_id || n <= 0 || !(await moveGems(tx, p.user_id, n, 'disputeWon', e.key))) return null
          await tx`update gem_purchases set taken_back = taken_back - ${n}, state = 'paid' where ref = ${p.ref}::uuid`
        }
        return null
      }),

    /** Counts a checkout against the account's limit; false past it. */
    takeCheckout: (userId: string, now = Date.now()) => limits.checkout.take([userId], now),
    /** Counts a buy against the account's limit; false past it. */
    takeBuy: (userId: string, now = Date.now()) => limits.buy.take([userId], now),
    /** Counts a look change against the account's limit; false past it. */
    takeLook: (userId: string, now = Date.now()) => limits.look.take([userId], now),
  }
}

export type GemStore = ReturnType<typeof gemStore>
