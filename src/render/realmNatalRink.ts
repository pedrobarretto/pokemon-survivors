import type { Dir8 } from '../engine/math'
import { blitEllipse, canvasCache, context2d, createCanvas, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { FENCE, fenceAt, onIce, RINK, type FencePost } from '../realm/rink'
import { RINK_CAST, skaterAt, SMOOTH, SMOOTH_LANES, SMOOTHER, smootherAt, type SkaterPose } from '../realm/rinkLife'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'
import type { GroundMap } from './realmNatalGround'
import { POLE_TOP, RINK_POLES } from './realmNatalPierLayout'
import type { TrainerView } from './realmScene'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'

/**
 * Natal 2026's skating rink on the Poké Realm's pier, drawn
 * (`realm/rink.ts` has its shape and how a trainer skates; `realm/rinkLife.ts`
 * who skates for show): the ice baked into the pier's winter ground
 * (`paintRink`, smooth from the first day, the snow only deepening round it),
 * the wooden fence and the poles of its strings of lights, sorted among the
 * walkers, and what happens on the ice: the lines blades leave, fading; a
 * spray of ice on a curve or a stop; everyone's reflection; a sheen passing
 * over; the town's skaters and the smoother wiping the lines away.
 *
 * Everyone on the ice skates, the other trainers too: all the screen knows
 * of them is where they are, so the look follows from standing on the ice
 * (`skatingView`).
 */

type Ctx = CanvasRenderingContext2D
type Rgb = readonly [number, number, number]
type Vec = { x: number; y: number }

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

const C = RINK.at

/* ---------------- The ice, baked into the ground ---------------- */

/** The rink's ice: its sheet, the lighter and darker bands across it, its rim, the fence's shade on it, a streak of shine and the mark painted under it. */
const ICE = { sheet: rgb('#c6e4f7'), light: rgb('#dbf0fc'), dark: rgb('#b4d8f1'), rim: rgb('#a0cbeb'), edge: rgb('#7fb3dd'), shade: rgb('#93c0e6'), shine: rgb('#ffffff'), mark: rgb('#9fc8ea') }
/** The snow banked round it, as the town's (`render/realmNatalGround.ts`). */
const SNOW = { field: ['#eef4fb', '#e6eef8', '#f6faff'].map(rgb), hollow: ['#dfe9f6', '#d6e2f2', '#e6eef8'].map(rgb), crest: rgb('#ffffff'), lip: rgb('#aebfdc'), soft: rgb('#c6d5ea') }
/** The channel's rough ice under the snow. */
const ROUGH = [rgb('#c6dff2'), rgb('#b7d4ec')]
/** The planks at a gate. */
const PLANK = { light: rgb('#c49558'), mid: rgb('#ae7f48'), seam: rgb('#7a5630'), snow: rgb('#f6faff') }

const SEED = 2575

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

/** How far out from the rink's middle (x, y) lies, as a share of an oval `grow` px larger than the ice. */
const reach = (x: number, y: number, grow = 0) => Math.hypot((x - C.x) / (RINK.rx + grow), (y - C.y) / (RINK.ry + grow))

/** How wide (px past the ice's edge) the snow banked round the rink lies: wider as the days go. */
const bermOf = (depth: number) => RINK.fence + 5 + Math.round(depth * 5)

/** The snowflake painted under the ice in the rink's middle: its arms' reach (px, squashed like the ice) and the ring round it. */
const EMBLEM = { arm: 17, ring: 25 }

/** Whether (dx, dy) from the rink's middle is a pixel of the emblem. */
const emblemAt = (dx: number, dy: number) => {
  // Unsquash: the ice is an oval, so the emblem is drawn half as tall.
  const ux = dx
  const uy = dy * (RINK.rx / RINK.ry)
  const d = Math.hypot(ux, uy)
  if (Math.abs(d - EMBLEM.ring) < 0.8) return true
  if (d > EMBLEM.arm + 0.5) return false
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3
    const along = ux * Math.cos(a) + uy * Math.sin(a)
    const off = Math.abs(-ux * Math.sin(a) + uy * Math.cos(a))
    if (along > 0 && off < 0.9) return true
    // Two barbs on each arm, two thirds of the way out.
    const bx = ux - Math.cos(a) * EMBLEM.arm * 0.6
    const by = uy - Math.sin(a) * EMBLEM.arm * 0.6
    for (const side of [-1, 1]) {
      const b = a + side * 0.9
      const run = bx * Math.cos(b) + by * Math.sin(b)
      if (run > 0 && run < 5.5 && Math.abs(-bx * Math.sin(b) + by * Math.cos(b)) < 0.8) return true
    }
  }
  return false
}

/**
 * Paints the rink into the pier's winter ground (`canvas`, the snow layer
 * `render/realmNatalGround.ts` just painted; `map` tells what the ground is
 * made of): the ice over the lagoon, smooth and whole, snow banked round it,
 * planks at the gates, and what's left of the lagoon and its channel to the
 * sea frozen rough and snowed over.
 */
export const paintRink = (canvas: HTMLCanvasElement, { w, h, mat, kinds: K }: GroundMap, depth: number) => {
  const ctx = context2d(canvas)
  const image = readPixels(ctx, 0, 0, w, h)
  if (!image) return
  const out = image.data
  const set = (x: number, y: number, c: Rgb) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const i = (y * w + x) * 4
    out[i] = c[0]
    out[i + 1] = c[1]
    out[i + 2] = c[2]
    out[i + 3] = 255
  }
  const berm = bermOf(depth)
  const pool = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mat[y * w + x] === K.pool
  const banked = (x: number, y: number) => reach(x, y) > 1 && reach(x, y, berm) <= 1 + (noise(x, y, 9, SEED + 1) - 0.5) * 0.05
  const snowy = (x: number, y: number) => banked(x, y) || (pool(x, y) && reach(x, y) > 1)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const e = reach(x, y)
      const r = hash2(x, y, SEED)
      if (e <= 1) {
        const dx = x - C.x
        const dy = y - C.y
        // Broad bands of light lying across the sheet, the way a rink shines.
        const band = Math.sin((x + y * 1.7) / 23 + noise(x, y, 40, SEED + 2) * 2.4)
        let c = band > 0.62 ? ICE.light : band < -0.72 ? ICE.dark : ICE.sheet
        if (emblemAt(dx, dy)) c = ICE.mark
        // The fence's shade on the north side, the rim all round.
        if (e > 0.985) c = ICE.edge
        else if (e > 0.955) c = dy < 0 ? ICE.shade : ICE.rim
        else if (e > 0.93 && dy < 0 && r < 0.5) c = ICE.rim
        set(x, y, c)
      } else if (banked(x, y)) {
        if (!snowy(x, y + 1) && reach(x, y + 1) > 1) set(x, y, SNOW.lip)
        else if (!snowy(x, y + 2) && reach(x, y + 2) > 1) set(x, y, SNOW.soft)
        else if (reach(x, y + 1) <= 1) set(x, y, SNOW.soft)
        else if (!snowy(x, y - 1)) set(x, y, SNOW.crest)
        else set(x, y, SNOW.field[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!)
      } else if (pool(x, y)) {
        // What the rink leaves of the lagoon, and its channel: rough ice, drifted over.
        const drift = 0.6 * noise(x, y, 26, SEED + 3) + 0.4 * noise(x, y, 9, SEED + 4) + depth * 0.25
        if (drift > 0.44) {
          if (!pool(x, y + 1)) set(x, y, SNOW.lip)
          else set(x, y, (noise(x, y, 50, SEED + 5) > 0.55 ? SNOW.hollow : SNOW.field)[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!)
        } else set(x, y, ROUGH[r < 0.8 ? 0 : 1]!)
      }
    }
  }
  // Streaks of shine on the sheet, each a short slanted line with its fainter twin.
  for (let i = 0; i < 26; i++) {
    const a = hash2(i, 1, SEED + 6) * Math.PI * 2
    const k = 0.15 + hash2(i, 2, SEED + 6) * 0.7
    const sx = Math.round(C.x + Math.cos(a) * RINK.rx * k)
    const sy = Math.round(C.y + Math.sin(a) * RINK.ry * k)
    const long = 4 + Math.floor(hash2(i, 3, SEED + 6) * 7)
    for (let j = 0; j < long; j++) {
      if (reach(sx + j, sy - (j >> 1)) < 0.9) set(sx + j, sy - (j >> 1), ICE.shine)
      if (j > 1 && j < long - 1 && reach(sx + j + 3, sy - (j >> 1)) < 0.9) set(sx + j + 3, sy - (j >> 1), ICE.light)
    }
  }
  // The gates: planks laid across the fence's line, swept, a little snow on their ends.
  for (const g of RINK.gates) {
    const mid = fenceAt(g.angle)
    const tx = -(RINK.rx + RINK.fence) * Math.sin(g.angle)
    const ty = (RINK.ry + RINK.fence) * Math.cos(g.angle)
    const tl = Math.hypot(tx, ty)
    const tangent = { x: tx / tl, y: ty / tl }
    const normal = { x: tangent.y, y: -tangent.x }
    for (let y = Math.round(mid.y) - 24; y <= Math.round(mid.y) + 24; y++) {
      for (let x = Math.round(mid.x) - 24; x <= Math.round(mid.x) + 24; x++) {
        const along = (x - mid.x) * tangent.x + (y - mid.y) * tangent.y
        const across = (x - mid.x) * normal.x + (y - mid.y) * normal.y
        if (Math.abs(along) > RINK.gate - 3 || across < -5 || across > berm - RINK.fence + 1 || reach(x, y) <= 1) continue
        const plank = Math.floor((along + 60) / 4)
        const seam = Math.floor(along + 60) % 4 === 0
        const worn = hash2(x, y, SEED + 7)
        set(x, y, seam ? PLANK.seam : worn < 0.08 ? PLANK.snow : plank % 2 ? PLANK.light : PLANK.mid)
      }
    }
  }
  ctx.putImageData(image, 0, 0)
}

/* ---------------- The fence and the poles ---------------- */

const WOOD = { light: '#c69458', mid: '#a67440', dark: '#6e4826', line: '#3e2814' }
const CAP = { top: '#ffffff', shade: '#d3e0f0' }

/** How tall (px) a fence post stands and where its two rails run (px over its foot). */
const POST_H = 10
const RAILS = [8, 4] as const

/** A stretch of fence between two posts, painted once: its picture and where its top-left stands. */
type Span = { canvas: HTMLCanvasElement; x: number; y: number; foot: number }

const spans = canvasCache<'spans', readonly Span[]>()

const paintSpan = (a: FencePost, b: FencePost, seed: number): Span => {
  const left = Math.min(a.x, b.x) - 2
  const top = Math.min(a.y, b.y) - POST_H - 3
  const canvas = createCanvas(Math.abs(a.x - b.x) + 5, Math.abs(a.y - b.y) + POST_H + 5)
  const g = context2d(canvas)
  const px = (x: number, y: number, color: string) => {
    g.fillStyle = color
    g.fillRect(x - left, y - top, 1, 1)
  }
  // The rails: two boards from post to post, lit along the top, snow lying on the upper one here and there.
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1)
  const steep = Math.abs(b.y - a.y) > Math.abs(b.x - a.x)
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / steps)
    const y = Math.round(a.y + ((b.y - a.y) * i) / steps)
    for (const [n, up] of RAILS.entries()) {
      px(x, y - up - 1, WOOD.light)
      px(x, y - up, WOOD.mid)
      px(x, y - up + 1, WOOD.dark)
      if (steep) px(x + 1, y - up, WOOD.dark)
      if (n === 0 && hash2(x, y, seed) < 0.42) px(x, y - up - 2, hash2(y, x, seed) < 0.6 ? CAP.top : CAP.shade)
    }
  }
  for (const p of [a, b]) {
    for (let k = 0; k <= POST_H; k++) {
      px(p.x - 1, p.y - k, WOOD.light)
      px(p.x, p.y - k, WOOD.mid)
      px(p.x + 1, p.y - k, WOOD.dark)
    }
    px(p.x - 1, p.y + 1, WOOD.line)
    px(p.x, p.y + 1, WOOD.line)
    px(p.x + 1, p.y + 1, WOOD.line)
    for (const dx of [-1, 0, 1]) px(p.x + dx, p.y - POST_H - 1, CAP.top)
    px(p.x - 2, p.y - POST_H, CAP.shade)
    px(p.x + 2, p.y - POST_H, CAP.shade)
    px(p.x, p.y - POST_H - 2, CAP.top)
  }
  return { canvas, x: left, y: top, foot: Math.max(a.y, b.y) }
}

const fenceSpans = () => {
  let list = spans.get('spans')
  if (!list) spans.set('spans', (list = FENCE.flatMap((run, r) => run.slice(1).map((post, i) => paintSpan(run[i]!, post, SEED + r * 31 + i)))))
  return list
}

/** A pole's picture: a tall post capped with snow, a gate's with a lantern hung on it (`lit`: its flame bright). */
const poles = canvasCache<string, HTMLCanvasElement>()
const POLE_W = 9

const poleArt = (gate: boolean, lit: boolean) => {
  const key = `${gate}:${lit}`
  let c = poles.get(key)
  if (c) return c
  c = createCanvas(POLE_W, POLE_TOP + 5)
  const g = context2d(c)
  const mid = POLE_W >> 1
  const px = (x: number, y: number, color: string, w = 1, hgt = 1) => {
    g.fillStyle = color
    g.fillRect(x, y, w, hgt)
  }
  const top = 3
  px(mid - 1, top, WOOD.mid, 1, POLE_TOP + 1)
  px(mid, top, WOOD.dark, 1, POLE_TOP + 1)
  if (gate) px(mid - 2, top + 2, WOOD.light, 1, POLE_TOP - 1)
  px(mid - 1, POLE_TOP + 4, WOOD.line, 2, 1)
  // The snow on its top and the knob the strings tie to.
  px(mid - 2, top - 1, CAP.shade, 4, 1)
  px(mid - 1, top - 2, CAP.top, 2, 1)
  px(mid - 2, top, CAP.top, 3, 1)
  if (gate) {
    // A lantern on a bracket: its frame, its flame.
    px(mid + 1, top + 3, WOOD.line, 3, 1)
    px(mid + 1, top + 4, WOOD.line, 4, 6)
    px(mid + 2, top + 5, lit ? '#fff2b0' : '#f4c860', 2, 4)
    px(mid + 2, top + 6, lit ? '#ffffff' : '#ffe9a0', 1, 2)
    px(mid + 2, top + 10, WOOD.line, 2, 1)
  }
  poles.set(key, c)
  return c
}

/** The fence's stretches and the poles, each sorted by its foot among the walkers. */
const fencePieces = (): Piece[] => [
  ...fenceSpans().map(
    ({ foot }, i): Piece => ({
      y: foot,
      draw: (ctx, camX, camY) => {
        // Asked for as it's drawn: the spans are let go of with the rest of the pier (`canvasCache`).
        const s = fenceSpans()[i]!
        ctx.drawImage(s.canvas, s.x - Math.round(camX), s.y - Math.round(camY))
      },
    }),
  ),
  ...RINK_POLES.map(
    (p): Piece => ({
      y: p.y + 0.2,
      draw: (ctx, camX, camY, time) => {
        // The flame wavers; by night it burns brighter.
        const lit = realmWinter.night || realmWinter.eve || Math.floor(time * 3 + p.x) % 5 === 0
        ctx.drawImage(poleArt(p.gate, lit), p.x - (POLE_W >> 1) - Math.round(camX), p.y - POLE_TOP - 4 - Math.round(camY))
      },
    }),
  ),
]

/* ---------------- The lines on the ice ---------------- */

/** The canvas the blades' lines are kept on: the ice's box, a little over. */
const MARKS = { x: C.x - RINK.rx - 2, y: C.y - RINK.ry - 2, w: RINK.rx * 2 + 4, h: RINK.ry * 2 + 4 }
/** A line's color, how strong a trainer's is cut and how strong one of the cast's (`soft`: they go round all day), how often the lines fade (s) and by how much of 255 each time: about 14 s from fresh to gone. */
const LINE = { color: '#7fa9d2', alpha: 0.85, soft: 0.45, every: 0.4, fade: 6 }

type Marks = { canvas: HTMLCanvasElement; ctx: Ctx; fadedAt: number }
const held = canvasCache<'marks', Marks>()

/** The ice's lines as they stand: clean ice after the browser took the canvas back, or once nobody was on the pier for a while. */
const marksNow = (clock: number) => {
  let marks = held.get('marks')
  if (!marks) {
    const canvas = createCanvas(MARKS.w, MARKS.h)
    held.set('marks', (marks = { canvas, ctx: context2d(canvas), fadedAt: clock }))
  }
  return marks
}

/** Cuts a blade's line from `a` to `b` (world px). */
const cut = (m: Marks, a: Vec, b: Vec, alpha: number) => {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))))
  m.ctx.globalAlpha = alpha
  m.ctx.fillStyle = LINE.color
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / steps)
    const y = Math.round(a.y + ((b.y - a.y) * i) / steps)
    if (onIce(x, y)) m.ctx.fillRect(x - MARKS.x, y - MARKS.y, 1, 1)
  }
  m.ctx.globalAlpha = 1
}

/** Fades every line a step, when it's time. */
const fade = (m: Marks, clock: number) => {
  if (clock - m.fadedAt < LINE.every) return
  m.fadedAt = clock
  const image = readPixels(m.ctx, 0, 0, MARKS.w, MARKS.h)
  if (!image) return void m.ctx.clearRect(0, 0, MARKS.w, MARKS.h)
  const px = image.data
  for (let i = 3; i < px.length; i += 4) if (px[i]) px[i] = Math.max(0, px[i]! - LINE.fade)
  m.ctx.putImageData(image, 0, 0)
}

/** The smoother's pass: the lines under it are gone, and the ice behind it shines wet for a while. */
const wipe = (m: Marks, at: Vec) => {
  const r = SMOOTH_LANES.wipe
  const ry = Math.round(r * (RINK.ry / RINK.rx) + 6)
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(r * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))))
    m.ctx.clearRect(Math.round(at.x) - half - MARKS.x, Math.round(at.y) + dy - MARKS.y, half * 2 + 1, 1)
  }
  m.ctx.globalAlpha = 0.5
  m.ctx.fillStyle = '#ffffff'
  for (let dy = -3; dy <= 3; dy++) {
    const half = Math.round((r - 6) * Math.sqrt(Math.max(0, 1 - (dy * dy) / 16)))
    for (let x = -half; x <= half; x++) if (onIce(at.x + x, at.y + dy) && hash2(Math.round(at.x) + x, Math.round(at.y) + dy, SEED + 9) < 0.55) m.ctx.fillRect(Math.round(at.x) + x - MARKS.x, Math.round(at.y) + dy - MARKS.y, 1, 1)
  }
  m.ctx.globalAlpha = 1
}

/* ---------------- Sprays of ice ---------------- */

type Burst = { x: number; y: number; ux: number; uy: number; at: number; seed: number }

/** A spray lasts this long (s), flies this far (px) and holds this many flecks (half on a lean frame). */
const SPRAY = { life: 0.45, far: 17, flecks: 10, max: 28, gap: 0.08 } as const

const bursts: Burst[] = []

const spray = (x: number, y: number, ux: number, uy: number, clock: number) => {
  if (bursts.length >= SPRAY.max) bursts.shift()
  // From just ahead of the blades.
  bursts.push({ x: x + ux * 6, y: y + uy * 3 - 1, ux, uy, at: clock, seed: Math.floor(clock * 97 + x) })
}

const drawSprays = (ctx: Ctx, camX: number, camY: number, clock: number) => {
  while (bursts.length > 0 && clock - bursts[0]!.at > SPRAY.life) bursts.shift()
  const n = detail.lean ? SPRAY.flecks >> 1 : SPRAY.flecks
  for (const b of bursts) {
    const k = (clock - b.at) / SPRAY.life
    if (k < 0 || k > 1) continue
    for (let i = 0; i < n; i++) {
      const turn = (i / (n - 1 || 1) - 0.5) * 2.3 + (hash2(i, b.seed, SEED + 11) - 0.5) * 0.4
      const c = Math.cos(turn)
      const s = Math.sin(turn)
      const far = SPRAY.far * (0.5 + hash2(i, b.seed, SEED + 12) * 0.7) * (1 - (1 - k) * (1 - k))
      const x = b.x + (b.ux * c - b.uy * s) * far
      const y = b.y + (b.ux * s + b.uy * c) * far * 0.6 - Math.sin(k * Math.PI) * (4 + hash2(i, b.seed, SEED + 13) * 6)
      // Shards of ice: white ones and the blue of the sheet's cut, larger while they're fresh.
      const size = k < 0.55 && i % 2 === 0 ? 2 : 1
      ctx.fillStyle = '#6fa3d4'
      ctx.fillRect(Math.round(x - camX), Math.round(y - camY) + 1, size, size)
      ctx.fillStyle = i % 3 === 1 ? '#dcefff' : '#ffffff'
      ctx.fillRect(Math.round(x - camX), Math.round(y - camY), size, size)
    }
  }
}

/* ---------------- Who's on the ice ---------------- */

/** What the rink remembers of a skater between frames: where it was, and its speed lately (px/s, eased). */
type Trail = { x: number; y: number; vx: number; vy: number; seen: number; sprayed: number }

/** How fast a skater must go to throw ice (px/s), how sharp a turn (rad) and how hard a stop (px/s lost) throws it, and how long its speed is eased over (s). */
const THROW = { speed: 34, turn: 0.3, stop: 20, ease: 0.22 } as const

/** Follows a skater one frame: cuts its blades' lines and throws ice where it turns or stops. */
const follow = (m: Marks, tr: Trail, x: number, y: number, clock: number, alpha: number = LINE.alpha) => {
  const dt = clock - tr.seen
  const was = { x: tr.x, y: tr.y }
  tr.seen = clock
  tr.x = x
  tr.y = y
  // A jump (a door, a snap, a frame after a long sleep) is no glide.
  const far = Math.hypot(x - was.x, y - was.y)
  if (dt <= 0 || dt > 0.25 || far > 16) {
    tr.vx = tr.vy = 0
    return
  }
  const vx = (x - was.x) / dt
  const vy = (y - was.y) / dt
  if (far > 0.2 && onIce(was.x, was.y) && onIce(x, y)) {
    // Two blades: a line each side of the way it goes.
    const nx = (-(y - was.y) / far) * 1.2
    const ny = ((x - was.x) / far) * 1.2
    cut(m, { x: was.x + nx, y: was.y + ny }, { x: x + nx, y: y + ny }, alpha)
    cut(m, { x: was.x - nx, y: was.y - ny }, { x: x - nx, y: y - ny }, alpha)
  }
  const before = Math.hypot(tr.vx, tr.vy)
  const now = Math.hypot(vx, vy)
  if (before > THROW.speed && onIce(x, y) && clock - tr.sprayed > SPRAY.gap) {
    const turn = now > 1 ? Math.acos(Math.max(-1, Math.min(1, (tr.vx * vx + tr.vy * vy) / (before * now)))) : 0
    if (before - now > THROW.stop || turn > THROW.turn) {
      tr.sprayed = clock
      // The ice flies the way it was going.
      spray(x, y, tr.vx / before, tr.vy / before, clock)
    }
  }
  const k = Math.min(1, dt / THROW.ease)
  tr.vx += (vx - tr.vx) * k
  tr.vy += (vy - tr.vy) * k
}

const newTrail = (x: number, y: number, clock: number): Trail => ({ x, y, vx: 0, vy: 0, seen: clock, sprayed: -1 })

const trails = new WeakMap<object, Trail>()

/** The rink's own clock runs this far (s) ahead of the screen's (the dev console moves it). */
let ahead = 0
/** Dev: moves the rink's clock so that the smoother comes out now (`'smooth'`) or the clumsy skater falls (`'fall'`), at the screen's `clock`. */
export const hurryRink = (what: 'smooth' | 'fall', clock: number) => {
  const want = what === 'smooth' ? SMOOTH.first + SMOOTH.clear - 1 : 10.2
  const period = what === 'smooth' ? SMOOTH.every : 15
  ahead = want - (clock % period)
}

const rinkClock = (clock: number) => clock + ahead

/** The cast's poses this frame (null: not on the rink today), and the smoother's. */
const cast: (SkaterPose | null)[] = RINK_CAST.map(() => null)
const castTrails = RINK_CAST.map(() => newTrail(0, 0, -9))
let smoother = smootherAt(0)
let loaded = false

/** Starts the cast's sheets loading. */
const loadCast = () => {
  if (loaded) return
  loaded = true
  for (const k of RINK_CAST) void loadSpecies(k.dex).catch(() => {})
  void loadSpecies(SMOOTHER.dex).catch(() => {})
}

/**
 * The rink's frame, before anything of it is drawn: where the cast and the
 * smoother are now, the lines everyone on the ice cut since the last frame
 * (`views`: the trainers as the screen draws them) and the lines fading.
 */
export const stepRink = (views: readonly TrainerView[], clock: number) => {
  loadCast()
  const m = marksNow(clock)
  const t = rinkClock(clock)
  for (const v of views) {
    if (!onIce(v.x, v.y) && !trails.has(v)) continue
    let tr = trails.get(v)
    if (!tr) trails.set(v, (tr = newTrail(v.x, v.y, clock)))
    follow(m, tr, v.x, v.y, clock)
  }
  for (const [i, k] of RINK_CAST.entries()) {
    const pose = k.eve && !realmWinter.eve ? null : skaterAt(k, t)
    cast[i] = pose
    if (pose?.ice && !k.spins) follow(m, castTrails[i]!, pose.x, pose.y, clock, LINE.soft)
    else castTrails[i]!.seen = -9
  }
  smoother = smootherAt(t)
  if (smoother.wiping) wipe(m, smoother)
  fade(m, clock)
}

/* ---------------- Under everyone ---------------- */

/** Traces the ice's oval on the view. */
const iceOval = (ctx: Ctx, camX: number, camY: number, shrink = 0) => {
  ctx.beginPath()
  ctx.ellipse(C.x - camX, C.y - camY, RINK.rx - shrink, RINK.ry - shrink, 0, 0, Math.PI * 2)
}

/** How strong a reflection shows on the ice. */
const MIRROR = 0.17

/** A Pokémon's reflection: itself upside down under its feet (screen px), faint. */
const mirrorPokemon = (ctx: Ctx, dex: number, anim: 'Walk' | 'Idle' | 'Hurt', facing: Dir8, time: number, x: number, y: number) => {
  const s = loadedSprites(dex)
  if (!s) return
  ctx.save()
  ctx.translate(0, 2 * y + 1)
  ctx.scale(1, -1)
  drawPokemon(ctx, s, anim, facing, time, x, y, { alpha: MIRROR })
  ctx.restore()
}

/**
 * Draws what lies on the ice, under everyone: the blades' lines, a sheen
 * passing over the sheet, glints, the reflections of whoever stands on it and
 * the cast's. `mirror` draws one trainer's reflection (the screen's own
 * `drawTrainer`, upside down). A lean frame keeps only the lines.
 */
export const drawRinkUnder = (ctx: Ctx, views: readonly TrainerView[], camX: number, camY: number, clock: number, mirror: (v: TrainerView) => void) => {
  const m = marksNow(clock)
  ctx.drawImage(m.canvas, MARKS.x - Math.round(camX), MARKS.y - Math.round(camY))
  if (!detail.lean) {
    ctx.save()
    iceOval(ctx, Math.round(camX), Math.round(camY), 3)
    ctx.clip()
    // The sheen: a slanted band of light crossing the sheet every few seconds.
    const pass = (clock % 7) / 3.2
    if (pass < 1) {
      const x = C.x - RINK.rx - 60 + pass * (RINK.rx * 2 + 120) - Math.round(camX)
      const top = C.y - RINK.ry - Math.round(camY)
      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      for (let row = 0; row < RINK.ry * 2; row += 2) ctx.fillRect(Math.round(x - row * 0.6), top + row, 14, 2)
      ctx.fillStyle = 'rgba(255,255,255,0.13)'
      for (let row = 0; row < RINK.ry * 2; row += 2) ctx.fillRect(Math.round(x - row * 0.6) + 20, top + row, 5, 2)
    }
    // By night the strings' colors lie on the ice.
    if (realmWinter.night || realmWinter.eve) {
      for (const [i, p] of RINK_POLES.entries()) {
        const k = 0.72
        const x = Math.round(C.x + (p.x - C.x) * k - camX)
        const y = Math.round(C.y + (p.y - C.y) * k - camY)
        ctx.fillStyle = ['rgba(255,90,74,0.16)', 'rgba(255,216,74,0.16)', 'rgba(95,224,122,0.14)', 'rgba(90,180,255,0.16)'][(i + Math.floor(clock * 0.8)) % 4]!
        ctx.fillRect(x - 5, y - 1, 10, 3)
        ctx.fillRect(x - 3, y - 2, 6, 5)
      }
    }
    for (const v of views) if (onIce(v.x, v.y)) mirror(v)
    for (const [i, pose] of cast.entries()) if (pose?.ice) mirrorPokemon(ctx, RINK_CAST[i]!.dex, pose.anim, pose.facing, clock, Math.round(pose.x - camX), Math.round(pose.y - camY))
    if (onIce(smoother.x, smoother.y)) mirrorPokemon(ctx, SMOOTHER.dex, smoother.moving ? 'Walk' : 'Idle', smoother.facing, clock, Math.round(smoother.x - camX), Math.round(smoother.y - camY))
    ctx.restore()
    // Glints: a pixel of the sheet catching the light, here and there.
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 14; i++) {
      const beat = (clock * 0.7 + hash2(i, 5, SEED + 14) * 9) % 3
      if (beat > 0.35) continue
      const round = Math.floor(clock * 0.7 + hash2(i, 5, SEED + 14) * 9) / 3
      const a = hash2(i, Math.floor(round), SEED + 15) * Math.PI * 2
      const k = Math.sqrt(hash2(i, Math.floor(round), SEED + 16)) * 0.86
      const x = Math.round(C.x + Math.cos(a) * RINK.rx * k - camX)
      const y = Math.round(C.y + Math.sin(a) * RINK.ry * k - camY)
      ctx.fillRect(x, y, 1, 1)
      if (beat > 0.1 && beat < 0.25) {
        ctx.fillRect(x - 1, y, 3, 1)
        ctx.fillRect(x, y - 1, 1, 3)
      }
    }
  }
}

/** The mirror of a trainer drawn by `draw` at screen feet (x, y): upside down under its feet, faint. */
export const mirrored = (ctx: Ctx, y: number, draw: () => void) => {
  ctx.save()
  ctx.translate(0, 2 * y + 1)
  ctx.scale(1, -1)
  ctx.globalAlpha = MIRROR
  draw()
  ctx.restore()
  ctx.globalAlpha = 1
}

/* ---------------- Among the walkers ---------------- */

/** A star of the dazed: 1 its light, 2 its body. */
const drawStars = (ctx: Ctx, x: number, y: number, time: number) => {
  for (let i = 0; i < 3; i++) {
    const a = time * 5 + (i * Math.PI * 2) / 3
    const sx = Math.round(x + Math.cos(a) * 8)
    const sy = Math.round(y + Math.sin(a) * 3)
    ctx.fillStyle = '#ffe14a'
    ctx.fillRect(sx - 1, sy, 3, 1)
    ctx.fillRect(sx, sy - 1, 1, 3)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(sx, sy, 1, 1)
  }
}

/** Sparkles round the Festa's dancer. */
const drawTwirl = (ctx: Ctx, x: number, y: number, time: number) => {
  for (let i = 0; i < 6; i++) {
    const k = (time * 0.9 + i / 6) % 1
    const a = time * 2.4 + i * 1.05
    const sx = Math.round(x + Math.cos(a) * (10 + k * 8))
    const sy = Math.round(y - 6 - k * 20 + Math.sin(a) * 3)
    ctx.fillStyle = i % 2 ? '#ffffff' : '#bfe6ff'
    ctx.fillRect(sx, sy, 1, 1)
    if (k < 0.4) ctx.fillRect(sx - 1, sy, 3, 1)
  }
}

const SHADE = 'rgba(40,70,110,0.28)'

/** The cast and the smoother as pieces: their feet move, so the screen reads their `y` after `stepRink`. */
const castPieces = (): Piece[] => [
  ...RINK_CAST.map((k, i): Piece => {
    const piece: Piece = {
      get y() {
        return cast[i]?.y ?? -99
      },
      draw: (ctx, camX, camY, time) => {
        const pose = cast[i]
        const s = loadedSprites(k.dex)
        if (!pose || !s) return
        const x = Math.round(pose.x - camX)
        const y = Math.round(pose.y - camY)
        blitEllipse(ctx, 7, 3, SHADE, x, y)
        drawPokemon(ctx, s, pose.anim, pose.facing, time, x, y)
        if (pose.dazed) drawStars(ctx, x, y - s.bodyH - 3, time)
        if (k.spins && pose.ice && !detail.lean) drawTwirl(ctx, x, y, time)
      },
    }
    return piece
  }),
  {
    get y() {
      return smoother.y
    },
    draw: (ctx, camX, camY, time) => {
      const s = loadedSprites(SMOOTHER.dex)
      if (!s) return
      const x = Math.round(smoother.x - camX)
      const y = Math.round(smoother.y - camY)
      blitEllipse(ctx, 15, 5, SHADE, x, y)
      drawPokemon(ctx, s, smoother.moving ? 'Walk' : 'Idle', smoother.facing, time, x, y)
      if (smoother.moving) return
      // Asleep in its nook: z's drifting up.
      for (let i = 0; i < 2; i++) {
        const k = (time * 0.4 + i / 2) % 1
        ctx.globalAlpha = 1 - k
        ctx.fillStyle = '#f8f8f8'
        const zx = Math.round(x + 10 + k * 6)
        const zy = Math.round(y - s.bodyH - 2 - k * 12)
        ctx.fillRect(zx, zy, 3, 1)
        ctx.fillRect(zx + 1, zy + 1, 1, 1)
        ctx.fillRect(zx, zy + 2, 3, 1)
      }
      ctx.globalAlpha = 1
    },
  },
]

let pieces: readonly Piece[] | null = null

/** The rink's standing pieces: the fence, the poles, the cast, the smoother and the sprays of ice. */
export const rinkPieces = (): readonly Piece[] =>
  (pieces ??= [
    ...fencePieces(),
    ...castPieces(),
    // The sprays fly over whoever throws them: sorted at the ice's south edge, behind the fence there.
    { y: C.y + RINK.ry + 1, draw: (ctx, camX, camY, time) => drawSprays(ctx, camX, camY, time) },
  ])

/* ---------------- The trainers ---------------- */

/** A skater's stride: a push for `push` of every `beat` seconds, then a glide. */
const STRIDE = { beat: 0.95, push: 0.42 } as const

/**
 * A trainer as it's drawn on the pier: on the ice and moving, it skates (a
 * few steps of its walk, then a glide standing still, in turns); anywhere
 * else it's the trainer as it is.
 */
export const skatingView = <T extends TrainerView>(v: T, clock: number): T => {
  if (!v.moving || v.act || !onIce(v.x, v.y)) return v
  return (clock + v.dex * 0.37) % STRIDE.beat < STRIDE.beat * STRIDE.push ? v : { ...v, moving: false }
}

/** Dev: what the rink is doing now. */
export const rinkState = (clock: number) => ({ clock: rinkClock(clock), cast: RINK_CAST.map((k, i) => ({ id: k.id, ...cast[i] })), smoother, sprays: bursts.length })
