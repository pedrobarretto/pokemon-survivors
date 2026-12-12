import { context2d, createCanvas, fromStrings, lazy, type Palette, type PixelSprite } from '../engine/pixelart'

/**
 * Pixel art of Natal 2026's second batch of families
 * (`game/winterKitBMoves.ts`, `game/winterKitBSystem.ts`): the sprites their
 * effects blit and their move icons. Only the engine is imported, so `art.ts`
 * can spread the icons in without a cycle.
 */

const sprite = (rows: readonly string[], palette: Palette) => {
  const w = Math.max(...rows.map((r) => r.length))
  return fromStrings(rows.map((r) => r.padEnd(w, '.')), palette)
}

/** A one-pixel dark outline around a sprite. */
const outline = (s: PixelSprite, color = '#181818'): PixelSprite => {
  const canvas = createCanvas(s.width + 2, s.height + 2)
  const ctx = context2d(canvas)
  const sil = createCanvas(s.width, s.height)
  const sctx = context2d(sil)
  sctx.drawImage(s, 0, 0)
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = color
  sctx.fillRect(0, 0, sil.width, sil.height)
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const) ctx.drawImage(sil, dx, dy)
  ctx.drawImage(s, 1, 1)
  return canvas
}

const icon = (rows: readonly string[], palette: Palette) => () => outline(sprite(rows, palette))

/* ---------------- Effect sprites ---------------- */

/** Chingling's bell: gold, with its red and white rope on top and the clapper below. */
const BELL = [
  '....55....',
  '...5665...',
  '....55....',
  '...1221...',
  '..123221..',
  '.12322241.',
  '.12322241.',
  '1232222441',
  '1222224441',
  '1244444441',
  '.11177111.',
  '....77....',
]
/** Chimecho's wind chime: the white bell with its red marks, and the paper tail hanging under it. */
const CHIME = [
  '....66....',
  '...1661...',
  '..122221..',
  '.12322221.',
  '.12322241.',
  '.15222451.',
  '..155551..',
  '...1441...',
  '....21....',
  '....24....',
  '....55....',
  '....51....',
  '....5.....',
]
const BELL_GOLD = { 1: '#8a6410', 2: '#f8d048', 3: '#fff8b8', 4: '#d89c20', 5: '#e04838', 6: '#ffffff', 7: '#5a3c08' }
const CHIME_WHITE = { 1: '#6880b0', 2: '#eef6ff', 3: '#ffffff', 4: '#a8c4e8', 5: '#e05858', 6: '#f8d848' }

/** A music note off a tolling bell. */
const NOTE = ['..1..', '..11.', '..1.1', '..1..', '.11..', '111..', '.11..']

/** A hailstone: a rough chunk of ice. */
const HAILSTONE = ['..111..', '.12331.', '1233321', '1233221', '1232241', '.12441.', '..111..']
/** A shard of ice an impact throws. */
const SHARD = ['.1.', '121', '131', '121', '.1.']
/** A six-armed snowflake. */
const FLAKE = ['..1..', '1.1.1', '.121.', '1.1.1', '..1..']
/** A glint on something frozen or full. */
const GLINT = ['..1..', '..1..', '11211', '..1..', '..1..']

/** One of Bergmite's ice plates: a long shard of ice, lit down its left edge. */
const PLATE = ['..11..', '.1331.', '133221', '132221', '132241', '122241', '122441', '.1441.', '..11..']

/**
 * A block of one of Bergmite's walls: a faceted chunk of ice, lit from the
 * upper left, snow on its top.
 */
const BLOCK = [
  '....666666....',
  '..6666666666..',
  '.166663366661.',
  '12333333322241',
  '12333332222441',
  '12333322222441',
  '12332222224441',
  '12322222244441',
  '12222222444441',
  '12222224444451',
  '15222244444551',
  '15522444445551',
  '.155555555551.',
  '..1111111111..',
]
const ICE = { 1: '#2c6ca4', 2: '#8cd4f4', 3: '#e4f8ff', 4: '#5cacdc', 5: '#3c84bc', 6: '#ffffff' }

export const WINTER_B_FX = {
  bell: lazy(() => outline(sprite(BELL, BELL_GOLD), '#3c2804')),
  chime: lazy(() => outline(sprite(CHIME, CHIME_WHITE), '#283860')),
  noteGold: lazy(() => outline(sprite(NOTE, { 1: '#fff0a0' }), '#7a5410')),
  notePale: lazy(() => outline(sprite(NOTE, { 1: '#ffffff' }), '#5878a8')),
  hailstone: lazy(() => outline(sprite(HAILSTONE, { 1: '#4890c8', 2: '#98d8f4', 3: '#ffffff', 4: '#68b0e0' }), '#184068')),
  shard: lazy(() => sprite(SHARD, { 1: '#68b8e8', 2: '#c8f0ff', 3: '#ffffff' })),
  flake: lazy(() => sprite(FLAKE, { 1: '#d0ecf8', 2: '#ffffff' })),
  glint: lazy(() => sprite(GLINT, { 1: '#d8f4ff', 2: '#ffffff' })),
  plate: lazy(() => outline(sprite(PLATE, { 1: '#3c84bc', 2: '#98d8f4', 3: '#ffffff', 4: '#64b0e0' }), '#184068')),
  block: lazy(() => sprite(BLOCK, ICE)),
}

/* ---------------- Move icons ---------------- */

export const WINTER_KIT_B_ICONS = {
  uproar: icon(['4...22...4', '.4.2332.4.', '4.123321.4', '..233332..', '.12333321.', '.12333321.', '1233333321', '1222222221', '.11155111.', '....55....'], { 1: '#8a6410', 2: '#d89c20', 3: '#f8d848', 4: '#ffffff', 5: '#5a3c08' }),
  hail: icon(['.111......', '12331..11.', '123321.1231', '.1221..1321', '..11....11.', '....111...', '...12331..', '...123321.', '....12221.', '.....111..'], { 1: '#4890c8', 2: '#98d8f4', 3: '#ffffff' }),
  iceSpinner: icon(['...1111...', '..123321..', '.12311231.', '1231..1321', '121.33.121', '121.33.121', '1231..1321', '.13211321.', '..123321..', '...1111...'], { 1: '#3878a8', 2: '#88c8e8', 3: '#ffffff' }),
  bodyPress: icon(['..111111..', '.12333321.', '1233333321', '1233333321', '1222222221', '.11111111.', '4...44...4', '.4..44..4.', '..4.44.4..', '1111111111'], { 1: '#2c6ca4', 2: '#8cd4f4', 3: '#e4f8ff', 4: '#ffffff' }),
} as const satisfies Record<string, () => PixelSprite>
