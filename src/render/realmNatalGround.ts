import type { TownRoomId } from '../data/realmMap'
import { canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { realmWinter } from './realmNatalArt'
import { paintRink } from './realmNatalRink'

/**
 * Natal 2026's snow on the Poké Realm's ground: a layer over a town room's
 * painted ground (`render/realmArt.ts` draws it right over the ground, under
 * the pieces' shadows), grown with the event's days from the one curve the
 * lobby's meadow and the plaza use (`snowDepth`). On the opening day it lies
 * in drifts on the grass and the sand; day by day they close in, until the
 * Christmas Night finds everything white. The paving stays swept (snow in
 * its joints and drifts along its curb), the dirt roads show under a dusting,
 * the boardwalk wears a little, and the pier's sea and lagoon freeze from
 * their shores in. Indoors nothing lies. Baked once per room and depth, so a
 * frame only blits. Pure presentation.
 */

type Rgb = readonly [number, number, number]

/** A room's ground as `render/realmArt.ts` tells it: what each pixel is made of (`kinds` names the values). */
export type GroundMap = {
  w: number
  h: number
  mat: Uint8Array
  kinds: { grass: number; paving: number; path: number; sand: number; water: number; pool: number; boards: number }
  indoor: boolean
}

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

/** The snow's shades, the meadow's (`render/natalSnow.ts`): the open field, its hollows, a drift's lit top and its shaded lip. */
const FIELD = ['#eef4fb', '#e6eef8', '#f6faff'].map(rgb)
const HOLLOW = ['#dfe9f6', '#d6e2f2', '#e6eef8'].map(rgb)
const CREST = rgb('#ffffff')
const LIP = rgb('#aebfdc')
const LIP_SOFT = rgb('#c6d5ea')
const FLAKE = rgb('#f2f6fc')
const JOINT = rgb('#e2eaf5')
/** Ice on the water: its sheet, its lit edge, its edge in the water's shade and a crack. */
const ICE = ['#d4e8f6', '#c6dff2', '#e2f0fa'].map(rgb)
const ICE_TOP = rgb('#f4fbff')
const ICE_LIP = rgb('#8cb8dc')
const ICE_CRACK = rgb('#a8cce8')

const SEED = 2512

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Bilinear value noise in [0, 1), as the ground's. */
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

/** How far (px, up to `max`) every pixel that is `of` lies from the nearest one that isn't (a chamfer pass); past the room's edge counts as `of`. */
const depthMap = (mat: Uint8Array, w: number, h: number, of: (m: number) => boolean, max: number) => {
  const d = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) d[i] = of(mat[i]!) ? max : 0
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? max : d[y * w + x]!)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x]) d[y * w + x] = Math.min(d[y * w + x]!, at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1, at(x + 1, y - 1) + 1)
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (d[y * w + x]) d[y * w + x] = Math.min(d[y * w + x]!, at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1, at(x - 1, y + 1) + 1)
  return d
}

/** A drift's mound and a patch of frost on the open snow: 1 the light, 2 the snow, 3 its shade. */
const MOUND = ['..111..', '.12221.', '1222223', '.33333.']
const FROST = ['1.1', '.1.', '1.1']
const MOUND_INK: Record<string, Rgb> = { 1: rgb('#ffffff'), 2: rgb('#f6faff'), 3: rgb('#c6d5ea') }
const FROST_INK: Record<string, Rgb> = { 1: rgb('#b9cde6') }

/** The cobbles' curb and band of darker stones (`render/realmArt.ts`): how wide they run in from the paving's edge. */
const CURB = 3
const BAND = 8

/** Paints the snow lying on a room at `depth` (0 to 1): transparent where the ground still shows. */
const paint = ({ w, h, mat, kinds: K }: GroundMap, depth: number) => {
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const image = ctx.createImageData(w, h)
  const out = image.data
  const set = (x: number, y: number, c: Rgb) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const i = (y * w + x) * 4
    out[i] = c[0]
    out[i + 1] = c[1]
    out[i + 2] = c[2]
    out[i + 3] = 255
  }
  const m = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : mat[y * w + x]!)
  const soft = (v: number) => v === K.grass || v === K.sand
  // How much snow lies on the grass and the sand: above 0 it's white; the bar drops with the days.
  const level = depth >= 1 ? -9 : 0.66 - 0.46 * depth
  const lie = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lie[y * w + x] = soft(mat[y * w + x]!) ? 0.66 * noise(x, y, 84, SEED) + 0.34 * noise(x, y, 27, SEED + 1) - level : -1
  const thick = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && lie[y * w + x]! > 0
  const paved = depthMap(mat, w, h, (v) => v === K.paving || v === K.path, 60)
  const wet = depthMap(mat, w, h, (v) => v === K.water || v === K.pool, 60)
  const pooled = depthMap(mat, w, h, (v) => v === K.pool, 60)
  // Ice: the sea's along its shores and in floes further out, the lagoon's from its rim in.
  const iced = (x: number, y: number) => {
    const v = m(x, y)
    if (v === K.pool) return pooled[y * w + x]! <= 3 + depth * 26 + (noise(x, y, 14, SEED + 9) - 0.5) * 8 || wet[y * w + x]! <= 2
    if (v !== K.water) return false
    return wet[y * w + x]! <= 2 + depth * 9 + (noise(x, y, 18, SEED + 7) - 0.5) * 9 || noise(x, y, 24, SEED + 8) > 0.82 - 0.2 * depth
  }
  const drifted = (x: number, y: number) => {
    if (m(x, y) !== K.paving) return false
    const d = paved[y * w + x]!
    if (d <= CURB) return false
    const edge = smooth(Math.min(1, Math.max(0, 1 - (d - CURB) / (12 + 26 * depth))))
    return edge > 0 && 0.7 * noise(x, y, 30, 77) + 0.3 * noise(x, y, 11, 78) + edge * 0.5 + depth * 0.1 > 1.02
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = mat[y * w + x]!
      const r = hash2(x, y, SEED + 2)
      if (soft(v)) {
        const f = lie[y * w + x]!
        if (f > 0) {
          if (!thick(x, y + 1) && soft(m(x, y + 1))) set(x, y, LIP)
          else if (!thick(x, y + 2) && soft(m(x, y + 2))) set(x, y, LIP_SOFT)
          else if (!thick(x, y - 1) && soft(m(x, y - 1))) set(x, y, CREST)
          else if (r > 0.994) set(x, y, CREST)
          else set(x, y, (noise(x, y, 70, SEED + 3) > 0.56 ? HOLLOW : FIELD)[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!)
        } else if (f > -0.05 && r < (1 + f / 0.05) * 0.3) set(x, y, FLAKE)
      } else if (v === K.path) {
        if (r < 0.05 + 0.12 * depth) set(x, y, FLAKE)
      } else if (v === K.paving) {
        const d = paved[y * w + x]!
        if (drifted(x, y)) set(x, y, !drifted(x, y + 1) ? LIP : !drifted(x, y - 1) ? CREST : FIELD[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!)
        else if (d === 2 && r < 0.5 + 0.4 * depth) set(x, y, CREST)
        else if (d > CURB) {
          // The stones' joints, as the ground lays them: the band's are smaller.
          const band = d < CURB + BAND
          const sw = band ? 8 : 10
          const sh = band ? 4 : 6
          const joint = (x + (Math.floor(y / sh) % 2) * (sw >> 1)) % sw === 0 || y % sh === 0
          if (joint && r < 0.25 + 0.6 * depth) set(x, y, JOINT)
          else if (r < 0.012 + 0.05 * depth) set(x, y, CREST)
        }
      } else if (v === K.boards) {
        if (m(x, y - 1) !== K.boards && m(x, y - 1) !== -1) set(x, y, CREST)
        else if (r < 0.03 + 0.1 * depth) set(x, y, FLAKE)
      } else if (v === K.water || v === K.pool) {
        if (!iced(x, y)) continue
        const water = (dx: number, dy: number) => (m(x + dx, y + dy) === K.water || m(x + dx, y + dy) === K.pool) && !iced(x + dx, y + dy)
        if (water(0, 1)) set(x, y, ICE_LIP)
        else if (water(0, -1) || water(-1, 0) || water(1, 0)) set(x, y, ICE_TOP)
        else if (hash2(x >> 1, y, SEED + 4) < 0.02 && hash2(x + y, y, SEED + 5) < 0.6) set(x, y, ICE_CRACK)
        else set(x, y, ICE[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!)
      }
    }
  }
  // Mounds and frost where the snow lies thick, a roll per 16 px tile.
  const stamp = (rows: readonly string[], ink: Record<string, Rgb>, x: number, y: number) => rows.forEach((row, dy) => [...row].forEach((ch, dx) => ink[ch] && set(x + dx, y + dy, ink[ch]!)))
  for (let ty = 0; ty < h; ty += 16) {
    for (let tx = 0; tx < w; tx += 16) {
      const x = tx + Math.floor(hash2(tx, ty, SEED + 10) * 8)
      const y = ty + Math.floor(hash2(tx, ty, SEED + 11) * 8)
      if (!(thick(x, y - 2) && thick(x + 7, y - 2) && thick(x, y + 7) && thick(x + 7, y + 7))) continue
      const roll = hash2(tx, ty, SEED + 12)
      if (roll < 0.08) stamp(MOUND, MOUND_INK, x, y)
      else if (roll < 0.17) stamp(FROST, FROST_INK, x, y)
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

const layers = canvasCache<TownRoomId, { depth: number; canvas: HTMLCanvasElement | null }>()

/** The snow as it lies baked on `room` now (and at what depth), for layers that read where it is (`render/realmNatalSnowMask.ts`); null before its first frame and indoors. */
export const winterLayer = (room: TownRoomId) => layers.get(room) ?? null

/**
 * Draws the snow lying on `room` right over its painted ground. `ground`
 * tells what the room's ground is made of (asked once per room and depth).
 */
export const drawWinterGround = (ctx: CanvasRenderingContext2D, room: TownRoomId, camX: number, camY: number, _time: number, ground: (room: TownRoomId) => GroundMap) => {
  if (!realmWinter.on) return
  // Twenty steps of depth: a day's growth shows, and a held depth never repaints.
  const depth = Math.round(realmWinter.depth * 20) / 20
  let layer = layers.get(room)
  if (!layer || layer.depth !== depth) {
    const map = ground(room)
    layers.set(room, (layer = { depth, canvas: map.indoor ? null : paint(map, depth) }))
    // The pier's lagoon is a skating rink (`render/realmNatalRink.ts`).
    if (room === 'pier' && layer.canvas) paintRink(layer.canvas, map, depth)
  }
  if (layer.canvas) ctx.drawImage(layer.canvas, -Math.round(camX), -Math.round(camY))
}
