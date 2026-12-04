import { blitEllipse, blitRing, context2d, createCanvas, type PixelSprite } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { ICE_BURN, type LegendaryMove7Id } from '../game/legendaryMoves7'
import type { Attack, Game } from '../game/types'
import { medallion } from './legendaryArt'
import { clamp01, fadeOut, px } from './legendaryFx'
import { detail } from './quality'

type Ctx = CanvasRenderingContext2D

/**
 * The seventh batch of legendary moves on screen (`game/legendaryMoves7.ts`)
 * and its icon: Kyurem's Ice Burn, the cold gathering on it, the cone of
 * freezing fire it breathes and the ground left burning cold.
 */

/** Ice Burn's fire, from its white heart out to the deep blue of its edge. */
const COLD = ['#ffffff', '#d8f4ff', '#88d0f8', '#3890e0', '#1c4ca8'] as const

type Px = (x: number, y: number, color: string, w?: number, h?: number) => void

const paint = (w: number, h: number, fn: (dot: Px) => void) => {
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  fn((x, y, color, pw = 1, ph = 1) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, pw, ph)
  })
  return canvas
}

export const LEGENDARY_ICONS_7: Record<LegendaryMove7Id, () => PixelSprite> = {
  // A blue flame with a white heart, an ice shard at its foot.
  iceBurn: () =>
    medallion(paint(11, 11, (dot) => {
      const rows = ['.....3.....', '....33.....', '....343....', '...3343....', '..33243.3..', '..3422433..', '.34221243..', '.34211243..', '.33422433..', '..334433...', '...5555....']
      const colors: Record<string, string> = { 1: COLD[0], 2: COLD[1], 4: COLD[2], 3: COLD[3], 5: '#e8f8ff' }
      rows.forEach((row, y) => [...row].forEach((c, x) => colors[c] && dot(x, y, colors[c]!)))
    }), '#0c1c40'),
}

/* ---------------- On screen ---------------- */

/** The cold gathering: motes of frost drawn in to Kyurem's mouth and a ring closing on it. */
const drawCharge = (ctx: Ctx, a: Attack, t: number) => {
  const k = clamp01(a.age / Math.max(0.01, a.ttl))
  const r = a.shape.kind === 'circle' ? a.shape.r : 26
  blitRing(ctx, Math.max(3, Math.round(r * (1 - k))), 1, k > 0.6 ? COLD[0] : COLD[2], a.x, a.y)
  const motes = detail.lean ? 6 : 12
  for (let i = 0; i < motes; i++) {
    const ang = hash2(a.id, i, 1) * Math.PI * 2 + t * 2
    const d = r * 1.3 * (1 - ((k + hash2(a.id, i, 2)) % 1))
    px(ctx, a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d * 0.8, i % 3 === 0 ? COLD[0] : COLD[1])
  }
}

/**
 * The breath: a cone of freezing fire from Kyurem along `memo` (its angle),
 * `tier` px long: rows of flame across the cone, white at its heart and blue
 * at its edges, licking as they roll out and thinning as it burns down.
 */
const drawBreath = (ctx: Ctx, a: Attack, t: number) => {
  const dx = Math.cos(a.memo)
  const dy = Math.sin(a.memo)
  const length = a.tier
  // The cone rolls out over its first moments, then burns down from its root.
  const out = clamp01(a.age / (ICE_BURN.segments * ICE_BURN.roll + 0.05))
  const fade = fadeOut(a, 0.28)
  const scale = length / ICE_BURN.reach
  const step = detail.lean ? 5 : 3
  for (let along = 12; along < length * out; along += step) {
    const share = along / length
    const half = (ICE_BURN.near + (ICE_BURN.far - ICE_BURN.near) * share) * scale * (0.55 + 0.45 * fade)
    // Burning down: the root goes first.
    if (share < (1 - fade) * 0.8) continue
    const cx = a.x + dx * along
    const cy = a.y + dy * along
    const lick = Math.sin(t * 22 + along * 0.35 + a.id) * 2
    for (let across = -half; across <= half; across += step) {
      const edge = Math.abs(across) / Math.max(1, half)
      const flick = hash2(Math.floor(along / step), Math.floor(across / step) + Math.floor(t * 14), a.id & 7)
      if (edge > 0.75 && flick < 0.45) continue
      const tone = edge < 0.22 ? 0 : edge < 0.45 ? 1 : edge < 0.7 ? 2 : flick < 0.7 ? 3 : 4
      ctx.globalAlpha = fade * (tone >= 3 ? 0.8 : 0.95)
      px(ctx, cx - dy * across + dx * lick * edge, cy + dx * across + dy * lick * edge, COLD[tone]!, step, step)
    }
  }
  // Embers of ice thrown off its edges.
  ctx.globalAlpha = fade
  for (let i = 0; i < (detail.lean ? 5 : 10); i++) {
    const along = 20 + hash2(a.id, i, 3) * length * out
    const side = (hash2(a.id, i, 4) - 0.5) * 2
    const half = (ICE_BURN.near + (ICE_BURN.far - ICE_BURN.near) * (along / length)) * scale
    const rise = ((t * 1.4 + hash2(a.id, i, 5)) % 1) * 10
    px(ctx, a.x + dx * along - dy * side * (half + 3), a.y + dy * along + dx * side * (half + 3) - rise, i % 2 === 0 ? COLD[0] : COLD[1])
  }
  ctx.globalAlpha = 1
}

/** Ground burning cold: a patch of frost with low blue flames flickering over it. */
const drawPatch = (ctx: Ctx, a: Attack, t: number) => {
  const r = a.shape.kind === 'circle' ? a.shape.r : 14
  const fade = Math.min(clamp01(a.age / 0.15), fadeOut(a, 0.5))
  ctx.globalAlpha = fade * 0.55
  blitEllipse(ctx, Math.round(r), Math.max(2, Math.round(r * 0.55)), '#bfe4f8', a.x, a.y)
  ctx.globalAlpha = fade * 0.8
  blitEllipse(ctx, Math.round(r * 0.7), Math.max(1, Math.round(r * 0.36)), '#eefaff', a.x, a.y)
  ctx.globalAlpha = fade
  const flames = detail.lean ? 3 : 6
  for (let i = 0; i < flames; i++) {
    const fx = a.x + (hash2(a.id, i, 1) - 0.5) * r * 1.5
    const fy = a.y + (hash2(a.id, i, 2) - 0.5) * r * 0.7
    const h = 3 + Math.round(((Math.sin(t * 9 + i * 2.1 + a.id) + 1) / 2) * 5)
    px(ctx, fx - 1, fy - h + 2, COLD[3], 3, h - 1)
    px(ctx, fx, fy - h, COLD[2], 1, h)
    px(ctx, fx, fy - 2, COLD[0], 1, 2)
  }
  ctx.globalAlpha = 1
}

/** Ground layer: the patches Ice Burn leaves. */
export const drawLegendary7Ground = (ctx: Ctx, g: Game, t: number) => {
  for (const a of g.attacks) if (a.age >= 0 && a.visual === 'iceBurnPatch') drawPatch(ctx, a, t)
}

/** Air layer (over the Pokémon): the cold gathering and the breath, which draws even when its start is off screen. */
export const drawLegendary7Air = (ctx: Ctx, g: Game, t: number, visible: (x: number, y: number, m?: number) => boolean) => {
  for (const a of g.attacks) {
    if (a.age < 0) continue
    if (a.visual === 'iceBurnBreath') drawBreath(ctx, a, t)
    else if (a.visual === 'iceBurnCharge' && visible(a.x, a.y, 60)) drawCharge(ctx, a, t)
  }
}
