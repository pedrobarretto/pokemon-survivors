import { aimAt, cast, crowdTargets, fan, look, stats, tookB } from './legendaryMoves'
import type { MoveDef } from './moves'
import { dropPatch, spawnAttack } from './spawn'
import { shakeScreen } from './effects'
import * as dm from '../engine/dmath'

/**
 * Legendary moves, seventh batch: Kyurem's (Natal's event legend,
 * `EVENT_LEGENDS` in `data/legends.ts`). Same tier and rules as the others
 * (`legendaryMoves.ts`): Lv1–5 with a fork at Lv4, `legendary: true`, never
 * evolves. Glaciate is Regice's here (a dome that freezes and shatters), so
 * Kyurem has Ice Burn: the one Ice move that burns, a breath that leaves the
 * ground burning cold behind it. Freeze Shock stays with the boss, whose last
 * phase cracks the floor with it. Its art is `render/legendaryFx7.ts`.
 *
 * This module must not import `moves.ts` at runtime (it is evaluated first).
 */

/** The visuals of this batch, drawn by `render/legendaryFx7.ts`. */
export type LegendaryVisual7 = 'iceBurnCharge' | 'iceBurnBreath' | 'iceBurnPatch'

/**
 * Ice Burn: the beat Kyurem gathers the cold for, then the breath: `segments`
 * hitboxes along `reach` px (× area), widening from `near` to `far`, rolling
 * out `roll` s apart and burning `burn` s; every `patchEvery`-th leaves a
 * patch of `patch` px that hits every `beat` s for `share` of the move's
 * damage, as long as the move's duration. Foes already chilled (its Pressure
 * slows whatever stands near) take `chilled` times the breath. A second
 * breath (fork B) fans `fan` rad off the first.
 */
export const ICE_BURN = { windup: 0.42, reach: 150, segments: 7, near: 11, far: 30, roll: 0.03, burn: 0.3, patchEvery: 2, patch: 16, beat: 0.5, share: 0.16, chilled: 1.3, fan: 0.7 } as const

export const LEGENDARY_MOVES_7 = {
  /* Kyurem */
  iceBurn: {
    name: 'Ice Burn',
    type: 'ice',
    legendary: true,
    base: stats({ damage: 60, cooldown: 3.6, amount: 1, duration: 3, knockback: 50 }),
    // A cold so deep it burns.
    status: { kind: 'burn', chance: 0.6, duration: 3, power: 0.4 },
    upgrades: [
      { damage: 16 },
      { area: 0.15 },
      { fork: [{ stats: { duration: 2 } }, { stats: { amount: 1, damage: -8 } }] },
      { cooldown: -0.5, damage: 16 },
    ],
    // Kyurem gathers the cold for a beat, then breathes it out at the thickest crowd: a widening cone of freezing fire that burns what it
    // crosses, harder if it was already chilled, and leaves the ground burning cold for a while. Fork A keeps the ground burning longer;
    // fork B fans a second breath beside the first.
    fire: (g, s) => {
      const p = g.player
      const target = crowdTargets(g, 1, 0, 240)[0]
      const center = aimAt(g, 240, target ?? null)
      const length = ICE_BURN.reach * s.area
      for (const a of s.amount > 1 ? fan(center, s.amount, ICE_BURN.fan) : [center]) {
        const hits = new Map<number, number>()
        for (let k = 0; k < ICE_BURN.segments; k++) {
          const share = k / (ICE_BURN.segments - 1)
          const along = 16 + share * (length - 16)
          const x = p.x + dm.cos(a) * along
          const y = p.y - 8 + dm.sin(a) * along
          const r = (ICE_BURN.near + (ICE_BURN.far - ICE_BURN.near) * share) * s.area
          const delay = ICE_BURN.windup + k * ICE_BURN.roll
          const breath = spawnAttack(g, {
            ...look('iceBurn', 'ice', 'hitbox'), x, y,
            shape: { kind: 'circle', r }, motion: { kind: 'static' },
            damage: s.damage, knockback: s.knockback, status: s.status, hits, age: -delay, ttl: ICE_BURN.burn, activeUntil: 0.12,
          })
          breath.bonus = [{ when: 'chilled', mult: ICE_BURN.chilled }]
          if (k % ICE_BURN.patchEvery !== 1) continue
          dropPatch(g, {
            ...look('iceBurn', 'ice', 'iceBurnPatch'), x, y: y + 8,
            shape: { kind: 'circle', r: ICE_BURN.patch * s.area }, motion: { kind: 'static' },
            damage: s.damage * ICE_BURN.share, status: s.status, hitInterval: ICE_BURN.beat, age: -delay, ttl: s.duration,
          })
        }
        spawnAttack(g, {
          ...look('iceBurn', 'ice', 'iceBurnBreath'), x: p.x, y: p.y - 8,
          shape: { kind: 'circle', r: 4 }, motion: { kind: 'static' },
          damage: 0, activeFrom: Infinity, age: -ICE_BURN.windup, ttl: ICE_BURN.segments * ICE_BURN.roll + ICE_BURN.burn + 0.2, memo: a, tier: dm.round(length),
        })
      }
      spawnAttack(g, {
        ...look('iceBurn', 'ice', 'iceBurnCharge'), x: p.x, y: p.y - 8,
        shape: { kind: 'circle', r: 26 }, motion: { kind: 'follow', ox: 0, oy: -8 },
        damage: 0, activeFrom: Infinity, ttl: ICE_BURN.windup,
      })
      shakeScreen(g, 2)
      cast(g, 'iceBurn')
    },
  },
} as const satisfies Record<string, MoveDef>

export type LegendaryMove7Id = keyof typeof LEGENDARY_MOVES_7
