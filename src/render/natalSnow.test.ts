import { describe, expect, it } from 'vitest'
import { snowAt, snowLook } from './natalSnow'
import { meadowPath } from './world'

const HOME = { x: 4000, y: 4000 }

/** The share of a square's grass (off the paths) the snow lies thick on: `half` px each way from `at`, sampled on a grid. */
const share = (depth: number, at: { x: number; y: number }, half: number) => {
  const look = snowLook(depth, HOME)
  let snowy = 0
  let grass = 0
  for (let y = at.y - half; y <= at.y + half; y += 9) {
    for (let x = at.x - half; x <= at.x + half; x += 9) {
      if (meadowPath(x, y)) continue
      grass++
      if (snowAt(look, x, y)) snowy++
    }
  }
  return snowy / grass
}

describe('the snow on the meadow', () => {
  it('lies nowhere before it starts and everywhere once it is whole', () => {
    expect(share(1, HOME, 300)).toBe(1)
    expect(share(1, { x: HOME.x + 900, y: HOME.y - 700 }, 300)).toBe(1)
  })

  it('gains ground as the days go', () => {
    const depths = [0.25, 0.4, 0.55, 0.7, 0.85, 1]
    const shares = depths.map((d) => share(d, HOME, 320))
    for (let i = 1; i < shares.length; i++) expect(shares[i]!).toBeGreaterThanOrEqual(shares[i - 1]!)
    expect(shares[0]!).toBeLessThan(0.6)
  })

  it('keeps to the edges on the opening day: home stays greener than the meadow far from it', () => {
    const near = share(0.25, HOME, 70)
    const far = share(0.25, { x: HOME.x + 800, y: HOME.y + 600 }, 300)
    expect(near).toBeLessThan(0.25)
    expect(far).toBeGreaterThan(near + 0.3)
  })
})
