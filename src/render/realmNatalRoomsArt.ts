import { assetUrl } from '../assets'
import { artImages, canvasCache, context2d, createCanvas, fromStrings, readPixels, type Palette } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { presentSprite } from './chaletPresents'
import type { Gift } from './realmNatalRoomsLayout'

/**
 * The art of Natal 2026 inside the Poké Realm's rooms (`render/realmNatalRooms.ts`
 * draws with it): the pieces too big for pixel strings are PixelLab PNGs in
 * `public/assets/realm/natal/rooms/` (the three trees, the hearth's fire, a
 * Santa hat, the gingerbread house, the mirror ball, the sack of coal) beside
 * the chalet's and the carpentry's Christmas furniture, which the rooms
 * reuse; everything small is code. Presents are always the chalet's wraps
 * (`presentSprite`), so the town has one family of them.
 */

type Ctx = CanvasRenderingContext2D
type Canvas = HTMLCanvasElement

/* ---------------- PNGs ---------------- */

/** Each picture's path under `public/assets/` (no extension). */
const PICTURES = {
  cafeTree: 'realm/natal/rooms/cafe-tree',
  arcadeTree: 'realm/natal/rooms/arcade-tree',
  cornerTree: 'realm/natal/rooms/corner-tree',
  /** The hearth's fire: six frames of the fireplace's opening, side by side (`FIRE`). */
  fire: 'realm/natal/rooms/cafe-fire',
  hat: 'realm/natal/rooms/hat',
  gingerbread: 'realm/natal/rooms/gingerbread',
  mirrorBall: 'realm/natal/rooms/mirror-ball',
  coalSack: 'realm/natal/rooms/coal-sack',
  fireplace: 'furniture/xmasFireplace',
  logs: 'realm/chalet/logs',
  poinsettia: 'realm/chalet/poinsettia',
  train: 'realm/chalet/train',
} as const

export type RoomPicture = keyof typeof PICTURES

const pictures = artImages((key: RoomPicture) => assetUrl(`${PICTURES[key]}.png`))
const copies = canvasCache<RoomPicture, Canvas>()

/** A picture as a canvas, once it's in; null meanwhile (the piece draws nothing). */
export const picture = (key: RoomPicture): Canvas | null => {
  let c = copies.get(key)
  if (!c) {
    const copy = pictures.copy(key)
    if (copy) copies.set(key, (c = copy))
  }
  return c ?? null
}

/** Starts every picture loading, so they're in by the time a room shows. */
export const loadRoomPictures = () => {
  for (const key of Object.keys(PICTURES) as RoomPicture[]) pictures.get(key)
}

/** Where the fire's frames go on the fireplace's art (image px), and how many there are. */
export const FIRE = { x: 16, y: 19, w: 22, h: 26, frames: 6, fps: 7 } as const

/** The toy train's cars on its picture (the engine first, facing left): each car's columns. */
export const TRAIN_CARS = [
  { x: 0, w: 19 },
  { x: 19, w: 13 },
  { x: 32, w: 12 },
] as const

/* ---------------- Pixel strings ---------------- */

const sprites = canvasCache<string, Canvas>()

const made = (key: string, make: () => Canvas) => {
  let c = sprites.get(key)
  if (!c) sprites.set(key, (c = make()))
  return c
}

/** A string sprite with a one-pixel outline round it (the canvas grows a pixel each way). */
const outlined = (rows: readonly string[], palette: Palette, outline: string) => {
  const art = fromStrings(rows, palette)
  const canvas = createCanvas(art.width + 2, art.height + 2)
  const ctx = context2d(canvas)
  ctx.fillStyle = outline
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (palette[row[x]!]) ctx.fillRect(x, y, 3, 3)
  })
  ctx.drawImage(art, 1, 1)
  return canvas
}

/** A small Santa hat, for a cabinet's top: its brim's middle sits on what wears it. */
const HAT = ['.....rrr...', '....rrrrd..', '...rrrrrdww', '..rrrrrrdww', '..rrrrrrrd.', '.wwwwwwwww.', 'wwwwwwwwwww', 'sswwwwwwwss']
export const smallHat = () => made('hat', () => outlined(HAT, { r: '#e04040', d: '#a02030', w: '#fffaf0', s: '#d8ccc0' }, '#3a1018'))

/** A stocking hanging by its cuff, its foot to the left. */
const STOCKING = ['.ccccc', '.ccccc', '.bbbbd', '.bbbbd', '.bbbbd', 'bbbbbd', 'bbbbbd', 'bbbbd.']
/** A stocking's colors: its body, the body's shade and the cuff. */
export type Sock = readonly [body: string, shade: string, cuff: string]
export const SOCKS = {
  red: ['#e04040', '#a02030', '#fffaf0'],
  green: ['#3fae5a', '#22703a', '#fffaf0'],
  white: ['#f4f0e8', '#c8c0b8', '#e04040'],
  gold: ['#f8c838', '#b07c18', '#fffaf0'],
  /** Team Rocket's: black, a red cuff, and coal up to the brim. */
  rocket: ['#2c2630', '#141018', '#d83030'],
} as const satisfies Record<string, Sock>

export const stocking = (kind: keyof typeof SOCKS) =>
  made(`sock:${kind}`, () => {
    const [b, d, c] = SOCKS[kind]
    const art = outlined(STOCKING, { b, d, c }, kind === 'rocket' ? '#000000' : '#3a1018')
    if (kind !== 'rocket') return art
    // Lumps of coal sticking out of the cuff.
    const canvas = createCanvas(art.width, art.height + 3)
    const ctx = context2d(canvas)
    ctx.drawImage(art, 0, 3)
    ctx.fillStyle = '#0c0a10'
    ctx.fillRect(2, 0, 3, 4)
    ctx.fillRect(4, 1, 3, 3)
    ctx.fillStyle = '#4a4860'
    ctx.fillRect(3, 1, 1, 1)
    ctx.fillRect(5, 2, 1, 1)
    return canvas
  })

/** A lump of coal lying on the floor. */
const LUMP = ['.kkk.', 'kbkkk', 'kkkbk', '.kkk.']
export const coalLump = () => made('lump', () => fromStrings(LUMP, { k: '#141018', b: '#4a4860' }))

/** A paper snowflake cut from a folded sheet, in two turns (it spins on its thread). */
const FLAKES = [
  ['....1....', '.1.111.1.', '..1.1.1..', '.1.111.1.', '111111111', '.1.111.1.', '..1.1.1..', '.1.111.1.', '....1....'],
  ['1...1...1', '.1..1..1.', '..1.1.1..', '...111...', '111111111', '...111...', '..1.1.1..', '.1..1..1.', '1...1...1'],
] as const
export const FLAKE_TINTS = ['#ffffff', '#c8ecff', '#ffd0ec'] as const
export const paperFlake = (turn: 0 | 1, tint: number) => made(`flake:${turn}:${tint}`, () => fromStrings(FLAKES[turn], { 1: FLAKE_TINTS[tint % FLAKE_TINTS.length]! }))

/** A sprig of mistletoe under a red bow. */
const MISTLETOE = ['...rr.rr...', '..rRRrRRr..', '...rrgrr...', '..gg.g.gg..', '.gGg.g.gGg.', 'gGGgwgwgGGg', 'gGg.wgw.gGg', '.g..gGg..g.', '....gGg....', '.....g.....']
export const mistletoe = () => made('mistletoe', () => outlined(MISTLETOE, { r: '#c02830', R: '#f05050', g: '#2a7a40', G: '#5cc070', w: '#fffaf0' }, '#12301c'))

/** A little heart, for whoever stands under the mistletoe. */
const HEART = ['.1.1.', '11111', '11111', '.111.', '..1..']
export const heart = () => made('heart', () => fromStrings(HEART, { 1: '#ff6088' }))

/** A music note, for the choir. */
const NOTE = ['..11', '..1.', '..1.', '111.', '111.']
export const note = (color: string) => made(`note:${color}`, () => fromStrings(NOTE, { 1: color }))

/** An Advent wreath for the counter: a ring of pine with four candles (their flames are drawn live). */
const WREATH = ['..c..c..c..c..', '..c..c..c..c..', '.gcggcggcggcg.', 'gGgGrgGGgrGgGg', 'gGGgGGgGGgGGgg', '.gggggggggggg.']
export const adventWreath = () => made('advent', () => outlined(WREATH, { g: '#2a7a40', G: '#4faa60', c: '#fff4e0', r: '#e04040' }, '#12301c'))
/** Where the Advent wreath's four wicks are (px from the outlined sprite's left, its top row). */
export const WREATH_WICKS = [3, 6, 9, 12] as const

/** A candle in a little holder, for a table (its flame is drawn live). */
const CANDLE = ['.c.', '.c.', '.c.', 'bcb', 'bbb']
export const candle = () => made('candle', () => outlined(CANDLE, { c: '#fff4e0', b: '#c89838' }, '#4a3010'))

/** A sprig of holly with its berries, lying on a table. */
const HOLLY = ['g.g.g', 'gGrGg', '.grg.']
export const holly = () => made('holly', () => fromStrings(HOLLY, { g: '#22703a', G: '#4faa60', r: '#e83838' }))

/* ---------------- Garlands and tinsel ---------------- */

/** A pine garland's needles, light to dark. */
const PINE = ['#3f9a52', '#2a7a40', '#17542c'] as const

/** Tinsel's foil, light to dark, and the glint that runs along it. */
export const TINSEL = {
  gold: ['#fff0a0', '#f8c838', '#a87010'],
  red: ['#ffb0a8', '#e83838', '#8a1c28'],
  green: ['#b8f8b0', '#38c858', '#167034'],
  silver: ['#ffffff', '#c8d4e8', '#7888a8'],
  pink: ['#ffd8f0', '#ff70c0', '#a82878'],
} as const

export type TinselColor = keyof typeof TINSEL

/**
 * A garland `w` px long hanging in swags `span` px wide that dip `sag` px:
 * pine (bows where it's tied up) or tinsel in a foil color (frilly, a pixel
 * sticking out here and there). Bulbs and glints are drawn live over it.
 */
export const swag = (w: number, span: number, sag: number, of: 'pine' | TinselColor, bows = true) =>
  made(`swag:${w}:${span}:${sag}:${of}:${bows}`, () => {
    const c = createCanvas(w, sag + 9)
    const g = context2d(c)
    const tones = of === 'pine' ? PINE : TINSEL[of]
    for (let x = 0; x < w; x++) {
      const y = swagY(x, span, sag) + 1
      const r = hash2(x, of.length, 1247)
      g.fillStyle = tones[2]
      g.fillRect(x, y, 1, of === 'pine' ? 5 : 4)
      g.fillStyle = tones[1]
      g.fillRect(x, y + 1, 1, of === 'pine' ? 3 : 2)
      if (r < 0.5) {
        g.fillStyle = tones[0]
        g.fillRect(x, y + 1 + Math.floor(r * (of === 'pine' ? 4 : 3)), 1, 1)
      }
      // A needle's tip (or a strand of foil) sticking out, above or below.
      if (r > 0.7) {
        g.fillStyle = tones[1]
        g.fillRect(x, r > 0.85 ? y - 1 : y + (of === 'pine' ? 5 : 4), 1, 1)
      }
    }
    if (bows && of === 'pine') {
      for (let x = 0; x <= w; x += span) {
        const bx = Math.min(w - 4, Math.max(3, Math.round(x)))
        g.fillStyle = '#8a1c28'
        g.fillRect(bx - 3, 0, 7, 4)
        g.fillRect(bx - 1, 4, 3, 3)
        g.fillStyle = '#d83a3a'
        g.fillRect(bx - 2, 1, 2, 2)
        g.fillRect(bx + 1, 1, 2, 2)
        g.fillRect(bx, 4, 1, 2)
      }
    }
    return c
  })

/**
 * A line of tinsel `w` px long whose top runs at `at(x)` (world px): foil
 * `thick` px deep, a strand sticking out here and there. `top`: the world y
 * of the canvas's second row (a row above is kept for the strands).
 */
export const tinsel = (key: string, w: number, of: TinselColor, thick: number, seed: number, at: (x: number) => number) =>
  made(`tinsel:${key}`, () => {
    const ys = Array.from({ length: w }, (_, x) => at(x))
    const top = Math.min(...ys)
    const canvas = createCanvas(w, Math.max(...ys) - top + thick + 3)
    const g = context2d(canvas)
    const tones = TINSEL[of]
    for (let x = 0; x < w; x++) {
      const y = ys[x]! - top + 1
      const r = hash2(x, seed, 1255)
      g.fillStyle = tones[2]
      g.fillRect(x, y, 1, thick)
      g.fillStyle = tones[1]
      g.fillRect(x, y + 1, 1, thick - 2)
      g.fillStyle = tones[0]
      g.fillRect(x, y + (r < 0.5 ? 0 : 1 + Math.floor(r * (thick - 2))), 1, 1)
      if (r > 0.6) {
        g.fillStyle = tones[1]
        g.fillRect(x, r > 0.8 ? y - 1 : y + thick, 1, thick > 3 && r > 0.7 && r < 0.75 ? 2 : 1)
      }
    }
    return Object.assign(canvas, { top })
  }) as Canvas & { top: number }

/** A wire `w` px long hanging `at(x)` px down along it (at most `sag`). */
export const wire = (w: number, sag: number, at: (x: number) => number) =>
  made(`wire:${w}:${sag}`, () => {
    const canvas = createCanvas(w, sag + 2)
    const g = context2d(canvas)
    g.fillStyle = '#174428'
    for (let x = 0; x < w; x++) g.fillRect(x, at(x), 1, 1)
    return canvas
  })

/** How far down (px) a swag `span` wide and `sag` deep hangs `x` px along it. */
export const swagY = (x: number, span: number, sag: number) => Math.round(Math.sin(((x % span) / span) * Math.PI) * sag)

/* ---------------- Presents ---------------- */

/**
 * A heap of presents as one picture: `gifts` in their wraps, painted back to
 * front on a canvas that holds them all. `at`: the world point its top-left
 * stands at.
 */
export const heap = (key: string, gifts: readonly Gift[]) =>
  made(`heap:${key}:${gifts.length}`, () => {
    const boxes = gifts.map((gift) => ({ gift, art: presentSprite(gift.box) }))
    const left = Math.min(...boxes.map((b) => b.gift.x - Math.ceil(b.art.width / 2)))
    const right = Math.max(...boxes.map((b) => b.gift.x + Math.ceil(b.art.width / 2)))
    const top = Math.min(...boxes.map((b) => b.gift.y - b.art.height))
    const bottom = Math.max(...boxes.map((b) => b.gift.y))
    const canvas = createCanvas(right - left, bottom - top)
    const ctx = context2d(canvas)
    for (const b of [...boxes].sort((a, c) => a.gift.y - c.gift.y)) ctx.drawImage(b.art, b.gift.x - Math.floor(b.art.width / 2) - left, b.gift.y - b.art.height - top)
    return Object.assign(canvas, { at: { x: left, y: top } })
  }) as Canvas & { at: { x: number; y: number } }

/* ---------------- Rugs and rails ---------------- */

/** The café's runner: red wool in a green and cream border, a snowflake woven every few steps and a fringe at both ends. */
export const runner = (w: number, h: number) =>
  made(`runner:${w}:${h}`, () => {
    const c = createCanvas(w, h)
    const g = context2d(c)
    const flake = ['..1..', '1.1.1', '.111.', '11111', '.111.', '1.1.1', '..1..']
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const edge = Math.min(x, w - 1 - x)
        const end = Math.min(y, h - 1 - y)
        // The fringe: every other thread at the two ends.
        if (end < 2) {
          if (x % 2 === 0 && edge > 0) ((g.fillStyle = '#f4e8d0'), g.fillRect(x, y, 1, 1))
          continue
        }
        const weave = hash2(x, y, 1248)
        g.fillStyle = edge === 0 || end === 2 ? '#7a1420' : edge <= 2 || end <= 4 ? '#2a7a40' : edge === 3 || end === 5 ? '#f4e8d0' : weave < 0.12 ? '#a81c2c' : weave > 0.9 ? '#cc3040' : '#b82434'
        g.fillRect(x, y, 1, 1)
      }
    }
    g.fillStyle = '#f4e8d0'
    const cx = Math.floor(w / 2) - 2
    for (let y = 14; y + 7 < h - 8; y += 24) flake.forEach((row, fy) => [...row].forEach((ch, fx) => ch === '1' && g.fillRect(cx + fx, y + fy, 1, 1)))
    // A small diamond between the snowflakes.
    g.fillStyle = '#f8c838'
    for (let y = 26; y + 3 < h - 8; y += 24) for (const [dx, dy] of [[2, 0], [1, 1], [2, 1], [3, 1], [2, 2]] as const) g.fillRect(cx + dx, y + dy, 1, 1)
    return c
  })

/**
 * The toy train's track: an oval of two rails on wooden sleepers, as wide and
 * tall as `rx`, `ry` (its middle at the canvas's).
 */
export const track = (rx: number, ry: number) =>
  made(`track:${rx}:${ry}`, () => {
    const pad = 3
    const c = createCanvas((rx + pad) * 2 + 1, (ry + pad) * 2 + 1)
    const g = context2d(c)
    const cx = rx + pad
    const cy = ry + pad
    // Sleepers first: short ticks across the rails, every few px of the oval's turn.
    const steps = 44
    g.fillStyle = '#6a4a2a'
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2
      for (let k = -2; k <= 2; k++) g.fillRect(Math.round(cx + Math.cos(a) * (rx + k * 0.9)), Math.round(cy + Math.sin(a) * (ry + k * 0.9)), 1, 1)
    }
    // The two rails, steel with a light top.
    for (const [k, color] of [[-1.5, '#5a6070'], [1.5, '#5a6070'], [-1.5, '#c8d0dc'], [1.5, '#c8d0dc']] as const) {
      g.fillStyle = color
      const lift = color === '#c8d0dc' ? -1 : 0
      for (let i = 0; i < 400; i++) {
        const a = (i / 400) * Math.PI * 2
        g.fillRect(Math.round(cx + Math.cos(a) * (rx + k)), Math.round(cy + Math.sin(a) * (ry + k)) + lift, 1, 1)
      }
    }
    return c
  })

/* ---------------- Neon ---------------- */

/** A neon sign: a glyph of tube (`1`, its core lighter `2`) on a halo of its color, like the arcade's own signs. */
export const neon = (key: string, sign: { color: string; core: string; rows: readonly string[] }) =>
  made(`neon:${key}`, () => {
    const w = Math.max(...sign.rows.map((r) => r.length)) + 6
    const canvas = createCanvas(w, sign.rows.length + 6)
    const ctx = context2d(canvas)
    const plot = (color: string, alpha: number, dx: number, dy: number) => {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      sign.rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && ctx.fillRect(x + 3 + dx, y + 3 + dy, 1, 1)))
    }
    for (let r = 2; r >= 1; r--) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]] as const) plot(sign.color, r === 2 ? 0.12 : 0.25, dx, dy)
    plot(sign.color, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.fillStyle = sign.core
    sign.rows.forEach((row, y) => [...row].forEach((ch, x) => ch === '2' && ctx.fillRect(x + 3, y + 3, 1, 1)))
    return canvas
  })

/** The arcade's two Christmas signs: a snowflake and a candy cane. */
export const NEON_SIGNS = {
  flake: { color: '#7ae8ff', core: '#ffffff', rows: ['.....1.....', '..1.111.1..', '.1...1...1.', '..1..1..1..', '.11..2..11.', '11111211111', '.11..2..11.', '..1..1..1..', '.1...1...1.', '..1.111.1..', '.....1.....'] },
  cane: { color: '#ff5a6a', core: '#ffe0e0', rows: ['..1111..', '.12..21.', '.1....1.', '.1....1.', '......1.', '......2.', '......1.', '......1.', '......2.', '......1.', '......1.'] },
} as const

/* ---------------- Pools of light ---------------- */

const pools = canvasCache<string, Canvas>()

/** A pool of light for the night to add back: three bands of a round glow, no gradient (`color` as `r,g,b`). */
export const pool = (r: number, color: string) => {
  const key = `${r}:${color}`
  let c = pools.get(key)
  if (c) return c
  c = createCanvas(r * 2, r * 2)
  const g = context2d(c)
  for (let y = 0; y < r * 2; y++) {
    for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r
      if (d > 1) continue
      g.fillStyle = `rgba(${color},${d < 0.35 ? 0.3 : d < 0.68 ? 0.17 : 0.08})`
      g.fillRect(x, y, 1, 1)
    }
  }
  pools.set(key, c)
  return c
}

/* ---------------- Reading a tree's lights ---------------- */

const twinkles = canvasCache<RoomPicture, readonly { x: number; y: number }[]>()

/**
 * Where a tree's painted lights and baubles are (image px), read from its
 * pixels: the bright, saturated ones, a few of them kept apart. They're what
 * blinks. Empty until the picture is in (or if its pixels can't be read).
 */
export const treeLights = (key: RoomPicture): readonly { x: number; y: number }[] => {
  const held = twinkles.get(key)
  if (held) return held
  const art = picture(key)
  if (!art) return []
  const data = readPixels(context2d(art), 0, 0, art.width, art.height)?.data
  const out: { x: number; y: number }[] = []
  if (data) {
    // Leave the topper and the pot alone: only the boughs blink.
    for (let y = Math.round(art.height * 0.2); y < art.height * 0.8; y++) {
      for (let x = 1; x < art.width - 1; x++) {
        const i = (y * art.width + x) * 4
        if (data[i + 3]! < 200) continue
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
        const max = Math.max(r, g, b)
        if (max < 215 || max - Math.min(r, g, b) < 60) continue
        if (out.every((o) => Math.abs(o.x - x) + Math.abs(o.y - y) > 4)) out.push({ x, y })
      }
    }
  }
  twinkles.set(key, out)
  return out
}

/** Draws `art` with the bottom middle of its canvas at (x, y), on whole pixels. */
export const stand = (ctx: Ctx, art: CanvasImageSource & { width: number; height: number }, x: number, y: number) => ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height))
