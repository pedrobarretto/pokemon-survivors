import type { PlayableId } from '../data/hatchlings'
import type { StatDelta } from './stats'
import * as dm from '../engine/dmath'

/**
 * Pure numbers and rules of Natal 2026's second batch of families
 * (`data/winterFamiliesB.ts`). `winterKitBSystem.ts` runs them on
 * `Player.kitWB`; nothing here touches the game, so each rule is tested on its
 * own (`winterKitBRules.test.ts`). Every bonus is capped and nothing here opens
 * an immunity window. Arrays are by evolution stage.
 */
export const WINTER_KIT_B = {
  /**
   * Chingling's line: a cast leaves a bell where it stands (one every `gap` s; one landing within `apart` px of a
   * live bell rings that one again instead). A bell tolls every `every` s around it. Bells within `link` px of
   * each other resonate: each one linked (up to `links`) adds `bonus` to the toll's hit and `grow` to its reach.
   * Uproar is answered by every bell at `echo` of its damage.
   */
  chime: { gap: 1.2, max: [3, 4], life: [8, 10], apart: 24, r: [26, 32], every: 1, power: [3, 4.5], link: [84, 96], links: [2, 3], bonus: 0.4, grow: 0.12, echo: 0.6 },
  /**
   * Cubchoo's line: seconds for the nose to fill (faster in the snow), then the sneeze: a cone of frost `reach` px
   * long that freezes. Beartic's lays an ice path along it (`path`) and Beartic skates: walking without a stop
   * builds `skate.levels` of speed, one every `skate.ramp` s, lost `skate.stop` s after it stands still, and
   * leaves the same ice under its feet every `path.step` px.
   */
  sneeze: {
    fill: [9, 7], snow: 1.5, reach: [72, 96], r: [15, 19], power: [14, 26], freeze: [1.6, 2.2], knockback: 40,
    path: { r: 13, ttl: 5, every: 0.5, power: [0, 2.5], step: 16, slow: { kind: 'slow', chance: 1, duration: 1, power: 0.35 } },
    skate: { levels: [0, 3], speed: 4, ramp: 0.45, stop: 0.25 },
  },
  /**
   * Cetoddle's line: px walked for the snowball to reach its full size (half as many in the snow), what a full
   * one adds to Ice Spinner's hit and reach, the burst a full one ends in, and Sheer Force: the might the snow adds.
   */
  snowball: { full: [230, 260], snow: 2, power: [1.2, 1.6], area: 0.5, burst: { r: [38, 52], share: 0.6, knockback: 130 }, force: [0.12, 0.2] },
  /**
   * Bergmite's line: an ice plate grows every `every` s up to `cap`, each `armor` and `damageTaken`. Past the cap
   * the growth calves off as a wall ahead; a hit taken breaks a plate off as a wall too (one every `shed` s at
   * most). A wall is `blocks` blocks side by side `dist` px away (further for Avalugg's bulk), each shoving and chilling what touches it and
   * stopping shots. Body Press hits `press` harder per plate.
   */
  fortress: {
    cap: [3, 5], every: [5, 4], armor: 0.6, damageTaken: -0.03, shed: 1.5, press: 0.12, aim: 150,
    wall: { blocks: [3, 5], gap: 13, dist: [30, 40], r: 9, ttl: [6, 8], every: 0.5, power: [2, 3.5], knockback: 80, slow: { kind: 'slow', chance: 1, duration: 0.8, power: 0.5 } },
  },
} as const

/** A toll's ring: the seconds it takes to reach its edge, and how long it shows. */
export const TOLL = { time: 0.3, ttl: 0.46 } as const

/** One of Chingling's bells: where it hangs, the seconds it has left, the seconds to its next toll and how many bells it resonates with. */
export type Bell = { x: number; y: number; left: number; next: number; links: number }

/** Each family's running state on `Player.kitWB`; absent for anyone else. */
export type WinterKitB =
  | { kind: 'chime'; bells: Bell[]; rest: number }
  | { kind: 'sneeze'; meter: number; walked: number; moving: number; still: number; level: number; acc: number }
  | { kind: 'snowball'; snow: number; walked: number; force: boolean }
  | { kind: 'fortress'; plates: number; grow: number; shed: number }

const CREATE = {
  chingling: () => ({ kind: 'chime', bells: [], rest: 0 }),
  cubchoo: () => ({ kind: 'sneeze', meter: 0.4, walked: 0, moving: 0, still: 0, level: 0, acc: 0 }),
  cetoddle: () => ({ kind: 'snowball', snow: 0, walked: 0, force: false }),
  bergmite: () => ({ kind: 'fortress', plates: 0, grow: WINTER_KIT_B.fortress.every[0] / 2, shed: 0 }),
} as const satisfies Partial<Record<PlayableId, () => WinterKitB>>

const hasKit = (id: PlayableId): id is keyof typeof CREATE => id in CREATE

/** The fresh state of a family's mechanic, or null for anyone without one (`createPlayer` then leaves the field out). */
export const createWinterKitB = (starter: PlayableId): WinterKitB | null => (hasKit(starter) ? CREATE[starter]() : null)

/** A by-stage number at `stage`, the last one past the end. */
export const atStage = <T>(values: readonly T[], stage: number): T => values[Math.min(Math.max(0, stage), values.length - 1)]!

/* ---------------- Chingling: the bells ---------------- */

/** Sets every bell's `links`: the other bells within reach, up to the stage's cap. */
export const relink = (bells: Bell[], stage: number) => {
  const C = WINTER_KIT_B.chime
  const reach = dm.sq(atStage(C.link, stage))
  const cap = atStage(C.links, stage)
  for (const b of bells) {
    let n = 0
    for (const o of bells) if (o !== b && dm.sq(o.x - b.x) + dm.sq(o.y - b.y) <= reach) n++
    b.links = Math.min(cap, n)
  }
}

/**
 * A cast at (x, y) leaves a bell: one already hanging within `apart` px rings again (its life whole) instead;
 * past the stage's count the one with the least life left gives way. Links are set anew.
 */
export const leaveBell = (bells: Bell[], x: number, y: number, stage: number) => {
  const C = WINTER_KIT_B.chime
  const life = atStage(C.life, stage)
  const near = bells.find((b) => dm.sq(b.x - x) + dm.sq(b.y - y) <= dm.sq(C.apart))
  if (near) near.left = life
  else {
    if (bells.length >= atStage(C.max, stage)) {
      let oldest = 0
      for (let i = 1; i < bells.length; i++) if (bells[i]!.left < bells[oldest]!.left) oldest = i
      bells.splice(oldest, 1)
    }
    // The first toll comes soon, so a fresh bell reads as one at once.
    bells.push({ x, y, left: life, next: 0.25, links: 0 })
  }
  relink(bells, stage)
}

/** What a toll hits for, before the player's might: the stage's power, more for each bell it resonates with. */
export const tollPower = (stage: number, links: number) => atStage(WINTER_KIT_B.chime.power, stage) * (1 + links * WINTER_KIT_B.chime.bonus)

/** How far a toll reaches: the stage's radius, wider for each bell it resonates with. */
export const tollRadius = (stage: number, links: number) => atStage(WINTER_KIT_B.chime.r, stage) * (1 + links * WINTER_KIT_B.chime.grow)

/** The share of Uproar's damage a bell answers it with. */
export const echoShare = (links: number) => WINTER_KIT_B.chime.echo * (1 + links * WINTER_KIT_B.chime.bonus)

/* ---------------- Cubchoo: the sneeze and the skating ---------------- */

/** The nose after `dt` s: full at 1, faster in the snow. */
export const noseAfter = (meter: number, dt: number, stage: number, snowing: boolean) =>
  Math.min(1, meter + (dt / atStage(WINTER_KIT_B.sneeze.fill, stage)) * (snowing ? WINTER_KIT_B.sneeze.snow : 1))

/** Beartic's skating speed level after `moving` s of walking without a stop (none for Cubchoo). */
export const skateLevel = (moving: number, stage: number) => Math.min(atStage(WINTER_KIT_B.sneeze.skate.levels, stage), Math.floor(moving / WINTER_KIT_B.sneeze.skate.ramp))

/** Where the sneeze's three puffs land along `angle` from (x, y), each wider than the last: a cone `reach` px long. */
export const sneezePuffs = (x: number, y: number, angle: number, reach: number, r: number) =>
  [0.26, 0.58, 0.92].map((k, i) => ({ x: x + dm.cos(angle) * reach * k, y: y + dm.sin(angle) * reach * k, r: r * (0.75 + i * 0.3) }))

/* ---------------- Cetoddle: the snowball ---------------- */

/** The snowball after `walked` more px: full at 1, twice as fast in the snow. */
export const snowAfter = (snow: number, walked: number, stage: number, snowing: boolean) =>
  Math.min(1, snow + (Math.max(0, walked) / atStage(WINTER_KIT_B.snowball.full, stage)) * (snowing ? WINTER_KIT_B.snowball.snow : 1))

/** What the snowball multiplies Ice Spinner's hit by. */
export const spinPower = (snow: number, stage: number) => 1 + Math.min(1, Math.max(0, snow)) * atStage(WINTER_KIT_B.snowball.power, stage)

/** What the snowball multiplies Ice Spinner's reach by. */
export const spinArea = (snow: number) => 1 + Math.min(1, Math.max(0, snow)) * WINTER_KIT_B.snowball.area

/** A snowball this big bursts where Ice Spinner lands. */
export const snowFull = (snow: number) => snow >= 1

/* ---------------- Bergmite: the plates and the walls ---------------- */

/** A plate grows: one more up to the stage's cap; `calved` when it was full already (the growth breaks off as a wall). */
export const plateGrown = (plates: number, stage: number) => {
  const cap = atStage(WINTER_KIT_B.fortress.cap, stage)
  return plates >= cap ? { plates: cap, calved: true } : { plates: plates + 1, calved: false }
}

/** What the plates multiply Body Press's hit by. */
export const pressPower = (plates: number) => 1 + Math.max(0, plates) * WINTER_KIT_B.fortress.press

/** A wall's blocks: side by side across the way (dx, dy) from (x, y), `dist` px out. Straight ahead (down the screen) when the way has no length. */
export const wallBlocks = (x: number, y: number, dx: number, dy: number, stage: number) => {
  const W = WINTER_KIT_B.fortress.wall
  const len = dm.hypot(dx, dy)
  const ux = len > 0 ? dx / len : 0
  const uy = len > 0 ? dy / len : 1
  const n = atStage(W.blocks, stage)
  const dist = atStage(W.dist, stage)
  const cx = x + ux * dist
  const cy = y + uy * dist
  return Array.from({ length: n }, (_, i) => {
    const off = (i - (n - 1) / 2) * W.gap
    return { x: cx - uy * off, y: cy + ux * off }
  })
}

/** The family's bonuses right now, on top of its other stats (`recomputeStats`). */
export const winterKitBDeltas = (kit: WinterKitB | undefined, stage: number): readonly StatDelta[] => {
  if (!kit) return []
  switch (kit.kind) {
    case 'sneeze': return kit.level > 0 ? [{ speed: kit.level * WINTER_KIT_B.sneeze.skate.speed }] : []
    case 'snowball': return kit.force ? [{ might: atStage(WINTER_KIT_B.snowball.force, stage) }] : []
    case 'fortress': return kit.plates > 0 ? [{ armor: kit.plates * WINTER_KIT_B.fortress.armor, damageTaken: kit.plates * WINTER_KIT_B.fortress.damageTaken }] : []
    default: return []
  }
}
