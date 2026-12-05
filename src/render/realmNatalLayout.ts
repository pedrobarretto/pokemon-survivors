import type { Point, Shape, TownRoomId } from '../data/realmMap'
import { NATAL_SNOM } from '../data/realmNatal'
import type { NatalPic } from './natalMeadow'
import type { Host } from './realmLayout'
import { ARCADE_NATAL, CAFE_NATAL, CORNER_NATAL } from './realmNatalRoomsLayout'

/**
 * Where Natal 2026's decoration stands in the Poké Realm's town, room by
 * room, as plain data (`render/realmNatal.ts` draws it; a test holds it to
 * the rooms' geometry, `realmNatalLayout.test.ts`). World px, like
 * `render/realmLayout.ts`. Client art only: nothing here is in `REALM_ROOMS`
 * nor `TOWN_LAYOUT`, so the relays never hear of it, and the screen adds
 * `solids` to its walker's own ground while the winter is up.
 *
 * Everything stands off the roads, the doors, the spots and the benches: on
 * the grass at a room's edges, on a wall, or where a piece already stood.
 * The chalet's lot on the plaza (`NATAL_SITE`, `render/natalSite.ts`) and its
 * forecourt are the chalet's, and the trail keeps a lot free for the event's
 * mini games' stall (`STALL_LOT`).
 */

/** A picture of the lobby's winter standing on its feet (a snowman, a pine), or the parked sleigh with its two Stantler. */
export type NatalProp = { pic: NatalPic; x: number; y: number } | { pic: 'team'; x: number; y: number }

/**
 * A string of lights between two points (where it ties, world px), sagging
 * `sag` px; `y` is where it sorts among the walkers (the posts' feet). `tree`:
 * a string of the maypole, from a lamp post to the community tree, hung once
 * the giant has its lights.
 */
export type Strand = { from: Point; to: Point | 'tree'; sag: number; y: number }

/** Indoors, on the back wall: a garland of pine and bulbs along `y` from `x0` to `x1`, and wreaths. */
export type WallDress = { garlands: readonly { x0: number; x1: number; y: number }[]; wreaths: readonly Point[]; windows: readonly number[] }

export type NatalRoom = { props: readonly NatalProp[]; figures: readonly (Host & { buried?: true })[]; strands: readonly Strand[]; solids: readonly Shape[]; wall?: WallDress }

const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })
const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })
/** What a snowman or a pine standing with its feet at (x, y) keeps walkers off. */
const foot = (x: number, y: number) => oval(x, y - 3, 8, 4)

/** How far above a lamp post's feet (px) a string ties to it. */
const LAMP_TOP = 40

/** Delibird minding the community tree, by the basin's east side. */
export const TREE_GUARD = { dex: 225, x: 366, y: 330, facing: 7 } as const satisfies Host

/** The plaza's four lamps round the basin, north pair then south. */
const LAMPS = [
  { x: 246, y: 262 },
  { x: 394, y: 262 },
  { x: 270, y: 372 },
  { x: 370, y: 372 },
] as const

/**
 * The lot the trail keeps free for the event's mini games' stall (its own
 * front builds it): the lawn south-east of the clearing, between the
 * carpentry and the corner's trees, reached from the carpentry's path and
 * from the bench. Nothing of the decoration stands in it.
 */
export const STALL_LOT = { x: 386, y: 344, w: 100, h: 92 } as const

export const NATAL_LAYOUT = {
  /**
   * The plaza: the tree in the basin with Delibird on guard, a string of
   * lights between the north lamps (behind the tree) and, once the giant is
   * lit, the maypole's four strings from the lamps to it; on the grass, off
   * the paving, a snowman and Snom by the board, the sleigh with its two
   * Stantler parked east of the Game Corner, a lit pine and a snowman at the
   * south corners.
   */
  plaza: {
    props: [
      { pic: 'snowman', x: 58, y: 192 },
      { pic: 'team', x: 548, y: 182 },
      { pic: 'pineLights', x: 118, y: 428 },
      { pic: 'snowman', x: 534, y: 424 },
    ],
    figures: [TREE_GUARD, { dex: 872, x: 82, y: 206, facing: 1 }],
    strands: [
      { from: { x: LAMPS[0].x, y: LAMPS[0].y - LAMP_TOP }, to: { x: LAMPS[1].x, y: LAMPS[1].y - LAMP_TOP }, sag: 9, y: LAMPS[0].y - 1 },
      ...LAMPS.map((l): Strand => ({ from: { x: l.x, y: l.y - LAMP_TOP }, to: 'tree', sag: 7, y: l.y - 1 })),
    ],
    solids: [oval(TREE_GUARD.x, TREE_GUARD.y - 2, 6, 3), foot(58, 192), oval(82, 204, 5, 3), rect(534, 170, 82, 12), foot(118, 428), foot(534, 424)],
  },
  /** The pier: a snowman on the sand north of the lagoon and a string between the fishing platform's lanterns. The ice is the ground's (`render/realmNatalGround.ts`). */
  pier: {
    props: [{ pic: 'snowman', x: 304, y: 192 }],
    figures: [],
    strands: [{ from: { x: 591, y: 258 - LAMP_TOP }, to: { x: 629, y: 258 - LAMP_TOP }, sag: 4, y: 257 }],
    solids: [foot(304, 192)],
  },
  /** The café: a garland along the back wall, a wreath each side of the shelf and snow on the window sills (its potted plants are little Christmas trees, `render/realmNatalArt.ts`); the rest of its Christmas is `CAFE_NATAL` (`render/realmNatalRoomsLayout.ts`), whose Growlithe warms up by the hearth. */
  cafe: {
    props: [],
    figures: [CAFE_NATAL.pet],
    strands: [],
    solids: CAFE_NATAL.solids,
    wall: { garlands: [{ x0: 8, x1: 392, y: 3 }], wreaths: [{ x: 114, y: 27 }, { x: 286, y: 27 }], windows: [60, 340] },
  },
  /** The trail: a string of lights over your base's entrance, a snowman north of the road, and Snom half buried by the mine (who finds it earns a hidden Estampa, `NATAL_SNOM`). */
  trail: {
    props: [{ pic: 'snowman', x: 456, y: 200 }],
    figures: [{ dex: 872, x: NATAL_SNOM.at.x, y: NATAL_SNOM.at.y - 6, facing: 1, buried: true }],
    strands: [{ from: { x: 244, y: 196 - LAMP_TOP }, to: { x: 400, y: 196 - LAMP_TOP }, sag: 10, y: 195 }],
    solids: [foot(456, 200), oval(NATAL_SNOM.at.x, NATAL_SNOM.at.y - 8, 5, 3)],
  },
  /** The arcade: a garland along the neon wall and a wreath between its signs; the rest of its party is `ARCADE_NATAL`. */
  arcade: {
    props: [],
    figures: [],
    strands: [],
    solids: ARCADE_NATAL.solids,
    wall: { garlands: [{ x0: 8, x1: 392, y: 3 }], wreaths: [{ x: 190, y: 30 }], windows: [] },
  },
  /** The Game Corner: Team Rocket's own Christmas, all of it `CORNER_NATAL` (its wall wears gold tinsel instead of the town's pine), a Murkrow on watch by the loot. */
  gameCorner: {
    props: [],
    figures: [CORNER_NATAL.guard],
    strands: [],
    solids: CORNER_NATAL.solids,
    wall: { garlands: [], wreaths: [], windows: [] },
  },
  /** The Chalé do Delibird dresses itself (`render/chaletArt.ts`): nothing of the town's winter stands in it. */
  chalet: { props: [], figures: [], strands: [], solids: [] },
} as const satisfies Record<TownRoomId, NatalRoom>
