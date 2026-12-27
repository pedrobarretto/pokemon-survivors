import { describe, expect, it } from 'vitest'
import type { BugError } from './game/bugReport'
import { errorBrokeIt, latestWatch } from './runWatch'

const at = (seconds: number) => new Date(Date.UTC(2026, 11, 27, 12, 0, seconds)).toISOString()
const error = (seconds: number): BugError => ({ kind: 'error', message: 'boom', source: '', stack: '', at: at(seconds) })

describe('latestWatch', () => {
  const playing = { at: at(10), run: {} }

  it('goes by the later record: a killed browser brings back an old localStorage', () => {
    expect(latestWatch(playing, { at: at(40), gone: true })).toBeNull()
    expect(latestWatch(playing, { at: at(40), hidden: true })).toEqual({ at: at(40), hidden: true })
    expect(latestWatch(null, { at: at(40), run: {} })).toEqual({ at: at(40), run: {} })
  })

  it('keeps localStorage where the mirror is missing, older or as old', () => {
    expect(latestWatch(playing, null)).toBe(playing)
    expect(latestWatch(playing, { at: at(4), gone: true })).toBe(playing)
    expect(latestWatch(playing, { at: at(10), gone: true })).toBe(playing)
    expect(latestWatch(null, null)).toBeNull()
    expect(latestWatch('junk', { at: 'never' })).toBeNull()
  })
})

describe('errorBrokeIt', () => {
  it('is no when the run played on after the error', () => {
    expect(errorBrokeIt(null, at(60), null, 60)).toBe(false)
    expect(errorBrokeIt(error(10), at(60), 10, 58)).toBe(false)
    // The rift the error came in was left since, its seconds gone from the count.
    expect(errorBrokeIt(error(10), at(60), 90, 40)).toBe(false)
  })

  it('is yes when the run stood still after it, or it only just came', () => {
    expect(errorBrokeIt(error(10), at(60), 10, 10)).toBe(true)
    expect(errorBrokeIt(error(57), at(60), 50, 53)).toBe(true)
  })

  it('counts an error from a build before the run was measured', () => {
    expect(errorBrokeIt(error(10), at(60), null, 58)).toBe(true)
  })
})
