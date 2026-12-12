import { context2d, createCanvas, fromStrings, lazy, type Palette, type PixelSprite } from '../engine/pixelart'

/**
 * Pixel art of Natal 2026's Iron Bundle (`game/winterKitCMoves.ts`,
 * `game/winterKitCSystem.ts`): the sprites its effects blit and its move
 * icon. Only the engine is imported, so `art.ts` can spread the icon in
 * without a cycle.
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

/** The sack beside the meter: the orb of ice on Iron Bundle's back (1 shade, 2 ice, 3 light, 4 glint). */
const SACK = ['.2222.', '233432', '233332', '223332', '122221', '.1111.']

/** The same orb lit up while the thrusters burn (the palette swaps). */
const ORB = { 1: '#2860b8', 2: '#58a8f0', 3: '#b8e8ff', 4: '#ffffff' } as const
const ORB_HOT = { 1: '#58a8f0', 2: '#b8e8ff', 3: '#ffffff', 4: '#fff8b0' } as const
const ORB_COLD = { 1: '#405878', 2: '#7088a0', 3: '#a8b8c8', 4: '#d0d8e0' } as const

/* The stat Quark Drive raised, as a mark (1 the mark, 2 its light). */

/** Speed: chevrons racing right. */
const SPEED = ['1..2...', '.1..2..', '..1..2.', '.1..2..', '1..2...']
/** Damage: a blade. */
const MIGHT = ['.....22', '....22.', '1..22..', '.122...', '.11....', '1..1...']
/** Cooldown: a clock's face. */
const HASTE = ['.111.', '1.2.1', '1.221', '1...1', '.111.']
/** Area: a ring spreading round a point. */
const AREA = ['.111.', '1...1', '1.2.1', '1...1', '.111.']

/** The arrow over the mark as the stat goes up. */
const UP = ['..1..', '.111.', '11111']

/** A chip of ice thrown off the supercooled jet (1 shade, 2 ice, 3 light). */
const CHIP = ['.3.', '323', '.1.']
const CRYSTAL = ['..3..', '.323.', '32123', '.212.', '..1..']

/** A spark of the Drive's light orbiting Iron Bundle: a four-point twinkle (1 its tips, 2 its heart). */
const QUARK = ['..1..', '..2..', '12221', '..2..', '..1..']

const ICE = { 1: '#4888c0', 2: '#98d0f0', 3: '#e8f8ff' } as const

/** The color of each stat's mark, its meter and the thrusters' tint. */
export const QUARK_COLORS = {
  speed: ['#48c868', '#b0f8b8'],
  might: ['#e84838', '#f8b0a0'],
  haste: ['#e8b020', '#fff0a0'],
  area: ['#a868e8', '#e0c0f8'],
} as const

const mark = (rows: readonly string[], colors: readonly [string, string]) => outline(sprite(rows, { 1: colors[0], 2: colors[1] }), '#101820')

export const WINTER_C_FX = {
  sack: lazy(() => outline(sprite(SACK, ORB), '#102040')),
  sackHot: lazy(() => outline(sprite(SACK, ORB_HOT), '#102040')),
  sackCold: lazy(() => outline(sprite(SACK, ORB_COLD), '#182028')),
  stats: lazy(() => ({
    speed: mark(SPEED, QUARK_COLORS.speed),
    might: mark(MIGHT, QUARK_COLORS.might),
    haste: mark(HASTE, QUARK_COLORS.haste),
    area: mark(AREA, QUARK_COLORS.area),
  })),
  up: lazy(() => outline(sprite(UP, { 1: '#ffffff' }), '#101820')),
  chip: lazy(() => sprite(CHIP, ICE)),
  crystal: lazy(() => outline(sprite(CRYSTAL, ICE), '#204870')),
  quark: lazy(() => sprite(QUARK, { 1: '#58c8f8', 2: '#ffffff' })),
  quarkHot: lazy(() => sprite(QUARK, { 1: '#f8e060', 2: '#ffffff' })),
}

/* ---------------- The Paradox Pokémon's mark ---------------- */

/** An hourglass, for the partner select's Paradox section (`ui/starterSelect.ts`): 1 its frame, 2 the glass, 3 the sand. */
const HOURGLASS = [
  '11111111111',
  '.122222221.',
  '.123333321.',
  '..1233321..',
  '...12321...',
  '....131....',
  '...12321...',
  '..1223221..',
  '.122333221.',
  '.123333321.',
  '11111111111',
]

export const paradoxMark = () => outline(sprite(HOURGLASS, { 1: '#e8b020', 2: '#d8f4ff', 3: '#48b8e8' }), '#182040')

/* ---------------- Move icon ---------------- */

/** Chilling Water: a drop of water with frost in its heart (1 deep, 2 water, 3 light, 4 frost). */
export const WINTER_KIT_C_ICONS = {
  chillingWater: () =>
    outline(
      sprite(['....22....', '...2332...', '..233332..', '.23343332.', '.23444332.', '.23343322.', '.12333221.', '..122221..', '...1111...'], { 1: '#2058a8', 2: '#3890e0', 3: '#88d0f8', 4: '#ffffff' }),
    ),
} as const satisfies Record<string, () => PixelSprite>
