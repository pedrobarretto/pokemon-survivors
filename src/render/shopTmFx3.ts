import { blitPacked, ellipse, ring, type PixelSprite } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { ENERGY_BALL, type ShopTmMove3Id } from '../game/shopTmMoves3'
import type { Attack, Game } from '../game/types'
import { px, sprite } from './shopTmFx'

/**
 * Art of the shop-exclusive TMs' third batch (`game/shopTmMoves3.ts`): Shadow
 * Ball's wobbling dark orb and the wisps it sheds, Energy Ball's green orb and
 * the ring of light it bursts into, and Clear Smog's lingering cloud, plus
 * their level-up icons. `draw.ts` calls `drawShopTm3Air` over the Pokémon.
 * Whole pixels only; flicker comes from `hash2` and the clock, never
 * Math.random.
 */

type Ctx = CanvasRenderingContext2D

const radiusOf = (a: Attack) => (a.shape.kind === 'circle' ? a.shape.r : 8)

const SHADE = { 1: '#201028', 2: '#583878', 3: '#9870c8', 4: '#e0c8ff' } as const
const LEAF = { 1: '#184018', 2: '#48a030', 3: '#a8e070', 4: '#f0fff0' } as const
const SMOG = { 1: '#382040', 2: '#7a4a88', 3: '#b080b8', 4: '#d8c0d8' } as const

/* ---------------- Icons ---------------- */

export const SHOP_TM_ICONS_3: Record<ShopTmMove3Id, () => PixelSprite> = {
  shadowBall: () => sprite(['..1111..', '.122221.', '12233221', '12344321', '12344321', '12233221', '.122221.', '..1111..'], SHADE),
  energyBall: () => sprite(['3..11..3', '..1221..', '.123321.', '12344321', '12344321', '.123321.', '..1221..', '3..11..3'], LEAF),
  clearSmog: () => sprite(['...22....', '.223322..', '2233332.2', '233443322', '.23344332', '..2333322', '.2.2222..', '....2....'], SMOG),
}

/* ---------------- In the air ---------------- */

/** Shadow Ball: a dark orb with a wobbling rim, a bright core and wisps trailing off it. */
const drawShadowBall = (ctx: Ctx, a: Attack, t: number) => {
  const r = Math.max(3, Math.round(radiusOf(a)))
  const wob = Math.floor(t * 16 + a.id) % 2
  blitPacked(ctx, ellipse(r + 2 + wob, r + 2 - wob, 'rgba(40,16,56,0.45)'), a.x, a.y)
  blitPacked(ctx, ellipse(r, r, SHADE[2]), a.x, a.y)
  blitPacked(ctx, ellipse(Math.max(1, r - 2), Math.max(1, r - 2), SHADE[1]), a.x, a.y)
  blitPacked(ctx, ellipse(Math.max(1, Math.round(r / 3)), Math.max(1, Math.round(r / 3)), SHADE[3]), a.x - 1, a.y - 1)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * TAU + t * 5 + a.id
    const d = r + 1 + hash2(a.id + i, Math.floor(t * 10)) * 3
    px(ctx, a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d, i % 2 === 0 ? SHADE[4] : SHADE[3])
  }
}

/** Energy Ball: a green orb with a pale core and a couple of glints turning round it. */
const drawEnergyBall = (ctx: Ctx, a: Attack, t: number) => {
  const r = Math.max(3, Math.round(radiusOf(a)))
  blitPacked(ctx, ellipse(r + 2, r + 2, 'rgba(120,200,80,0.45)'), a.x, a.y)
  blitPacked(ctx, ellipse(r, r, LEAF[2]), a.x, a.y)
  blitPacked(ctx, ellipse(Math.max(1, r - 2), Math.max(1, r - 2), LEAF[3]), a.x, a.y)
  blitPacked(ctx, ellipse(Math.max(1, Math.round(r / 3)), Math.max(1, Math.round(r / 3)), LEAF[4]), a.x - 1, a.y - 1)
  for (let i = 0; i < 2; i++) {
    const ang = t * 9 + i * Math.PI + a.id
    px(ctx, a.x + Math.cos(ang) * (r + 2), a.y + Math.sin(ang) * (r + 2), '#ffffff')
  }
}

/** Energy Ball's burst: a ring of light that opens to the burst's radius and fades. */
const drawEnergyBurst = (ctx: Ctx, a: Attack) => {
  const k = Math.min(1, a.age / ENERGY_BALL.burstTtl)
  const r = Math.max(2, Math.round(radiusOf(a) * (0.35 + 0.65 * Math.min(1, k * 2.2))))
  ctx.globalAlpha = Math.max(0, 1 - k)
  if (k < 0.4) blitPacked(ctx, ellipse(Math.max(1, Math.round(r * 0.6)), Math.max(1, Math.round(r * 0.6)), 'rgba(240,255,220,0.6)'), a.x, a.y)
  blitPacked(ctx, ring(r, 2, LEAF[3]), a.x, a.y)
  blitPacked(ctx, ring(Math.max(1, r - 2), 1, LEAF[4]), a.x, a.y)
  ctx.globalAlpha = 1
}

/** Clear Smog: puffs of purple smog over the cloud's spot, swelling in and thinning out, each drifting on its own. */
const drawSmog = (ctx: Ctx, a: Attack, t: number) => {
  const r = radiusOf(a)
  const fade = Math.max(0, Math.min(1, a.age / 0.25, (a.ttl - a.age) / 0.5))
  ctx.globalAlpha = 0.75 * fade
  const puffs = 7
  for (let i = 0; i < puffs; i++) {
    const ang = (i / puffs) * TAU + hash2(a.id, i) * 0.8 + t * 0.6 * (i % 2 === 0 ? 1 : -1)
    const d = r * (0.25 + 0.45 * hash2(i, a.id))
    const pr = Math.max(3, Math.round(r * (0.38 + 0.12 * hash2(a.id + 7, i))))
    const x = a.x + Math.cos(ang) * d
    const y = a.y + Math.sin(ang) * d * 0.6
    blitPacked(ctx, ellipse(pr, Math.max(2, Math.round(pr * 0.7)), i % 3 === 0 ? SMOG[2] : SMOG[3]), x, y)
  }
  blitPacked(ctx, ellipse(Math.max(2, Math.round(r * 0.35)), Math.max(2, Math.round(r * 0.25)), SMOG[4]), a.x, a.y - 2)
  ctx.globalAlpha = 1
  if (hash2(a.id, Math.floor(t * 8)) > 0.55) px(ctx, a.x + (hash2(a.id, Math.floor(t * 8) + 1) - 0.5) * r, a.y - r * 0.4, '#e8a8f0', 2, 2)
}

/** The third batch's pass over the Pokémon (`draw.ts`). */
export const drawShopTm3Air = (ctx: Ctx, g: Game, t: number, visible: (x: number, y: number, m?: number) => boolean) => {
  for (const a of g.attacks) {
    if (a.age < 0 || !visible(a.x, a.y, 120)) continue
    switch (a.visual) {
      case 'shadowBall':
        drawShadowBall(ctx, a, t)
        break
      case 'energyBall':
        drawEnergyBall(ctx, a, t)
        break
      case 'energyBurst':
        drawEnergyBurst(ctx, a)
        break
      case 'clearSmog':
        drawSmog(ctx, a, t)
        break
    }
  }
}
