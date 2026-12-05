import { describe, expect, it } from 'vitest'
import { clearTracks, createTracks, stepTracks, TRACKS, tracksHeld, type Gait } from './realmNatalTracks'

const everywhere = (_x: number, _y: number) => true

/** Walks a gait east from x = 0 for `px`, a pixel a step, and returns how many prints landed. */
const walk = (t: ReturnType<typeof createTracks>, gait: Gait, px: number, lands: (x: number, y: number) => boolean = everywhere, y = 100) => {
  let made = 0
  for (let x = 1; x <= px; x++) if (stepTracks(t, gait, x, y, 1, true, x / 60, lands)) made++
  return made
}

describe("footprints in the town's snow", () => {
  it('leave a print a stride, left foot then right, either side of the path', () => {
    const t = createTracks()
    const gait: Gait = { x: 0, y: 100, left: false }
    const made = walk(t, gait, 90)
    expect(made).toBe(Math.floor(90 / Math.ceil(TRACKS.stride)))
    const sides = Array.from({ length: made }, (_, i) => Math.sign(t.y[i]! - 100))
    for (let i = 1; i < made; i++) expect(sides[i]).toBe(-sides[i - 1]!)
    expect(sides[0]).not.toBe(0)
  })

  it('leave nothing while standing, nor across a jump', () => {
    const t = createTracks()
    const gait: Gait = { x: 0, y: 100, left: false }
    for (let i = 0; i < 200; i++) expect(stepTracks(t, gait, 0.5, 100, 1, false, i / 60, everywhere)).toBe(false)
    // Through a door: far in one frame.
    expect(stepTracks(t, gait, 300, 240, 1, false, 4, everywhere)).toBe(false)
    expect(tracksHeld(t)).toBe(0)
    expect(walk(t, { x: 300, y: 240, left: false }, 0)).toBe(0)
  })

  it('land only where the ground takes them', () => {
    const t = createTracks()
    const gait: Gait = { x: 0, y: 100, left: false }
    // Snow west of x = 50, swept stones east of it.
    walk(t, gait, 100, (x) => x < 50)
    const held = tracksHeld(t)
    expect(held).toBeGreaterThan(5)
    for (let i = 0; i < held; i++) expect(t.x[i]!).toBeLessThan(50)
  })

  it('never keep more than their cap, the oldest giving way', () => {
    const t = createTracks()
    const gait: Gait = { x: 0, y: 100, left: false }
    walk(t, gait, TRACKS.cap * 12)
    expect(tracksHeld(t)).toBe(TRACKS.cap)
    expect(t.made).toBeGreaterThan(TRACKS.cap)
    clearTracks(t)
    expect(tracksHeld(t)).toBe(0)
  })
})
