import { assetUrl } from '../assets'
import { artImages, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { drawSnow, presentSprite } from './natalArt'

/**
 * The winter night Natal's video plays in (`ui/natalVideo.ts`): the sky, the
 * snowy clearing under the screen with its pines, snowman and presents, the
 * falling snow; and the bauble that is its play button. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

const PICS = ['pine', 'pine-lights', 'snowman'] as const
type Pic = (typeof PICS)[number]
const pictures = artImages((id: Pic) => assetUrl(`natal/${id}.png`))

const SKY = ['#0b1230', '#0e1739', '#121e46', '#172652', '#1c2e60', '#22376e', '#294080'] as const

/**
 * What stands in the clearing: `at` px in from its side of the view, its feet `down` (a share of the snow's depth) below
 * the snow's edge, back to front. `wide` and `tall`: only in a view at least that big, where it has room of its own.
 */
const CLEARING: readonly { pic: Pic | 'present'; side: 'left' | 'right'; at: number; down: number; wide?: number; tall?: number }[] = [
  { pic: 'pine', side: 'left', at: 62, down: 0.16, wide: 560 },
  { pic: 'pine', side: 'right', at: 56, down: 0.14, wide: 560 },
  { pic: 'pine-lights', side: 'left', at: 22, down: 0.36 },
  { pic: 'pine-lights', side: 'right', at: 20, down: 0.44, tall: 180 },
  { pic: 'snowman', side: 'right', at: 56, down: 0.9, tall: 230 },
  { pic: 'present', side: 'left', at: 52, down: 0.78, tall: 230 },
]

/** The height of the snow on the ground at `x`: two slow waves. */
const drift = (x: number) => Math.round(Math.sin(x / 31) * 3 + Math.sin(x / 13 + 2) * 1.5)

const ready = (image: HTMLImageElement | null) => !!image && image.complete && image.naturalWidth > 0

/** Everything of the night that holds still. */
const paintStill = (ctx: Ctx, w: number, h: number, edge: number) => {
  const band = Math.ceil(edge / SKY.length) + 1
  SKY.forEach((color, i) => {
    ctx.fillStyle = color
    ctx.fillRect(0, i * band, w, i === SKY.length - 1 ? h : band)
    // Each tone dissolves into the one above it.
    if (i > 0) for (const [up, every] of [[1, 2], [2, 2], [3, 4], [5, 4], [8, 8]] as const) for (let x = (up * 3) % every; x < w; x += every) ctx.fillRect(x, i * band - up, 1, 1)
  })
  // A far line of woods, then the clearing's snow.
  for (let x = 0; x < w; x += 7) {
    const tall = 9 + Math.floor(hash2(x, 3, 1212) * 9)
    for (let y = 0; y < tall; y++) {
      const half = Math.ceil((y / tall) * 5)
      ctx.fillStyle = y < 2 ? '#b4c6e2' : '#14224c'
      ctx.fillRect(x - half, edge - tall + y + 4, half * 2, 1)
    }
  }
  for (let x = 0; x < w; x++) {
    const top = edge + drift(x)
    for (const [color, from] of [['#ffffff', 0], ['#e6eef9', 2], ['#d3e0f2', 12], ['#c4d4ec', 26]] as const) {
      ctx.fillStyle = color
      ctx.fillRect(x, top + from + (from > 2 ? drift(x + 40) : 0), 1, h)
    }
  }
  for (const p of CLEARING) {
    if (w < (p.wide ?? 0) || h < (p.tall ?? 0)) continue
    const picture = p.pic === 'present' ? null : pictures.get(p.pic)
    const image = p.pic === 'present' ? presentSprite('red') : ready(picture) ? picture : null
    if (!image) continue
    const x = p.side === 'left' ? p.at : w - p.at
    const y = edge + Math.round(p.down * (h - edge))
    ctx.fillStyle = '#a9bddd'
    ctx.fillRect(Math.round(x - image.width / 4), y - 2, Math.round(image.width / 2), 3)
    ctx.drawImage(image, Math.round(x - image.width / 2), y - image.height + 4)
  }
}

/** A night to paint over a canvas, any size (art px), `time` in s: what holds still is painted once per size. */
export const createTheater = () => {
  let still: HTMLCanvasElement | null = null
  let whole = false
  const paint = (ctx: Ctx, w: number, h: number, time: number) => {
    const edge = h - Math.min(48, Math.round(h * 0.22))
    if (!still || still.width !== w || still.height !== h || !whole) {
      whole = PICS.every((id) => ready(pictures.get(id)))
      still ??= createCanvas(w, h)
      still.width = w
      still.height = h
      paintStill(context2d(still), w, h, edge)
    }
    ctx.drawImage(still, 0, 0)
    ctx.fillStyle = '#dfeaff'
    const stars = Math.round((w * edge) / 620)
    for (let i = 0; i < stars; i++) if ((time * 0.5 + i * 1.7) % 6 < 5) ctx.fillRect(Math.floor(hash2(i, 1, 1212) * w), Math.floor(hash2(i, 2, 1212) * (edge - 22)), 1, 1)
    drawSnow(ctx, w, h, time, 1.1)
  }
  const dispose = () => {
    if (still) still.width = still.height = 0
    still = null
  }
  return { paint, dispose }
}

/* ---------------- The play button: a bauble ---------------- */

/** The bauble's size (art px): its gold cap on the first rows, the ball under it. */
export const BAUBLE = { w: 25, h: 29 } as const

const REDS = ['#ff9a8a', '#f25a4e', '#d83a3a', '#b42634', '#861a2a'] as const
const PLAY = ['11....', '1111..', '111111', '1111111.', '11111111', '1111111.', '111111', '1111..', '11....']

let bauble: string | null = null

/** A red glass bauble hung by its gold cap, a play sign on it, as a data URL. */
export const baubleUrl = () => {
  if (bauble) return bauble
  const { w, h } = BAUBLE
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const c = { x: 12, y: 16, r: 12 }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2)
      if (d > c.r + 0.4) continue
      // Lit from the upper left, checkered where two tones meet.
      const lit = Math.sqrt((x - 8) ** 2 + (y - 11) ** 2) / 4.2 + ((x + y) % 2) * 0.35
      ctx.fillStyle = d > c.r - 0.7 ? '#4a0d18' : REDS[Math.min(REDS.length - 1, Math.floor(lit))]!
      ctx.fillRect(x, y, 1, 1)
    }
  ctx.fillStyle = '#6a4208'
  ctx.fillRect(8, 1, 9, 5)
  ctx.fillStyle = '#f2b824'
  ctx.fillRect(9, 2, 7, 3)
  ctx.fillStyle = '#ffe98a'
  ctx.fillRect(10, 2, 2, 3)
  ctx.fillStyle = '#6a4208'
  ctx.fillRect(11, 0, 3, 1)
  for (const [color, dx, dy] of [['#4a0d18', 1, 1], ['#ffffff', 0, 0]] as const) {
    ctx.fillStyle = color
    PLAY.forEach((row, y) => [...row].forEach((px, x) => px === '1' && ctx.fillRect(9 + x + dx, 12 + y + dy, 1, 1)))
  }
  return (bauble = canvas.toDataURL())
}
