import { NEW_YEAR } from '../data/newYear'
import { canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import type { ShowFrame } from '../newYear'
import { billOf, BURST_SPARKS, DIGIT, DIGIT_COLORS, digitAt, eachLightShell, figureOf, figureStep, isDense, LIFE, RISE, SHOW_SHELLS, SPARK_CAP, yearDots, yearSparks, type BurstKind, type Shell, type ShellColor, type Stage } from './newYearShow'
import { detail, safeShare } from './quality'

/**
 * New Year's night and fireworks, drawn straight on the frame (no canvas of
 * their own but a few small cached glows): the sky darkens, the rockets climb,
 * every shell and the year's sparks stand where the clock says
 * (`render/newYearShow.ts`), so nothing is kept between frames but how dark it
 * is. The light of the shells tints the whole night (`skyLight`), which is how
 * it falls on the grass, on the Pokémon and on the lobby's cast. Never a
 * flash: the light swells and fades softly and is held under `LIGHT_CAP`. At
 * most `SPARK_CAP` sparks a frame, fewer on a lean one and in safe mode.
 */

type Ctx = CanvasRenderingContext2D
type Rgb = readonly [number, number, number]

/** A color's hot core, its body, its embers and the light it throws. */
const INK: Record<ShellColor | 'dark', { core: string; main: string; dim: string; light: Rgb }> = {
  gold: { core: '#fff8d0', main: '#ffd048', dim: '#b06a18', light: [255, 196, 92] },
  red: { core: '#ffe0d0', main: '#ff5a48', dim: '#9c2430', light: [255, 104, 84] },
  blue: { core: '#e0f0ff', main: '#58a0ff', dim: '#2c4cb0', light: [96, 150, 255] },
  green: { core: '#ecffd8', main: '#62e070', dim: '#22804c', light: [110, 230, 130] },
  pink: { core: '#ffeaf6', main: '#ff80c0', dim: '#a83880', light: [255, 130, 200] },
  violet: { core: '#f2e6ff', main: '#b47cff', dim: '#5c38a8', light: [180, 130, 255] },
  cyan: { core: '#e8ffff', main: '#58e4f0', dim: '#20809c', light: [100, 225, 240] },
  orange: { core: '#fff0d0', main: '#ff9a3c', dim: '#a84a18', light: [255, 160, 80] },
  white: { core: '#ffffff', main: '#f0f4ff', dim: '#8894b8', light: [225, 230, 255] },
  dark: { core: '#c89868', main: '#9a6a40', dim: '#5a3c28', light: [0, 0, 0] },
}

/** What the last frame drew, for `ps.newYear()` and the PR's numbers. */
export const skyStats = { sparks: 0, rects: 0, shells: 0 }

/** What the night does to what it covers this frame: how dark it is (0 to 1) and the shells' light on it (`r`, `g`, `b`, and `glow` 0 to `LIGHT_CAP`). */
export const skyLight = { night: 0, glow: 0, r: 0, g: 0, b: 0 }

/** The most the shells may light the night up: a soft swell, never a flash. */
const LIGHT_CAP = 0.5

const TAU = Math.PI * 2
const smooth = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** How dark the frame's moment asks for: deeper through the countdown, whole in the show, half of it for the rest of the day. */
const darkness = (f: ShowFrame) => {
  const { settle, length } = NEW_YEAR.show
  const { night } = NEW_YEAR.light
  if (f.phase === 'countdown') return smooth(1 + f.t / NEW_YEAR.countdown + 0.1)
  if (f.phase === 'show') return mix(1, night, smooth((f.t - settle) / (length - settle)))
  return f.phase === 'light' ? night * smooth(f.dusk) : 0
}

type Live = { shell: Shell; age: number; seed: number }
/** The shells in the sky this frame, reused. */
const live: Live[] = []
let liveCount = 0
const add = (shell: Shell, age: number, seed: number) => {
  const l = live[liveCount]
  if (l) Object.assign(l, { shell, age, seed })
  else live.push({ shell, age, seed })
  liveCount++
}

/** What this frame's detail holds, and which of the show's shells it shows (`billOf`), worked out again only when the detail changes. `dense` follows the last stage drawn. */
const holds = { cap: 0, share: 1, dense: false }
let bill: readonly boolean[] = []
const measure = (dense: boolean) => {
  const safe = safeShare(detail.safe)
  const cap = Math.round((detail.lean ? SPARK_CAP.lean : SPARK_CAP.full) * safe)
  const share = (detail.lean ? 0.55 : 1) * safe
  dense &&= !detail.lean
  if (holds.cap === cap && holds.share === share && holds.dense === dense) return
  Object.assign(holds, { cap, share, dense })
  bill = billOf(holds)
}

/** Whether the show's shell `i` goes up on this device (its sounds follow it). */
export const goesUp = (i: number) => bill[i] ?? true

let left = 0
let clock = 0
const addLight = (s: Shell, seed: number) => add(s, clock - s.at, seed)

const collect = (f: ShowFrame) => {
  liveCount = 0
  if (f.phase === 'light') {
    clock = f.t
    left = f.dusk < 1 ? f.dusk * NEW_YEAR.leave : Infinity
    return eachLightShell(f.t, left, addLight)
  }
  measure(holds.dense)
  for (let i = 0; i < SHOW_SHELLS.length; i++) {
    if (!bill[i]) continue
    const s = SHOW_SHELLS[i]!
    const age = f.t - s.at
    if (age >= -RISE && age <= LIFE[s.kind]) add(s, age, i + 1)
  }
}

/** How much light a shell throws `age` s after bursting: a quick swell, a slow fade. */
const lightOf = (age: number) => (age < 0 ? 0 : age < 0.14 ? age / 0.14 : Math.exp(-(age - 0.14) * 1.5))

const throwLight = (color: ShellColor, amount: number) => {
  const [r, g, b] = INK[color].light
  skyLight.r += r * amount
  skyLight.g += g * amount
  skyLight.b += b * amount
  skyLight.glow += amount
}

/**
 * Works out the frame's night and light, before anything is drawn: `dt` eases
 * the night in and out (0 or less sets it at once). True while there is
 * something to draw.
 */
export const stepSky = (f: ShowFrame, dt: number, still: boolean) => {
  const want = darkness(f)
  skyLight.night = dt <= 0 ? want : skyLight.night + (want - skyLight.night) * Math.min(1, dt * 3)
  if (f.phase === 'off' && skyLight.night < 0.02) skyLight.night = 0
  skyLight.r = skyLight.g = skyLight.b = skyLight.glow = 0
  if (f.phase === 'off') {
    liveCount = 0
    return skyLight.night > 0
  }
  collect(f)
  if (!still) for (let i = 0; i < liveCount; i++) throwLight(live[i]!.shell.color, lightOf(live[i]!.age) * 0.4 * live[i]!.shell.size)
  if (f.phase === 'show') {
    const { fall } = NEW_YEAR.show
    const stand = still ? 1 : smooth((f.t - digitAt(0)) / 1.4) * (1 - smooth((f.t - fall) / 2.5))
    throwLight('gold', 0.16 * stand)
    if (!still) for (const [d, color] of DIGIT_COLORS.entries()) throwLight(color, lightOf(f.t - digitAt(d)) * 0.2)
  }
  if (skyLight.glow > 0) {
    skyLight.r /= skyLight.glow
    skyLight.g /= skyLight.glow
    skyLight.b /= skyLight.glow
    // A soft knee: the finale's many shells never add up to a flash.
    skyLight.glow = LIGHT_CAP * (1 - Math.exp(-skyLight.glow / LIGHT_CAP))
  }
  return true
}

/* ---------------- The night ---------------- */

/** What the night multiplies the world by at its deepest. */
const NIGHT: Rgb = [78, 86, 158]
const SKY = '#0c1038'
/** The sky's dark from the top of the view down to where the show ends, over the night: bands of one color, so a frame makes no gradient. */
const BANDS = [0.8, 0.77, 0.73, 0.68, 0.62, 0.55, 0.47, 0.38, 0.29, 0.2, 0.12, 0.05] as const

/** Darkens the frame, the shells' light in it, and lights the stars. `deep`: how strong the sky's own dark is over the night (the Realm's people walk under it). */
const drawNight = (ctx: Ctx, st: Stage, time: number, deep: number, still: boolean) => {
  const { night, glow, r, g, b } = skyLight
  if (night <= 0) return
  const lit = (i: 0 | 1 | 2, light: number) => Math.round(Math.min(255, mix(255, NIGHT[i] + light * glow, night)))
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = `rgb(${lit(0, r)},${lit(1, g)},${lit(2, b)})`
  ctx.fillRect(0, 0, st.w, st.h)
  ctx.globalCompositeOperation = 'source-over'
  const foot = st.top + st.tall * 1.12
  const band = Math.ceil(foot / BANDS.length)
  ctx.fillStyle = SKY
  for (const [i, dark] of BANDS.entries()) {
    ctx.globalAlpha = dark * night * deep
    ctx.fillRect(0, i * band, st.w, band)
  }
  // Stars, each on a beat of its own.
  const stars = detail.lean ? 16 : 44
  ctx.fillStyle = '#e8eeff'
  for (let i = 0; i < stars; i++) {
    const y = hash2(i, 2, 311) * foot * 0.8
    const beat = still ? 0.7 : 0.5 + 0.5 * Math.sin(time * (0.7 + hash2(i, 4, 311)) + i * 2.1)
    ctx.globalAlpha = night * deep * (0.25 + 0.6 * beat) * (1 - y / foot)
    const size = i % 9 === 0 ? 2 : 1
    ctx.fillRect(Math.round(hash2(i, 1, 311) * st.w), Math.round(y), size, size)
  }
  skyStats.rects += BANDS.length + stars + 1
  ctx.globalAlpha = 1
}

const glows = canvasCache<string, HTMLCanvasElement>('lobby')

/** The order a 4×4 block of pixels fills in (Bayer's): the glow's steps melt into each other as pixel art does. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const
/** How many steps of light a glow has. */
const STEPS = 7

/** A round glow `r` px wide each way, falling off in dithered steps: kept, a few sizes and colors in all. */
const glowArt = (color: ShellColor, r: number) => {
  const key = `${color}:${r}`
  const held = glows.get(key)
  if (held) return held
  const c = createCanvas(r * 2, r * 2)
  const g = context2d(c)
  const [cr, cg, cb] = INK[color].light
  for (let y = 0; y < r * 2; y++) {
    for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r
      if (d >= 1) continue
      const step = Math.floor((1 - d) ** 1.9 * STEPS + (DITHER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16)
      if (step === 0) continue
      g.fillStyle = `rgba(${cr},${cg},${cb},${(step / STEPS) * 0.6})`
      g.fillRect(x, y, 1, 1)
    }
  }
  glows.set(key, c)
  return c
}

const drawGlow = (ctx: Ctx, color: ShellColor, x: number, y: number, r: number, alpha: number) => {
  if (alpha <= 0.02 || detail.safe > 0) return
  const size = r > 60 ? 100 : r > 44 ? 72 : r > 30 ? 54 : 36
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = alpha
  ctx.drawImage(glowArt(color, size), Math.round(x) - size, Math.round(y) - size)
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
}

/* ---------------- Shells ---------------- */

/** Sparks still to spend this frame. */
let budget = 0

const spark = (ctx: Ctx, x: number, y: number, size: number) => {
  ctx.fillRect(Math.round(x) - (size >> 1), Math.round(y) - (size >> 1), size, size)
  skyStats.rects++
}

const centerX = (st: Stage, s: Shell) => st.w / 2 + s.x * (st.w / 2 - st.reach * 0.45)
const centerY = (st: Stage, s: Shell) => st.top + s.y * st.tall

/** A rocket climbing to (x, y), `k` of its way up, a tail of embers after it. */
const drawRocket = (ctx: Ctx, st: Stage, x: number, y: number, k: number, seed: number, color: ShellColor) => {
  const from = st.top + st.tall * 1.3
  const lean = (hash2(seed, 5, 12) - 0.5) * st.w * 0.12
  const at = (q: number) => {
    const up = 1 - (1 - q) * (1 - q)
    return { x: x + lean * (1 - up) + Math.sin(q * 9 + seed) * 1.2, y: from + (y - from) * up }
  }
  const tail = detail.lean ? 4 : 9
  ctx.fillStyle = INK.orange.dim
  for (let i = tail; i > 2; i--) {
    const q = k - i * 0.035
    if (q <= 0 || hash2(seed + i, Math.floor(k * 40), 9) < 0.3) continue
    const p = at(q)
    spark(ctx, p.x + (hash2(i, seed, 3) - 0.5) * 2, p.y, 1)
  }
  ctx.fillStyle = INK.gold.main
  for (let i = 2; i > 0; i--) {
    const p = at(Math.max(0, k - i * 0.03))
    spark(ctx, p.x, p.y, 1)
  }
  const p = at(k)
  ctx.fillStyle = INK[color].core
  spark(ctx, p.x, p.y, st.spark + 1)
}

/** How far out a burst's sparks have flown `age` s in (0 to 1): fast, then held by the air. */
const flown = (age: number, drag: number) => (age <= 0 ? 0 : 1 - Math.exp(-drag * age))

type Burst = { drag: number; fall: number; tail: number; gap: number }
const BURSTS: Record<BurstKind, Burst> = {
  peony: { drag: 3, fall: 8, tail: 5, gap: 0.045 },
  double: { drag: 2.9, fall: 8, tail: 5, gap: 0.045 },
  ring: { drag: 3, fall: 5, tail: 3, gap: 0.045 },
  willow: { drag: 2, fall: 13, tail: 10, gap: 0.085 },
  crackle: { drag: 3.4, fall: 9, tail: 3, gap: 0.045 },
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
/** Where spark `i` of `n` heads, in units of the reach, filled in place. */
const aim = { x: 0, y: 0, second: false }
const aimSpark = (s: Shell, i: number, n: number, seed: number) => {
  aim.second = false
  if (s.kind === 'ring') {
    const inner = Math.floor(n * 0.3)
    if (i >= inner) {
      const a = ((i - inner) / (n - inner)) * TAU
      const turn = (hash2(seed, 1, 5) - 0.5) * 1.1
      const x = Math.cos(a)
      const y = Math.sin(a) * 0.42
      aim.x = x * Math.cos(turn) - y * Math.sin(turn)
      aim.y = x * Math.sin(turn) + y * Math.cos(turn)
      return
    }
    // A little ball of sparks inside the ring.
    i = i * 3 + 1
    aim.second = true
  }
  // Even over a ball, seen from the front: a round shell with a depth to it.
  const z = 1 - (2 * (i + 0.5)) / (aim.second ? n * 0.9 : n)
  const r = Math.sqrt(Math.max(0, 1 - z * z)) * (0.9 + hash2(i, seed, 6) * 0.16)
  const a = i * GOLDEN + seed
  aim.x = Math.cos(a) * r
  aim.y = Math.sin(a) * r
  if (s.kind === 'double' && i % 3 === 0) {
    aim.second = true
    aim.x *= 0.52
    aim.y *= 0.52
  } else if (aim.second) {
    aim.x *= 0.4
    aim.y *= 0.4
  }
  if (s.kind === 'willow') aim.y = aim.y * 0.8 - 0.22
}

const drawBurst = (ctx: Ctx, st: Stage, s: Shell, kind: BurstKind, age: number, seed: number, share: number) => {
  const b = BURSTS[kind]
  const life = LIFE[kind]
  const p = age / life
  const n = Math.min(budget, Math.round(BURST_SPARKS[kind] * share))
  budget -= n
  skyStats.sparks += n
  const cx = centerX(st, s)
  const cy = centerY(st, s)
  const reach = st.reach * s.size
  const tails = detail.lean ? Math.min(1, b.tail) : b.tail
  // Embers first, the heads last: a pass per color, so the context hardly changes.
  for (let pass = tails; pass >= 0; pass--) {
    const then = age - pass * b.gap
    if (then < 0) continue
    const far = flown(then, b.drag) * reach
    const sag = b.fall * then * then * (kind === 'willow' ? 0.55 : 0.5)
    for (const second of s.second ? [false, true] : [false]) {
      const ink = INK[second ? s.second! : s.color]
      ctx.fillStyle = pass > (kind === 'willow' ? 3 : 2) ? ink.dim : pass > 0 ? (p > 0.55 ? ink.dim : ink.main) : p < 0.2 ? ink.core : p < 0.62 ? ink.main : ink.dim
      for (let i = 0; i < n; i++) {
        aimSpark(s, i, n, seed)
        if (aim.second !== second) continue
        // Dying, a spark goes in and out before it's gone.
        if (p > 0.55 && hash2(i + seed * 7, Math.floor(age * 13) + pass, 4) < (p - 0.55) / 0.42) continue
        const x = cx + aim.x * far
        const y = cy + aim.y * far + sag
        spark(ctx, x, y, st.spark + (pass === 0 && p < 0.34 ? 1 : 0))
      }
    }
  }
  if (age < 0.16) {
    // The burst itself: a small white star.
    const arm = Math.round(4 * (1 - age / 0.16)) + 1
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(Math.round(cx) - arm, Math.round(cy), arm * 2 + 1, 1)
    ctx.fillRect(Math.round(cx), Math.round(cy) - arm, 1, arm * 2 + 1)
    skyStats.rects += 2
  }
  // The crackle: its sparks pop into little crosses as they die.
  if (kind === 'crackle' && age > 0.5) {
    const far = flown(age, b.drag) * reach
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < n; i++) {
      if (hash2(i, Math.floor(age * 16), seed) > 0.16) continue
      aimSpark(s, i, n, seed)
      const x = Math.round(cx + aim.x * far)
      const y = Math.round(cy + aim.y * far + b.fall * age * age * 0.5)
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
      skyStats.rects += 2
    }
  }
}

/** A shell whose sparks draw something: they fly to their places, hold it, then let go. */
const drawFigure = (ctx: Ctx, st: Stage, s: Shell, dots: NonNullable<ReturnType<typeof figureOf>>, age: number, seed: number, share: number) => {
  const life = LIFE[s.kind]
  const p = age / life
  const step = figureStep(share)
  const n = Math.ceil(dots.length / step)
  if (budget < n) return
  budget -= n
  skyStats.sparks += n
  const cx = centerX(st, s)
  const cy = centerY(st, s)
  const reach = st.reach * s.size * 0.9
  const letGo = Math.max(0, age - life * 0.6)
  const size = reach > 24 ? st.spark + 1 : 1
  // The trails show only while the sparks fly out: then the shape stands alone.
  for (let pass = detail.lean || age > 0.7 ? 0 : 3; pass >= 0; pass--) {
    const then = age - pass * 0.045
    if (then < 0) continue
    const far = flown(then, 5) * reach * (1 + then * 0.025)
    let ink = ''
    for (let i = 0; i < dots.length; i += step) {
      const d = dots[i]!
      if (p > 0.6 && hash2(i + seed * 3, Math.floor(age * 13), 4) < (p - 0.6) / 0.38) continue
      const color = INK[d.color ?? s.color]
      const wink = pass === 0 && hash2(i, Math.floor(age * 7), seed) < 0.14
      const want = pass > 0 ? color.dim : p < 0.12 || wink ? color.core : p < 0.75 ? color.main : color.dim
      if (want !== ink) ctx.fillStyle = ink = want
      spark(ctx, cx + d.x * far, cy + d.y * far + letGo * letGo * (6 + hash2(i, seed, 8) * 9), pass === 0 ? size : st.spark)
    }
  }
}

const drawShell = (ctx: Ctx, st: Stage, { shell: s, age, seed }: Live, share: number) => {
  if (age < 0) return drawRocket(ctx, st, centerX(st, s), centerY(st, s), 1 + age / RISE, seed, s.color)
  skyStats.shells++
  drawGlow(ctx, s.color, centerX(st, s), centerY(st, s), st.reach * s.size, Math.min(0.85, lightOf(age)))
  const dots = figureOf(s.kind, isDense(s, holds.dense))
  if (dots) drawFigure(ctx, st, s, dots, age, seed, share)
  else drawBurst(ctx, st, s, s.kind as BurstKind, age, seed, share)
}

/** Motion reduced: a shell stands open, still, coming and going slowly. */
const STILL = { open: 0.62, fade: 0.7 } as const

const drawStillShell = (ctx: Ctx, st: Stage, l: Live, share: number) => {
  const { shell: s, seed } = l
  const span = RISE + LIFE[s.kind]
  const at = l.age + RISE
  const alpha = Math.min(1, at / STILL.fade, (span - at) / STILL.fade)
  if (alpha <= 0) return
  skyStats.shells++
  ctx.globalAlpha = alpha * 0.9
  const dots = figureOf(s.kind, isDense(s, holds.dense))
  if (dots) drawFigure(ctx, st, s, dots, STILL.open, seed, share)
  else drawBurst(ctx, st, s, s.kind as BurstKind, STILL.open, seed, share)
  ctx.globalAlpha = 1
}

/* ---------------- The year ---------------- */

/** How long a digit's sparks take from their burst to their places (s). */
const FLIGHT = 1.15

const drawYear = (ctx: Ctx, st: Stage, t: number, time: number, still: boolean) => {
  const { fall, digits, length } = NEW_YEAR.show
  const dots = yearDots()
  const { cell } = st
  const size = cell >= 8 ? 5 : cell >= 5 ? 3 : cell >= 3 ? 2 : 1
  const wide = st.w - st.left * 2
  if (still) {
    // Motion reduced: the year stands all through the show, coming and going slowly.
    ctx.globalAlpha = Math.min(1, Math.max(0, t) / 1.5, Math.max(0, length - 2 - t) / 1.5)
    if (ctx.globalAlpha <= 0) return void (ctx.globalAlpha = 1)
  } else if (t < digits - RISE || t > fall + 3) return
  const x0 = st.left + cell / 2
  const y0 = st.yearTop + cell / 2
  // The rockets, one a digit.
  if (!still && t < digitAt(DIGIT_COLORS.length - 1)) {
    for (const [d, color] of DIGIT_COLORS.entries()) {
      const age = t - digitAt(d)
      if (age >= -RISE && age < 0) drawRocket(ctx, st, digitX(st, d), y0 + (DIGIT.h / 2) * cell, 1 + age / RISE, d + 60, color)
    }
  }
  if (!still)
    for (const [d, color] of DIGIT_COLORS.entries()) {
      const age = t - digitAt(d)
      if (age >= 0) drawGlow(ctx, age < 1.6 ? color : 'gold', digitX(st, d), y0 + (DIGIT.h / 2) * cell, cell * 8, Math.max(lightOf(age) * 0.8, (detail.lean ? 0 : 0.3) * (1 - smooth((t - fall) / 1.5))))
    }
  /** The gleam that runs across the number now and then. */
  const gleam = still ? -99 : ((time * 1.1) % 3.2) * wide - 12
  const passes = detail.safe > 0 ? 1 : 2
  for (let pass = passes - 1; pass >= 0; pass--) {
    let ink = ''
    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i]!
      const age = still ? 9 : t - digitAt(dot.digit)
      if (age < 0) continue
      const k = Math.min(1, age / FLIGHT)
      const out = 1 - (1 - k) ** 3
      const hx = x0 + dot.col * cell
      const hy = y0 + dot.row * cell
      let x = hx
      let y = hy
      if (k < 1) {
        x = mix(digitX(st, dot.digit), hx, out) + Math.sin(k * Math.PI) * (hash2(i, 2, 61) - 0.5) * cell * 5
        y = mix(y0 + (DIGIT.h / 2) * cell, hy, out) - Math.sin(k * Math.PI) * cell * (0.5 + hash2(i, 3, 61) * 2)
      }
      // Let go: each spark falls on a beat of its own, burning out.
      const drop = still ? 0 : t - fall - hash2(i, 4, 61) * 1.1
      if (drop > 0) {
        if (drop > 1.7 || hash2(i, Math.floor(t * 14), 5) < drop / 1.7) continue
        x += (hash2(i, 5, 61) - 0.5) * drop * cell * 2.4
        y += drop * drop * 22
      }
      const color = INK[k < 0.85 ? DIGIT_COLORS[dot.digit]! : 'gold']
      if (pass === 1) {
        // Its halo, a flat square under it: the strokes read as one line of fire.
        if (k < 1 || drop > 0) continue
        if (ink !== 'halo') {
          ink = 'halo'
          ctx.fillStyle = '#c8501c'
        }
        ctx.fillRect(Math.round(x) - (cell >> 1) - 0, Math.round(y) - (cell >> 1), cell, cell)
        skyStats.rects++
        continue
      }
      const wink = !still && hash2(i, Math.floor(time * 6 + hash2(i, 6, 61) * 6), 62) < 0.1
      const shine = Math.abs(hx + dot.row * cell * 0.4 - st.left - gleam) < cell * 1.6
      const want = wink || shine || k < 0.5 ? color.core : drop > 0 ? color.dim : color.main
      if (want !== ink) ctx.fillStyle = ink = want
      spark(ctx, x, y, drop > 0 ? Math.min(2, size) : size)
      if (wink && size > 1 && drop <= 0) {
        const px = Math.round(x)
        const py = Math.round(y)
        ctx.fillRect(px - size, py, size * 2 + 1, 1)
        ctx.fillRect(px, py - size, 1, size * 2 + 1)
        skyStats.rects += 2
      }
    }
  }
  skyStats.sparks += dots.length
  budget = Math.max(0, budget - dots.length)
  ctx.globalAlpha = 1
}

const digitX = (st: Stage, d: number) => st.left + (d * (DIGIT.w + DIGIT.gap) + DIGIT.w / 2) * st.cell

/* ---------------- The frame ---------------- */

/**
 * Draws the frame's night and fireworks over the world (after `stepSky`), in
 * the stage laid out for the view. `deep`: the strength of the sky's own dark,
 * less where people walk under it. `still`: motion reduced.
 */
export const drawSky = (ctx: Ctx, st: Stage, f: ShowFrame, time: number, still: boolean, deep = 1) => {
  skyStats.sparks = skyStats.rects = skyStats.shells = 0
  drawNight(ctx, st, time, deep, still)
  if (f.phase === 'off') return
  measure(st.spark === 2)
  const { share } = holds
  const year = f.phase === 'show'
  // The year's sparks come off the budget before the shells spend it, and it's drawn over them.
  budget = Math.max(0, holds.cap - (year ? (still ? yearDots().length : yearSparks(f.t)) : 0))
  for (let i = 0; i < liveCount; i++) {
    const l = live[i]!
    if (!still) drawShell(ctx, st, l, share)
    // Still, the shells keep off the year's place and never crowd: one in two.
    else if (l.seed % 2 === 0 && Math.abs(l.shell.x) > 0.3) drawStillShell(ctx, st, l, share)
  }
  if (year) drawYear(ctx, st, f.t, time, still)
}

/**
 * The night and the shells' light on what stands on a canvas of its own
 * (the lobby's cast): laid only over the pixels already drawn there.
 */
export const lightCast = (ctx: Ctx, w: number, h: number) => {
  const { night, glow, r, g, b } = skyLight
  if (night <= 0) return
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = 0.36 * night
  ctx.fillStyle = '#141a52'
  ctx.fillRect(0, 0, w, h)
  if (glow > 0.02) {
    ctx.globalAlpha = glow * 0.42 * night
    ctx.fillStyle = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`
    ctx.fillRect(0, 0, w, h)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
