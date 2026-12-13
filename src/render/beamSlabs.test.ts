import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Attack } from '../game/types'
import { drawEvolvedAttack, sheetHeight, slabLeft, slabTop } from './evolved'

/** A canvas that paints nothing; `made` counts them. */
type FakeCanvas = { width: number; height: number; getContext: () => unknown; addEventListener: () => void }
let made = 0
/** Every slice the beams drew: the sheet (and its size then) and the source rect read from it. */
const slices: Array<{ sheet: FakeCanvas; w: number; h: number; sx: number; sy: number; sw: number; sh: number }> = []

const fakeCanvas = (): FakeCanvas => {
  made++
  const canvas: FakeCanvas = { width: 300, height: 150, getContext: () => ctx, addEventListener: () => {} }
  const ctx = {
    canvas, fillStyle: '', globalAlpha: 1, imageSmoothingEnabled: false,
    fillRect: () => {}, clearRect: () => {}, beginPath: () => {}, rect: () => {}, fill: () => {},
    save: () => {}, restore: () => {}, translate: () => {}, rotate: () => {}, scale: () => {},
    drawImage: (image: FakeCanvas, ...at: number[]) => {
      if (at.length === 8) slices.push({ sheet: image, w: image.width, h: image.height, sx: at[0]!, sy: at[1]!, sw: at[2]!, sh: at[3]! })
    },
  }
  return canvas
}

beforeAll(() => vi.stubGlobal('document', { createElement: () => fakeCanvas() }))
afterAll(() => vi.unstubAllGlobals())

/** A lit beam segment of `visual`, `r` px in radius, `age` s old (it swells in over its first 0.04 s). */
const segment = (visual: 'triFire' | 'triIce' | 'triBolt' | 'hydroPump', r: number, age: number, id: number) =>
  ({ id, visual, x: 40, y: 0, from: { x: 0, y: 0 }, shape: { kind: 'circle', r }, age, ttl: 0.4, activeFrom: 0 }) as unknown as Attack

describe("the beams' slices (Tri Attack, Hydro Pump)", () => {
  it('lays every width on the sheet apart, a transparent px between them', () => {
    for (let w = 1; w < 40; w++) {
      expect(slabTop(w + 1)).toBe(slabTop(w) + w + 1)
      expect(sheetHeight(w)).toBe(slabTop(w) + w)
    }
    expect(slabLeft(1)).toBe(slabLeft(0) + 12)
  })

  // WAV-288: a canvas per width, frame and color churned through dozens of canvases a frame at Tri Attack's widest.
  it('draws a whole fight of swelling beams from a handful of canvases', () => {
    const screen = fakeCanvas().getContext() as CanvasRenderingContext2D
    const before = made
    let drawn = 0
    for (let frame = 0; frame < 600; frame++) {
      const t = frame / 60
      for (const visual of ['triFire', 'triIce', 'triBolt', 'hydroPump'] as const) {
        for (let r = 2; r <= 16; r++) {
          drawEvolvedAttack(screen, segment(visual, r, 0.01 + (frame % 24) * 0.01, r), t)
          drawn++
        }
      }
    }
    const sheets = [...new Set(slices.map((s) => s.sheet))]
    expect(drawn).toBe(600 * 4 * 15)
    // Widths up to 32 px in 2 frames and 4 colors: far more slices than the 48 canvases the old cache kept,
    // on one sheet per color (grown a few times as the beams widen).
    expect(new Set(slices.map((s) => `${sheets.indexOf(s.sheet)}|${s.sx}|${s.sy}`)).size).toBeGreaterThan(100)
    expect(sheets.length).toBeLessThanOrEqual(4 * 4)
    expect(made - before).toBeLessThan(40)
    // Each slice is read from inside its sheet, from where its width lies.
    for (const s of slices) {
      expect(s.sw).toBe(11)
      expect(s.sy).toBe(slabTop(s.sh))
      expect(s.sx + s.sw).toBeLessThanOrEqual(s.w)
      expect(s.sy + s.sh).toBeLessThanOrEqual(s.h)
    }
  })
})
