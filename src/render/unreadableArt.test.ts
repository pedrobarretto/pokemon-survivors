import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { hostile } from './art'
import { snowCapped } from './snowCaps'

/**
 * A canvas whose pixels the browser won't hand back: Chrome throws `SecurityError` from
 * `getImageData` on a canvas tainted by a picture of another origin, WebKit `InvalidStateError`
 * on one it gave no memory to. Everything else paints as usual (`drawn` keeps what it drew).
 */
type FakeCanvas = { width: number; height: number; drawn: unknown[]; getContext: () => unknown; addEventListener: () => void }
let refusal = 'SecurityError'

const fakeCanvas = (): FakeCanvas => {
  const canvas: FakeCanvas = { width: 300, height: 150, drawn: [], getContext: () => ctx, addEventListener: () => {} }
  const ctx = {
    canvas, fillStyle: '', imageSmoothingEnabled: false,
    fillRect: () => {}, clearRect: () => {}, putImageData: () => {},
    drawImage: (image: unknown) => canvas.drawn.push(image),
    getImageData: () => {
      throw new DOMException(`getImageData refused (${refusal})`, refusal)
    },
  }
  return canvas
}

beforeAll(() => vi.stubGlobal('document', { createElement: () => fakeCanvas() }))
afterAll(() => vi.unstubAllGlobals())

describe('art read back from a canvas that refuses its pixels', () => {
  for (const name of ['SecurityError', 'InvalidStateError']) {
    describe(name, () => {
      beforeEach(() => {
        refusal = name
      })

      it("leaves Natal's snow off a scenery piece, drawn as it is", () => {
        const page = fakeCanvas()
        const capped = snowCapped({ canvas: page as unknown as HTMLCanvasElement, x: 4, y: 8, w: 20, h: 30 }, 2, 7) as unknown as FakeCanvas
        expect(capped.width).toBe(20)
        expect(capped.height).toBe(30)
        expect(capped.drawn).toEqual([page])
      })

      it("draws a hostile shot without its rim, the same sprite every frame", () => {
        const shot = fakeCanvas()
        shot.width = 6
        shot.height = 6
        const sprite = shot as unknown as HTMLCanvasElement
        expect(hostile(sprite)).toBe(sprite)
        expect(hostile(sprite)).toBe(sprite)
      })
    })
  }
})
