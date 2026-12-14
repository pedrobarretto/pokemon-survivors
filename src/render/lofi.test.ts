import { describe, expect, it } from 'vitest'
import { encounter } from './lofi'

describe('lo-fi walk', () => {
  it('pauses both friends together, then lets them pass', () => {
    expect(encounter(5).greeting).toBe(false)
    expect(encounter(6).greeting).toBe(true)
    expect(encounter(9).distance).toBe(encounter(6).distance)
    expect(encounter(10).greeting).toBe(false)
    expect(encounter(12).distance).toBeLessThan(0)
  })

  it('turns around at either end without jumping across the path', () => {
    const position = (t: number) => encounter(t).side * encounter(t).distance
    for (const t of [16, 32]) {
      expect(position(t - 0.001)).toBeCloseTo(position(t), 1)
      expect(encounter(t).side).toBe(-encounter(t - 0.001).side)
    }
  })
})
