import { blitCentered } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { SPARKLE } from './art'

type Ctx = CanvasRenderingContext2D

const SPARKLE_BURST = 0.9
const TWINKLE_PERIOD = 0.8

/**
 * The shiny star burst (eight stars flying out for `SPARKLE_BURST` seconds),
 * followed by a twinkle at a random spot on the body every `TWINKLE_PERIOD`.
 * `since` is seconds since the entrance; `size` is the body size in px.
 * Shared sprites only: no canvas per frame or per body.
 */
export const drawSparkles = (ctx: Ctx, x: number, cy: number, size: number, since: number, seed: number) => {
  if (since < 0) return
  const stars = SPARKLE()
  if (since < SPARKLE_BURST) {
    const k = since / SPARKLE_BURST
    const r = 4 + (1 - (1 - k) ** 2) * (size * 0.7 + 10)
    const big = k < 0.2 ? 1 : k < 0.7 ? 2 : k < 0.85 ? 1 : 0
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + k * 0.6
      blitCentered(ctx, stars[i % 2 ? Math.max(0, big - 1) : big]!, x + Math.cos(a) * r, cy + Math.sin(a) * r)
    }
    return
  }
  const cycle = Math.floor(since / TWINKLE_PERIOD)
  const phase = since / TWINKLE_PERIOD - cycle
  if (phase > 0.4) return
  const frame = phase < 0.08 || phase > 0.32 ? 0 : phase < 0.14 || phase > 0.26 ? 1 : 2
  const ox = (hash2(seed, cycle, 1) - 0.5) * size
  const oy = (hash2(seed, cycle, 2) - 0.5) * size
  blitCentered(ctx, stars[frame]!, x + ox, cy + oy)
}
