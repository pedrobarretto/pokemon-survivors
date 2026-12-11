import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { dayNumber } from '../game/day'
import { ORNAMENTS, ORNAMENTS_WHOLE, ornamentsHungOn, ornamentsOn } from './realmNatalTree'

describe("the community tree's ornaments", () => {
  it('are all hung by the first day of the Christmas Night, 12-22, and stay', () => {
    expect(ORNAMENTS_WHOLE).toBe(dayNumber('2026-12-22') - dayNumber(CHRISTMAS.from))
    expect(ornamentsOn(ORNAMENTS_WHOLE - 1)).toBeLessThan(ORNAMENTS.length)
    expect(ornamentsOn(ORNAMENTS_WHOLE)).toBe(ORNAMENTS.length)
    expect(ornamentsOn(dayNumber(CHRISTMAS.grace) - dayNumber(CHRISTMAS.from))).toBe(ORNAMENTS.length)
    expect(ornamentsOn(-1)).toBe(0)
  })

  it('go up one or two a day from the opening, each once, then none', () => {
    const hung: number[] = []
    for (let day = 0; day <= ORNAMENTS_WHOLE; day++) {
      const today = ornamentsHungOn(day)
      expect(today.length, `day ${day}`).toBeGreaterThanOrEqual(1)
      expect(today.length, `day ${day}`).toBeLessThanOrEqual(2)
      hung.push(...today)
      expect(ornamentsOn(day)).toBe(hung.length)
    }
    expect(hung).toEqual(ORNAMENTS.map((_, i) => i))
    expect(ornamentsHungOn(ORNAMENTS_WHOLE + 1)).toEqual([])
    expect(ornamentsHungOn(-1)).toEqual([])
  })
})
