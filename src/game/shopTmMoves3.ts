import { dirTo, fromAngle } from '../engine/math'
import * as dm from '../engine/dmath'
import { burst } from './effects'
import type { CastStats, Look, MoveDef, MoveId, MoveStats } from './moves'
import { enemiesInView, nearestEnemy } from './queries'
import { densestFoe } from './signatureRules'
import { spawnAttack } from './spawn'
import type { Attack, Enemy, Game } from './types'

/**
 * The shop-exclusive TMs, third batch: one each of Ghost, Grass and Poison,
 * the types the shelf had none of, so a build can plan the duo moves that
 * need them (Nightmare, Grass Pledge, Water Pledge). Sold only on the Kecleon
 * Shop's TM shelf (`SHOP_TM_MOVES` spreads this table), never evolving,
 * growing through forks at Lv 4 and 7.
 *
 * - Shadow Ball: a slow ball of shadow homes in on the nearest foe and goes
 *   through a few, marking them (they take more from every hit).
 * - Energy Ball: a ball of nature's light flies at the nearest foe and bursts
 *   on the first one it hits, hitting the foes around it too.
 * - Clear Smog: a cloud of smog settles on the thickest crowd in reach and
 *   lingers, poisoning whoever stands in it.
 *
 * Like `tmMoves.ts`, this module must not import `moves.ts` at runtime: it is
 * evaluated while `MOVES` is built. Art in `render/shopTmFx3.ts`.
 */

const stats = (s: Partial<MoveStats>): MoveStats => ({
  damage: 0, cooldown: 1, area: 1, amount: 1, speed: 0, duration: 1, pierce: Infinity, knockback: 0, statusChance: 0, statusDamage: 0, ...s,
})

const look = (move: MoveId, type: Look['type'], visual: Look['visual']): Look => ({ move, type, visual })

const cast = (g: Game, move: MoveId) => g.events.push({ kind: 'cast', move })

/** Toward the nearest foe within `reach`, else the way the player faces. */
const aimAngle = (g: Game, reach: number) => {
  const p = g.player
  const e = nearestEnemy(g, p.x, p.y, reach)
  const d = e ? dirTo(p.x, p.y, e.x, e.y - e.radius, p.facing) : p.facing
  return dm.atan2(d.y, d.x)
}

const fan = (center: number, count: number, step: number) => Array.from({ length: count }, (_, i) => center + (i - (count - 1) / 2) * step)

/* ---------------- Tuning (the renderer reads some) ---------------- */

/** Shadow Ball: its reach, the ball's size (× area), how hard it turns and the spread of extra balls. */
export const SHADOW_BALL = { reach: 220, r: 8, turn: 3.5, spread: 0.4, ttl: 2.2 } as const
/** Energy Ball: its reach, the ball's size, and the burst on its first hit (radius × area, share of the hit's damage). */
export const ENERGY_BALL = { reach: 210, r: 6, spread: 0.3, ttl: 1.3, burst: 26, share: 0.6, burstTtl: 0.32 } as const
/** Clear Smog: how far it reaches for a crowd, the crowd's radius, the cloud's size (× area) and how often it hits. */
export const CLEAR_SMOG = { reach: 170, crowd: 50, r: 24, hitInterval: 0.5, apart: 40 } as const

/* ---------------- Casts ---------------- */

/** Slow balls of shadow home in on the nearest foes, going through `pierce` of them. */
const shadowBall = (g: Game, s: CastStats) => {
  const p = g.player
  const target = nearestEnemy(g, p.x, p.y, SHADOW_BALL.reach)
  fan(aimAngle(g, SHADOW_BALL.reach), s.amount, SHADOW_BALL.spread).forEach((angle, i) => {
    const v = fromAngle(angle, s.speed)
    spawnAttack(g, {
      ...look('shadowBall', 'ghost', 'shadowBall'), x: p.x, y: p.y - 10,
      shape: { kind: 'circle', r: SHADOW_BALL.r * s.area }, motion: { kind: 'homing', vx: v.x, vy: v.y, speed: s.speed, turn: SHADOW_BALL.turn, target },
      damage: s.damage, knockback: s.knockback, pierce: s.pierce, status: s.status, ttl: SHADOW_BALL.ttl, age: -i * 0.08,
    })
  })
  cast(g, 'shadowBall')
}

/** Balls of green light fly at the nearest foe; each bursts on the first foe it hits (`energyBurst`). */
const energyBall = (g: Game, s: CastStats) => {
  const p = g.player
  fan(aimAngle(g, ENERGY_BALL.reach), s.amount, ENERGY_BALL.spread).forEach((angle, i) => {
    const v = fromAngle(angle, s.speed)
    spawnAttack(g, {
      ...look('energyBall', 'grass', 'energyBall'), x: p.x, y: p.y - 10,
      shape: { kind: 'circle', r: ENERGY_BALL.r * s.area }, motion: { kind: 'linear', vx: v.x, vy: v.y },
      damage: s.damage, knockback: s.knockback, pierce: s.pierce, ttl: ENERGY_BALL.ttl, age: -i * 0.06, memo: s.area,
    })
  })
  cast(g, 'energyBall')
}

/** The ball's hit: a burst of light around the foe, hitting the ones nearby for a share of the ball's damage (not the struck foe again). */
const energyBurst = (g: Game, a: Attack, e: Enemy) => {
  if (a.visual !== 'energyBall') return
  spawnAttack(g, {
    ...look('energyBall', 'grass', 'energyBurst'), x: e.x, y: e.y - e.radius,
    shape: { kind: 'circle', r: ENERGY_BALL.burst * a.memo }, motion: { kind: 'static' },
    damage: a.damage * ENERGY_BALL.share, knockback: a.knockback, ttl: ENERGY_BALL.burstTtl, activeUntil: 0.08,
    hits: new Map([[e.id, Infinity]]), mod: null,
  })
  burst(g, e.x, e.y - e.radius, { colors: ['#ffffff', '#c8f8a0', '#78c850', '#388028'], count: 10, speed: 90, ttl: 0.35 })
}

/** Clouds of smog settle on the thickest crowds in reach (the nearest foe's spot when it's alone), poisoning whoever stands in them. */
const clearSmog = (g: Game, s: CastStats) => {
  const p = g.player
  const foes = enemiesInView(g)
  const taken: Enemy[] = []
  for (let i = 0; i < s.amount; i++) {
    const free = foes.filter((e) => taken.every((t) => dm.sq(t.x - e.x) + dm.sq(t.y - e.y) > CLEAR_SMOG.apart * CLEAR_SMOG.apart))
    const e = densestFoe(free, p.x, p.y, CLEAR_SMOG.reach, CLEAR_SMOG.crowd)
    if (!e) break
    taken.push(e)
    spawnAttack(g, {
      ...look('clearSmog', 'poison', 'clearSmog'), x: e.x, y: e.y,
      shape: { kind: 'circle', r: CLEAR_SMOG.r * s.area }, motion: { kind: 'static' },
      damage: s.damage, knockback: s.knockback, status: s.status, hitInterval: CLEAR_SMOG.hitInterval, ttl: s.duration, age: -i * 0.1,
    })
  }
  if (taken.length > 0) cast(g, 'clearSmog')
}

/* ---------------- Table ---------------- */

export const SHOP_TM_MOVES_3 = {
  shadowBall: {
    name: 'Shadow Ball',
    type: 'ghost',
    // The mark is the games' lowered Sp. Def: marked foes take more from every hit.
    status: { kind: 'mark', chance: 0.35, duration: 3, power: 0.12 },
    base: stats({ damage: 18, cooldown: 1.5, amount: 1, speed: 120, pierce: 2, knockback: 50 }),
    upgrades: [
      { damage: 4 },
      { pierce: 1 },
      { fork: [{ stats: { amount: 1 }, mods: ['split'] }, { stats: { statusChance: 0.2 }, mods: ['cruel'] }] },
      { cooldown: -0.15 },
      { damage: 5 },
      { fork: [{ stats: { amount: 1, area: 0.2 }, mods: ['echo'] }, { stats: { damage: 6 }, mods: ['hunter'] }] },
      { damage: 6, pierce: 1 },
    ],
    fire: (g, s) => shadowBall(g, s),
  },

  energyBall: {
    name: 'Energy Ball',
    type: 'grass',
    base: stats({ damage: 16, cooldown: 1.3, amount: 1, speed: 220, pierce: 1, knockback: 60 }),
    upgrades: [
      { damage: 4 },
      { area: 0.2 },
      { fork: [{ stats: { amount: 1 }, mods: ['bounce'] }, { stats: { damage: 3 }, mods: ['drain'] }] },
      { cooldown: -0.12 },
      { damage: 5 },
      { fork: [{ stats: { area: 0.3 }, mods: ['burstOnKill'] }, { stats: { amount: 1, damage: 2 }, mods: ['seek'] }] },
      { damage: 6, area: 0.15 },
    ],
    fire: (g, s) => energyBall(g, s),
    onHit: (g, a, e) => energyBurst(g, a, e),
  },

  clearSmog: {
    name: 'Clear Smog',
    type: 'poison',
    // `duration` is how long a cloud lingers.
    status: { kind: 'poison', chance: 0.5, duration: 3, power: 0.4 },
    base: stats({ damage: 5, cooldown: 3.2, amount: 1, duration: 3, knockback: 0 }),
    upgrades: [
      { damage: 2 },
      { duration: 0.8 },
      { fork: [{ stats: { amount: 1 }, mods: ['echo'] }, { stats: { area: 0.2 }, mods: ['vortex'] }] },
      { cooldown: -0.3 },
      { damage: 2, statusDamage: 0.2 },
      { fork: [{ stats: { damage: 2 }, mods: ['cruel'] }, { stats: { amount: 1, duration: 0.5 }, mods: ['burstOnKill'] }] },
      { damage: 3, area: 0.2 },
    ],
    fire: (g, s) => clearSmog(g, s),
  },
} as const satisfies Record<string, MoveDef>

export type ShopTmMove3Id = keyof typeof SHOP_TM_MOVES_3
