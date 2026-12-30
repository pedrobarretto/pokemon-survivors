import { describe, expect, it } from 'vitest'
import { christmasStanding, isWinterDay, snowDepth } from '../game/christmas'
import { decorSnow, isDecorDay, isLeftoverDay, NATAL_DECOR } from './natalDecor'
import { CHRISTMAS } from './christmas'

const days = (from: string, to: string) => {
  const out: string[] = []
  for (let t = Date.parse(`${from}T12:00Z`); t <= Date.parse(`${to}T12:00Z`); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10))
  return out
}

describe("Natal 2026's decoration", () => {
  it('is up from the opening day through the last event day, its snow as deep as the event says', () => {
    for (const day of days(CHRISTMAS.from, NATAL_DECOR.to)) {
      expect(isDecorDay(day), day).toBe(true)
      expect(isLeftoverDay(day), day).toBe(false)
      expect(decorSnow(day), day).toBe(snowDepth(day))
    }
    expect(isDecorDay('2026-12-11')).toBe(false)
  })

  it('comes down with no snow for the rest of the grace, while the event keeps what it promised', () => {
    const grace = days('2026-12-29', '2027-01-04')
    expect(CHRISTMAS.grace).toBe(grace.at(-1))
    for (const day of grace) {
      expect(isDecorDay(day), day).toBe(false)
      expect(isLeftoverDay(day), day).toBe(true)
      expect(decorSnow(day), day).toBe(0)
      // The chalet, the late presents and the stall ask these, which this never moves.
      expect(isWinterDay(day), day).toBe(true)
      expect(christmasStanding(day), day).toBe('grace')
    }
  })

  it('leaves nothing standing once the grace ends', () => {
    for (const day of ['2027-01-05', '2027-12-25']) {
      expect(isDecorDay(day)).toBe(false)
      expect(isLeftoverDay(day)).toBe(false)
      expect(decorSnow(day)).toBe(0)
    }
  })
})
