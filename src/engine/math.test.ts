import { describe, expect, it } from 'vitest'
import * as dm from './dmath'
import { dir8, formatTimeExact } from './math'

/** The rounded angle `dir8` stands in for. */
const byAngle = (x: number, y: number) => ((2 - ((dm.round(dm.atan2(y, x) / (Math.PI / 4)) + 8) % 8) + 8) % 8)

describe('dir8', () => {
  it('faces the nearest of the 8 directions, as rounding the angle does', () => {
    for (let k = 0; k < 3600; k++) {
      const angle = (k / 3600) * Math.PI * 2 + 0.0001
      const x = Math.cos(angle) * 37
      const y = Math.sin(angle) * 37
      expect(dir8(x, y), `${k}`).toBe(byAngle(x, y))
    }
  })

  it('reads screen space: down is 0, right 2, up 4, left 6', () => {
    expect([dir8(0, 1), dir8(1, 0), dir8(0, -1), dir8(-1, 0), dir8(0, 0)]).toEqual([0, 2, 4, 6, 2])
    expect([dir8(1, 1), dir8(1, -1), dir8(-1, -1), dir8(-1, 1)]).toEqual([1, 3, 5, 7])
  })
})

describe('formatTimeExact', () => {
  it('tells every tick of the simulation apart, rounded down to the hundredth', () => {
    expect([formatTimeExact(912.29), formatTimeExact(900), formatTimeExact(959.999), formatTimeExact(54_001 / 60)]).toEqual(['15:12.29', '15:00.00', '15:59.99', '15:00.01'])
    const shown = Array.from({ length: 600 }, (_, n) => formatTimeExact((54_000 + n) / 60))
    expect(new Set(shown).size).toBe(600)
  })
})
