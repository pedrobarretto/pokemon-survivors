import type { ChaletBoxId } from '../data/chaletGifts'
import type { Shape } from '../data/realmMap'
import { NATAL_SNOM } from '../data/realmNatal'
import type { BaseExterior } from '../data/secretBases'
import { GROVE_HOST, type Host } from './realmLayout'
import type { NatalProp, NatalRoom, Strand } from './realmNatalLayout'

/**
 * Natal 2026's Christmas grove: what the Poké Realm's trail (the Secret Base
 * Grove) wears while the winter is up, as plain data. `render/realmNatalGrove.ts`
 * draws it, `NATAL_LAYOUT.trail` is `GROVE_ROOM`, and
 * `realmNatalGroveLayout.test.ts` holds it to the room. World px, like
 * `render/realmLayout.ts`. Client art and the walker's own ground only: nothing
 * here is in `REALM_ROOMS` nor `TOWN_LAYOUT`.
 *
 * A forest at night, quieter than the plaza: a path of low lanterns along the
 * road and the paths, lit pines of every size at the clearing's edges, a
 * campfire in the south-west lawn with Pokémon warming up round it, an igloo
 * in the south-east with Spheal peeking out, ice crystals at the mine's mouth,
 * Bibarel's carpentry as a toy workshop, a wreath on your base's entrance
 * (whatever exterior it wears), Stantler at a hay trough, presents tucked
 * behind trees and rocks, and Sudowoodo, the grove's host, dressed as a
 * Christmas tree. The winter stall's lot (`STALL_LOT`) and the ways to it are
 * left alone.
 */

/**
 * The grove's pictures (`public/assets/realm/natal/grove/<id>.png`, PixelLab
 * pieces in the town's snowy style, each trimmed to what it paints, standing
 * on the bottom middle): its size, what it keeps walkers off (`foot`: an
 * oval's half widths; none for what lies flat or hangs; `posts`: an arch's two
 * posts, this far either side of its middle, walked between), and the light it
 * gives by night (`light`: how far above its feet, the halo's radius, its color).
 */
const WARM = '255,196,120'
const GOLD = '255,220,150'
const ICE = '150,215,255'

export const GROVE_ART = {
  lanternStone: { w: 21, h: 33, foot: [6, 3], light: { up: 17, r: 20, color: WARM } },
  lanternStorm: { w: 15, h: 27, foot: [5, 3], light: { up: 10, r: 16, color: WARM } },
  lanternSnow: { w: 28, h: 26, foot: [10, 4], light: { up: 10, r: 18, color: WARM } },
  logA: { w: 34, h: 28, foot: [14, 5] },
  logLong: { w: 51, h: 35, foot: [22, 6] },
  stump: { w: 26, h: 25, foot: [10, 4] },
  stumpAxe: { w: 29, h: 32, foot: [10, 4] },
  candles: { w: 29, h: 32, foot: [10, 4], light: { up: 22, r: 18, color: WARM } },
  crystalA: { w: 28, h: 24, foot: [10, 4], light: { up: 10, r: 14, color: ICE } },
  crystalB: { w: 28, h: 34, foot: [10, 4], light: { up: 14, r: 16, color: ICE } },
  crystalC: { w: 22, h: 23, foot: [8, 3], light: { up: 9, r: 12, color: ICE } },
  iceBlocks: { w: 29, h: 31, foot: [11, 4] },
  snowFort: { w: 55, h: 51, foot: [24, 8] },
  snowballs: { w: 29, h: 28, foot: [11, 4] },
  snowmanElf: { w: 21, h: 29, foot: [7, 4] },
  igloo: { w: 59, h: 49, foot: [27, 11] },
  firewood: { w: 33, h: 31, foot: [14, 5] },
  trough: { w: 46, h: 41, foot: [20, 7] },
  toySign: { w: 39, h: 60, foot: [4, 3] },
  toyTrain: { w: 30, h: 30, foot: [12, 4] },
  toyHorse: { w: 32, h: 29, foot: [12, 4] },
  nutcracker: { w: 16, h: 34, foot: [5, 3] },
  blocks: { w: 30, h: 32, foot: [11, 4] },
  sawhorse: { w: 31, h: 32, foot: [13, 5] },
  sawdust: { w: 34, h: 26 },
  cocoa: { w: 30, h: 34, foot: [12, 5] },
  mailbox: { w: 23, h: 31, foot: [3, 2] },
  birdhouse: { w: 22, h: 33, foot: [3, 2] },
  swag: { w: 33, h: 24 },
  sapling: { w: 21, h: 31, foot: [5, 3] },
  saplingStar: { w: 24, h: 34, foot: [5, 3], light: { up: 16, r: 16, color: GOLD } },
  saplingBaubles: { w: 24, h: 32, foot: [5, 3] },
  pineStar: { w: 32, h: 58, foot: [7, 4], light: { up: 30, r: 24, color: GOLD } },
  pineBaubles: { w: 34, h: 52, foot: [7, 4], light: { up: 26, r: 22, color: GOLD } },
  pineRibbon: { w: 34, h: 52, foot: [7, 4] },
  archCandy: { w: 44, h: 56, posts: 18, light: { up: 44, r: 22, color: GOLD } },
  skyLanternA: { w: 24, h: 27 },
  skyLanternB: { w: 24, h: 27 },
} as const satisfies Record<string, { w: number; h: number; foot?: readonly [number, number]; posts?: number; light?: { up: number; r: number; color: string } }>

export type GroveArt = keyof typeof GROVE_ART

/**
 * A picture standing with its feet at (`x`, `y`): `flip` mirrors it, `flat`
 * lies on the ground under everyone, `free` stands where the room already
 * keeps walkers off (on the mine's rocks) so it adds no solid, `eve` is there
 * only on the Christmas Night's days (the Festa de Natal), and `deep` is built
 * once the snow lies this deep (`realmWinter.depth`; a heap of snow waits in
 * its place until then, so the ground it keeps never changes).
 */
export type GrovePiece = { art: GroveArt; x: number; y: number; flip?: true; flat?: true; free?: true; eve?: true; deep?: number }

/** A wrapped box of the chalet's family (`render/chaletPresents.ts`) lying at (`x`, `y`). */
export type GrovePresent = { box: ChaletBoxId; x: number; y: number; eve?: true; free?: true }

const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })

/** The campfire: the bottom middle of its ring of stones. */
export const GROVE_FIRE = { x: 116, y: 402 } as const
/** The fire's flames: where they burn over the ring (px above its feet) and the pool of light they throw. */
export const FIRE_LIGHT = { up: 20, r: 58, color: '255,170,90' } as const

/** The igloo's feet, and the doorway in its picture (px from its top left): who's inside shows through it. */
export const GROVE_IGLOO = { x: 566, y: 380 } as const
export const IGLOO_DOOR = { x: 38, y: 27, w: 14, h: 19 } as const
/** Spheal, inside the igloo: where it stands when it peeks out (its feet, world px). */
export const IGLOO_GUEST = { dex: 363, x: GROVE_IGLOO.x - 29 + IGLOO_DOOR.x + 7, y: GROVE_IGLOO.y - 1, facing: 0 } as const satisfies Host

/* ---------------- The pieces ---------------- */

/** The lanterns' path: low stone lanterns along the road in from the plaza (off the lines a tap walks to Sudowoodo and the benches), an arch over the path south, then down the paths west. */
const LANTERNS: readonly GrovePiece[] = [
  // The road, east to west.
  { art: 'lanternStone', x: 606, y: 298 },
  { art: 'lanternStone', x: 504, y: 292 },
  { art: 'lanternStone', x: 474, y: 228 },
  { art: 'lanternStone', x: 426, y: 268 },
  // The path south, to the workshop: an arch of candy canes and lights where it leaves the clearing.
  { art: 'archCandy', x: 324, y: 292 },
  // The path west, to the board, and the one down to the mine.
  { art: 'lanternStone', x: 222, y: 256 },
  { art: 'lanternStone', x: 172, y: 278 },
]

/** The campfire's circle in the south-west lawn: a long log and a stump to sit on, cocoa on a crate, a lantern, a chopping stump. */
const CAMP: readonly GrovePiece[] = [
  { art: 'logLong', x: GROVE_FIRE.x + 2, y: GROVE_FIRE.y - 36 },
  { art: 'stump', x: GROVE_FIRE.x - 50, y: GROVE_FIRE.y - 2 },
  { art: 'logA', x: GROVE_FIRE.x + 54, y: GROVE_FIRE.y + 2 },
  { art: 'cocoa', x: GROVE_FIRE.x + 66, y: GROVE_FIRE.y - 26 },
  { art: 'lanternStorm', x: GROVE_FIRE.x - 60, y: GROVE_FIRE.y - 24 },
  { art: 'stumpAxe', x: GROVE_FIRE.x - 62, y: GROVE_FIRE.y + 30 },
]

/** The igloo's corner in the south-east: the igloo, blocks cut for the next one, crystals and a snowball pile. */
const ICE_CORNER: readonly GrovePiece[] = [
  { art: 'igloo', x: GROVE_IGLOO.x, y: GROVE_IGLOO.y },
  { art: 'iceBlocks', x: 612, y: 384 },
  { art: 'crystalA', x: 530, y: 364 },
  { art: 'snowballs', x: 534, y: 404, deep: 0.4 },
]

/** The mine's mouth: ice crystals grown on the rocks either side of it, and one out on the snow by Snom. */
const MINE: readonly GrovePiece[] = [
  { art: 'crystalB', x: 42, y: 290, free: true },
  { art: 'crystalC', x: 122, y: 290, free: true },
  { art: 'crystalA', x: 18, y: 300 },
]

/** Bibarel's carpentry as a toy workshop: its hanging sign, toys out front, firewood, a sawhorse and its sawdust. */
const WORKSHOP: readonly GrovePiece[] = [
  { art: 'toySign', x: 248, y: 440 },
  { art: 'firewood', x: 196, y: 432 },
  { art: 'toyHorse', x: 284, y: 458 },
  { art: 'toyTrain', x: 340, y: 456 },
  { art: 'nutcracker', x: 262, y: 448 },
  { art: 'blocks', x: 296, y: 476 },
  { art: 'sawhorse', x: 366, y: 474 },
  { art: 'sawdust', x: 346, y: 478, flat: true },
]

/** Stantler's corner, north of the road by the Safari's gate: a trough of hay. */
const MANGER: readonly GrovePiece[] = [{ art: 'trough', x: 470, y: 170 }]

/** Lit pines and saplings of every size at the clearing's edges, and what stands among them. */
const WOODS: readonly GrovePiece[] = [
  { art: 'pineStar', x: 284, y: 66 },
  { art: 'pineBaubles', x: 362, y: 60 },
  { art: 'pineRibbon', x: 444, y: 92 },
  { art: 'pineBaubles', x: 110, y: 138 },
  { art: 'pineStar', x: 92, y: 474 },
  { art: 'pineStar', x: 520, y: 462 },
  { art: 'pineBaubles', x: 618, y: 414 },
  { art: 'saplingStar', x: 22, y: 196 },
  { art: 'saplingBaubles', x: 624, y: 296 },
  { art: 'saplingStar', x: 404, y: 132 },
  { art: 'sapling', x: 14, y: 430 },
  { art: 'snowFort', x: 40, y: 50, deep: 0.55 },
  { art: 'snowmanElf', x: 236, y: 126, deep: 0.3 },
  { art: 'lanternSnow', x: 256, y: 136 },
  { art: 'mailbox', x: 478, y: 318 },
  { art: 'birdhouse', x: 246, y: 300 },
]

/** The Festa de Natal's extra piece (22 to 25/12; the presents and the guests have their own lists): candles lit on a stump by the fire. */
const EVE: readonly GrovePiece[] = [
  { art: 'candles', x: GROVE_FIRE.x + 72, y: GROVE_FIRE.y + 8, eve: true },
]

export const GROVE_PIECES: readonly GrovePiece[] = [...LANTERNS, ...CAMP, ...ICE_CORNER, ...MINE, ...WORKSHOP, ...MANGER, ...WOODS, ...EVE]

/**
 * Presents tucked about the grove, in the chalet's wrappings: at Sudowoodo's
 * feet (it is the Christmas tree, after all), behind rocks and trees, by the
 * igloo and the fire. The Festa de Natal brings more.
 */
export const GROVE_PRESENTS: readonly GrovePresent[] = [
  // Under the tree that isn't one: two small ones right at its feet, on ground it already keeps (so a tap on Sudowoodo walks as straight as ever), and a big one by the lantern.
  { box: 'b05', x: GROVE_HOST.x - 9, y: GROVE_HOST.y + 4, free: true },
  { box: 'b14', x: GROVE_HOST.x + 9, y: GROVE_HOST.y + 4, free: true },
  { box: 'b11', x: 490, y: 296 },
  // Peeking from behind the rock by the road, and the one at the south edge.
  { box: 'b03', x: 592, y: 326 },
  { box: 'b06', x: 250, y: 474 },
  // Among the pines up north and at the edges.
  { box: 'b08', x: 462, y: 100 },
  { box: 'b10', x: 130, y: 144 },
  { box: 'b12', x: 572, y: 98 },
  { box: 'b13', x: 118, y: 472 },
  { box: 'b09', x: 542, y: 470 },
  { box: 'b01', x: 20, y: 388 },
  { box: 'b07', x: 266, y: 92 },
  // Along the ways: by the board, the benches and the lanterns.
  { box: 'b04', x: 116, y: 222 },
  { box: 'b05', x: 226, y: 306 },
  { box: 'b03', x: 414, y: 326 },
  { box: 'b06', x: 262, y: 190 },
  // By the fire and the igloo.
  { box: 'b14', x: GROVE_FIRE.x - 26, y: GROVE_FIRE.y + 34 },
  { box: 'b02', x: 606, y: 402 },
  // The Festa: the boxes pile up.
  { box: 'b12', x: GROVE_HOST.x - 28, y: GROVE_HOST.y + 1, eve: true },
  { box: 'b07', x: GROVE_HOST.x + 24, y: GROVE_HOST.y + 1, eve: true },
  { box: 'b09', x: 620, y: 318, eve: true },
  { box: 'b08', x: 372, y: 190, eve: true },
  { box: 'b13', x: 280, y: 196, eve: true },
]

/** How wide each of the chalet's boxes lies (px), for the ground it keeps: `render/chaletPresents.ts` draws them. */
const BOX_HALF: Record<ChaletBoxId, number> = { b01: 7, b02: 9, b03: 6, b04: 5, b05: 5, b06: 6, b07: 7, b08: 7, b09: 10, b10: 11, b11: 7, b12: 11, b13: 9, b14: 5, golden: 10 }

/* ---------------- Pokémon ---------------- */

/** Round the fire, warming up: Teddiursa and Swinub on the long log, Eevee by the stump, Pichu before its log. */
const CAMPERS: readonly Host[] = [
  { dex: 216, x: GROVE_FIRE.x - 16, y: GROVE_FIRE.y - 28, facing: 0 },
  { dex: 220, x: GROVE_FIRE.x + 22, y: GROVE_FIRE.y - 28, facing: 0 },
  { dex: 133, x: GROVE_FIRE.x - 38, y: GROVE_FIRE.y + 4, facing: 2 },
  { dex: 172, x: GROVE_FIRE.x + 40, y: GROVE_FIRE.y + 8, facing: 6 },
]

/** Stantler eating at the trough, and Snorunt among the crystals at the mine's mouth. */
const STANTLER: Host = { dex: 234, x: 444, y: 190, facing: 3 }
const OTHERS: readonly Host[] = [STANTLER, { dex: 361, x: 56, y: 302, facing: 0 }]

/**
 * On the Festa de Natal the fire draws a crowd: Hoothoot perched on the long
 * log and Cyndaquil up on the other one (`lift`: how far above its feet it's
 * drawn; they stand on the seats, which already keep walkers off).
 */
export const EVE_GUESTS: readonly (Host & { lift: number })[] = [
  { dex: 163, x: GROVE_FIRE.x + 2, y: GROVE_FIRE.y - 35.5, facing: 0, lift: 15 },
  { dex: 155, x: GROVE_FIRE.x + 60, y: GROVE_FIRE.y + 2.5, facing: 6, lift: 11 },
]

/* ---------------- Dressing what the town already has ---------------- */

/**
 * The wreath on your base's entrance, by the exterior it wears: where it
 * hangs (its middle, px from the entrance's spot in the layout, `x`/`y` of the
 * `mine` piece), over the opening. The tree's door already wears one in its
 * snowy picture, so it gets a swag of pine and bells over the door instead.
 */
export const ENTRANCE_DRESS: Record<BaseExterior, { art: 'wreath' | 'swag'; dx: number; dy: number }> = {
  cave: { art: 'wreath', dx: 7, dy: -62 },
  tree: { art: 'swag', dx: 3, dy: -38 },
  bush: { art: 'wreath', dx: 0, dy: -44 },
  sand: { art: 'wreath', dx: 2, dy: -50 },
}

/** The wreath on the board of bases' roof, and the one over the workshop's counter (their middles, world px). */
export const WREATHS = [
  { x: 147, y: 124 },
  { x: 298, y: 360 },
] as const

/**
 * Strings of lights: over your base's entrance between its two lamps, along
 * the board's eaves, down the workshop's two eaves from its ridge, and an arc
 * over the Safari's gate between its posts' tops.
 */
const LAMP_TOP = 40
const STRANDS: readonly Strand[] = [
  { from: { x: 244, y: 196 - LAMP_TOP }, to: { x: 400, y: 196 - LAMP_TOP }, sag: 10, y: 195 },
  { from: { x: 96, y: 143 }, to: { x: 198, y: 143 }, sag: 4, y: 207 },
  { from: { x: 270, y: 350 }, to: { x: 306, y: 310 }, sag: 3, y: 405 },
  { from: { x: 312, y: 310 }, to: { x: 372, y: 348 }, sag: 3, y: 405 },
  { from: { x: 520, y: 118 }, to: { x: 604, y: 118 }, sag: -16, y: 217 },
]

/* ---------------- Sudowoodo, the Christmas tree ---------------- */

/** Where Sudowoodo stands, dressed (the trail's host, `GROVE_HOST`): its light for the night. */
export const SUDOWOODO_LIGHT = { x: GROVE_HOST.x, y: GROVE_HOST.y - 16, r: 20, color: GOLD } as const

/* ---------------- The room ---------------- */

/** The lobby's pictures standing in the grove: lit pines among the room's own, a decorated one behind your base, the snowman. */
const PROPS: readonly NatalProp[] = [
  { pic: 'tree3', x: 322, y: 98 },
  { pic: 'pineLights', x: 548, y: 92 },
  { pic: 'pineLights', x: 96, y: 62 },
  { pic: 'snowman', x: 214, y: 114 },
]

/** What a picture of the lobby's keeps walkers off. */
const propFoot = (p: NatalProp) => oval(p.x, p.y - 3, 8, 4)

const pieceFoot = (p: GrovePiece): Shape[] => {
  const { foot, posts } = GROVE_ART[p.art] as { foot?: readonly [number, number]; posts?: number }
  if (posts) return [oval(p.x - posts, p.y - 2, 3, 2), oval(p.x + posts, p.y - 2, 3, 2)]
  return foot && !p.flat && !p.free ? [oval(p.x, p.y - foot[1], foot[0], foot[1])] : []
}

/** Snom under its little mound by the mine (it stays through the grace: `render/realmNatalRest.ts`). */
export const SNOM: Host & { buried: true } = { dex: 872, x: NATAL_SNOM.at.x, y: NATAL_SNOM.at.y - 6, facing: 1, buried: true }

/** The ground the grove keeps on any event day (the Festa's extras are walked through: they come and go with the day, and a solid never turns up around a trainer). */
const solids: readonly Shape[] = [
  ...PROPS.map(propFoot),
  oval(SNOM.x, SNOM.y - 2, 5, 3),
  ...[...CAMPERS, ...OTHERS].map((f) => oval(f.x, f.y - 2, 6, 3)),
  ...GROVE_PIECES.filter((p) => !p.eve).flatMap(pieceFoot),
  ...GROVE_PRESENTS.filter((p) => !p.eve && !p.free).map((p) => oval(p.x, p.y - 2, BOX_HALF[p.box], 3)),
  oval(GROVE_FIRE.x, GROVE_FIRE.y - 8, 20, 8),
]

/** The trail's entry of `NATAL_LAYOUT`: the lobby's pictures, the Pokémon, the strings and the ground the whole grove keeps. */
export const GROVE_ROOM = {
  props: PROPS,
  figures: [SNOM, ...CAMPERS, ...OTHERS],
  strands: STRANDS,
  solids,
} as const satisfies NatalRoom

/** A light of the grove's for the night: world px, the halo's radius, its color as `r,g,b`. */
export type GroveLight = { x: number; y: number; r: number; color: string }

const pieceLight = (p: GrovePiece): GroveLight[] => {
  const light = (GROVE_ART[p.art] as { light?: { up: number; r: number; color: string } }).light
  return light ? [{ x: p.x, y: p.y - light.up, r: light.r, color: light.color }] : []
}

const EVERYDAY_LIGHTS: readonly GroveLight[] = [
  ...GROVE_PIECES.filter((p) => !p.eve && p.deep === undefined).flatMap(pieceLight),
  { x: GROVE_FIRE.x, y: GROVE_FIRE.y - FIRE_LIGHT.up, r: FIRE_LIGHT.r, color: FIRE_LIGHT.color },
  SUDOWOODO_LIGHT,
  // The igloo's doorway, lit from inside, and the workshop's sign.
  { x: IGLOO_GUEST.x, y: GROVE_IGLOO.y - 12, r: 18, color: WARM },
  { x: 318, y: 372, r: 30, color: WARM },
]
const EVE_LIGHTS: readonly GroveLight[] = [...EVERYDAY_LIGHTS, ...GROVE_PIECES.filter((p) => p.eve).flatMap(pieceLight)]

/**
 * The grove's lights for the night's halos, as plain data (world px, the
 * halo's radius, the color as `r,g,b`): the lanterns, the fire, the lit
 * pines, the crystals' cold glow, Sudowoodo. `eve`: with the Festa's extras.
 */
export const groveLights = (eve: boolean): readonly GroveLight[] => (eve ? EVE_LIGHTS : EVERYDAY_LIGHTS)
