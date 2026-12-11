import { burst, shakeScreen } from './effects'
import { burrow } from './moveKit'
import { spawnAttack } from './spawn'
import type { Game, Player } from './types'
import { weatherHere } from './weather'
import { posedAfter, poseHold, poseReady, posesAt, surpriseFull, surprisePower, tearsReady, WINTER_KIT_D, type WinterKitD } from './winterKitDRules'

/**
 * Runs Bonsly's line's mechanic on `Player.kitWD` (the rules and numbers are
 * `winterKitDRules.ts`): Bonsly's Fake Tears, and Sudowoodo pretending to be
 * a tree. `stepMoves` calls `updateWinterKitD`; for anyone without the kit it
 * is one check, so their runs stay bit-identical.
 *
 * The pose is the player hidden under the line's own signature
 * (`burrow(g, 'rockThrow', …)`, as Sandile's dive is under Power Trip): the
 * foes lose track, nothing hurts, and the window claims the ward like any
 * protection, so it never chains into another move's. The move has no
 * `emerge`: this system sees the pose end (it ran out, or the player moved)
 * and whacks.
 */

/** The move whose window the pose holds. */
const POSE_MOVE = 'rockThrow'

/** The player's power at their level, as the abilities and the special grow: what a kit's own hits are scaled by. */
const kitPower = (p: Player, power: number) => power * p.stats.might * (1 + 0.04 * (p.level - 1))

/** Whether the player holds the tree pose right now (the shell draws it whole and frozen, `render/winterKitDFx.ts`). */
export const treePosed = (p: Player) => p.kitWD?.on === true && p.hidden?.move === POSE_MOVE

/** Bonsly bursts into tears: a ring that barely hurts and leaves the foes it reaches fragile. */
const cry = (g: Game, kit: WinterKitD) => {
  const p = g.player
  const T = WINTER_KIT_D.tears
  kit.ready = T.cooldown
  const r = T.r * p.stats.area
  spawnAttack(g, {
    move: POSE_MOVE, type: 'normal', visual: 'wdTears', x: p.x, y: p.y - 6,
    shape: { kind: 'circle', r: 8 }, motion: { kind: 'follow', ox: 0, oy: -6 }, grow: Math.max(0, r - 8) / T.grow,
    damage: kitPower(p, T.power), knockback: 0, status: T.mark, ttl: T.grow + 0.5, activeUntil: T.grow, mod: null,
  })
  burst(g, p.x, p.y - 14, { colors: ['#ffffff', '#b8e8ff', '#58b8f8'], count: 12, speed: 90, ttl: 0.5, gravity: 220 })
  g.events.push({ kind: 'moveSound', sound: 'fakeTears' })
}

/** The pose breaks: Sudowoodo whacks everything around it, harder the longer it stood there. */
const whack = (g: Game, kit: WinterKitD) => {
  const p = g.player
  const P = WINTER_KIT_D.pose
  const full = surpriseFull(kit.posed)
  const r = P.r * p.stats.area
  spawnAttack(g, {
    move: POSE_MOVE, type: 'rock', visual: 'wdWhack', x: p.x, y: p.y - 6,
    shape: { kind: 'circle', r: 10 }, motion: { kind: 'static' }, grow: Math.max(0, r - 10) / P.grow,
    damage: kitPower(p, surprisePower(kit.posed)), knockback: P.knockback, status: P.mark,
    ttl: P.grow + 0.3, activeUntil: P.grow, tier: full ? 1 : 0, mod: null,
  })
  p.iframes = Math.max(p.iframes, P.iframes)
  burst(g, p.x, p.y - 10, { colors: ['#78c850', '#a8e070', '#c89858', '#ffffff'], count: full ? 26 : 14, speed: full ? 160 : 110, ttl: 0.5, gravity: 120, size: 2 })
  shakeScreen(g, full ? 5 : 3)
  g.events.push({ kind: 'moveSound', sound: 'treeWhack' })
}

/** Per tick, for the acting player: the wait runs down, standing still starts the tears or the pose, and a pose that ended whacks. */
export const updateWinterKitD = (g: Game, dt: number) => {
  const p = g.player
  const kit = p.kitWD
  if (!kit) return
  if (kit.on) {
    // Still holding: the pose winds up. `updateMoveKit` ran the window down just before this.
    if (p.hidden?.move === POSE_MOVE && !p.moving) {
      const was = kit.posed
      kit.posed = posedAfter(kit.posed, dt, kit.wet)
      if (!surpriseFull(was) && surpriseFull(kit.posed)) g.events.push({ kind: 'moveSound', sound: 'focusReady' })
      return
    }
    // It moved, or couldn't hold any longer: out of the pose, swinging. A pose held to its end is wound all the way up.
    if (p.hidden?.move === POSE_MOVE) p.hidden = null
    else if (!p.moving) kit.posed = WINTER_KIT_D.pose.hold
    kit.on = false
    kit.ready = WINTER_KIT_D.pose.cooldown
    whack(g, kit)
    kit.posed = 0
    return
  }
  kit.ready = Math.max(0, kit.ready - dt)
  if (!posesAt(p.stage)) {
    if (tearsReady(kit.ready, p.still) && !p.hidden) cry(g, kit)
    return
  }
  if (!poseReady(kit, p.still) || p.hidden) return
  // A Rock type that hates water: in the rain it can't hold still for long.
  const wet = weatherHere(g) === 'rain'
  // The pose is an immunity window: it waits while another move's is open (`burrow` asks `wardOpens`).
  if (!burrow(g, POSE_MOVE, poseHold(wet))) return
  kit.on = true
  kit.wet = wet
  kit.posed = 0
  burst(g, p.x, p.y - 12, { colors: ['#78c850', '#a8e070', '#ffffff'], count: 8, speed: 50, ttl: 0.4, gravity: 60 })
  g.events.push({ kind: 'guard' })
}
