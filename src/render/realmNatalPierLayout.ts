import type { ChaletBoxId } from '../data/chaletGifts'
import type { Point, Shape } from '../data/realmMap'
import { FENCE, RINK, RINK_SOLIDS, type FencePost } from '../realm/rink'
import { SMOOTHER } from '../realm/rinkLife'
import type { Host } from './realmLayout'
import type { NatalRoom, Strand } from './realmNatalLayout'

/**
 * Where Natal 2026's pier stands, as plain data (`render/realmNatalRink.ts`
 * and `render/realmNatalPier.ts` draw it; `realmNatalLayout.test.ts` and
 * `realmNatalPier.test.ts` hold it to the room): the skating rink the lagoon
 * turns into (`realm/rink.ts` has its shape and its fence), the hut beside
 * it, the poles its strings of lights hang from, and the beach dressed for
 * Christmas round it. World px of the pier. Client art and the walker's own
 * ground, like the rest of the town's winter: nothing here is in
 * `REALM_ROOMS` nor `TOWN_LAYOUT`.
 */

const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })
const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })
/** What a snowman or a pine standing with its feet at (x, y) keeps walkers off. */
const foot = (x: number, y: number) => oval(x, y - 3, 8, 4)

/* ---------------- The rink's poles and strings ---------------- */

/** How far over its foot (px) a pole's top stands, where the strings tie. */
export const POLE_TOP = 27

/** About how many fence posts apart the poles stand along a stretch. */
const POLE_EVERY = 4

/** The poles round the rink, in the fence's order: every stretch's two gate posts and a few between them. */
export const RINK_POLES: readonly FencePost[] = FENCE.flatMap((run) => {
  const spans = run.length - 1
  const n = Math.max(1, Math.round(spans / POLE_EVERY))
  return Array.from({ length: n + 1 }, (_, i) => run[Math.round((i * spans) / n)]!)
})

const tie = (p: Point): Point => ({ x: p.x, y: p.y - POLE_TOP })

/** A string of lights from each pole to the next, all the way round: over a gate it's an arch. */
const RINK_STRANDS: readonly Strand[] = RINK_POLES.map((p, i) => {
  const next = RINK_POLES[(i + 1) % RINK_POLES.length]!
  return { from: tie(p), to: tie(next), sag: p.gate && next.gate ? 3 : 5, y: Math.max(p.y, next.y) - 1 }
})

/** The pole of the rink's nearest to (x, y). */
const poleNear = (x: number, y: number) => RINK_POLES.reduce((best, p) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y) ? p : best))

/**
 * The Festa de Natal's canopy: strings across the ice from the north side's
 * poles to the south side's, crossing over the middle. They sort over
 * everyone on the rink (at their south pole's foot).
 */
export const EVE_STRANDS: readonly (Strand & { to: Point })[] = (
  [
    [-78, -30, -30, 48],
    [-30, -48, 30, 48],
    [30, -48, -30, 48],
    [78, -30, 30, 48],
    [-78, -30, -78, 34],
    [78, -30, 78, 34],
  ] as const
).map(([ax, ay, bx, by]) => {
  const a = poleNear(RINK.at.x + ax, RINK.at.y + ay)
  const b = poleNear(RINK.at.x + bx, RINK.at.y + by)
  return { from: tie(a), to: tie(b), sag: 7, y: Math.max(a.y, b.y) + 0.5 }
})

/* ---------------- The hut ---------------- */

/**
 * The rink's hut (skates to rent, hot chocolate): the bottom middle of its
 * picture, north of the rink with its window over the north gate, Alcremie
 * minding the counter, the rack of skates east of the rink and the benches
 * south of it. `chimney`: where its smoke rises from; `window`: its lit pane.
 */
export const RINK_HUT = {
  at: { x: 310, y: 240 },
  keeper: { dex: 869, x: 342, y: 246, facing: 7 },
  chimney: { x: 282, y: 152 },
  window: { x: 294, y: 195, w: 36, h: 20 },
  lantern: { x: 353, y: 197 },
} as const satisfies { at: Point; keeper: Host; chimney: Point; window: { x: number; y: number; w: number; h: number }; lantern: Point }

/** A picture of the pier's own (`public/assets/realm/pier/`) standing with its bottom middle at (x, y); `flip` mirrors it. */
export type PierProp = { art: 'hut' | 'bench' | 'rack'; x: number; y: number; flip?: true }

export const PIER_PROPS: readonly PierProp[] = [
  { art: 'hut', ...RINK_HUT.at },
  { art: 'rack', x: 474, y: 302 },
  { art: 'bench', x: 316, y: 420 },
  { art: 'bench', x: 392, y: 418, flip: true },
]

/* ---------------- Presents on the sand ---------------- */

/** A pile of presents: each box (the chalet's wrappings, `render/chaletPresents.ts`) at an offset from the pile's foot, back to front. */
export type GiftPile = { x: number; y: number; boxes: readonly (readonly [box: ChaletBoxId, dx: number, dy: number])[] }

export const GIFT_PILES: readonly GiftPile[] = [
  // By the road in, under the first lamp.
  { x: 192, y: 228, boxes: [['b10', 2, -5], ['b05', -7, 0], ['b08', 6, 0]] },
  // Beside the sleigh.
  { x: 152, y: 236, boxes: [['b06', -4, -3], ['b03', 6, 0]] },
  // On the south beach, by the folded parasol.
  { x: 222, y: 406, boxes: [['b13', 0, -5], ['b04', -8, 0], ['b01', 7, 1]] },
  // Under the east palm.
  { x: 552, y: 316, boxes: [['b11', -2, -5], ['b07', -9, 1], ['b14', 6, 0]] },
  // On the south beach, east of the benches.
  { x: 452, y: 414, boxes: [['b12', 0, -4], ['b09', -9, 1], ['b02', 5, 2]] },
]

/* ---------------- The rest of the beach ---------------- */

/** How far above a lamp post's feet (px) a string ties to it. */
const LAMP_TOP = 40

/** The palms' crowns a string ties to (world px): the west palm's, the east palm's and the south-west palm's. */
const PALM = { west: { x: 250, y: 150 }, east: { x: 528, y: 232 }, south: { x: 182, y: 350 } } as const

/** The lighthouse's roof, where the Festa's star stands. */
export const LIGHTHOUSE_TOP = { x: 514, y: 16 } as const

/** The boat's far rim, bow to stern (world px): a string of lights lies along it. */
export const BOAT_RIM = { from: { x: 571, y: 308 }, to: { x: 635, y: 284 } } as const

/** The arcade's wreath: over its doors. */
export const ARCADE_WREATH = { x: 383, y: 84 } as const

/**
 * The pier's winter, room data as the town's other rooms give it
 * (`NATAL_LAYOUT.pier`): snowmen and a lit pine on the sand, the rink's
 * strings and the beach's, and everything that keeps walkers off.
 */
export const PIER_NATAL = {
  props: [
    { pic: 'snowman', x: 204, y: 356 },
    { pic: 'pineLights', x: 132, y: 384 },
    { pic: 'snowman', x: 508, y: 380 },
    { pic: 'pineLights', x: 486, y: 250 },
    { pic: 'sleigh', x: 118, y: 232 },
  ],
  figures: [],
  strands: [
    ...RINK_STRANDS,
    // The fishing platform's lanterns.
    { from: { x: 591, y: 258 - LAMP_TOP }, to: { x: 629, y: 258 - LAMP_TOP }, sag: 4, y: 257 },
    // The road's two lamps, and on from each to a palm: Christmas on the beach.
    { from: { x: 168, y: 222 - LAMP_TOP }, to: { x: 168, y: 300 - LAMP_TOP }, sag: 6, y: 299 },
    { from: { x: 168, y: 222 - LAMP_TOP }, to: PALM.west, sag: 9, y: 221 },
    { from: { x: 168, y: 300 - LAMP_TOP }, to: PALM.south, sag: 8, y: 411 },
    // Along the boat's rim (it lies flat on the water: under everyone).
    { from: BOAT_RIM.from, to: BOAT_RIM.to, sag: 1, y: 0 },
    // From the lighthouse's rocks down to the east palm.
    { from: { x: 548, y: 150 }, to: PALM.east, sag: 12, y: 299 },
  ],
  solids: [
    ...RINK_SOLIDS,
    // The hut and the ground its picture hides behind it, its keeper, the rack and the benches.
    rect(262, 160, 94, 76),
    oval(RINK_HUT.keeper.x, RINK_HUT.keeper.y - 2, 6, 3),
    rect(456, 290, 40, 10),
    rect(300, 408, 34, 9),
    rect(376, 406, 34, 9),
    // The smoother asleep in its nook.
    oval(SMOOTHER.nook.x, SMOOTHER.nook.y - 4, 15, 6),
    foot(204, 356),
    foot(132, 384),
    foot(508, 380),
    foot(486, 250),
    rect(96, 222, 46, 10),
    ...GIFT_PILES.map((g) => oval(g.x, g.y - 2, 12, 5)),
  ],
} as const satisfies NatalRoom

/* ---------------- The lights, for the night ---------------- */

/** A light of the pier's, for the night's halos: where it is (world px), its halo's radius and its color (`r,g,b`). */
export type PierLight = { x: number; y: number; r: number; color: string }

const WARM = '255,196,120'

/**
 * The pier's own lights, beyond its strings' bulbs (which the town's night
 * already lights from `NATAL_LAYOUT.pier.strands`): the gates' lanterns, the
 * hut's window and its lantern. `eve`
 * adds the Festa de Natal's: the star on the lighthouse.
 */
export const pierLights = (eve = false): readonly PierLight[] => [
  ...RINK_POLES.filter((p) => p.gate).map((p) => ({ x: p.x, y: p.y - POLE_TOP + 3, r: 16, color: WARM })),
  { x: RINK_HUT.window.x + RINK_HUT.window.w / 2, y: RINK_HUT.window.y + RINK_HUT.window.h / 2 + 6, r: 34, color: '255,176,96' },
  { x: RINK_HUT.lantern.x, y: RINK_HUT.lantern.y, r: 14, color: WARM },
  ...(eve ? [{ x: LIGHTHOUSE_TOP.x, y: LIGHTHOUSE_TOP.y, r: 22, color: '255,232,140' }] : []),
]
