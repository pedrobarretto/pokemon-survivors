import { afterEach, describe, expect, it, vi } from 'vitest'
import { detail } from './quality'
import { drawPokemon, overlayStats, OVERLAY_PAGES, sheetBlank, type SpeciesSprites } from './sprites'

/** The canvas budget's room and the caches' pressure sheds (`onCanvasPressure`), as the mock below takes them. */
const budget = vi.hoisted(() => ({ room: { compact: false, pressed: false }, sheds: [] as Array<() => void> }))

// Canvases are plain sized objects here: the test is about where silhouettes go, not their pixels.
vi.mock('../engine/pixelart', () => {
  // Every pixel opaque, so a silhouette keeps its whole frame.
  const getImageData = (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255) })
  const ctx = { drawImage: () => {}, clearRect: () => {}, fillRect: () => {}, getImageData, globalAlpha: 1, globalCompositeOperation: '', fillStyle: '' }
  const canvas = (width: number, height: number) => ({ width, height, getContext: () => ctx })
  const readPixels = (c: { getImageData: (x: number, y: number, w: number, h: number) => unknown }, x: number, y: number, w: number, h: number) => {
    try {
      return c.getImageData(x, y, w, h)
    } catch {
      return null
    }
  }
  return {
    createCanvas: canvas,
    context2d: () => ctx,
    fromStrings: () => canvas(1, 1),
    onCanvasReset: () => {},
    onCanvasLoss: () => {},
    onCanvasPressure: (shed: () => void) => budget.sheds.push(shed),
    canvasRoom: budget.room,
    readPixels,
    drawable: () => true,
  }
})

const ctx = { drawImage: () => {}, globalAlpha: 1 } as unknown as CanvasRenderingContext2D

/** A one-frame species of `size`×`size` frames. */
const species = (size: number): SpeciesSprites => {
  const sheet = { img: { width: size, height: size * 8 } as HTMLCanvasElement, fw: size, fh: size, durations: [1], totalTicks: 1, seen: 0, overlays: null }
  return { dex: size, anims: { Walk: sheet, Idle: sheet, Hurt: sheet }, portrait: '', cry: '', footY: 0, bodyW: size, bodyH: size }
}

/** Draws `s` tinted in `n` colors never used before, a new silhouette each. */
let colors = 0
const tintAll = (s: SpeciesSprites, n: number) => {
  for (let i = 0; i < n; i++) drawPokemon(ctx, s, 'Walk', 0, 0, 0, 0, { tint: { color: `#c${colors++}`, amount: 1 } })
}

afterEach(() => {
  detail.safe = 0
  budget.room.pressed = false
  vi.useRealTimers()
})

describe('silhouette pages', () => {
  it('packs a new silhouette when safe mode turns on with more pages held than its cap', () => {
    vi.useFakeTimers()
    // 255 px frames fill a 512 px page with four: no shelf or page has room left once all are made.
    tintAll(species(255), OVERLAY_PAGES * 4)
    vi.runAllTimers()
    expect(overlayStats().pages).toBe(OVERLAY_PAGES)
    detail.safe = 1
    // Shorter frames fit no shelf there and no evicted spot: only freeing whole pages makes room.
    tintAll(species(100), 3)
    expect(() => vi.runAllTimers()).not.toThrow()
    // Safe mode keeps half the pages.
    expect(overlayStats().pages).toBeLessThanOrEqual(OVERLAY_PAGES / 2)
  })
})

describe('the canvas budget', () => {
  it("never blinks out a Pokémon's hit flash: one whose page the pressure freed is made again as it's drawn", () => {
    vi.useFakeTimers()
    const player = species(40)
    const flash = { tint: { color: '#ffffff', amount: 1 } }
    const drawn: unknown[] = []
    const screen = { drawImage: (image: unknown) => drawn.push(image), globalAlpha: 1 } as unknown as CanvasRenderingContext2D
    drawPokemon(screen, player, 'Walk', 0, 0, 0, 0, flash)
    vi.runAllTimers()
    // A crowd's silhouettes fill every page the pressed cap allows and more.
    tintAll(species(255), OVERLAY_PAGES * 4)
    vi.runAllTimers()
    budget.room.pressed = true
    for (const shed of budget.sheds) shed()
    expect(overlayStats().pages).toBeLessThanOrEqual(3)
    drawn.length = 0
    drawPokemon(screen, player, 'Walk', 0, 0, 0, 0, flash)
    // The sheet and its silhouette, both drawn this very frame.
    expect(drawn).toContain(player.anims.Walk.img)
    expect(drawn.length).toBeGreaterThanOrEqual(2)
  })
})

describe('sheetBlank', () => {
  /** A probe whose read gives back `alpha` everywhere, or throws as WebKit does on a canvas it let go of. */
  const probe = (alpha: number | 'throws') => ({
    clearRect: () => {},
    drawImage: () => {},
    getImageData: (_x: number, _y: number, w: number, h: number) => {
      if (alpha === 'throws') throw new DOMException('The object is in an invalid state.', 'InvalidStateError')
      return { data: new Uint8ClampedArray(w * h * 4).fill(alpha) } as ImageData
    },
  })
  const sheet = { img: { width: 32, height: 256 } as HTMLCanvasElement, fw: 32, fh: 32 }

  it('tells a sheet whose first frame reads back clear, or not at all, from one that drew', () => {
    expect(sheetBlank(probe(255), sheet)).toBe(false)
    expect(sheetBlank(probe(0), sheet)).toBe(true)
    expect(sheetBlank(probe('throws'), sheet)).toBe(true)
  })
})
