import { canvasCache, context2d, createCanvas, drawable, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'

/**
 * Natal 2026's winter on the lobby's places (the Kecleon plaza, the Dojo, the
 * Estádio): each PNG has a snowy twin on the same canvas and the same feet
 * (PixelLab edits of the originals: snow on the roofs, a string of lights), so
 * a place draws the twin where it drew the plain one and nothing else moves.
 * Their paved floors wear the snow too (`floorSnow`). `winterLook` is set by
 * the shell from the Brasília day (`dressMeadow` in `ui/natalLobby.ts`):
 * whether the decoration is up and how deep its snow lies (`decorSnow`). Off, no
 * twin is ever asked for and no floor is touched.
 */
export const winterLook = { on: false, depth: 0 }

const twins = new Map<string, HTMLImageElement>()

/**
 * The snowy twin at `url` while the winter is on: asked for on first use,
 * null until it's in (the plain art shows meanwhile) and outside the winter.
 */
export const snowyArt = (url: string): HTMLImageElement | null => {
  if (!winterLook.on) return null
  let img = twins.get(url)
  if (!img) {
    img = new Image()
    img.src = url
    twins.set(url, img)
  }
  return drawable(img) ? img : null
}

/* ---------------- Snow on a place's floor ---------------- */

type Rgb = readonly [number, number, number] | readonly number[]

const smooth = (t: number) => t * t * (3 - 2 * t)

const noise = (x: number, y: number, scale: number, seed: number) => {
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

const DRIFT = [
  [238, 244, 251],
  [230, 238, 248],
  [246, 250, 255],
] as const
const DRIFT_LIP = [174, 191, 220] as const
const DRIFT_TOP = [255, 255, 255] as const
const JOINT = [226, 234, 245] as const

const floors = canvasCache<string, { floor: HTMLCanvasElement; depth: number; snow: HTMLCanvasElement }>('lobby')

/**
 * The snow lying on a place's paved floor (`floor`, its cached canvas; `key`
 * names the place), to draw right over it: broken drifts along its rim, a
 * little further in as the days go, snow in the stones' joints and a dusting
 * everywhere. The middle stays swept.
 * `radius` says how far a pixel of the floor is from its middle (1 at the
 * rim), `joints` are the colors of its mortar, `keep` the colors no snow
 * hides (a chalk line). Null outside the winter, and when the floor can't be
 * read.
 */
export const floorSnow = (key: string, floor: HTMLCanvasElement, radius: (x: number, y: number) => number, joints: readonly Rgb[] = [], keep: readonly Rgb[] = []) => {
  if (!winterLook.on) return null
  const held = floors.get(key)
  if (held && held.floor === floor && held.depth === winterLook.depth) return held.snow
  const { width: w, height: h } = floor
  const src = readPixels(context2d(floor), 0, 0, w, h)?.data
  if (!src) return null
  const depth = winterLook.depth
  const snow = held?.snow && held.snow.width === w && held.snow.height === h ? held.snow : createCanvas(w, h)
  const ctx = context2d(snow)
  const img = ctx.createImageData(w, h)
  const out = img.data
  const is = (i: number, colors: readonly Rgb[]) => colors.some((c) => src[i] === c[0] && src[i + 1] === c[1] && src[i + 2] === c[2])
  /** Whether a drift covers the floor's pixel (x, y): more of them towards the rim, and everywhere as the snow deepens. */
  const drift = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h || src[(y * w + x) * 4 + 3] === 0) return false
    const edge = smooth(Math.min(1, Math.max(0, (radius(x, y) - 0.74) / 0.26)))
    return edge > 0 && 0.7 * noise(x, y, 30, 77) + 0.3 * noise(x, y, 11, 78) + edge * 0.45 + depth * 0.1 > 1
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (src[i + 3] === 0 || is(i, keep)) continue
      const r = hash2(x, y, 79)
      let c: Rgb | null = null
      if (drift(x, y)) c = !drift(x, y + 1) ? DRIFT_LIP : !drift(x, y - 1) ? DRIFT_TOP : DRIFT[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!
      else if (is(i, joints) && r < 0.3 + 0.6 * depth) c = JOINT
      else if (r < 0.015 + 0.05 * depth) c = DRIFT_TOP
      if (!c) continue
      out[i] = c[0]!
      out[i + 1] = c[1]!
      out[i + 2] = c[2]!
      out[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  floors.set(key, { floor, depth, snow })
  return snow
}
