import { XMAS_LOOKS, type XmasLookId } from '../data/christmasLooks'
import type { CosmeticId } from '../data/cosmetics'
import type { DayKey } from '../game/day'
import { inSeason } from '../game/gems'

/**
 * The looks of Natal 2026's collection (`data/christmasLooks.ts`) the
 * Boutique shows on Brasília `day`, in the collection's order: a sold one on
 * its days in the shop, one that comes as a present once its day came (the
 * hunt's title, from the second week), and whatever the account owns.
 */
export const xmasShown = (day: DayKey, owned: ReadonlySet<CosmeticId>): XmasLookId[] => XMAS_LOOKS.filter((id) => owned.has(id) || inSeason(id, day))
