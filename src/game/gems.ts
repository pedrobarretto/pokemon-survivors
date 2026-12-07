import { GEM_CHECKOUT, GEM_PLAY, oncePack, type GemMarket, type GemPackId } from '../data/gems'
import { COSMETICS, COSMETIC_SLOTS, cosmeticPrice, isCosmeticId, parseLook, withSkins, type Look, type CosmeticBase, type CosmeticId } from '../data/cosmetics'
import { bundleDef, type BundleId } from '../data/lookBundles'
import type { DayKey } from './day'
import type { Gift } from './gifts'
import { isRecord } from './parse'

/**
 * The gem shop's rules, shared by the API (`server/src/gems.ts`, which keeps
 * the ledger) and the game. Pure: no clock, no storage.
 */

/**
 * Why the ledger moved: a pack bought, a Patreon charge, an Arena match
 * (`play`), the day's first long run (`run`), five such days in a week
 * (`week`), a cosmetic bought, a refund or dispute taking a pack back, a
 * dispute won giving it back, a grant by hand, a piece of furniture bought
 * at the Poké Realm's carpentry (`furniture`).
 */
export const GEM_REASONS = ['pack', 'patreon', 'play', 'run', 'week', 'buy', 'refund', 'dispute', 'disputeWon', 'grant', 'furniture'] as const

export type GemReason = (typeof GEM_REASONS)[number]

export const isGemReason = (v: unknown): v is GemReason => typeof v === 'string' && (GEM_REASONS as readonly string[]).includes(v)

/**
 * `GET /gems`: the balance (negative after a refund of spent gems, which
 * blocks buying), what the account owns, what of it is locked while the
 * balance is negative (`locked`, `lockedCosmetics`: owned, not wearable), its
 * equipped look (without the locked) and the `once` packs it can't buy again
 * (`taken`: bought, or being paid).
 */
export type GemsStatus = { balance: number; owned: readonly CosmeticId[]; locked: readonly CosmeticId[]; look: Look; taken: readonly GemPackId[] }

/** One line of `GET /gems/ledger`: `amount` signed, `at` in ms. */
export type GemLedgerEntry = { amount: number; reason: GemReason; ref: string; at: number }

/**
 * `POST /gems/checkout`'s body: the pack, the price it's bought at
 * (`market`) and the game's language (`locale`), which picks the checkout
 * page's (Stripe's). Pages from before 2026-11-20 send `{ method, currency }`
 * instead, which the API still reads (`brl` as Brazil's price).
 */
export type GemCheckoutRequest = { pack: GemPackId; market: GemMarket; locale?: string }

/**
 * Why `POST /gems/checkout` turns a pack down before any payment opens:
 * `once`, a one-per-account pack the account bought (or is paying for); `cap`,
 * past the day's limit (`GEM_CHECKOUT.daily`); `market`, Brazil's price asked
 * for from another country (`marketAllowed`). All answer 409 with this as
 * `error`.
 */
export const CHECKOUT_REFUSALS = ['once', 'cap', 'market'] as const

export type GemCheckoutRefusal = (typeof CHECKOUT_REFUSALS)[number]

/**
 * Whether an account may open a checkout of `pack` at `amount` centavos, given
 * `spentToday` (centavos in its packs paid or pending this Brasília day) and
 * whether it holds the pack already (`taken`, for a `once` pack). Null when
 * it may.
 */
export const checkoutRefusal = (pack: GemPackId, amount: number, spentToday: number, taken: boolean): 'once' | 'cap' | null => {
  if (oncePack(pack) && taken) return 'once'
  return spentToday + amount > GEM_CHECKOUT.daily ? 'cap' : null
}

/**
 * Whether a buyer in `country` (two letters, as the API read it; null when it
 * can't tell) may pay `market`'s price: Brazil's only from Brazil, or from
 * nowhere it can name, so a country it can't read never stops a sale. The
 * other list is anyone's.
 */
export const marketAllowed = (market: GemMarket, country: string | null) => market !== 'br' || country === null || country === 'BR'

/** `POST /gems/buy`'s answer (`locked` as in `GemsStatus`: a buy leaves the balance at 0 or more, so none). */
export type GemBuyResponse = { balance: number; owned: readonly CosmeticId[]; locked: readonly CosmeticId[] }

/**
 * A pack's row on the API (`gem_purchases.state`): `open` until paid; `paid`
 * credited; `mismatch` paid a different amount or currency than its own row's
 * (the price stored as its checkout opened, never today's table), so held for support, never credited; `refunded` or `disputed` taken
 * back (a won dispute makes it `paid` again).
 */
export type PurchaseState = 'open' | 'paid' | 'mismatch' | 'refunded' | 'disputed'

/** Where a checkout's pack stands for its buyer: a held one (`mismatch`) still waits, as support settles it. */
export type GemPurchaseStatus = 'pending' | 'paid' | 'refunded' | 'disputed'

export const purchaseStatus = (state: PurchaseState): GemPurchaseStatus => (state === 'open' || state === 'mismatch' ? 'pending' : state)

export const isGemPurchaseStatus = (v: unknown): v is GemPurchaseStatus => v === 'pending' || v === 'paid' || v === 'refunded' || v === 'disputed'

/** `GET /gems/purchase/:ref`'s answer: where the account's pack stands, the gems it brings and the balance now. */
export type GemPurchaseResponse = { status: GemPurchaseStatus; gems: number; balance: number }

/**
 * The gems a run's report brought (`PUT /runs/:token` answers with them):
 * `earned` now (the day's first long run, the week's on its fifth day) and
 * the `balance` after. Absent when the report brought none.
 */
export type RunGems = { earned: number; balance: number }

/** A run report's `gems`, or null (none, or an API from before them). */
export const parseRunGems = (v: unknown): RunGems | null =>
  isRecord(v) && typeof v.earned === 'number' && typeof v.balance === 'number' && v.earned > 0 ? { earned: v.earned, balance: v.balance } : null

/** Whether a cosmetic is free: price 0 counts as owned by every account. */
export const isFree = (id: CosmeticId) => cosmeticPrice(id) === 0

/** Whether Brasília `day` is inside `id`'s days in the shop: from its drop day (`from`) through its last (`to`), where it has them. */
export const inSeason = (id: CosmeticId, day: DayKey) => {
  const { from, to }: CosmeticBase = COSMETICS[id]
  return (from === undefined || from <= day) && (to === undefined || day <= to)
}

/**
 * Whether `id` is on sale on Brasília `day`: it has a price above 0 and the
 * day is one of its days in the shop (`inSeason`).
 */
export const onSale = (id: CosmeticId, day: DayKey) => {
  const price = cosmeticPrice(id)
  return price !== null && price > 0 && inSeason(id, day)
}

/**
 * The look an account may wear: `raw` parsed (`parseLook`), keeping only
 * what it owns or what's free. Ids the catalog dropped are dropped too.
 */
export const wearableLook = (raw: unknown, owned: ReadonlySet<string>): Look => {
  const look = parseLook(raw)
  for (const slot of COSMETIC_SLOTS) {
    const id = look[slot]
    if (id !== undefined && !owned.has(id) && !isFree(id)) delete look[slot]
  }
  return withSkins(look, (look.skins ?? []).filter((id) => owned.has(id) || isFree(id)))
}

/**
 * What bundle `id` costs an account that owns `owned`: its price scaled by
 * the share of its items' own prices still missing (owning a 550 skin of a
 * 1200 bundle of three takes 400 off), rounded to 10 gems. So a bundle never
 * costs more than its missing items bought one by one, and a line's
 * Coleção das Estações comes out at exactly 400 (300 for a 2-stage line) less
 * per season owned. Null once it's all owned (the shop stops offering it).
 */
export const bundlePrice = (id: BundleId, owned: ReadonlySet<string>): number | null => {
  const { items, price } = bundleDef(id)
  const value = (ids: readonly CosmeticId[]) => ids.reduce((n, i) => n + (cosmeticPrice(i) ?? 0), 0)
  const missing = items.filter((i) => !owned.has(i))
  if (missing.length === 0) return null
  const full = value(items)
  return full <= 0 ? price : Math.round((price * value(missing)) / full / 10) * 10
}

/** The items of bundle `id` an account that owns `owned` would get from it. */
export const bundleMissing = (id: BundleId, owned: ReadonlySet<string>) => bundleDef(id).items.filter((i) => !owned.has(i))

/** The last Brasília day bundle `id` is on sale (a launch offer's, a season's pack's), or null when it stays. */
export const bundleLastDay = (id: BundleId): DayKey | null => bundleDef(id).to

/** Whether bundle `id` is on sale on Brasília `day`: from its first day (the skins', `SKIN_LAUNCH`) through its last, where it has one. */
export const bundleOnSale = (id: BundleId, day: DayKey) => {
  const { from, to } = bundleDef(id)
  return day >= from && (to === null || day <= to)
}

/**
 * The looks an account owns for the gifts it opened (`cosmetic` gifts, `game/gifts.ts`): of `given` (every gift the
 * API vouches for: the ones it sent and the game-made ones the save earned, `gameGiftsApplied`), those the save
 * applied (`applied`, its `gifts`) that bring a look the catalog has. The API grants them on every push
 * (`cosmetics_owned`, source `gift`), so an event's hat or title reaches the wardrobe as its present is opened,
 * and a guest's the first time the save goes up to an account.
 */
export const giftedLooks = (applied: readonly string[], given: readonly Pick<Gift, 'id' | 'content'>[]): CosmeticId[] => {
  const opened = new Set(applied)
  const out = new Set<CosmeticId>()
  for (const g of given) if (g.content.kind === 'cosmetic' && opened.has(g.id) && isCosmeticId(g.content.id)) out.add(g.content.id)
  return [...out].sort()
}

/** A cosmetic an account owns, as the API keeps it: bought with gems (`buy`) or given (`gift`), `at` ms. */
export type OwnedCosmetic = { id: CosmeticId; source: 'buy' | 'gift'; at: number }

/**
 * The owned cosmetics an account may not wear now: while its `balance` is
 * negative, those it bought with gems at or after `since` (ms), when the
 * earliest pack a refund or dispute took gems from was paid (null: none was).
 * So the gems a chargeback took back can't keep what they bought. Gifts and
 * free items never lock, nor anything bought before that pack; back at 0 or
 * more (a pack, play gems, a grant, a dispute won), nothing is locked.
 */
export const lockedCosmetics = (balance: number, owned: readonly OwnedCosmetic[], since: number | null): CosmeticId[] =>
  balance >= 0 || since === null
    ? []
    : owned
        .filter((c) => c.source === 'buy' && c.at >= since && !isFree(c.id))
        .map((c) => c.id)
        .sort()

/** Owned ids the catalog still has (rows outlive entries), in a stable order. */
export const knownOwned = (ids: readonly string[]): CosmeticId[] => ids.filter(isCosmeticId).sort()

/**
 * Gems an Arena match gives a player who played it out: `GEM_PLAY.arena.match`,
 * plus `.win` for a win, never past `.daily` with what `earnedToday` (the
 * Brasília day's Arena gems so far) already holds.
 */
export const playGems = (won: boolean, earnedToday: number) => {
  const { match, win, daily } = GEM_PLAY.arena
  return Math.max(0, Math.min(match + (won ? win : 0), daily - earnedToday))
}

/** Whether a run of `seconds` is long enough for the day's run gems (`GEM_PLAY.run`). */
export const runEarnsGems = (seconds: number) => seconds >= GEM_PLAY.run.seconds

/**
 * Gems a refund takes back from a pack of `gems` paid `amount` cents, once
 * `refunded` cents of it went back: in proportion, rounded up, so a full
 * refund takes the whole pack.
 */
export const refundedGems = (gems: number, amount: number, refunded: number) =>
  amount <= 0 ? gems : Math.min(gems, Math.ceil((gems * Math.min(refunded, amount)) / amount))
