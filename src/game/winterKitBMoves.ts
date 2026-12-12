import { dirTo, fromAngle } from '../engine/math'
import * as dm from '../engine/dmath'
import type { PokeType } from '../data/types'
import { shakeScreen } from './effects'
import { strike } from './moveKit'
import { LUNGE_IFRAMES, LUNGE_MIN_COOLDOWN } from './moveRules'
import type { Look, MoveDef, MoveId, MoveStats } from './moves'
import { nearestEnemy } from './queries'
import { spawnAttack } from './spawn'
import type { Game, Visual } from './types'
import { atStage, echoShare, pressPower, snowFull, spinArea, spinPower, TOLL, tollRadius, WINTER_KIT_B } from './winterKitBRules'
import { WINTER_KIT_B_UPGRADES } from './winterKitBUpgrades'

/**
 * Natal 2026's second batch of signatures, one per family
 * (`data/winterFamiliesB.ts`). Each reads its family's mechanic in `fire`:
 * the bells answer Uproar, the snowball rides Ice Spinner, the plates weigh
 * on Body Press (Hail's stones shatter what the sneeze froze on their own,
 * as any hit on a frozen foe does). Their steps live in
 * `winterKitBUpgrades.ts`, their look in `render/winterKitBFx.ts`. Seeded rng
 * and `dmath` only, and no `moves.ts` at runtime (it is evaluated first):
 * only its types.
 */

const stats = (s: Partial<MoveStats>): MoveStats => ({
  damage: 0, cooldown: 1, area: 1, amount: 1, speed: 0, duration: 1, pierce: Infinity, knockback: 0, statusChance: 0, statusDamage: 0, ...s,
})

const look = (move: MoveId, type: PokeType, visual: Visual): Look => ({ move, type, visual })

/** Lets the shell play the move's own sound (`ui/castSounds.ts`). */
const cast = (g: Game, move: MoveId) => g.events.push({ kind: 'cast', move })

/** Toward the nearest foe within `reach`, else where the player faces. */
const aimAngle = (g: Game, reach: number) => {
  const p = g.player
  const target = nearestEnemy(g, p.x, p.y, reach)
  const d = target ? dirTo(p.x, p.y, target.x, target.y) : p.facing
  return dm.atan2(d.y, d.x)
}

/** Uproar's ring: its reach (× area), the seconds it takes to get there and the gap between two tolls of one cast. */
export const UPROAR = { r: 46, time: 0.3, gap: 0.22, answer: 0.14 } as const

/** Hail: how far it looks for foes, each stone's fall and its reach (× area), and the gap between stones. */
export const HAIL = { reach: 210, fall: 0.36, gap: 0.07, r: 17, linger: 0.3 } as const

/** Ice Spinner: how far it looks for a foe, the dash and the hitbox on the body (× area and the snowball). */
export const ICE_SPINNER = { reach: 150, time: 0.2, r: 12, tiers: 4 } as const

/** Body Press: the hop before the slam and the slam's reach (× area) and spread. */
export const BODY_PRESS = { windup: 0.2, r: 38, time: 0.16 } as const

export const WINTER_KIT_B_MOVES = {
  /* Chingling's line: a toll of sound around it, and every bell it left answers with one of its own. */
  uproar: {
    name: 'Uproar',
    type: 'normal',
    base: stats({ damage: 8, cooldown: 1.8, knockback: 30 }),
    tags: ['sound'],
    upgrades: WINTER_KIT_B_UPGRADES.uproar,
    fire: (g, s) => {
      const p = g.player
      const r = UPROAR.r * s.area
      for (let i = 0; i < s.amount; i++) {
        spawnAttack(g, {
          ...look('uproar', 'normal', 'wbUproar'), x: p.x, y: p.y - 8,
          shape: { kind: 'circle', r: 6 }, motion: { kind: 'follow', ox: 0, oy: -8 }, grow: (r - 6) / UPROAR.time,
          damage: s.damage, knockback: s.knockback, status: s.status, age: -i * UPROAR.gap, ttl: UPROAR.time + 0.14, activeUntil: UPROAR.time, tier: i,
        })
      }
      // The bells answer a beat later, each as hard as it resonates.
      const kit = p.kitWB?.kind === 'chime' ? p.kitWB : null
      for (const b of kit?.bells ?? []) {
        const reach = tollRadius(p.stage, b.links) * s.area
        spawnAttack(g, {
          ...look('uproar', 'normal', 'wbToll'), x: b.x, y: b.y - 4,
          shape: { kind: 'circle', r: 5 }, motion: { kind: 'static' }, grow: (reach - 5) / TOLL.time,
          damage: s.damage * echoShare(b.links), knockback: s.knockback / 2, status: s.status, age: -UPROAR.answer, ttl: TOLL.ttl, activeUntil: TOLL.time, tier: b.links,
        })
      }
      cast(g, 'uproar')
    },
  },

  /* Cubchoo's line: hailstones fall on the nearest foes. A frozen foe they land on shatters: double the hit. */
  hail: {
    name: 'Hail',
    type: 'ice',
    base: stats({ damage: 9, cooldown: 1.7, amount: 2, knockback: 24 }),
    upgrades: WINTER_KIT_B_UPGRADES.hail,
    fire: (g, s) => {
      const p = g.player
      const taken = new Set<number>()
      for (let i = 0; i < s.amount; i++) {
        const e = nearestEnemy(g, p.x, p.y, HAIL.reach, taken)
        if (e) taken.add(e.id)
        // With nobody left to aim at, the stones come down ahead, fanned out.
        const spread = fromAngle(dm.atan2(p.facing.y, p.facing.x) + (i - (s.amount - 1) / 2) * 0.5, 64)
        const at = e ? { x: e.x, y: e.y - e.radius / 2 } : { x: p.x + spread.x, y: p.y + spread.y }
        strike(g, s, look('hail', 'ice', 'wbHail'), at.x, at.y, HAIL.r * s.area, HAIL.fall + i * HAIL.gap, HAIL.linger)
      }
      cast(g, 'hail')
    },
  },

  /* Cetoddle's line: a spinning charge into the nearest foe, with the snowball it rolled: the bigger, the harder and wider. A full one bursts where it lands. */
  iceSpinner: {
    name: 'Ice Spinner',
    type: 'ice',
    base: stats({ damage: 13, cooldown: 2.4, speed: 270, knockback: 70 }),
    minCooldown: LUNGE_MIN_COOLDOWN,
    upgrades: WINTER_KIT_B_UPGRADES.iceSpinner,
    onHit: (g, a, e) => {
      // A full snowball bursts on the first foe it meets (`memo` marks it spent).
      if (a.visual !== 'wbSpin' || a.tier < ICE_SPINNER.tiers || a.memo !== 0) return
      a.memo = 1
      const p = g.player
      const B = WINTER_KIT_B.snowball.burst
      const r = atStage(B.r, p.stage) * p.stats.area
      spawnAttack(g, {
        ...look('iceSpinner', 'ice', 'wbBurst'), x: e.x, y: e.y - e.radius,
        shape: { kind: 'circle', r: 8 }, motion: { kind: 'static' }, grow: (r - 8) / 0.16,
        damage: a.damage * B.share, knockback: B.knockback, ttl: 0.42, activeUntil: 0.16, mod: null,
      })
      shakeScreen(g, p.stage >= 1 ? 6 : 4)
      g.events.push({ kind: 'quake' })
    },
    fire: (g, s) => {
      const p = g.player
      const kit = p.kitWB?.kind === 'snowball' ? p.kitWB : null
      const snow = kit ? kit.snow : 0
      const d = fromAngle(aimAngle(g, ICE_SPINNER.reach), s.speed)
      p.iframes = Math.max(p.iframes, LUNGE_IFRAMES)
      spawnAttack(g, {
        ...look('iceSpinner', 'ice', 'wbSpin'), x: p.x, y: p.y - 8,
        shape: { kind: 'circle', r: ICE_SPINNER.r * s.area * spinArea(snow) }, motion: { kind: 'lunge', vx: d.x, vy: d.y, left: ICE_SPINNER.time },
        damage: s.damage * spinPower(snow, p.stage), knockback: s.knockback * (1 + snow), status: s.status, ttl: ICE_SPINNER.time + 0.06,
        // How big the snowball is, in quarters: the look's size, and the burst at a full one.
        tier: snowFull(snow) ? ICE_SPINNER.tiers : Math.floor(snow * ICE_SPINNER.tiers),
      })
      if (kit) kit.snow = 0
      cast(g, 'iceSpinner')
    },
  },

  /* Bergmite's line: it heaves its whole body up and drops: a slam around it, harder for each ice plate it wears. */
  bodyPress: {
    name: 'Body Press',
    type: 'fighting',
    base: stats({ damage: 14, cooldown: 2.3, knockback: 80 }),
    upgrades: WINTER_KIT_B_UPGRADES.bodyPress,
    fire: (g, s) => {
      const p = g.player
      const plates = p.kitWB?.kind === 'fortress' ? p.kitWB.plates : 0
      const r = BODY_PRESS.r * s.area
      spawnAttack(g, {
        ...look('bodyPress', 'fighting', 'wbPress'), x: p.x, y: p.y - 4,
        shape: { kind: 'circle', r: 8 }, motion: { kind: 'follow', ox: 0, oy: -4 }, grow: (r - 8) / BODY_PRESS.time,
        damage: s.damage * pressPower(plates), knockback: s.knockback, status: s.status,
        age: -BODY_PRESS.windup, ttl: BODY_PRESS.time + 0.24, activeUntil: BODY_PRESS.time, tier: plates,
      })
      cast(g, 'bodyPress')
    },
  },
} as const satisfies Record<string, MoveDef>

export const WINTER_KIT_B_MOVE_IDS = Object.keys(WINTER_KIT_B_MOVES) as ReadonlyArray<keyof typeof WINTER_KIT_B_MOVES>
