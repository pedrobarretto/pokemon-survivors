import { rarityOf, wearing } from '../arena/gemShop'
import { xmasShown } from '../arena/xmasCollection'
import { XMAS_SALE, XMAS_STYLES, xmasFeatured, xmasOrigin, xmasSurprise, type XmasLookId } from '../data/christmasLooks'
import { cosmeticPrice, type CosmeticId, type Look } from '../data/cosmetics'
import { bundleDef, type LookBundleId } from '../data/lookBundles'
import { isSkinId, SKINS } from '../data/skinCatalog'
import { playSfx } from '../engine/audio'
import { fromStrings, lazy } from '../engine/pixelart'
import type { DayKey } from '../game/day'
import { lapShows } from '../game/blizzardHunt'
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
import './xmasShop.css'

/**
 * Natal 2026's collection in the Boutique's Loja (`ui/gemShop.ts`), on the
 * days its pieces are on sale (`xmasFeatured`: the opening through the
 * grace; any other day the Loja is what it was): a featured section over
 * the Vitrine do dia with the Pacote de Natal, every look of the collection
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
}

/** The collection's pack. */
const PACK: LookBundleId = 'christmasPack'

/** A string of lights, 16×5: the section's top edge (repeated). */
const garland = lazy(() =>
  fromStrings(['gggggggggggggggg', '.r..g..y...g.b..', 'rrr...yyy...bbb.', 'rwr...ywy...bwb.', '.r.....y.....b..'], { g: '#1c5a2c', r: '#f04848', y: '#f8d030', b: '#58c8f8', w: '#ffffff' }).toDataURL(),
)

/** A little wrapped present, 9×9: the tag of what comes as one. */
const present = lazy(() =>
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
  const originTag = (origin: keyof typeof w.collection.origin) => h('small', { class: 'gem-item-tag xmas-origin' }, h('img', { src: present(), alt: '' }), w.collection.origin[origin])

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

  const styleCard = (s: (typeof XMAS_STYLES)[number]) => {
    const names: Readonly<Record<string, string>> = t().mart.styles[s.slot]
    return h(
      'div',
      { class: `xmas-style${hasStyle(s) ? ' owned' : ''}` },
      styleArt(s),
      h('span', { class: 'xmas-style-text' }, h('small', {}, w.collection.kinds[s.slot]), h('b', {}, names[s.id] ?? s.id), hasStyle(s) ? h('small', { class: 'gem-item-tag xmas-yours' }, w.collection.owned) : originTag(s.origin)),
    )
  }

  /** The pack: its items' faces, what it costs this account now against buying them one by one, and its button. */
  const pack = () => {
    if (!bundleOnSale(PACK, day)) return null
    const def = bundleDef(PACK)
    const price = bundlePrice(PACK, owned)
    const missing = bundleMissing(PACK, owned)
    const singles = missing.reduce((n, i) => n + (cosmeticPrice(i) ?? 0), 0)
    const art = (id: CosmeticId) => h('img', { class: isSkinId(id) ? 'face' : '', src: isSkinId(id) ? portraitUrl(SKINS[id].dexes[0]!) : o.iconUrl(id), alt: '', title: itemName(id) })
    const buy = () => {
      if (price === null) return
      o.spend(w.pack.confirm(missing.length, formatNumber(price)), price, async () => {
        const res = await buyBundle(PACK)
        if (res.ok) return (playSfx('buy'), o.say(w.pack.bought))
        playSfx('denied')
        if (res.why === 'gems') void fetchGems()
        o.say(res.why === 'owned' ? w.pack.bought : { gems: m.shop.short(formatNumber(Math.max(1, price - (o.status()?.balance ?? 0)))), unsold: m.shop.unsold, busy: m.shop.busy, banned: m.shop.banned, offline: m.shop.offline }[res.why], res.why !== 'owned')
      })
    }
    const button = () => {
      if (price === null) return h('span', { class: 'gem-bundle-done' }, w.pack.complete)
      const signIn = o.signIn
      if (!o.signedIn()) return signIn ? h('button', { class: 'btn confirm small', type: 'button', onclick: () => (playSfx('select'), later(signIn)) }, m.shop.signIn.button) : null
      return h('button', { class: 'btn confirm small', type: 'button', disabled: o.buying(), onclick: buy }, m.shop.buy)
    }
    return h(
      'div',
      { class: `gem-bundle xmas-pack${price === null ? ' done' : ''}` },
      h('span', { class: 'xmas-pack-art' }, ...def.items.map(art)),
      h(
        'div',
        { class: 'gem-bundle-text' },
        h('b', {}, w.pack.name),
        h('small', {}, def.items.map(itemName).join(' + ')),
        ...(price !== null
          ? [
              h('span', { class: 'gem-bundle-price' }, price < def.price ? h('s', {}, formatNumber(def.price)) : null, gemAmount(price)),
              h('small', { class: 'gem-bundle-save' }, price < def.price ? w.pack.less(formatNumber(def.price - price)) : w.pack.saves(formatNumber(singles - price))),
            ]
          : [h('small', {}, w.pack.note(def.items.length))]),
      ),
      button(),
    )
  }

  return h(
    'section',
    { class: 'xmas-collection', style: `--xmas-garland:url(${garland()})` },
    h(
      'div',
      { class: 'xmas-head' },
      h('span', { class: 'xmas-head-text' }, h('b', {}, w.collection.title), h('small', {}, w.collection.until(formatDay(XMAS_SALE.to)))),
      h('span', { class: 'xmas-count', title: w.collection.haveLabel, 'aria-label': `${w.collection.haveLabel}: ${w.collection.have(have, looks.length + styles.length)}` }, w.collection.have(have, looks.length + styles.length)),
    ),
    pack(),
    h('div', { class: 'xmas-strip' }, ...looks.map(card)),
    h('span', { class: 'field-label xmas-label' }, w.collection.styles),
    h('div', { class: 'xmas-styles' }, ...styles.map(styleCard)),
  )
}
