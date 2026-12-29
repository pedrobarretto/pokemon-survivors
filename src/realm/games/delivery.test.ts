import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELIVERY, bandOf } from './delivery.rules'
import type { GameInput, SoloCtx } from './frame'

vi.mock('../../engine/audio', () => ({ playSfx: () => {} }))
vi.mock('../../render/sprites', () => ({ drawPokemon: () => {}, loadSpecies: () => Promise.resolve(), sprites: () => null }))
vi.mock('../../ui/dom', () => ({ h: () => null }))
vi.mock('./gameSheet', () => ({ gameSheet: () => ({ show: () => {}, hide: () => {}, track: () => {}, free: () => ({ x: 0, y: 0, w: 0, h: 0 }), dispose: () => {} }) }))
// The autopilot plays the rounds: it lets go when the next chimney is as far ahead as the fall needs.
vi.mock('./natalGames', () => ({ natalGamesDev: { autopilot: true } }))

const { delivery } = await import('./delivery')

type Canvas = { width: number; height: number }

/** A canvas that draws nothing and tells where each house was put (`translate`). */
const fakeCanvas = (size: Canvas, put: (x: number, y: number) => void = () => {}) => {
  const canvas = { ...size, addEventListener: () => {}, getContext: (): unknown => ctx }
  const ctx: unknown = new Proxy({}, {
    get: (_, key) => (key === 'canvas' ? canvas : key === 'translate' ? put : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : key === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : () => {}),
    set: () => true,
  })
  return { canvas, ctx: ctx as CanvasRenderingContext2D }
}

/** The canvas the game asks for on a stage of this CSS size. */
const canvasOn = (w: number, h: number, dpr: number): Canvas => {
  vi.stubGlobal('window', { devicePixelRatio: dpr })
  const size = delivery.fluid!(w, h)
  return { width: size.w, height: size.h }
}

const UPRIGHT = [360, 730, 3] as const
const SIDEWAYS = [780, 310, 3] as const
const STAGES: readonly (readonly [number, number, number])[] = [UPRIGHT, SIDEWAYS, [320, 520, 2], [568, 270, 2], [768, 970, 2], [1024, 720, 2], [1920, 950, 1], [2560, 1300, 1]]

const idle: GameInput = { pointer: { x: 0, y: 0, down: false, pressed: false, released: false }, pointers: [], held: () => false, pressed: () => false }

/** Where the houses ahead of Delibird stand as drawn on `size`: px from Delibird and from the row its present leaves. */
const ahead = (run: ReturnType<typeof delivery.start>, size: Canvas) => {
  const { bird, hold } = bandOf(size.width, size.height)
  const houses: [number, number][] = []
  const { ctx } = fakeCanvas(size, (x, y) => x > bird && houses.push([x - bird, y - hold]))
  run.draw(ctx, 0)
  return houses
}

/** A whole round on the same dice, drawn at each step on the canvas `held` says: how it ended. */
const round = (held: (t: number) => Canvas, watch: (run: ReturnType<typeof delivery.start>, t: number) => void = () => {}) => {
  let seed = 324
  vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const run = delivery.start({ brag: () => {}, stage: null } as unknown as SoloCtx)
  for (let t = 0; t < 90; t += 1 / 30) {
    run.step(1 / 30, idle)
    run.draw(fakeCanvas(held(t)).ctx, t)
    watch(run, t)
    const end = run.over()
    if (end) return end
  }
  throw new Error('the round never ended')
}

beforeEach(() => {
  // The text's sprites pack themselves on a timer, by when the stubs are gone.
  vi.useFakeTimers()
  vi.stubGlobal('document', { createElement: () => fakeCanvas({ width: 1, height: 1 }).canvas })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the street on every screen', () => {
  it('shows as much of itself ahead of Delibird, which always fits', () => {
    for (const stage of STAGES) {
      const { width, height } = canvasOn(...stage)
      const { bird, hold } = bandOf(width, height)
      expect(width - bird).toBe(DELIVERY.ahead)
      expect(bird).toBeGreaterThanOrEqual(34)
      expect(hold + DELIVERY.fall.max).toBeLessThan(height)
    }
  })

  it('stands the same chimneys at the same distance upright, sideways and on any size, all through the round', () => {
    const sizes = STAGES.map((stage) => canvasOn(...stage))
    let compared = 0
    round(
      () => sizes[0]!,
      (run, t) => {
        if (Math.round(t * 30) % 60) return
        const [first, ...others] = sizes.map((size) => ahead(run, size))
        for (const other of others) expect(other).toEqual(first)
        compared += first!.length
      },
    )
    expect(compared).toBeGreaterThan(30)
  })
})

describe('turning the phone mid-round', () => {
  it('leaves the round as it was: the same drops score the same', () => {
    const upright = canvasOn(...UPRIGHT)
    const sideways = canvasOn(...SIDEWAYS)
    const still = round(() => upright)
    expect(still.score).toBeGreaterThan(1000)
    expect(round(() => sideways)).toEqual(still)
    expect(round((t) => (Math.floor(t / 1.7) % 2 ? sideways : upright))).toEqual(still)
  })
})
