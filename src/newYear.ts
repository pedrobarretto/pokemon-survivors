import { NEW_YEAR } from './data/newYear'

/**
 * When New Year's fireworks play, pure and shared by the lobby and the Poké
 * Realm. Everything follows the device's own midnight (`new Date(year, 0, 1)`
 * is local time), asked again each frame, so a game left open rolls through
 * the countdown, the show and the end of the day by itself.
 */

/** No device clock is on January 1 before this instant nor after the other (UTC+14 to UTC-12): most frames of the year stop here. */
const EARLIEST = Date.UTC(NEW_YEAR.year - 1, 11, 31, 9)
const LATEST = Date.UTC(NEW_YEAR.year, 0, 2, 13)

/** Where `now` (ms) stands on the device's clock: `at` s from its midnight (negative in the countdown), `left` s until January 1 ends. */
export type NewYearClock = { phase: 'off' } | { phase: 'countdown' | 'day'; at: number; left: number }

const OFF = { phase: 'off' } as const

export const newYearClock = (now: number): NewYearClock => {
  if (now < EARLIEST || now > LATEST) return OFF
  const from = new Date(NEW_YEAR.year, 0, 1).getTime()
  const to = new Date(NEW_YEAR.year, 0, 2).getTime()
  const at = (now - from) / 1000
  if (at < -NEW_YEAR.countdown || now >= to) return OFF
  return { phase: at < 0 ? 'countdown' : 'day', at, left: (to - now) / 1000 }
}

/** Whether it's January 1 on the device: what a run's one line asks. */
export const isNewYearDay = (now: number) => newYearClock(now).phase === 'day'

/** A place's show: when it started (ms, null while it hasn't) and the last frame it was on screen. */
export type ShowState = { start: number | null; last: number }

export const createShow = (): ShowState => ({ start: null, last: -Infinity })

/**
 * What a place shows this frame. `t`: s into the show (negative counting
 * down), or s into the day in the `light` hours. `dusk`: 1, easing to 0 as
 * January 1 ends.
 */
export type ShowFrame = { phase: 'off' | 'countdown' | 'show' | 'light'; t: number; dusk: number }

const QUIET: ShowFrame = { phase: 'off', t: 0, dusk: 0 }

/** Away from the screen this long (ms: a run, a hidden tab), a show not seen yet starts over. */
const AWAY = 4000

/**
 * Steps a place's show to `now` (ms). At midnight it plays for whoever is
 * there; on January 1 it plays from its start on the first visit (once
 * `ready`: nothing open over it), until `seen`; after it, light fireworks to
 * the end of the day. A show that wouldn't fit before the day ends isn't
 * started.
 */
export const stepShow = (s: ShowState, now: number, seen: boolean, ready: boolean): ShowFrame => {
  const clock = newYearClock(now)
  if (clock.phase === 'off') {
    s.start = null
    return QUIET
  }
  const away = now - s.last > AWAY || now < s.last
  s.last = now
  if (clock.phase === 'countdown') {
    s.start = now - clock.at * 1000
    return { phase: 'countdown', t: clock.at, dusk: 1 }
  }
  const { length } = NEW_YEAR.show
  const over = s.start !== null && now - s.start >= length * 1000
  if (!seen && (away || over)) s.start = null
  if (s.start === null && !seen && ready && clock.left > length + NEW_YEAR.leave) s.start = now
  const dusk = Math.min(1, clock.left / NEW_YEAR.leave)
  const t = s.start === null ? length : (now - s.start) / 1000
  return t >= 0 && t < length ? { phase: 'show', t, dusk } : { phase: 'light', t: clock.at, dusk }
}
