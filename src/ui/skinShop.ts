import { equip, rarityOf, shownOn, skinsOf, stageName, takeOff, wearing } from '../arena/gemShop'
import { cosmeticPrice, type Look } from '../data/cosmetics'
import { bundleOf, lineOf, SKIN_BUNDLE_IDS, SKIN_LAUNCH, SKIN_LINES, SKINS, type SkinBundleId, type SkinId, type SkinLine } from '../data/skinCatalog'
import { playSfx } from '../engine/audio'
import { brasiliaDay, type DayKey } from '../game/day'
import { bundleLastDay, bundleMissing, bundleOnSale, bundlePrice } from '../game/gems'
import { buyBundle, buyCosmetic, fetchGems, gemsEnabled, gemsFaked, gemsSignedIn, knownGems, onGems, ownedSet, saveLook } from '../gems'
import { formatNumber, t } from '../i18n'
import { xmasLookWords } from '../i18n/natal/cosmetics'
import { portraitUrl } from '../render/sprites'
import { loadWearables } from '../render/wearables'
import { h, later } from './dom'
import { dressedBy, gemAmount, iconUrl, isLocked, itemName, lockedNote, lockIcon, lookStage, packOffer, present, RARITY_COLORS, signInCard, tag, type GemTab, type GemTabsContext } from './gemShop'
import { today } from './save'
import { confirmDialog, type Screen } from './screens'
import { coversText, drawSkinCard, SKIN_CARD } from './skinCard'
import { lacksText, xmasPacks, xmasPresent, xmasSkinsShown, xmasUntil } from './xmasShop'

/**
 * The Boutique's Skins page (`ui/boutique.ts`): the skins (`data/skinCatalog.ts`)
 * by line, picked from a row of the lines' portraits (the one the previews'
 * wearer belongs to first). Each card walks the skin on every stage it
 * covers; choosing one dresses the big stage (`lookStage`, the Loja's: the
 * wearer when the skin covers it, else the line's last stage, in the look
 * worn), where it's bought or worn. A Normal/Shiny switch colors both. A
 * seasonal line shows its Coleção das Estações beside its seasons, and while
 * they last the seasons' launch offers lead the page, each at what it costs
 * this account now (`bundlePrice`). Before `SKIN_LAUNCH` everything shows,
 * tagged with the day it goes on sale. While Natal's collection is featured
 * (`xmasFeatured`) the page opens on every Christmas skin together, a chip of
 * its own before the lines', with the collection's packs over them; there the
 * stage shows once a skin is chosen, and stays in view over the cards. A
 * price out of reach offers the pack that covers it (`packOffer`), as the
 * Loja does.
 */

/** A day as the buyer's language writes it, short (`19/11`). */
const dayText = (day: DayKey) => new Date(`${day}T12:00:00Z`).toLocaleDateString(tag(), { day: '2-digit', month: '2-digit', timeZone: 'UTC' })

const bundleName = (id: SkinBundleId) => {
  const m = t().gems.skinShop
  const b = bundleOf(id)
  if (b.line) return m.bundle(stageName(b.line, SKINS[b.items[0]!].dexes[0]!))
  return m.offer(b.season ? m.seasons[b.season] : id)
}

/** The line's bundle (its Coleção das Estações), if it has one. */
const lineBundle = (line: SkinLine) => SKIN_BUNDLE_IDS.find((id) => bundleOf(id).line === line) ?? null

/** What the line picker's chips show: a line's skins, or (while they're featured) every Christmas skin together. */
type Group = SkinLine | 'christmas'

/** The Skins page as the Boutique holds it: `show` opens it on a skin (chosen among the Christmas ones when it's one of them, else on its line), or on its first group. */
export type SkinsTab = GemTab & { show: (id: SkinId | null) => void }

/** The Skins page; `item`: a skin to open on, chosen on its line (the partner select's way in), else the Christmas skins while they're featured, else the wearer's line. */
export const skinsTab = (ctx: GemTabsContext, item: SkinId | null = null): SkinsTab => {
  let status = knownGems()
  let shiny = false
  let chosen: SkinId | null = item
  let note: { text: string; bad: boolean } | null = null
  let dialog: Screen | null = null
  let buying = false
  const cards = new Map<HTMLCanvasElement, SkinId>()
  let raf = 0

  const day = () => brasiliaDay(today())
  const owned = () => ownedSet(status)
  const worn = (): Look => status?.look ?? {}
  const signedIn = () => gemsSignedIn() && (gemsEnabled || gemsFaked())
  const onSaleNow = (id: SkinId) => shownOn(id, day(), new Set()) && cosmeticPrice(id) !== null
  // A line shows when it has a skin the shop shows (a gift's only to its owner).
  const shownLines = () => SKIN_LINES.filter((l) => skinsOf(l).some((id) => shownOn(id, day(), owned()) || day() < SKIN_LAUNCH))
  const christmas = () => xmasSkinsShown(day(), owned())
  // The line the previews' wearer belongs to, else the first.
  const wearerLine = (): SkinLine => shownLines().find((l) => skinsOf(l).some((id) => (SKINS[id].dexes as readonly number[]).includes(ctx.wearer().dex))) ?? shownLines()[0]!
  const firstGroup = (): Group => (christmas().length > 0 ? 'christmas' : wearerLine())
  let line: Group = item ? lineOf(item) : firstGroup()
  /** The chosen skin's card comes into view at the next paint. */
  let reveal = false
  /** How far the line chips' row was scrolled: kept across repaints and tab switches (a row taken off the page forgets it). */
  let chipsLeft = 0
  const offer = packOffer(ctx, () => status)

  // The stage dresses the wearer when the chosen skin covers it, else the skin's last stage.
  const stage = lookStage(() => dressedBy(ctx.wearer(), chosen), worn, () => chosen, '', () => shiny)
  const el = h('div', { class: 'gem-shop gem-skins gem-page' })

  const say = (text: string, bad = false) => {
    note = { text, bad }
    paint()
  }

  /** Asks before spending, then `buy`s; short of gems (the balance moved since the button showed), the pack that covers them instead. */
  const confirm = (text: string, price: number, buy: () => Promise<void>) => {
    const short = offer.shortOf(price)
    if (short) return offer.open(short.pack)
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
          void buy().finally(() => {
            buying = false
            paint()
          })
        },
        { class: 'shop-confirm gem-confirm', yes: t().gems.shop.buy },
      )
    })
  }

  const failed = (why: 'gems' | 'owned' | 'unsold' | 'busy' | 'banned' | 'offline', price: number, done: string) => {
    const m = t().gems.shop
    playSfx('denied')
    if (why === 'gems') {
      void fetchGems()
      return say(m.short(formatNumber(Math.max(1, price - (status?.balance ?? 0)))), true)
    }
    say(why === 'owned' ? done : { unsold: m.unsold, busy: m.busy, banned: m.banned, offline: m.offline }[why], why !== 'owned')
  }

  const buySkin = (id: SkinId) => {
    const price = cosmeticPrice(id) ?? 0
    const m = t().gems.shop
    confirm(m.confirm(itemName(id), formatNumber(price)), price, async () => {
      const res = await buyCosmetic(id)
      if (!res.ok) return failed(res.why, price, m.bought(itemName(id)))
      playSfx('buy')
      await saveLook(equip(res.status.look, id))
      say(m.bought(itemName(id)))
    })
  }

  const buyPack = (id: SkinBundleId) => {
    const m = t().gems.skinShop
    const price = bundlePrice(id, owned())
    const missing = bundleMissing(id, owned())
    if (price === null) return
    confirm(m.confirmBundle(bundleName(id), missing.length, formatNumber(price)), price, async () => {
      const res = await buyBundle(id)
      if (!res.ok) return failed(res.why, price, m.boughtBundle(bundleName(id)))
      playSfx('buy')
      // A line's collection puts its first new season on, when the line wore none.
      const first = missing[0]
      const b = bundleOf(id)
      if (b.line && first && !res.status.look.skins?.some((s) => lineOf(s) === b.line)) await saveLook(equip(res.status.look, first))
      say(m.boughtBundle(bundleName(id)))
    })
  }

  /** The chosen skin's button: sign in, buy it, wear it or take it off (or, before launch, the day it goes on sale). */
  const act = (id: SkinId) => {
    const m = t().gems.shop
    if (!signedIn()) {
      const signIn = ctx.signIn
      return signIn ? h('button', { class: 'btn confirm gem-act', type: 'button', onclick: () => (playSfx('select'), later(signIn)) }, m.signIn.button) : null
    }
    if (owned().has(id) && isLocked(status, id)) return h('button', { class: 'btn gem-act', type: 'button', disabled: true }, lockIcon(), m.lockedTag)
    if (owned().has(id)) {
      const on = wearing(worn(), id)
      return h(
        'button',
        { class: `btn gem-act${on ? '' : ' confirm'}`, type: 'button', onclick: () => (playSfx('select'), void saveLook(on ? takeOff(worn(), id) : equip(worn(), id))) },
        on ? m.unequip : m.equip,
      )
    }
    const price = cosmeticPrice(id)
    if (!onSaleNow(id) || price === null) return h('button', { class: 'btn gem-act', type: 'button', disabled: true }, day() < SKIN_LAUNCH ? t().gems.skinShop.soon(dayText(SKIN_LAUNCH)) : m.unsold)
    // Out of reach: the button opens the pack that covers it, as in the Loja.
    const short = offer.label(price)
    return h('button', { class: `btn confirm gem-act${short ? ' gem-short' : ''}`, type: 'button', disabled: buying, onclick: () => buySkin(id) }, ...(short ?? [m.buy, ' ', gemAmount(price)]))
  }

  const info = () => {
    const m = t().gems
    if (!chosen) return h('p', { class: 'gem-info-hint' }, m.skinShop.pitch)
    const id = chosen
    return h(
      'div',
      { class: 'gem-info', style: `--rarity:${RARITY_COLORS[rarityOf(id)]}` },
      h('b', { class: 'gem-info-name' }, itemName(id)),
      h('small', { class: 'gem-info-kind' }, `${m.rarities[rarityOf(id)]} · ${m.slots.skin}`),
      h('small', {}, coversText(id)),
      lacksText(id) && line === 'christmas' ? h('small', { class: 'gem-skin-lacks' }, lacksText(id)) : null,
      line === 'christmas' ? null : h('small', {}, m.skinShop.forms),
      act(id),
      owned().has(id) && isLocked(status, id) ? lockedNote() : null,
    )
  }

  const card = (id: SkinId) => {
    const m = t().gems.shop
    const mine = owned().has(id)
    const on = wearing(worn(), id)
    const price = cosmeticPrice(id)
    const canvas = h('canvas', { class: 'gem-skin-canvas', width: SKIN_CARD.w, height: SKIN_CARD.h })
    cards.set(canvas, id)
    const locked = mine && isLocked(status, id)
    const tagText = locked ? [lockIcon(), m.lockedTag] : on ? m.equipped : mine ? m.owned : !onSaleNow(id) ? t().gems.skinShop.soon(dayText(SKIN_LAUNCH)) : price === null ? m.unsold : gemAmount(price)
    return h(
      'button',
      {
        class: `gem-item gem-skin ${rarityOf(id)}${chosen === id ? ' chosen' : ''}${mine ? ' owned' : ''}${locked ? ' locked' : ''}`,
        type: 'button',
        style: `--rarity:${RARITY_COLORS[rarityOf(id)]}`,
        'aria-pressed': String(chosen === id),
        onclick: () => {
          playSfx('move')
          chosen = chosen === id ? null : id
          note = null
          reveal = chosen !== null
          paint()
        },
      },
      h('span', { class: 'gem-skin-art' }, canvas),
      h('b', { class: 'gem-item-name' }, itemName(id)),
      h('small', { class: 'gem-skin-covers' }, coversText(id)),
      !mine && line === 'christmas' && lacksText(id) ? h('small', { class: 'gem-skin-covers gem-skin-lacks' }, lacksText(id)) : null,
      h('small', { class: 'gem-item-tag' }, ...(Array.isArray(tagText) ? tagText : [tagText])),
    )
  }

  /** A bundle: what it brings, its price now (the full one struck when owned skins take some off), and its buy button. */
  const bundleCard = (id: SkinBundleId) => {
    const m = t().gems.skinShop
    const b = bundleOf(id)
    const price = bundlePrice(id, owned())
    const missing = bundleMissing(id, owned())
    const singles = missing.reduce((n, i) => n + (cosmeticPrice(i) ?? 0), 0)
    const last = bundleLastDay(id)
    const noteText = last ? m.offerNote(b.items.length, dayText(last)) : m.bundleNote(b.items.length)
    const button = () => {
      if (price === null) return h('span', { class: 'gem-bundle-done' }, m.complete)
      if (!signedIn()) {
        const signIn = ctx.signIn
        return signIn ? h('button', { class: 'btn confirm small', type: 'button', onclick: () => (playSfx('select'), later(signIn)) }, t().gems.shop.signIn.button) : null
      }
      if (!bundleOnSale(id, day())) return h('button', { class: 'btn small', type: 'button', disabled: true }, m.soon(dayText(SKIN_LAUNCH)))
      const short = offer.label(price)
      return h('button', { class: `btn confirm small${short ? ' gem-short' : ''}`, type: 'button', disabled: buying, onclick: () => buyPack(id) }, ...(short ?? [t().gems.shop.buy]))
    }
    return h(
      'div',
      { class: `gem-bundle${price === null ? ' done' : ''}${last ? ' offer' : ''}` },
      h('span', { class: 'gem-bundle-art' }, ...b.items.slice(0, 3).map((i) => h('img', { src: portraitUrl(SKINS[i].dexes[0]!), alt: '' }))),
      h(
        'div',
        { class: 'gem-bundle-text' },
        h('b', {}, bundleName(id)),
        h('small', {}, noteText),
        ...(price !== null
          ? [
              h('span', { class: 'gem-bundle-price' }, price < b.price ? h('s', {}, formatNumber(b.price)) : null, gemAmount(price)),
              h('small', { class: 'gem-bundle-save' }, price < b.price ? m.less(formatNumber(b.price - price)) : m.saves(formatNumber(singles - price))),
            ]
          : []),
      ),
      button(),
    )
  }

  const draw = (ms: number) => {
    raf = el.isConnected ? requestAnimationFrame(draw) : 0
    for (const [canvas, id] of cards) drawSkinCard(canvas, id, ms / 1000, shiny)
  }

  const paint = () => {
    const m = t().gems
    const now = day()
    cards.clear()
    const xmasIds = christmas()
    // The collection left the shop while the page was open.
    if (line === 'christmas' && xmasIds.length === 0) line = wearerLine()
    const group = line
    const natal = group === 'christmas'
    const lineSkins = natal ? xmasIds : skinsOf(group).filter((id) => shownOn(id, now, owned()) || now < SKIN_LAUNCH)
    const offers = SKIN_BUNDLE_IDS.filter((id) => bundleOf(id).days !== undefined && bundleOnSale(id, now) && bundlePrice(id, owned()) !== null)
    const bundle = natal ? null : lineBundle(group)
    const seg = (value: boolean) =>
      h(
        'button',
        { class: `shell-seg-option${shiny === value ? ' on' : ''}`, type: 'button', 'aria-pressed': String(shiny === value), onclick: () => shiny !== value && (playSfx('move'), (shiny = value), paint()) },
        value ? m.skinShop.shiny : m.skinShop.normal,
      )
    const pick = (g: Group) => line !== g && (playSfx('move'), (line = g), (chosen = null), (note = null), paint())
    const natalChip = () =>
      h(
        'button',
        { class: `gem-filter gem-line gem-natal${natal ? ' on' : ''}`, type: 'button', 'aria-pressed': String(natal), onclick: () => pick('christmas') },
        h('img', { class: 'gem-natal-icon', src: xmasPresent(), alt: '' }),
        m.skinShop.seasons.christmas,
      )
    const lineChip = (l: SkinLine) => {
      const first = skinsOf(l)[0]!
      const dex = SKINS[first].dexes[0]!
      return h(
        'button',
        { class: `gem-filter gem-line${line === l ? ' on' : ''}`, type: 'button', 'aria-pressed': String(line === l), onclick: () => pick(l) },
        h('img', { class: 'gem-line-face', src: portraitUrl(dex), alt: '' }),
        stageName(l, dex),
        skinsOf(l).some((id) => wearing(worn(), id)) ? h('em', { class: 'gem-line-on', 'aria-hidden': 'true' }, '●') : null,
      )
    }
    const scroll = el.parentElement?.scrollTop ?? 0
    const tryEl = h('aside', { class: `gem-side gem-try${chosen || note ? ' picked' : ''}` }, stage.el, info(), note ? h('p', { class: `gem-note${note.bad ? ' bad' : ''}`, role: 'status' }, note.text) : null)
    const filters = h('div', { class: 'gem-filters gem-lines', onscroll: () => (chipsLeft = filters.scrollLeft) }, ...present(xmasIds.length > 0 ? natalChip() : null), ...shownLines().map(lineChip))
    const guest = signedIn() ? null : signInCard(ctx)
    /** What comes after the fitting room when the sheet stacks them (`.gem-after`, style.css). */
    const after = (node: HTMLElement | null) => (node?.classList.add('gem-after'), node)
    el.classList.toggle('natal', natal)
    // The fitting room beside the page on a wide sheet. On a narrow one it comes in over the cards, and stays over them as they scroll once a skin is chosen;
    // the Christmas skins are many, so there it waits for a skin to be chosen, between the chips and the cards.
    el.replaceChildren(
      tryEl,
      h(
        'div',
        { class: 'gem-main' },
        ...present(
          natal ? null : guest,
          offers.length > 0 ? h('section', { class: 'gem-offers' }, h('span', { class: 'field-label' }, m.skinShop.offers), h('div', { class: 'gem-bundles' }, ...offers.map(bundleCard))) : null,
          h('div', { class: 'gem-section-head' }, h('span', { class: 'field-label' }, natal ? xmasLookWords().skins.title : m.skinShop.lines), h('div', { class: 'shell-seg gem-currency', role: 'group' }, seg(false), seg(true))),
          natal ? filters : null,
          natal ? h('p', { class: 'gem-natal-note' }, h('b', {}, xmasUntil()), h('span', { class: 'gem-natal-pitch' }, ' ', m.skinShop.pitch)) : null,
          after(natal ? xmasPacks({ day, status: () => status, signedIn, signIn: ctx.signIn, iconUrl, spend: confirm, say, buying: () => buying, short: offer.label }) : filters),
          after(h('div', { class: 'gem-items gem-skin-grid' }, ...lineSkins.map(card))),
          after(bundle ? h('div', { class: 'gem-bundles' }, bundleCard(bundle)) : null),
          after(natal ? h('small', { class: 'gem-info-hint' }, m.skinShop.forms) : null),
          after(natal ? guest : null),
        ),
      ),
    )
    if (el.parentElement) el.parentElement.scrollTop = scroll
    filters.scrollLeft = chipsLeft
    // The chosen card stays in view under the stage that just came in over it.
    if (reveal) {
      reveal = false
      el.style.setProperty('--try-h', `${tryEl.offsetHeight}px`)
      el.querySelector('.gem-item.chosen')?.scrollIntoView({ block: 'nearest' })
    }
    stage.start()
    if (raf === 0) raf = requestAnimationFrame(draw)
  }

  const off = onGems((s) => {
    status = s
    if (el.isConnected) paint()
  })

  return {
    el,
    show: (id) => {
      line = id === null ? firstGroup() : christmas().includes(id) ? 'christmas' : lineOf(id)
      chosen = id
      note = null
      reveal = id !== null
    },
    dispose: () => (off(), stage.dispose(), cancelAnimationFrame(raf), dialog?.dispose()),
    enter: () => {
      paint()
      // The packs draw the hat itself once the wearables' engine is in.
      if (christmas().length > 0) void loadWearables().then(() => el.isConnected && paint(), () => undefined)
      if (signedIn()) void fetchGems()
    },
    busy: () => dialog !== null || offer.busy(),
  }
}
