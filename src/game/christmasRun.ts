import { isChristmasDay, isChristmasNight, secondWeekOpen } from './christmas'
import type { DayKey } from './day'

/**
 * A Christmas run (Natal 2026, `data/christmas.ts`): a run started on an event
 * day, a run input like the outbreak (`ReplayStart.christmas`, the Brasília
 * day it was dealt for: with a ranked run's ticket by the API's clock, checked
 * with `christmasFits`; a co-op room's `christmas` setting, set by the host's
 * Start). Everything the event changes in a run hangs from `Game.christmas`,
 * null in every other run, so those play bit for bit as they did. The
 * simulation never reads the clock: what depends on the day (the Christmas
 * Night, the second week) is worked out once from the day dealt, here.
 */
export type ChristmasRun = {
  /** The Brasília day the run was dealt for: the shell draws its snow as deep as that day's (`snowDepth`). */
  day: DayKey
  /** The Christmas Night (24 and 25/12): presents count double, and the shell lights the aurora. */
  night: boolean
  /** The event's second week is open (from 19/12): what the fronts stacked on this one bring from then on. */
  secondWeek: boolean
  /** Presents collected this run, the team's in co-op: banked into the save at the end (`Save.christmas.presents`). */
  presents: number
}

/** The Christmas side of a run dealt for `day`: null for any run outside the event's days. */
export const createChristmasRun = (day: DayKey | null): ChristmasRun | null =>
  day !== null && isChristmasDay(day) ? { day, night: isChristmasNight(day), secondWeek: secondWeekOpen(day), presents: 0 } : null
