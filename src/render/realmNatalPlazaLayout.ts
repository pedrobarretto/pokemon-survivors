import type { ChaletBoxId } from '../data/chaletGifts'
import type { Point, Shape } from '../data/realmMap'
import type { Dir8 } from '../engine/math'
import type { TreeStage } from './natalMeadow'

/**
 * Natal 2026's Christmas village on the Poké Realm's plaza, as plain data
 * (`render/realmNatalPlaza.ts` draws it, `realmNatalPlaza.test.ts` holds it to
 * the room's geometry). World px, like `render/realmNatalLayout.ts`, whose
 * `plaza` entry takes `VILLAGE_SOLIDS`. Client art only: nothing here is in
 * `REALM_ROOMS` nor `TOWN_LAYOUT`.
 *
 * The square's middle stays open, as the busiest ground in the town: the
 * village dresses its rim. A necklace of lights on candy-cane poles runs round
 * the paving's south rim, from one exit's gate of lights to the other's; the
 * market's three stalls stand on the corner lawns with a Pokémon minding each;
 * presents pile up by the community tree as the goal's stages come, and lie
 * about the square; ice sculptures flank the two portals; a choir sings
 * before the tree at night; a snow fort and two Pokémon building a snowman keep the
 * lawns by the exits. The chalet's lot and forecourt (`CHALET_LOT`), the
 * doors, the spots, the benches and the tree's own spot are left alone.
 */

const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })
const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })

/** The paving's oval (`TOWN_LAYOUT.plaza`), which the necklace follows a few px outside. */
const SQUARE = { x: 320, y: 286, rx: 236, ry: 150 } as const
const RIM = 6

/** A point of the necklace's line, `deg` degrees round the square from its east end, clockwise (90 is the south end). */
const rimAt = (deg: number): Point => {
  const a = (deg * Math.PI) / 180
  return { x: Math.round(SQUARE.x + (SQUARE.rx + RIM) * Math.cos(a)), y: Math.round(SQUARE.y + (SQUARE.ry + RIM) * Math.sin(a)) }
}

/* ---------------- Pictures standing on their feet ---------------- */

/** The village's PNGs (`public/assets/realm/natal/plaza/<file>.png`, PixelLab pieces drawn after the town's own). */
export const VILLAGE_ART = {
  stallCocoa: 'stall-cocoa',
  stallToys: 'stall-toys',
  cartChestnuts: 'cart-chestnuts',
  snowFort: 'snow-fort',
  mailbox: 'mailbox',
  pineBows: 'pine-0',
  pineGold: 'pine-2',
  pineCanes: 'pine-3',
  pineGrand: 'pine-4',
  pineSmall: 'pine-5',
  pineSlim: 'pine-8',
} as const

export type VillageArt = keyof typeof VILLAGE_ART

/** A picture standing with the bottom middle of what it paints at (x, y). */
export type Stand = { art: VillageArt; x: number; y: number }

/**
 * A market stall: its picture, the string of bulbs along its awning's edge
 * (px from the picture's top left: `y` the edge, `x0` to `x1`), and what moves
 * on it: `steam` rising from a pot, `fire` flickering in an oven, a `star`
 * painted on its sign.
 */
export type Stall = Stand & { awning: { x0: number; x1: number; y: number }; steam?: Point; fire?: Point; star?: Point; lamp: Point }

export const STALLS: readonly Stall[] = [
  // Hot chocolate, on the south-west lawn.
  { art: 'stallCocoa', x: 140, y: 464, awning: { x0: 13, x1: 72, y: 36 }, steam: { x: 58, y: 42 }, lamp: { x: 6, y: 44 } },
  // Toys, on the south-east lawn.
  { art: 'stallToys', x: 500, y: 464, awning: { x0: 9, x1: 73, y: 34 }, star: { x: 41, y: 11 }, lamp: { x: 41, y: 26 } },
  // Roasted chestnuts, behind the sleigh on the north-east lawn.
  { art: 'cartChestnuts', x: 592, y: 150, awning: { x0: 12, x1: 70, y: 29 }, fire: { x: 30, y: 47 }, lamp: { x: 30, y: 46 } },
]

/** Decorated pines of every size, on the lawns and between the buildings; the small ones stand along the south lawn. */
export const PINES: readonly Stand[] = [
  { art: 'pineBows', x: 128, y: 144 },
  { art: 'pineSlim', x: 402, y: 124 },
  { art: 'pineGrand', x: 54, y: 204 },
  { art: 'pineGold', x: 70, y: 446 },
  { art: 'pineCanes', x: 580, y: 450 },
  { art: 'pineSmall', x: 250, y: 476 },
  { art: 'pineSmall', x: 390, y: 476 },
]

/** The snow fort south of the road to the trail, and the mailbox for letters to Delibird beside the tree's guard. */
export const FORT: Stand = { art: 'snowFort', x: 50, y: 344 }
export const MAILBOX: Stand = { art: 'mailbox', x: 392, y: 332 }

/* ---------------- Pokémon ---------------- */

/** A Pokémon standing in the village, idling: its feet and the way it faces. */
export type Villager = { dex: number; x: number; y: number; facing: Dir8 }

/** Who minds each stall: Miltank the hot chocolate, Stufful the toys, Torkoal the chestnuts' coals. */
export const KEEPERS: readonly Villager[] = [
  { dex: 241, x: 192, y: 468, facing: 7 },
  { dex: 759, x: 450, y: 468, facing: 1 },
  { dex: 324, x: 546, y: 152, facing: 7 },
]

/** Snom, by the fort it helped build. */
export const FORT_GUEST: Villager = { dex: 872, x: 86, y: 340, facing: 1 }

/**
 * The snowman going up on the lawn by the road to the pier: `at` its two
 * snowballs so far, Cubchoo patting it and Snover rolling the head along
 * `from` to `to` and back.
 */
export const SNOWMAN_SITE = {
  at: { x: 600, y: 322 },
  patter: { dex: 613, x: 582, y: 326, facing: 2 },
  roller: { dex: 459, y: 344, from: 568, to: 616 },
} as const satisfies { at: Point; patter: Villager; roller: { dex: number; y: number; from: number; to: number } }

/**
 * The choir, before the tree's basin, two each side of the tree's spot (the
 * way up to it stays open between them). Its singers are always there; they
 * sing by night, and all the Festa de Natal long.
 */
export const CHOIR: readonly Villager[] = [
  { dex: 39, x: 288, y: 334, facing: 1 },
  { dex: 433, x: 301, y: 341, facing: 0 },
  { dex: 441, x: 339, y: 341, facing: 0 },
  { dex: 728, x: 351, y: 334, facing: 7 },
]

/* ---------------- Ice sculptures ---------------- */

/** A Pokémon carved in ice on a pedestal (its feet at (x, y)), made from the species' own sprite facing `facing`. */
export type Sculpture = { dex: number; x: number; y: number; facing: Dir8 }

/** Two by each portal, off its steps: friends by the co-op's, fighters by the Arena's. */
export const SCULPTURES: readonly Sculpture[] = [
  { dex: 25, x: 100, y: 244, facing: 1 },
  { dex: 133, x: 200, y: 244, facing: 7 },
  { dex: 448, x: 440, y: 244, facing: 1 },
  { dex: 6, x: 540, y: 244, facing: 7 },
]

/* ---------------- Lights ---------------- */

/** The necklace's poles, west to east round the south rim: short candy canes, every twelve degrees. */
export const POLES: readonly Point[] = [168, 156, 144, 132, 120, 108, 96, 84, 72, 60, 48, 36, 24, 12].map(rimAt)

/** How far above its feet (px) a string ties to a pole of the necklace, and to a gate's tall post. */
export const POLE_TOP = 21
export const POST_TOP = 44

/**
 * A gate of lights over each road out: four tall candy-striped posts, two
 * each side of the road (`north`, `south`: outer then inner), strings along
 * each side and two crossing over the road, a star where they meet. The inner
 * south post is where the necklace ends.
 */
export type Gate = { north: readonly [Point, Point]; south: readonly [Point, Point] }

export const GATES: readonly Gate[] = [
  { north: [{ x: 48, y: 240 }, { x: 80, y: 238 }], south: [{ x: 48, y: 284 }, rimAt(180)] },
  { north: [{ x: 592, y: 240 }, { x: 560, y: 238 }], south: [{ x: 592, y: 284 }, rimAt(0)] },
]

/** A string of bulbs between two points in the air (world px), hanging `sag` px in its middle; `y` where it sorts among the walkers. */
export type Line = { from: Point; to: Point; sag: number; y: number }

/** How far above a lamp post's feet (px) a string ties to it (`render/realmNatalLayout.ts`). */
const LAMP_TOP = 40

/**
 * Strings across the square from post to post: between the south lamps,
 * before the tree, and from each north lamp to the portal on its side (the
 * co-op's lantern, the Arena's torch).
 */
export const LINES: readonly Line[] = [
  { from: { x: 270, y: 372 - LAMP_TOP }, to: { x: 370, y: 372 - LAMP_TOP }, sag: 8, y: 371 },
  { from: { x: 246, y: 262 - LAMP_TOP }, to: { x: 195, y: 186 }, sag: 6, y: 261 },
  { from: { x: 394, y: 262 - LAMP_TOP }, to: { x: 447, y: 186 }, sag: 6, y: 261 },
]

/** Luminárias, paper lanterns on the ground, for the Festa de Natal: two rows down the square's middle, from the café to the tree and from the tree to the south rim, and a pair at each gate. */
export const LANTERNS: readonly Point[] = [
  ...[156, 176, 196, 216, 236, 256].flatMap((y) => [{ x: 304, y }, { x: 336, y }]),
  ...[352, 372, 392, 412, 430].flatMap((y) => [{ x: 296, y }, { x: 344, y }]),
  ...[110, 134, 158, 182].flatMap((x) => [{ x, y: 252 + Math.round((x - 110) / 12) }, { x: 640 - x, y: 252 + Math.round((x - 110) / 12) }]),
  ...[110, 134, 158, 182].flatMap((x) => [{ x, y: 276 + Math.round((x - 110) / 12) }, { x: 640 - x, y: 276 + Math.round((x - 110) / 12) }]),
]

/** Little hooked candy canes stuck in the snow: along the two paths down from the café and the Game Corner, and by the south lawn's pines. */
export const CANES: readonly (Point & { flip?: true })[] = [
  { x: 303, y: 128 },
  { x: 337, y: 128, flip: true },
  { x: 304, y: 142 },
  { x: 336, y: 142, flip: true },
  { x: 455, y: 136 },
  { x: 481, y: 136, flip: true },
  { x: 448, y: 154 },
  { x: 476, y: 154, flip: true },
  { x: 232, y: 476 },
  { x: 268, y: 478, flip: true },
  { x: 372, y: 478 },
  { x: 408, y: 476, flip: true },
]

/* ---------------- Presents ---------------- */

/** A wrapped box (`presentSprite` in `render/chaletPresents.ts`) with its feet at (x, y). */
export type Gift = { box: ChaletBoxId; x: number; y: number }

/** Boxes left about the square: at the lamps' feet, by the benches, by the doors, under the board, by the sleigh and the flower beds, and along the south lawn. */
export const GIFTS: readonly Gift[] = [
  // The four lamps.
  { box: 'b05', x: 238, y: 264 },
  { box: 'b03', x: 255, y: 266 },
  { box: 'b14', x: 386, y: 266 },
  { box: 'b06', x: 403, y: 264 },
  { box: 'b11', x: 260, y: 375 },
  { box: 'b05', x: 281, y: 376 },
  { box: 'b03', x: 360, y: 376 },
  { box: 'b14', x: 380, y: 375 },
  // The benches' ends.
  { box: 'b06', x: 198, y: 302 },
  { box: 'b02', x: 144, y: 301 },
  { box: 'b03', x: 442, y: 302 },
  { box: 'b05', x: 496, y: 301 },
  // The café's door and the Game Corner's.
  { box: 'b01', x: 281, y: 128 },
  { box: 'b08', x: 292, y: 131 },
  { box: 'b07', x: 351, y: 131 },
  { box: 'b04', x: 362, y: 128 },
  { box: 'b11', x: 428, y: 126 },
  { box: 'b06', x: 440, y: 129 },
  { box: 'b13', x: 501, y: 129 },
  { box: 'b05', x: 513, y: 126 },
  // Under the board.
  { box: 'b09', x: 84, y: 122 },
  { box: 'b03', x: 125, y: 121 },
  // Unloaded from the sleigh.
  { box: 'b12', x: 524, y: 192 },
  { box: 'b07', x: 540, y: 194 },
  // The flower beds.
  { box: 'b06', x: 174, y: 416 },
  { box: 'b13', x: 234, y: 416 },
  { box: 'b08', x: 406, y: 416 },
  { box: 'b01', x: 466, y: 416 },
  // The south lawn.
  { box: 'b12', x: 282, y: 478 },
  { box: 'b04', x: 358, y: 478 },
  { box: 'b14', x: 318, y: 478 },
]

/** A box of a heap: `dx`, `dy` from the heap's foot, `lift` px up (it sits on another box); `from` the goal's stage it arrives at. */
export type Heaped = { box: ChaletBoxId; dx: number; dy: number; lift?: number; from: TreeStage }

/**
 * The presents under the community tree: two heaps on the paving at the
 * basin's north-west and north-east, each growing box by box with the goal's
 * stage (`realmWinter.stage`), back to front.
 */
export const HEAPS: readonly { x: number; y: number; boxes: readonly Heaped[] }[] = [
  {
    x: 272,
    y: 290,
    boxes: [
      { box: 'b08', dx: -17, dy: -5, from: 3 },
      { box: 'b01', dx: 15, dy: -6, from: 5 },
      { box: 'b12', dx: -1, dy: 0, from: 0 },
      { box: 'b11', dx: -2, dy: 0, lift: 23, from: 4 },
      { box: 'b06', dx: -16, dy: 4, from: 1 },
      { box: 'b03', dx: 13, dy: 5, from: 2 },
      { box: 'b10', dx: -2, dy: 9, from: 4 },
      { box: 'b14', dx: -22, dy: 10, from: 5 },
    ],
  },
  {
    x: 374,
    y: 294,
    boxes: [
      { box: 'b07', dx: 17, dy: -5, from: 3 },
      { box: 'b04', dx: -15, dy: -5, from: 5 },
      { box: 'b13', dx: 1, dy: 0, from: 0 },
      { box: 'b05', dx: 1, dy: 0, lift: 12, from: 4 },
      { box: 'b09', dx: 17, dy: 5, from: 1 },
      { box: 'b02', dx: -12, dy: 6, from: 2 },
      { box: 'b06', dx: 4, dy: 10, from: 4 },
      { box: 'b03', dx: 23, dy: 11, from: 5 },
    ],
  },
]

/* ---------------- What blocks walking ---------------- */

/** What a small thing standing with its feet at (x, y) keeps walkers off. */
const foot = (x: number, y: number, rx = 6, ry = 3) => oval(x, y - ry + 1, rx, ry)
const stallBase = (s: Stand) => (s.art === 'cartChestnuts' ? rect(s.x - 30, s.y - 14, 60, 14) : rect(s.x - 36, s.y - 20, 72, 20))

/**
 * Everything of the village a trainer walks round (the screen adds it to the
 * plaza's own ground while the winter is up, through `NATAL_LAYOUT.plaza`).
 * The strings, the luminárias and the little canes block nothing.
 */
export const VILLAGE_SOLIDS: readonly Shape[] = [
  ...STALLS.map(stallBase),
  ...KEEPERS.map((k) => foot(k.x, k.y, 8, 4)),
  ...PINES.map((p) => foot(p.x, p.y, p.art === 'pineSmall' ? 6 : 9, 4)),
  rect(FORT.x - 26, FORT.y - 22, 52, 22),
  foot(FORT_GUEST.x, FORT_GUEST.y, 5, 3),
  foot(MAILBOX.x, MAILBOX.y, 7, 4),
  oval(SNOWMAN_SITE.at.x, SNOWMAN_SITE.at.y - 4, 9, 5),
  foot(SNOWMAN_SITE.patter.x, SNOWMAN_SITE.patter.y, 6, 3),
  ...CHOIR.map((c) => foot(c.x, c.y, 5, 3)),
  ...SCULPTURES.map((s) => foot(s.x, s.y, 11, 5)),
  ...POLES.map((p) => foot(p.x, p.y, 3, 2)),
  ...GATES.flatMap((g) => [...g.north, ...g.south].map((p) => foot(p.x, p.y, 3, 2))),
  ...GIFTS.map((g) => foot(g.x, g.y)),
  ...HEAPS.map((h) => oval(h.x, h.y - 3, 16, 6)),
]
