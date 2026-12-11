/**
 * Gems: the Arena shop's currency (`data/cosmetics.ts`). They buy looks
 * only, never power. The API keeps every account's balance in a ledger (the
 * device never decides one), fed from three sources:
 *
 * - `GEM_PACKS`: bought with money through Stripe Checkout (card, Pix,
 *   Apple Pay, Google Pay, Link: whatever the account turns on and the buyer
 *   can use), always priced in reais (the account settles in reais), at the
 *   Brazilian price in Brazil and `intl` elsewhere, which Stripe's Adaptive
 *   Pricing shows each buyer in their own currency. A refund or a dispute
 *   takes the pack's gems back. An account buys at most `GEM_CHECKOUT.daily`
 *   of them a Brasília day, and a `once` pack (the welcome pack) once ever.
 *   (Packs bought through AbacatePay's Pix before 2026-11-20 still get their
 *   refunds and disputes from its webhooks.)
 * - `GEM_PATREON`: a member's first paid Patreon charge each Brasília month,
 *   by that pledge's active tier, worth more than the packs of the same price.
 * - `GEM_PLAY`: play the API saw on its own (a run's report, a relay's): the
 *   day's first long run, five such days in a week, and Arena matches, each
 *   with its own limit. Never from the device's word (missions, a save).
 */

/**
 * Gems a pack gives (`gems` + `bonus`) and what it costs, in cents of reais
 * (centavos): `brl` in Brazil, `intl` everywhere else. `usd` is the dollar
 * price `intl` was set from (`GEM_FX.brlPerUsd`, rounded to ,90), a
 * reference never charged. `once`: an account buys it once ever (the shop
 * shows it until then). Read a price through `packPrice`, which knows the day.
 */
export type GemPack = { gems: number; bonus: number; brl: number; intl: number; usd: number; once?: true }

/**
 * The packs, in the shop's order, at the prices from `GEM_PRICES_FROM` on.
 * Gems match the cosmetics' prices (`RARITY_PRICE`): the Bolsa buys one epic,
 * the Baú one legendary. The Tesouro costs barely more than the Baú before it
 * on purpose.
 */
export const GEM_PACKS = {
  welcome: { gems: 400, bonus: 0, brl: 490, intl: 1190, usd: 199, once: true },
  pouch: { gems: 200, bonus: 0, brl: 490, intl: 1190, usd: 199 },
  bag: { gems: 500, bonus: 50, brl: 1490, intl: 2990, usd: 499 },
  chest: { gems: 1000, bonus: 200, brl: 2790, intl: 4090, usd: 699 },
  hoard: { gems: 2000, bonus: 600, brl: 2990, intl: 4690, usd: 799 },
  vault: { gems: 5000, bonus: 2000, brl: 6990, intl: 11790, usd: 1999 },
} as const satisfies Record<string, GemPack>

export type GemPackId = keyof typeof GEM_PACKS

export const GEM_PACK_IDS = Object.keys(GEM_PACKS) as GemPackId[]

export const isGemPackId = (v: unknown): v is GemPackId => typeof v === 'string' && Object.hasOwn(GEM_PACKS, v)

export const packGems = (id: GemPackId) => GEM_PACKS[id].gems + GEM_PACKS[id].bonus

/** Whether an account buys pack `id` only once (`once`). */
export const oncePack = (id: GemPackId) => {
  const pack: GemPack = GEM_PACKS[id]
  return pack.once === true
}

/** A promotion's name, for its words (`gems.promo.names` in i18n). A new kind of date is a member here and a name in every language. */
export type GemPromoName = 'blackFriday' | 'christmas'

/**
 * A window of extra gems on the packs bought with money: `from` to `to`
 * (Brasília days, both included), `extra` percent more gems on every pack
 * (its `gems` and `bonus` together, rounded down), the `once` packs only
 * with `welcome` (the welcome pack already gives twice the Punhado for its
 * price). Prices never move: a promo only adds gems.
 */
export type GemPromo = { id: string; name: GemPromoName; from: string; to: string; extra: number; welcome?: true }

/** The promotions, in date order and never overlapping. Natal or any later date is one more entry. */
export const GEM_PROMOS = [
  { id: 'blackFriday2026', name: 'blackFriday', from: '2026-11-27', to: '2026-11-30', extra: 50 },
  // Natal 2026's second week through Christmas Day (`CHRISTMAS.phases` in `data/christmas.ts`).
  { id: 'christmas2026', name: 'christmas', from: '2026-12-19', to: '2026-12-25', extra: 40 },
] as const satisfies readonly GemPromo[]

/** The promotion running on Brasília `day` (`YYYY-MM-DD`), or null. */
export const promoOf = (day: string): GemPromo | null => GEM_PROMOS.find((p) => p.from <= day && day <= p.to) ?? null

/** Whether promotion `promo` adds gems to pack `id`. */
export const promoCovers = (promo: GemPromo | null, id: GemPackId): promo is GemPromo => promo !== null && (!oncePack(id) || promo.welcome === true)

/**
 * The gems pack `id` brings when its checkout opens on Brasília `day`: its
 * own (`packGems`) plus the promotion's share (`promoOf`). The API stores
 * this at the checkout (`gem_purchases.gems`), so a pack opened in the
 * window and paid after it brings what the Loja showed.
 */
export const packGemsOn = (id: GemPackId, day: string) => {
  const base = packGems(id)
  const promo = promoOf(day)
  return promoCovers(promo, id) ? base + Math.floor((base * promo.extra) / 100) : base
}

/** Which price a buyer pays: Brazil's (`brl`) or everyone else's (`intl`). Both are charged in reais. */
export type GemMarket = 'br' | 'intl'

export const isGemMarket = (v: unknown): v is GemMarket => v === 'br' || v === 'intl'

/** The Brasília day `GEM_PACKS`' prices start: Natal 2026's opening (`CHRISTMAS.from`), as its looks go on sale. */
export const GEM_PRICES_FROM = '2026-12-12'

/** What each pack costs before `GEM_PRICES_FROM` (the gems are the same). */
const PRICES_BEFORE: Record<GemPackId, Pick<GemPack, 'brl' | 'intl'>> = {
  welcome: { brl: 990, intl: 1190 },
  pouch: { brl: 990, intl: 1190 },
  bag: { brl: 2490, intl: 2990 },
  chest: { brl: 4990, intl: 5890 },
  hoard: { brl: 9990, intl: 11790 },
  vault: { brl: 24990, intl: 29490 },
}

/**
 * What pack `id` costs in `market` on Brasília `day` (`YYYY-MM-DD`), in
 * centavos. The API decides by its own clock as a checkout opens and stores
 * it (`gem_purchases.amount`), which is what the payment is held to, however
 * late it comes; the shop shows it by the device's.
 */
export const packPrice = (id: GemPackId, market: GemMarket, day: string) => (day < GEM_PRICES_FROM ? PRICES_BEFORE : GEM_PACKS)[id][market === 'br' ? 'brl' : 'intl']

/**
 * The checkout's brakes, per account: `daily` centavos of packs a Brasília
 * day (paid ones and pending ones count), and
 * `holdMinutes`, how long an unpaid checkout counts as pending: its Stripe
 * session's life (31 min, `stripe.ts`) plus a Pix's, once the buyer asked
 * for one at its end (30 min, `PIX_SECONDS`), so an unpaid one stops
 * counting only once it can't be paid.
 */
export const GEM_CHECKOUT = { daily: 30000, holdMinutes: 65 } as const

/**
 * The shop's approximate prices abroad: Stripe converts each checkout from
 * reais into the buyer's currency at its own rate (Adaptive Pricing), so the
 * shop only guesses with this table, a snapshot of 2026-11-20 (Stripe's own
 * BRL/USD of the week was 5.93; `perUsd` from the market's), and says the
 * final price shows at checkout. `whole`: written without cents.
 */
export const GEM_FX = {
  brlPerUsd: 5.9,
  perUsd: {
    usd: { rate: 1 },
    eur: { rate: 0.87 },
    gbp: { rate: 0.76 },
    chf: { rate: 0.8 },
    twd: { rate: 31, whole: true },
    hkd: { rate: 7.78 },
    cny: { rate: 7.1 },
    sgd: { rate: 1.3 },
    myr: { rate: 4.2 },
    mxn: { rate: 18.4 },
    cad: { rate: 1.4 },
    aud: { rate: 1.53 },
    clp: { rate: 940, whole: true },
    cop: { rate: 3900, whole: true },
    pen: { rate: 3.7 },
  },
} as const satisfies { brlPerUsd: number; perUsd: Record<string, { rate: number; whole?: true }> }

/** A currency the shop can guess a price in (`GEM_FX`). */
export type ShownCurrency = keyof typeof GEM_FX.perUsd

/**
 * Gems each paid Patreon charge brings, by the pledge's active tier
 * (`game/supporters.ts`): a pack two sizes up from the dollar reference's (US$ 5
 * the Baú's, US$ 10 the Tesouro's, US$ 20 the Cofre's, `PATREON_TIERS`).
 * Changing them, see `PATREON_TOP_UP` (`server/src/patreonTopUp.ts`): who was
 * credited the old amounts that month is only topped up by hand.
 */
export const GEM_PATREON = { supporter: 1200, gold: 2600, diamond: 7000 } as const

/**
 * Gems from playing, from what the API recorded itself (never the device's
 * word), each under its own ledger ref so a report that comes twice lands once:
 *
 * - `run`: the Brasília day's first run (solo, from its report; co-op, from
 *   the relay's, to the seats that stayed) that lasted `seconds` or more.
 * - `week`: once a Monday-to-Sunday week (Brasília) holds `days` such days.
 * - `arena`: a public Arena match played out (`match`, plus `win`), up to
 *   `daily` a Brasília day; private rooms give none (two accounts and bots
 *   could farm them). The cap counts Arena gems only.
 */
export const GEM_PLAY = {
  run: { gems: 15, seconds: 300 },
  week: { gems: 35, days: 5 },
  arena: { match: 5, win: 5, daily: 30 },
} as const
