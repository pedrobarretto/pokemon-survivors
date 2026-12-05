import { context2d, createCanvas, fromStrings, lazy, type Palette, type PixelSprite } from '../engine/pixelart'

/**
 * Pixel art of Natal 2026's Bonsly line (`game/winterKitDMoves.ts`,
 * `game/winterKitDSystem.ts`): the sprites its effects blit and its move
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

/** Sudowoodo's own rock: its body's ochre (1 shade, 2 body, 3 light, 4 the pale speckle). */
const STONE = { 1: '#8a5a28', 2: '#c08a40', 3: '#e0b060', 4: '#f4dc98' } as const
const STONE_LINE = '#3a2410'

/** The rocks it throws: three boulders, so a volley isn't one stamped thrice. */
const ROCKS = [
  ['..2222..', '.233322.', '23343322', '23333221', '22332221', '12222211', '.111111.'],
  ['.22222..', '2334322.', '23333221', '22332221', '12222211', '.11111..'],
  ['..222...', '.23332..', '2343322.', '2333222.', '2232221.', '1222211.', '.11111..'],
] as const

/** A chip off a landed rock. */
const CHIP = ['23', '21']
const SHARD = ['.3.', '232', '.21']

/** A tear (1 deep, 2 water, 3 light). */
const TEAR = ['.2.', '.3.', '232', '221', '.1.']
const WATER = { 1: '#2870c8', 2: '#58b8f8', 3: '#e0f6ff' } as const

/** A leaf off Sudowoodo's hands (1 dark, 2 green, 3 light). */
const LEAF = ['.23', '232', '12.']
const LEAF_BIG = ['..23', '.233', '2322', '122.']
const GREEN = { 1: '#2a7a30', 2: '#58b838', 3: '#a8e870' } as const

/** A foe that lost track of the tree: a question mark over its head. */
const WHAT = ['.111.', '1...1', '...1.', '..1..', '.....', '..1..']

/** The whack's impact star (1 its tips, 2 its heart). */
const POW = ['...1...', '1..1..1', '.1.2.1.', '..222..', '1122211', '..222..', '.1.2.1.', '1..1..1', '...1...']

/** The meter's marks: a sprig for the tree pose, a tear for Bonsly's. */
const SPRIG = ['.22.22.', '2332332', '.22122.', '...1...', '...1...']

export const WINTER_D_FX = {
  rocks: lazy(() => ROCKS.map((rows) => outline(sprite(rows, STONE), STONE_LINE))),
  chip: lazy(() => sprite(CHIP, STONE)),
  shard: lazy(() => outline(sprite(SHARD, STONE), STONE_LINE)),
  tear: lazy(() => outline(sprite(TEAR, WATER), '#10305a')),
  drop: lazy(() => sprite(['3', '2'], WATER)),
  leaf: lazy(() => sprite(LEAF, GREEN)),
  leafBig: lazy(() => outline(sprite(LEAF_BIG, GREEN), '#143a18')),
  what: lazy(() => outline(sprite(WHAT, { 1: '#ffffff' }), '#181828')),
  pow: lazy(() => sprite(POW, { 1: '#ffe070', 2: '#ffffff' })),
  sprig: lazy(() => outline(sprite(SPRIG, { 1: '#8a5a28', 2: '#58b838', 3: '#a8e870' }), '#143a18')),
  sprigDim: lazy(() => outline(sprite(SPRIG, { 1: '#58483a', 2: '#607058', 3: '#889880' }), '#181c18')),
  tearMark: lazy(() => outline(sprite(TEAR, WATER), '#10305a')),
  tearDim: lazy(() => outline(sprite(TEAR, { 1: '#485868', 2: '#708090', 3: '#a8b4c0' }), '#181c20')),
}

/* ---------------- Move icon ---------------- */

/** Rock Throw: a boulder in the air, speed lines behind it (1 shade, 2 body, 3 light, 4 speckle, 5 the lines). */
export const WINTER_KIT_D_ICONS = {
  rockThrow: () =>
    outline(
      sprite(
        ['5....222..', '.5.2233322', '5.23343332', '..23333322', '5.22333221', '.512222211', '5..122221.', '....1111..'],
        { ...STONE, 5: '#f8f8f8' },
      ),
      STONE_LINE,
    ),
} as const satisfies Record<string, () => PixelSprite>
