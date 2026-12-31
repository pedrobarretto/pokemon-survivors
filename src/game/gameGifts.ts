import { CARAVAN } from '../data/visitors'
import { CARAVAN_FRAME_ID } from './caravan'
import { goalGiftsVouched, isGoalGift, type PresentGoal } from './christmasGoal'
import { isSackGift, sackGiftList, sackGifts } from './christmasSack'
import type { DayKey } from './day'
import { festivalGiftsVouched, isFestivalGift, type FestivalTotals } from './festival'
import type { Gift, GiftContent } from './gifts'
import { hiddenGiftList, hiddenGifts, isHiddenGift } from './hiddenGifts'
import { dexGiftContents, dexGifts, isDexGift } from './dexRegions'
import { milestoneGiftContents, milestoneGifts } from './dexMilestones'
import { isMasteryGift, masteryGiftContents, masteryGifts } from './mastery'
import { HALLOWEEN_REWARDS, halloweenGiftId, halloweenGifts, HUNT_REWARDS, huntDone, huntGiftId, PUMPKABOO_GIFT } from './halloween'
import { shopGiftList, shopGifts } from './loyalty'
import type { Save } from './meta'
import { isSeasonGift, seasonGifts } from './seasonOneUnlocks'
import { isUltraGift, ultraGiftList, ultraGifts } from './ultraGifts'
import { isPathGift, pathGiftList, pathGifts } from './legendPaths'
import { isQuestGift, questGiftList, questGifts } from './questGifts'
import { blizzardGiftList, blizzardGifts, isBlizzardGift } from './blizzardHunt'
import { isLateGift, LATE_GIFT, lateGifts } from './christmasLate'
import { isNewYearGift, NEW_YEAR_GIFT, newYearGifts } from './newYearGift'

/**
 * Gifts the game makes itself, for guests too, worked out from the save so
 * they never touch the API: the Noite das Bruxas candy jar's and Caça aos
 * Fantasmas' rewards, and the Kecleon Shop's loyalty card and Department
 * Store rewards, the hidden zones' finds (`game/hiddenGifts.ts`), Temporada 1's families found outside an egg (`game/seasonOneUnlocks.ts`), Poipole for the Ultra Beasts (`game/ultraGifts.ts`), the regional Pokédexes' titles and frame (`game/dexRegions.ts`), the National Dex's catch milestones (`game/dexMilestones.ts`), the mastery's title (`game/mastery.ts`), the legend paths' legends (`game/legendPaths.ts`) and Natal 2026's Caça da Nevasca (`game/blizzardHunt.ts`), Saco do Delibird (`game/christmasSack.ts`) and apology egg (`game/christmasLate.ts`), and New Year 2027's present (`game/newYearGift.ts`). Their ids are the game's own (`isGameGift`), never claimed
 * in the API. A Festival da Praça's gifts are the game's too, but follow the
 * pot the API sums (`festivalGifts` in `game/festival.ts`), as Natal 2026's Meta da comunidade's follow the presents it
 * sums (`goalGifts` in `game/christmasGoal.ts`). Pure; shared with the API.
 */

/** The game's gifts waiting to be opened on `day` (Brasília's); `localDay` is the device's own, which only New Year's present follows. */
export const gameGifts = (save: Save, day: DayKey, localDay: DayKey): Gift[] => [...halloweenGifts(save, day), ...shopGifts(save), ...hiddenGifts(save), ...seasonGifts(save), ...dexGifts(save), ...milestoneGifts(save), ...masteryGifts(save), ...ultraGifts(save), ...pathGifts(save), ...questGifts(save), ...blizzardGifts(save), ...sackGifts(save), ...lateGifts(save, day), ...newYearGifts(save, localDay)]

/** Whether a gift id is one of the game's own (not the API's to claim). */
export const isGameGift = (id: string) => id.startsWith('halloween2026:') || id.startsWith('loyalty:') || id.startsWith('shop:') || isHiddenGift(id) || isSeasonGift(id) || isFestivalGift(id) || isDexGift(id) || isMasteryGift(id) || isUltraGift(id) || isPathGift(id) || isQuestGift(id) || isBlizzardGift(id) || isGoalGift(id) || isSackGift(id) || isLateGift(id) || isNewYearGift(id)

/**
 * Every id the game gives (or vouches for) and what it brought, for `save`:
 * a candy jar reward only once the jar holds its candies and the hunt's only
 * once every night boss fell, as `halloweenGifts` asks before granting them.
 */
const gameGiftContents = (save: Save): ReadonlyMap<string, GiftContent> =>
  new Map<string, GiftContent>([
    ...HALLOWEEN_REWARDS.flatMap((r, i) => (save.halloween.candies >= r.candies ? [[halloweenGiftId(i), r.content] as const] : [])),
    ...(huntDone(save.halloween) ? HUNT_REWARDS.map((c, i) => [huntGiftId(i), c] as const) : []),
    [PUMPKABOO_GIFT.id, PUMPKABOO_GIFT.content],
    ...shopGiftList().map((g) => [g.id, g.content] as const),
    ...hiddenGiftList(save).map((g) => [g.id, g.content] as const),
    ...dexGiftContents(),
    ...milestoneGiftContents(),
    ...masteryGiftContents(save),
    ...ultraGiftList(save).map((g) => [g.id, g.content] as const),
    ...pathGiftList(save).map((g) => [g.id, g.content] as const),
    ...questGiftList(save).map((g) => [g.id, g.content] as const),
    ...blizzardGiftList(save).map((g) => [g.id, g.content] as const),
    ...sackGiftList(save).map((g) => [g.id, g.content] as const),
    [LATE_GIFT.id, LATE_GIFT.content],
    [NEW_YEAR_GIFT.id, NEW_YEAR_GIFT.content],
    // Not a gift: the id a caravan purchase leaves to vouch for Meowth's frame, which the style shelf never sells.
    [CARAVAN_FRAME_ID, { kind: 'style', style: { slot: 'frame', id: CARAVAN.frame.id } }],
  ])

/**
 * The game-made gifts the save applied (their ids are in its `gifts`), as
 * `keepGiven` takes them: the API runs `keepGiven` with these besides the
 * player's own gifts, so a title or a frame the game gave (the Pumpkin King,
 * the VIP Customer, the Tycoon, Meowth's frame…) isn't taken for an edit.
 * These rewards follow progress the device reports (candies, night bosses,
 * stamps, the shop's level, the hidden zones found, the Pokédex, the paths' progress), which the API trusts the same way. Festival
 * gifts count only with the API's own `festival` totals (`festivalGiftsVouched`), and Natal 2026's Meta da comunidade's
 * only with the sum the API keeps and its own day (`christmasGoal`, `goalGiftsVouched`).
 */
export const gameGiftsApplied = (save: Save, festival: FestivalTotals = { pots: {}, given: {} }, christmasGoal: Pick<PresentGoal, 'presents' | 'day'> | null = null): Pick<Gift, 'id' | 'content'>[] => {
  const contents = gameGiftContents(save)
  return [
    ...save.gifts.flatMap((id) => {
      const content = contents.get(id)
      return content ? [{ id, content }] : []
    }),
    ...festivalGiftsVouched(save, festival),
    ...(christmasGoal ? goalGiftsVouched(save, christmasGoal) : []),
  ]
}
