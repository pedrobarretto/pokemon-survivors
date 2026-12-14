import { describe, expect, it } from 'vitest'
import { createRng } from '../engine/rng'
import { friends } from './lofiWalk'

describe('lo-fi walk', () => {
  it('meets face to face, takes turns hopping and rests before leaving', () => {
    const walk = friends(createRng(7))
    expect(walk(1).map(w => w.dir)).toEqual([1, 5])
    expect(walk(6).map(w => [w.dir, w.y, w.walking])).toEqual([[2, 126, false], [6, 126, false]])
    expect(walk(6.65).map(w => w.hop)).toEqual([5, 0])
    expect(walk(7.55).map(w => w.hop)).toEqual([0, 5])
    expect(walk(8.9).every(w => !w.walking)).toBe(true)
  })

  it('wanders at lobby speed without crossing scenery, including after a long frame', () => {
    for (let seed = 0; seed < 30; seed++) {
      const walk = friends(createRng(seed))
      let previous = walk(9)
      for (let t = 9.5; t <= 32; t += 0.5) {
        const pair = walk(t)
        for (const w of pair) {
          const from = previous.find(p => p.i === w.i)!
          expect(Math.hypot(w.x - from.x, w.y - from.y)).toBeLessThanOrEqual(11.001)
          expect(w.y >= 104 && w.y <= 151).toBe(true)
          expect(w.i ? w.x >= 174 && w.x <= 298 : w.x >= 22 && w.x <= 146).toBe(true)
        }
        previous = pair
      }
    }
  })
})
