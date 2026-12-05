import { CHRISTMAS } from '../data/christmas'
import { XMAS_DAILY_POOL, XMAS_ECONOMY, XMAS_WEEKLY_POOL, type XmasGoal, type XmasMissionTemplate } from '../data/christmasEconomy'
import { createRng, pick, seedFrom, type Rng } from '../engine/rng'
import { isChristmasDay } from './christmas'
import type { ChristmasBoard, ChristmasSave } from './christmasSave'
import { addDays, dayNumber, type DayKey } from './day'
import { BEST_GOALS, goalValue } from './missions'
import type { RunSummary } from './tally'

/**
 * Natal 2026's missions: on the event's days, beside the game's own daily
 * and weekly missions (never instead of them), a couple a day and one per
 * stretch of the event, drawn from the Brasília day so everyone gets the same
 * and paid in presents (into what the save earned, so they count for the Saco
 * do Delibird and the Meta da comunidade). Their progress is in
 * `Save.christmas.missions`. Pure; the shell records runs into them
 * (`recordRun` in `game/meta.ts`).
 */

export type XmasPeriod = 'daily' | 'weekly'

export const XMAS_PERIODS: readonly XmasPeriod[] = ['daily', 'weekly']

/** A Christmas mission: its goal and target, and the presents it pays. */
export type XmasMission = { id: string; period: XmasPeriod; goal: XmasGoal; target: number; reward: number }

/**
 * The event's stretch a day is in, by its first day: up to the second week
 * (`CHRISTMAS.from`), or from it to the last day (`phases.secondWeek`). The
 * "weekly" mission is one per stretch. Null outside the event.
 */
export const missionStretch = (day: DayKey): DayKey | null => (!isChristmasDay(day) ? null : day < CHRISTMAS.phases.secondWeek ? CHRISTMAS.from : CHRISTMAS.phases.secondWeek)

/** Key of the period holding `day`: the day, or its stretch's first day; null outside the event. */
export const xmasPeriodKey = (period: XmasPeriod, day: DayKey): string | null => (period === 'daily' ? (isChristmasDay(day) ? day : null) : missionStretch(day))

/** Days a period still has from `day` on, today included: 1 for a day's missions, the rest of the stretch for the weekly. */
export const xmasDaysLeft = (period: XmasPeriod, day: DayKey) => {
  if (period === 'daily') return 1
  const end = missionStretch(day) === CHRISTMAS.from ? addDays(CHRISTMAS.phases.secondWeek, -1) : CHRISTMAS.to
  return Math.max(1, dayNumber(end) - dayNumber(day) + 1)
}

/** The first `n` items of a seeded shuffle. */
const sample = <T>(rng: Rng, items: readonly T[], n: number) => {
  const rest = [...items]
  return Array.from({ length: Math.min(n, rest.length) }, () => rest.splice(Math.floor(rng() * rest.length), 1)[0]!)
}

const POOLS: Record<XmasPeriod, readonly XmasMissionTemplate[]> = { daily: XMAS_DAILY_POOL, weekly: XMAS_WEEKLY_POOL }

/** Stable id of a goal and target, e.g. `typeKills:ice:60`: progress is stored under it. */
const missionId = (goal: XmasGoal, target: number) => [...Object.values(goal), target].join(':')

/** The Christmas missions of the period holding `day`, one per drawn template, seeded by the period's key. None outside the event. */
export const drawXmasMissions = (period: XmasPeriod, day: DayKey): XmasMission[] => {
  const key = xmasPeriodKey(period, day)
  if (key === null) return []
  const rng = createRng(seedFrom(`natal:${period}:${key}`))
  return sample(rng, POOLS[period], XMAS_ECONOMY.missions.slots[period]).map((template) => {
    const goal = pick(rng, template.goals)
    const [target, reward] = pick(rng, template.tiers)
    return { id: missionId(goal, target), period, goal, target, reward }
  })
}

/** What a run is worth towards a Christmas goal: the presents it collected, or the game's own count (`goalValue`). */
export const xmasGoalValue = (goal: XmasGoal, s: RunSummary) => (goal.kind === 'presents' ? s.presents : goalValue(goal, s))

/** The board of the period keyed `key`: a board from an older period starts over. */
const boardFor = (c: ChristmasSave, period: XmasPeriod, key: string): ChristmasBoard => (c.missions[period].key === key ? c.missions[period] : { key, progress: {} })

export type XmasMissionStatus = XmasMission & { progress: number; done: boolean }

/** Today's and this stretch's Christmas missions with their progress, the day's first. None outside the event. */
export const xmasMissionStatus = (c: ChristmasSave, day: DayKey): XmasMissionStatus[] =>
  XMAS_PERIODS.flatMap((period) => {
    const key = xmasPeriodKey(period, day)
    if (key === null) return []
    const board = boardFor(c, period, key)
    return drawXmasMissions(period, day).map((m) => {
      const progress = Math.min(m.target, board.progress[m.id] ?? 0)
      return { ...m, progress, done: progress >= m.target }
    })
  })

/**
 * Adds a run to the event's boards on `day` and pays the missions it
 * completed in presents (into what the save earned). `before` is what was
 * already recorded for this same run (a victory is recorded, then the run may
 * go on in endless mode): only the difference counts, so recording the same
 * summary twice changes nothing. Outside the event nothing changes.
 */
export const recordXmasMissions = (c: ChristmasSave, summary: RunSummary, before: RunSummary | null, day: DayKey): { christmas: ChristmasSave; completed: XmasMission[]; presents: number } => {
  const completed: XmasMission[] = []
  let missions = c.missions
  let moved = false
  for (const period of XMAS_PERIODS) {
    const key = xmasPeriodKey(period, day)
    if (key === null) continue
    const board = boardFor(c, period, key)
    const progress = { ...board.progress }
    for (const m of drawXmasMissions(period, day)) {
      const was = progress[m.id] ?? 0
      if (was >= m.target) continue
      const now = xmasGoalValue(m.goal, summary)
      const next = m.goal.kind !== 'presents' && BEST_GOALS.has(m.goal.kind) ? now : was + now - (before ? xmasGoalValue(m.goal, before) : 0)
      const value = Math.min(m.target, Math.max(was, next))
      if (value === was) continue
      progress[m.id] = value
      moved = true
      if (value >= m.target) completed.push(m)
    }
    missions = { ...missions, [period]: { key, progress } }
  }
  const presents = completed.reduce((sum, m) => sum + m.reward, 0)
  return !moved ? { christmas: c, completed, presents } : { christmas: { ...c, missions, presents: c.presents + presents }, completed, presents }
}
