import type { Vec } from '../engine/math'
import { canvasCache, context2d, createCanvas, fromStrings, lazy } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { meadowPath } from './world'

/**
 * Natal 2026's snow on the lobby's meadow: a layer over the grass that grows
 * with the event's days (`snowDepth` in `game/christmas.ts`). On the opening
 * day it lies in drifts away from the partner's home, the edges of the view;
 * day by day it closes in, until the Christmas Night finds everything white.
 * Baked into chunks like the ground under it (`render/world.ts`), so a frame
 * only blits. The meadow's paths stay trodden sand under a dusting. Pure
 * presentation: a function of the depth, the home and the spot.
 */

type Ctx = CanvasRenderingContext2D
type Rgb = readonly [number, number, number]

/** How the snow lies for one depth around one home: `key` names it in the chunk cache. */
export type SnowLook = { key: string; depth: number; home: Vec; level: number; pull: number }

/** How far from home (world px) the snow starts gaining on the grass, and where it has gained all it will. */
const HOME = { near: 46, far: 190 } as const

/** The snow's lie for `depth` (0 to 1) around `home`: the deeper, the lower the bar a spot has to clear and the less home holds it off. */
export const snowLook = (depth: number, home: Vec): SnowLook => ({
  key: `${Math.round(depth * 100)}:${home.x},${home.y}`,
  depth,
  home,
  level: depth >= 1 ? -9 : 0.675 - 0.38 * depth,
  pull: (1 - depth) * 0.37,
})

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

const SEED = 2512

/** How much snow lies at a world spot: above 0 it's white, and how far above says how deep into the drift (about 150 px per unit). */
const lie = (look: SnowLook, wx: number, wy: number) => {
  if (look.depth >= 1) return 1
  const far = smooth(Math.min(1, Math.max(0, (Math.hypot(wx - look.home.x, wy - look.home.y) - HOME.near) / (HOME.far - HOME.near))))
  return 0.68 * noise(wx, wy, 170, SEED) + 0.32 * noise(wx, wy, 52, SEED + 1) + (far - 0.5) * look.pull - look.level
}

/** Whether snow lies thick at a world spot (off the paths): where a walker leaves footprints and the scenery stands in white. */
export const snowAt = (look: SnowLook, wx: number, wy: number) => lie(look, wx, wy) > 0.012 && !meadowPath(wx, wy)

/* ---------------- The chunks ---------------- */

const CHUNK = 256
/** The lie is sampled on a lattice this wide (px) and eased between: it changes slowly. */
const STEP = 4
const LATTICE = CHUNK / STEP + 3
/** How far outside the drift (in lie) loose flakes still dust the grass. */
const DUST = 0.045

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

/** The snow's shades: the open field, its hollows (bluer), a drift's lit top edge and its shaded lower lip. */
const FIELD = ['#eef4fb', '#e6eef8', '#f6faff'].map(rgb)
const HOLLOW = ['#dfe9f6', '#d6e2f2', '#e6eef8'].map(rgb)
const CREST = rgb('#ffffff')
const LIP = rgb('#aebfdc')
const LIP_SOFT = rgb('#c6d5ea')
const GLINT = rgb('#ffffff')
/** Loose flakes on the grass and on the paths' sand. */
const FLAKE = rgb('#f2f6fc')

/** A drift's mound, a patch of frost and a stone under snow: 1 the light, 2 the snow, 3 its shade, 4 the stone. */
const MOUND = ['..111..', '.12221.', '1222223', '.33333.']
const FROST = ['1.1', '.1.', '1.1']
const STONE = ['.111.', '12221', '34443', '.444.']

const bits = lazy(
  () => ({
    mound: fromStrings(MOUND, { 1: '#ffffff', 2: '#f6faff', 3: '#c6d5ea' }),
    frost: fromStrings(FROST, { 1: '#b9cde6' }),
    stone: fromStrings(STONE, { 1: '#ffffff', 2: '#f2f6fc', 3: '#c6d5ea', 4: '#7888a0' }),
  }),
  'lobby',
)

/** One chunk's lattice of lie, and its rows of lie and path, a pixel past every edge (the edges look at their neighbours). */
const lattice = new Float32Array(LATTICE * LATTICE)
const SPAN = CHUNK + 4
const lies = new Float32Array(SPAN * SPAN)
const paths = new Uint8Array(SPAN * SPAN)
let pixels: ImageData | null = null

/** Paints chunk (cx, cy) of the snow for `look`: transparent where the grass still shows. */
const buildChunk = (look: SnowLook, cx: number, cy: number, canvas: HTMLCanvasElement) => {
  const ox = cx * CHUNK
  const oy = cy * CHUNK
  for (let j = 0; j < LATTICE; j++) for (let i = 0; i < LATTICE; i++) lattice[j * LATTICE + i] = lie(look, ox + (i - 1) * STEP, oy + (j - 1) * STEP)
  // Every pixel's lie (eased between the lattice's corners) and whether a path runs there, two px past each edge.
  for (let y = 0; y < SPAN; y++) {
    const ly = (y - 2 + STEP) / STEP
    const j = Math.floor(ly)
    const ty = ly - j
    for (let x = 0; x < SPAN; x++) {
      const lx = (x - 2 + STEP) / STEP
      const i = Math.floor(lx)
      const tx = lx - i
      const a = lattice[j * LATTICE + i]!
      const b = lattice[j * LATTICE + i + 1]!
      const c = lattice[(j + 1) * LATTICE + i]!
      const d = lattice[(j + 1) * LATTICE + i + 1]!
      lies[y * SPAN + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty
      paths[y * SPAN + x] = meadowPath(ox + x - 2, oy + y - 2) ? 1 : 0
    }
  }
  const thick = (x: number, y: number) => lies[(y + 2) * SPAN + x + 2]! > 0 && paths[(y + 2) * SPAN + x + 2] === 0
  const ctx = context2d(canvas)
  const img = (pixels ??= new ImageData(CHUNK, CHUNK))
  const data = img.data
  // A dusted path: thin on the first day, never hidden.
  const dusted = 0.04 + 0.07 * look.depth
  for (let y = 0; y < CHUNK; y++) {
    const wy = oy + y
    for (let x = 0; x < CHUNK; x++) {
      const wx = ox + x
      const at = (y + 2) * SPAN + x + 2
      const f = lies[at]!
      const r = hash2(wx, wy, SEED + 2)
      let c: Rgb | null = null
      if (paths[at] === 1) {
        if (f > -DUST && r < dusted) c = FLAKE
      } else if (f > 0) {
        if (!thick(x, y + 1)) c = LIP
        else if (!thick(x, y + 2)) c = LIP_SOFT
        else if (!thick(x, y - 1)) c = CREST
        else if (r > 0.994) c = GLINT
        else {
          const shades = noise(wx, wy, 88, SEED + 3) > 0.56 ? HOLLOW : FIELD
          c = shades[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!
        }
      } else if (f > -DUST && r < (1 + f / DUST) * 0.3) c = FLAKE
      const i = (y * CHUNK + x) * 4
      if (c) {
        data[i] = c[0]
        data[i + 1] = c[1]
        data[i + 2] = c[2]
        data[i + 3] = 255
      } else data[i + 3] = 0
    }
  }
  ctx.putImageData(img, 0, 0)
  // Mounds, frost and stones where the snow lies thick, off the paths and off the drift's edge.
  const { mound, frost, stone } = bits()
  for (let ty = 0; ty < CHUNK / 16; ty++) {
    for (let tx = 0; tx < CHUNK / 16; tx++) {
      const wx = ox + tx * 16
      const wy = oy + ty * 16
      const jx = Math.floor(hash2(wx, wy, SEED + 4) * 8)
      const jy = Math.floor(hash2(wx, wy, SEED + 5) * 8)
      const x = tx * 16 + jx
      const y = ty * 16 + jy
      if (x + 8 >= CHUNK || y + 6 >= CHUNK) continue
      if (!(thick(x, y - 2) && thick(x + 7, y - 2) && thick(x, y + 7) && thick(x + 7, y + 7))) continue
      const roll = hash2(tx + cx * 64, ty + cy * 64, SEED + 6)
      if (roll < 0.07) ctx.drawImage(mound, x, y)
      else if (roll < 0.15) ctx.drawImage(frost, x, y)
      else if (roll < 0.165) ctx.drawImage(stone, x, y)
    }
  }
  return canvas
}

const chunks = canvasCache<string, HTMLCanvasElement>('lobby', 'owned')

/** Chunks kept for a `w`×`h` view: what it can touch and a few spare, the oldest's canvas painted over past that. */
const capFor = (w: number, h: number) => (Math.ceil(w / CHUNK) + 1) * (Math.ceil(h / CHUNK) + 1) + 4

const chunkAt = (look: SnowLook, cx: number, cy: number, cap: number) => {
  const key = `${look.key}:${cx},${cy}`
  let chunk = chunks.get(key)
  if (chunk) chunks.delete(key)
  else {
    let spare: HTMLCanvasElement | undefined
    while (chunks.size >= cap) {
      const oldest = chunks.keys().next().value!
      spare ??= chunks.get(oldest)
      chunks.delete(oldest)
    }
    chunk = buildChunk(look, cx, cy, spare ?? createCanvas(CHUNK, CHUNK))
  }
  chunks.set(key, chunk)
  return chunk
}

/** Draws the snow over the ground under a camera whose top-left is (camX, camY). */
export const drawSnowGround = (ctx: Ctx, look: SnowLook, camX: number, camY: number, w: number, h: number) => {
  const cap = capFor(w, h)
  for (let cy = Math.floor(camY / CHUNK); cy <= Math.floor((camY + h) / CHUNK); cy++) {
    for (let cx = Math.floor(camX / CHUNK); cx <= Math.floor((camX + w) / CHUNK); cx++) ctx.drawImage(chunkAt(look, cx, cy, cap), cx * CHUNK - camX, cy * CHUNK - camY)
  }
}
