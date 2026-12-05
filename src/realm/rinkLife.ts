import { dir8, type Dir8 } from '../engine/math'
import { gateAt, RINK } from './rink'

/**
 * Who skates on Natal 2026's rink (`realm/rink.ts`) for show, as pure
 * functions of a clock (s): the town's Pokémon going round in laps and
 * eights, a pair side by side, one that slips and falls now and then, and,
 * every so often, the big Ice Pokémon that smooths the ice while everyone
 * waits by the hut. On the Festa de Natal a dancer spins in the middle with
 * two more circling it. No state: where each one is follows from the time
 * alone (`render/realmNatalRink.ts` draws them; `rinkLife.test.ts` holds them
 * to the ice).
 */

type Vec = { x: number; y: number }

const C = RINK.at
const TAU = Math.PI * 2

/** A point of the ice at `angle`, `k` of the way out from the middle to its edge. */
const lane = (k: number, angle: number): Vec => ({ x: C.x + RINK.rx * k * Math.cos(angle), y: C.y + RINK.ry * k * Math.sin(angle) })

const lerp = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
const ease = (k: number) => {
  const t = Math.min(1, Math.max(0, k))
  return t * t * (3 - 2 * t)
}

/** A point `u` (0 to 1) of the way along a line through `points`, by length. */
const through = (points: readonly Vec[], u: number): Vec => {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y))
  let left = Math.min(1, Math.max(0, u)) * lengths.reduce((a, b) => a + b, 0)
  for (const [i, length] of lengths.entries()) {
    if (left <= length || i === lengths.length - 1) return lerp(points[i]!, points[i + 1]!, length > 0 ? Math.min(1, left / length) : 1)
    left -= length
  }
  return points[points.length - 1]!
}

/* ---------------- The smoother ---------------- */

/**
 * The smoothing of the ice (s): it comes round `every`, the first time
 * `first` after the clock starts. The skaters take `clear` to leave, the
 * smoother `enter` to come in through the east gate, `outer` for its wide
 * lap, `cross` to move in, `inner` for its tight lap and `leave` to go back
 * to its nook; then the skaters take `back` to return.
 */
export const SMOOTH = { every: 150, first: 50, clear: 6, enter: 5, outer: 17, cross: 2.5, inner: 8, leave: 6, back: 6 } as const

/** How long the smoother is out of its nook, and the whole pause from the skaters' leaving to their return. */
const WORK = SMOOTH.enter + SMOOTH.outer + SMOOTH.cross + SMOOTH.inner + SMOOTH.leave
export const SMOOTH_PAUSE = SMOOTH.clear + WORK + SMOOTH.back

/** Seconds into the current pause (from the skaters' leaving), or past it: the rest until the next. */
const pauseClock = (t: number) => (((t - SMOOTH.first) % SMOOTH.every) + SMOOTH.every) % SMOOTH.every

/** How far off the ice the skaters are at `t`: 0 skating, 1 waiting by the hut, between on their way. */
export const awayAt = (t: number) => {
  const p = pauseClock(t)
  if (p < SMOOTH.clear) return ease(p / SMOOTH.clear)
  if (p < SMOOTH.clear + WORK) return 1
  if (p < SMOOTH_PAUSE) return 1 - ease((p - SMOOTH.clear - WORK) / SMOOTH.back)
  return 0
}

/** The smoother: Avalugg, the iceberg Pokémon, flat as a table. Its nook is the frozen channel south-east of the rink. */
export const SMOOTHER = { dex: 713, nook: { x: 468, y: 358 } } as const

/** The lanes the smoother laps (shares of the way out to the ice's edge) and how wide a band of marks it wipes (px each side). */
export const SMOOTH_LANES = { outer: 0.68, inner: 0.3, wipe: 22 } as const

export type SmootherPose = Vec & { facing: Dir8; moving: boolean; wiping: boolean }

const smootherPoint = (p: number): Vec & { wiping: boolean } => {
  const east = gateAt('east')
  const start = lane(SMOOTH_LANES.outer, 0)
  const inner = lane(SMOOTH_LANES.inner, 0)
  let u = p - SMOOTH.clear
  if (u < 0 || u >= WORK) return { ...SMOOTHER.nook, wiping: false }
  if (u < SMOOTH.enter) return { ...through([SMOOTHER.nook, gateAt('east', 14), east, start], ease(u / SMOOTH.enter)), wiping: false }
  u -= SMOOTH.enter
  if (u < SMOOTH.outer) return { ...lane(SMOOTH_LANES.outer, (u / SMOOTH.outer) * TAU), wiping: true }
  u -= SMOOTH.outer
  if (u < SMOOTH.cross) return { ...lerp(start, inner, ease(u / SMOOTH.cross)), wiping: true }
  u -= SMOOTH.cross
  if (u < SMOOTH.inner) return { ...lane(SMOOTH_LANES.inner, (u / SMOOTH.inner) * TAU), wiping: true }
  u -= SMOOTH.inner
  return { ...through([inner, start, east, gateAt('east', 14), SMOOTHER.nook], ease(u / SMOOTH.leave)), wiping: u < SMOOTH.leave * 0.45 }
}

/** Where the smoother is at `t`: asleep in its nook most of the time, lapping the ice during a pause. */
export const smootherAt = (t: number): SmootherPose => {
  const p = pauseClock(t)
  const at = smootherPoint(p)
  const next = smootherPoint(p + 0.1)
  const moving = Math.hypot(next.x - at.x, next.y - at.y) > 0.05
  return { x: at.x, y: at.y, wiping: at.wiping, moving, facing: moving ? dir8(next.x - at.x, next.y - at.y) : 7 }
}

/* ---------------- The skaters ---------------- */

/**
 * A skater of the cast: its species, how it goes round (`path`, a point for
 * a skating time), and where it waits by the hut while the ice is smoothed.
 * `clumsy`: it slips and falls now and then. `spins`: it turns on the spot
 * (the Festa's dancer). `eve`: there only on the Festa de Natal.
 */
export type Skater = { id: string; dex: number; path: (s: number) => Vec; wait: Vec; clumsy?: true; spins?: true; eve?: true }

/** The clumsy one's fall (s): it skates `skate`, slides `slide` as it goes down, sits `dazed` seeing stars and takes `up` to stand. */
export const FALL = { skate: 11, slide: 0.9, dazed: 2.2, up: 0.9 } as const
const FALL_CYCLE = FALL.skate + FALL.slide + FALL.dazed + FALL.up

export const RINK_CAST: readonly Skater[] = [
  // Piplup laps the outer lane.
  { id: 'lap', dex: 393, path: (s) => lane(0.78, -s * (TAU / 9.5) + 1), wait: { x: 300, y: 262 } },
  // Glaceon traces eights across the middle.
  { id: 'eight', dex: 471, path: (s) => ({ x: C.x + 62 * Math.sin((s * TAU) / 13), y: C.y + 24 * Math.sin((s * TAU * 2) / 13) }), wait: { x: 372, y: 260 } },
  // Plusle and Minun go round side by side.
  { id: 'pairIn', dex: 311, path: (s) => lane(0.46, s * (TAU / 11) + 3), wait: { x: 318, y: 254 } },
  { id: 'pairOut', dex: 312, path: (s) => lane(0.6, s * (TAU / 11) + 3), wait: { x: 332, y: 258 } },
  // Psyduck wobbles round its own corner of the ice, and falls.
  { id: 'clumsy', dex: 54, path: (s) => ({ x: C.x + 30 + 40 * Math.cos(s * (TAU / 10)) + 5 * Math.sin(s * 2.3), y: C.y + 2 + 24 * Math.sin(s * (TAU / 10)) + 3 * Math.sin(s * 3.1) }), wait: { x: 356, y: 256 }, clumsy: true },
  // The Festa de Natal: Froslass dances in the middle, Delibird and Eiscue circling her.
  { id: 'dancer', dex: 478, path: (s) => ({ x: C.x + 5 * Math.cos(s * 0.8), y: C.y + 3 * Math.sin(s * 0.8) }), wait: { x: 344, y: 250 }, spins: true, eve: true },
  { id: 'ringA', dex: 225, path: (s) => lane(0.3, s * (TAU / 7)), wait: { x: 286, y: 256 }, eve: true },
  { id: 'ringB', dex: 875, path: (s) => lane(0.3, s * (TAU / 7) + Math.PI), wait: { x: 384, y: 252 }, eve: true },
]

/** The skating time a clumsy skater has behind it at `t` (its falls stop the clock), and where in a fall it is. */
const clumsyClock = (t: number) => {
  const n = Math.floor(t / FALL_CYCLE)
  const u = t - n * FALL_CYCLE
  const v = Math.min(FALL.slide, Math.max(0, u - FALL.skate))
  // Sliding, it loses its speed evenly: half the way a full stride would have gone.
  const s = n * (FALL.skate + FALL.slide / 2) + Math.min(u, FALL.skate) + v - (v * v) / (2 * FALL.slide)
  const state = u < FALL.skate ? 'skating' : u < FALL.skate + FALL.slide ? 'falling' : u < FALL.skate + FALL.slide + FALL.dazed ? 'dazed' : 'up'
  return { s, state, u } as const
}

/**
 * A skater at a moment: where its feet are, the way it faces, what it plays
 * (`Walk` pushing or walking on the snow, `Idle` gliding or standing, `Hurt`
 * going down), whether it's on the ice and moving (it marks the ice), and
 * `dazed` (stars over it) or `spin` (a turn of the dancer's).
 */
export type SkaterPose = Vec & { facing: Dir8; anim: 'Walk' | 'Idle' | 'Hurt'; ice: boolean; moving: boolean; dazed: boolean }

/** A skater's stride: it pushes for `push` of every `beat` seconds and glides the rest. */
const STRIDE = { beat: 0.95, push: 0.4 } as const

const pointOf = (k: Skater, t: number): Vec => {
  const away = awayAt(t)
  const on = k.path(k.clumsy ? clumsyClock(t).s : t)
  if (away <= 0) return on
  // Off through the north gate to its place by the hut, and back the same way.
  const gate = gateAt('north', -10)
  return away < 0.6 ? lerp(on, gate, ease(away / 0.6)) : through([gate, gateAt('north', 8), k.wait], ease((away - 0.6) / 0.4))
}

/** Where skater `k` is at `t` and what it plays. */
export const skaterAt = (k: Skater, t: number): SkaterPose => {
  const at = pointOf(k, t)
  const next = pointOf(k, t + 0.08)
  const away = awayAt(t)
  const speed = Math.hypot(next.x - at.x, next.y - at.y) / 0.08
  const moving = speed > 4
  const heading = moving ? dir8(next.x - at.x, next.y - at.y) : 0
  const ice = away < 0.6
  if (k.clumsy && away <= 0) {
    const fall = clumsyClock(t)
    if (fall.state === 'falling') return { ...at, facing: (Math.floor(fall.u * 16) % 8) as Dir8, anim: 'Hurt', ice, moving: true, dazed: false }
    if (fall.state !== 'skating') return { ...at, facing: 0, anim: 'Idle', ice, moving: false, dazed: fall.state === 'dazed' }
  }
  if (k.spins && away <= 0) return { ...at, facing: (Math.floor(t * 9) % 8) as Dir8, anim: 'Idle', ice, moving: false, dazed: false }
  // On the ice: a push, then a glide. On the snow it walks.
  const pushing = !ice || (t + k.dex * 0.37) % STRIDE.beat < STRIDE.beat * STRIDE.push
  return { ...at, facing: heading, anim: moving && pushing ? 'Walk' : 'Idle', ice, moving, dazed: false }
}
