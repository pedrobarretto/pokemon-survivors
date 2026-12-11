import { rarityOf, wearing } from '../arena/gemShop'
import { xmasShown, xmasSkins } from '../arena/xmasCollection'
import { XMAS_SALE, XMAS_STYLES, xmasFeatured, xmasOrigin, xmasSurprise, type XmasLookId } from '../data/christmasLooks'
import { cosmeticPrice, type CosmeticId, type Look } from '../data/cosmetics'
import { bundleDef, LOOK_BUNDLE_IDS, type LookBundleId } from '../data/lookBundles'
import { PLAYABLE } from '../data/hatchlings'
import { isSkinId, lineOf, SKINS, type SkinId, type SkinLine } from '../data/skinCatalog'
import { playSfx } from '../engine/audio'
import { fromStrings, lazy } from '../engine/pixelart'
import type { DayKey } from '../game/day'
import { lapShows } from '../game/blizzardHunt'
import { canPlay } from '../game/capture'
import { bundleMissing, bundleOnSale, bundlePrice, type GemsStatus } from '../game/gems'
import { buyBundle, fetchGems, ownedSet } from '../gems'
import { formatDay, formatNumber, t } from '../i18n'
import { xmasLookWords } from '../i18n/natal/cosmetics'
import { styleThumb } from '../render/card'
import { wallpaperUrl } from '../render/cosmetics'
import { portraitUrl } from '../render/sprites'
import { h, later } from './dom'
import { gemAmount, itemName } from './gemBits'
import { loadSave } from './save'
import { drawSkinCard, SKIN_CARD } from './skinCard'
import './xmasShop.css'

/**
 * Natal 2026's collection in the Boutique's Loja (`ui/gemShop.ts`), on the
 * days its pieces are on sale (`xmasFeatured`: the opening through the
 * grace; any other day the Loja is what it was): a featured section over
 * the Vitrine do dia with the Christmas skins (`xmasSkins`: a tap opens one
 * on the Skins page, `ui/skinShop.ts`, whose Natal group holds them all), the
 * packs (`xmasPacks`: the Coleção Completa and the Pacote de Natal, on the Skins page too), every look of the collection
 * (`XMAS_LOOKS`: a tap chooses it in the Loja's preview, where it's tried
 * on, bought or worn) and the Trainer Card's styles. A piece that isn't
 * sold wears where it comes from instead of a price (`XMAS_ORIGIN`), and
 * shows only once its day came (every one from the opening, today; the hunt's
 * second lap's only once that lap shows, `lapShows`). The
 * rules are the shop's own (`inSeason`, `bundlePrice`); this only draws.
 */

/** What the section needs from the Loja holding it. */
export type XmasShopContext = {
  day: () => DayKey
  status: () => GemsStatus | null
  signedIn: () => boolean
  signIn: (() => void) | null
  worn: () => Look
  chosen: () => CosmeticId | null
  /** Chooses a look in the Loja's preview (its stage and its button), bringing it into view. */
  choose: (id: CosmeticId) => void
  /** A look's card art (the Loja's: a wearable's own icon, a slot's otherwise). */
  iconUrl: (id: CosmeticId) => string
  rarityColor: (id: CosmeticId) => string
  /** Asks before spending `price` gems on `text`, then runs `buy` (the Loja's confirm; short of gems, its pack offer). */
  spend: (text: string, price: number, buy: () => Promise<void>) => void
  say: (text: string, bad?: boolean) => void
  buying: () => boolean
  /** The way to the Skins page, on a skin or (null) its Natal group; null where there's none. */
  skins: ((id: SkinId | null) => void) | null
  /** A buy button's words when the balance can't reach `price` (the gems missing and the pack that covers them); null within reach. */
  short: (price: number) => (string | Node)[] | null
}

/** What the packs' cards need: the Skins page holds them too. */
export type XmasPackContext = Pick<XmasShopContext, 'day' | 'status' | 'signedIn' | 'signIn' | 'iconUrl' | 'spend' | 'say' | 'buying' | 'short'>

/** The pack the pair puts forward. */
const STAR: LookBundleId = 'christmasCollection'

/** A string of lights, 16×5: the section's top edge (repeated). */
const garland = lazy(() =>
  fromStrings(['gggggggggggggggg', '.r..g..y...g.b..', 'rrr...yyy...bbb.', 'rwr...ywy...bwb.', '.r.....y.....b..'], { g: '#1c5a2c', r: '#f04848', y: '#f8d030', b: '#58c8f8', w: '#ffffff' }).toDataURL(),
)

/** A little wrapped present, 9×9: the tag of what comes as one. */
export const xmasPresent = lazy(() =>
  fromStrings(['..y...y..', '...y.y...', 'rrrryrrrr', 'rrrryrrrr', 'yyyyyyyyy', 'rrrryrrrr', 'rrrryrrrr', 'rrrryrrrr', 'ddddydddd'], { r: '#e02838', y: '#f8d030', d: '#a01c28' }).toDataURL(),
)

/** Where a look comes from, as a sentence, when it isn't sold (the Loja's info shows it in the buy button's place); null for a sold one. */
export const xmasHow = (id: CosmeticId): string | null => {
  const origin = xmasOrigin(id)
  return origin && xmasLookWords().collection.how[origin]
}

/** A Trainer Card style's picture: the frame round the snowy sky, the sky alone, the wallpaper's tile. */
const styleArt = (style: (typeof XMAS_STYLES)[number]) => {
  if (style.slot === 'wallpaper') return h('span', { class: 'xmas-style-art tile', style: `background-image:url(${wallpaperUrl(style.id)})` })
  const thumb = style.slot === 'frame' ? styleThumb(style.id, style.id === 'blizzard' ? 'snow' : 'christmasSnow', 40, 50) : styleThumb(null, style.id, 40, 50)
  return h('span', { class: 'xmas-style-art' }, h('img', { src: thumb.toDataURL(), alt: '' }))
}

/** Whether the player has the Pokémon a skin's line starts from. */
export const hasLine = (line: SkinLine) => canPlay(loadSave(), line)

/** The Christmas skins as this player sees them (`xmasSkins`): their partner's first, then the Pokémon they have. */
export const xmasSkinsShown = (day: DayKey, owned: ReadonlySet<CosmeticId>) => xmasSkins(day, owned, loadSave().partner, hasLine)

/** "Você ainda não tem Togepi", when the player lacks the Pokémon a skin dresses; null when they have it. */
export const lacksText = (id: SkinId) => (hasLine(lineOf(id)) ? null : xmasLookWords().skins.lacks(PLAYABLE[lineOf(id)].line[0].name))

/** The collection's last day in the shop, as a line. */
export const xmasUntil = () => xmasLookWords().collection.until(formatDay(XMAS_SALE.to))

/** A pack: the faces of what it brings (what the account owns faded), what it costs it now against buying them one by one, and its button. `star`: the one the pair puts forward. */
const packCard = (o: XmasPackContext, id: LookBundleId, star: boolean) => {
  const m = t().gems
  const w = xmasLookWords()
  const words = w.packs[id]
  const owned = ownedSet(o.status())
  const { items, price: full } = bundleDef(id)
  const skins = items.filter(isSkinId)
  const rest = items.filter((i) => !isSkinId(i))
  const price = bundlePrice(id, owned)
  const missing = bundleMissing(id, owned)
  const singles = missing.reduce((n, i) => n + (cosmeticPrice(i) ?? 0), 0)
  const art = (i: CosmeticId) =>
    h('img', { class: `${isSkinId(i) ? 'face' : ''}${price !== null && owned.has(i) ? ' had' : ''}`, src: isSkinId(i) ? portraitUrl(SKINS[i].dexes.at(-1)!) : o.iconUrl(i), alt: '', title: itemName(i) })
  const buy = () => {
    if (price === null) return
    o.spend(words.confirm(missing.length, formatNumber(price)), price, async () => {
      const res = await buyBundle(id)
      if (res.ok) return (playSfx('buy'), o.say(words.bought))
      playSfx('denied')
      if (res.why === 'gems') void fetchGems()
      o.say(res.why === 'owned' ? words.bought : { gems: m.shop.short(formatNumber(Math.max(1, price - (o.status()?.balance ?? 0)))), unsold: m.shop.unsold, busy: m.shop.busy, banned: m.shop.banned, offline: m.shop.offline }[res.why], res.why !== 'owned')
    })
  }
  const button = () => {
    if (price === null) return h('span', { class: 'gem-bundle-done' }, w.pack.complete)
    const signIn = o.signIn
    if (!o.signedIn()) return signIn ? h('button', { class: 'btn confirm small', type: 'button', onclick: () => (playSfx('select'), later(signIn)) }, m.shop.signIn.button) : null
    const short = o.short(price)
    return h('button', { class: `btn confirm small${short ? ' gem-short' : ''}`, type: 'button', disabled: o.buying(), onclick: buy }, ...(short ?? [m.shop.buy]))
  }
  return h(
    'div',
    { class: `xmas-pack${star ? ' star' : ''}${price === null ? ' done' : ''}` },
    price !== null ? h('em', { class: 'xmas-pack-off' }, w.pack.off(Math.round((1 - price / singles) * 100))) : null,
    h('b', { class: 'xmas-pack-name' }, words.name),
    h('span', { class: 'xmas-pack-art' }, ...skins.map(art), ...rest.map(art)),
    h('small', { class: 'xmas-pack-contents' }, [w.pack.skins(skins.length), ...rest.map(itemName)].join(' + ')),
    ...(price !== null
      ? [
          h('span', { class: 'xmas-pack-price' }, h('s', {}, formatNumber(singles)), gemAmount(price)),
          h('small', { class: 'xmas-pack-save' }, price < full ? w.pack.less(formatNumber(full - price)) : w.pack.saves(formatNumber(singles - price))),
        ]
      : []),
    button(),
  )
}

/** The collection's two packs side by side, the Coleção Completa (every skin) put forward; null off their days. */
export const xmasPacks = (o: XmasPackContext): HTMLElement | null => {
  const packs = LOOK_BUNDLE_IDS.filter((id) => bundleOnSale(id, o.day()))
  return packs.length === 0 ? null : h('div', { class: 'xmas-packs' }, ...packs.map((id) => packCard(o, id, id === STAR)))
}

/** The Boutique's Christmas section, or null on a day the collection isn't featured. */
export const xmasCollection = (o: XmasShopContext): HTMLElement | null => {
  const day = o.day()
  if (!xmasFeatured(day)) return null
  const m = t().gems
  const w = xmasLookWords()
  const status = o.status()
  const owned = ownedSet(status)
  const save = loadSave()
  // The hunt's second lap is a surprise: its pieces show once its page does (the first lap complete), or to who has them.
  const surprises = lapShows(save.christmas, 'nightmare')
  const looks = xmasShown(day, owned, surprises)
  const hasStyle = (s: (typeof XMAS_STYLES)[number]) => (save.style.owned[s.slot] as readonly string[]).includes(s.id)
  const styles = XMAS_STYLES.filter((s) => s.from <= day && (surprises || !xmasSurprise(s.origin) || hasStyle(s)))
  const have = looks.filter((id) => owned.has(id)).length + styles.filter(hasStyle).length

  /** What stands in a price's place on something given: a present and where it comes from. */
  const originTag = (origin: keyof typeof w.collection.origin) => h('small', { class: 'gem-item-tag xmas-origin' }, h('img', { src: xmasPresent(), alt: '' }), w.collection.origin[origin])

  const card = (id: XmasLookId) => {
    const mine = owned.has(id)
    const price = cosmeticPrice(id)
    const origin = xmasOrigin(id)
    const tag = wearing(o.worn(), id) ? h('small', { class: 'gem-item-tag' }, m.shop.equipped) : mine ? h('small', { class: 'gem-item-tag' }, m.shop.owned) : origin ? originTag(origin) : h('small', { class: 'gem-item-tag' }, price === null ? m.shop.unsold : gemAmount(price))
    return h(
      'button',
      {
        class: `gem-item xmas-item ${rarityOf(id)}${o.chosen() === id ? ' chosen' : ''}${mine ? ' owned' : ''}`,
        type: 'button',
        style: `--rarity:${o.rarityColor(id)}`,
        'aria-pressed': String(o.chosen() === id),
        onclick: () => (playSfx('move'), o.choose(id)),
      },
      h('span', { class: 'gem-item-art' }, h('img', { src: o.iconUrl(id), alt: '' })),
      h('b', { class: 'gem-item-name' }, itemName(id)),
      tag,
    )
  }

  /** The Christmas skins, each walking: a row to swipe, and the way to all of them on the Skins page. */
  const skinsRow = () => {
    const go = o.skins
    const skins = xmasSkinsShown(day, owned)
    if (!go || skins.length === 0) return null
    const cards = skins.map((id) => {
      const canvas = h('canvas', { class: 'xmas-skin-canvas', width: SKIN_CARD.w, height: SKIN_CARD.h })
      const price = cosmeticPrice(id)
      const tag = wearing(o.worn(), id) ? m.shop.equipped : owned.has(id) ? m.shop.owned : price === null ? m.shop.unsold : gemAmount(price)
      const el = h(
        'button',
        { class: `gem-item xmas-skin ${rarityOf(id)}${owned.has(id) ? ' owned' : ''}`, type: 'button', style: `--rarity:${o.rarityColor(id)}`, onclick: () => (playSfx('move'), go(id)) },
        h('span', { class: 'gem-skin-art' }, canvas),
        h('b', { class: 'gem-item-name' }, itemName(id)),
        h('small', { class: 'gem-item-tag' }, tag),
      )
      return { id, canvas, el }
    })
    const row = h(
      'div',
      { class: 'xmas-skins' },
      h(
        'div',
        { class: 'xmas-head' },
        h('span', { class: 'field-label xmas-label' }, w.skins.title),
        h('button', { class: 'xmas-all', type: 'button', onclick: () => (playSfx('move'), go(null)) }, `${w.skins.all(skins.length)} ▶`),
      ),
      h('div', { class: 'xmas-strip' }, ...cards.map((c) => c.el)),
    )
    // Draws while it's on the page: a repaint makes a new row, and this one stops.
    const draw = (ms: number) => {
      if (!row.isConnected) return
      requestAnimationFrame(draw)
      for (const c of cards) drawSkinCard(c.canvas, c.id, ms / 1000, false)
    }
    requestAnimationFrame(draw)
    return row
  }

  const styleCard = (s: (typeof XMAS_STYLES)[number]) => {
    const names: Readonly<Record<string, string>> = t().mart.styles[s.slot]
    return h(
      'div',
      { class: `xmas-style${hasStyle(s) ? ' owned' : ''}` },
      styleArt(s),
      h('span', { class: 'xmas-style-text' }, h('small', {}, w.collection.kinds[s.slot]), h('b', {}, names[s.id] ?? s.id), hasStyle(s) ? h('small', { class: 'gem-item-tag xmas-yours' }, w.collection.owned) : originTag(s.origin)),
    )
  }

  return h(
    'section',
    { class: 'xmas-collection', style: `--xmas-garland:url(${garland()})` },
    h(
      'div',
      { class: 'xmas-head' },
      h('span', { class: 'xmas-head-text' }, h('b', {}, w.collection.title), h('small', {}, xmasUntil())),
    ),
    skinsRow(),
    xmasPacks(o),
    h(
      'div',
      { class: 'xmas-head' },
      h('span', { class: 'field-label xmas-label' }, w.skins.looks),
      h('span', { class: 'xmas-count', title: w.collection.haveLabel, 'aria-label': `${w.collection.haveLabel}: ${w.collection.have(have, looks.length + styles.length)}` }, w.collection.have(have, looks.length + styles.length)),
    ),
    h('div', { class: 'xmas-strip' }, ...looks.map(card)),
    h('span', { class: 'field-label xmas-label' }, w.collection.styles),
    h('div', { class: 'xmas-styles' }, ...styles.map(styleCard)),
  )
}
