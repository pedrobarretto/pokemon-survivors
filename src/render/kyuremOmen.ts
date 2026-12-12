import { hash2 } from '../engine/rng'
import { detail } from './quality'

type Ctx = CanvasRenderingContext2D

/** The omen's dusk, multiplied over the meadow: the snow turns a cold blue-grey rather than just darker. */
const DUSK = '#b4c0dc'

/**
 * The old cold's omen over the lobby's meadow, from the event's second week
 * on (`secondWeekOpen`, `Winter.omen`): the sky a shade darker, heavier at
 * the top of the view, and a blizzard driving across it, with a sheet of
 * white sweeping by now and then. It only says the weather turned: no name
 * and no shape of what brings it. `night`: the Christmas Night has its own
 * dusk, so only the storm is added. A pure function of the clock, in whole
 * pixels; a lean frame draws half the flakes and no gusts.
 */
export const drawColdOmen = (ctx: Ctx, w: number, h: number, time: number, night: boolean) => {
  if (!night) {
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = DUSK
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
  }
  // The dark weighs on the top of the view, in bands that thin out downward.
  const band = Math.round(h * 0.34)
  for (let y = 0; y < band; y += 2) {
    ctx.fillStyle = `rgba(14,24,56,${(0.3 * (1 - y / band)).toFixed(2)})`
    ctx.fillRect(0, y, w, 2)
  }
  // Snow driven sideways, each flake a short streak along the wind.
  const n = Math.round((w * h) / (detail.lean ? 2600 : 1300))
  for (let i = 0; i < n; i++) {
    const speed = 120 + hash2(i, 3, 1219) * 110
    const x = Math.round(((hash2(i, 1, 1219) * (w + 24) + time * speed) % (w + 24)) - 12)
    const y = Math.round(((hash2(i, 2, 1219) * (h + 12) + time * speed * 0.4 + Math.sin(time * 2 + i) * 3) % (h + 12)) - 6)
    ctx.fillStyle = i % 4 === 0 ? '#ffffff' : '#dcecf8'
    ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, 1)
  }
  if (detail.lean) return
  const beat = Math.floor(time / 6.5)
  const since = (time - beat * 6.5) / 1.6
  if (since >= 1 || hash2(beat, 1, 1220) > 0.7) return
  const gx = Math.round(-90 + since * (w + 180))
  for (let y = 0; y < h; y += 3) {
    const lean = Math.round(Math.sin(y / 19 + beat) * 12)
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(gx + lean, y, 52, 1)
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.fillRect(gx + lean + 34, y, 12, 1)
  }
}
