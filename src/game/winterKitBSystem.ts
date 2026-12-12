import * as dm from '../engine/dmath'
import { burst, shakeScreen } from './effects'
import { recomputeStats } from './leveling'
import { nearestEnemy } from './queries'
import { dropPatch, spawnAttack } from './spawn'
import type { Enemy, Game, Player } from './types'
import { weatherHere } from './weather'
import {
  atStage, leaveBell, noseAfter, plateGrown, relink, skateLevel, sneezePuffs, snowAfter, snowFull, TOLL, tollPower, tollRadius, wallBlocks, WINTER_KIT_B,
  type Bell, type WinterKitB,
} from './winterKitBRules'

/**
 * Runs Natal 2026's second batch of family mechanics on `Player.kitWB` (the
 * rules and numbers are `winterKitBRules.ts`). `stepMoves` calls
 * `updateWinterKitB`, `afterCast` and `hurtPlayer` the small hooks below; for
 * anyone without a kit each is one check, so their runs stay bit-identical.
 * No hit here moves a foe by hand: walls shove through knockback, so the
 * sealed grid needs no `widen`.
 */

type Kit<K extends WinterKitB['kind']> = Extract<WinterKitB, { kind: K }>

/** The player's power at their level, as the abilities and the special grow: what a kit's own hits are scaled by. */
const kitPower = (p: Player, power: number) => power * p.stats.might * (1 + 0.04 * (p.level - 1))

const snowing = (g: Game) => weatherHere(g) === 'snow'

/* ---------------- Chingling: the bells ---------------- */

/** A bell tolls: a ring of sound out to its reach, harder and wider for each bell it resonates with. */
const toll = (g: Game, b: Bell) => {
  const p = g.player
  const r = tollRadius(p.stage, b.links) * p.stats.area
  spawnAttack(g, {
    move: 'uproar', type: 'psychic', visual: 'wbToll', x: b.x, y: b.y - 4,
    shape: { kind: 'circle', r: 5 }, motion: { kind: 'static' }, grow: (r - 5) / TOLL.time,
    damage: kitPower(p, tollPower(p.stage, b.links)), knockback: 10, ttl: TOLL.ttl, activeUntil: TOLL.time, tier: b.links, mod: null,
  })
}

/** The bells' clocks: each tolls on its own beat and fades when its time is up. */
const stepChime = (g: Game, kit: Kit<'chime'>, dt: number) => {
  const p = g.player
  kit.rest = Math.max(0, kit.rest - dt)
  if (kit.bells.length === 0) return
  let gone = false
  for (const b of kit.bells) {
    b.left -= dt
    if (b.left <= 0) {
      gone = true
      burst(g, b.x, b.y - 20, { colors: ['#f8e070', '#ffffff'], count: 6, speed: 50, ttl: 0.35 })
      continue
    }
    b.next -= dt
    if (b.next > 0) continue
    b.next += WINTER_KIT_B.chime.every
    toll(g, b)
  }
  if (!gone) return
  kit.bells = kit.bells.filter((b) => b.left > 0)
  relink(kit.bells, p.stage)
}

/* ---------------- Cubchoo: the sneeze and the skating ---------------- */

/** A patch of Beartic's ice: it chills and chips what stands on it. */
const icePatch = (g: Game, x: number, y: number) => {
  const p = g.player
  const P = WINTER_KIT_B.sneeze.path
  dropPatch(g, {
    move: 'hail', type: 'ice', visual: 'wbIce', x, y,
    shape: { kind: 'circle', r: P.r * p.stats.area }, motion: { kind: 'static' },
    damage: kitPower(p, atStage(P.power, p.stage)), hitInterval: P.every, ttl: P.ttl, status: P.slow, mod: null,
  })
}

/** The sneeze: a cone of frost toward `angle` that freezes what it catches; Beartic's lays an ice path along it. */
const sneeze = (g: Game, angle: number) => {
  const p = g.player
  const S = WINTER_KIT_B.sneeze
  const reach = atStage(S.reach, p.stage) * p.stats.area
  const nose = { x: p.x + dm.cos(angle) * 6, y: p.y - 10 + dm.sin(angle) * 4 }
  // One hit list for the whole cone: a foe two puffs catch is hit once.
  const hits = new Map<number, number>()
  const freeze = { kind: 'freeze', chance: 1, duration: atStage(S.freeze, p.stage), power: 0 } as const
  sneezePuffs(p.x, p.y - 8, angle, reach, atStage(S.r, p.stage) * p.stats.area).forEach((puff, i) => {
    spawnAttack(g, {
      move: 'hail', type: 'ice', visual: i === 0 ? 'wbSneeze' : 'wbHit', x: puff.x, y: puff.y, from: nose,
      shape: { kind: 'circle', r: puff.r }, motion: { kind: 'static' }, hits,
      damage: kitPower(p, atStage(S.power, p.stage)), knockback: S.knockback, status: freeze,
      // The cone's look reads its way and its length off the first puff.
      ttl: 0.62, activeUntil: 0.12, memo: angle, tier: dm.round(reach), mod: null,
    })
  })
  if (p.stage >= 1) for (let d = S.path.step; d <= reach; d += S.path.step) icePatch(g, p.x + dm.cos(angle) * d, p.y + dm.sin(angle) * d)
  burst(g, nose.x, nose.y, { colors: ['#ffffff', '#c8f0f8', '#88c8e8'], count: 14, speed: 110, ttl: 0.4 })
  shakeScreen(g, 2)
  g.events.push({ kind: 'moveSound', sound: 'sheerCold' })
}

/** The nose fills; full, it sneezes at the nearest foe in reach. Beartic skates: speed that builds as it walks, ice under its feet. */
const stepSneeze = (g: Game, kit: Kit<'sneeze'>, dt: number) => {
  const p = g.player
  const S = WINTER_KIT_B.sneeze
  const walked = p.walked - kit.walked
  kit.walked = p.walked
  if (p.stage >= 1) {
    if (walked > 0) {
      kit.moving += dt
      kit.still = 0
      for (kit.acc += walked; kit.acc >= S.path.step; kit.acc -= S.path.step) icePatch(g, p.x, p.y)
    } else {
      kit.still += dt
      if (kit.still >= S.skate.stop) kit.moving = 0
    }
    const level = skateLevel(kit.moving, p.stage)
    if (level !== kit.level) {
      kit.level = level
      recomputeStats(g)
    }
  }
  kit.meter = noseAfter(kit.meter, dt, p.stage, snowing(g))
  if (kit.meter < 1) return
  // Full, it holds the sneeze in until a foe is in its reach.
  const foe = nearestEnemy(g, p.x, p.y, atStage(S.reach, p.stage) * p.stats.area)
  if (!foe) return
  kit.meter = 0
  sneeze(g, dm.atan2(foe.y - foe.radius - (p.y - 8), foe.x - p.x))
}

/* ---------------- Cetoddle: the snowball ---------------- */

/** The snowball grows with the walk; Sheer Force follows the snow. */
const stepSnowball = (g: Game, kit: Kit<'snowball'>) => {
  const p = g.player
  const force = snowing(g)
  if (force !== kit.force) {
    kit.force = force
    recomputeStats(g)
    if (force) burst(g, p.x, p.y - 12, { colors: ['#ffffff', '#c8e8f8', '#78b8e8'], count: 16, speed: 100, ttl: 0.45, size: 2 })
  }
  const walked = p.walked - kit.walked
  kit.walked = p.walked
  if (walked <= 0 || snowFull(kit.snow)) return
  kit.snow = snowAfter(kit.snow, walked, p.stage, force)
  if (!snowFull(kit.snow)) return
  burst(g, p.x, p.y - 8, { colors: ['#ffffff', '#e0f0f8'], count: 10, speed: 70, ttl: 0.35 })
  g.events.push({ kind: 'guard' })
}

/* ---------------- Bergmite: the plates and the walls ---------------- */

/** A wall rises `dist` px out toward (dx, dy): blocks of ice side by side that shove and chill what touches them. */
const raiseWall = (g: Game, dx: number, dy: number) => {
  const p = g.player
  const W = WINTER_KIT_B.fortress.wall
  for (const at of wallBlocks(p.x, p.y, dx, dy, p.stage)) {
    dropPatch(g, {
      move: 'bodyPress', type: 'ice', visual: 'wbWall', x: at.x, y: at.y - 4,
      shape: { kind: 'circle', r: W.r }, motion: { kind: 'static' },
      damage: kitPower(p, atStage(W.power, p.stage)), knockback: W.knockback, hitInterval: W.every, ttl: atStage(W.ttl, p.stage), status: W.slow, mod: null,
    })
    burst(g, at.x, at.y - 6, { colors: ['#ffffff', '#c8f0f8', '#78c8e8'], count: 5, speed: 70, ttl: 0.35, gravity: 160 })
  }
  g.events.push({ kind: 'shatter', cause: 'freeze' })
}

/** The way to the nearest foe within the walls' aim, or null with none about. */
const wayToFoe = (g: Game) => {
  const p = g.player
  const foe = nearestEnemy(g, p.x, p.y, WINTER_KIT_B.fortress.aim)
  return foe ? { x: foe.x - p.x, y: foe.y - p.y } : null
}

/** The walls stop the enemy shots that reach them. */
const stopShots = (g: Game) => {
  if (g.hazards.length === 0) return
  const p = g.player
  for (const a of g.attacks) {
    if (a.visual !== 'wbWall' || a.owner !== p.slot || a.age >= a.ttl || a.shape.kind !== 'circle') continue
    for (const h of g.hazards) {
      if (h.kind !== 'shot' || h.age < h.armAt || h.phantom > 0 || h.age >= h.ttl) continue
      if (dm.sq(h.x - a.x) + dm.sq(h.y - 6 - a.y) > dm.sq(a.shape.r + h.r)) continue
      h.ttl = h.age
      burst(g, h.x, h.y - 6, { colors: ['#ffffff', '#c8f0f8', '#78c8e8'], count: 8, speed: 90, ttl: 0.3 })
    }
  }
}

/** The plates grow on a clock; past the cap the growth calves off as a wall toward the nearest foe (it waits for one). */
const stepFortress = (g: Game, kit: Kit<'fortress'>, dt: number) => {
  const p = g.player
  const F = WINTER_KIT_B.fortress
  kit.shed = Math.max(0, kit.shed - dt)
  kit.grow -= dt
  if (kit.grow <= 0) {
    const next = plateGrown(kit.plates, p.stage)
    if (next.calved) {
      const way = wayToFoe(g)
      // Nobody to wall off: the plate stays on, and it looks again in a moment.
      if (way) raiseWall(g, way.x, way.y)
      kit.grow = way ? atStage(F.every, p.stage) : 0.5
    } else {
      kit.grow += atStage(F.every, p.stage)
      kit.plates = next.plates
      recomputeStats(g)
      burst(g, p.x, p.y - 12, { colors: ['#ffffff', '#c8f0f8'], count: 6, speed: 50, ttl: 0.3 })
    }
  }
  stopShots(g)
}

/** Per tick, for the acting player: the bells toll, the nose fills, the snowball grows, the plates build. */
export const updateWinterKitB = (g: Game, dt: number) => {
  const kit = g.player.kitWB
  if (!kit) return
  switch (kit.kind) {
    case 'chime': return stepChime(g, kit, dt)
    case 'sneeze': return stepSneeze(g, kit, dt)
    case 'snowball': return stepSnowball(g, kit)
    case 'fortress': return stepFortress(g, kit, dt)
    default:
  }
}

/** The acting player just cast a move: Chingling leaves a bell where it stands (one every `gap` s). */
export const winterKitBCast = (g: Game) => {
  const p = g.player
  const kit = p.kitWB
  if (kit?.kind !== 'chime' || kit.rest > 0) return
  kit.rest = WINTER_KIT_B.chime.gap
  leaveBell(kit.bells, p.x, p.y, p.stage)
}

/** A hit landed on the acting player (HP already taken): a plate breaks off Bergmite as a wall toward whoever hit it. */
export const winterKitBHurt = (g: Game, from?: Enemy) => {
  const p = g.player
  const kit = p.kitWB
  if (kit?.kind !== 'fortress' || kit.plates <= 0 || kit.shed > 0 || p.hp <= 0) return
  kit.plates--
  kit.shed = WINTER_KIT_B.fortress.shed
  recomputeStats(g)
  const way = from ? { x: from.x - p.x, y: from.y - p.y } : (wayToFoe(g) ?? p.facing)
  raiseWall(g, way.x, way.y)
}
