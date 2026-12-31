import { afterEach, describe, expect, it } from 'vitest'
import { NEW_YEAR } from './data/newYear'
import { createShow, isNewYearDay, newYearClock, stepShow } from './newYear'

/** The test's own time zone, moved by the variable Node reads its clock's from (its types aren't in the game's). */
const { env } = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process
const home = env.TZ
afterEach(() => {
  env.TZ = home
})

/** Midnight of January 1, 2027 in each zone, as the instant it is everywhere. */
const ZONES = [
  ['Pacific/Kiritimati', '2026-12-31T10:00:00Z'],
  ['Asia/Taipei', '2026-12-31T16:00:00Z'],
  ['Europe/Paris', '2026-12-31T23:00:00Z'],
  ['America/Sao_Paulo', '2027-01-01T03:00:00Z'],
  ['America/Los_Angeles', '2027-01-01T08:00:00Z'],
  ['Pacific/Pago_Pago', '2027-01-01T11:00:00Z'],
] as const

const S = 1000

describe.each(ZONES)('New Year in %s', (zone, instant) => {
  const midnight = Date.parse(instant)
  const inZone = <T>(run: () => T) => {
    env.TZ = zone
    return run()
  }

  it('counts down the last ten seconds and turns at the device’s own midnight', () =>
    inZone(() => {
      expect(newYearClock(midnight - 10.5 * S).phase).toBe('off')
      expect(newYearClock(midnight - 10 * S)).toMatchObject({ phase: 'countdown', at: -10 })
      expect(newYearClock(midnight - 1)).toMatchObject({ phase: 'countdown' })
      expect(newYearClock(midnight)).toMatchObject({ phase: 'day', at: 0, left: 86_400 })
      expect(isNewYearDay(midnight - 1)).toBe(false)
      expect(isNewYearDay(midnight)).toBe(true)
    }))

  it('ends with January 1 there, on its own', () =>
    inZone(() => {
      const end = midnight + 86_400 * S
      expect(newYearClock(end - 1).phase).toBe('day')
      expect(newYearClock(end).phase).toBe('off')
      expect(newYearClock(end + 30 * 86_400 * S).phase).toBe('off')
    }))
})

/** Steps a show every 50 ms from `from` to `to` (s from midnight), marking it seen as the shell does; returns the phases met, in order, and when each began. */
const play = (midnight: number, from: number, to: number, seenAt: { on: boolean }, state = createShow(), ready: (at: number) => boolean = () => true) => {
  const met: { phase: string; at: number; t: number }[] = []
  for (let at = from; at <= to; at += 0.05) {
    const f = stepShow(state, midnight + at * S, seenAt.on, ready(at))
    if (f.phase === 'show' && f.t >= NEW_YEAR.show.seen && ready(at)) seenAt.on = true
    if (met.at(-1)?.phase !== f.phase) met.push({ phase: f.phase, at: Math.round(at * 10) / 10, t: Math.round(f.t * 10) / 10 })
  }
  return met
}

describe('the show', () => {
  const midnight = Date.parse('2027-01-01T03:00:00Z')

  it('rolls from the countdown into the show and the light hours with the game open', () => {
    env.TZ = 'America/Sao_Paulo'
    expect(play(midnight, -15, 80, { on: false })).toEqual([
      { phase: 'off', at: -15, t: 0 },
      { phase: 'countdown', at: -10, t: -10 },
      { phase: 'show', at: 0, t: 0 },
      { phase: 'light', at: 60, t: 60 },
    ])
  })

  it('plays whole on the first visit of the day, once nothing is open over it, then never again', () => {
    env.TZ = 'America/Sao_Paulo'
    const seen = { on: false }
    const noon = 12 * 3600
    const met = play(midnight, noon, noon + 80, seen, createShow(), (at) => at > noon + 5)
    expect(met.map((m) => m.phase)).toEqual(['light', 'show', 'light'])
    expect(met[1]!.t).toBe(0)
    expect(met[1]!.at).toBeCloseTo(noon + 5, 0)
    expect(seen.on).toBe(true)
    expect(play(midnight, noon + 100, noon + 130, seen).map((m) => m.phase)).toEqual(['light'])
  })

  it('starts over for who left before the year stood in the sky', () => {
    env.TZ = 'America/Sao_Paulo'
    const seen = { on: false }
    const state = createShow()
    play(midnight, -10, 12, seen, state)
    expect(seen.on).toBe(false)
    expect(play(midnight, 300, 310, seen, state)[0]).toMatchObject({ phase: 'show', t: 0 })
  })

  it('goes on where it was after a blink away', () => {
    env.TZ = 'America/Sao_Paulo'
    const state = createShow()
    play(midnight, -10, 12, { on: false }, state)
    expect(play(midnight, 14, 15, { on: false }, state)[0]).toMatchObject({ phase: 'show', t: 14 })
  })

  it('is never cut by the end of the day, whose last seconds let the night go', () => {
    env.TZ = 'America/Sao_Paulo'
    const day = 86_400
    expect(play(midnight, day - 40, day + 5, { on: false }).map((m) => m.phase)).toEqual(['light', 'off'])
    const at = (s: number) => stepShow(createShow(), midnight + s * S, true, true).dusk
    expect(at(day - 60)).toBe(1)
    expect(at(day - 3)).toBeCloseTo(0.5)
    expect(at(day - 0.01)).toBeLessThan(0.01)
  })
})
