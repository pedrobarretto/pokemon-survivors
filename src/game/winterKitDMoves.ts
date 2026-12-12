import { shakeScreen } from './effects'
import type { MoveDef, MoveStats } from './moves'
import { nearestEnemy } from './queries'
import { spawnAttack } from './spawn'
import { WINTER_KIT_D } from './winterKitDRules'
import { WINTER_KIT_D_UPGRADES } from './winterKitDUpgrades'

/**
 * Bonsly's line's signature (`data/winterFamiliesD.ts`): Rock Throw, rocks
 * lobbed onto the nearest foes. The line's mechanic (`Player.kitWD`: Fake
 * Tears, the tree pose and its whack) is `winterKitDSystem.ts`'s, whose hits
 * are credited to this move. Its steps live in `winterKitDUpgrades.ts`, its
 * look in `render/winterKitDFx.ts`. Seeded rng and `dmath` only, and no
 * `moves.ts` at runtime (it is evaluated first): only its types.
 */

const stats = (s: Partial<MoveStats>): MoveStats => ({
  damage: 0, cooldown: 1, area: 1, amount: 1, speed: 0, duration: 1, pierce: Infinity, knockback: 0, statusChance: 0, statusDamage: 0, ...s,
})

/** How long a rock's landing hurts, and how long its dust plays. */
const LANDING = { window: 0.08, linger: 0.36 } as const

export const WINTER_KIT_D_MOVES = {
  /*
   * Bonsly's line: a rock for each of the nearest foes, lobbed high and landing where the foe stood. With no foe
   * near, the rocks land ahead, fanned out.
   */
  rockThrow: {
    name: 'Rock Throw',
    type: 'rock',
    base: stats({ damage: 13, cooldown: 1.9, knockback: 70 }),
    upgrades: WINTER_KIT_D_UPGRADES.rockThrow,
    // A landing thumps once, however many it hits (its flight's `memo` is spent by then).
    onHit: (g, a) => {
      if (a.visual !== 'wdRock' || a.memo <= 0) return
      a.memo = 0
      shakeScreen(g, 1.5)
    },
    fire: (g, s) => {
      const p = g.player
      const R = WINTER_KIT_D.rock
      const from = { x: p.x, y: p.y - 14 }
      const taken = new Set<number>()
      const r = R.r * s.area
      for (let i = 0; i < s.amount; i++) {
        const e = nearestEnemy(g, p.x, p.y, R.reach, taken)
        if (e) taken.add(e.id)
        // With nobody to aim at, the rocks land ahead, side by side.
        const side = (i - (s.amount - 1) / 2) * R.spread
        const at = e
          ? { x: e.x, y: e.y - e.radius / 2 }
          : { x: p.x + p.facing.x * R.ahead - p.facing.y * side, y: p.y + p.facing.y * R.ahead + p.facing.x * side }
        const delay = R.fall + i * R.gap
        spawnAttack(g, {
          move: 'rockThrow', type: 'rock', visual: 'telegraph', x: at.x, y: at.y,
          shape: { kind: 'circle', r }, motion: { kind: 'static' }, damage: 0, ttl: delay, activeFrom: Infinity,
        })
        const rock = spawnAttack(g, {
          move: 'rockThrow', type: 'rock', visual: 'wdRock', x: at.x, y: at.y,
          shape: { kind: 'circle', r }, motion: { kind: 'static' },
          damage: s.damage, knockback: s.knockback, status: s.status,
          age: -delay, ttl: LANDING.linger, activeUntil: LANDING.window, tier: i % 3,
          // The whole flight, so the lob draws from where it left (`render/winterKitDFx.ts`).
          memo: delay,
        })
        rock.from = from
      }
      g.events.push({ kind: 'cast', move: 'rockThrow' })
    },
  },
} as const satisfies Record<string, MoveDef>

export const WINTER_KIT_D_MOVE_IDS = Object.keys(WINTER_KIT_D_MOVES) as ReadonlyArray<keyof typeof WINTER_KIT_D_MOVES>
