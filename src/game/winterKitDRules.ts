import type { PlayableId } from '../data/hatchlings'

/**
 * Pure numbers and rules of Natal 2026's fourth batch, Bonsly's line
 * (`data/winterFamiliesD.ts`). `winterKitDSystem.ts` runs them on
 * `Player.kitWD`; nothing here touches the game, so each rule is tested on its
 * own (`winterKitDRules.test.ts`). As with the other batches, every bonus is
 * capped and the protection's wait is fixed: the cooldown stat can't shrink it.
 */
export const WINTER_KIT_D = {
  /**
   * Bonsly's Fake Tears: standing still for `settle` s it bursts into tears, a ring out to `r` (× area) that grows
   * in `grow` s, barely hurts (`power`) and leaves the foes it reaches taking `mark.power` more from every hit for
   * `mark.duration` s. Then it can't cry again for `cooldown` s.
   */
  tears: {
    settle: 0.45, cooldown: 7, r: 56, grow: 0.3, power: 3,
    mark: { kind: 'mark', chance: 1, duration: 4, power: 0.2 },
  },
  /**
   * Sudowoodo pretends to be a tree: standing still for `settle` s it freezes in its pose for up to `hold` s. The
   * foes lose track of it and nothing hurts it while it holds (the pose is an immunity window, so it claims the
   * ward). The moment it moves, or the pose runs out, it whacks everything within `r` (× area): `power` at once,
   * up to `1 + bonus` times that after `hold` s posed, shoving the foes back and leaving them fooled (`mark`, Fake
   * Tears' fragility). `iframes` s of grace follow, and the next pose waits `cooldown` s.
   *
   * A Rock type that hates water: in the rain it can't hold still (`wet.hold` of the time) and winds up
   * `wet.charge` times as fast, so the whack peaks all the same.
   */
  pose: {
    settle: 0.55, hold: 2.4, cooldown: 9, iframes: 0.35,
    r: 52, power: 15, bonus: 1.6, knockback: 190, grow: 0.14,
    mark: { kind: 'mark', chance: 1, duration: 5, power: 0.2 },
    wet: { hold: 0.5, charge: 2 },
  },
  /**
   * Rock Throw: each rock is lobbed at a foe within `reach` and lands `fall` s later (`gap` s apart), where it
   * hits everything within `r` (× area); with no foe near it lands `ahead` px the way the player faces. A foe
   * that was fooled (marked) is hit as any other: the mark itself is the bonus.
   */
  rock: { reach: 200, fall: 0.5, gap: 0.14, r: 17, ahead: 60, spread: 18 },
} as const

/**
 * The line's running state on `Player.kitWD`; absent for anyone else. `ready` s until it may cry or pose again;
 * `on` while Sudowoodo holds its pose, `posed` the charge it gathered there (in dry seconds, up to the pose's
 * `hold`), `wet` whether it struck the pose in the rain.
 */
export type WinterKitD = { kind: 'mimic'; ready: number; on: boolean; posed: number; wet: boolean }

const CREATE = {
  bonsly: () => ({ kind: 'mimic', ready: 0, on: false, posed: 0, wet: false }),
} as const satisfies Partial<Record<PlayableId, () => WinterKitD>>

const hasKit = (id: PlayableId): id is keyof typeof CREATE => id in CREATE

/** The fresh state of the family's mechanic, or null for anyone without one (`createPlayer` then leaves the field out). */
export const createWinterKitD = (starter: PlayableId): WinterKitD | null => (hasKit(starter) ? CREATE[starter]() : null)

/** Whether the line poses as a tree at `stage` (Sudowoodo), or only cries (Bonsly). */
export const posesAt = (stage: number) => stage >= 1

/** Whether Bonsly bursts into tears: recharged, and standing still long enough. */
export const tearsReady = (ready: number, still: number) => ready <= 0 && still >= WINTER_KIT_D.tears.settle

/** Whether Sudowoodo strikes its pose: recharged, not posing already, and standing still long enough. */
export const poseReady = (kit: Pick<WinterKitD, 'ready' | 'on'>, still: number) => !kit.on && kit.ready <= 0 && still >= WINTER_KIT_D.pose.settle

/** How long a pose may be held, at most: half as long in the rain. */
export const poseHold = (wet: boolean) => WINTER_KIT_D.pose.hold * (wet ? WINTER_KIT_D.pose.wet.hold : 1)

/** The charge after `dt` s more in the pose: a second a second (twice in the rain), never past the full pose's. */
export const posedAfter = (posed: number, dt: number, wet: boolean) =>
  Math.min(WINTER_KIT_D.pose.hold, posed + dt * (wet ? WINTER_KIT_D.pose.wet.charge : 1))

/** How wound up the pose is, 0 (just struck) to 1 (as long as it can be held). */
export const poseCharge = (posed: number) => Math.min(1, Math.max(0, posed / WINTER_KIT_D.pose.hold))

/** The whack's power as the pose breaks: the base at once, up to `1 + bonus` times it fully wound up. */
export const surprisePower = (posed: number) => WINTER_KIT_D.pose.power * (1 + WINTER_KIT_D.pose.bonus * poseCharge(posed))

/** Whether the whack lands at its peak: the pose was held all the way. */
export const surpriseFull = (posed: number) => poseCharge(posed) >= 1

/** How full the meter under the line reads, 0 to 1: the charge while posing, else how far along the wait is. */
export const mimicFill = (kit: WinterKitD, stage: number) => {
  if (kit.on) return poseCharge(kit.posed)
  const wait = posesAt(stage) ? WINTER_KIT_D.pose.cooldown : WINTER_KIT_D.tears.cooldown
  return 1 - Math.min(1, Math.max(0, kit.ready / wait))
}
