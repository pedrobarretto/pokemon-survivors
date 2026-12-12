import { describe, expect, it } from 'vitest'
import { hearthIn, largestClump } from './chaletHearth'
import { decodePng } from './wearPng'
import FIREPLACE from '../../public/assets/realm/chalet/fireplace.png?inline'

/** The fireplace's picture, as its bytes. */
const fireplacePng = () => Uint8Array.from(atob(FIREPLACE.slice(FIREPLACE.indexOf(',') + 1)), (c) => c.charCodeAt(0))

describe('the chalet hearth', () => {
  it('keeps the biggest clump and leaves strays out', () => {
    const fire = [0, 1, 2, 3].flatMap((x) => [{ x: 10 + x, y: 20 }, { x: 10 + x, y: 23 }])
    expect(largestClump([...fire, { x: 40, y: 2 }, { x: 19, y: 20 }], 4)).toEqual(fire)
    expect(largestClump([], 4)).toEqual([])
  })

  it("finds the fire inside the fireplace's opening, never over its stones", () => {
    const { w, h, rgba } = decodePng(fireplacePng())
    const at = hearthIn(rgba, w, h)!
    // The opening, measured from the picture: the dark recess between the stones (x 33..76, y 65..96).
    // A stocking's yellow stripe at (87, 56) once stretched the box to the right-hand stones.
    expect(at.x).toBeGreaterThanOrEqual(33)
    expect(at.x + at.w - 1).toBeLessThanOrEqual(76)
    expect(at.y).toBeGreaterThanOrEqual(65)
    expect(at.y + at.h - 1).toBeLessThanOrEqual(96)
  })
})
