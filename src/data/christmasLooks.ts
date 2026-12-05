import { CHRISTMAS } from './christmas'
import type { CosmeticId } from './cosmetics'
import type { BackgroundId, FrameId, WallpaperId } from './style'

/**
 * Natal 2026's collection of looks: what the Boutique features on the event's
 * days (`ui/xmasShop.ts`) and where each piece comes from. The pieces
 * themselves live where their kind does (`WEARABLES`, `ARENA_EFFECTS`,
 * `STYLE_SHELF`); this is only the list, in the order the collection shows
 * them, and the dates.
 *
 * The sold ones are on sale from the opening through the grace (`XMAS_SALE`)
 * and leave the shop after it, to come back next Christmas (a new window
 * here); what a player bought or was given stays theirs. The Santa hat and
 * the snow trail were in the shop before the event and stay all year: they
 * only join the collection. The given ones (`price: null`) come as Mystery
 * Gifts from the fronts that give them (`XMAS_ORIGIN`), a `cosmetic` gift for
 * a look and a `style` gift for a Trainer Card style. The blizzard hunt's
 * second lap is a surprise (`XMAS_SURPRISES`): its pieces show only to who
 * has them or was let in on it (the first lap complete, `lapShows`).
 */

/** The days the collection's sold pieces are on sale (Brasília, both included). */
export const XMAS_SALE = { from: CHRISTMAS.from, to: CHRISTMAS.grace } as const

/** Where a piece that isn't sold comes from: a day's present, Delibird's sack, the community goal, the blizzard hunt or its second lap (the ten in Nightmare runs). */
export type XmasOrigin = 'daily' | 'sack' | 'goal' | 'hunt' | 'nightmare'

/** The origins the collection keeps to itself until the player is let in on them: the hunt's second lap, which only shows once the first is complete. */
export const XMAS_SURPRISES: readonly XmasOrigin[] = ['nightmare']

/** The collection's looks (gem shop cosmetics), in the order it shows them. */
export const XMAS_LOOKS = [
  'santaHat',
  'elfHat',
  'antlers',
  'treeStar',
  'snowBalloon',
  'snowTrail',
  'candyTrail',
  'giftTrail',
  'lightsTrail',
  'plateXmas',
  'spiritTitle',
  'santaTitle',
  'helperTitle',
  'blizzardTitle',
  'blizzardTerrorTitle',
  'bellEmote',
  'spawnGift',
  'spawnChimney',
  'koGifts',
  'goalBlizzard',
  'goalFireworks',
] as const satisfies readonly CosmeticId[]

export type XmasLookId = (typeof XMAS_LOOKS)[number]

/** A Trainer Card style of the collection, by its slot. */
export type XmasStyle = { slot: 'frame'; id: FrameId } | { slot: 'background'; id: BackgroundId } | { slot: 'wallpaper'; id: WallpaperId }

/** The collection's Trainer Card styles (`data/style.ts`), each a gift, with the day it shows from. */
export const XMAS_STYLES = [
  { slot: 'frame', id: 'christmas', origin: 'goal', from: CHRISTMAS.from },
  { slot: 'background', id: 'christmasSnow', origin: 'daily', from: CHRISTMAS.from },
  { slot: 'wallpaper', id: 'christmas', origin: 'daily', from: CHRISTMAS.from },
  { slot: 'frame', id: 'blizzard', origin: 'hunt', from: CHRISTMAS.from },
  { slot: 'background', id: 'blizzardNight', origin: 'nightmare', from: CHRISTMAS.from },
] as const satisfies readonly (XmasStyle & { origin: XmasOrigin; from: string })[]

/** Where each look that isn't sold comes from. */
export const XMAS_ORIGIN = {
  elfHat: 'sack',
  helperTitle: 'sack',
  spawnGift: 'daily',
  blizzardTitle: 'hunt',
  blizzardTerrorTitle: 'nightmare',
} as const satisfies Partial<Record<XmasLookId, XmasOrigin>>

/** Where look `id` comes from when it isn't sold, or null (it's sold, or it isn't the collection's). */
export const xmasOrigin = (id: CosmeticId): XmasOrigin | null => (Object.hasOwn(XMAS_ORIGIN, id) ? XMAS_ORIGIN[id as keyof typeof XMAS_ORIGIN] : null)

/** Whether a piece of `origin` is one of the collection's surprises (`XMAS_SURPRISES`). */
export const xmasSurprise = (origin: XmasOrigin | null) => origin !== null && XMAS_SURPRISES.includes(origin)

/** Whether the Boutique features the collection on Brasília `day`: while its pieces are on sale. */
export const xmasFeatured = (day: string) => day >= XMAS_SALE.from && day <= XMAS_SALE.to
