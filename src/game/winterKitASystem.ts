import { fromAngle, TAU } from '../engine/math'
import * as dm from '../engine/dmath'
import { healPlayer } from './combat'
import { burst, floatText, shakeScreen } from './effects'
import { wardOpens } from './kitRules'
import { recomputeStats } from './leveling'
import { stampWard, wardHolder } from './moveKit'
import { inPlay, ownAttack } from './players'
import { nearestEnemy } from './queries'
import { dropPatch, spawnAttack } from './spawn'
import type { DamageSource, Game, OwnedMove, Player } from './types'
import { weatherHere } from './weather'
import { dropGift, throwPresent } from './winterKitAMoves'
import {
  atStage, bashEvolves, castsInPairs, coldAfter, faceAfter, faceOn, giftTaken, rainOf, rollPresent, sackAfter, trailStep, WINTER_KIT_A, type WinterKitA,
} from './winterKitARules'

/**
 * Runs Natal 2026's first batch of family mechanics on `Player.kitWA` (the
 * rules and numbers are `winterKitARules.ts`). `stepMoves` calls
 * `updateWinterKitA`, and `hurtPlayer`, `killEnemy`, `afterCast` and
 * `pendingEvolution` the small hooks below; for anyone without a kit each is
 * one check, so their runs stay bit-identical.
 */

type Kit<K extends WinterKitA['kind']> = Extract<WinterKitA, { kind: K }>

/** The player's power at their level, as the abilities and the special grow: what a kit's own hits are scaled by. */
const kitPower = (p: Player, power: number) => power * p.stats.might * (1 + 0.04 * (p.level - 1))

/* ---------------- Delibird's sack ---------------- */

/** One present of the rain: a healing one for the last few, else a box falling on a foe near a spot drawn around Delibird (or on the spot). */
const rainPresent = (g: Game, kit: Kit<'sack'>) => {
  const p = g.player
  const R = WINTER_KIT_A.sack.rain
  kit.rain--
  if (kit.rain < kit.gifts) {
    kit.gifts--
    return dropGift(g, R.fall)
  }
  const angle = g.rng() * TAU
  const d = R.reach[0] + g.rng() * (R.reach[1] - R.reach[0])
  const spot = { x: p.x + dm.cos(angle) * d, y: p.y + dm.sin(angle) * d * 0.7 }
  const foe = nearestEnemy(g, spot.x, spot.y, 56)
  const at = foe ? { x: foe.x, y: foe.y - foe.radius / 2 } : spot
  // Straight down out of the sky.
  throwPresent(g, rollPresent(g.rng(), false), at.x, at.y, R.fall, { x: at.x, y: at.y - 150 }, { damage: kitPower(p, R.power), knockback: 50, area: p.stats.area }, true)
}

/** Whoever on the team touches a healing present opens it. */
const openGifts = (g: Game) => {
  const giver = g.player
  const G = WINTER_KIT_A.sack.gift
  for (const a of g.attacks) {
    if (a.visual !== 'waGift' || a.age < 0 || a.age >= a.ttl || !ownAttack(g, a)) continue
    for (const q of g.players) {
      if (!inPlay(q) || q.hp >= q.stats.maxHp || !giftTaken(a.x, a.y, q.x, q.y, q.radius)) continue
      g.player = q
      const healed = healPlayer(g, q.stats.maxHp * G.heal, giver)
      g.player = giver
      a.ttl = a.age
      if (healed >= 1) floatText(g, q.x, q.y - 28, `+${dm.round(healed)}`, '#68e868', true)
      burst(g, a.x, a.y - 6, { colors: ['#ffffff', '#f8a8c0', '#f85888', '#f8d848'], count: 14, speed: 80, ttl: 0.45, gravity: 60 })
      g.events.push({ kind: 'heal' })
      break
    }
  }
}

const stepSack = (g: Game, kit: Kit<'sack'>, dt: number) => {
  if (kit.rain > 0) {
    kit.next -= dt
    while (kit.next <= 0 && kit.rain > 0) {
      kit.next += WINTER_KIT_A.sack.rain.every
      rainPresent(g, kit)
    }
  }
  kit.tick -= dt
  if (kit.tick > 0) return
  kit.tick += 0.1
  openGifts(g)
}

/** The sack is full: it empties in a rain of presents. */
const startRain = (g: Game, kit: Kit<'sack'>) => {
  const p = g.player
  const rain = rainOf(p.level)
  kit.rain = rain.presents
  kit.gifts = rain.gifts
  kit.next = 0.25
  burst(g, p.x, p.y - 16, { colors: ['#f84848', '#48c868', '#f8d848', '#ffffff'], count: 28, speed: 130, ttl: 0.6, gravity: 120, size: 2 })
  shakeScreen(g, 2)
  g.events.push({ kind: 'moveSound', sound: 'jingle' })
}

/* ---------------- Stantler's antlers ---------------- */

const stepAntlers = (g: Game, kit: Kit<'antlers'>, dt: number) => {
  const p = g.player
  const on = kit.shield > 0
  if (on) kit.shield = Math.max(0, kit.shield - dt)
  if (on !== kit.on) {
    kit.on = on
    recomputeStats(g)
  }
  // Wyrdeer's antlers pull a trail of light wherever it goes, walking or charging (Stantler only keeps track of where it stands).
  const T = WINTER_KIT_A.antlers.trail
  const step = trailStep(kit.acc, dm.hypot(p.x - kit.lx, p.y - kit.ly))
  kit.lx = p.x
  kit.ly = p.y
  kit.acc = p.stage < 1 ? 0 : step.acc
  if (p.stage < 1 || step.drops <= 0 || p.hidden) return
  dropPatch(g, {
    move: 'psyshieldBash', type: 'psychic', visual: 'waTrail', x: p.x, y: p.y,
    shape: { kind: 'circle', r: T.r * p.stats.area }, motion: { kind: 'static' },
    damage: kitPower(p, T.power), status: T.sleep, hitInterval: T.hitInterval, ttl: T.ttl, mod: null,
  })
}

/** Whether Psyshield Bash's KOs are enough for Stantler to become Wyrdeer now (`pendingEvolution`). */
export const winterKitAEvolves = (p: Player) => p.kitWA?.kind === 'antlers' && p.stage === 0 && bashEvolves(p.kitWA.kos)

/* ---------------- Vanillite's cold ---------------- */

/** Foes within `r` of the player, counted up to `cap`. */
const foesNear = (g: Game, r: number, cap: number) => {
  const p = g.player
  const reach = r * r
  let count = 0
  for (const e of g.enemies) {
    if (e.dying >= 0 || e.behavior.kind === 'avatar' || dm.sq(e.x - p.x) + dm.sq(e.y - p.y) > reach) continue
    if (++count >= cap) break
  }
  return count
}

/** The frost let go: a ring that grows out, hurts and freezes. `tier` 1 is the second head's. */
const frost = (g: Game, share: number, tier: number) => {
  const p = g.player
  const F = WINTER_KIT_A.chill.frost
  const r = atStage(F.r, p.stage) * p.stats.area
  spawnAttack(g, {
    move: 'mirrorShot', type: 'ice', visual: 'waFrost', x: p.x, y: p.y - 6,
    shape: { kind: 'circle', r: 8 }, motion: { kind: 'static' }, grow: (r - 8) / F.grow,
    damage: kitPower(p, atStage(F.power, p.stage)) * share, knockback: 0, ttl: F.grow + 0.3, activeUntil: F.grow, tier, mod: null,
    status: { kind: 'freeze', chance: 1, duration: atStage(F.freeze, p.stage), power: 0 },
  })
  if (tier === 0) {
    shakeScreen(g, p.stage >= 2 ? 4 : 2)
    g.events.push({ kind: 'moveSound', sound: 'sheerCold' })
  }
}

const stepChill = (g: Game, kit: Kit<'chill'>, dt: number) => {
  const p = g.player
  const C = WINTER_KIT_A.chill
  if (kit.twin > 0) {
    kit.twin -= dt
    if (kit.twin <= 0) {
      kit.twin = 0
      frost(g, C.frost.twinShare, 1)
    }
  }
  kit.tick -= dt
  if (kit.tick > 0) return
  kit.tick += C.tick
  kit.near = foesNear(g, atStage(C.r, p.stage) * p.stats.area, atStage(C.foes, p.stage))
  kit.cold = coldAfter(kit.cold, kit.near, p.stage, C.tick)
  if (kit.cold < C.full) return
  kit.cold = 0
  frost(g, 1, 0)
  if (castsInPairs(p.stage)) kit.twin = C.frost.twin
}

/* ---------------- Eiscue's Ice Face ---------------- */

const stepFace = (g: Game, kit: Kit<'face'>, dt: number) => {
  if (faceOn(kit.down)) return
  const p = g.player
  kit.down = faceAfter(kit.down, dt, weatherHere(g) === 'snow')
  if (!faceOn(kit.down)) {
    // The block is back.
    recomputeStats(g)
    burst(g, p.x, p.y - 18, { colors: ['#ffffff', '#c8ecf8', '#88c8f0'], count: 16, speed: 70, ttl: 0.4 })
    g.events.push({ kind: 'guard' })
  }
}

/** The Ice Face shatters: a blast round Eiscue and shards flying out, each freezing what it hits. */
const shatter = (g: Game) => {
  const p = g.player
  const S = WINTER_KIT_A.face.shatter
  spawnAttack(g, {
    move: 'headbutt', type: 'ice', visual: 'waShatter', x: p.x, y: p.y - 8,
    shape: { kind: 'circle', r: 8 }, motion: { kind: 'static' }, grow: (S.r * p.stats.area - 8) / 0.16,
    damage: kitPower(p, S.power), knockback: S.knockback, status: S.freeze, ttl: 0.4, activeUntil: 0.16, mod: null,
  })
  const turn = g.rng() * TAU
  for (let i = 0; i < S.shards; i++) {
    const v = fromAngle(turn + (i / S.shards) * TAU, S.speed)
    spawnAttack(g, {
      move: 'headbutt', type: 'ice', visual: 'waShard', x: p.x, y: p.y - 14,
      shape: { kind: 'circle', r: S.shardR }, motion: { kind: 'linear', vx: v.x, vy: v.y },
      damage: kitPower(p, S.shardPower), knockback: 30, pierce: 2, status: S.freeze, ttl: S.ttl, mod: null,
    })
  }
  shakeScreen(g, 4)
  g.events.push({ kind: 'shatter', cause: 'freeze' })
}

/* ---------------- The hooks ---------------- */

/** Per tick, for the acting player: the sack rains and its gifts are opened, the shield fades and the trail grows, the cold gathers, the Ice Face grows back. */
export const updateWinterKitA = (g: Game, dt: number) => {
  const kit = g.player.kitWA
  if (!kit) return
  switch (kit.kind) {
    case 'sack': return stepSack(g, kit, dt)
    case 'antlers': return stepAntlers(g, kit, dt)
    case 'chill': return stepChill(g, kit, dt)
    case 'face': return stepFace(g, kit, dt)
    default:
  }
}

/** The Ice Face takes this hit and shatters, unless another move's immunity window is too fresh (`wardOpens`). */
export const winterKitABlocks = (g: Game) => {
  const p = g.player
  const kit = p.kitWA
  if (kit?.kind !== 'face' || !faceOn(kit.down) || !wardOpens(p.ward, wardHolder(p), 'headbutt', g.now)) return false
  const F = WINTER_KIT_A.face
  stampWard(p, 'headbutt', g.now)
  kit.down = kit.total = F.cooldown
  p.iframes = Math.max(p.iframes, F.iframes)
  recomputeStats(g)
  shatter(g)
  return true
}

/** A foe fell to the acting player: one more in Delibird's sack (full, it rains); Psyshield Bash's KOs grow Stantler. */
export const winterKitAKill = (g: Game, source: DamageSource | null | undefined) => {
  const p = g.player
  const kit = p.kitWA
  if (!kit) return
  if (kit.kind === 'sack') {
    const next = sackAfter(kit.kos, p.level, kit.rain > 0)
    kit.kos = next.kos
    if (next.rain) startRain(g, kit)
    return
  }
  if (kit.kind === 'antlers' && source === 'psyshieldBash' && p.stage === 0 && !bashEvolves(kit.kos)) kit.kos++
}

/** After `owned` fired: Vanilluxe's second head repeats it a beat later (the Echo's own cast). */
export const winterKitACast = (g: Game, owned: OwnedMove) => {
  const p = g.player
  if (p.kitWA?.kind === 'chill' && castsInPairs(p.stage)) owned.echo = WINTER_KIT_A.chill.echo
}
