import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { blitEllipse, blitRing, CANVAS_BUDGETS, canvasCache, createCanvas, heldCanvases, holdCanvasBudget, lazy, resetCanvases, setCanvasBudget, sweepArt, tickArt, type ArtHold } from './pixelart'

/** What a frame drew onto the screen: an image (by its canvas) or a filled path. */
type Drawn = { image: unknown; w: number; h: number } | 'fill'

/** A 2D context that paints nothing and writes down what's drawn on it. */
const fakeContext = (canvas: FakeCanvas, drawn: Drawn[] | null) => ({
  canvas,
  fillStyle: '',
  globalAlpha: 1,
  globalCompositeOperation: 'source-over',
  imageSmoothingEnabled: false,
  fillRect: () => {},
  clearRect: () => {},
  beginPath: () => {},
  rect: () => {},
  fill: () => drawn?.push('fill'),
  drawImage: (image: { width: number; height: number }, ...at: number[]) => {
    // A freed canvas (0×0) draws nothing: it's what a blink would be.
    if (image.width > 0 && image.height > 0) drawn?.push({ image, w: at[6] ?? at[2] ?? image.width, h: at[7] ?? at[3] ?? image.height })
  },
  getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
})
type FakeCanvas = { width: number; height: number; getContext: () => ReturnType<typeof fakeContext>; addEventListener: () => void }

const fakeCanvas = (drawn: Drawn[] | null = null): FakeCanvas => {
  const canvas: FakeCanvas = { width: 300, height: 150, getContext: () => ctx, addEventListener: () => {} }
  const ctx = fakeContext(canvas, drawn)
  return canvas
}

beforeAll(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { createElement: () => fakeCanvas() })
})
afterAll(() => {
  setCanvasBudget(null, false)
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('the canvas budget in a nightmare boss wave', () => {
  it('holds an iPad under its cap through 200+ shots, and never blinks out what is on screen', () => {
    const cap = CANVAS_BUDGETS.compact
    setCanvasBudget(cap, true)
    const drawn: Drawn[] = []
    const screen = fakeCanvas(drawn).getContext() as unknown as CanvasRenderingContext2D

    // The ground under the view, which the budget can't touch: 16 chunks, 4 MB.
    const ground = canvasCache<number, HTMLCanvasElement>()
    for (let i = 0; i < 16; i++) ground.set(i, createCanvas(256, 256))
    // The equipped trail: spared art.
    let trailBuilds = 0
    const trail = lazy(() => (trailBuilds++, createCanvas(12, 12)), 'shared', true)
    // Every move's sprites a long run met, each kind a few canvases: far past the cap together.
    const kinds = Array.from({ length: 400 }, () => lazy(() => [createCanvas(32, 32), createCanvas(32, 32)]))

    let worst = { canvases: 0, bytes: 0 }
    for (let second = 0; second < 120; second++) {
      // The moves on screen now: 30 kinds, moving on through the run's builds as it goes.
      const onScreen = kinds.slice((second * 3) % 370, ((second * 3) % 370) + 30)
      for (let frame = 0; frame < 6; frame++) {
        tickArt()
        drawn.length = 0
        // 240 shots from the kinds on screen.
        for (let shot = 0; shot < 240; shot++) screen.drawImage(onScreen[shot % onScreen.length]!()[shot % 2]!, shot, frame)
        // The boss' telegraphs, growing and holding (a dozen sizes a second).
        for (let i = 0; i < 6; i++) {
          blitRing(screen, 40 + ((second * 6 + i) % 24), 2, '#f04848', 100, 100)
          blitEllipse(screen, 50 + ((second + i) % 12), 20, 'rgba(240,72,72,0.4)', 200, 100)
        }
        screen.drawImage(trail(), 10, 10)
        const shots = drawn.filter((d) => d !== 'fill' && d.w === 32).length
        const warnings = drawn.length - shots - 1
        expect(shots).toBe(240)
        expect(warnings).toBeGreaterThanOrEqual(12)
        vi.advanceTimersByTime(1000 / 6)
      }
      // The shell's own check every 2 s, its sweep every 3 s.
      if (second % 2 === 0) holdCanvasBudget()
      if (second % 3 === 0) sweepArt(40)
      const held = heldCanvases()
      worst = { canvases: Math.max(worst.canvases, held.canvases), bytes: Math.max(worst.bytes, held.bytes) }
    }
    expect(worst.canvases).toBeLessThan(cap.canvases)
    expect(worst.bytes).toBeLessThan(cap.bytes)
    expect(trailBuilds).toBe(1)
  })
})

describe('caches of drawn canvases (`canvasCache`) after a session in the Poké Realm, the mini games and the Arena', () => {
  /** A place's art: `n` pieces asked for by key, each painted when it isn't held. */
  const place = (n: number, hold?: ArtHold) => {
    const cache = canvasCache<number, HTMLCanvasElement>('shared', hold)
    let painted = 0
    const draw = () => {
      for (let i = 0; i < n; i++) if (!cache.get(i)) (cache.set(i, createCanvas(32, 32)), painted++)
    }
    return { cache, draw, painted: () => painted }
  }
  /** Draws `frames` frames of `on`. */
  const show = (on: readonly { draw: () => void }[], frames: number) => {
    for (let f = 0; f < frames; f++) {
      tickArt()
      for (const p of on) p.draw()
    }
  }

  beforeEach(() => {
    resetCanvases()
    setCanvasBudget(CANVAS_BUDGETS.compact, true)
  })

  it('lets go of every place as a run starts, so the run never carries them', () => {
    const rooms = Array.from({ length: 7 }, () => place(60))
    for (const room of rooms) show([room], 60)
    // What `loadRunSheets` does before a run.
    sweepArt(0)
    expect(heldCanvases().canvases).toBe(0)
  })

  it('holds the cap walking from room to room, the room on screen painted once', () => {
    const rooms = Array.from({ length: 7 }, () => place(60))
    for (const room of rooms) {
      for (let second = 0; second < 10; second++) {
        show([room], 60)
        if (second % 2) holdCanvasBudget()
        if (second % 3 === 2) sweepArt(40)
      }
      expect(heldCanvases().canvases).toBeLessThan(CANVAS_BUDGETS.compact.canvases)
      expect(room.painted()).toBe(60)
    }
  })

  it('lets go of what nobody asked for in a while, even far from the cap', () => {
    const [left, here] = [place(5), place(5)]
    show([left], 60)
    for (let sweep = 0; sweep < 45; sweep++) {
      show([here], 10)
      sweepArt(40)
    }
    expect(left.cache.size).toBe(0)
    expect(here.painted()).toBe(5)
  })

  it('keeps what is on screen, however far over the cap, and while a paused frame is held', () => {
    const crowd = place(200)
    show([crowd], 60)
    // Paused: no frame is drawn, and the checks and sweeps go on.
    for (let i = 0; i < 20; i++) {
      holdCanvasBudget()
      sweepArt(40)
    }
    expect(crowd.cache.size).toBe(200)
    show([crowd], 60)
    expect(crowd.painted()).toBe(200)
  })

  it('never lets go early of what was bought, nor at all of what its owner drops', () => {
    const [bought, terrain, menus] = [place(20, 'spared'), place(20, 'owned'), place(200)]
    show([bought, terrain, menus], 60)
    show([], 60)
    sweepArt(40)
    sweepArt(40)
    holdCanvasBudget()
    expect([menus.cache.size, bought.cache.size, terrain.cache.size]).toEqual([0, 20, 20])
    sweepArt(0)
    expect([bought.cache.size, terrain.cache.size]).toEqual([0, 20])
    terrain.cache.clear()
  })
})
