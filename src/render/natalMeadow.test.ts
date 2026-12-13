import { describe, expect, it } from 'vitest'
import { arrange, boxOf, placeWinter, type Winter } from './natalMeadow'

/** A lobby's covers as `lobbyCovers` measures them (view px), the cast's box last: left, top, right, bottom. */
const lobby = (boxes: readonly (readonly [number, number, number, number])[]) => boxes.map(([left, top, right, bottom]) => ({ left, top, right, bottom }))

/** The three layouts, measured on a 390×844 phone upright and sideways and on a 1440×900 desktop. */
const LAYOUTS = {
  narrow: {
    w: 234,
    h: 508,
    covers: lobby([[6, 6, 77, 37], [130, 7, 161, 36], [166, 7, 194, 36], [199, 7, 228, 36], [-2, 41, 236, 91], [49, 97, 185, 131], [46, 134, 109, 160], [113, 134, 188, 160], [6, 209, 55, 254], [193, 209, 228, 254], [-2, 364, 236, 401], [6, 407, 228, 464], [-2, 469, 236, 506], [88, 259, 146, 331]]),
  },
  landscape: {
    w: 508,
    h: 234,
    covers: lobby([[6, 7, 74, 33], [350, 7, 401, 33], [406, 7, 433, 33], [438, 7, 467, 33], [472, 7, 500, 33], [369, 32, 506, 185], [50, 40, 135, 66], [140, 40, 194, 66], [198, 40, 266, 66], [50, 91, 99, 136], [329, 91, 364, 136], [50, 189, 364, 228], [369, 189, 500, 228], [1, 40, 46, 228], [178, 86, 236, 158]]),
  },
  wide: {
    w: 480,
    h: 300,
    covers: lobby([[3, 3, 43, 23], [386, 5, 414, 21], [417, 6, 439, 21], [442, 5, 458, 21], [461, 5, 477, 21], [3, 27, 100, 38], [3, 41, 98, 64], [3, 68, 98, 92], [3, 95, 98, 119], [3, 123, 98, 148], [3, 151, 98, 175], [3, 179, 98, 202], [3, 206, 98, 230], [170, 27, 310, 62], [146, 65, 228, 80], [230, 65, 267, 80], [269, 65, 334, 80], [110, 118, 170, 135], [321, 118, 370, 135], [380, 27, 477, 38], [380, 41, 477, 106], [380, 109, 477, 137], [380, 140, 477, 158], [68, 241, 412, 261], [3, 269, 165, 297], [170, 265, 310, 297], [315, 269, 477, 297], [219, 160, 261, 214]]),
  },
} as const

const overlap = (a: ReturnType<typeof boxOf>, b: ReturnType<typeof boxOf>) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom

describe('the winter on the lobby', () => {
  for (const [name, { w, h, covers }] of Object.entries(LAYOUTS)) {
    const placed = arrange(covers, w, h)
    const boxes = placed.map((d) => boxOf(d.kind, d.x, d.y))

    it(`stands the tree and the snowman on the ${name} lobby`, () => {
      expect(placed.map((d) => d.kind)).toEqual(expect.arrayContaining(['tree', 'snowman']))
    })

    it(`covers none of the ${name} lobby's blocks`, () => {
      for (const b of boxes) for (const c of covers) expect(overlap(b, c)).toBe(false)
    })

    it(`keeps every piece whole inside the ${name} view, none on another`, () => {
      for (const b of boxes) {
        expect(b.left).toBeGreaterThanOrEqual(0)
        expect(b.top).toBeGreaterThanOrEqual(0)
        expect(b.right).toBeLessThanOrEqual(w)
        expect(b.bottom).toBeLessThanOrEqual(h)
      }
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(overlap(a, b)).toBe(false)
    })
  }

  it("stands the tree and the snowman on either side of the title's prompt, clear of it and of the logo", () => {
    for (const { w, h } of Object.values(LAYOUTS)) {
      // The logo over the middle of the view and "press start" under it, as the intro lays them out.
      const logo = { left: w / 2 - 72, top: h / 2 - 42, right: w / 2 + 72, bottom: h / 2 + 8 }
      const prompt = { left: w / 2 - 66, top: h / 2 + 26, right: w / 2 + 66, bottom: h / 2 + 62 }
      const placed = arrange(null, w, h, [logo, prompt])
      const tree = placed.find((d) => d.kind === 'tree')!
      const snowman = placed.find((d) => d.kind === 'snowman')!
      expect(tree.x).toBeLessThan(w / 2)
      expect(snowman.x).toBeGreaterThan(w / 2)
      for (const d of placed) for (const block of [logo, prompt]) expect(overlap(boxOf(d.kind, d.x, d.y), block)).toBe(false)
    }
  })

  it("never fades the title's pieces in again when the logo's measure moves a pixel (its bob, WAV-307)", () => {
    for (const { w, h } of Object.values(LAYOUTS)) {
      const intro = (lift: number) => [
        { left: w / 2 - 72, top: h / 2 - 42 + lift, right: w / 2 + 72, bottom: h / 2 + 8 + lift },
        { left: w / 2 - 66, top: h / 2 + 26, right: w / 2 + 66, bottom: h / 2 + 62 },
      ]
      // Only what `placeWinter` reads and writes: no pictures to load.
      const winter = { decor: [], title: intro(0), placed: null, lane: 0, around: { key: '', items: [] } } as Partial<Winter> as Winter
      const cam = { x: 100, y: 50 }
      expect(placeWinter(winter, null, w, h, cam, 1)).toBe(true)
      for (const [time, lift] of [[2.2, 1], [3.4, 0], [4.6, -1]] as const) {
        winter.title = intro(lift)
        placeWinter(winter, null, w, h, cam, time)
        expect(winter.decor.map((d) => d.at)).toEqual(winter.decor.map(() => 1))
      }
    }
  })
})
