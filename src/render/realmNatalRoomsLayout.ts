import type { ChaletBoxId } from '../data/chaletGifts'
import { CORNER_FLOOR, type Shape } from '../data/realmMap'

/**
 * Where Natal 2026's decoration stands inside the Poké Realm's three rooms
 * (the café, the arcade and the Rocket Game Corner), as plain data: world px
 * from the room's top-left, like `render/realmLayout.ts`.
 * `render/realmNatalRooms.ts` draws it, `NATAL_LAYOUT` takes each room's
 * `solids` (so the walker's ground and `realmNatalLayout.test.ts` read them
 * like any other room's) and `realmNatalRooms.test.ts` holds the rest to the
 * rooms' geometry. Client art only, never in `REALM_ROOMS` nor `TOWN_LAYOUT`.
 *
 * Each room has a Christmas of its own: the café is the cozy one (a tree with
 * presents under the window, a fireplace, stockings along the counter), the
 * arcade the party (a tinsel tree on the Poké Ball rug with a toy train round
 * it, paper snowflakes overhead) and the Game Corner Team Rocket's, tacky on
 * purpose (a black tree, coal, tinsel on every slot machine).
 */

const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })
const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })

/** A wrapped present standing with its feet at (x, y), in one of the chalet's wraps (`render/chaletPresents.ts`); `from`: the event day it turns up (0 the opening day), `eve`: only on the Christmas Night. */
export type Gift = { box: ChaletBoxId; x: number; y: number; from?: number; eve?: true }

/* ---------------- The café ---------------- */

/**
 * The café: the tree in the north-west corner (over the corner's potted one)
 * with the presents piling up under the west window as the days go, the
 * fireplace in the north-east corner with its basket of logs and a Growlithe
 * warming up, a runner from the door to the counter, the counter's garland
 * and stockings, a poinsettia by the door and mistletoe over it.
 */
export const CAFE_NATAL = {
  tree: { x: 28, y: 100 },
  /** The pile under the west window: three on the opening day, one more every other day, the golden one on the Christmas Night. */
  gifts: [
    { box: 'b12', x: 62, y: 92 },
    { box: 'b03', x: 82, y: 94 },
    { box: 'b11', x: 55, y: 104 },
    { box: 'b04', x: 96, y: 96, from: 2 },
    { box: 'b06', x: 73, y: 104, from: 4 },
    { box: 'b07', x: 90, y: 104, from: 6 },
    { box: 'b09', x: 74, y: 88, from: 8 },
    { box: 'b14', x: 101, y: 104, from: 10 },
    { box: 'golden', x: 64, y: 106, eve: true },
  ],
  fireplace: { x: 364, y: 98 },
  logs: { x: 316, y: 98 },
  /** Growlithe by the hearth, looking at the fire. */
  pet: { dex: 58, x: 344, y: 101, facing: 3 },
  /** The runner between the round tables, from the counter to the doormat. */
  runner: { x: 186, y: 118, w: 28, h: 166 },
  poinsettia: { x: 244, y: 298 },
  /** The doorway's garland, `w` px across, and the mistletoe hanging from its middle: where they show (over everyone) and the floor under the sprig. */
  mistletoe: { x: 200, y: 262, w: 64, under: 288 },
  /** The fairy lights strung across the room in front of the counter, wall to wall. */
  strand: { from: { x: 6, y: 106 }, to: { x: 394, y: 106 }, sag: 14 },
  /** The Chingling that sing on the counter on the Christmas Night (their feet on its top). */
  choir: [
    { dex: 433, x: 176, y: 83, facing: 0 },
    { dex: 433, x: 196, y: 80, facing: 0 },
    { dex: 433, x: 216, y: 83, facing: 0 },
  ],
  solids: [oval(29, 96, 16, 6), rect(44, 82, 62, 23), rect(338, 84, 54, 13), rect(300, 88, 32, 9), oval(344, 99, 6, 3), oval(244, 295, 9, 4)],
} as const satisfies { gifts: readonly Gift[]; solids: readonly Shape[]; [k: string]: unknown }

/* ---------------- The arcade ---------------- */

/** The toy train's track: an oval round the tinsel tree, on the Poké Ball rug. */
export const TRAIN_TRACK = { x: 200, y: 200, rx: 37, ry: 11 } as const

/**
 * The arcade: the tinsel tree in the middle of the Poké Ball rug, the toy
 * train's track round it (the train runs behind a heap of presents at each
 * end), tinsel and red and green bulbs along the cabinets, Santa hats on some
 * machines, presents by the claw machines, paper snowflakes hung from the
 * ceiling and, on the Christmas Night, a mirror ball.
 */
export const ARCADE_NATAL = {
  tree: { x: 200, y: 198 },
  /** The heaps at the track's two ends, which the train runs behind. */
  tunnels: [
    [
      { box: 'b11', x: 158, y: 205 },
      { box: 'b03', x: 170, y: 206 },
      { box: 'b05', x: 163, y: 208 },
    ],
    [
      { box: 'b06', x: 242, y: 205 },
      { box: 'b07', x: 230, y: 206 },
      { box: 'b14', x: 237, y: 208 },
    ],
  ],
  /** The presents south of the claw machines. */
  gifts: [
    { box: 'b12', x: 24, y: 240 },
    { box: 'b08', x: 41, y: 242 },
    { box: 'b13', x: 16, y: 248 },
    { box: 'b02', x: 36, y: 249 },
    { box: 'b10', x: 28, y: 232, from: 3 },
  ],
  /** The cabinets the tinsel runs along (`TOWN_LAYOUT.arcade`'s row), and the ones wearing a hat. */
  cabinets: [52, 92, 132, 172],
  cabinetY: 100,
  hats: [
    { x: 89, y: 62 },
    { x: 169, y: 62 },
    { x: 26, y: 116 },
    { x: 380, y: 127 },
  ],
  /** Bunches of balloons, each tied to a little box on the floor. */
  balloons: [
    { x: 362, y: 214 },
    { x: 150, y: 292 },
    { x: 250, y: 292 },
  ],
  /** Paper snowflakes hung from the ceiling (what each hangs at), over the open carpet. */
  flakes: [
    { x: 78, y: 142 },
    { x: 118, y: 176 },
    { x: 92, y: 236 },
    { x: 142, y: 262 },
    { x: 152, y: 130 },
    { x: 248, y: 136 },
    { x: 278, y: 168 },
    { x: 262, y: 254 },
    { x: 318, y: 262 },
    { x: 350, y: 232 },
    { x: 362, y: 180 },
    { x: 222, y: 108 },
  ],
  /** The mirror ball of the Christmas Night, hung over the carpet between the cabinets and the counter. */
  ball: { x: 226, y: 96 },
  solids: [oval(200, 195, 12, 5), oval(163, 203, 12, 5), oval(237, 203, 12, 5), rect(8, 228, 42, 22), oval(362, 212, 4, 2), oval(150, 290, 4, 2), oval(250, 290, 4, 2)],
} as const satisfies { gifts: readonly Gift[]; solids: readonly Shape[]; [k: string]: unknown }

/* ---------------- The Game Corner ---------------- */

/**
 * The Rocket Game Corner: Team Rocket's black tree by the door with a sack
 * of coal beside it, tinsel across every row of slot machines, stockings
 * full of coal along the prize counter and, on the Christmas Night, a rain of
 * tokens and confetti. The presents they made off with pile up in the south-east corner as
 * the days go, a Murkrow on watch. The R rug, the poster and the stairs to the Hideout stay as they are.
 */
export const CORNER_NATAL = {
  tree: { x: 162, y: 316 },
  coal: { x: 134, y: 316 },
  /** Lumps of coal on the carpet round the sack (flat). */
  lumps: [
    { x: 122, y: 318 },
    { x: 143, y: 319 },
    { x: 128, y: 311 },
    { x: 181, y: 318 },
  ],
  /** The rows of slot machines the tinsel runs along (`CORNER_FLOOR`), each row its own color. */
  rows: CORNER_FLOOR.rows,
  slots: CORNER_FLOOR.slots,
  /** The Koffing Sweep tables, each with tinsel along its apron. */
  tables: CORNER_FLOOR.tables,
  /** The lights set in the floor down both sides of the runner, from the door up to the R rug. */
  lane: { xs: [203, 235], y0: 100, y1: 300 },
  /** Stockings along the prize counter's front (where each hangs from). */
  stockings: [320, 334, 348, 362].map((x) => ({ x, y: 103 })),
  /** The presents Team Rocket made off with, heaped in the south-east corner: a few on the opening day, more every day. */
  loot: [
    { box: 'b12', x: 336, y: 306 },
    { box: 'b04', x: 357, y: 306 },
    { box: 'b01', x: 284, y: 312 },
    { box: 'b07', x: 314, y: 314 },
    { box: 'b09', x: 300, y: 304, from: 1 },
    { box: 'b03', x: 344, y: 316, from: 2 },
    { box: 'b06', x: 378, y: 306, from: 3 },
    { box: 'b13', x: 364, y: 316, from: 4 },
    { box: 'b11', x: 396, y: 306, from: 5 },
    { box: 'b08', x: 384, y: 316, from: 6 },
    { box: 'b10', x: 326, y: 319, from: 7 },
    { box: 'b14', x: 402, y: 316, from: 8 },
    { box: 'b02', x: 300, y: 319, from: 9 },
  ],
  /** Murkrow, which loves anything that shines, on watch by the loot. */
  guard: { dex: 198, x: 270, y: 313, facing: 1 },
  solids: [oval(162, 312, 13, 5), oval(134, 313, 9, 4), rect(262, 294, 148, 22)],
} as const satisfies { loot: readonly Gift[]; solids: readonly Shape[]; [k: string]: unknown }
