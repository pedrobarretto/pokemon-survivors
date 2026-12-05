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
 * screen, so walking moves through the snow. A lean frame draws half.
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

/** One flake per this many px² of view under a fine snow (the lobby's snow is one per 1500). */
const FLAKE_AREA = 1100

const wrap = (v: number, span: number) => ((v % span) + span) % span

/**
 * The snow in the air over a `w` × `h` view (view px), camera at (`camX`,
 * `camY`): `share` thickens it with the days. Nothing under a clear sky.
 */
export const drawSnowfall = (ctx: Ctx, w: number, h: number, camX: number, camY: number, time: number, share: number) => {
  const { fall, wind, drift } = winterAir
  if (fall <= 0.02) return
  const lean = (detail.lean ? 0.5 : 1) * safeShare(detail.safe)
  const count = Math.round(((w * h) / FLAKE_AREA) * share * fall * lean)
  const spanY = h + 12
  const spanX = w + 24
  // A hard wind stretches the flakes into streaks.
  const streak = Math.abs(wind) > 0.6 && fall > 1.4
  // Three passes, a fill style each: the shade under the near flakes (so they read over the white ground too), the far flakes, the near ones.
  for (const pass of [0, 1, 2] as const) {
    const big = pass !== 1
    ctx.fillStyle = pass === 0 ? 'rgba(120,146,190,0.55)' : big ? '#ffffff' : '#e4f0fb'
    for (let i = 0; i < count; i++) {
      if (hash2(i, 2, 1291) < 0.4 !== big) continue
      const near = big ? 1 : 0.6
      const speed = ((big ? 15 : 9) + hash2(i, 1, 1291) * 10) * (1 + (fall - 1) * 0.5)
      const y = Math.round(wrap(hash2(i, 3, 1291) * spanY + time * speed - camY * near, spanY) - 6)
      const sway = Math.sin(time * (0.5 + hash2(i, 5, 1291)) + i) * 4
      const x = Math.round(wrap(hash2(i, 4, 1291) * spanX + drift * (0.7 + hash2(i, 6, 1291) * 0.6) * near + sway - camX * near, spanX) - 12)
      if (pass === 0) ctx.fillRect(x + 1, y + (streak ? 1 : 2), streak ? 3 : 2, 1)
      else if (streak) {
        ctx.fillRect(x, y, big ? 3 : 2, 1)
        if (big) ctx.fillRect(x + (wind > 0 ? 2 : -1), y + 1, 2, 1)
      } else if (big) ctx.fillRect(x, y, 2, 2)
      else ctx.fillRect(x, y, 1, 1)
    }
  }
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

/** One spot in this many px² of thick snow may glint, and how long a glint's cycle runs (s). */
const GLINT_CELL = 22
const GLINT_CYCLE = 5.2

/**
 * The lying snow catching the light: glints that come and go where it lies
 * thick (`mask`), a few under a falling snow and many under a clear sky.
 * Under everyone; `warm` by night, when it's the lamps and the moon they catch.
 */
export const drawSnowGlints = (ctx: Ctx, mask: SnowMask, camX: number, camY: number, w: number, h: number, time: number, night: boolean) => {
  if (detail.lean) return
  const share = winterAir.fall <= 0.02 ? 0.5 : winterAir.fall < 1.4 ? 0.16 : 0
  if (share <= 0) return
  ctx.fillStyle = night ? '#fff6dc' : '#ffffff'
  const x0 = Math.max(0, Math.floor(camX / GLINT_CELL))
  const y0 = Math.max(0, Math.floor(camY / GLINT_CELL))
  const x1 = Math.min(Math.ceil(mask.w / GLINT_CELL), Math.ceil((camX + w) / GLINT_CELL))
  const y1 = Math.min(Math.ceil(mask.h / GLINT_CELL), Math.ceil((camY + h) / GLINT_CELL))
  for (let cy = y0; cy < y1; cy++) {
    for (let cx = x0; cx < x1; cx++) {
      if (hash2(cx, cy, 1293) > share) continue
      const phase = (time / GLINT_CYCLE + hash2(cx, cy, 1294)) % 1
      if (phase > 0.09) continue
      const x = cx * GLINT_CELL + Math.floor(hash2(cx, cy, 1295) * GLINT_CELL)
      const y = cy * GLINT_CELL + Math.floor(hash2(cx, cy, 1296) * GLINT_CELL)
      if (x >= mask.w || y >= mask.h || mask.on[y * mask.w + x] !== 1) continue
      const sx = x - Math.round(camX)
      const sy = y - Math.round(camY)
      ctx.fillRect(sx, sy, 1, 1)
      // At its brightest, a little cross.
      if (phase > 0.03 && phase < 0.06) {
        ctx.fillRect(sx - 1, sy, 3, 1)
        ctx.fillRect(sx, sy - 1, 1, 3)
      }
    }
  }
}
