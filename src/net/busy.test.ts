import { describe, expect, it } from 'vitest'
import { backoff, busyStatus, chunkWaits } from './busy'

describe('the API\'s busy answer (WAV-316)', () => {
  it('tells a chunk of a game from before this busy with the 401 it sends again, everything else with a 503', () => {
    expect(busyStatus(true, false)).toBe(401)
    expect(busyStatus(true, true)).toBe(503)
    expect(busyStatus(false, false)).toBe(503)
  })

  it('keeps a chunk for no connection, an expired session and a temporary refusal, and drops it on a refusal for good', () => {
    expect([0, 401, 429, 502, 503, 504].every(chunkWaits)).toBe(true)
    expect([200, 400, 403, 404, 409, 422, 500].some(chunkWaits)).toBe(false)
  })

  it('doubles the wait up to its cap and draws it between half and all of it, never under the floor', () => {
    expect([1, 2, 3, 4, 5, 6, 40].map((n) => backoff(n, 2000, 30_000, 0.999))).toEqual([1999, 3998, 7996, 15_992, 29_985, 29_985, 29_985])
    expect([1, 2, 3, 4, 5, 6].map((n) => backoff(n, 2000, 30_000, 0))).toEqual([1000, 2000, 4000, 8000, 15_000, 15_000])
    expect(backoff(1, 2000, 30_000, 0, 2000)).toBe(2000)
  })
})
