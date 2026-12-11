import { hash2 } from '../engine/rng'
import type { WinterSky } from '../realm/natalWeather'
import { detail, safeShare } from './quality'
import type { SnowMask } from './realmNatalSnowMask'

/**
 * What the sky does over the Poké Realm's town under Natal 2026's winter
 * (`realm/natalWeather.ts` says which sky is up): a fine snow drifting down,
 * a heavy one driven by the wind with streaks of powder racing over the
 * ground, or a clear sky, when nothing falls and the lying snow glitters
 * instead. Every flake is a pure function of the clock and of the wind's
 * drift (one number stepped a frame), tied to the ground rather than to the
 * screen, so walking moves through the snow. A lean frame draws half the
 * flakes, without their shade.
 */

type Ctx = CanvasRenderingContext2D

/** The air over the town this frame: the sky, how thick the snow falls (0 none, 1 a fine snow), the wind (-1 west to 1 east) and how far it has carried the flakes (px). */
export const winterAir: { sky: WinterSky; fall: number; wind: number; drift: number } = { sky: 'fine', fall: 1, wind: 0, drift: 0 }

/** How fast a full wind carries the flakes sideways (px/s). */
const WIND_PX = 46

/** Steps the wind's drift by a frame. */
export const stepAir = (sky: WinterSky, fall: number, wind: number, dt: number) => {
  winterAir.sky = sky
  winterAir.fall = fall
  winterAir.wind = wind
  winterAir.drift += wind * WIND_PX * Math.min(dt, 0.1)
}

/** One flake per this many px² of view under a fine snow (the lobby's snow is one per 1500), and the most a frame ever draws. */
const FLAKE_AREA = 1200
const MAX_FLAKES = 900

const wrap = (v: number, span: number) => ((v % span) + span) % span

/**
 * What never changes about each flake, rolled once: where it starts (a share
 * of the view either way), how fast it falls, how far the wind carries it,
 * its sway's pace and phase, and whether it's a near one (drawn bigger, over
 * its shade).
 */
const FLAKES = (() => {
  const startX = new Float32Array(MAX_FLAKES)
  const startY = new Float32Array(MAX_FLAKES)
  const speed = new Float32Array(MAX_FLAKES)
  const carry = new Float32Array(MAX_FLAKES)
  const pace = new Float32Array(MAX_FLAKES)
  const phase = new Float32Array(MAX_FLAKES)
  const near = new Uint8Array(MAX_FLAKES)
  for (let i = 0; i < MAX_FLAKES; i++) {
    near[i] = hash2(i, 2, 1291) < 0.4 ? 1 : 0
    startX[i] = hash2(i, 4, 1291)
    startY[i] = hash2(i, 3, 1291)
    speed[i] = (near[i] ? 15 : 9) + hash2(i, 1, 1291) * 10
    carry[i] = (0.7 + hash2(i, 6, 1291) * 0.6) * (near[i] ? 1 : 0.6)
    pace[i] = 0.25 + hash2(i, 5, 1291) * 0.5
    phase[i] = hash2(i, 7, 1291) * 2
  }
  return { startX, startY, speed, carry, pace, phase, near }
})()

/** Where each flake is this frame (view px), worked out once for the three passes that draw it. */
const flakeX = new Int16Array(MAX_FLAKES)
const flakeY = new Int16Array(MAX_FLAKES)

/**
 * The snow in the air over a `w` × `h` view (view px), camera at (`camX`,
 * `camY`): `share` thickens it with the days. Nothing under a clear sky. A
 * flake costs a handful of multiplications a frame, and each pass is one
 * path filled once.
 */
export const drawSnowfall = (ctx: Ctx, w: number, h: number, camX: number, camY: number, time: number, share: number) => {
  const { fall, wind, drift } = winterAir
  if (fall <= 0.02) return
  const lean = (detail.lean ? 0.5 : 1) * safeShare(detail.safe)
  const count = Math.min(MAX_FLAKES, Math.round(((w * h) / FLAKE_AREA) * share * fall * lean))
  const spanY = h + 12
  const spanX = w + 24
  const quick = 1 + (fall - 1) * 0.5
  const F = FLAKES
  for (let i = 0; i < count; i++) {
    const depth = F.near[i] ? 1 : 0.6
    // A sway of 4 px either way, on a triangle wave: no sine per flake.
    const sway = Math.abs(((time * F.pace[i]! + F.phase[i]!) % 2) - 1) * 8 - 4
    flakeY[i] = Math.round(wrap(F.startY[i]! * spanY + time * F.speed[i]! * quick - camY * depth, spanY) - 6)
    flakeX[i] = Math.round(wrap(F.startX[i]! * spanX + drift * F.carry[i]! + sway - camX * depth, spanX) - 12)
  }
  // A hard wind stretches the flakes into streaks.
  const streak = Math.abs(wind) > 0.6 && fall > 1.4
  const tail = wind > 0 ? 2 : -1
  // Three passes, a path each: the shade under the near flakes (so they read over the white ground too), the far flakes, the near ones.
  ctx.fillStyle = 'rgba(120,146,190,0.55)'
  ctx.beginPath()
  if (!detail.lean) for (let i = 0; i < count; i++) if (F.near[i]) ctx.rect(flakeX[i]! + 1, flakeY[i]! + (streak ? 1 : 2), streak ? 3 : 2, 1)
  ctx.fill()
  ctx.fillStyle = '#e4f0fb'
  ctx.beginPath()
  for (let i = 0; i < count; i++) if (!F.near[i]) ctx.rect(flakeX[i]!, flakeY[i]!, streak ? 2 : 1, 1)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    if (!F.near[i]) continue
    if (streak) {
      ctx.rect(flakeX[i]!, flakeY[i]!, 3, 1)
      ctx.rect(flakeX[i]! + tail, flakeY[i]! + 1, 2, 1)
    } else ctx.rect(flakeX[i]!, flakeY[i]!, 2, 2)
  }
  ctx.fill()
}

/**
 * Powder the wind drives over the ground under a heavy snow: pale streaks
 * racing across the view, each on its own row and pace, and a thin white in
 * the air. Over everyone, under the night.
 */
export const drawGroundDrift = (ctx: Ctx, w: number, h: number, camX: number, camY: number, time: number) => {
  const { fall, wind, drift } = winterAir
  const hard = Math.min(1, Math.max(0, (fall - 1.2) / 1.2)) * Math.min(1, Math.abs(wind) * 1.4)
  if (hard <= 0.05) return
  ctx.fillStyle = `rgba(236,243,252,${(0.16 * hard).toFixed(3)})`
  ctx.fillRect(0, 0, w, h)
  if (detail.lean) return
  const rows = Math.round(10 * hard * safeShare(detail.safe))
  const span = w + 260
  // Each streak white over a line of shade: it reads on the stones and on the snow alike.
  for (const shade of [true, false]) {
    ctx.fillStyle = shade ? 'rgba(132,156,196,0.45)' : 'rgba(255,255,255,0.7)'
    for (let i = 0; i < rows; i++) {
      const long = 26 + Math.round(hash2(i, 2, 1292) * 44)
      const x = Math.round(wrap(hash2(i, 3, 1292) * span + drift * (2.2 + hash2(i, 1, 1292)) - camX, span) - 130)
      const y = Math.round(wrap(hash2(i, 4, 1292) * (h + 40) + Math.sin(time * 0.8 + i) * 5 - camY, h + 40) - 20) + (shade ? 1 : 0)
      ctx.fillRect(x, y, long, 1)
      ctx.fillRect(x + (wind > 0 ? 8 : -4), y + 1, Math.round(long * 0.55), 1)
    }
  }
}

/** The lying snow is cut into cells this wide (px), a glint to a cell at most, and how long a glint's cycle runs (s). */
const GLINT_CELL = 22
const GLINT_CYCLE = 5.2

/** A mask's cells that can glint, rolled once: where each glints (a pixel of thick snow), its beat in the cycle and how rarely it's picked (0 to 1). */
type Glints = { cols: number; rows: number; x: Int16Array; y: Int16Array; beat: Float32Array; rare: Float32Array }
const glintCache = new WeakMap<SnowMask, Glints>()
const glintsOf = (mask: SnowMask): Glints => {
  let g = glintCache.get(mask)
  if (g) return g
  const cols = Math.ceil(mask.w / GLINT_CELL)
  const rows = Math.ceil(mask.h / GLINT_CELL)
  g = { cols, rows, x: new Int16Array(cols * rows), y: new Int16Array(cols * rows), beat: new Float32Array(cols * rows), rare: new Float32Array(cols * rows) }
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const i = cy * cols + cx
      const x = cx * GLINT_CELL + Math.floor(hash2(cx, cy, 1295) * GLINT_CELL)
      const y = cy * GLINT_CELL + Math.floor(hash2(cx, cy, 1296) * GLINT_CELL)
      g.x[i] = x
      g.y[i] = y
      g.beat[i] = hash2(cx, cy, 1294)
      // A cell whose spot isn't on thick snow never glints.
      g.rare[i] = x < mask.w && y < mask.h && mask.on[y * mask.w + x] === 1 ? hash2(cx, cy, 1293) : 2
    }
  }
  glintCache.set(mask, g)
  return g
}

/**
 * The lying snow catching the light: glints that come and go where it lies
 * thick (`mask`), a few under a falling snow and many under a clear sky.
 * Under everyone; warm by night, when it's the lamps and the moon they catch.
 */
export const drawSnowGlints = (ctx: Ctx, mask: SnowMask, camX: number, camY: number, w: number, h: number, time: number, night: boolean) => {
  if (detail.lean) return
  const share = winterAir.fall <= 0.02 ? 0.5 : winterAir.fall < 1.4 ? 0.16 : 0
  if (share <= 0) return
  const g = glintsOf(mask)
  ctx.fillStyle = night ? '#fff6dc' : '#ffffff'
  const x0 = Math.max(0, Math.floor(camX / GLINT_CELL))
  const y0 = Math.max(0, Math.floor(camY / GLINT_CELL))
  const x1 = Math.min(g.cols, Math.ceil((camX + w) / GLINT_CELL))
  const y1 = Math.min(g.rows, Math.ceil((camY + h) / GLINT_CELL))
  const turn = time / GLINT_CYCLE
  for (let cy = y0; cy < y1; cy++) {
    for (let cx = x0; cx < x1; cx++) {
      const i = cy * g.cols + cx
      if (g.rare[i]! > share) continue
      const phase = (turn + g.beat[i]!) % 1
      if (phase > 0.09) continue
      const sx = g.x[i]! - Math.round(camX)
      const sy = g.y[i]! - Math.round(camY)
      ctx.fillRect(sx, sy, 1, 1)
      // At its brightest, a little cross.
      if (phase > 0.03 && phase < 0.06) {
        ctx.fillRect(sx - 1, sy, 3, 1)
        ctx.fillRect(sx, sy - 1, 1, 3)
      }
    }
  }
}
