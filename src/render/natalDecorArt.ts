import { context2d, createCanvas, fromStrings, type PixelSprite } from '../engine/pixelart'
import { hash2 } from '../engine/rng'

/**
 * Natal 2026's decoration drawn in code (`ui/natalLobby.ts` and
 * `render/logo.ts` use it): the snow lying on the lobby's cards, the string
 * of lights across the top of the screen, the bulbs round "press start", the
 * bow on the event's card, and the logo's hat, snow and garland. The pieces
 * the CSS uses come as data URLs, built once. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

const urls = new Map<string, string>()

/** A picture as a data URL at its own size (the icons' `toIconUrl` squares them), built once. */
const toUrl = (key: string, build: () => PixelSprite) => {
  let url = urls.get(key)
  if (url === undefined) {
    const sprite = build()
    url = sprite.toDataURL()
    sprite.width = sprite.height = 0
    urls.set(key, url)
  }
  return url
}

/** The bulbs' colors: each one lit, and resting between blinks. */
const BULBS = [
  { lit: '#ff5a4a', rest: '#b8303a' },
  { lit: '#ffd84a', rest: '#c8962a' },
  { lit: '#5fe07a', rest: '#2a9a4c' },
  { lit: '#5ab4ff', rest: '#3468c8' },
] as const
const WIRE = '#174428'
const SHINE = '#ffffff'

/** A bulb hanging with its cap at (x, y): 4 px wide, 6 tall. */
const bulb = (ctx: Ctx, x: number, y: number, color: (typeof BULBS)[number], lit: boolean) => {
  ctx.fillStyle = '#2a2a38'
  ctx.fillRect(x + 1, y, 2, 1)
  ctx.fillStyle = lit ? color.lit : color.rest
  ctx.fillRect(x + 1, y + 1, 2, 5)
  ctx.fillRect(x, y + 2, 4, 3)
  if (lit) {
    ctx.fillStyle = SHINE
    ctx.fillRect(x + 1, y + 2, 1, 2)
  }
}

/* ---------------- The string of lights ---------------- */

/** One swag of the string (art px): the wire sags `sag` px between its ends, a bulb every `every` px. */
const SWAG = { w: 60, h: 16, sag: 6, every: 12 } as const

/** The wire's height at `x` along a swag `w` wide: up at both ends, `sag` px down in the middle. */
const wireAt = (x: number, w: number, sag: number) => Math.round(Math.sin((x / w) * Math.PI) * sag)

/** Draws a string of lights from (x, y) across `w` px in swags, every other bulb lit on `frame` 0 and the rest on 1. `from` shifts the colors. */
const stringLights = (ctx: Ctx, x: number, y: number, w: number, frame: number, from = 0) => {
  const swags = Math.max(1, Math.round(w / SWAG.w))
  const span = w / swags
  ctx.fillStyle = WIRE
  for (let i = 0; i < w; i++) ctx.fillRect(x + i, y + wireAt(i % span, span, SWAG.sag), 1, 1)
  let n = from
  for (let i = Math.floor(SWAG.every / 2); i < w - 2; i += SWAG.every, n++) bulb(ctx, x + i - 2, y + wireAt(i % span, span, SWAG.sag) + 1, BULBS[n % BULBS.length]!, n % 2 === frame)
}

/** The string's swag for the CSS to repeat across the top of the lobby: both blink frames, one over the other. */
export const lightsTileUrl = () =>
  toUrl('natal:lights', () => {
    // Four swags of five bulbs, so the colors and the blink come round before the tile repeats.
    const w = SWAG.w * 4
    const canvas = createCanvas(w, SWAG.h * 2)
    const ctx = context2d(canvas)
    for (const frame of [0, 1]) stringLights(ctx, 0, 1 + frame * SWAG.h, w, frame)
    return canvas
  })

/** The lights tile's size (art px): its width, and one frame's height. */
export const LIGHTS_TILE = { w: SWAG.w * 4, h: SWAG.h } as const

/* ---------------- The bulbs round "press start" ---------------- */

const FRAME_CELL = 8

/** A frame of bulbs for a `border-image` (corner cells and two-bulb edges), in blink frame 0 or 1. */
export const bulbFrameUrl = (frame: 0 | 1) =>
  toUrl(`natal:frame${frame}`, () => {
    const c = FRAME_CELL
    const canvas = createCanvas(c * 4, c * 4)
    const ctx = context2d(canvas)
    const dot = (x: number, y: number, n: number) => {
      const color = BULBS[(n + frame) % BULBS.length]!
      const lit = (n + frame) % 2 === 0
      ctx.fillStyle = WIRE
      ctx.fillRect(x + 1, y + 1, 6, 6)
      ctx.clearRect(x + 2, y + 2, 4, 4)
      ctx.fillStyle = lit ? color.lit : color.rest
      ctx.fillRect(x + 2, y + 2, 4, 4)
      ctx.clearRect(x + 2, y + 2, 1, 1)
      ctx.clearRect(x + 5, y + 2, 1, 1)
      ctx.clearRect(x + 2, y + 5, 1, 1)
      ctx.clearRect(x + 5, y + 5, 1, 1)
      if (lit) {
        ctx.fillStyle = SHINE
        ctx.fillRect(x + 3, y + 3, 1, 1)
      }
    }
    // The wire runs through every cell's middle.
    ctx.fillStyle = WIRE
    ctx.fillRect(4, 3, c * 4 - 8, 2)
    ctx.fillRect(4, c * 4 - 5, c * 4 - 8, 2)
    ctx.fillRect(3, 4, 2, c * 4 - 8)
    ctx.fillRect(c * 4 - 5, 4, 2, c * 4 - 8)
    const spots: readonly (readonly [number, number])[] = [
      [0, 0], [1, 0], [2, 0], [3, 0],
      [3, 1], [3, 2], [3, 3],
      [2, 3], [1, 3], [0, 3],
      [0, 2], [0, 1],
    ]
    spots.forEach(([cx, cy], n) => dot(cx * c, cy * c, n))
    return canvas
  })

export const BULB_FRAME = { cell: FRAME_CELL } as const

/* ---------------- The snow on the cards ---------------- */

/** The snow cap (art px): a rounded end each side, `mid` px of drift between them for the CSS to repeat. Its last `lap` rows lie over the card's own edge. */
export const SNOW_CAP = { end: 6, mid: 40, h: 9, lap: 3 } as const

const SNOW = { top: '#ffffff', body: '#f4f8fd', soft: '#dde7f4', shade: '#b4c6e2' } as const

/** Where the drift's top lies at each px of its middle (rows from the cap's top): gentle humps, the same at both ends so it repeats. */
const DRIFT = [2, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2] as const
/** The middle's columns an icicle hangs from. */
const DRIPS: ReadonlySet<number> = new Set([8, 30])

/** Snow lying along a card's top edge, for a `border-image`: ends that round off, a middle that repeats. */
export const snowCapUrl = () =>
  toUrl('natal:cap', () => {
    const { end, mid, h } = SNOW_CAP
    const canvas = createCanvas(end * 2 + mid, h)
    const ctx = context2d(canvas)
    /** The snow's last row: under it only an icicle hangs. */
    const base = h - 2
    const column = (x: number, top: number, drip = false) => {
      ctx.fillStyle = SNOW.body
      ctx.fillRect(x, top, 1, base - top + 1)
      ctx.fillStyle = SNOW.top
      ctx.fillRect(x, top, 1, 1)
      if (base - top >= 3) {
        ctx.fillStyle = SNOW.soft
        ctx.fillRect(x, base - 1, 1, 1)
      }
      ctx.fillStyle = SNOW.shade
      ctx.fillRect(x, base, 1, drip ? 2 : 1)
    }
    for (let x = 0; x < mid; x++) column(end + x, DRIFT[x]!, DRIPS.has(x))
    // The ends: the drift's top rounds down to the card.
    const ENDS = [6, 5, 4, 3, 3, 2] as const
    ENDS.forEach((top, i) => {
      column(i, top)
      column(end * 2 + mid - 1 - i, top)
    })
    return canvas
  })

/* ---------------- The bow ---------------- */

/** A ribbon bow: 1 its edge, 2 the ribbon, 3 its light, 4 the knot, 5 its shade. */
const BOW = [
  '.111.......111.',
  '12321.....12321',
  '123221...122321',
  '1222221.1222221',
  '.12222141222221',
  '..12224442221..',
  '.12225141522221',
  '1222551.1552221',
  '12251.....15221',
  '.111.......111.',
]

/** The bow on the event's card. */
export const bowUrl = () => toUrl('natal:bow', () => fromStrings(BOW, { 1: '#6a1420', 2: '#e04848', 3: '#ff9a8a', 4: '#f2b824', 5: '#a82430' }))

export const BOW_SIZE = { w: 15, h: 10 } as const

/* ---------------- The logo ---------------- */

/** A Santa hat leaning left, its tip falling to the right: 1 its edge, 2 the red, 3 its light, 4 its shade, 5 the fur, 6 the fur's shade. */
const HAT = [
  '..........1111.......',
  '........11223211.....',
  '......11222232211....',
  '.....1222222232221...',
  '....122222222232221..',
  '...12222222224422221.',
  '..1222222222441.1221.',
  '..122222222244...1551',
  '.1555555222441...1551',
  '15555555555551....11.',
  '155555555555551......',
  '165555555555561......',
  '.1666666666661.......',
  '..11111111111........',
]

export const logoHat = (): PixelSprite => fromStrings(HAT, { 1: '#5a1018', 2: '#e23c3c', 3: '#ff8a7a', 4: '#a8242c', 5: '#ffffff', 6: '#c6d5ea' })

/**
 * Lays snow on the top edges of `mask`'s letters into `ctx` at (dx, dy): a
 * column's first pixel counts while it's near the top of the line (so the
 * inside of a letter stays clear), with a drip here and there.
 */
export const snowOnLetters = (ctx: Ctx, mask: PixelSprite, dx: number, dy: number) => {
  const { data } = mask.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, mask.width, mask.height)
  const top = (x: number) => {
    for (let y = 0; y < mask.height; y++) if (data[(y * mask.width + x) * 4 + 3]! > 0) return y
    return -1
  }
  for (let x = 0; x < mask.width; x++) {
    const y = top(x)
    if (y < 0 || y > mask.height * 0.3) continue
    // Thicker in the middle of a letter's top than at its corners.
    const edge = top(x - 1) !== y || top(x + 1) !== y
    const thick = edge ? 2 : 3 + (hash2(x, 7, 1225) < 0.3 ? 1 : 0)
    ctx.fillStyle = SNOW.body
    ctx.fillRect(dx + x, dy + y - 2, 1, thick)
    ctx.fillStyle = SNOW.top
    ctx.fillRect(dx + x, dy + y - 2, 1, 1)
    ctx.fillStyle = SNOW.shade
    ctx.fillRect(dx + x, dy + y - 2 + thick - 1, 1, 1)
    if (!edge && hash2(x, 3, 1225) < 0.12) ctx.fillRect(dx + x, dy + y - 2 + thick, 1, 1)
  }
}

/** The garland under the logo: `w` px of lights in swags with a bow where each swag is tied. */
export const logoGarland = (w: number): PixelSprite => {
  const canvas = createCanvas(w, SWAG.h + 3)
  const ctx = context2d(canvas)
  stringLights(ctx, 0, 2, w, 0)
  // Every bulb of the logo's garland is lit: the picture doesn't blink.
  stringLights(ctx, 0, 2, w, 1)
  const swags = Math.max(1, Math.round(w / SWAG.w))
  const knot = fromStrings(['.2.2.', '21312', '.2.2.', '.2.2.'], { 1: '#6a1420', 2: '#e04848', 3: '#f2b824' })
  for (let i = 0; i <= swags; i++) ctx.drawImage(knot, Math.min(w - 5, Math.max(0, Math.round((i * w) / swags) - 2)), 0)
  return canvas
}

/* ---------------- The plaza's string between the shop's lamps ---------------- */

const lampStrings = new Map<number, readonly [PixelSprite, PixelSprite]>()

/** How far the plaza's string hangs down in its middle (art px). */
const LAMP_SAG = 13

/** A string of lights `w` px long in one long swag, tied at both ends, in its two blink frames. Its ties are its top corners. */
export const lampString = (w: number) => {
  let frames = lampStrings.get(w)
  if (!frames) {
    const make = (frame: number) => {
      const canvas = createCanvas(w, LAMP_SAG + 9)
      const ctx = context2d(canvas)
      ctx.fillStyle = WIRE
      for (let i = 0; i < w; i++) ctx.fillRect(i, wireAt(i, w, LAMP_SAG), 1, 1)
      let n = 0
      for (let i = 8; i < w - 6; i += 11, n++) bulb(ctx, i - 2, wireAt(i, w, LAMP_SAG) + 1, BULBS[n % BULBS.length]!, n % 2 === frame)
      return canvas
    }
    frames = [make(0), make(1)]
    lampStrings.set(w, frames)
  }
  return frames
}
