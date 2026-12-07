import { XMAS_LOOKS, xmasFeatured, xmasOrigin, xmasSurprise, type XmasLookId } from '../data/christmasLooks'
import type { CosmeticId } from '../data/cosmetics'
import { lineOf, SKIN_IDS, SKINS, type SkinDef, type SkinId, type SkinLine } from '../data/skinCatalog'
import type { DayKey } from '../game/day'
import { inSeason } from '../game/gems'
import { shownOn } from './gemShop'

/**
 * The looks of Natal 2026's collection (`data/christmasLooks.ts`) the
 * Boutique shows on Brasília `day`, in the collection's order: a sold one on
 * its days in the shop, one that comes as a present once its day came (every
 * one from the opening, today), and whatever the account owns. A surprise
 * (`xmasSurprise`: the blizzard hunt's second lap) shows only with
 * `surprises` (the player was let in on it) or once owned.
 */
export const xmasShown = (day: DayKey, owned: ReadonlySet<CosmeticId>, surprises = false): XmasLookId[] =>
  XMAS_LOOKS.filter((id) => owned.has(id) || (inSeason(id, day) && (surprises || !xmasSurprise(xmasOrigin(id)))))

/**
 * The Christmas skins (the catalog's `christmas` series) the Boutique puts
 * together on Brasília `day`: every one on sale and any the account owns, the
 * partner's line first, then the lines the player has (`has`), then the rest,
 * each in the catalog's order. None on a day the collection isn't featured.
 */
export const xmasSkins = (day: DayKey, owned: ReadonlySet<CosmeticId>, partner: string | null = null, has: (line: SkinLine) => boolean = () => true): SkinId[] => {
  if (!xmasFeatured(day)) return []
  const rank = (id: SkinId) => (lineOf(id) === partner ? 0 : has(lineOf(id)) ? 1 : 2)
  return SKIN_IDS.filter((id) => {
    const def: SkinDef = SKINS[id]
    return def.season === 'christmas' && shownOn(id, day, owned)
  }).sort((a, b) => rank(a) - rank(b))
}
