import type { ChaletPrize } from '../data/chaletGifts'
import { isCosmeticId, slotOf } from '../data/cosmetics'
import type { FurnitureId } from '../data/furniture'
import { PLAYABLE } from '../data/hatchlings'
import { isXmasPlush, plushFamily, plushForm } from '../data/plushes'
import { BAG_ITEMS, EVO_ITEMS } from '../data/shop'
import { formatPokeDollars, t } from '../i18n'
import { chaletWords } from '../i18n/natal/chalet'
import { linkWords } from '../i18n/natal/links'
import { realmNatalWords } from '../i18n/natal/realm'
import { natalIconUrl } from '../natalIcons'
import { bagIcon, coinIcon, eggIcon, itemArt } from '../render/art'
import { quickIcon } from '../render/chaletIcons'
import { gemIconUrl, slotIconUrl } from '../render/gemArt'
import { xmasIconUrl } from '../render/xmasIcons'
import { itemName } from './gemBits'
import { contentLine, styleIcon } from './gifts'
import { loadSave } from './save'

/** A piece of furniture's name (as `pieceName` in `realm/furniture.ts` says it, without the Realm's chunk: the chalet's window opens boxes in the lobby). */
const furnitureName = (id: FurnitureId): string => {
  const family = plushFamily(id)
  if (family) return isXmasPlush(family) ? realmNatalWords().plush(plushForm(family).name) : t().furniture.plush(plushForm(family).name)
  const names: Readonly<Record<string, string>> = t().furniture.names
  return names[id] ?? id
}

/** How long a piece's art is waited for before its stand-in is shown (ms), and how often it's asked. */
const ART_WAIT = { ms: 6000, every: 80 } as const

/**
 * A piece of furniture as the base draws it (`pieceIcon`: its PNG, or a plush
 * sewn from its Pokémon's sprite), once its art is in. The base's renderer is
 * the Realm's chunk, so it's loaded here on the first ask.
 */
const furnitureArt = async (id: FurnitureId): Promise<HTMLCanvasElement | null> => {
  try {
    const { pieceIcon } = await import('../render/base')
    const started = performance.now()
    for (;;) {
      const { canvas, ready } = pieceIcon(id)
      if (ready || performance.now() - started > ART_WAIT.ms) return canvas
      await new Promise((done) => setTimeout(done, ART_WAIT.every))
    }
  } catch {
    return null
  }
}

/**
 * What came out of a box, to show: its picture, its name in a few words and
 * a line under it (where it went). The kinds the chalet's boxes hold are
 * named here; any other gift a box may hold later reads as the gift box
 * would say it (`contentLine`). `art`, when a prize has it, is its own
 * drawing, on its way: whoever shows the prize asks for it ahead and draws it
 * in `src`'s place once it lands.
 */
export const prizeView = (prize: ChaletPrize): { src: string; name: string; note: string; art?: () => Promise<HTMLCanvasElement | null> } => {
  const w = chaletWords().open
  if (prize.kind === 'gems') return { src: gemIconUrl(), name: w.gems(prize.amount), note: w.landed }
  if (prize.kind === 'furniture') {
    const id = prize.id
    return { src: natalIconUrl('presentWhite'), name: furnitureName(id), note: linkWords().furniture, art: () => furnitureArt(id) }
  }
  const c = prize.content
  switch (c.kind) {
    case 'coins':
      return { src: coinIcon(2), name: formatPokeDollars(c.amount), note: w.landed }
    case 'bag':
      return { src: bagIcon(c.item), name: `${c.count}× ${BAG_ITEMS[c.item].name}`, note: w.landed }
    case 'egg':
      return { src: eggIcon(c.tier), name: t().eggs.tiers[c.tier], note: w.landed }
    case 'evoItem':
      return { src: itemArt(c.item), name: EVO_ITEMS[c.item].name, note: w.landed }
    case 'style': {
      const names: Readonly<Record<string, string>> = t().mart.styles[c.style.slot]
      return { src: styleIcon(c.style), name: names[c.style.id] ?? c.style.id, note: w.landed }
    }
    case 'cosmetic':
      return isCosmeticId(c.id) ? { src: xmasIconUrl(c.id) ?? slotIconUrl(slotOf(c.id)), name: itemName(c.id), note: w.wardrobe } : { src: contentLine({ content: c }).src, name: c.id, note: w.wardrobe }
    case 'quick':
      return { src: quickIcon(), name: w.quick(c.count), note: w.landed }
    case 'cap':
      return { src: itemArt('bottleCap'), name: w.cap, note: w.capFor(PLAYABLE[loadSave().partner].name) }
    default: {
      const line = contentLine({ content: c })
      return { src: line.src, name: line.text.replace(/[*_]/g, ''), note: w.landed }
    }
  }
}
