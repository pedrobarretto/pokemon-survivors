import { dirTo, fromAngle } from '../engine/math'
import * as dm from '../engine/dmath'
import { LUNGE_IFRAMES, LUNGE_MIN_COOLDOWN } from './moveRules'
import type { MoveDef, MoveStats } from './moves'
import { nearestEnemy } from './queries'
import { spawnAttack } from './spawn'
import type { Game } from './types'
import { quarkOn, WINTER_KIT_C } from './winterKitCRules'
import { WINTER_KIT_C_UPGRADES } from './winterKitCUpgrades'

/**
 * Iron Bundle's signature (`data/winterFamiliesC.ts`): Chilling Water, a jet
 * of ice water out of the sack on its back whose kick sends it skating the
 * other way. It follows the Quark Drive (`Player.kitWC`): with the thrusters
 * burning the jet freezes. Its steps live in `winterKitCUpgrades.ts`, its
 * look in `render/winterKitCFx.ts`. Seeded rng and `dmath` only, and no
 * `moves.ts` at runtime (it is evaluated first): only its types.
 */

const stats = (s: Partial<MoveStats>): MoveStats => ({
  damage: 0, cooldown: 1, area: 1, amount: 1, speed: 0, duration: 1, pierce: Infinity, knockback: 0, statusChance: 0, statusDamage: 0, ...s,
})

/** Where pulse `i` of `count` sits in the jet, 0 (the first out, the slowest) to 1 (the last, the fastest). */
const along = (i: number, count: number) => (count <= 1 ? 1 : i / (count - 1))

/**
 * The kick: Iron Bundle slides `dist` px along (dx, dy), a unit vector, carried like any lunge (a doorway or a
 * chest it stands at holds it, `holdsCarry`), with a lunge's moment of i-frames. The hitbox never hits: the
 * renderer draws the thrust off it.
 */
const kick = (g: Game, dx: number, dy: number) => {
  const p = g.player
  const K = WINTER_KIT_C.jet.kick
  p.iframes = Math.max(p.iframes, LUNGE_IFRAMES)
  return spawnAttack(g, {
    move: 'chillingWater', type: 'water', visual: 'wcKick', x: p.x, y: p.y - 8,
    shape: { kind: 'circle', r: 6 }, motion: { kind: 'lunge', vx: (dx * K.dist) / K.time, vy: (dy * K.dist) / K.time, left: K.time },
    damage: 0, ttl: K.time + 0.14, activeFrom: Infinity, mod: null,
  })
}

export const WINTER_KIT_C_MOVES = {
  /*
   * Iron Bundle: a jet of ice water out of the sack at the nearest foe, which chills what it soaks and kicks Iron
   * Bundle the other way. With no foe near it fires out behind and, on the move, thrusts it along.
   */
  chillingWater: {
    name: 'Chilling Water',
    type: 'water',
    base: stats({ damage: 6, cooldown: 1.7, amount: 4, speed: 280, knockback: 28 }),
    status: { kind: 'slow', chance: 0.7, duration: 1.6, power: 0.35 },
    minCooldown: LUNGE_MIN_COOLDOWN,
    upgrades: WINTER_KIT_C_UPGRADES.chillingWater,
    fire: (g, s) => {
      const p = g.player
      const J = WINTER_KIT_C.jet
      const kit = p.kitWC
      const burning = kit !== undefined && quarkOn(kit)
      const target = nearestEnemy(g, p.x, p.y, J.reach)
      // The sack rides on its back: the jet goes at the foe, or straight out behind with none near.
      const aim = target && (target.x !== p.x || target.y !== p.y) ? dirTo(p.x, p.y, target.x, target.y) : { x: -p.facing.x, y: -p.facing.y }
      const angle = dm.atan2(aim.y, aim.x)
      const x = p.x + aim.x * J.muzzle
      const y = p.y - 8 + aim.y * J.muzzle
      // With the thrusters burning the water comes out supercooled: it freezes what the plain jet only chills.
      const status = burning && s.status ? { ...J.freeze, chance: s.status.chance } : s.status
      for (let i = 0; i < s.amount; i++) {
        const q = along(i, s.amount)
        const side = i % 2 === 0 ? 1 : -1
        const v = fromAngle(angle + side * J.spread * (1 - q), s.speed * (J.pace[0] + (J.pace[1] - J.pace[0]) * q))
        spawnAttack(g, {
          move: 'chillingWater', type: burning ? 'ice' : 'water', visual: 'wcJet', x, y,
          shape: { kind: 'circle', r: J.r * s.area }, motion: { kind: 'linear', vx: v.x, vy: v.y }, grow: J.grow * s.area,
          damage: s.damage, knockback: s.knockback, pierce: s.pierce, status, ttl: J.ttl, age: -i * J.gap, tier: burning ? 1 : 0, flip: side < 0,
        })
      }
      // Standing still with nothing to shoot at, it braces: no kick.
      if (target || p.moving) kick(g, -aim.x, -aim.y).tier = burning ? 1 : 0
      g.events.push({ kind: 'cast', move: 'chillingWater' })
    },
  },
} as const satisfies Record<string, MoveDef>

export const WINTER_KIT_C_MOVE_IDS = Object.keys(WINTER_KIT_C_MOVES) as ReadonlyArray<keyof typeof WINTER_KIT_C_MOVES>
