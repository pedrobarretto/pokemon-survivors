import { describe, expect, it } from 'vitest'
import { FLASH_GAP, flashLimit, limitFlash, SOFT_FLASH, softFlash } from './flashes'

describe('softFlash', () => {
  it('scales a screen flash down to the soft ceiling', () => {
    expect(softFlash(1)).toBe(SOFT_FLASH)
    expect(softFlash(0.5)).toBeCloseTo(SOFT_FLASH / 2)
    expect(softFlash(3)).toBe(SOFT_FLASH)
    expect(softFlash(-1)).toBe(0)
    expect(SOFT_FLASH).toBeLessThanOrEqual(0.4)
  })
})

describe('limitFlash', () => {
  it('draws the simulation flash soft and follows it down', () => {
    const limit = flashLimit()
    expect(limitFlash(limit, 1, 10)).toBe(SOFT_FLASH)
    expect(limitFlash(limit, 0.5, 10.2)).toBeCloseTo(SOFT_FLASH / 2)
    expect(limitFlash(limit, 0, 10.4)).toBe(0)
  })

  it('never rises more than 3 times a second, whatever sets the flash off', () => {
    const limit = flashLimit()
    // The simulation re-fires a full flash every 60 Hz frame and lets it fall to nothing in between: a strobe.
    let rises = 0
    let before = 0
    for (let frame = 0; frame < 600; frame++) {
      const t = frame / 60
      const alpha = limitFlash(limit, frame % 2 === 0 ? 1 : 0, t)
      if (alpha > before) rises++
      before = alpha
    }
    // Ten seconds: at most one rise per FLASH_GAP.
    expect(rises).toBeLessThanOrEqual(Math.ceil(10 / FLASH_GAP))
    expect(1 / FLASH_GAP).toBeLessThanOrEqual(3)
  })

  it('holds what it drew through a rise that comes too soon', () => {
    const limit = flashLimit()
    limitFlash(limit, 0.3, 0)
    expect(limitFlash(limit, 1, 0.1)).toBeCloseTo(softFlash(0.3))
    expect(limitFlash(limit, 1, 0.1 + FLASH_GAP)).toBe(SOFT_FLASH)
  })
})
