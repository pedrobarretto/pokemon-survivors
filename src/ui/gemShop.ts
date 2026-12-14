import { lobbyPress } from '../analytics'
import { PATREON_URL } from '../data/supporters'
import { approxText, catalogSections, dailyPicks, equip, marketFor, ownedSkinLines, packFor, packPriceText, priceText, rarityOf, shopCatalog, shownCurrency, shownPacks, stageName, takeOff, unequip, wearing } from '../arena/gemShop'
import { COSMETIC_SLOTS, WEARABLE_SLOTS, arenaOnly, cosmeticPrice, showsIn, skinFor, slotOf, type CatalogSlot, type Look, type CosmeticId, type CosmeticSlot, type WearableSlot } from '../data/cosmetics'
import { GEM_CHECKOUT, GEM_PACK_IDS, GEM_PACKS, GEM_PLAY, isGemMarket, oncePack, packGems, packGemsOn, packPrice, type GemMarket, type GemPackId, type ShownCurrency } from '../data/gems'
import { effectIn } from '../data/arenaEffects'
import { VERSUS, VERSUS_PICKS, type VersusPick } from '../data/versus'
import { isWearableId } from '../data/wearables'
import { isSkinId, lineOf, SKINS, type SkinId } from '../data/skinCatalog'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import type { Dir8 } from '../engine/math'
import { blitPacked, context2d, textSprite } from '../engine/pixelart'
import { brasiliaDay } from '../game/day'
import { awaitCheckout, buyCosmetic, fetchGems, fetchReceipts, gemsEnabled, gemsFaked, gemsSignedIn, knownGems, livePromo, onGems, openCheckout, ownedSet, promoDay, reportCancel, saveLook, type CheckoutFrom, type CheckoutReturn } from '../gems'
import type { GemLedgerEntry, GemsStatus } from '../game/gems'
import { formatNumber, locale, LOCALES, t } from '../i18n'
import { createFxPreview } from '../render/arenaFx'
import { drawPlateBar, drawPlateTag } from '../render/arenaPlates'
import { gemIconUrl, lockIconUrl, slotIconUrl } from '../render/gemArt'
import { xmasIconUrl } from '../render/xmasIcons'
import { drawPokemon, loadSpecies, portraitUrl, skinSprites, sprites, type Dex, type SpeciesSprites } from '../render/sprites'
import { versusTag } from '../render/team'
import { TEAM_COLORS, TEAM_LIGHT } from '../render/vale'
import { drawDressed, fitsWearer, loadWearables, wearableIcon } from '../render/wearables'
import { firstForm } from './arena'
import { titleChip } from './arenaTitle'
import { h, later } from './dom'
import { gemAmount, itemName, promoLeftText, promoTag } from './gemBits'
import { today } from './save'
import { celebrate } from './confetti'
import { confirmDialog, type Screen } from './screens'
import { leaveTo } from '../handoff'
import { patreonCard } from './patreonCard'
import { xmasCollection, xmasHow } from './xmasShop'

/**
 * The gem shop's two pages, which Leavanny's Boutique on the plaza holds
 * (`ui/boutique.ts`) and the Arena hub's Visual tab shows too
 * (`ui/arenaHub.ts`): Loja (the balance, the gem packs at the buyer's
 * price, in reais in Brazil and guessed in their currency elsewhere, the
 * catalog by slot, a live preview of the `wearer` trying an item on, buying with a confirm, the receipts) and Visual (the look by slot,
 * a big preview walking and turning through its 8 directions, any roster
 * Pokémon wearing it), plus the gem chip the Arena screen, the hub's title
 * and the Boutique's sheet show. A pack opens its checkout in a sheet (behind
 * the buyer's word on their age) and leaves for Stripe Checkout; back on
 * `?gems=`, the Loja opens on the return sheet, which waits for the gems
 * (`awaitCheckout`), or, given up (`&cancel=`), on "Não deu certo?", which
 * offers the pack again. An item the balance can't reach offers the pack
 * that covers it (`packFor`) on its own button. On Natal's days its collection leads the Loja (`ui/xmasShop.ts`). Guests
 * browse and try things on; anything that needs the account leads to sign
 * in. The API lives in `gems.ts`, the rules in `arena/gemShop.ts`.
 */

/** A rarity's color: the item cards' background, the names' tint. */
export const RARITY_COLORS = { common: '#6a7890', rare: '#3878d0', epic: '#9048c8', legendary: '#d89020' } as const

/** Seconds a preview faces each direction while it turns. */
const TURN = 0.9

/** The preview's turn: clockwise on screen, from facing the camera. */
const TURN_ORDER: readonly Dir8[] = [0, 7, 6, 5, 4, 3, 2, 1]

const isWearable = (slot: CatalogSlot): slot is WearableSlot => (WEARABLE_SLOTS as readonly CatalogSlot[]).includes(slot)

export const tag = () => LOCALES[locale()].tag

/** Children with the absent ones (null) left out, for `append` and `replaceChildren`. */
export const present = (...nodes: (Node | null)[]) => nodes.filter((n): n is Node => n !== null)

/** Who the previews dress: a species (by dex) and its name, for the plate and the misfit flags. */
export type Wearer = { dex: Dex; name: string }

/** A roster pick's first form as a wearer. */
export const pickWearer = (id: VersusPick): Wearer => ({ dex: firstForm(id).dex, name: firstForm(id).name })

/** Who tries `id` on: `base` itself, unless `id` is a skin that doesn't dress it, then the skin's last stage. */
export const dressedBy = (base: Wearer, id: CosmeticId | null): Wearer => {
  if (id === null || !isSkinId(id) || (SKINS[id].dexes as readonly number[]).includes(base.dex)) return base
  const dex = SKINS[id].dexes[SKINS[id].dexes.length - 1]!
  return { dex, name: stageName(lineOf(id), dex) }
}

/** Whether a wearable sits right on the species `dex` (`data/wearFits.ts`); the shop flags the ones that don't. Effects fit everyone. */
const fits = (id: CosmeticId, dex: Dex) => !isWearableId(id) || fitsWearer(dex, id)

/** Wearables' icons as image URLs, made once each from their models (`wearableIcon`) once the engine is in. */
const icons = new Map<CosmeticId, string>()

/** A card's art: the wearable itself, or its slot's icon (another effect, or a wearable while the engine loads). */
export const iconUrl = (id: CosmeticId) => {
  const made = icons.get(id)
  if (made) return made
  const icon = isWearableId(id) ? wearableIcon(id) : null
  if (!icon) return xmasIconUrl(id) ?? slotIconUrl(slotOf(id))
  const url = icon.toDataURL()
  icons.set(id, url)
  return url
}

/** Whether the player owns `id` but may not wear it now (`GemsStatus.locked`: the balance went negative after a refund or dispute). */
export const isLocked = (s: GemsStatus | null, id: CosmeticId) => s?.locked.includes(id) ?? false

/** The padlock beside a locked item's name or tag. */
export const lockIcon = () => h('img', { class: 'gem-lock', src: lockIconUrl(), alt: '' })

/** Why the locked items are locked and how they come back, with its padlock. */
export const lockedNote = () => h('p', { class: 'gem-locked-note', role: 'note' }, lockIcon(), t().gems.shop.locked)


/* ---------------- The preview ---------------- */

/** How the stage walks: px/s, how long it walks before an equipped emote plays (which lasts as in a match), and how often a spawn, KO or goal effect replays. */
const STAGE = { speed: 60, walk: 4.2, emote: VERSUS.emote.keep, burst: 2.4 } as const

/** A step of length 1 facing `dir` (`Dir8`: 0 south, 2 east), on screen. */
const heading = (dir: Dir8) => {
  const a = ((2 - dir) * Math.PI) / 4
  return { x: Math.cos(a), y: Math.sin(a) }
}

const BURST_SLOTS = ['spawn', 'ko', 'goal'] as const satisfies readonly CosmeticSlot[]

/**
 * A Pokémon on a little stage wearing `look()`, with its effects
 * (`createFxPreview`): it walks, turning through its 8 directions with the
 * camera on it, so a trail falls behind; every few
 * seconds it plays its emote, and its spawn, KO and goal effects take turns.
 * A plate frames its name and HP bar, and a title shows under the stage.
 * `focus()` is the item being shown off: an emote plays on and on, a spawn,
 * KO or goal effect replays, a skin dresses the species if it covers it
 * (`skinFor`; `shiny()` picks the colors). Draws while it's on the page; `start` again
 * after it comes back (a tab switch), `dispose` with its screen.
 */
export const lookStage = (wearer: () => Wearer, look: () => Look, focus: () => CosmeticId | null, cls = '', shiny: () => boolean = () => false) => {
  const canvas = h('canvas', { class: 'gem-stage-canvas', width: 96, height: 88 })
  const title = h('div', { class: 'gem-stage-title' })
  const el = h('div', { class: `gem-stage ${cls}` }, canvas, title)
  const fx = createFxPreview()
  let loaded: { dex: Dex; sprites: SpeciesSprites | null } | null = null
  let raf = 0
  let shownTitle: string | undefined
  const at = { x: 0, y: 0 }
  let last = -1
  let walked = 0
  let burstIn = 0.4
  let burstTurn = 0
  const species = () => {
    const dex = wearer().dex
    if (loaded?.dex !== dex) {
      const want: { dex: Dex; sprites: SpeciesSprites | null } = { dex, sprites: null }
      loaded = want
      void loadSpecies(dex).then((s) => (want.sprites = s), () => undefined)
    }
    return loaded.sprites
  }
  const frame = (ms: number) => {
    if (!canvas.isConnected) {
      raf = 0
      last = -1
      return
    }
    raf = requestAnimationFrame(frame)
    const seconds = ms / 1000
    const dt = last < 0 ? 0 : Math.min(0.1, seconds - last)
    last = seconds
    const worn = look()
    const shown = focus()
    const show = shown ? equip(worn, shown) : worn
    if (shownTitle !== show.title) {
      shownTitle = show.title
      title.replaceChildren(...present(titleChip(show.title)))
    }
    const ctx = context2d(canvas)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const s = species()
    if (!s) return
    const dex = wearer().dex
    // It walks, then plays its emote; one being shown off plays on and on, and showing off anything else it just walks.
    const showing = shown === null ? null : slotOf(shown)
    const cycle = walked % (STAGE.walk + STAGE.emote)
    const emoteFor = showing === 'emote' ? seconds : showing === null && show.emote !== undefined && cycle >= STAGE.walk ? cycle - STAGE.walk : null
    walked += dt
    const dir = TURN_ORDER[Math.floor(seconds / TURN) % TURN_ORDER.length]!
    if (emoteFor === null) {
      const step = heading(dir)
      at.x += step.x * STAGE.speed * dt
      at.y += step.y * STAGE.speed * dt
    }
    // Its spawn, KO and goal effects take turns (the one shown off, alone; none while showing off something else).
    const bursts = showing === null ? BURST_SLOTS.flatMap((slot) => show[slot] ?? []) : (BURST_SLOTS as readonly CatalogSlot[]).includes(showing) && shown ? [shown] : []
    if (bursts.length > 0 && (burstIn -= dt) <= 0) {
      burstIn = STAGE.burst
      fx.burst(bursts[burstTurn++ % bursts.length], at.x, at.y)
    }
    fx.step(show, dex, at.x, at.y, emoteFor === null, emoteFor !== null, seconds)
    const emote = emoteFor !== null ? fx.emote(show, dex, emoteFor) : null
    // Small Pokémon get doubled (whole pixels), big ones stay 1:1; with effects around, they get the room.
    const busy = show.trail !== undefined || bursts.length > 0
    const scale = !busy && s.bodyH * 2 <= canvas.height - 28 ? 2 : 1
    const cx = canvas.width / 2
    const cy = busy ? Math.round(canvas.height * 0.68) : canvas.height - 12
    ctx.save()
    ctx.translate(cx - Math.round(at.x) * scale, cy - Math.round(at.y) * scale)
    ctx.scale(scale, scale)
    const x = Math.round(at.x)
    const y = Math.round(at.y)
    fx.drawGround(ctx, show, x, y, emoteFor)
    // An emote's sheet plays bare: the wearables' anchors only cover Walk, Idle and Hurt (as in a match).
    if (emote) drawPokemon(ctx, s, 'Idle', 0, emote.seconds, x, y, { sheet: emote.sheet, loop: emote.loop })
    else {
      // In the look's skin for the species when it has one (the species' own until its sheets land), as a run draws it.
      const skin = skinFor(show, dex)
      const body = (skin && skinSprites(skin, dex, shiny())) || (shiny() ? sprites(dex, true) : s)
      drawDressed(ctx, body, show, 'Walk', dir, seconds, x, y)
    }
    fx.drawAir(ctx, seconds)
    ctx.restore()
    // A plate frames the name over its head and the HP bar under its feet, as in a match.
    const plate = effectIn('plate', show.plate)?.plate
    if (plate) {
      const tag = textSprite(versusTag('', wearer().name, 0), TEAM_LIGHT[0])
      const top = cy - s.bodyH * scale - 12
      blitPacked(ctx, tag, drawPlateTag(ctx, plate, cx, top, tag.w, seconds), top)
      const w = 22
      const bx = Math.round(cx - w / 2)
      drawPlateBar(ctx, plate, bx, cy + 4, w, seconds)
      ctx.fillStyle = TEAM_COLORS[0]
      ctx.fillRect(bx, cy + 4, w, 2)
    }
  }
  return {
    el,
    start: () => {
      if (raf === 0) raf = requestAnimationFrame(frame)
    },
    dispose: () => {
      cancelAnimationFrame(raf)
      raf = 0
      fx.dispose()
    },
  }
}

/* ---------------- The gem chip ---------------- */

/** The balance as a chip: in the light module the lobby and the partner select share (`ui/gemBits.ts`). */
export { gemAmount, gemChip, itemName } from './gemBits'

/* ---------------- Sheets ---------------- */

/** A sheet over the hub (a pack's checkout, its return): Esc or the backdrop closes it when `closable` says so. */
const sheet = (root: HTMLElement, input: Input, cls: string, closable: () => boolean, onClose: () => void) => {
  const box = h('div', { class: `dialog box pop gem-sheet ${cls}`, role: 'dialog', 'aria-modal': 'true' })
  const el = h('div', { class: 'screen dim gem-sheet-screen' }, box)
  const close = () => {
    off()
    el.remove()
    onClose()
  }
  el.addEventListener('click', (e) => e.target === el && closable() && (playSfx('select'), close()))
  const off = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && closable() && (playSfx('select'), close()))
  root.append(el)
  return { box, close }
}

/** How the shop shows a buyer's prices: which price list (`market`) and the currency it guesses prices abroad in (`shown`). */
type Prices = { market: GemMarket; shown: ShownCurrency }

/** Pack `id`'s price as the shop shows it today (`packPriceText`). */
const packPriceOf = (id: GemPackId, p: Prices) => packPriceText(id, p.market, p.shown, tag(), promoDay())

/** The currency `gems_checkout` says the price showed in. */
const shownIn = (p: Prices) => (p.market === 'br' ? 'brl' : p.shown)

/**
 * A pack's checkout sheet: what it gives and costs (exactly in reais in
 * Brazil, a guess in the buyer's currency elsewhere, with the note that the
 * checkout shows the final one), the box the buyer ticks for their age (18,
 * or a parent's or guardian's leave), which the pay button needs, and the
 * ways Stripe Checkout takes; the button opens the checkout and leaves for
 * it, or says why the API turned it down: Brazil's price asked for from
 * another country turns `prices` to the other list, there to be paid. Faking
 * (`ps.gems('fake')`), the checkout comes back at once: `returned`, with its ref.
 */
const checkoutSheet = (root: HTMLElement, input: Input, pack: GemPackId, prices: Prices, from: CheckoutFrom, returned: (ref: string) => void, onClose: () => void) => {
  const m = t().gems
  const def = GEM_PACKS[pack]
  const promo = livePromo()
  const gems = packGemsOn(pack, promoDay())
  const extra = gems - packGems(pack)
  let busy = false
  const s = sheet(root, input, 'gem-checkout', () => !busy, onClose)
  const status = h('p', { class: 'gem-sheet-status', role: 'status' })
  const age = h('input', { type: 'checkbox', class: 'gem-age-box' })
  const ready = () => (go.disabled = busy || !age.checked)
  age.addEventListener('change', () => (playSfx('move'), ready()))
  const cap = () => (prices.market === 'br' ? priceText(GEM_CHECKOUT.daily, 'brl', tag()) : approxText(GEM_CHECKOUT.daily, prices.shown, tag()))
  const pay = () => {
    if (busy || !age.checked) return
    busy = true
    playSfx('select')
    status.textContent = m.checkout.opening
    status.classList.add('blink')
    go.disabled = true
    void openCheckout(pack, prices.market, shownIn(prices), from).then((res) => {
      if (res.ok && res.staged !== null) {
        busy = false
        s.close()
        return returned(res.staged)
      }
      if (res.ok) return leaveTo(res.url)
      busy = false
      playSfx('denied')
      status.classList.remove('blink')
      if (res.why === 'market') {
        abroad = true
        prices.market = 'intl'
        paintPrice()
      }
      status.textContent = { busy: m.shop.busy, banned: m.shop.banned, offline: m.checkout.failed, once: m.checkout.once, cap: m.checkout.cap(cap()), market: m.checkout.market }[res.why]
      status.scrollIntoView({ block: 'nearest' })
      ready()
    })
  }
  const go = h('button', { class: 'btn confirm gem-pay', type: 'button', disabled: true, onclick: pay }, m.checkout.go)
  const price = h('b', { class: 'gem-sheet-price' })
  const approx = h('small', { class: 'gem-sheet-approx' }, m.checkout.approx)
  const ways = h('small', { class: 'gem-pay-ways' })
  /** The price and what goes with its list: again when the API says the buyer isn't in Brazil. */
  const paintPrice = () => {
    price.textContent = packPriceOf(pack, prices)
    approx.hidden = prices.market === 'br'
    ways.textContent = m.checkout.ways[prices.market]
  }
  paintPrice()
  s.box.append(
    ...present(
      h('div', { class: 'dialog-title gem-sheet-title' }, h('img', { class: 'gem-icon big', src: gemIconUrl(), alt: '' }), h('span', {}, m.packs[pack])),
      h('b', { class: 'gem-sheet-gems' }, m.gems(formatNumber(gems))),
      def.bonus > 0 ? h('small', { class: 'gem-sheet-split' }, m.checkout.split(formatNumber(def.gems), formatNumber(def.bonus))) : null,
      // A promotion's share on top, with its tag and the time it has left.
      promo && extra > 0
        ? h('small', { class: 'gem-sheet-promo' }, promoTag(), ' ', m.promo.split(formatNumber(packGems(pack)), formatNumber(extra), m.promo.names[promo.name]), ' · ', promoLeftText())
        : null,
      price,
      approx,
      h('label', { class: 'gem-age' }, age, h('span', {}, m.checkout.age)),
      h('span', { class: 'field-label' }, m.checkout.pay),
      ways,
      h('div', { class: 'gem-pay-list' }, go),
      status,
      h('button', { class: 'btn small gem-sheet-cancel', type: 'button', onclick: () => !busy && (playSfx('select'), s.close()) }, m.checkout.cancel),
    ),
  )
  later(() => age.focus())
}

/**
 * Back from a checkout given up (`&cancel=<pack>`): "Não deu certo?", nothing
 * charged, the same pack again (`retry`), the other ways to pay (Pix and the
 * wallets in Brazil; abroad, a wallet or another card, since some banks turn
 * down a shop from another country) and a line for Patreon's monthly support.
 */
const cancelSheet = (root: HTMLElement, input: Input, pack: GemPackId, prices: Prices, retry: () => void, onClose: () => void) => {
  const m = t().gems.cancelled
  reportCancel()
  const s = sheet(root, input, 'gem-cancel', () => true, onClose)
  const again = h(
    'button',
    { class: 'btn confirm gem-act', type: 'button', onclick: () => (s.close(), later(retry)) },
    m.retry(t().gems.packs[pack], packPriceOf(pack, prices)),
  )
  s.box.append(
    h('img', { class: 'gem-return-icon', src: gemIconUrl(), alt: '' }),
    h('b', { class: 'gem-return-title' }, m.title),
    h('p', {}, m.text),
    again,
    h('p', { class: 'gem-cancel-ways' }, m.ways[prices.market]),
    h('p', { class: 'gem-cancel-patreon' }, m.patreon, ' ', h('a', { href: PATREON_URL, target: '_blank', rel: 'noopener' }, m.patreonLink)),
    h('button', { class: 'btn small gem-sheet-cancel', type: 'button', onclick: () => (playSfx('select'), s.close()) }, m.close),
  )
  later(() => again.focus())
}

/** Back from the checkout of pack `ref`: waits for that pack (`awaitCheckout`), then celebrates its gems, or says they're on their way. */
const returnSheet = (root: HTMLElement, input: Input, ref: string, onClose: () => void) => {
  const m = t().gems.checkout
  let waiting = true
  const s = sheet(root, input, 'gem-return', () => !waiting, onClose)
  const ok = h('button', { class: 'btn confirm', type: 'button', onclick: () => (playSfx('select'), s.close()) }, m.ok)
  s.box.append(h('img', { class: 'gem-return-icon wobble', src: gemIconUrl(), alt: '' }), h('b', { class: 'gem-return-title blink' }, m.processing), h('p', {}, m.processingNote))
  void awaitCheckout(ref, () => s.box.isConnected).then((landed) => {
    if (!s.box.isConnected) return
    waiting = false
    if (landed.outcome === 'ok') {
      playSfx('levelUp')
      celebrate()
      s.box.classList.add('landed')
      s.box.replaceChildren(
        h('span', { class: 'gem-return-burst', 'aria-hidden': 'true' }, ...Array.from({ length: 8 }, (_, i) => h('img', { class: `gem-spark s${i}`, src: gemIconUrl(), alt: '' }))),
        h('img', { class: 'gem-return-icon', src: gemIconUrl(), alt: '' }),
        h('b', { class: 'gem-return-title' }, m.done(formatNumber(landed.gems))),
        h('p', {}, m.doneNote(formatNumber(landed.balance))),
        ok,
      )
    } else s.box.replaceChildren(h('img', { class: 'gem-return-icon', src: gemIconUrl(), alt: '' }), h('b', { class: 'gem-return-title' }, m.timeout), h('p', {}, m.timeoutNote), ok)
    later(() => ok.focus())
  })
}

/* ---------------- The tabs ---------------- */

/**
 * What the gem tabs need from the screen holding them (the Boutique, the
 * Arena hub): where sheets go, the way to sign in (null: a build without
 * accounts), who wears the looks in the previews, the roster Pokémon Visual
 * shows picked (null: none, the wearer is someone else) and how a pick
 * changes it, and the way to the other tabs.
 */
export type GemTabsContext = {
  root: HTMLElement
  input: Input
  signIn: (() => void) | null
  wearer: () => Wearer
  pick: () => VersusPick | null
  setPick: (id: VersusPick) => void
  goTab: (tab: GemTabId) => void
  /** The way to the Skins page, on a skin or (null) as it opens; only the Boutique has one. */
  skins?: (id: SkinId | null) => void
}

/** The gem shop's pages: Loja and Visual. */
export type GemTabId = 'shop' | 'locker'

/** A gem tab as its screen holds it: its page (kept across tab switches), `enter` when it shows, whether a sheet or a dialog has the keys, and `dispose` with the screen. */
export type GemTab = { el: HTMLElement; enter: () => void; busy: () => boolean; dispose: () => void }

/** The buyer's own pick of price list (the Loja's Brasil / Outro país switch), a device preference; `ps:gemCurrency` held it as `brl` or `usd` before. */
const MARKET_KEY = 'ps:gemMarket'
const OLD_CURRENCY_KEY = 'ps:gemCurrency'

const savedMarket = (): GemMarket | null => {
  try {
    const v = localStorage.getItem(MARKET_KEY)
    if (isGemMarket(v)) return v
    const old = localStorage.getItem(OLD_CURRENCY_KEY)
    return old === 'brl' ? 'br' : old === 'usd' ? 'intl' : null
  } catch {
    return null
  }
}

const keepMarket = (market: GemMarket) => {
  try {
    localStorage.setItem(MARKET_KEY, market)
  } catch {
    // Storage blocked: the switch lasts this page.
  }
}

/** The device's place for prices: its time zone and its languages. */
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** The API said this buyer isn't in Brazil (a checkout's `market` refusal): this page shows the other list until they pick Brazil's again. */
let abroad = false

/** The prices this device shows: the buyer's own pick of list, else the one its place suggests. */
const buyerPrices = (): Prices => ({
  market: abroad ? 'intl' : (savedMarket() ?? marketFor(tag(), deviceZone())),
  shown: shownCurrency(typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language], deviceZone()),
})

/**
 * What the Skins page (`ui/skinShop.ts`) does with a price the balance can't
 * reach, as the Loja does it: how many gems are `missing` and the pack that
 * covers them (`packFor`), on a button that opens that pack's checkout sheet.
 */
export const packOffer = (ctx: GemTabsContext, status: () => GemsStatus | null) => {
  let modal = false
  const closed = () => (modal = false)
  const shortOf = (price: number) => {
    const missing = price - (status()?.balance ?? 0)
    return missing > 0 ? { missing, pack: packFor(missing, status()?.taken ?? [], buyerPrices().market, promoDay()) } : null
  }
  const open = (pack: GemPackId) => {
    lobbyPress('gemPack')
    playSfx('select')
    modal = true
    checkoutSheet(ctx.root, ctx.input, pack, buyerPrices(), 'short', (ref) => ((modal = true), returnSheet(ctx.root, ctx.input, ref, closed)), closed)
  }
  return {
    shortOf,
    open,
    /** A button's words when `price` is out of reach: the gems missing, the pack and what it costs; null within reach. */
    label: (price: number) => {
      const short = shortOf(price)
      return short && shortLabel(short, buyerPrices())
    },
    busy: () => modal,
  }
}

/** "Faltam 150 · Punhado R$ 4,90": the gems missing and the pack that covers them. */
const shortLabel = (short: { missing: number; pack: GemPackId }, prices: Prices) => [
  t().gems.shop.shortPack(formatNumber(short.missing), t().gems.packs[short.pack]),
  ' ',
  h('span', { class: 'gem-vitrine-pack-price' }, packPriceOf(short.pack, prices)),
]

export const signInCard = (ctx: GemTabsContext) => {
  const m = t().gems.shop
  if (!ctx.signIn) return h('p', { class: 'arena-hub-note' }, m.unavailable)
  const signIn = ctx.signIn
  return h(
    'div',
    { class: 'arena-hub-card arena-hub-cta gem-cta' },
    h('img', { class: 'gem-icon big', src: gemIconUrl(), alt: '' }),
    h('div', {}, h('b', {}, m.signIn.title), h('p', {}, m.signIn.text)),
    h('button', { class: 'btn confirm', type: 'button', onclick: () => (playSfx('select'), later(signIn)) }, m.signIn.button),
  )
}

/** A receipt's moment, short. */
const when = (ms: number) => new Date(ms).toLocaleString(tag(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/**
 * The Loja. `checkout`: what the page came back from a checkout with
 * (`?gems=<ref>`, `&cancel=<pack>`), so it opens on its return sheet or on
 * "Não deu certo?"; null otherwise. `item`: the item it opens with chosen
 * and in view (the results' gem line), or null.
 */
export const shopTab = (ctx: GemTabsContext, checkout: CheckoutReturn | null, item: CosmeticId | null = null): GemTab => {
  let status = knownGems()
  const prices = buyerPrices()
  /** The catalog's filter: a slot, every slot that shows in every mode (null), or the Arena-only section. */
  let filter: CosmeticSlot | 'arena' | null = item && arenaOnly(item) ? 'arena' : null
  let chosen: CosmeticId | null = item
  /** The chosen item is brought into view once, as the page first shows. */
  let reveal = item !== null
  let note: { text: string; bad: boolean } | null = null
  let modal = false
  let dialog: Screen | null = null
  let buying = false
  let receipts: 'closed' | 'loading' | GemLedgerEntry[] | null = 'closed'
  let returning = checkout

  const worn = () => status?.look ?? {}
  const stage = lookStage(ctx.wearer, worn, () => chosen)
  // The Vitrine do dia, drawn as the page opens (what the player owns then): one bought stays in place, as theirs, until the next visit.
  // Each pick tries itself on alone, so the worn title and plate don't crowd its little stage.
  const bare: Look = {}
  const featured = dailyPicks(brasiliaDay(today()), ownedSet(status)).map((id) => ({ id, stage: lookStage(() => dressedBy(ctx.wearer(), id), () => bare, () => id, 'vitrine') }))
  const el = h('div', { class: 'gem-shop gem-page' })
  const packsEl = h('section', { class: 'gem-packs' })

  const signedIn = () => gemsSignedIn() && (gemsEnabled || gemsFaked())

  const say = (text: string, bad = false) => {
    note = { text, bad }
    paint()
  }

  const openPack = (pack: GemPackId, from: CheckoutFrom = 'pack') => {
    lobbyPress('gemPack')
    if (!signedIn()) return ctx.signIn?.()
    playSfx('select')
    modal = true
    checkoutSheet(ctx.root, ctx.input, pack, prices, from, (ref) => openReturn({ ref, cancel: null }), () => {
      modal = false
      // A checkout turned down for where the buyer is changed the price list.
      if (el.isConnected) paint()
    })
  }

  const openReturn = (back: CheckoutReturn) => {
    modal = true
    const closed = () => (modal = false)
    if (back.cancel === null) return returnSheet(ctx.root, ctx.input, back.ref, closed)
    const pack = back.cancel
    // A once pack bought meanwhile isn't offered again: the cheapest pack in its place.
    const offered = shownPacks(status?.taken ?? []).includes(pack) ? pack : packFor(0, status?.taken ?? [], prices.market, promoDay())
    cancelSheet(ctx.root, ctx.input, offered, prices, () => openPack(offered, 'retry'), closed)
  }

  /** The pack an item the balance can't reach points at (`packFor`), and the gems missing; null when it's within reach. */
  const shortOf = (price: number) => {
    const missing = price - (status?.balance ?? 0)
    return missing > 0 ? { missing, pack: packFor(missing, status?.taken ?? [], prices.market, promoDay()) } : null
  }

  const buy = (id: CosmeticId) => {
    const price = cosmeticPrice(id) ?? 0
    const m = t().gems.shop
    // Short of gems (the balance moved since the button showed): straight to the pack that covers them.
    const short = shortOf(price)
    if (short) return openPack(short.pack, 'short')
    playSfx('select')
    later(() => {
      dialog = confirmDialog(
        ctx.root,
        ctx.input,
        m.confirm(itemName(id), formatNumber(price)),
        (yes) => {
          dialog?.dispose()
          dialog = null
          if (!yes) return
          buying = true
          paint()
          void buyCosmetic(id).then(async (res) => {
            buying = false
            if (res.ok) {
              playSfx('buy')
              celebrate()
              await saveLook(equip(res.status.look, id))
              return say(m.bought(itemName(id)))
            }
            playSfx('denied')
            if (res.why === 'gems') {
              void fetchGems()
              return say(m.short(formatNumber(Math.max(1, price - (status?.balance ?? 0)))), true)
            }
            say(res.why === 'owned' ? m.bought(itemName(id)) : { unsold: m.unsold, busy: m.busy, banned: m.banned, offline: m.offline }[res.why], res.why !== 'owned')
          })
        },
        { class: 'shop-confirm gem-confirm', yes: m.buy },
      )
    })
  }

  /** Asks before spending `price` gems (`text`), then runs `run`; short of them, the pack that covers the rest instead. */
  const spend = (text: string, price: number, run: () => Promise<void>) => {
    const short = shortOf(price)
    if (short) return openPack(short.pack, 'short')
    playSfx('select')
    later(() => {
      dialog = confirmDialog(
        ctx.root,
        ctx.input,
        text,
        (yes) => {
          dialog?.dispose()
          dialog = null
          if (!yes) return
          buying = true
          paint()
          void run().finally(() => {
            buying = false
            paint()
          })
        },
        { class: 'shop-confirm gem-confirm', yes: t().gems.shop.buy },
      )
    })
  }

  /** Natal's collection over the Vitrine, on its days (`ui/xmasShop.ts`); null any other day. */
  const xmas = () =>
    xmasCollection({
      day: () => brasiliaDay(today()),
      status: () => status,
      signedIn,
      signIn: ctx.signIn,
      worn,
      chosen: () => chosen,
      choose: (id) => {
        chosen = id
        filter = arenaOnly(id) ? 'arena' : null
        note = null
        reveal = true
        paint()
      },
      iconUrl,
      rarityColor: (id) => RARITY_COLORS[rarityOf(id)],
      skins: ctx.skins ?? null,
      short: (price) => {
        const short = shortOf(price)
        return short && shortLabel(short, prices)
      },
      spend,
      say,
      buying: () => buying,
    })

  /** The chosen item's button: sign in, buy it, wear it or take it off. */
  const act = (id: CosmeticId) => {
    const m = t().gems.shop
    const owned = ownedSet(status).has(id)
    const price = cosmeticPrice(id)
    if (!signedIn()) {
      const signIn = ctx.signIn
      return signIn ? h('button', { class: 'btn confirm gem-act', type: 'button', onclick: () => (playSfx('select'), later(signIn)) }, t().gems.shop.signIn.button) : null
    }
    if (owned && isLocked(status, id)) return h('button', { class: 'btn gem-act', type: 'button', disabled: true }, lockIcon(), m.lockedTag)
    if (owned) {
      const on = wearing(worn(), id)
      return h(
        'button',
        { class: `btn gem-act${on ? '' : ' confirm'}`, type: 'button', onclick: () => (playSfx('select'), void saveLook(on ? takeOff(worn(), id) : equip(worn(), id))) },
        on ? m.unequip : m.equip,
      )
    }
    // Not sold: where it comes from, when it's an event's present (`xmasHow`).
    if (price === null) return xmasHow(id) ? h('p', { class: 'gem-how', role: 'note' }, xmasHow(id)) : h('button', { class: 'btn gem-act', type: 'button', disabled: true }, m.unsold)
    // Out of reach: the button buys the pack that covers it (the Vitrine's `packFor`).
    const short = shortOf(price)
    if (short)
      return h(
        'button',
        { class: 'btn confirm gem-act gem-short', type: 'button', onclick: () => openPack(short.pack, 'short') },
        ...shortLabel(short, prices),
      )
    return h('button', { class: 'btn confirm gem-act', type: 'button', disabled: buying, onclick: () => buy(id) }, m.buy, ' ', gemAmount(price))
  }

  const itemCard = (id: CosmeticId) => {
    const m = t().gems.shop
    const owned = ownedSet(status).has(id)
    const locked = owned && isLocked(status, id)
    const on = wearing(worn(), id)
    const price = cosmeticPrice(id)
    const misfit = !fits(id, ctx.wearer().dex)
    return h(
      'button',
      {
        class: `gem-item ${rarityOf(id)}${chosen === id ? ' chosen' : ''}${owned ? ' owned' : ''}${locked ? ' locked' : ''}`,
        type: 'button',
        style: `--rarity:${RARITY_COLORS[rarityOf(id)]}`,
        'aria-pressed': String(chosen === id),
        onclick: () => {
          playSfx('move')
          chosen = chosen === id ? null : id
          note = null
          paint()
        },
      },
      h('span', { class: 'gem-item-art' }, h('img', { src: iconUrl(id), alt: '' })),
      h('b', { class: 'gem-item-name' }, itemName(id)),
      h('small', { class: 'gem-item-tag' }, ...(locked ? [lockIcon(), m.lockedTag] : [on ? m.equipped : owned ? m.owned : price === null ? m.unsold : gemAmount(price)])),
      misfit ? h('em', { class: 'gem-item-misfit', title: m.misfit(ctx.wearer().name) }, '!') : null,
    )
  }

  /** A pack as a card (the packs' grid, the Vitrine's welcome pack): its gems, name, bonus or once tag and price; `note` under it. */
  const packCard = (pack: GemPackId, note: string | null = null) => {
    const m = t().gems
    const once = oncePack(pack)
    const gems = packGemsOn(pack, promoDay())
    const promoted = gems > packGems(pack)
    // The art grows with the regular packs' order; a once pack shows two.
    const art = once ? 2 : Math.min(GEM_PACK_IDS.filter((id) => !oncePack(id)).indexOf(pack) + 1, 4)
    return h(
      'button',
      { class: `gem-pack${once ? ' once' : ''}${promoted ? ' promo' : ''}`, type: 'button', onclick: () => openPack(pack) },
      h('span', { class: 'gem-pack-art' }, ...Array.from({ length: art }, () => h('img', { src: gemIconUrl(), alt: '' }))),
      // In a promotion, the pack's own count struck through beside what it brings now, and the promotion's tag.
      promoted ? h('s', { class: 'gem-pack-was' }, formatNumber(packGems(pack))) : null,
      h('b', { class: 'gem-pack-gems' }, formatNumber(gems)),
      promoted ? promoTag(false, 'pack') : null,
      h('small', { class: 'gem-pack-name' }, m.packs[pack]),
      once ? h('em', { class: 'gem-pack-bonus once' }, m.shop.welcomeTag) : GEM_PACKS[pack].bonus > 0 ? h('em', { class: 'gem-pack-bonus' }, m.shop.bonus(formatNumber(GEM_PACKS[pack].bonus))) : null,
      note ? h('small', { class: 'gem-pack-note' }, note) : null,
      h('span', { class: 'gem-pack-price' }, packPriceOf(pack, prices)),
    )
  }

  /**
   * The Vitrine do dia: the day's two picks, each trying itself on in its own
   * preview with its button (`act`); one the balance can't reach says how many
   * gems are missing and offers the cheapest pack that covers them
   * (`packFor`). The welcome pack sits beside them while the account hasn't
   * bought it, saying what it gives against the Punhado (no made-up discounts).
   */
  const vitrine = () => {
    const m = t().gems
    if (featured.length === 0) return null
    const card = ({ id, stage: preview }: (typeof featured)[number]) => {
      const owned = ownedSet(status).has(id)
      const price = cosmeticPrice(id) ?? 0
      const missing = signedIn() && !owned ? price - (status?.balance ?? 0) : 0
      const pack = missing > 0 ? packFor(missing, status?.taken ?? [], prices.market, promoDay()) : null
      return h(
        'div',
        { class: `gem-vitrine-item ${rarityOf(id)}${owned ? ' owned' : ''}`, style: `--rarity:${RARITY_COLORS[rarityOf(id)]}` },
        preview.el,
        h(
          'div',
          { class: 'gem-vitrine-text' },
          h('b', { class: 'gem-info-name' }, itemName(id)),
          h('small', { class: 'gem-info-kind' }, `${m.rarities[rarityOf(id)]} · ${m.slots[slotOf(id)]}`),
          h('span', { class: 'gem-item-tag' }, wearing(worn(), id) ? m.shop.equipped : owned ? m.shop.owned : gemAmount(price)),
          ...(pack
            ? [
                h('small', { class: 'gem-vitrine-missing' }, m.vitrine.missing(formatNumber(missing))),
                h(
                  'button',
                  { class: 'btn confirm gem-act gem-vitrine-pack', type: 'button', onclick: () => openPack(pack, 'vitrine') },
                  m.vitrine.covers(m.packs[pack]),
                  ' ',
                  h('span', { class: 'gem-vitrine-pack-price' }, packPriceOf(pack, prices)),
                ),
              ]
            : [act(id)]),
        ),
      )
    }
    const welcome = shownPacks(status?.taken ?? []).includes('welcome')
    // "2× the Punhado's gems", counted on the day (a promotion grows the Punhado): only a whole multiple is worth saying.
    const ratio = packGemsOn('welcome', promoDay()) / packGemsOn('pouch', promoDay())
    const times = packPrice('welcome', prices.market, promoDay()) === packPrice('pouch', prices.market, promoDay()) && ratio > 1 && Number.isInteger(ratio) ? ratio : null
    return h(
      'section',
      { class: `gem-vitrine${welcome ? ' with-pack' : ''}` },
      h('div', { class: 'gem-section-head' }, h('span', { class: 'field-label' }, m.vitrine.title), h('small', { class: 'gem-vitrine-note' }, m.vitrine.note)),
      h('div', { class: 'gem-vitrine-grid' }, ...featured.map(card), welcome ? packCard('welcome', times ? m.vitrine.welcome(formatNumber(times)) : m.vitrine.once) : null),
    )
  }

  const info = () => {
    const m = t().gems
    if (!chosen) return h('p', { class: 'gem-info-hint' }, m.shop.pitch)
    const id = chosen
    const slot = slotOf(id)
    return h(
      'div',
      { class: 'gem-info', style: `--rarity:${RARITY_COLORS[rarityOf(id)]}` },
      h('b', { class: 'gem-info-name' }, itemName(id)),
      h('small', { class: 'gem-info-kind' }, `${m.rarities[rarityOf(id)]} · ${m.slots[slot]}`),
      isWearable(slot) ? (fits(id, ctx.wearer().dex) ? null : h('small', { class: 'gem-info-misfit' }, m.shop.misfit(ctx.wearer().name))) : h('small', {}, arenaOnly(id) ? m.shop.arenaOnly : m.shop.effect),
      ownedSet(status).has(id) && isLocked(status, id) ? lockedNote() : null,
      act(id),
    )
  }

  const receiptsEl = () => {
    const m = t().gems.shop
    const details = h('details', { class: 'gem-receipts gem-after' }, h('summary', {}, m.receipts))
    if (receipts !== 'closed') details.open = true
    details.addEventListener('toggle', () => {
      if (!details.open || receipts !== 'closed') return
      receipts = 'loading'
      void fetchReceipts().then((r) => ((receipts = r), paint()))
    })
    if (receipts === 'loading') details.append(h('p', { class: 'arena-hub-note blink' }, t().versus.hub.loading))
    else if (receipts === null) details.append(h('p', { class: 'arena-hub-note' }, m.offline))
    else if (receipts !== 'closed')
      details.append(
        receipts.length === 0
          ? h('p', { class: 'arena-hub-note' }, m.receiptsEmpty)
          : h(
              'ul',
              { class: 'gem-receipt-list' },
              ...receipts.map((r) =>
                h(
                  'li',
                  {},
                  h('span', {}, h('b', {}, m.reasons[r.reason]), h('small', {}, when(r.at))),
                  h('b', { class: r.amount >= 0 ? 'up' : 'down' }, `${r.amount >= 0 ? '+' : '−'}${formatNumber(Math.abs(r.amount))}`),
                ),
              ),
            ),
      )
    return details
  }

  /** The running promotion over the packs: its name and share, and the time it has left. */
  const promoBanner = () => {
    const promo = livePromo()
    if (!promo) return null
    const m = t().gems.promo
    return h('p', { class: `gem-promo-banner promo-${promo.name}`, role: 'note' }, h('b', {}, m.banner(m.names[promo.name], formatNumber(promo.extra))), h('small', {}, promoLeftText()))
  }

  const paint = () => {
    const m = t().gems
    const owned = ownedSet(status)
    const { main, arena } = catalogSections(shopCatalog(brasiliaDay(today()), owned))
    // The Arena-only items show in their own section, a heading per slot; the rest by slot, or all of them.
    const groups = filter === 'arena' ? arena : main.filter((g) => filter === null || g.slot === filter)
    const packs = shownPacks(status?.taken ?? [])
    const { run, week, arena: inArena } = GEM_PLAY
    // Brazil's price list or everyone else's: guessed from the device, switched here (the checkout charges where the buyer pays).
    const seg = (market: GemMarket) =>
      h(
        'button',
        {
          class: `shell-seg-option${prices.market === market ? ' on' : ''}`,
          type: 'button',
          'aria-pressed': String(prices.market === market),
          onclick: () => prices.market !== market && (playSfx('move'), (prices.market = market), (abroad = false), keepMarket(market), paint()),
        },
        market === 'br' ? m.shop.marketBr : m.shop.marketIntl,
      )
    packsEl.replaceChildren(
      ...present(
        h('div', { class: 'gem-section-head' }, h('span', { class: 'field-label' }, m.shop.packs), h('div', { class: 'shell-seg gem-currency', role: 'group', 'aria-label': m.shop.market }, seg('br'), seg('intl'))),
        promoBanner(),
        h(
          'div',
          { class: 'gem-pack-grid', style: `--packs:${packs.length}` },
          ...packs.map((pack) => packCard(pack)),
          patreonCard({ signedIn: signedIn(), signIn: ctx.signIn ?? null, offline: (text) => say(text, true) }),
        ),
        prices.market === 'intl' ? h('p', { class: 'gem-approx' }, m.shop.approx) : null,
        h('p', { class: 'gem-free' }, m.shop.free(formatNumber(run.gems), formatNumber(run.seconds / 60), formatNumber(week.gems), formatNumber(week.days), formatNumber(inArena.daily))),
      ),
    )
    const chip = (slot: CosmeticSlot | 'arena' | null) =>
      h(
        'button',
        {
          class: `gem-filter${filter === slot ? ' on' : ''}${slot === 'arena' ? ' arena' : ''}`,
          type: 'button',
          'aria-pressed': String(filter === slot),
          onclick: () => filter !== slot && (playSfx('move'), (filter = slot), (chosen = null), paint()),
        },
        slot && slot !== 'arena' ? h('img', { src: slotIconUrl(slot), alt: '' }) : null,
        slot === 'arena' ? m.shop.arenaFilter : slot ? m.slots[slot] : m.shop.all,
      )
    const itemsEl =
      filter === 'arena'
        ? h(
            'div',
            { class: 'gem-arena' },
            h('p', { class: 'gem-arena-note' }, m.shop.arenaNote),
            ...groups.flatMap((g) => [
              h('span', { class: 'gem-group-head' }, h('img', { src: slotIconUrl(g.slot), alt: '' }), m.slots[g.slot]),
              h('div', { class: 'gem-items' }, ...g.items.map(itemCard)),
            ]),
          )
        : h('div', { class: 'gem-items' }, ...groups.flatMap((g) => g.items).map(itemCard))
    const scroll = el.parentElement?.scrollTop ?? 0
    const tryEl = h('aside', { class: `gem-side gem-try${chosen ? ' picked' : ''}` }, stage.el, info(), note ? h('p', { class: `gem-note${note.bad ? ' bad' : ''}`, role: 'status' }, note.text) : null)
    // The fitting room beside everything on a wide sheet; on a narrow one it comes in over the catalog (`.gem-after`, style.css).
    el.replaceChildren(
      tryEl,
      h(
        'div',
        { class: 'gem-main' },
        ...present(
          xmas(),
          vitrine(),
          signedIn()
            ? h('div', { class: 'gem-balance' }, h('small', {}, m.shop.balance), gemAmount(status?.balance ?? 0, 'big'), h('small', { class: 'gem-balance-note' }, m.shop.onlyLooks))
            : signInCard(ctx),
          packsEl,
          h('span', { class: 'field-label gem-catalog-label' }, m.shop.catalog),
          h('div', { class: 'gem-browse gem-after' }, h('div', { class: 'gem-filters' }, chip(null), ...main.map((g) => chip(g.slot)), arena.length > 0 ? chip('arena') : null), itemsEl),
          signedIn() ? receiptsEl() : null,
        ),
      ),
    )
    if (el.parentElement) el.parentElement.scrollTop = scroll
    // Opened on an item (the results' gem line, a look of Natal's collection): the preview trying it on comes into view, unless it's already there (the wide sheet's fitting room).
    if (reveal && el.isConnected) {
      reveal = false
      later(() => {
        const box = el.parentElement?.getBoundingClientRect()
        const at = tryEl.getBoundingClientRect()
        if (!box || at.top < box.top || at.bottom > box.bottom) tryEl.scrollIntoView({ block: 'start', behavior: 'smooth' })
      })
    }
    stage.start()
    for (const f of featured) f.stage.start()
  }

  const off = onGems((s) => {
    status = s
    if (el.isConnected) paint()
  })

  return {
    el,
    dispose: () => (off(), stage.dispose(), featured.forEach((f) => f.stage.dispose()), dialog?.dispose()),
    enter: () => {
      paint()
      // The cards draw the wearables themselves once their engine is in.
      if (icons.size === 0) void loadWearables().then(() => el.isConnected && paint(), () => undefined)
      if (signedIn()) void fetchGems()
      if (returning !== null) {
        openReturn(returning)
        returning = null
      }
    },
    busy: () => modal || dialog !== null,
  }
}

/**
 * The Visual tab: the look by slot (what the account owns, or nothing), a
 * big preview of any roster Pokémon wearing it, walking and turning, and
 * where the look is saved (the account, or this device until it's back).
 */
export const lockerTab = (ctx: GemTabsContext): GemTab => {
  let status = knownGems()
  let saving: 'idle' | 'saving' | 'saved' | 'local' = 'idle'
  const stage = lookStage(ctx.wearer, () => status?.look ?? {}, () => null, 'big')
  const el = h('div', { class: 'gem-locker' })

  const wear = (look: Look) => {
    playSfx('select')
    saving = 'saving'
    void saveLook(look).then((ok) => {
      saving = ok ? 'saved' : 'local'
      paint()
    })
  }

  const paint = () => {
    const m = t().gems
    if (!gemsSignedIn() || (!gemsEnabled && !gemsFaked())) {
      el.replaceChildren(signInCard(ctx))
      return
    }
    const owned = ownedSet(status)
    const look = status?.look ?? {}
    const picks = VERSUS_PICKS.map((id) =>
      h(
        'button',
        { class: `gem-pick${ctx.pick() === id ? ' on' : ''}`, type: 'button', 'aria-pressed': String(ctx.pick() === id), 'aria-label': firstForm(id).name, title: firstForm(id).name, onclick: () => ctx.pick() !== id && (playSfx('move'), ctx.setPick(id), paint()) },
        h('img', { src: portraitUrl(firstForm(id).dex), alt: '' }),
      ),
    )
    const rows = COSMETIC_SLOTS.map((slot) => {
      const mine = [...owned].filter((id) => slotOf(id) === slot)
      const chipFor = (id: CosmeticId | null) => {
        const on = (look[slot] ?? null) === id
        const locked = id !== null && isLocked(status, id)
        return h(
          'button',
          {
            class: `gem-wear${on ? ' on' : ''}${id ? ` ${rarityOf(id)}` : ''}${locked ? ' locked' : ''}`,
            type: 'button',
            style: id ? `--rarity:${RARITY_COLORS[rarityOf(id)]}` : '',
            'aria-pressed': String(on),
            disabled: locked,
            title: locked ? m.shop.locked : undefined,
            onclick: () => !on && !locked && wear(id ? equip(look, id) : unequip(look, slot)),
          },
          locked ? lockIcon() : null,
          id ? itemName(id) : m.locker.none,
          id && !fits(id, ctx.wearer().dex) ? h('em', { class: 'gem-item-misfit', title: m.shop.misfit(ctx.wearer().name) }, '!') : null,
        )
      }
      return h(
        'div',
        { class: 'gem-slot' },
        h('span', { class: 'gem-slot-head' }, h('img', { src: slotIconUrl(slot), alt: '' }), h('b', {}, m.slots[slot]), showsIn(slot, 'run') ? null : h('em', { class: 'gem-item-arena', title: m.shop.arenaOnly }, m.shop.arenaTag)),
        h('div', { class: 'gem-slot-items' }, ...(mine.length === 0 ? [h('small', { class: 'gem-slot-empty' }, m.locker.slotEmpty)] : [chipFor(null), ...mine.map(chipFor)])),
      )
    })
    // Skins: a row per line the player owns any of, one worn at a time (in every stage it covers).
    const skinLines = ownedSkinLines(owned, look)
    const skinRows = skinLines.map(({ line, dex, name, mine, on }) =>
      h(
        'div',
        { class: 'gem-slot gem-skin-slot' },
        h('span', { class: 'gem-slot-head' }, h('img', { class: 'gem-line-face', src: portraitUrl(dex), alt: '' }), h('b', {}, name)),
        h(
          'div',
          { class: 'gem-slot-items' },
          ...[null, ...mine].map((id) => {
            const worn = on === id
            const locked = id !== null && isLocked(status, id)
            return h(
              'button',
              {
                class: `gem-wear${worn ? ' on' : ''}${id ? ` ${rarityOf(id)}` : ''}${locked ? ' locked' : ''}`,
                type: 'button',
                style: id ? `--rarity:${RARITY_COLORS[rarityOf(id)]}` : '',
                'aria-pressed': String(worn),
                disabled: locked,
                title: locked ? m.shop.locked : undefined,
                onclick: () => !worn && !locked && wear(id ? equip(look, id) : unequip(look, { line })),
              },
              locked ? lockIcon() : null,
              id ? itemName(id) : m.locker.none,
            )
          }),
        ),
      ),
    )
    const toShop = h('button', { class: 'btn small', type: 'button', onclick: () => (playSfx('select'), ctx.goTab('shop')) }, m.locker.toShop)
    const saved = saving === 'idle' ? m.locker.note : saving === 'saving' ? m.locker.saving : saving === 'saved' ? m.locker.saved : m.locker.local
    const scroll = el.parentElement?.scrollTop ?? 0
    el.replaceChildren(
      ...present(
        h(
          'div',
          { class: 'gem-locker-top' },
          h('div', { class: 'gem-locker-stage' }, stage.el, h('p', { class: `gem-save ${saving}`, role: 'status' }, saved)),
          h('div', { class: 'gem-locker-picks' }, h('span', { class: 'field-label' }, m.locker.pick), h('div', { class: 'gem-pick-list' }, ...picks)),
      ),
      owned.size === 0 ? h('div', { class: 'arena-hub-card gem-empty' }, h('p', {}, m.locker.empty), toShop) : null,
      (status?.locked.length ?? 0) > 0 ? lockedNote() : null,
      h('div', { class: 'gem-slots' }, ...rows),
      skinRows.length > 0
        ? h('section', { class: 'gem-skin-slots' }, h('span', { class: 'gem-slot-head' }, h('img', { src: slotIconUrl('skin'), alt: '' }), h('b', {}, m.skinShop.locker)), h('small', { class: 'gem-slot-empty' }, m.skinShop.lockerNote), h('div', { class: 'gem-slots' }, ...skinRows))
        : null,
      owned.size > 0 ? toShop : null,
      ),
    )
    if (el.parentElement) el.parentElement.scrollTop = scroll
    stage.start()
  }

  const off = onGems((s) => {
    status = s
    if (el.isConnected) paint()
  })

  return {
    el,
    dispose: () => (off(), stage.dispose()),
    enter: () => {
      paint()
      if (gemsSignedIn()) void fetchGems()
    },
    busy: () => false,
  }
}
