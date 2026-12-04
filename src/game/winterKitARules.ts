import type { PlayableId } from '../data/hatchlings'
import type { StatDelta } from './stats'

/**
 * Pure numbers and rules of Natal 2026's first batch of families
 * (`data/winterFamiliesA.ts`). `winterKitASystem.ts` runs them on
 * `Player.kitWA`; nothing here touches the game, so each rule is tested on its
 * own (`winterKitARules.test.ts`). As with the other batches, every bonus is
 * capped and every protection has a fixed cooldown the cooldown stat can't
 * shrink. Arrays are by evolution stage.
 */
export const WINTER_KIT_A = {
  /**
   * Delibird: the sack fills with KOs (more of them as it levels up, capped), then empties in a rain of presents:
   * so many (by level, capped), one every `every` s, each `fall` s in the air, landing on foes within `reach` or
   * around Delibird; `gifts` of them are the healing kind. A healing present lies `life` s, heals who touches it
   * `heal` of their max HP, and at most `max` lie at once.
   */
  sack: {
    need: { base: 18, perLevel: 2, cap: 80 },
    rain: { base: 9, perLevel: 0.3, cap: 20, every: 0.13, fall: 0.75, reach: [28, 150], power: 13, gifts: 1, bigAt: 20, bigGifts: 2 },
    gift: { life: 14, reach: 12, heal: 0.08, max: 3, drop: [18, 34], fall: 0.5, ally: 220 },
  },
  /**
   * Stantler's line: Psyshield Bash's KOs grow Stantler into Wyrdeer (Hisui's way; its level does too). The bash
   * leaves a psychic shield for `hold` s. Wyrdeer's antlers pull a trail of light: a patch every `every` px it
   * moves (a jump past `jump` px drops none), each putting the foes on it to sleep.
   */
  antlers: {
    evolve: 70,
    shield: { hold: 2.6, armor: [2, 3], damageTaken: [-0.06, -0.1] },
    /** Psyshield Bash on a sleeping foe. */
    asleep: 1.6,
    trail: { every: 12, jump: 80, r: 9, ttl: 2.4, hitInterval: 1.1, power: 2.5, sleep: { kind: 'sleep', chance: 1, duration: 1.5, power: 0 } },
  },
  /**
   * Vanillite's line: cold gathers on its own (`base` a second) and from each foe within `r` (`perFoe` a second,
   * up to `foes` of them), counted every `tick` s. At `full` it bursts in a frost: a ring that hurts and freezes.
   * Vanilluxe's second head sends a second ring `twin` s later for `twinShare` of the hit, and repeats every cast
   * `echo` s after it (the Echo mod's half damage).
   */
  chill: {
    full: 100, base: 4, perFoe: 3.2, foes: [4, 5, 6], r: [50, 58, 68], tick: 0.25,
    frost: { r: [66, 80, 96], power: [9, 15, 22], freeze: [1.2, 1.5, 1.8], grow: 0.28, twin: 0.4, twinShare: 0.6 },
    echo: 0.24,
  },
  /**
   * Eiscue: the Ice Face takes a hit and shatters (a blast round it and shards flying out, which freeze), then
   * grows back in `cooldown` s, or `snow` s under snow. With it, the block is armor; without it, Eiscue is faster.
   */
  face: {
    cooldown: 16, snow: 6, iframes: 0.7,
    shatter: { r: 46, power: 16, knockback: 120, shards: 8, shardPower: 7, speed: 200, shardR: 5, ttl: 0.7, freeze: { kind: 'freeze', chance: 1, duration: 1.2, power: 0 } },
    on: { armor: 2 },
    off: { speed: 14, cooldown: -0.1 },
  },
} as const

/** The presents Delibird throws, small to big, then the healing one: their odds, their blast (× the hit) and its reach. */
export const PRESENTS = [
  { weight: 45, power: 0.8, r: 17, knockback: 0.6 },
  { weight: 30, power: 1.3, r: 23, knockback: 1 },
  { weight: 12, power: 2.2, r: 33, knockback: 2 },
  { weight: 13, power: 0, r: 0, knockback: 0 },
] as const

export type PresentKind = 0 | 1 | 2 | 3

/** The healing present's kind. */
export const HEAL_PRESENT = 3

/**
 * Which present a `roll` in [0, 1) draws. Where no healing one may come (`heal` false: too many lie already, or
 * the rain's own), its share is the medium box's.
 */
export const rollPresent = (roll: number, heal: boolean): PresentKind => {
  const total = PRESENTS.reduce((sum, p) => sum + p.weight, 0)
  let at = roll * total
  for (const kind of [0, 1, 2, 3] as const) {
    at -= PRESENTS[kind].weight
    if (at < 0) return kind === HEAL_PRESENT && !heal ? 1 : kind
  }
  return 0
}

/** Each family's running state on `Player.kitWA`; absent for anyone else. */
export type WinterKitA =
  /** `kos` in the sack; `rain` presents still to fall, the next in `next` s, `gifts` of them healing ones; `tick` paces the gifts' check. */
  | { kind: 'sack'; kos: number; rain: number; next: number; gifts: number; tick: number }
  /** `kos` by Psyshield Bash (Stantler); `shield` s of psychic shield left (`on` while it stands); where the trail last dropped and the px moved since. */
  | { kind: 'antlers'; kos: number; shield: number; on: boolean; lx: number; ly: number; acc: number }
  /** `cold` gathered; `tick` to the next count, which found `near` foes; `twin` s to the second head's ring (0: none). */
  | { kind: 'chill'; cold: number; tick: number; near: number; twin: number }
  /** `down` s until the Ice Face is back (0: it is on), out of `total`. */
  | { kind: 'face'; down: number; total: number }

const CREATE = {
  delibird: () => ({ kind: 'sack', kos: 0, rain: 0, next: 0, gifts: 0, tick: 0 }),
  stantler: () => ({ kind: 'antlers', kos: 0, shield: 0, on: false, lx: 0, ly: 0, acc: 0 }),
  vanillite: () => ({ kind: 'chill', cold: 0, tick: WINTER_KIT_A.chill.tick, near: 0, twin: 0 }),
  eiscue: () => ({ kind: 'face', down: 0, total: WINTER_KIT_A.face.cooldown }),
} as const satisfies Partial<Record<PlayableId, () => WinterKitA>>

const hasKit = (id: PlayableId): id is keyof typeof CREATE => id in CREATE

/** The fresh state of a family's mechanic, or null for anyone without one (`createPlayer` then leaves the field out). */
export const createWinterKitA = (starter: PlayableId): WinterKitA | null => (hasKit(starter) ? CREATE[starter]() : null)

/** A by-stage number at `stage`, the last one past the end. */
export const atStage = <T>(values: readonly T[], stage: number): T => values[Math.min(Math.max(0, stage), values.length - 1)]!

/* ---------------- Delibird's sack ---------------- */

/** KOs that fill the sack at `level`. */
export const sackNeed = (level: number) => {
  const N = WINTER_KIT_A.sack.need
  return Math.min(N.cap, N.base + N.perLevel * Math.max(0, level - 1))
}

/** The sack after one more KO: full, it empties (`rain` true); it never counts while it rains. */
export const sackAfter = (kos: number, level: number, raining: boolean) => {
  if (raining) return { kos, rain: false }
  const next = kos + 1
  return next >= sackNeed(level) ? { kos: 0, rain: true } : { kos: next, rain: false }
}

/** How many presents a rain drops at `level`, and how many of them heal. */
export const rainOf = (level: number) => {
  const R = WINTER_KIT_A.sack.rain
  const presents = Math.min(R.cap, Math.floor(R.base + R.perLevel * Math.max(0, level - 1)))
  return { presents, gifts: level >= R.bigAt ? R.bigGifts : R.gifts }
}

/** Whether a healing present at (gx, gy) is opened by a body at (x, y) with `radius`. */
export const giftTaken = (gx: number, gy: number, x: number, y: number, radius: number) => {
  const reach = WINTER_KIT_A.sack.gift.reach + radius
  const dx = gx - x
  const dy = gy - y
  return dx * dx + dy * dy <= reach * reach
}

/* ---------------- Stantler's antlers ---------------- */

/** Whether Psyshield Bash's KOs are enough for Stantler to become Wyrdeer (`pendingEvolution`). */
export const bashEvolves = (kos: number) => kos >= WINTER_KIT_A.antlers.evolve

/**
 * The trail's odometer after moving (dx, dy): how many patches to drop and what is carried over. A jump (a room,
 * a rift) drops none and starts over.
 */
export const trailStep = (acc: number, dist: number) => {
  const T = WINTER_KIT_A.antlers.trail
  if (dist > T.jump) return { drops: 0, acc: 0 }
  const total = acc + dist
  const drops = Math.floor(total / T.every)
  return { drops, acc: total - drops * T.every }
}

/* ---------------- Vanillite's cold ---------------- */

/** The cold after `dt` s with `near` foes around: its own trickle plus each foe's share, up to the stage's count. */
export const coldAfter = (cold: number, near: number, stage: number, dt: number) => {
  const C = WINTER_KIT_A.chill
  const foes = Math.min(Math.max(0, near), atStage(C.foes, stage))
  return Math.min(C.full, cold + (C.base + C.perFoe * foes) * dt)
}

/** Two heads cast in pairs: Vanilluxe only. */
export const castsInPairs = (stage: number) => stage >= 2

/* ---------------- Eiscue's Ice Face ---------------- */

/** The Ice Face's wait after `dt` s: it grows back faster under snow, as fast as `snow` s for a whole one. */
export const faceAfter = (down: number, dt: number, snow: boolean) => {
  const F = WINTER_KIT_A.face
  return Math.max(0, down - dt * (snow ? F.cooldown / F.snow : 1))
}

/** Whether the Ice Face is on. */
export const faceOn = (down: number) => down <= 0

/** The form Eiscue's sheets wear, as the manifest names it: its Noice Face while the block is gone. */
export const winterKitAForm = (kit: WinterKitA | undefined): 'noice' | undefined => (kit?.kind === 'face' && !faceOn(kit.down) ? 'noice' : undefined)

/** The family's bonuses right now, on top of its other stats (`recomputeStats`). */
export const winterKitADeltas = (kit: WinterKitA | undefined, stage: number): readonly StatDelta[] => {
  if (!kit) return []
  switch (kit.kind) {
    case 'antlers': {
      const S = WINTER_KIT_A.antlers.shield
      return kit.on ? [{ armor: atStage(S.armor, stage), damageTaken: atStage(S.damageTaken, stage) }] : []
    }
    case 'face': return [faceOn(kit.down) ? WINTER_KIT_A.face.on : WINTER_KIT_A.face.off]
    default: return []
  }
}
