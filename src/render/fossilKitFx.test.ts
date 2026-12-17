import { describe, expect, it } from 'vitest'
import { icicleHeight } from './fossilKitFx'

describe("Icicle Crash's icicles (WAV-315)", () => {
  it('fall for the 0.4 s the strike waits, faster and faster, down to the ground', () => {
    const heights = [0.39, 0.3, 0.2, 0.1, 0].map((wait) => icicleHeight(wait)!)
    for (let i = 1; i < heights.length; i++) expect(heights[i]!).toBeLessThan(heights[i - 1]!)
    expect(heights[0]).toBeGreaterThan(60)
    expect(heights[1]! - heights[2]!).toBeLessThan(heights[3]! - heights[4]!)
    expect(heights.at(-1)).toBe(0)
  })

  it('wait their turn unseen, each a little after the last', () => {
    expect(icicleHeight(0.4 + 0.06)).toBeNull()
    expect(icicleHeight(0.4)).toBeNull()
  })
})
