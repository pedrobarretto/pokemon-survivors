import { XMAS_LOOKS, xmasOrigin, xmasSurprise, type XmasLookId } from '../data/christmasLooks'
import type { CosmeticId } from '../data/cosmetics'
import type { DayKey } from '../game/day'
import { inSeason } from '../game/gems'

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
