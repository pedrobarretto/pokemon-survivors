import type { Shape } from '../data/realmMap'
import { dir8 } from '../engine/math'
import { REALM } from '../net/realm'
import { blocked, inside, walk, type Ground, type Walker } from './interp'

/**
 * Natal 2026's skating rink on the Poké Realm's pier: the lagoon, frozen
 * smooth and fenced in from the event's opening through the grace. Its shape,
 * its fence and how a trainer moves on its ice, as pure rules
 * (`render/realmNatalRink.ts` draws it; `rink.test.ts` holds them).
 *
 * Client only, like the rest of the town's winter: the fence is the walker's
 * own ground (`RINK_SOLIDS`, added while the winter is up) and the glide is
 * the player's own trainer's (`stride`, in `walk`'s place on the screen). The
 * relay only ever sees positions inside the room no faster than a walk
 * (`SKATE.max` is `REALM.speed`), so it never hears of the rink.
 */

type Vec = { x: number; y: number }

/**
 * The rink (world px of the pier): the ice is an oval about `at`, `rx` by
 * `ry`; the fence runs `fence` px outside its edge, open at the `gates`
 * (where on the fence's line each one is, an angle from east, clockwise as the
 * screen shows it) for `gate` px either side of their middle.
 */
export const RINK = {
  room: 'pier',
  at: { x: 336, y: 326 },
  rx: 100,
  ry: 50,
  fence: 4,
  gate: 17,
  gates: [
    // A little west of the top, under the hut's window.
    { id: 'north', angle: -Math.PI / 2 - 0.23 },
    { id: 'west', angle: Math.PI },
    { id: 'east', angle: 0 },
  ],
} as const

export type GateId = (typeof RINK.gates)[number]['id']

const sq = (v: number) => v * v

/** How far out from the rink's middle a point lies, as a share of an oval `grow` px larger than the ice (1: on its edge). */
const reach = (x: number, y: number, grow = 0) => Math.sqrt(sq((x - RINK.at.x) / (RINK.rx + grow)) + sq((y - RINK.at.y) / (RINK.ry + grow)))

/** Whether (x, y) is on the rink's ice. */
export const onIce = (x: number, y: number) => reach(x, y) <= 1

/** Whether (x, y) is inside the fence's line (the ice and the strip between it and the fence). */
export const inFence = (x: number, y: number) => reach(x, y, RINK.fence) <= 1

/** A point of the fence's line at `angle`, `out` px further out (negative: toward the ice). */
export const fenceAt = (angle: number, out = 0): Vec => ({
  x: RINK.at.x + (RINK.rx + RINK.fence + out) * Math.cos(angle),
  y: RINK.at.y + (RINK.ry + RINK.fence + out) * Math.sin(angle),
})

/* ---------------- The fence ---------------- */

/** The fence's line walked in small steps of its angle, with the length run so far at each: its points by length. */
const LINE = (() => {
  const n = 1440
  const at: Vec[] = []
  const run: number[] = []
  let length = 0
  for (let i = 0; i <= n; i++) {
    const p = fenceAt((i / n) * Math.PI * 2)
    if (i > 0) length += Math.hypot(p.x - at[i - 1]!.x, p.y - at[i - 1]!.y)
    at.push(p)
    run.push(length)
  }
  return { n, at, run, length }
})()

/** The point of the fence's line `s` px along it from its east end (clockwise on screen), and the angle there. */
const along = (s: number): Vec & { angle: number } => {
  const t = ((s % LINE.length) + LINE.length) % LINE.length
  let lo = 0
  let hi = LINE.n
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (LINE.run[mid]! <= t) lo = mid
    else hi = mid
  }
  const k = (t - LINE.run[lo]!) / Math.max(1e-6, LINE.run[hi]! - LINE.run[lo]!)
  return { x: LINE.at[lo]!.x + (LINE.at[hi]!.x - LINE.at[lo]!.x) * k, y: LINE.at[lo]!.y + (LINE.at[hi]!.y - LINE.at[lo]!.y) * k, angle: ((lo + k) / LINE.n) * Math.PI * 2 }
}

/** How far along the fence's line (px from its east end) the point at `angle` lies. */
const runAt = (angle: number) => {
  const turn = (((angle / (Math.PI * 2)) % 1) + 1) % 1
  const i = turn * LINE.n
  const lo = Math.floor(i)
  return LINE.run[lo]! + (LINE.run[Math.min(LINE.n, lo + 1)]! - LINE.run[lo]!) * (i - lo)
}

/** The gates in the order the fence's line meets them from its east end, each with where its middle lies along it. */
const GATES = RINK.gates.map((g) => ({ ...g, run: runAt(g.angle) })).sort((a, b) => a.run - b.run)

/** A post of the fence: where it stands, and whether it's one of a gate's two (taller, a lantern on it). */
export type FencePost = Vec & { gate: boolean }

/** A stretch of fence between two gates: its posts in order, the first and the last a gate's. */
export type FenceRun = readonly FencePost[]

/** About how far apart (px) the fence's posts stand. */
const POST_GAP = 13

/** The fence's stretches, gate to gate, posts evenly spaced along each. */
export const FENCE: readonly FenceRun[] = GATES.map((g, i) => {
  const next = GATES[(i + 1) % GATES.length]!
  const from = g.run + RINK.gate
  const to = (next.run > g.run ? next.run : next.run + LINE.length) - RINK.gate
  const spans = Math.max(1, Math.round((to - from) / POST_GAP))
  return Array.from({ length: spans + 1 }, (_, k): FencePost => {
    const p = along(from + ((to - from) * k) / spans)
    return { x: Math.round(p.x), y: Math.round(p.y), gate: k === 0 || k === spans }
  })
})

/** What the fence keeps a walker off: a bead of small ovals along each stretch (the walker's feet add their own radius). */
export const RINK_SOLIDS: readonly Shape[] = GATES.flatMap((g, i) => {
  const next = GATES[(i + 1) % GATES.length]!
  const from = g.run + RINK.gate
  const to = (next.run > g.run ? next.run : next.run + LINE.length) - RINK.gate
  const beads = Math.ceil((to - from) / 6)
  return Array.from({ length: beads + 1 }, (_, k): Shape => {
    const p = along(from + ((to - from) * k) / beads)
    return { kind: 'oval', x: Math.round(p.x), y: Math.round(p.y), rx: 4, ry: 3 }
  })
})

/** A gate's middle on the fence's line, `out` px outside it (negative: on the ice side). */
export const gateAt = (id: GateId, out = 0): Vec => fenceAt(RINK.gates.find((g) => g.id === id)!.angle, out)

/* ---------------- Skating ---------------- */

/**
 * How a trainer skates. `max`: its top speed (px/s), a walk's, so the
 * relay's speed check never refuses a glide. `push`: how fast it picks speed
 * up (px/s²). `glide`: how fast it loses it coasting, and `brake` pushing
 * against its own motion. `turn`: how fast (rad/s) its heading swings toward
 * where it pushes at full speed, up to `nimble` times quicker the slower it
 * goes (a wide curve at speed, a tight one from a crawl). `rest`: under this
 * speed with no push it stands. `bump`: the share of its speed it bounces off
 * the fence with.
 */
export const SKATE = { max: REALM.speed, push: 150, glide: 60, brake: 240, turn: 2.4, nimble: 3, rest: 6, bump: 0.3 } as const

/** Pushing more than this far round from its heading (cos of the angle), a skater brakes instead of turning. */
const BRAKE_COS = -0.5
/** A tap's target on the ice is reached this close (px), nearly at rest; a leg of the way is passed this close. */
const ARRIVE = 3
const PASS = 9
/** The longest step of the clock taken at once (s): a stalled frame never throws the skater. */
const MAX_DT = 0.1
/** A glide advances in steps this long at most (px), so it never jumps the fence. */
const HOP = 3

/**
 * The player's own trainer's glide: its velocity on the ice (px/s), what the
 * last step did (`braking`, `bumped`), and a tap's way round the fence
 * (`legs`: the points still to pass, the last one the tap's own; `near` and
 * `stall`: how close to the next one it has come and for how long it hasn't
 * come closer, so a way something stands in is given up).
 */
export type Glide = { vx: number; vy: number; braking: boolean; bumped: boolean; legs: Vec[]; near: number; stall: number }

export const createGlide = (): Glide => ({ vx: 0, vy: 0, braking: false, bumped: false, legs: [], near: Infinity, stall: 0 })

const free = (ground: Ground, x: number, y: number) => inside(ground, x, y) && !blocked(ground, x, y)

/**
 * Skates the trainer for `dt` seconds on the ice: `move` (keys or stick,
 * length ≤ 1) pushes it, else a tap's target draws it (slowing as it nears,
 * unless `through`: a leg of the way it only passes). It keeps its speed and
 * its heading: a push swings the heading round at `SKATE.turn`, a push
 * against it brakes, and with none it coasts to a stand. The fence and the
 * room's edges bounce it back softly. Never faster than `SKATE.max`.
 */
export const skate = (w: Walker, move: Vec, dt: number, ground: Ground, g: Glide, through = false) => {
  const step = Math.min(Math.max(dt, 0), MAX_DT)
  let mx = move.x
  let my = move.y
  let throttle = Math.min(1, Math.hypot(mx, my))
  let speed = Math.hypot(g.vx, g.vy)
  g.braking = false
  g.bumped = false
  if (throttle >= 0.05) w.target = null
  else {
    throttle = 0
    if (w.target) {
      const dx = w.target.x - w.x
      const dy = w.target.y - w.y
      const d = Math.hypot(dx, dy)
      if (d <= ARRIVE && speed <= SKATE.rest * 2) w.target = null
      else if (d > 0) {
        mx = dx / d
        my = dy / d
        // Slower the nearer, so the glide ends on the spot.
        throttle = Math.max(through ? 0.6 : 0.1, Math.min(1, Math.sqrt(2 * SKATE.glide * d) / SKATE.max))
      }
    }
  }
  if (throttle > 0) {
    const len = Math.hypot(mx, my)
    const ux = mx / len
    const uy = my / len
    if (speed < SKATE.rest) {
      // From a stand: off the way it pushes.
      speed = Math.min(SKATE.max * throttle, speed + SKATE.push * step)
      g.vx = ux * speed
      g.vy = uy * speed
    } else {
      const hx = g.vx / speed
      const hy = g.vy / speed
      const cos = hx * ux + hy * uy
      if (cos < BRAKE_COS) {
        g.braking = true
        speed = Math.max(0, speed - SKATE.brake * step)
        g.vx = hx * speed
        g.vy = hy * speed
      } else {
        const angle = Math.atan2(hx * uy - hy * ux, cos)
        const rate = SKATE.turn * Math.min(SKATE.nimble, SKATE.max / speed) * step
        const turn = Math.max(-rate, Math.min(rate, angle))
        const c = Math.cos(turn)
        const s = Math.sin(turn)
        // Leaning into a curve it eases off; a tap's target it has to slow for brakes harder than a coast.
        const want = SKATE.max * throttle * Math.max(0.35, cos)
        const slow = w.target && !through ? SKATE.brake : SKATE.glide
        if (w.target && !through && speed > want + 1) g.braking = speed > SKATE.max * 0.5
        speed = speed < want ? Math.min(want, speed + SKATE.push * step) : Math.max(want, speed - slow * step)
        g.vx = (hx * c - hy * s) * speed
        g.vy = (hx * s + hy * c) * speed
      }
    }
  } else if (speed > 0) {
    const left = Math.max(0, speed - SKATE.glide * step)
    g.vx *= left / speed
    g.vy *= left / speed
    speed = left
    if (speed <= SKATE.rest) g.vx = g.vy = speed = 0
  }
  if (speed > SKATE.max) {
    g.vx *= SKATE.max / speed
    g.vy *= SKATE.max / speed
  }
  const was = { x: w.x, y: w.y }
  const hops = Math.max(1, Math.ceil((Math.hypot(g.vx, g.vy) * step) / HOP))
  for (let n = 0; n < hops; n++) {
    const nx = w.x + (g.vx * step) / hops
    const ny = w.y + (g.vy * step) / hops
    if (free(ground, nx, ny)) {
      w.x = nx
      w.y = ny
      continue
    }
    // Into the fence: it slides along the side it can and bounces off the other.
    g.bumped = true
    if (free(ground, nx, w.y)) {
      w.x = nx
      g.vy *= -SKATE.bump
    } else if (free(ground, w.x, ny)) {
      w.y = ny
      g.vx *= -SKATE.bump
    } else {
      g.vx *= -SKATE.bump
      g.vy *= -SKATE.bump
    }
    break
  }
  speed = Math.hypot(g.vx, g.vy)
  w.moving = speed > SKATE.rest && (w.x !== was.x || w.y !== was.y)
  if (speed > SKATE.rest) w.facing = dir8(g.vx, g.vy)
  else if (throttle > 0) w.facing = dir8(mx, my)
}

/* ---------------- A tap's way ---------------- */

/** The grid a way is searched on: its cells' size (px). Small enough for a gate to be several cells wide. */
const CELL = 6

type Grid = { cols: number; rows: number; open: Uint8Array }

const grids = new WeakMap<Ground, Grid>()

/** A ground's cells a trainer can stand in the middle of, worked out once per ground. */
const gridOf = (ground: Ground): Grid => {
  let grid = grids.get(ground)
  if (!grid) {
    const cols = Math.ceil(ground.w / CELL)
    const rows = Math.ceil(ground.h / CELL)
    const open = new Uint8Array(cols * rows)
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) open[r * cols + c] = free(ground, (c + 0.5) * CELL, (r + 0.5) * CELL) ? 1 : 0
    grids.set(ground, (grid = { cols, rows, open }))
  }
  return grid
}

/** Whether the straight line from `a` to `b` is free to walk, a point every 2 px. */
const clear = (ground: Ground, a: Vec, b: Vec) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2))
  for (let i = 1; i <= n; i++) if (!free(ground, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false
  return true
}

/** The same, read off the grid: every cell the line crosses is open. */
const clearCells = (grid: Grid, a: Vec, b: Vec) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2)))
  for (let i = 0; i <= n; i++) {
    const c = Math.floor((a.x + ((b.x - a.x) * i) / n) / CELL)
    const r = Math.floor((a.y + ((b.y - a.y) * i) / n) / CELL)
    if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows || !grid.open[r * grid.cols + c]) return false
  }
  return true
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const

/**
 * The points a walk from `from` to `to` passes on `ground`: `to` alone when
 * the straight line is free, else the shortest way round what stands between
 * them (the fence: through a gate, or round the rink), corner by corner. A
 * place no way leads to is walked toward as far as the way goes.
 */
export const wayTo = (ground: Ground, from: Vec, to: Vec): Vec[] => {
  if (clear(ground, from, to)) return [to]
  const grid = gridOf(ground)
  const { cols, rows, open } = grid
  const cellOf = (p: Vec) => Math.min(rows - 1, Math.max(0, Math.floor(p.y / CELL))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(p.x / CELL)))
  const middle = (i: number): Vec => ({ x: ((i % cols) + 0.5) * CELL, y: (Math.floor(i / cols) + 0.5) * CELL })
  // From the open cell nearest the start (its own, or one beside it).
  let start = cellOf(from)
  if (!open[start]) {
    let best = -1
    for (const [dx, dy] of STEPS) {
      const c = (start % cols) + dx
      const r = Math.floor(start / cols) + dy
      if (c >= 0 && r >= 0 && c < cols && r < rows && open[r * cols + c] && best < 0) best = r * cols + c
    }
    if (best < 0) return [to]
    start = best
  }
  const goal = cellOf(to)
  const prev = new Int32Array(cols * rows).fill(-1)
  const queue = new Int32Array(cols * rows)
  let head = 0
  let tail = 0
  queue[tail++] = start
  prev[start] = start
  let nearest = start
  let nearestD = Math.hypot(middle(start).x - to.x, middle(start).y - to.y)
  while (head < tail && prev[goal]! < 0) {
    const at = queue[head++]!
    const c = at % cols
    const r = Math.floor(at / cols)
    for (const [dx, dy] of STEPS) {
      const nc = c + dx
      const nr = r + dy
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue
      const next = nr * cols + nc
      // A diagonal step never cuts a corner.
      if (prev[next]! >= 0 || !open[next] || (dx !== 0 && dy !== 0 && (!open[r * cols + nc] || !open[nr * cols + c]))) continue
      prev[next] = at
      queue[tail++] = next
      const d = Math.hypot(middle(next).x - to.x, middle(next).y - to.y)
      if (d < nearestD) {
        nearestD = d
        nearest = next
      }
    }
  }
  const reached = prev[goal]! >= 0
  const cells: Vec[] = []
  for (let at = reached ? goal : nearest; at !== start; at = prev[at]!) cells.push(middle(at))
  cells.reverse()
  if (reached) cells.push(to)
  // Only the corners: from each point, the furthest one the line to is free.
  const way: Vec[] = []
  let corner = from
  for (let i = 0; i < cells.length; ) {
    let j = cells.length - 1
    while (j > i && !clearCells(grid, corner, cells[j]!)) j--
    way.push(cells[j]!)
    corner = cells[j]!
    i = j + 1
  }
  return way.length > 0 ? way : [to]
}

/** A way's next point is given up when the trainer comes no closer to it for this long (s). */
const STALL = 1.2

/**
 * The player's own trainer's step on the pier while the rink is up, in
 * `walk`'s place: on the ice it skates (`skate`), off it it walks (and
 * steps onto the ice with the speed it walked at). A tap goes round the
 * fence and through its gates (`wayTo`): the walker's target is the next
 * point of the way, the tap's own last.
 */
export const stride = (w: Walker, move: Vec, dt: number, ground: Ground, g: Glide) => {
  // A new tap (a target the way didn't set): plan its way.
  if (w.target && w.target !== g.legs[0]) {
    g.legs = wayTo(ground, w, w.target)
    w.target = g.legs[0]!
    g.near = Infinity
    g.stall = 0
  } else if (!w.target) g.legs = []
  // A point of the way is passed, not stopped at.
  while (g.legs.length > 1 && Math.hypot(g.legs[0]!.x - w.x, g.legs[0]!.y - w.y) <= PASS) {
    g.legs.shift()
    w.target = g.legs[0]!
    g.near = Infinity
    g.stall = 0
  }
  const through = g.legs.length > 1
  if (onIce(w.x, w.y)) skate(w, move, dt, ground, g, through)
  else {
    const was = { x: w.x, y: w.y }
    walk(w, move, dt, ground)
    // Onto the ice with the walk's own speed.
    const step = Math.max(dt, 1e-3)
    g.vx = (w.x - was.x) / step
    g.vy = (w.y - was.y) / step
    const speed = Math.hypot(g.vx, g.vy)
    if (speed > SKATE.max) {
      g.vx *= SKATE.max / speed
      g.vy *= SKATE.max / speed
    }
    g.braking = g.bumped = false
  }
  // Something stands in the way (the fence it bounces off, its own momentum past a corner): the tap is given up.
  if (w.target) {
    const d = Math.hypot(w.target.x - w.x, w.target.y - w.y)
    if (d < g.near - 0.5) {
      g.near = d
      g.stall = 0
    } else if ((g.stall += dt) > STALL) w.target = null
  }
  // The walk dropped its target (it got there, or it gave up): the way ends with it.
  if (!w.target) g.legs = []
}
