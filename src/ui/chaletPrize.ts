import type { ChaletPrize } from '../data/chaletGifts'
import { isCosmeticId, slotOf } from '../data/cosmetics'
import { PLAYABLE } from '../data/hatchlings'
import { BAG_ITEMS, EVO_ITEMS } from '../data/shop'
import { formatPokeDollars, t } from '../i18n'
import { chaletWords } from '../i18n/natal/chalet'
import { bagIcon, coinIcon, eggIcon, itemArt } from '../render/art'
import { quickIcon } from '../render/chaletIcons'
import { gemIconUrl, slotIconUrl } from '../render/gemArt'
import { xmasIconUrl } from '../render/xmasIcons'
import { itemName } from './gemBits'
import { contentLine, styleIcon } from './gifts'
import { loadSave } from './save'

/**
 * What came out of a box, to show: its picture, its name in a few words and
 * a line under it (where it went). The kinds the chalet's boxes hold are
 * named here; any other gift a box may hold later reads as the gift box
 * would say it (`contentLine`).
 */
export const prizeView = (prize: ChaletPrize): { src: string; name: string; note: string } => {
  const w = chaletWords().open
  if (prize.kind === 'gems') return { src: gemIconUrl(), name: w.gems(prize.amount), note: w.landed }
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
