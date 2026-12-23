import { context2d, createCanvas, readPixels, type Packed } from '../engine/pixelart'
import { hash2 } from '../engine/rng'

/**
 * Natal 2026's snow on the scenery: a piece of terrain (a tree, a rock, a
 * cliff, a cottage) with snow lying on everything that faces the sky, made
 * from its own pixels, so it works on sculpted and painted pieces alike and a
 * new biome needs nothing. Looks only (`snowDepth` says how deep).
 */

/** How thick the snow lies on the scenery at a snow depth (0..1): none, a dusting, a cap, a heavy one. */
export const snowCapLevel = (depth: number) => (depth <= 0 ? 0 : depth < 0.45 ? 1 : depth < 0.85 ? 2 : 3)

/** Fresh snow, its body and its shade (RGB), top to bottom of a cap. */
const SNOW = [
  [255, 255, 255],
  [234, 242, 251],
  [190, 210, 234],
] as const

/** Open sky a ledge needs above it (px) for snow to settle, and the least a shape must keep showing under its cap. */
const SKY = 3
const KEEP = 3

/** How much of the base thickness lies on a slope (px down per px across): the most on a flat top, little on a steep side. */
const lying = (slope: number) => (slope < 0.6 ? 2.2 : slope < 1.3 ? 1.5 : slope < 2.6 ? 0.9 : 0.4)

/**
 * A copy of `src` (a piece's sprite, wherever it's packed) under snow `level`
 * (1..3) thick: in every column, each run of the shape that has open sky
 * above it is capped, a pixel under its outline so the piece keeps its edge.
 * The snow lies thick where the shape is flat on top and thin down its sides
 * (a tree's crown gets a cap, not a rim), thicker on a big piece than on a
 * small one, and its lower edge is ragged (`seed` varies it between pieces).
 * Thin bits (a twig, a blade) stay bare, and so does a piece whose pixels
 * won't read back (a copy of it as it is).
 */
export const snowCapped = (src: Packed, level: number, seed: number): HTMLCanvasElement => {
  const { w, h } = src
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  ctx.drawImage(src.canvas, src.x, src.y, w, h, 0, 0, w, h)
  // Pixels the browser won't hand back (`readPixels`: Chrome's `SecurityError`, WebKit's canvas memory): the piece stays bare.
  const img = readPixels(ctx, 0, 0, w, h)
  if (!img) return canvas
  const data = img.data
  const solid = (x: number, y: number) => data[(y * w + x) * 4 + 3]! > 127
  // The silhouette's top in each column (`h` for an empty one), for the slope the snow lies on.
  const top = new Int32Array(w).fill(h)
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (solid(x, y)) { top[x] = y; break }
  const slopeAt = (x: number, y: number) => {
    // Only the outer silhouette has a slope worth reading; a ledge inside the shape is taken as gently sloped.
    if (top[x] !== y) return 1
    const l = top[Math.max(0, x - 2)]!
    const r = top[Math.min(w - 1, x + 2)]!
    return Math.max(Math.abs(Math.min(l, h) - y), Math.abs(Math.min(r, h) - y)) / 2
  }
  // Bigger pieces carry deeper snow: a boulder a dusting, a tall tree a real cap.
  const base = level * Math.max(0.8, Math.min(2.4, h / 26))
  // The caps are worked out from the bare shape, then painted, so one column's snow never reads as the next one's sky.
  const caps: number[] = []
  for (let x = 0; x < w; x++) {
    let sky = SKY
    for (let y = 0; y < h; y++) {
      if (!solid(x, y)) {
        sky++
        continue
      }
      if (sky >= SKY) {
        let run = 1
        while (y + run < h && solid(x, y + run)) run++
        const r = hash2(x, y, seed)
        const thick = Math.min(Math.round(base * lying(slopeAt(x, y)) + (r < 0.3 ? 1 : r > 0.8 ? -1 : 0)), run - 1 - KEEP)
        if (thick > 0) caps.push(x, y + 1, thick)
        y += run - 1
      }
      sky = 0
    }
  }
  for (let n = 0; n < caps.length; n += 3) {
    const x = caps[n]!
    const y0 = caps[n + 1]!
    const thick = caps[n + 2]!
    // Lit on top, shaded along its lower edge (two rows of it on a deep cap).
    const shade = thick >= 6 ? 2 : thick >= 2 ? 1 : 0
    for (let k = 0; k < thick; k++) {
      const c = SNOW[k === 0 ? 0 : k >= thick - shade ? 2 : 1]
      const i = ((y0 + k) * w + x) * 4
      data[i] = c[0]
      data[i + 1] = c[1]
      data[i + 2] = c[2]
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

/* ---------------- Flat tops ---------------- */

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Bilinear value noise in [0, 1) over a piece's own pixels. */
const value = (x: number, y: number, scale: number, seed: number) => {
  const gx = x / scale
  const gy = y / scale
  const x0 = Math.floor(gx)
  const y0 = Math.floor(gy)
  const tx = smooth(gx - x0)
  const ty = smooth(gy - y0)
  const a = hash2(x0, y0, seed)
  const b = hash2(x0 + 1, y0, seed)
  const c = hash2(x0, y0 + 1, seed)
  const d = hash2(x0 + 1, y0 + 1, seed)
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty
}

/**
 * The snow's color at pixel (x, y) of a flat top (a mountain's, as it's
 * sculpted) under snow `cover` (0..1) deep, or null where the top still
 * shows: drifts first, everything at 1, as the ground's snow comes
 * (`render/world.ts`). `light` (0..1) is the top's own shading there, so the
 * snow keeps its relief.
 */
export const snowOnTop = (x: number, y: number, seed: number, cover: number, light: number): string | null => {
  const under = 0.3 + cover * 0.6 - (value(x, y, 26, seed + 51) * 0.72 + value(x, y, 6, seed + 52) * 0.28)
  if (under <= 0 || (under < 0.05 && hash2(x, y, seed + 53) > under / 0.05)) return null
  return under < 0.08 ? '#bcd2ea' : light > 0.68 ? '#ffffff' : light < 0.4 ? '#d8e6f4' : '#f0f6fc'
}
