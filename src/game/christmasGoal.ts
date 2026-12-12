import { GOAL_PRIZES, GOAL_STAGES, XMAS_ECONOMY } from '../data/christmasEconomy'
import { isWinterDay } from './christmas'
import { goalStanding, type GoalRules, type GoalStanding } from './communityGoal'
import { isDayKey, type DayKey } from './day'
import type { Gift, GiftContent } from './gifts'
import { isRecord, wholeNumber } from './parse'

/**
 * Natal 2026's Meta da comunidade (`XMAS_ECONOMY.goal`), shared by the game
 * and the API. The API sums every account's presents (`GET /present-goal`),
 * each up to the cap and banned players' left out, and keeps the highest sum
 * it ever saw, so a stage reached stays reached. The game turns the stages
 * into Mystery Gifts for everyone, guests included, the way a Festival da
 * Praça's pot does (`game/festival.ts`): no row per player in the API's
 * `gifts`. The API vouches for them on every push from the sum it keeps
 * (`goalGiftsVouched`), so an edited save can't give itself the Christmas
 * frame. The last stage's gift waits for `goal.finalFrom` on the API's clock,
 * never the device's. Pure.
 */

/** The goal as `GoalRules`: its five stages and the cap per account. */
export const PRESENT_RULES: GoalRules = XMAS_ECONOMY.goal

/**
 * What the API knows of the goal: the presents counted (the highest sum so
 * far), its own Brasília `day` (the one the last stage's gift follows) and
 * the day each stage was reached (null while it isn't).
 */
export type PresentGoal = { presents: number; day: DayKey; reached: readonly (DayKey | null)[] }

/** `GET /present-goal`'s answer, or null when it isn't one. Only the count and the days are read: the stages are this build's. */
export const parsePresentGoal = (v: unknown): PresentGoal | null => {
  if (!isRecord(v) || typeof v.presents !== 'number' || !isDayKey(v.day)) return null
  const days: readonly unknown[] = Array.isArray(v.reached) ? v.reached : []
  return { presents: wholeNumber(v.presents), day: v.day, reached: Array.from({ length: GOAL_STAGES }, (_, i) => (isDayKey(days[i]) ? days[i] : null)) }
}

/** Where `presents` counted stand to the goal. */
export const presentStanding = (presents: number): GoalStanding => goalStanding(PRESENT_RULES, presents)

/** Whether the last stage's gift is out on `day`: never before `goal.finalFrom`, whatever the count. */
export const finalPrizeOut = (day: DayKey) => day >= XMAS_ECONOMY.goal.finalFrom

/** Whether stage `index` (0 the first) pays its gift with `presents` counted on `day`: reached, and for the last one its day come. */
export const stagePays = (index: number, presents: number, day: DayKey) => presents >= (PRESENT_RULES.stages[index] ?? Infinity) && (index < GOAL_STAGES - 1 || finalPrizeOut(day))

/** A stage's Mystery Gift id (`natal2026:goal:0`…): the save keeps it once applied, so each lands once (on any device). */
export const goalGiftId = (index: number) => `natal2026:goal:${index}`

/** Whether a gift id is one of the goal's, made by the game rather than listed by the API. */
export const isGoalGift = (id: string) => id.startsWith('natal2026:goal:')

/** Whether the stages' gifts can still be opened on `day`: from the opening through the grace. */
export const goalClaimOpen = (day: DayKey) => isWinterDay(day)

/** Every stage's gift that `goal` pays, with its id. */
const paid = (goal: Pick<PresentGoal, 'presents' | 'day'>): { id: string; index: number; content: GiftContent }[] =>
  GOAL_PRIZES.flatMap((content, index) => (stagePays(index, goal.presents, goal.day) ? [{ id: goalGiftId(index), index, content }] : []))

/**
 * The goal's gifts waiting to be opened: the stages `goal` pays that the save
 * didn't apply yet, while the claim window is open on the API's day. None
 * before the API answered (`goal` null).
 */
export const goalGifts = (save: { gifts: readonly string[] }, goal: Pick<PresentGoal, 'presents' | 'day'> | null): Gift[] =>
  goal && goalClaimOpen(goal.day) ? paid(goal).flatMap((g) => (save.gifts.includes(g.id) ? [] : [{ id: g.id, content: g.content, reason: { kind: 'christmasGoal', stage: g.index + 1 } } satisfies Gift])) : []

/**
 * The goal's gifts the save applied that the API's own sum backs, as
 * `keepGiven` takes them (whatever the day after: a frame once opened
 * stays). Run on every push with the sum the API keeps and its own day.
 */
export const goalGiftsVouched = (save: { gifts: readonly string[] }, goal: Pick<PresentGoal, 'presents' | 'day'>): Pick<Gift, 'id' | 'content'>[] =>
  paid(goal).flatMap((g) => (save.gifts.includes(g.id) ? [{ id: g.id, content: g.content }] : []))
