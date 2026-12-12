import type { PlayableId } from '../data/hatchlings'
import { BASE_STATS, type PlayerStats, type StatDelta } from './stats'

/**
 * Pure numbers and rules of Natal 2026's Christmas Night family, Iron Bundle
 * (`data/winterFamiliesC.ts`). `winterKitCSystem.ts` runs them on
 * `Player.kitWC`; nothing here touches the game, so each rule is tested on its
 * own (`winterKitCRules.test.ts`). As with the other batches, every bonus is
 * capped and every wait is fixed: the cooldown stat can't shrink it.
 */
export const WINTER_KIT_C = {
  /**
   * Quark Drive: the sack charges with what Iron Bundle picks up (`gain`, an Exp. gem the least), up to `need`
   * (more as it levels up, capped). Full, it blasts the foes around and burns its thrusters for `hold` s, raising
   * its best stat by that stat's `boost`; a pickup while they burn feeds them `extend.per` s more per point, up to
   * `extend.cap` s a burn. Then the sack vents for `cooldown` s, charging nothing.
   */
  quark: {
    need: { base: 14, perLevel: 1.5, cap: 60 },
    gain: { xp: 1, other: 4 },
    hold: 7,
    extend: { per: 0.08, cap: 3 },
    cooldown: 10,
    /**
     * What makes a stat the best: its gain over a Pokémon with none, counted in levels of the held item that
     * raises it (a Choice Scarf's speed, a Muscle Band's might, a Quick Claw's cooldown, a Wide Lens's area).
     */
    step: { speed: 5.5, might: 0.1, haste: 0.08, area: 0.1 },
    boost: { speed: { speed: 20 }, might: { might: 0.3 }, haste: { cooldown: -0.18 }, area: { area: 0.3 } },
    /** The ignition: a ring that grows out to `r` in `grow` s, shoves the foes back and chills them. */
    blast: { r: 60, power: 14, knockback: 160, grow: 0.22, slow: { kind: 'slow', chance: 1, duration: 2, power: 0.4 } },
  },
  /**
   * Chilling Water: pulses of ice water out of the sack toward the nearest foe within `reach` (out behind Iron
   * Bundle with none), `gap` s apart, fanned by `spread` rad, the first the slowest (`pace`, shares of the move's
   * speed), each swelling by `grow` px/s over its `ttl`. The kick carries Iron Bundle `kick.dist` px the other
   * way in `kick.time` s. With the thrusters burning, the jet freezes instead of chilling.
   */
  jet: {
    reach: 190, muzzle: 9, r: 5, grow: 26, ttl: 0.42, spread: 0.07, gap: 0.035, pace: [0.6, 1.1],
    kick: { dist: 30, time: 0.16 },
    freeze: { kind: 'freeze', chance: 1, duration: 0.9, power: 0 },
  },
} as const

/** The stats Quark Drive may raise, in the order a tie goes to (Speed first: Iron Bundle's own best). */
export const QUARK_STATS = ['speed', 'might', 'haste', 'area'] as const

export type QuarkStat = (typeof QUARK_STATS)[number]

/**
 * Iron Bundle's running state on `Player.kitWC`; absent for anyone else. `charge` in the sack; `on` s of thrusters
 * left (0: off) out of the `span` this burn was given so far, `ext` s of it fed by pickups; `down` s of venting
 * left; `stat` is the one the burn raises (the last burn's, once it is over).
 */
export type WinterKitC = { kind: 'quark'; charge: number; on: number; span: number; ext: number; down: number; stat: QuarkStat }

const CREATE = {
  ironBundle: () => ({ kind: 'quark', charge: 0, on: 0, span: WINTER_KIT_C.quark.hold, ext: 0, down: 0, stat: 'speed' }),
} as const satisfies Partial<Record<PlayableId, () => WinterKitC>>

const hasKit = (id: PlayableId): id is keyof typeof CREATE => id in CREATE

/** The fresh state of the family's mechanic, or null for anyone without one (`createPlayer` then leaves the field out). */
export const createWinterKitC = (starter: PlayableId): WinterKitC | null => (hasKit(starter) ? CREATE[starter]() : null)

/** The charge that fills the sack at `level`. */
export const quarkNeed = (level: number) => {
  const N = WINTER_KIT_C.quark.need
  return Math.min(N.cap, N.base + N.perLevel * Math.max(0, level - 1))
}

/** What a pickup of `kind` is worth to the sack: an Exp. gem the least, anything rarer more. */
export const pickupWorth = (kind: string) => (kind === 'xp' ? WINTER_KIT_C.quark.gain.xp : WINTER_KIT_C.quark.gain.other)

/** Whether the thrusters are burning. */
export const quarkOn = (kit: Pick<WinterKitC, 'on'>) => kit.on > 0

/** How far ahead each stat is, in levels of its held item (`WINTER_KIT_C.quark.step`). */
const lead = (stats: Pick<PlayerStats, 'speed' | 'might' | 'cooldown' | 'area'>): Record<QuarkStat, number> => {
  const S = WINTER_KIT_C.quark.step
  return {
    speed: (stats.speed - BASE_STATS.speed) / S.speed,
    might: (stats.might - BASE_STATS.might) / S.might,
    haste: (BASE_STATS.cooldown - stats.cooldown) / S.haste,
    area: (stats.area - BASE_STATS.area) / S.area,
  }
}

/** The stat Quark Drive raises: the one the build is furthest ahead in (`stats` without the Drive's own boost); a tie goes to the first of `QUARK_STATS`. */
export const bestStat = (stats: Pick<PlayerStats, 'speed' | 'might' | 'cooldown' | 'area'>): QuarkStat => {
  const ahead = lead(stats)
  let best: QuarkStat = QUARK_STATS[0]
  // A hair of float noise never breaks a tie: the order of `QUARK_STATS` does.
  for (const s of QUARK_STATS) if (ahead[s] > ahead[best] + 1e-9) best = s
  return best
}

/**
 * The sack after a pickup worth `worth`, at `level`. Venting, nothing counts. Burning, it feeds the thrusters
 * (`on` and `span` grow by what `ext` still allows). Else it charges, and a full sack ignites (`ignite`: the
 * system then picks the stat and starts the burn).
 */
export const quarkAfterPickup = (kit: Pick<WinterKitC, 'charge' | 'on' | 'span' | 'ext' | 'down'>, level: number, worth: number) => {
  const Q = WINTER_KIT_C.quark
  if (kit.down > 0) return { charge: kit.charge, on: kit.on, span: kit.span, ext: kit.ext, ignite: false }
  if (kit.on > 0) {
    const more = Math.max(0, Math.min(Q.extend.per * worth, Q.extend.cap - kit.ext))
    return { charge: kit.charge, on: kit.on + more, span: kit.span + more, ext: kit.ext + more, ignite: false }
  }
  const charge = kit.charge + worth
  return charge >= quarkNeed(level) ? { charge: 0, on: kit.on, span: kit.span, ext: kit.ext, ignite: true } : { charge, on: kit.on, span: kit.span, ext: kit.ext, ignite: false }
}

/** The timers after `dt` s: the burn runs down and, as it ends (`ended`), the vent starts; the vent runs down. */
export const quarkAfter = (on: number, down: number, dt: number) => {
  if (on > 0) {
    const left = Math.max(0, on - dt)
    return { on: left, down: left > 0 ? down : WINTER_KIT_C.quark.cooldown, ended: left <= 0 }
  }
  return { on: 0, down: Math.max(0, down - dt), ended: false }
}

/** How full the sack's meter reads, 0 to 1: the burn left while the thrusters burn, the vent's progress after, the charge otherwise. */
export const quarkFill = (kit: WinterKitC, level: number) => {
  if (kit.on > 0) return kit.on / Math.max(0.01, kit.span)
  if (kit.down > 0) return 1 - kit.down / WINTER_KIT_C.quark.cooldown
  return Math.min(1, kit.charge / quarkNeed(level))
}

/** The family's bonus right now, on top of its other stats (`recomputeStats`): the burning Drive's. */
export const winterKitCDeltas = (kit: WinterKitC | undefined): readonly StatDelta[] => (kit && quarkOn(kit) ? [WINTER_KIT_C.quark.boost[kit.stat]] : [])
