import { burst, shakeScreen } from './effects'
import { recomputeStats } from './leveling'
import { spawnAttack } from './spawn'
import type { Game, Pickup, Player } from './types'
import { bestStat, pickupWorth, quarkAfter, quarkAfterPickup, WINTER_KIT_C, type WinterKitC } from './winterKitCRules'

/**
 * Runs Iron Bundle's Quark Drive on `Player.kitWC` (the rules and numbers are
 * `winterKitCRules.ts`). `stepMoves` calls `updateWinterKitC` and the pickups
 * `winterKitCPickup`; for anyone without the kit each is one check, so their
 * runs stay bit-identical. The Drive is a bonus, never a protection: it opens
 * no immunity window.
 */

/** The player's power at their level, as the abilities and the special grow: what a kit's own hits are scaled by. */
const kitPower = (p: Player, power: number) => power * p.stats.might * (1 + 0.04 * (p.level - 1))

/**
 * The sack is full: the thrusters light. The stat they raise is the build's best right now (read before the
 * boost goes on), and the ignition blasts the foes around.
 */
const ignite = (g: Game, kit: WinterKitC) => {
  const p = g.player
  const Q = WINTER_KIT_C.quark
  kit.stat = bestStat(p.stats)
  kit.on = kit.span = Q.hold
  kit.ext = 0
  kit.charge = 0
  recomputeStats(g)
  const r = Q.blast.r * p.stats.area
  spawnAttack(g, {
    move: 'chillingWater', type: 'ice', visual: 'wcIgnite', x: p.x, y: p.y - 6,
    shape: { kind: 'circle', r: 8 }, motion: { kind: 'static' }, grow: Math.max(0, r - 8) / Q.blast.grow,
    damage: kitPower(p, Q.blast.power), knockback: Q.blast.knockback, status: Q.blast.slow, ttl: Q.blast.grow + 0.3, activeUntil: Q.blast.grow, mod: null,
  })
  burst(g, p.x, p.y - 12, { colors: ['#ffffff', '#b8f0ff', '#58c8f8', '#f8e060'], count: 22, speed: 140, ttl: 0.5, size: 2 })
  shakeScreen(g, 3)
  g.events.push({ kind: 'moveSound', sound: 'quarkDrive' })
}

/** Per tick, for the acting player: the burn runs down into the vent, the vent into a sack that charges again. */
export const updateWinterKitC = (g: Game, dt: number) => {
  const kit = g.player.kitWC
  if (!kit || (kit.on <= 0 && kit.down <= 0)) return
  const venting = kit.down > 0
  const next = quarkAfter(kit.on, kit.down, dt)
  kit.on = next.on
  kit.down = next.down
  if (next.ended) {
    // The thrusters cut out: the boost is gone and the sack lets off steam.
    recomputeStats(g)
    burst(g, g.player.x, g.player.y - 12, { colors: ['#ffffff', '#d8e8f0', '#a8c0d0'], count: 10, speed: 40, ttl: 0.6, gravity: -50 })
    g.events.push({ kind: 'moveSound', sound: 'sheerCold' })
  } else if (venting && kit.down <= 0) g.events.push({ kind: 'guard' })
}

/** The acting player picked something up: it charges the sack (full, the Drive ignites), or feeds the burning thrusters. */
export const winterKitCPickup = (g: Game, pickup: Pickup) => {
  const p = g.player
  const kit = p.kitWC
  if (!kit) return
  const next = quarkAfterPickup(kit, p.level, pickupWorth(pickup.kind))
  kit.charge = next.charge
  kit.on = next.on
  kit.span = next.span
  kit.ext = next.ext
  if (next.ignite) ignite(g, kit)
}
