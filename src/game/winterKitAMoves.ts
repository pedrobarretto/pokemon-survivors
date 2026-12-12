import { dirTo, fromAngle, TAU } from '../engine/math'
import * as dm from '../engine/dmath'
import type { PokeType } from '../data/types'
import { shakeScreen } from './effects'
import { LUNGE_IFRAMES, LUNGE_MIN_COOLDOWN } from './moveRules'
import type { CastStats, Look, MoveDef, MoveId, MoveStats } from './moves'
import { inPlay, ownAttack } from './players'
import { nearestEnemy } from './queries'
import { spawnAttack } from './spawn'
import type { StatusSpec } from './status'
import type { Game, Visual } from './types'
import { faceOn, HEAL_PRESENT, PRESENTS, rollPresent, WINTER_KIT_A, type PresentKind } from './winterKitARules'
import { WINTER_KIT_A_UPGRADES } from './winterKitAUpgrades'

/**
 * Natal 2026's first batch of signatures, one per family
 * (`data/winterFamiliesA.ts`). Present rolls each box it throws, Psyshield
 * Bash raises the psychic shield, Headbutt follows the Ice Face
 * (`Player.kitWA`); the sack's rain throws its presents through
 * `throwPresent` and `dropGift` too (`winterKitASystem.ts`). Their steps live
 * in `winterKitAUpgrades.ts`, their look in `render/winterKitAFx.ts`. Seeded
 * rng and `dmath` only, and no `moves.ts` at runtime (it is evaluated first):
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

/** How long a present's blast hurts once it lands, and how long its burst plays. */
const PRESENT = { window: 0.08, linger: 0.4, lob: 0.5, gap: 0.08, reach: 210, ahead: 70 } as const

const PRESENT_LOOK = look('present', 'normal', 'waPresent')

/**
 * A present on its way to (x, y): a ring warns on the ground for `delay` s, then the box lands and bursts by its
 * kind (`PRESENTS`). `from` is where it left (the lob draws from there); `own` marks one the sack threw on its
 * own, which takes no fork's mods.
 */
export const throwPresent = (
  g: Game, kind: PresentKind, x: number, y: number, delay: number, from: { x: number; y: number },
  hit: { damage: number; knockback: number; area: number; status?: StatusSpec | null }, own = false,
) => {
  const P = PRESENTS[kind]
  const r = P.r * hit.area
  spawnAttack(g, {
    ...PRESENT_LOOK, visual: 'telegraph', x, y,
    shape: { kind: 'circle', r }, motion: { kind: 'static' },
    damage: 0, ttl: delay, activeFrom: Infinity, ...(own && { mod: null }),
  })
  const box = spawnAttack(g, {
    ...PRESENT_LOOK, x, y,
    shape: { kind: 'circle', r }, motion: { kind: 'static' },
    damage: hit.damage * P.power, knockback: hit.knockback * P.knockback, status: hit.status ?? null,
    age: -delay, ttl: PRESENT.linger, activeUntil: PRESENT.window, tier: kind,
    // The whole flight, so the lob draws from where it left (`render/winterKitAFx.ts`).
    memo: delay, ...(own && { mod: null }),
  })
  box.from = from
  return box
}

/** The healing presents of the acting player still lying (or on their way). */
export const giftsLying = (g: Game) => {
  let count = 0
  for (const a of g.attacks) if (a.visual === 'waGift' && ownAttack(g, a) && a.age < a.ttl) count++
  return count
}

/**
 * Where a healing present lands: co-op, at the feet of the most hurt teammate in reach; else (and solo) a spot
 * drawn around Delibird.
 */
const giftSpot = (g: Game) => {
  const p = g.player
  const G = WINTER_KIT_A.sack.gift
  if (g.coop !== null) {
    let best: { x: number; y: number } | null = null
    let share = 1
    for (const q of g.players) {
      if (q === p || !inPlay(q) || q.hp >= q.stats.maxHp || dm.sq(q.x - p.x) + dm.sq(q.y - p.y) > dm.sq(G.ally)) continue
      const left = q.hp / Math.max(1, q.stats.maxHp)
      if (left >= share) continue
      share = left
      best = q
    }
    if (best) return { x: best.x, y: best.y }
  }
  const angle = g.rng() * TAU
  const d = G.drop[0] + g.rng() * (G.drop[1] - G.drop[0])
  return { x: p.x + dm.cos(angle) * d, y: p.y + dm.sin(angle) * d * 0.7 }
}

/** Tosses a healing present: it lands after `fall` s and lies there for whoever on the team opens it (`winterKitASystem.ts`). */
export const dropGift = (g: Game, fall: number = WINTER_KIT_A.sack.gift.fall) => {
  const p = g.player
  const at = giftSpot(g)
  const gift = spawnAttack(g, {
    move: 'present', type: 'normal', visual: 'waGift', x: at.x, y: at.y,
    shape: { kind: 'circle', r: WINTER_KIT_A.sack.gift.reach }, motion: { kind: 'static' },
    damage: 0, age: -fall, ttl: WINTER_KIT_A.sack.gift.life, activeFrom: Infinity, memo: fall, mod: null,
  })
  gift.from = { x: p.x, y: p.y - 12 }
  return gift
}

/** A dash that carries the player into the nearest foe, with a moment of i-frames. */
const lungeAt = (g: Game, s: CastStats, l: Look, reach: number) => {
  const p = g.player
  const d = fromAngle(aimAngle(g, reach), s.speed)
  p.iframes = Math.max(p.iframes, LUNGE_IFRAMES)
  return spawnAttack(g, {
    ...l, x: p.x, y: p.y - 8,
    shape: { kind: 'circle', r: 13 * s.area }, motion: { kind: 'lunge', vx: d.x, vy: d.y, left: 0.18 },
    damage: s.damage, knockback: s.knockback, status: s.status, ttl: 0.26, flip: d.x < 0,
  })
}

/** A short strike glued to the player, `dist` px toward `angle`, landing `delay` s from now. */
const strikeAt = (g: Game, s: CastStats, l: Look, angle: number, dist: number, r: number, ttl: number, delay = 0) => {
  const d = fromAngle(angle, dist)
  return spawnAttack(g, {
    ...l, x: g.player.x + d.x, y: g.player.y - 8 + d.y,
    shape: { kind: 'circle', r: r * s.area }, motion: { kind: 'follow', ox: d.x, oy: d.y - 8 },
    damage: s.damage, knockback: s.knockback, status: s.status, ttl, activeUntil: Math.min(ttl, 0.1), age: -delay, flip: dm.cos(angle) < 0,
  })
}

/** Psyshield Bash hits a sleeping foe harder (Wyrdeer's trail lays them down for it). */
const ON_SLEEPERS = [{ when: 'asleep', mult: WINTER_KIT_A.antlers.asleep }] as const

/** Mirror Shot's light bites deeper into chilled and frozen foes. */
const ON_CHILLED = [{ when: 'chilled', mult: 1.3 }] as const

/** Headbutt with the Ice Face on: the block's weight; without it, two quick pecks. */
export const HEADBUTT = { block: { power: 1.5, knockback: 1.7, r: 18, dist: 22 }, peck: { power: 0.62, r: 10, dist: 18, gap: 0.12 } } as const

export const WINTER_KIT_A_MOVES = {
  /* Delibird: presents lobbed onto the nearest foes. Each is a surprise: a small, a medium or a big blast, or one that heals whoever opens it. */
  present: {
    name: 'Present',
    type: 'normal',
    base: stats({ damage: 10, cooldown: 1.7, knockback: 50 }),
    upgrades: WINTER_KIT_A_UPGRADES.present,
    // The big one lands with a thump (once, however many it hits: its flight's `memo` is spent by then).
    onHit: (g, a) => {
      if (a.visual !== 'waPresent' || a.tier !== 2 || a.memo <= 0) return
      a.memo = 0
      shakeScreen(g, 3)
      g.events.push({ kind: 'quake' })
    },
    fire: (g, s) => {
      const p = g.player
      const from = { x: p.x, y: p.y - 12 }
      const taken = new Set<number>()
      let lying = giftsLying(g)
      for (let i = 0; i < s.amount; i++) {
        const kind = rollPresent(g.rng(), lying < WINTER_KIT_A.sack.gift.max)
        if (kind === HEAL_PRESENT) {
          lying++
          dropGift(g, WINTER_KIT_A.sack.gift.fall + i * PRESENT.gap)
          continue
        }
        const e = nearestEnemy(g, p.x, p.y, PRESENT.reach, taken)
        if (e) taken.add(e.id)
        const at = e ? { x: e.x, y: e.y - e.radius / 2 } : { x: p.x + p.facing.x * PRESENT.ahead, y: p.y + p.facing.y * PRESENT.ahead }
        throwPresent(g, kind, at.x, at.y, PRESENT.lob + i * PRESENT.gap, from, s)
      }
      cast(g, 'present')
    },
  },

  /* Stantler's line: charges into the nearest foe behind a psychic shield that stays up a moment after. Its KOs grow Stantler into Wyrdeer. */
  psyshieldBash: {
    name: 'Psyshield Bash',
    type: 'psychic',
    base: stats({ damage: 13, cooldown: 1.7, speed: 270, knockback: 60 }),
    status: { kind: 'confuse', chance: 0.25, duration: 1.6, power: 0 },
    minCooldown: LUNGE_MIN_COOLDOWN,
    upgrades: WINTER_KIT_A_UPGRADES.psyshieldBash,
    fire: (g, s) => {
      const kit = g.player.kitWA
      lungeAt(g, s, look('psyshieldBash', 'psychic', 'waBash'), 140).bonus = ON_SLEEPERS
      // The shield stands from the charge on (`winterKitASystem.ts` reads it into the stats on its next tick).
      if (kit?.kind === 'antlers') kit.shield = WINTER_KIT_A.antlers.shield.hold
      cast(g, 'psyshieldBash')
    },
  },

  /* Vanillite's line: flashes of light off its polished ice that cut through the foes, harder through chilled and frozen ones. */
  mirrorShot: {
    name: 'Mirror Shot',
    type: 'steel',
    base: stats({ damage: 8, cooldown: 1.35, speed: 250, pierce: 3, knockback: 16 }),
    upgrades: WINTER_KIT_A_UPGRADES.mirrorShot,
    fire: (g, s) => {
      const p = g.player
      const center = aimAngle(g, 240)
      for (let i = 0; i < s.amount; i++) {
        const v = fromAngle(center + (i - (s.amount - 1) / 2) * 0.26, s.speed)
        spawnAttack(g, {
          ...look('mirrorShot', 'steel', 'waMirror'), x: p.x, y: p.y - 12,
          shape: { kind: 'circle', r: 5 * s.area }, motion: { kind: 'linear', vx: v.x, vy: v.y },
          damage: s.damage, knockback: s.knockback, pierce: s.pierce, status: s.status, ttl: 1, age: -i * 0.05, bonus: ON_CHILLED,
        })
      }
      cast(g, 'mirrorShot')
    },
  },

  /* Eiscue: with the Ice Face on, a heavy blow of the block that may freeze; without it, two quick pecks. */
  headbutt: {
    name: 'Headbutt',
    type: 'normal',
    base: stats({ damage: 15, cooldown: 1.5, knockback: 60 }),
    status: { kind: 'freeze', chance: 0.2, duration: 1.2, power: 0 },
    upgrades: WINTER_KIT_A_UPGRADES.headbutt,
    fire: (g, s) => {
      const kit = g.player.kitWA
      const angle = aimAngle(g, 80)
      if (kit?.kind !== 'face' || faceOn(kit.down)) {
        const B = HEADBUTT.block
        strikeAt(g, { ...s, damage: s.damage * B.power, knockback: s.knockback * B.knockback }, look('headbutt', 'ice', 'waHeadbutt'), angle, B.dist, B.r, 0.26).tier = 1
      } else {
        const K = HEADBUTT.peck
        for (let i = 0; i < 2; i++) strikeAt(g, { ...s, damage: s.damage * K.power, status: null }, look('headbutt', 'normal', 'waHeadbutt'), angle + (i === 0 ? -0.3 : 0.3), K.dist, K.r, 0.18, i * K.gap)
      }
      cast(g, 'headbutt')
    },
  },
} as const satisfies Record<string, MoveDef>

export const WINTER_KIT_A_MOVE_IDS = Object.keys(WINTER_KIT_A_MOVES) as ReadonlyArray<keyof typeof WINTER_KIT_A_MOVES>
