import type { PlayableId } from '../data/hatchlings'
import type { StatueFinish } from '../data/statues'
import { canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { statueForm } from '../realm/statues'
import { drawPokemon, fitSprites, loadSpecies, sprites } from './sprites'

/**
 * A mastery statue (`game/mastery.ts`) for the secret bases: the species' own
 * Idle frame carved in one material, its light and shade read from the
 * sprite's, on a pedestal of the same. Stone, or cast in gold.
 */

const art = canvasCache<string, HTMLCanvasElement>()

/** The widest a statue's Pokémon is drawn (px), a little under a base's tile, and the least body height a wide one shrinks to. */
const FIT = { w: 22, h: 14 } as const

/** Room to draw the frame in before it's cropped, and the feet's height in it. */
const ROOM = { w: 96, h: 96, feet: 84 } as const

/** The pedestal's size (px): a step wider than the top slab. */
const BASE = { w: 22, h: 7 } as const

type Rgb = readonly [number, number, number]

/** Each material from its darkest tone (the outline) to its brightest, and its pedestal: top edge, face, foot, outline. */
const MATERIAL: Record<StatueFinish, { ramp: readonly Rgb[]; slab: readonly [string, string, string, string] }> = {
  stone: {
    ramp: [[52, 56, 70], [92, 98, 114], [126, 134, 148], [162, 170, 180], [196, 202, 208], [226, 230, 232]],
    slab: ['#c8ccd2', '#8c93a2', '#6a7082', '#34384a'],
  },
  gold: {
    ramp: [[84, 48, 16], [146, 92, 24], [196, 138, 34], [232, 182, 56], [250, 216, 102], [255, 246, 190]],
    slab: ['#fff0b0', '#d8a030', '#9a6418', '#54300f'],
  },
}

const luma = (r: number, g: number, b: number) => (r * 0.3 + g * 0.59 + b * 0.11) / 255

/** Repaints the drawn pixels in a material: each at the tone its brightness falls on, between the frame's own darkest and lightest, and cut hard at the edges. */
const carve = (image: ImageData, ramp: readonly Rgb[]) => {
  const d = image.data
  let low = 1
  let high = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]! <= 40) continue
    const l = luma(d[i]!, d[i + 1]!, d[i + 2]!)
    low = Math.min(low, l)
    high = Math.max(high, l)
  }
  const span = Math.max(0.001, high - low)
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3]! <= 40) {
      d[i + 3] = 0
      continue
    }
    const at = (luma(d[i]!, d[i + 1]!, d[i + 2]!) - low) / span
    const [r, g, b] = ramp[Math.min(ramp.length - 1, Math.floor(at * ramp.length))]!
    d[i] = r
    d[i + 1] = g
    d[i + 2] = b
    d[i + 3] = 255
  }
}

/** The drawn pixels' box, or null while nothing is drawn. */
const bounds = ({ data, width, height }: ImageData) => {
  let [l, r, t] = [width, -1, height]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue
      l = Math.min(l, x)
      r = Math.max(r, x)
      t = Math.min(t, y)
    }
  }
  return r < 0 ? null : { l, r, t }
}

/** The statue of `id` in `finish`, its pedestal's foot on the canvas's bottom row and its middle on the canvas's; null until the sprite is in (it loads on the first ask). */
export const statueArt = (id: PlayableId, finish: StatueFinish): HTMLCanvasElement | null => {
  const key = `${finish}:${id}`
  const hit = art.get(key)
  if (hit) return hit
  const { dex } = statueForm(id, finish)
  const raw = sprites(dex)
  if (raw.variant === undefined) {
    void loadSpecies(dex).catch(() => {})
    return null
  }
  const { ramp, slab } = MATERIAL[finish]
  const room = createCanvas(ROOM.w, ROOM.h)
  const ctx = context2d(room)
  drawPokemon(ctx, fitSprites(raw, FIT.w, FIT.h), 'Idle', 0, 0, ROOM.w / 2, ROOM.feet)
  const image = ctx.getImageData(0, 0, ROOM.w, ROOM.h)
  carve(image, ramp)
  const box = bounds(image)
  // Nothing drawn yet: the Idle sheet is still on its way.
  if (!box) return null
  ctx.putImageData(image, 0, 0)
  const half = Math.max(BASE.w / 2, ROOM.w / 2 - box.l, box.r + 1 - ROOM.w / 2)
  const h = ROOM.feet - box.t + BASE.h
  const c = createCanvas(half * 2, h)
  const out = context2d(c)
  const [edge, face, foot, line] = slab
  const rect = (color: string, x: number, y: number, w: number, tall: number) => {
    out.fillStyle = color
    out.fillRect(half + x, h - BASE.h + y, w, tall)
  }
  rect(line, -10, -1, 20, 5)
  rect(edge, -9, 0, 18, 1)
  rect(face, -9, 1, 18, 3)
  rect(line, -11, 3, 22, 4)
  rect(face, -10, 4, 20, 1)
  rect(foot, -10, 5, 20, 1)
  // Two rows lower than the slab's top, so the feet stand on it instead of over its edge.
  out.drawImage(room, half - ROOM.w / 2, h - BASE.h + 2 - ROOM.feet)
  art.set(key, c)
  return c
}
