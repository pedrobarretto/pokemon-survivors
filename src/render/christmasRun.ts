import { CHRISTMAS_RUN } from '../data/christmasRun'
import { roomOf } from '../game/room'
import type { Game } from '../game/types'
import { drawAurora, drawChristmasNight, drawFlurry, drawNightLantern, drawPresentGlow, presentDrop } from './christmasRunArt'

/**
 * What a Christmas run (`game/christmasRun.ts`) draws over the open map: the
 * Nevasca de presentes' driven snow and the Christmas Night's aurora. The
 * ground's snow is baked into its chunks (`runSnow`, `render/world.ts`).
 * Rooms (a rift, a place, a raid) keep their own sky.
 */

type Ctx = CanvasRenderingContext2D

/** Seconds the Nevasca's snow takes to thicken and to thin out. */
const FLURRY_FADE = 1.5

/** How thick the Nevasca's snow is right now, 0..1: a few flakes with its warning, whole while it blows, thinning as it ends. */
export const flurryShare = (g: Game) => {
  const c = g.christmas
  if (!c) return 0
  const F = CHRISTMAS_RUN.flurry
  const f = c.flurry
  if (f.until <= 0) return f.warned ? 0.25 : 0
  const since = g.time - (f.until - F.lasts)
  return Math.max(0.25, Math.min(1, since / FLURRY_FADE, (f.until - g.time) / FLURRY_FADE + 0.25))
}

/** A Christmas run's sky over a view whose top-left is (camX, camY), in view px: the aurora on the Christmas Night, then the Nevasca. */
export const drawChristmasSky = (ctx: Ctx, g: Game, camX: number, camY: number, t: number) => {
  const c = g.christmas
  if (!c || roomOf(g)) return
  const { w, h } = g.view
  if (c.night) {
    drawChristmasNight(ctx, w, h)
    drawAurora(ctx, w, h, t, camX, camY)
    // Lights in the night: every Pokémon of the team carries one, and the presents glow.
    ctx.globalCompositeOperation = 'lighter'
    for (const p of g.players) if (!p.gone) drawNightLantern(ctx, p.x - camX, p.y - 8 - camY)
    for (const k of g.pickups) {
      // One still falling from the sky lights up as it lands.
      if (k.kind !== 'present' || (k.sky && presentDrop(k.age, k.attracted) > 0)) continue
      const x = k.x - camX
      const y = k.y - camY
      if (x > -12 && y > -12 && x < w + 12 && y < h + 12) drawPresentGlow(ctx, x, y)
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  drawFlurry(ctx, w, h, t, flurryShare(g))
}
