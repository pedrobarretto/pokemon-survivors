import { accountState, accountsEnabled, accountUserId, API_URL, onAccountChange, onGiftLanded } from './account'
import { track } from './analytics'
import { apiCall } from './api'
import { equip, ownedOnly, sameLook } from './arena/gemShop'
import { COSMETICS, COSMETIC_IDS, COSMETIC_SLOTS, cosmeticPrice, isCosmeticId, parseLook, slotOf, type Look, type CosmeticId } from './data/cosmetics'
import { isGemPackId, oncePack, packGems, packGemsOn, promoOf, type GemMarket, type GemPackId, type GemPromo } from './data/gems'
import { brasiliaDay, dayNumber, msToNextDay, type DayKey } from './game/day'
import { today } from './ui/save'
import { bundleMissing, bundlePrice, CHECKOUT_REFUSALS, isGemPurchaseStatus, isGemReason, type GemBuyResponse, type GemCheckoutRefusal, type GemCheckoutRequest, type GemLedgerEntry, type GemPurchaseResponse, type GemsStatus, type RunGems } from './game/gems'
import { locale } from './i18n'
import { isRecord } from './game/parse'
import { setLocalLook } from './render/looks'
import type { WireLook } from './net/protocol'
import type { BundleId } from './data/lookBundles'

/**
 * The Arena's gem shop through the API (`server/`): the balance, what the
 * account owns and its equipped look (`GET /gems`), a pack's checkout
 * (`POST /gems/checkout`, then Stripe Checkout, back on `/?gems=<ref>`, which
 * polls `GET /gems/purchase/<ref>`, or on `/?gems=<ref>&cancel=<pack>` when
 * the buyer gave up),
 * a cosmetic bought (`POST /gems/buy`), the look saved (`PUT /gems/look`)
 * and the receipts (`GET /gems/ledger`). The shop needs an account; nothing
 * here ever blocks a guest's game: every call fails soft.
 *
 * The device mirrors the account's last answer and look (`ps:gems`, by
 * account), so the gem chip has a number and the look rides into matches
 * offline; a look changed offline waits there (`pending`) and goes up with
 * the next answer.
 *
 * `ps.gems('fake')` makes every call answer made-up data (and the shop act
 * as signed in), a checkout included: it comes back in the page, no money
 * moving (`fakeGems`, `stageCheckout`), or is turned down as the API would
 * (`stageRefusal`).
 */

/** The shop reads gems from the API: a build with one. */
export const gemsEnabled = Boolean(API_URL)

/* ---------------- Fakes ---------------- */

/** `landing`: the staged checkout's pack, landing at `at` (null: never) and whether it did. `refusal`: what every checkout answers instead (null: none). */
type Fake = { status: GemsStatus; landing: { ref: string; gems: number; at: number | null; landed: boolean } | null; ledger: GemLedgerEntry[]; refusal: GemCheckoutRefusal | null }

let fake: Fake | null = null

const fakeStatus = (balance: number): GemsStatus => {
  const owned = COSMETIC_IDS.filter((_, i) => i % 3 === 1)
  return { balance, owned, locked: [], look: owned.reduce<Look>(equip, {}), taken: [] }
}

/** Dev: every call answers made-up data, starting at `balance` gems with a third of the catalog owned (on), or the API again (off). */
export const fakeGems = (on: boolean, balance = 1250) => {
  const day = 86_400_000
  const ledger: GemLedgerEntry[] = [
    { amount: 35, reason: 'week', ref: 'week', at: Date.now() - day / 2 },
    { amount: 15, reason: 'run', ref: 'run', at: Date.now() - day / 2 },
    { amount: 550, reason: 'pack', ref: 'bag', at: Date.now() - day },
  ]
  fake = on ? { status: fakeStatus(balance), landing: null, ledger, refusal: null } : null
  notify()
}

export const gemsFaked = () => fake !== null

/**
 * Dev, faking: sets the balance, owns `ids` (the whole catalog without them),
 * or locks `lock` (owned with it, the balance made negative, as a refund of
 * spent gems leaves it: `lockedCosmetics`; `[]` unlocks, the balance back to 0).
 */
export const stageGems = (patch: { balance?: number; own?: readonly CosmeticId[] | 'all'; lock?: readonly CosmeticId[] }) => {
  if (!fake) fakeGems(true)
  const f = fake!
  const lock = patch.lock ?? []
  const owned = patch.own === 'all' ? COSMETIC_IDS : [...new Set([...f.status.owned, ...(patch.own ?? []), ...lock])]
  const locked = patch.lock === undefined ? f.status.locked : lock.length > 0 ? [...new Set([...f.status.locked, ...lock])] : []
  const debt = locked.reduce((n, id) => n + (cosmeticPrice(id) ?? 0), 0)
  const balance = patch.balance ?? (patch.lock === undefined ? f.status.balance : locked.length > 0 ? Math.min(f.status.balance, -debt) : Math.max(0, f.status.balance))
  const status = { ...f.status, balance, owned, locked: balance < 0 ? locked : [] }
  // As the API answers it: the look leaves the locked out.
  f.status = { ...status, look: ownedOnly(status.look, wearableSet(status)) }
  remember(f.status)
}

/** Dev, faking: the wardrobe holds exactly `ids` (the look keeps what's still owned), to stage a shop as an account with those sees it. */
export const stageWardrobe = (ids: readonly CosmeticId[]) => {
  if (!fake) fakeGems(true)
  const status = { ...fake!.status, owned: [...ids], locked: [] }
  fake!.status = { ...status, look: ownedOnly(status.look, wearableSet(status)) }
  remember(fake!.status)
}

/** Dev, faking: a run's report brought `n` gems (the results' gem line, `ps.gems('run', n)`): they land as the API's would. */
export const stageRunGems = (n: number): RunGems | null => {
  if (!fake) return null
  fake.status = { ...fake.status, balance: fake.status.balance + n }
  fake.ledger.unshift({ amount: n, reason: 'run', ref: 'dev', at: Date.now() })
  notify()
  return { earned: n, balance: fake.status.balance }
}

/** Dev, faking: every checkout is turned down for `refusal` (null: none again). */
export const stageRefusal = (refusal: GemCheckoutRefusal | null) => {
  if (!fake) fakeGems(true)
  fake!.refusal = refusal
}

/**
 * Dev, faking: a checkout of `pack` came back. Its gems land a moment after
 * the return (`never`: they don't, the wait runs out). Returns the `?gems=`
 * ref the return screen reads.
 */
export const stageCheckout = (pack: GemPackId | 'never') => {
  if (!fake) fakeGems(true)
  const ref = `dev-${pack}`
  fake!.landing = { ref, gems: pack === 'never' ? packGems('pouch') : packGemsOn(pack, promoDay()), at: pack === 'never' ? null : Date.now() + 2500, landed: false }
  return ref
}

/** Faking: the staged pack lands once its time came (as the webhook would). */
const landFake = (f: Fake) => {
  const land = f.landing
  if (!land || land.landed || land.at === null || Date.now() < land.at) return
  land.landed = true
  const pack = land.ref.slice('dev-'.length)
  const taken = isGemPackId(pack) && oncePack(pack) ? [...f.status.taken, pack] : f.status.taken
  f.status = { ...f.status, balance: f.status.balance + land.gems, taken }
  f.ledger.unshift({ amount: land.gems, reason: 'pack', ref: 'dev', at: Date.now() })
}

/* ---------------- Promotions ---------------- */

/** The day `ps.gems('promo', day)` holds the promotions on, or null: today's. */
let promoDayHeld: DayKey | null = null

/** Dev: shows the gem promotions (`GEM_PROMOS`) as on Brasília `day` until a reload; null goes back to today. */
export const holdPromoDay = (day: DayKey | null) => {
  promoDayHeld = day
  notify()
}

/** The Brasília day the shop's prices (`packPrice`) and promotions follow (the missions' clock, `today`, or the held one). The API decides by its own clock as a checkout opens. */
export const promoDay = (): DayKey => promoDayHeld ?? brasiliaDay(today())

/** The promotion on show now, or null. */
export const livePromo = (): GemPromo | null => promoOf(promoDay())

/** What's left of `promo`: whole days and hours to the midnight in Brasília after its last day. */
export const promoLeft = (promo: GemPromo, now = new Date()) => {
  const hours = Math.max(0, Math.floor((msToNextDay(now) + (dayNumber(promo.to) - dayNumber(promoDay())) * 86_400_000) / 3_600_000))
  return { days: Math.floor(hours / 24), hours: hours % 24 }
}

/* ---------------- The device's mirror ---------------- */

const MIRROR_KEY = 'ps:gems'

/** What the device keeps, by account: the last answer, and whether `look` is a change the API hasn't taken yet. */
type Mirror = { user: string; status: GemsStatus; pending: boolean }

const parseStatus = (v: unknown): GemsStatus | null => {
  if (!isRecord(v) || typeof v.balance !== 'number' || !Number.isFinite(v.balance) || !Array.isArray(v.owned)) return null
  // An API from before `taken` (or `locked`) sends none: every pack shows, nothing locks.
  const list = (u: unknown) => (Array.isArray(u) ? u.filter(isCosmeticId) : [])
  return { balance: v.balance, owned: list(v.owned), locked: list(v.locked), look: parseLook(v.look), taken: Array.isArray(v.taken) ? v.taken.filter(isGemPackId) : [] }
}

const readMirror = (): Mirror | null => {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(MIRROR_KEY) ?? 'null')
    if (!isRecord(raw) || typeof raw.user !== 'string') return null
    const status = parseStatus(raw.status)
    return status ? { user: raw.user, status, pending: raw.pending === true } : null
  } catch {
    return null
  }
}

const writeMirror = (m: Mirror) => {
  try {
    localStorage.setItem(MIRROR_KEY, JSON.stringify(m))
  } catch {
    // Storage blocked: the look lasts this page.
  }
}

let mirror: Mirror | null = readMirror()

const listeners = new Set<(s: GemsStatus | null) => void>()

/** Tells the listeners, and keeps the hub's own look (`localLook`: its profile shows the title) on what the account wears. */
const notify = () => {
  const s = knownGems()
  setLocalLook(s ? ownedOnly(s.look, wearableSet(s)) : {})
  for (const fn of listeners) fn(s)
}

/** Calls `fn` with the account's gems whenever they change (a fetch, a buy, a look). Returns the unsubscribe. */
export const onGems = (fn: (s: GemsStatus | null) => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

/** Whether the shop is open to this player: signed in (or faking it). */
export const gemsSignedIn = () => fake !== null || (accountsEnabled && accountState().kind === 'signedIn')

/** The account's gems as last known (the API's last answer, or the device's mirror of it), or null: a guest, another account's mirror, never asked. */
export const knownGems = (): GemsStatus | null => {
  if (fake) return fake.status
  if (!gemsSignedIn()) return null
  const user = accountUserId()
  return mirror && mirror.user === user ? mirror.status : null
}

const remember = (status: GemsStatus, pending = false) => {
  if (!fake) {
    const user = accountUserId()
    if (user) writeMirror((mirror = { user, status, pending }))
  }
  notify()
}

/** Free cosmetics (price 0) every account owns, as the API counts them. */
const FREE = COSMETIC_IDS.filter((id) => cosmeticPrice(id) === 0)

/** What the player owns, the free ones included. */
export const ownedSet = (s: GemsStatus | null): ReadonlySet<CosmeticId> => new Set([...(s?.owned ?? []), ...FREE])

/** What the player may wear: what it owns but the locked (`GemsStatus.locked`, while the balance is negative). */
export const wearableSet = (s: GemsStatus | null): ReadonlySet<CosmeticId> => {
  const locked = new Set(s?.locked ?? [])
  return new Set([...ownedSet(s)].filter((id) => !locked.has(id)))
}

/**
 * The look this player brings into an Arena match (its loadout's `look`):
 * the account's, owned items only and none locked; nothing for a guest. Only this screen
 * draws it: everyone else sees the look the API vouched for (the relay asks
 * it), or none.
 */
export const equippedLook = (): WireLook => {
  const s = knownGems()
  const out: Record<string, string | readonly string[]> = {}
  if (!s) return out
  const look = ownedOnly(s.look, wearableSet(s))
  for (const slot of COSMETIC_SLOTS) {
    const id = look[slot]
    if (id) out[slot] = id
  }
  if (look.skins) out.skins = [...look.skins]
  return out
}

/* ---------------- The API ---------------- */

/** `GET /gems`: the account's gems now (and a look changed offline goes up), or null when they can't be read. */
export const fetchGems = async (): Promise<GemsStatus | null> => {
  if (fake) {
    landFake(fake)
    notify()
    return fake.status
  }
  if (!gemsSignedIn()) return null
  const res = await apiCall('/gems', { auth: true })
  const status = res.status === 200 ? parseStatus(res.body) : null
  if (!status) return null
  const was = knownGems()
  if (mirror?.pending && was && mirror.user === accountUserId()) {
    remember({ ...status, look: was.look }, true)
    void saveLook(was.look)
  } else remember(status)
  return knownGems()
}

/* ---------------- Looks that come as gifts ---------------- */

/** The looks gifts brought that the wardrobe hasn't shown yet, and how many times it was asked for them. */
const awaited = new Set<CosmeticId>()
let asked = 0

/** Reads of the wardrobe at most for a gift's look (a sync already on its way ends before the gift's own). */
const GIFT_READS = 4

/**
 * A look that came as a gift (`cosmetic`, `game/gifts.ts`) is the account's
 * once the save goes up (the API grants it on the push): each sync that
 * ends while one is awaited reads the wardrobe again, until it's there.
 * Faking, it joins the made-up wardrobe at once.
 */
onGiftLanded((gift) => {
  const id = gift.content.kind === 'cosmetic' ? gift.content.id : null
  if (!isCosmeticId(id)) return
  if (fake) {
    if (!fake.status.owned.includes(id)) fake.status = { ...fake.status, owned: [...fake.status.owned, id] }
    return notify()
  }
  awaited.add(id)
  asked = 0
})

onAccountChange((s) => {
  if (awaited.size === 0 || s.kind !== 'signedIn' || s.sync !== 'synced') return
  if (++asked > GIFT_READS) return awaited.clear()
  void fetchGems().then((status) => {
    for (const id of status?.owned ?? []) awaited.delete(id)
  })
})

/** `staged`: faking, the checkout's ref, back at once in the page (null for a real one, which leaves for `url`). */
export type CheckoutOpened = { ok: true; url: string; staged: string | null } | { ok: false; why: GemCheckoutRefusal | 'busy' | 'banned' | 'offline' }

/** Where a pack's checkout was opened from: its card (`pack`), an item's "Faltam" button (`short`), the Vitrine (`vitrine`), the "Não deu certo?" sheet (`retry`). */
export type CheckoutFrom = 'pack' | 'short' | 'vitrine' | 'retry'

/**
 * `POST /gems/checkout`: opens a pack's Stripe Checkout at `market`'s price
 * (in the game's language) and says where to send the player, or why the API
 * turned it down (409: `once`, `cap`, `market`). A `once` pack refused is marked taken,
 * so the shop stops offering it. `shown` (the currency the shop guessed the
 * price in) and `from` only go to analytics. Faking, the checkout "comes
 * back" at once in the page (`?gems=dev-<pack>`).
 */
export const openCheckout = async (pack: GemPackId, market: GemMarket, shown: string, from: CheckoutFrom): Promise<CheckoutOpened> => {
  const opened = () => track('gems_checkout', { pack, market, currency: shown, from })
  if (fake?.refusal) return { ok: false, why: fake.refusal }
  if (fake) {
    opened()
    const ref = stageCheckout(pack)
    return { ok: true, url: `?gems=${ref}`, staged: ref }
  }
  const body: GemCheckoutRequest = { pack, market, locale: locale() }
  const res = await apiCall('/gems/checkout', { method: 'POST', body, auth: true })
  const error = res.status === 409 && isRecord(res.body) ? res.body.error : null
  const refused = CHECKOUT_REFUSALS.find((r) => r === error) ?? null
  if (refused) {
    void fetchGems()
    return { ok: false, why: refused }
  }
  if (res.status === 429) return { ok: false, why: 'busy' }
  if (res.status === 403) return { ok: false, why: 'banned' }
  const url = isRecord(res.body) && typeof res.body.url === 'string' ? res.body.url : null
  if (res.status !== 200 || !url) return { ok: false, why: 'offline' }
  opened()
  return { ok: true, url, staged: null }
}

export type Bought = { ok: true; status: GemsStatus } | { ok: false; why: 'gems' | 'owned' | 'unsold' | 'busy' | 'banned' | 'offline' }

/** A `POST /gems/buy` answer, or null. */
const parseBought = (v: unknown): GemBuyResponse | null =>
  isRecord(v) && typeof v.balance === 'number' && Array.isArray(v.owned)
    ? { balance: v.balance, owned: v.owned.filter(isCosmeticId), locked: Array.isArray(v.locked) ? v.locked.filter(isCosmeticId) : [] }
    : null

/**
 * `POST /gems/buy`: buys a cosmetic with gems. As the API answers: `gems`
 * (402) short of them, `owned` (409) it was already, `unsold` (404) not on
 * sale today, `busy` (429) too many in a row, `banned` (403).
 */
export const buyCosmetic = async (id: CosmeticId): Promise<Bought> => {
  const price = cosmeticPrice(id) ?? 0
  const bought = () => track('cosmetic_buy', { id, slot: slotOf(id), rarity: COSMETICS[id].rarity, price })
  if (fake) {
    const s = fake.status
    if (s.owned.includes(id)) return { ok: false, why: 'owned' }
    if (s.balance < price) return { ok: false, why: 'gems' }
    fake.status = { ...s, balance: s.balance - price, owned: [...s.owned, id], locked: [] }
    fake.ledger.unshift({ amount: -price, reason: 'buy', ref: id, at: Date.now() })
    bought()
    notify()
    return { ok: true, status: fake.status }
  }
  const res = await apiCall('/gems/buy', { method: 'POST', body: { id }, auth: true })
  if (res.status === 402) return { ok: false, why: 'gems' }
  if (res.status === 409) {
    void fetchGems()
    return { ok: false, why: 'owned' }
  }
  if (res.status === 404) return { ok: false, why: 'unsold' }
  if (res.status === 429) return { ok: false, why: 'busy' }
  if (res.status === 403) return { ok: false, why: 'banned' }
  const body = res.status === 200 ? parseBought(res.body) : null
  const was = knownGems()
  if (!body || !was) return { ok: false, why: 'offline' }
  bought()
  remember({ ...was, ...body }, mirror?.pending ?? false)
  return { ok: true, status: knownGems()! }
}

/**
 * `POST /gems/bundle`: buys a bundle (the items the account lacks, for
 * what they cost it now, `bundlePrice`). As `buyCosmetic` answers.
 */
export const buyBundle = async (id: BundleId): Promise<Bought> => {
  const was = knownGems()
  const price = bundlePrice(id, ownedSet(was)) ?? 0
  const bought = (n: number) => track('bundle_buy', { id, price, items: n })
  if (fake) {
    const s = fake.status
    const missing = bundleMissing(id, ownedSet(s))
    if (missing.length === 0) return { ok: false, why: 'owned' }
    if (s.balance < price) return { ok: false, why: 'gems' }
    fake.status = { ...s, balance: s.balance - price, owned: [...s.owned, ...missing], locked: [] }
    fake.ledger.unshift({ amount: -price, reason: 'buy', ref: id, at: Date.now() })
    bought(missing.length)
    notify()
    return { ok: true, status: fake.status }
  }
  const res = await apiCall('/gems/bundle', { method: 'POST', body: { id }, auth: true })
  if (res.status === 402) return { ok: false, why: 'gems' }
  if (res.status === 409) {
    void fetchGems()
    return { ok: false, why: 'owned' }
  }
  if (res.status === 404) return { ok: false, why: 'unsold' }
  if (res.status === 429) return { ok: false, why: 'busy' }
  if (res.status === 403) return { ok: false, why: 'banned' }
  const body = res.status === 200 ? parseBought(res.body) : null
  const now = knownGems()
  if (!body || !now) return { ok: false, why: 'offline' }
  bought(bundleMissing(id, ownedSet(was)).length)
  remember({ ...now, ...body }, mirror?.pending ?? false)
  return { ok: true, status: knownGems()! }
}

/**
 * Wears `look`: on the device at once (the next match brings it, online or
 * not), then `PUT /gems/look`, whose answer (owned items only) is kept.
 * Offline, it waits on the device and goes up with the next `fetchGems`.
 * True when the API took it.
 */
export const saveLook = async (look: Look): Promise<boolean> => {
  const was = knownGems()
  if (!was) return false
  if (fake) {
    fake.status = { ...fake.status, look: ownedOnly(look, wearableSet(fake.status)) }
    notify()
    return true
  }
  remember({ ...was, look }, true)
  const res = await apiCall('/gems/look', { method: 'PUT', body: { look }, auth: true })
  if (res.status !== 200 || !isRecord(res.body)) return false
  const now = knownGems()
  // A newer change went up meanwhile: its own answer settles it.
  if (!now || !sameLook(now.look, look)) return true
  remember({ ...now, look: parseLook(res.body.look) })
  return true
}

/** A receipt from the API; a reason this build doesn't know reads as a grant. */
const parseReceipt = (v: unknown): GemLedgerEntry | null =>
  isRecord(v) && typeof v.amount === 'number' && typeof v.at === 'number' ? { amount: v.amount, reason: isGemReason(v.reason) ? v.reason : 'grant', ref: typeof v.ref === 'string' ? v.ref : '', at: v.at } : null

/** `GET /gems/ledger`: the account's last 50 receipts, newest first; null when they can't be read. */
export const fetchReceipts = async (): Promise<GemLedgerEntry[] | null> => {
  if (fake) return [...fake.ledger]
  if (!gemsSignedIn()) return null
  const res = await apiCall('/gems/ledger', { auth: true })
  return res.status === 200 && Array.isArray(res.body) ? res.body.flatMap((e) => parseReceipt(e) ?? []) : null
}

/* ---------------- The checkout's return ---------------- */

const RETURN_PARAM = 'gems'
const CANCEL_PARAM = 'cancel'

/** A checkout came back: the purchase's `ref`, and the pack when the buyer gave up on it (`cancel`), else null. */
export type CheckoutReturn = { ref: string; cancel: GemPackId | null }

/**
 * The `?gems=<ref>` a checkout came back with, and its `&cancel=<pack>` when
 * the buyer gave up (both taken off the address, so a reload doesn't open
 * them again), or null.
 */
export const takeCheckoutReturn = (): CheckoutReturn | null => {
  const url = new URL(location.href)
  const ref = url.searchParams.get(RETURN_PARAM)
  if (ref === null) return null
  const cancel = url.searchParams.get(CANCEL_PARAM)
  url.searchParams.delete(RETURN_PARAM)
  url.searchParams.delete(CANCEL_PARAM)
  history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`)
  if (!ref) return null
  // A cancel without a pack this build knows still gave up: the sheet offers the packs instead.
  return { ref, cancel: cancel === null ? null : isGemPackId(cancel) ? cancel : 'pouch' }
}

/** A checkout given up came back (`takeCheckoutReturn`'s `cancel`): told once, as the "Não deu certo?" sheet opens. */
export const reportCancel = () => track('gems_return', { outcome: 'cancel', gems: 0, seconds: 0 })

/** How long a return waits for its gems before saying they're on their way (a Pix or a slow webhook can take longer). */
const RETURN_WAIT = { ms: 60_000, fakeMs: 7000 }

export type CheckoutLanded = { outcome: 'ok'; gems: number; balance: number } | { outcome: 'timeout' }

const wait = (ms: number) => new Promise((res) => setTimeout(res, ms))

const parsePurchase = (v: unknown): GemPurchaseResponse | null =>
  isRecord(v) && isGemPurchaseStatus(v.status) && typeof v.gems === 'number' && typeof v.balance === 'number' ? { status: v.status, gems: v.gems, balance: v.balance } : null

/** `GET /gems/purchase/<ref>`: where this account's pack stands; `gone` for a ref that isn't its own (or doesn't exist), null when it can't be read now. */
const fetchPurchase = async (ref: string): Promise<GemPurchaseResponse | 'gone' | null> => {
  if (fake) {
    landFake(fake)
    const land = fake.landing
    return land?.ref === ref ? { status: land.landed ? 'paid' : 'pending', gems: land.gems, balance: fake.status.balance } : 'gone'
  }
  if (!gemsSignedIn()) return null
  const res = await apiCall(`/gems/purchase/${encodeURIComponent(ref)}`, { auth: true })
  if (res.status === 404) return 'gone'
  return res.status === 200 ? parsePurchase(res.body) : null
}

/**
 * After the checkout of pack `ref` came back: asks `GET /gems/purchase/<ref>`
 * (backing off) until that pack is paid, then celebrates exactly its gems
 * (other gems landing meanwhile, Patreon's or a match's, don't count). A ref
 * that isn't this account's, a pack refunded or disputed meanwhile, or the
 * wait running out say they're on their way. `alive` false stops it (the
 * screen went).
 */
export const awaitCheckout = async (ref: string, alive: () => boolean): Promise<CheckoutLanded> => {
  const started = Date.now()
  const limit = started + (fake ? RETURN_WAIT.fakeMs : RETURN_WAIT.ms)
  const report = (landed: CheckoutLanded) => {
    track('gems_return', { outcome: landed.outcome, gems: landed.outcome === 'ok' ? landed.gems : 0, seconds: Math.round((Date.now() - started) / 1000) })
    return landed
  }
  for (let step = 0; Date.now() < limit && alive(); step++) {
    const p = await fetchPurchase(ref)
    if (p === 'gone' || p?.status === 'refunded' || p?.status === 'disputed') break
    if (p?.status === 'paid') {
      void fetchGems()
      return report({ outcome: 'ok', gems: p.gems, balance: p.balance })
    }
    await wait(Math.min(1200 + step * 600, 5000))
  }
  return report({ outcome: 'timeout' })
}

// The hub's profile shows the device's mirror of the look from its first paint.
notify()
