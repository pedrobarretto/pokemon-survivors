import { canvasCache, fromStrings, lazy } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { drawSnow } from './natalArt'
import { detail, safeShare } from './quality'
import { snowCapLevel, snowCapped } from './snowCaps'

/**
 * Natal 2026's snow on the Arena's maps (`render/vale.ts` bakes it into its
 * floor tiles): the open ground under drifts that close in with the event's
 * days (`snowDepth`, the same number as the lobby's, the Realm's and a run's),
 * the jungle under a bluer snow its grass still pokes through, the hedge's
 * clumps capped, the coast's tidepools and shoreline iced over, snow lying on
 * what stands up (`snowyVale`), and a few flakes in the air.
 *
 * What a match is read by stays bare: the paths are swept (a dusting only),
 * the goal zones and the spawn pads lie in clear ground, the bases' carpets
 * and emblems, the center's ring and the camps' nests are never covered.
 *
 * Looks only, and each screen's own: `arenaSnow.depth` is set by the shell
 * from its own Brasília day as a match starts (`dressArena` in
 * `ui/natalArena.ts`), never by the simulation, so two devices on different
 * days play the same match. At 0 nothing here is ever asked for.
 */
export const arenaSnow = { depth: 0 }

/** How thick the snow lies on the Arena's standing pieces now (`snowCapLevel`): 0 outside the winter. */
export const arenaSnowCap = () => snowCapLevel(arenaSnow.depth)

type Rgb = readonly [number, number, number]

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

/* ---------------- Where the snow lies ---------------- */

/**
 * What a floor pixel is, as the painter tags it (`floorAt`): the open
 * `ground`, the `jungle`'s, a `path`, a base's flagstones (`stone`, their
 * mortar a `joint`), the center's `ring` and its `court`, a tidepool (`pool`,
 * its `shore` the lighter rim), a camp's trampled `nest` and what no snow
 * touches (`kept`: carpets, emblems, the nests' pebbles, painted lines).
 */
export const SURFACE = { ground: 0, jungle: 1, path: 2, stone: 3, joint: 4, ring: 5, court: 6, pool: 7, shore: 8, nest: 9, kept: 10 } as const
export type Surface = (typeof SURFACE)[keyof typeof SURFACE]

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

const SEED = 2712

/** How far from a wall (px) the painter measures for the snow: drifts pile against the hedge, the shore stays wet. */
export const SNOW_REACH = 8

/** The drifts' field at a spot (0..1): broad drifts with a finer grain. */
export const snowDrift = (x: number, y: number) => 0.68 * noise(x, y, 84, SEED) + 0.32 * noise(x, y, 26, SEED + 1)

/** Where the open snow dips into a hollow (a bluer patch): above 0.56. */
export const snowHollow = (x: number, y: number) => noise(x, y, 44, SEED + 3)

/**
 * A slow field (`snowDrift`, `snowHollow`) sampled every `GRID` px over a
 * square `span` px wide: the bake eases between the samples (`gridAt`)
 * instead of asking pixel by pixel. `side` samples a side.
 */
const GRID = 4
export type SnowGrid = { side: number; at: Float32Array }
export const snowGrid = (span: number): SnowGrid => {
  const side = Math.ceil(span / GRID) + 2
  return { side, at: new Float32Array(side * side) }
}

/** Samples `field` into `grid` for the square whose top left is world (x0, y0). */
export const fillGrid = (grid: SnowGrid, field: (x: number, y: number) => number, x0: number, y0: number) => {
  const { side, at } = grid
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) at[j * side + i] = field(x0 + i * GRID, y0 + j * GRID)
}

/** The grid's field at pixel (fx, fy) of its square. */
export const gridAt = (grid: SnowGrid, fx: number, fy: number) => {
  const i = fx >> 2
  const j = fy >> 2
  const tx = (fx & 3) / GRID
  const ty = (fy & 3) / GRID
  const at = j * grid.side + i
  const a = grid.at[at]!
  const b = grid.at[at + 1]!
  const c = grid.at[at + grid.side]!
  const d = grid.at[at + grid.side + 1]!
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty
}

/** The bar a spot's drift has to clear at a depth, as the lobby's snow: a third of the ground on the opening day, all of it once the snow is whole (still within a sweep's reach: `sweptBy`). */
const barOf = (depth: number) => (depth >= 1 ? -0.25 : 0.675 - 0.38 * depth)

/**
 * How much snow lies at a floor pixel whose drift is `drift` (`snowDrift`):
 * above 0 it's white, and how far above says how deep into the drift.
 * `wall`: how near the floor's edge is (1 to `SNOW_REACH`, 0 further off);
 * on the `coast` the sand by the water stays wet, in the meadow the bases'
 * flagstones gather drifts along the hedge.
 */
export const snowLie = (surface: Surface, drift: number, depth: number, wall: number, coast: boolean) => {
  if (depth <= 0) return -1
  let lie: number
  if (surface === SURFACE.ground) lie = drift - barOf(depth)
  else if (surface === SURFACE.jungle) lie = drift - barOf(depth) - 0.03
  // The bases stay paved: patches, and (the meadow's) what piles up along the hedge.
  else if (surface === SURFACE.stone || surface === SURFACE.joint) lie = drift - (0.8 - 0.2 * depth) + (wall && !coast ? ((SNOW_REACH + 1 - wall) / SNOW_REACH) * 0.34 * depth : 0)
  else return -1
  if (coast && wall) lie -= ((SNOW_REACH + 1 - wall) / SNOW_REACH) * 1.6
  return lie
}

/** How far past a swept zone's rim (px) the snow fades back in. */
const SWEEP = 5

/** How much a swept disc (a goal zone, a spawn pad: `r` px round a spot `d` px away) holds the snow off, in `snowLie`'s terms. */
export const sweptBy = (d: number, r: number) => (d >= r + SWEEP ? 0 : d <= r ? 2 : ((r + SWEEP - d) / SWEEP) * 0.5)

/* ---------------- Its colors ---------------- */

/** The open field (the lobby's snow, a touch bluer so white marks still read on it), its hollows, a drift's lit crest and its shaded lower lip. */
const FIELD = ['#e6eef8', '#dde7f4', '#f0f5fb'].map(rgb)
const HOLLOW = ['#d6e2f1', '#ccdaec', '#e0e9f5'].map(rgb)
/** The jungle's snow: in the shade of the middle, so the darker zone still reads as one. */
const SHADED = ['#c2d2e8', '#b6c8e2', '#ccdaec'].map(rgb)
const CREST = rgb('#ffffff')
const LIP = rgb('#9fb2d2')
const LIP_SOFT = rgb('#bccbe4')
const SHADED_LIP = rgb('#8498bc')
const GLINT = rgb('#ffffff')
const FLAKE = rgb('#eef3fa')
const JOINT = rgb('#e2eaf5')
/** A frozen tidepool: its frosted rim, the ice, a deeper patch and a scratch of light. */
const ICE = { frost: rgb('#eef6fb'), main: rgb('#b9dcec'), deep: rgb('#9ccbe2'), streak: rgb('#e4f3fa') }

/** How far outside a drift (in lie) loose flakes still dust the ground. */
const DUST = 0.05

const set = (out: number[], c: Rgb) => {
  out[0] = c[0]
  out[1] = c[1]
  out[2] = c[2]
}

/** `out` moved `k` of the way to `c`: snow thin enough that what's under it shows. */
const soften = (out: number[], c: Rgb, k: number) => {
  out[0] = Math.round(out[0]! + (c[0] - out[0]!) * k)
  out[1] = Math.round(out[1]! + (c[1] - out[1]!) * k)
  out[2] = Math.round(out[2]! + (c[2] - out[2]!) * k)
}

/**
 * Paints the snow over a floor pixel's color in `out` (left alone where none
 * lies): `lie` is the pixel's own (`snowLie`, the sweeps taken off), `below`,
 * `below2` and `above` say whether it lies thick one and two pixels south and
 * one north, so a drift has a lit crest and a shaded lip; `hollow`, whether
 * the open snow dips there (`snowHollow`). On the `coast` the jungle is wet
 * sand, with no blades to poke through.
 */
export const paintSnow = (surface: Surface, lie: number, below: boolean, below2: boolean, above: boolean, hollow: boolean, x: number, y: number, depth: number, coast: boolean, out: number[]) => {
  if (surface === SURFACE.kept) return
  const r = hash2(x, y, SEED + 2)
  if (surface === SURFACE.pool || surface === SURFACE.shore) {
    // Tidepools freeze from the rim in: frost round them first, the whole pool once the snow has come halfway.
    if (surface === SURFACE.shore) return set(out, ICE.frost)
    if (depth < 0.45) return
    const streak = (((x + y * 2) % 13) + 13) % 13 === 0 && hash2(Math.floor(x / 5), Math.floor(y / 5), SEED + 8) < 0.5
    return set(out, streak ? ICE.streak : noise(x, y, 9, SEED + 9) > 0.6 ? ICE.deep : ICE.main)
  }
  if (lie > 0) {
    const jungle = surface === SURFACE.jungle
    if (!below) return set(out, jungle ? SHADED_LIP : LIP)
    if (!below2) return set(out, jungle ? LIP : LIP_SOFT)
    if (!above) return set(out, jungle ? FIELD[0]! : CREST)
    // The jungle's grass still pokes through its snow, a blade here and there.
    if (jungle && !coast && hash2(x >> 1, y, SEED + 7) < 0.035) return
    if (!jungle && r > 0.994) return set(out, GLINT)
    const shades = jungle ? SHADED : hollow ? HOLLOW : FIELD
    return set(out, shades[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!)
  }
  // Off the drifts: a path's dusting (never hidden), snow in the flagstones' mortar, a nest's trampled slush, loose flakes by a drift's edge.
  if (surface === SURFACE.path) return void (r < 0.01 + 0.02 * depth && soften(out, FLAKE, 0.75))
  if (surface === SURFACE.joint) return void (r < 0.3 + 0.5 * depth && set(out, JOINT))
  if (surface === SURFACE.ring || surface === SURFACE.court) return void (r < 0.03 + 0.05 * depth && soften(out, FLAKE, 0.8))
  if (surface === SURFACE.nest) return soften(out, SHADED[2]!, (0.12 + 0.2 * depth) * (r < 0.25 ? 1.8 : 1))
  if (surface === SURFACE.stone && r < 0.015 + 0.03 * depth) return set(out, FLAKE)
  if (lie > -DUST && r < (1 + lie / DUST) * 0.22) set(out, FLAKE)
}

/* ---------------- The walls ---------------- */

const HEDGE_SNOW = { lit: rgb('#ffffff'), main: rgb('#e4edf8'), shade: rgb('#a9bcd8') }

/**
 * Snow on the hedge's clumps: `light` is how much a leaf faces the light
 * (the hedge's own shading, -1 to 1), so each clump is capped on its lit
 * side, a sliver on the opening day and most of it once the snow is whole,
 * with the dark gaps between left to show it's a wall. False where the leaf shows.
 */
export const hedgeSnow = (light: number, x: number, y: number, depth: number, out: number[]) => {
  const from = 0.74 - 0.62 * depth
  if (light < from) return false
  set(out, light < from + 0.14 ? HEDGE_SNOW.shade : light > from + 0.55 || hash2(x, y, SEED + 10) > 0.9 ? HEDGE_SNOW.lit : HEDGE_SNOW.main)
  return true
}

/** The shore's ice, out from the sand: a frosted rim, then thinner, bluer ice. */
const SHELF = ['#f2f9fd', '#d6ebf6', '#b6d8ec'].map(rgb)

/** How many of the surf's bands (1 px each) are ice at a depth: the foam line first, a thin shelf once the snow is whole. */
export const shelfBands = (depth: number) => (depth < 0.45 ? 1 : depth < 0.85 ? 2 : 3)

/** The ice of the shore's band `k` (0 by the sand), cracked here and there. */
export const shelfIce = (k: number, x: number, y: number, out: number[]) => set(out, hash2(x, y, SEED + 11) < 0.06 ? SHELF[2]! : SHELF[Math.min(k, SHELF.length - 1)]!)

/** A floe adrift on the open sea, in a wave crest's place: its lit top, its shaded side. */
export const FLOE = { top: rgb('#f2f9fd'), side: rgb('#a8cee6') }

/** Whether a floe drifts in the wave of the sea's cell (kx, ky) at a depth: from the day the tidepools freeze, one wave in three. */
export const floeAt = (kx: number, ky: number, depth: number) => depth >= 0.45 && hash2(kx, ky, SEED + 13) < 0.34

/* ---------------- Bits on the drifts ---------------- */

/** A drift's mound and a patch of frost, as the lobby's: 1 the light, 2 the snow, 3 its shade. */
const MOUND = ['..111..', '.12221.', '1222223', '.33333.']
const FROST = ['1.1', '.1.', '1.1']

export const snowBits = lazy(() => ({
  mound: fromStrings(MOUND, { 1: '#ffffff', 2: '#f0f5fb', 3: '#bccbe4' }),
  frost: fromStrings(FROST, { 1: '#b2c6e2' }),
}))

/** What a 16 px cell of thick open snow gets (hashed, the same on every device): a mound, a patch of frost, or nothing. */
export const snowBitAt = (cx: number, cy: number): 'mound' | 'frost' | null => {
  const roll = hash2(cx, cy, SEED + 6)
  return roll < 0.08 ? 'mound' : roll < 0.17 ? 'frost' : null
}

/** Where in its cell (0..7 each way) a bit sits. */
export const snowBitSpot = (cx: number, cy: number) => [Math.floor(hash2(cx, cy, SEED + 4) * 8), Math.floor(hash2(cx, cy, SEED + 5) * 8)] as const

/* ---------------- What stands up ---------------- */

/**
 * How deep each kind of standing piece is capped at most (`snowCapLevel`'s 1
 * to 3): a goal's hoop keeps its team's color and a pillar its lantern under
 * a thin cap, the bushes are only dusted (they still read as cover), a gate's
 * roof and a log may carry more.
 */
const CAP = { post: 1, pillar: 1, gate: 2, clump: 1, decor: 1, log: 2 } as const
export type SnowyKind = keyof typeof CAP

const capped = canvasCache<HTMLCanvasElement, { level: number; art: HTMLCanvasElement }>()

/**
 * A standing picture of the Arena (a goal's post, a pillar, a gate, a grass
 * clump) under the snow lying now: its own pixels capped (`snowCapped`), made
 * once per picture and thickness. The picture itself outside the winter.
 */
export const snowyVale = (art: HTMLCanvasElement, kind: SnowyKind): HTMLCanvasElement => {
  const level = Math.min(arenaSnowCap(), CAP[kind])
  if (level === 0) return art
  let hit = capped.get(art)
  if (!hit || hit.level !== level) capped.set(art, (hit = { level, art: capDecor(art, kind, level) }))
  return hit.art
}

/** A sprite capped for a snow `level` (not kept: the floor's decor is baked once into its tile). */
export const capDecor = (art: HTMLCanvasElement, kind: SnowyKind, level = Math.min(arenaSnowCap(), CAP[kind])) =>
  level === 0 ? art : snowCapped({ canvas: art, x: 0, y: 0, w: art.width, h: art.height }, level, art.width * 31 + art.height)

/** Lets go of the capped pictures (a match ended). */
export const dropValeSnow = () => {
  for (const hit of capped.values()) hit.art.width = hit.art.height = 0
  capped.clear()
}

/* ---------------- In the air ---------------- */

/**
 * A light snowfall over a match's view (view px, over the world, under the
 * numbers): the lobby's flakes (`drawSnow`: a pure function of the clock, no
 * particle of any pool, half of them on a lean frame), thin enough that
 * nothing on the field hides behind them, a little thicker as the snow
 * deepens. Nothing outside the winter.
 */
export const drawArenaSnowfall = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  const depth = arenaSnow.depth
  if (depth <= 0) return
  drawSnow(ctx, w, h, t, (0.4 + 0.25 * depth) * safeShare(detail.safe))
}
