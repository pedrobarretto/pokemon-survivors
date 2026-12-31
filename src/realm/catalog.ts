import { FURNITURE, FURNITURE_IDS, FURNITURE_SETS, type FurnitureCounts, type FurnitureId, type FurnitureSet } from '../data/furniture'
import { soldOn } from '../data/furnitureDef'
import { LEGEND_PAINTINGS } from '../data/furnitureSets/paintings'
import type { LegendId } from '../data/legends'
import { MINIGAMES, type MinigameId, type Trophy } from '../data/minigames'
import { STAMP_MILESTONES } from '../data/realmStamps'
import { dayNumber, type DayKey } from '../game/day'
import { dollLegend, onSale } from './placement'
import { statuePiece } from './statues'
import { statueAt } from '../game/mastery'
import type { PlayableId } from '../data/hatchlings'

/**
 * Bibarel's catalog as pure rules (`ui/carpentry.ts`): the pages are the
 * collections (`FURNITURE_SETS`, Club Penguin catalog style), filtered by
 * where a piece goes (`shelfOf`) and by what it costs (₽ or gems); a piece
 * dated within `FRESH_DAYS` wears NOVO and leads its page.
 */

/** Where a piece goes, as the catalog's secondary filter: the room's styles (wallpaper, flooring) share one. */
export const SHELVES = ['floor', 'rug', 'top', 'wall', 'style'] as const
export type Shelf = (typeof SHELVES)[number]

export type ShelfFilter = 'all' | Shelf
export type PayFilter = 'all' | 'coins' | 'gems'

/** How many days from its `from` a piece is NOVO. */
export const FRESH_DAYS = 14

export const shelfOf = (id: FurnitureId): Shelf => {
  const kind = FURNITURE[id].kind
  return kind === 'wallpaper' || kind === 'flooring' ? 'style' : kind
}

/** What a piece is paid with, or null for one that's only earned. */
export const payOf = (id: FurnitureId): 'coins' | 'gems' | null => {
  const price = FURNITURE[id].price
  return price === null ? null : 'gems' in price ? 'gems' : 'coins'
}

/**
 * Whether a drop dated `from` is NOVO on `day`: on sale from a day less than
 * `FRESH_DAYS` ago. The launch catalog has no `from`, so it never is; only
 * pieces added after it wear the tag.
 */
export const freshOn = (from: DayKey | undefined, day: DayKey): boolean =>
  from !== undefined && from <= day && dayNumber(day) - dayNumber(from) < FRESH_DAYS

export const isFresh = (id: FurnitureId, day: DayKey): boolean => freshOn(FURNITURE[id].from, day)

/**
 * A collection's page on `day`: what it has on sale and what's earned in it
 * (the legends' paintings in the gallery); `trophies` gathers every earned
 * piece (the dolls, the paintings and the trophies). NOVO pieces first, then as the data
 * lists them. A trophy with days of its own (`from`, `until`: Natal's Guerra
 * de Neve) is on the page only on them, like the game it's earned at. The
 * mastery statues stay out (two of every Pokémon there is, a page of locked
 * cards): the carpentry adds the ones the player has (`statuesOwned`).
 */
export const pageOf = (set: FurnitureSet, day: DayKey): FurnitureId[] => {
  const sale = new Set(onSale(day))
  const earned = (id: FurnitureId) => FURNITURE[id].source === 'trophy' && statuePiece(id) === null && soldOn(FURNITURE[id], day)
  const ids = FURNITURE_IDS.filter((id) => (set === 'trophies' ? earned(id) : FURNITURE[id].set === set && (sale.has(id) || earned(id))))
  return [...ids.filter((id) => isFresh(id, day)), ...ids.filter((id) => !isFresh(id, day))]
}

/** The mastery statues among the pieces owned, for the end of the trophies page. */
export const statuesOwned = (owned: FurnitureCounts): FurnitureId[] => FURNITURE_IDS.filter((id) => (owned[id] ?? 0) > 0 && statuePiece(id) !== null)

/** The collections with anything on their page on `day`, in `FURNITURE_SETS` order. */
export const collectionsOn = (day: DayKey): FurnitureSet[] => FURNITURE_SETS.filter((set) => pageOf(set, day).length > 0)

/** A page's pieces through the filters (an earned piece has no price, so it only shows unfiltered by price). */
export const filterPage = (ids: readonly FurnitureId[], shelf: ShelfFilter, pay: PayFilter): FurnitureId[] =>
  ids.filter((id) => (shelf === 'all' || shelfOf(id) === shelf) && (pay === 'all' || payOf(id) === pay))

/**
 * How an earned piece (`source: 'trophy'`) comes to an account: capturing
 * its legends (a doll, a painting; the device can tell), a Pokémon's mastery
 * (a statue, `game/mastery.ts`; the device can tell too), a mini game's goal
 * (`MINIGAMES[game].trophies`) or a number of Estampas (`STAMP_MILESTONES`),
 * both granted by the API only, so only its count says they're in. Null for
 * a piece that's bought.
 */
export type EarnWay =
  | { kind: 'legends'; legends: readonly LegendId[] }
  | { kind: 'game'; game: MinigameId; after: Trophy['after'] }
  | { kind: 'stamps'; at: number }
  | { kind: 'mastery'; id: PlayableId; at: number }

const GAME_TROPHIES = new Map(
  (Object.keys(MINIGAMES) as MinigameId[]).flatMap((game) => MINIGAMES[game].trophies.map((t: Trophy) => [t.furniture, { kind: 'game', game, after: t.after }] as const)),
)

const isPainting = (k: string): k is keyof typeof LEGEND_PAINTINGS => Object.hasOwn(LEGEND_PAINTINGS, k)

export const earnWayOf = (id: FurnitureId): EarnWay | null => {
  if (FURNITURE[id].source !== 'trophy') return null
  const legend = dollLegend(id)
  if (legend) return { kind: 'legends', legends: [legend] }
  if (isPainting(id)) return { kind: 'legends', legends: LEGEND_PAINTINGS[id] }
  const statue = statuePiece(id)
  if (statue) return { kind: 'mastery', id: statue.id, at: statueAt(statue.finish) }
  const game = GAME_TROPHIES.get(id)
  if (game) return game
  const stamp = STAMP_MILESTONES.find((m) => m.reward.kind === 'furniture' && m.reward.id === id)
  return stamp ? { kind: 'stamps', at: stamp.at } : null
}
