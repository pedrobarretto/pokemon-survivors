import { MAP_H, MAP_W, TERRAIN, TILE } from '../../data/safariMaps'
import { context2d, createCanvas, readPixels } from '../../engine/pixelart'
import { hash2 } from '../../engine/rng'
import { art, toIconUrl } from '../../render/art'
import { detail } from '../../render/quality'
import { snowCapLevel, snowCapped } from '../../render/snowCaps'
import type { SafariScene, SafariTheme } from './safariArt'
import { tileAt, vertexAt, type SafariWorld } from './safariWorld'

/**
 * Natal 2026's snow on the Zona Safári, looks only: how deep it lies is
 * `decorSnow(day)` (`data/natalDecor.ts`), 0 with the decoration down, where none of
 * this is asked for. The ground's snow is painted into the map's own baked
 * canvas (`snowGround`), so walking costs nothing more; the scenery wears caps
 * made from its own pixels (`snowArt`); the tall grass and the battle's
 * backdrop take a snowy palette (`snowyTheme`, `snowyScene`). The flakes in
 * the air are `drawSnow` (`render/natalArt.ts`) over the map and
 * `drawSceneSnow` in a battle; a lean frame halves both.
 */

type Rgb = readonly [number, number, number]

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

const mix = (a: string, b: string, k: number) => {
  const [ar, ag, ab] = rgb(a)
  const [br, bg, bb] = rgb(b)
  const c = (x: number, y: number) => Math.round(x + (y - x) * k).toString(16).padStart(2, '0')
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`
}

const SEED = 1225

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Bilinear value noise in [0, 1). */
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

/** The snow's shades: the open field, its hollows, a drift's lit crest and its shaded lower lip. */
const FIELD = ['#eef4fb', '#e6eef8', '#f6faff'].map(rgb)
const HOLLOW = ['#dfe9f6', '#d6e2f2', '#e6eef8'].map(rgb)
const CREST = rgb('#ffffff')
const LIP = rgb('#aebfdc')
const LIP_SOFT = rgb('#c6d5ea')
const FLAKE = rgb('#f2f6fc')

/** The share of the open ground under snow at a depth: drifts on the opening day, all of it by the Christmas Night. */
const coverOf = (depth: number) => (depth >= 1 ? 2 : 0.3 + 0.62 * depth)

/**
 * Lays the snow on a preserve's baked ground (`bakeGround`'s canvas), in
 * place: drifts on the open ground and under the trees, wider as `depth`
 * grows, each with a lit crest and a shaded lip; a dusting on the paths, which
 * stay trodden; the water, the bridges and the tall grass's own tiles stay
 * as they were. `seed` is the map's, so a preserve's drifts hold still.
 */
export const snowGround = (ground: HTMLCanvasElement, world: SafariWorld, depth: number, seed: number) => {
  if (depth <= 0) return
  const w = ground.width
  const h = ground.height
  const g = context2d(ground)
  // A ground that won't read back (`readPixels`) stays as it was, without snow.
  const img = readPixels(g, 0, 0, w, h)
  if (!img) return
  const data = img.data
  const cover = coverOf(depth)
  /** How much of a vertex is ground snow can lie on: all of the open ground and the forest's floor, none of a path or the water. */
  const holds = (vx: number, vy: number) => {
    const terrain = world.terrain[vertexAt(Math.min(MAP_W - 1, vx), Math.min(MAP_H - 1, vy))]
    return terrain === TERRAIN.path || terrain === TERRAIN.block ? 0 : 1
  }
  const lies = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const ty = Math.floor(y / TILE)
    const v = (y - ty * TILE) / TILE
    for (let x = 0; x < w; x++) {
      const tx = Math.floor(x / TILE)
      if (world.tall[tileAt(tx, ty)] === 1) continue
      const u = (x - tx * TILE) / TILE
      // Eased between the tile's corners, so a drift thins out toward a path or the shore instead of ending on a tile's edge.
      const land = (holds(tx, ty) * (1 - u) + holds(tx + 1, ty) * u) * (1 - v) + (holds(tx, ty + 1) * (1 - u) + holds(tx + 1, ty + 1) * u) * v
      const n = 0.66 * noise(x, y, 58, seed + SEED) + 0.34 * noise(x, y, 17, seed + SEED + 1)
      // Toward a path or the shore the edge wanders, so it never runs along a tile's side.
      const edge = 1 - smooth(land)
      const wander = (noise(x, y, 7, seed + SEED + 4) - 0.5) * Math.min(1, edge * 4) * 1.1
      // Never past the middle of the way to a path or the water, however deep it lies.
      if (land > 0.5 && cover - n - edge * 1.9 + wander > 0) lies[y * w + x] = 1
    }
  }
  const thick = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && lies[y * w + x] === 1
  const dusted = 0.03 + 0.07 * depth
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = hash2(x, y, seed + SEED + 2)
      let c: Rgb | null = null
      if (lies[y * w + x] === 1) {
        if (!thick(x, y + 1)) c = LIP
        else if (!thick(x, y + 2)) c = LIP_SOFT
        else if (!thick(x, y - 1)) c = CREST
        else c = (noise(x, y, 44, seed + SEED + 3) > 0.56 ? HOLLOW : FIELD)[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!
      } else if (r < dusted && world.terrain[vertexAt(Math.round(x / TILE), Math.round(y / TILE))] === TERRAIN.path) c = FLAKE
      if (!c) continue
      const i = (y * w + x) * 4
      data[i] = c[0]
      data[i + 1] = c[1]
      data[i + 2] = c[2]
    }
  }
  g.putImageData(img, 0, 0)
}

const SNOW = '#f6faff'

/**
 * A habitat's colors under snow `depth` deep: the tall grass's tips and upper
 * blades frosted (deeper, whiter), its specks and motes white. The ground's
 * own ramp is left alone: `snowGround` lays the snow on it.
 */
export const snowyTheme = (theme: SafariTheme, depth: number): SafariTheme => {
  if (depth <= 0) return theme
  const [dark, low, mid, top] = theme.tall
  return {
    ...theme,
    tall: [dark, mix(low, SNOW, 0.12 * depth), mix(mid, SNOW, 0.25 + 0.3 * depth), mix(top, SNOW, 0.6 + 0.4 * depth)],
    tip: '#ffffff',
    scene: snowyScene(theme.scene, depth),
    motes: { ...theme.motes, color: '#ffffff', alt: '#e4f0fb' },
  }
}

/**
 * A battle backdrop under snow: the ground bands go white with the depth (a
 * tint of the habitat always left, so a white Pokémon still stands out), the
 * platforms are packed snow in blue shade under a white rim, and the far
 * shape pales and wears a cap (`SafariScene.snow`).
 */
export const snowyScene = (scene: SafariScene, depth: number): SafariScene => {
  if (depth <= 0) return scene
  const k = 0.42 + 0.36 * depth
  return {
    ...scene,
    far: mix(scene.far, '#dfe9f6', 0.15 + 0.2 * depth),
    ground: [mix(scene.ground[0], '#eef4fb', k), mix(scene.ground[1], '#cfdcec', k)],
    platform: [mix(scene.platform[0], '#a9bedb', 0.5 + 0.3 * depth), '#ffffff'],
    snow: depth,
  }
}

/**
 * Snow falling over the battle's scene, on its own low-resolution grid (`w` ×
 * `h` art px): one art pixel a flake, each a pure function of the clock. A
 * lean frame draws half of them.
 */
export const drawSceneSnow = (g: CanvasRenderingContext2D, w: number, h: number, time: number, depth: number) => {
  const count = Math.round(((w * h) / 260) * (0.6 + 0.6 * depth) * (detail.lean ? 0.5 : 1))
  const span = h + 4
  for (let i = 0; i < count; i++) {
    const speed = 5 + hash2(i, 1, SEED) * 6
    const y = Math.round(((hash2(i, 3, SEED) * span + time * speed) % span) - 2)
    const x = Math.round(hash2(i, 4, SEED) * (w + 6) - 3 + Math.sin(time * (0.4 + hash2(i, 5, SEED)) + i) * 2)
    g.fillStyle = hash2(i, 2, SEED) < 0.5 ? '#ffffff' : '#dcebfa'
    g.fillRect(x, y, 1, 1)
  }
}

/* ---------------- Caps on the scenery ---------------- */

const capped = new Map<HTMLImageElement, HTMLCanvasElement>()

/**
 * A piece of the preserve's scenery (a tree, a rock, the booth, the arch)
 * under its cap of snow (`snowCapped`), made once per image from its own
 * pixels and kept until `releaseSnowArt`.
 */
export const snowArt = (art: HTMLImageElement, depth: number): HTMLCanvasElement | HTMLImageElement => {
  const level = snowCapLevel(depth)
  if (level === 0) return art
  const held = capped.get(art)
  if (held) return held
  const plain = createCanvas(art.width, art.height)
  context2d(plain).drawImage(art, 0, 0)
  const snowy = snowCapped({ canvas: plain, x: 0, y: 0, w: art.width, h: art.height }, level, art.width * 31 + art.height)
  plain.width = 0
  capped.set(art, snowy)
  return snowy
}

/** Frees the capped scenery (the screen closed). */
export const releaseSnowArt = () => {
  for (const c of capped.values()) c.width = 0
  capped.clear()
}

/* ---------------- The board's mark ---------------- */

/** A snowflake, white for a colored chip: 1 its arms, 2 its heart. */
const MARK = ['...1...', '.1.1.1.', '..121..', '1122211', '..121..', '.1.1.1.', '...1...']

/** Natal's mark on the notice board: the winter visitors' heading and each of their tiles. */
export const snowMark = () => toIconUrl('safari:snowMark', () => art(MARK, { 1: '#ffffff', 2: '#cfe6fb' }))
