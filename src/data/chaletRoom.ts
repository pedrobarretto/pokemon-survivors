import type { Point, Shape, Spot, TownRoom } from './realmMap'

/**
 * The Chalé do Delibird, Natal 2026's room of the Poké Realm (`chalet` in
 * `REALM_ROOMS`, its door on the plaza where the teaser's construction site
 * stood): where everything stands, as plain geometry. Import-free but for
 * types, like `data/realmMap.ts`: the relay reads the room's bounds, its door
 * and the days it exists (`ROOM_DAYS` there).
 *
 * The room is the same for everyone; the presents are each player's own
 * (every client draws its own account's opened boxes, `src/chalet.ts`), and
 * so are the easter eggs. What it looks like is `render/chaletArt.ts`, which
 * reads this table, as `REALM_ROOMS.chalet` does for what blocks walking and
 * for the spots.
 */

/** A present's place: its box (`ChaletBoxId`, a plain string here) and its feet. */
type PresentAt = Point & { box: string }

/** The room's easter eggs, by id (the Realm's deed for each is `natal:egg:<id>`). */
export const CHALET_EGGS = ['snorlax', 'ditto', 'kecleon', 'globe', 'radio', 'list', 'cookies', 'stockings'] as const

export type ChaletEggId = (typeof CHALET_EGGS)[number]

export const isChaletEgg = (v: unknown): v is ChaletEggId => typeof v === 'string' && (CHALET_EGGS as readonly string[]).includes(v)

/**
 * Where the chalet's pieces stand (room px; a piece's point is the bottom
 * middle of its art, a spot's where a trainer stands to use it): the back
 * wall with the fireplace in the middle between two windows, the tree on the
 * west with presents round its foot and across the rug, the golden present
 * on its stand before the fire, Snorlax asleep on the sofa under the east
 * window, and Delibird by its list near the door.
 */
export const CHALET_FLOOR = {
  w: 400,
  h: 320,
  /** The back wall's height, and its windows' middles. */
  wall: 96,
  windows: [62, 338],
  door: { x: 176, w: 48 },
  fireplace: { x: 200, y: 112 },
  tree: { x: 70, y: 204 },
  rug: { x: 200, y: 238, rx: 104, ry: 46 },
  hearthRug: { x: 200, y: 150 },
  stand: { x: 200, y: 190 },
  sofa: { x: 334, y: 154 },
  cookies: { x: 280, y: 160 },
  radio: { x: 130, y: 112 },
  logs: { x: 276, y: 110 },
  lectern: { x: 326, y: 268 },
  host: { x: 354, y: 266, dex: 225, facing: 7 },
  mailSack: { x: 296, y: 276 },
  globe: { x: 378, y: 216 },
  coatRack: { x: 22, y: 128 },
  sled: { x: 26, y: 262 },
  armchair: { x: 46, y: 304 },
  lantern: { x: 378, y: 306 },
  horse: { x: 330, y: 312 },
  train: { x: 112, y: 306 },
  poinsettias: [
    { x: 158, y: 316 },
    { x: 242, y: 316 },
  ],
  /** The fourteen wrapped boxes, back to front: five round the tree's foot, the rest across the rug. */
  presents: [
    { box: 'b01', x: 106, y: 198 },
    { box: 'b02', x: 44, y: 240 },
    { box: 'b03', x: 96, y: 222 },
    { box: 'b04', x: 124, y: 214 },
    { box: 'b05', x: 74, y: 236 },
    { box: 'b06', x: 150, y: 232 },
    { box: 'b07', x: 250, y: 214 },
    { box: 'b08', x: 122, y: 246 },
    { box: 'b09', x: 276, y: 232 },
    { box: 'b10', x: 172, y: 258 },
    { box: 'b11', x: 228, y: 258 },
    { box: 'b12', x: 144, y: 276 },
    { box: 'b13', x: 256, y: 276 },
    { box: 'b14', x: 200, y: 276 },
  ],
  /** The present that blinks: a Ditto. */
  ditto: { x: 304, y: 206, dex: 132 },
  /** Kecleon, camouflaged against the tree. */
  kecleon: { x: 62, y: 172, dex: 352, facing: 1 },
  /** Snorlax, asleep on the sofa. */
  snorlax: { x: 334, y: 146, dex: 143 },
} as const satisfies { presents: readonly PresentAt[]; [k: string]: unknown }

const F = CHALET_FLOOR

const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })
const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })
/** What a wrapped box standing with its feet at (x, y) keeps walkers off: little, so a trainer threads its way between them. */
const boxAt = (p: Point) => oval(p.x, p.y - 2, 6, 3)

const egg = (id: ChaletEggId, x: number, y: number, reach: number): Spot => ({ kind: 'chaletEgg', id, at: { x, y }, reach })

export const CHALET_ROOM = {
  w: F.w,
  h: F.h,
  spawn: { x: 200, y: 300 },
  solid: [
    rect(0, 0, F.w, F.wall),
    rect(0, F.wall, 6, F.h - F.wall),
    rect(F.w - 6, F.wall, 6, F.h - F.wall),
    rect(F.fireplace.x - 53, F.wall, 106, 16),
    oval(F.tree.x, F.tree.y - 5, 18, 8),
    rect(F.stand.x - 20, F.stand.y - 14, 40, 14),
    rect(F.sofa.x - 31, F.sofa.y - 24, 62, 24),
    oval(F.cookies.x, F.cookies.y - 4, 12, 5),
    rect(F.radio.x - 14, F.wall, 28, 16),
    rect(F.logs.x - 18, F.wall, 36, 14),
    oval(F.lectern.x, F.lectern.y - 5, 13, 6),
    oval(F.host.x, F.host.y - 2, 8, 4),
    oval(F.mailSack.x, F.mailSack.y - 5, 14, 6),
    oval(F.globe.x, F.globe.y - 4, 10, 5),
    oval(F.coatRack.x, F.coatRack.y - 2, 8, 4),
    oval(F.sled.x, F.sled.y - 3, 10, 5),
    rect(F.armchair.x - 18, F.armchair.y - 20, 36, 20),
    oval(F.lantern.x, F.lantern.y - 3, 9, 4),
    oval(F.horse.x, F.horse.y - 4, 18, 5),
    ...F.poinsettias.map((p) => oval(p.x, p.y - 4, 11, 5)),
    ...F.presents.map(boxAt),
    boxAt(F.ditto),
  ],
  doors: [{ at: { x: F.door.x, y: F.h - 10, w: F.door.w, h: 10 }, to: 'plaza', spawn: { x: 203, y: 138 } }],
  spots: [
    // The golden present first: standing between it and a box, it's the one in reach.
    { kind: 'present', id: 'golden', at: { x: F.stand.x, y: F.stand.y + 8 }, reach: 16 },
    ...F.presents.map((p): Spot => ({ kind: 'present', id: p.box, at: { x: p.x, y: p.y + 7 }, reach: 13 })),
    { kind: 'chaletHost', at: { x: F.host.x - 4, y: F.host.y + 12 }, reach: 18 },
    egg('list', F.lectern.x - 4, F.lectern.y + 8, 15),
    egg('stockings', F.fireplace.x, F.fireplace.y + 12, 18),
    egg('snorlax', F.sofa.x, F.sofa.y + 10, 20),
    egg('cookies', F.cookies.x, F.cookies.y + 8, 15),
    egg('radio', F.radio.x, F.radio.y + 10, 15),
    egg('globe', F.globe.x - 8, F.globe.y + 8, 16),
    egg('kecleon', F.tree.x - 28, F.tree.y + 4, 15),
    egg('ditto', F.ditto.x, F.ditto.y + 7, 13),
    // Delibird's sack, last: the secrets' places in this list are what the relay hears them by (`use`), so a new spot goes after them.
    { kind: 'chaletSack', at: { x: F.mailSack.x - 6, y: F.mailSack.y + 10 }, reach: 15 },
  ],
} as const satisfies TownRoom

/**
 * Where easter egg `id`'s spot stands in the room's `spots`: how the relay
 * hears which one a trainer used (`use` with `{ spot }`, `net/realm.ts`), and
 * reads it back from the same table.
 */
export const chaletEggSpot = (id: ChaletEggId): number => (CHALET_ROOM.spots as readonly Spot[]).findIndex((s) => s.kind === 'chaletEgg' && s.id === id)

/**
 * The chalet on the plaza, on the lot the teaser's construction site stood on
 * (`NATAL_SITE` in `render/natalSite.ts`, the same footprint): `at` the
 * art's bottom middle as the site's was (the doorstep's foot; `render/chaletOutside.ts`), `solids` its walls with the doorway left open
 * (each player's own ground, as the site's was: the relay only knows the
 * door), `door` the way in (`REALM_ROOMS.plaza.doors` holds the same rect)
 * and `sign` where its label floats.
 */
export const CHALET_LOT = {
  at: { x: 204, y: 122 },
  solids: [rect(153, 98, 100, 14), rect(153, 98, 39, 24), rect(214, 98, 39, 24), oval(230, 123, 12, 4)],
  door: { x: 192, y: 110, w: 22, h: 10 },
  landing: { x: 200, y: 296 },
  sign: { x: 203, y: 106 },
} as const
