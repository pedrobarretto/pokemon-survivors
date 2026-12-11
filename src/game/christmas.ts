import { CHRISTMAS } from '../data/christmas'
import { brasiliaDay, dayNumber, previousDay, type DayKey } from './day'

/**
 * Natal 2026's calendar (`data/christmas.ts`): where a Brasília day stands to
 * the event and which of its phases it's in. Only day helpers, pure functions
 * of a `YYYY-MM-DD` key (or of a moment handed in): no run rules live here and
 * nothing here reads the clock, so the simulation may ask it about the day its
 * run was dealt (`game/christmasRun.ts`). Shared with the API.
 */

/**
 * Where a day stands to the event: `before` anything shows, `teaser` (the
 * lobby counts down), `open` (an event day), `grace` (the event ended: late
 * gifts, Delibird's stall and the winter decoration stay) or `over`.
 */
export type ChristmasStanding = 'before' | 'teaser' | 'open' | 'grace' | 'over'

export const christmasStanding = (day: DayKey): ChristmasStanding =>
  day < CHRISTMAS.teaser ? 'before' : day < CHRISTMAS.from ? 'teaser' : day <= CHRISTMAS.to ? 'open' : day <= CHRISTMAS.grace ? 'grace' : 'over'

/** Whether `day` is one of the event's days (the grace after it isn't). */
export const isChristmasDay = (day: DayKey) => christmasStanding(day) === 'open'

/** Whether the event shows at all on `day`: from the teaser through the grace. */
export const christmasShows = (day: DayKey) => day >= CHRISTMAS.teaser && day <= CHRISTMAS.grace

/** Whether the winter decoration is up on `day`: from the opening through the grace. */
export const isWinterDay = (day: DayKey) => day >= CHRISTMAS.from && day <= CHRISTMAS.grace

/** Days from `day` until the event opens: positive while the lobby counts down (from `CHRISTMAS.teaser`), else null. */
export const daysToChristmas = (day: DayKey) => (christmasStanding(day) === 'teaser' ? dayNumber(CHRISTMAS.from) - dayNumber(day) : null)

/** Days left in the event from `day` on, today included; null outside it. */
export const christmasDaysLeft = (day: DayKey) => (isChristmasDay(day) ? dayNumber(CHRISTMAS.to) - dayNumber(day) + 1 : null)

/**
 * The event's phase on one of its days: the `first` week, the `second` (from
 * `phases.secondWeek`), the Christmas `night` (every one of its days) and the
 * `last` days after it; null outside the event.
 */
export type ChristmasPhase = 'first' | 'second' | 'night' | 'last'

export const christmasPhase = (day: DayKey): ChristmasPhase | null => {
  if (!isChristmasDay(day)) return null
  const { secondWeek, night } = CHRISTMAS.phases
  return day < secondWeek ? 'first' : day < night.from ? 'second' : day <= night.to ? 'night' : 'last'
}

/** Whether the second week's content is out on `day`: from `phases.secondWeek` to the event's last day. */
export const secondWeekOpen = (day: DayKey) => isChristmasDay(day) && day >= CHRISTMAS.phases.secondWeek

/** Whether `day` is one of the Christmas Night's days (`phases.night`, the Festa de Natal to players). */
export const isChristmasNight = (day: DayKey) => christmasPhase(day) === 'night'

/** The share of the snow already down on the opening day (`snowDepth`). */
const FIRST_SNOW = 0.25

/**
 * How far the snow has come on `day`, from 0 (none) to 1 (everything white):
 * nothing settles before the opening (the teaser only has flakes in the air),
 * the opening day has the edges covered (`FIRST_SNOW`), it grows evenly each
 * day up to the Christmas Night and stays whole through the grace. Looks
 * only: the lobby's meadow, the plaza, the Realm and a run's ground all draw
 * from this one number, so the snow is as deep everywhere on the same day.
 */
export const snowDepth = (day: DayKey): number => {
  if (!isWinterDay(day)) return 0
  const from = dayNumber(CHRISTMAS.from)
  const whole = dayNumber(CHRISTMAS.phases.night.from)
  return Math.min(1, FIRST_SNOW + ((1 - FIRST_SNOW) * (dayNumber(day) - from)) / (whole - from))
}

/* ---------------- The run's day ---------------- */

/**
 * The Christmas run a run starting at `now` plays: its Brasília day on an
 * event day (the run input, `ReplayStart.christmas`), else null. The API deals
 * it with a ranked run's ticket by its own clock.
 */
export const christmasAt = (now: Date): DayKey | null => {
  const day = brasiliaDay(now)
  return isChristmasDay(day) ? day : null
}

/**
 * Whether a run that started at `startedAt` may have played the Christmas run
 * of `day`: an event day, the day the run started or the day before (the menus
 * planned it, or the API dealt its ticket, just before midnight; a ticket's
 * day holds less than a day). A run that isn't a Christmas run always fits.
 */
export const christmasFits = (day: DayKey | null | undefined, startedAt: Date) => {
  if (day === null || day === undefined) return true
  const started = brasiliaDay(startedAt)
  return isChristmasDay(day) && (day === started || day === previousDay(started))
}
