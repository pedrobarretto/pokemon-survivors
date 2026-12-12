import { afterEach, describe, expect, it, vi } from 'vitest'
import { artImages, blitRing, BUDGET, budgetVerdict, canvasCache, canvasLosses, canvasRestored, canvasRoom, canvasWatch, compactDevice, drawThrew, dropFightArt, eachRingSpan, fillPlotted, heldCanvases, holdCanvasBudget, lazy, lazySheet, onCanvasPressure, onCanvasReset, plot, remember, resetCanvases, sweepArt, tickArt, trimCanvases, weighCanvases, type Probe, type RectSink } from './pixelart'

describe('resetCanvases', () => {
  it('drops cached art so it is drawn again after a GPU reset', () => {
    let builds = 0
    const art = lazy(() => ++builds)
    const cache = canvasCache<string, number>()
    cache.set('chunk', 1)
    expect(art()).toBe(1)
    expect(art()).toBe(1)

    resetCanvases()

    expect(cache.size).toBe(0)
    expect(art()).toBe(2)
  })

  it('drops the caches once for a burst of canvases restored by the same reset', async () => {
    let drops = 0
    onCanvasReset(() => drops++)
    canvasRestored()
    canvasRestored()
    canvasRestored()
    expect(drops).toBe(0)
    await Promise.resolve()
    expect(drops).toBe(1)
  })
})

/** A stand-in for the watched canvas: keeps its one pixel's alpha, which `wipe` clears as iOS does. */
const pixel = () => {
  const data = [0, 0, 0, 0]
  const probe: Probe = { fillStyle: '', fillRect: () => (data[3] = 255), getImageData: () => ({ data }) }
  return { probe, wipe: () => (data[3] = 0) }
}

describe('canvasWatch', () => {
  it('drops the caches when the browser wipes the canvases without a word, on a new probe', async () => {
    const made: ReturnType<typeof pixel>[] = []
    const check = canvasWatch(() => made[made.push(pixel()) - 1]!.probe)
    let drops = 0
    onCanvasReset(() => drops++)
    const wiped = canvasLosses.wiped

    expect(check()).toBe(false)
    expect(check()).toBe(false)
    made[0]!.wipe()
    expect(check()).toBe(true)
    await Promise.resolve()
    expect(drops).toBe(1)
    expect(canvasLosses.wiped).toBe(wiped + 1)
    expect(made).toHaveLength(2)
    // The new probe is painted: no more drops until it's wiped too.
    expect(check()).toBe(false)
  })

  it('takes a probe WebKit refuses to read (InvalidStateError) as lost, once in a row', () => {
    const unreadable: Probe = {
      fillStyle: '',
      fillRect: () => {},
      getImageData: () => {
        throw new DOMException('The object is in an invalid state.', 'InvalidStateError')
      },
    }
    const check = canvasWatch(() => unreadable)
    const wiped = canvasLosses.wiped

    expect(check()).toBe(false)
    expect(check()).toBe(true)
    // Still unreadable on the new probe: a page past its memory budget, not another wipe.
    expect(check()).toBe(false)
    expect(check()).toBe(false)
    expect(canvasLosses.wiped).toBe(wiped + 1)
  })
})

describe('sweepArt', () => {
  it('lets go of lazy art not asked for in the last sweeps, and keeps what is in use', () => {
    let idleBuilds = 0
    let busyBuilds = 0
    const idle = lazy(() => ++idleBuilds)
    const busy = lazy(() => ++busyBuilds)
    idle()
    busy()
    sweepArt(3)
    sweepArt(3)
    // Asked for within the last 3 sweeps: still there.
    expect(idle()).toBe(1)
    for (let i = 0; i < 4; i++) {
      busy()
      sweepArt(3)
    }
    expect(idle()).toBe(2)
    expect(busy()).toBe(1)
  })
})

/** A stand-in canvas: `weighCanvases` knows one by its size and `getContext`. */
const canvas = (width: number, height: number) => ({ width, height, getContext: () => null })

describe('weighCanvases', () => {
  it('counts each canvas once, through Maps, arrays, plain objects and 2D contexts', () => {
    const a = canvas(10, 10)
    const b = canvas(4, 2)
    const ctx = { canvas: b, drawImage: () => {} }
    const nested = new Map([['x', new Map([['y', [a, { sprite: a }]]])]])
    expect(weighCanvases([nested, ctx, [b], a])).toEqual({ canvases: 2, bytes: 10 * 10 * 4 + 4 * 2 * 4 })
  })

  it('skips canvases freed to 0×0, images and cycles', () => {
    const loop: { self?: unknown; art: unknown } = { art: canvas(2, 2) }
    loop.self = loop
    const image = { width: 64, height: 64, naturalWidth: 64 }
    expect(weighCanvases([loop, canvas(0, 0), image, null, 3])).toEqual({ canvases: 1, bytes: 16 })
  })
})

describe('remember', () => {
  it('keeps at most `max` values, the least recently asked for going first, freed', () => {
    const cache = new Map<number, ReturnType<typeof canvas>>()
    let made = 0
    const get = (w: number) => remember(cache, w, 3, () => (made++, canvas(w, 2)))
    const first = get(1)
    get(2)
    get(3)
    // A hit makes no canvas and counts as asked for now.
    expect(get(1)).toBe(first)
    expect(made).toBe(3)
    const second = cache.get(2)!
    get(4)
    expect([...cache.keys()]).toEqual([3, 1, 4])
    expect(second).toMatchObject({ width: 0, height: 0 })
    expect(first.width).toBe(1)
  })

  it("keeps half as many, at least 2, under the canvas budget's pressure", () => {
    const cache = new Map<number, ReturnType<typeof canvas>>()
    canvasRoom.pressed = true
    for (let w = 1; w <= 8; w++) remember(cache, w, 8, () => canvas(w, 2))
    expect([...cache.keys()]).toEqual([5, 6, 7, 8])
    remember(cache, 9, 3, () => canvas(9, 2))
    expect(cache.size).toBe(2)
    canvasRoom.pressed = false
  })

  it('caches a null as a value (nothing to draw there)', () => {
    const cache = new Map<string, null>()
    let made = 0
    remember(cache, 'empty', 2, () => (made++, null))
    remember(cache, 'empty', 2, () => (made++, null))
    expect(made).toBe(1)
  })
})

describe('trimCanvases', () => {
  it('lets go of the oldest canvases past a count or a pixel budget, freeing them', () => {
    const cache = new Map([
      ['a', canvas(4, 4)],
      ['b', canvas(4, 4)],
      ['c', canvas(2, 2)],
    ])
    const a = cache.get('a')!
    // 36 px held: within 64 px but past 2 canvases.
    expect(trimCanvases(cache, 36, 64, 2)).toBe(20)
    expect([...cache.keys()]).toEqual(['b', 'c'])
    expect(a.width).toBe(0)
    // Past the pixels: the oldest goes until it fits.
    expect(trimCanvases(cache, 20, 8, 10)).toBe(4)
    expect([...cache.keys()]).toEqual(['c'])
  })
})

describe('dropFightArt', () => {
  it("drops the fights' caches and keeps the others", () => {
    const fight = canvasCache<string, number>('fight')
    const shared = canvasCache<string, number>()
    let builds = 0
    const art = lazy(() => ++builds, 'fight')
    fight.set('floor', 1)
    shared.set('chunk', 1)
    art()

    dropFightArt()

    expect(fight.size).toBe(0)
    expect(shared.size).toBe(1)
    expect(art()).toBe(2)
  })
})

describe('lazySheet', () => {
  it('builds once, keeps the shape of what it built, and lets go of it as lazy art does', () => {
    let builds = 0
    const sheet = lazySheet(() => ({ n: ++builds, rows: [1, 2] }))
    expect(sheet()).toEqual({ n: 1, rows: [1, 2] })
    expect(sheet()).toBe(sheet())
    for (let i = 0; i < 3; i++) sweepArt(2)
    expect(sheet().n).toBe(2)
    resetCanvases()
    expect(sheet().n).toBe(3)
  })
})

describe('heldCanvases', () => {
  it('weighs what the caches hold now, not what they once made', () => {
    const before = heldCanvases()
    const cache = canvasCache<string, ReturnType<typeof canvas>>()
    cache.set('chunk', canvas(8, 8))
    expect(heldCanvases()).toEqual({ canvases: before.canvases + 1, bytes: before.bytes + 256 })
    cache.clear()
    expect(heldCanvases()).toEqual(before)
  })
})

describe('canvas budget', () => {
  afterEach(() => {
    canvasRoom.pressed = canvasRoom.tight = false
    vi.restoreAllMocks()
  })

  it('tells a hold near either cap, past it, and back under both', () => {
    const cap = { canvases: 100, bytes: 1000 }
    expect(budgetVerdict({ canvases: 80, bytes: 800 }, cap)).toEqual({ near: false, over: false, relieved: false })
    expect(budgetVerdict({ canvases: 81, bytes: 0 }, cap).near).toBe(true)
    expect(budgetVerdict({ canvases: 0, bytes: 801 }, cap).near).toBe(true)
    expect(budgetVerdict({ canvases: 100, bytes: 0 }, cap).over).toBe(true)
    expect(budgetVerdict({ canvases: 0, bytes: 1000 }, cap).over).toBe(true)
    expect(budgetVerdict({ canvases: 65, bytes: 650 }, cap).relieved).toBe(true)
    expect(budgetVerdict({ canvases: 66, bytes: 0 }, cap).relieved).toBe(false)
  })

  it('draws compact on phones, iPads and small-memory devices', () => {
    expect(compactDevice({ coarse: false, ios: false, memoryGb: null })).toBe(false)
    expect(compactDevice({ coarse: false, ios: false, memoryGb: 8 })).toBe(false)
    expect(compactDevice({ coarse: true, ios: false, memoryGb: 8 })).toBe(true)
    expect(compactDevice({ coarse: false, ios: true, memoryGb: null })).toBe(true)
    expect(compactDevice({ coarse: false, ios: false, memoryGb: 4 })).toBe(true)
  })

  /** A budget whose canvases cap is crossed (`BUDGET.shed`) past `held` canvases, never reached, and its bytes never crossed. */
  const crossedPast = (held: number) => ({ canvases: (held + 0.5) / BUDGET.shed, bytes: Number.MAX_SAFE_INTEGER })

  it("lets go of the art not asked for lately first, and presses the caches only when that isn't enough", () => {
    sweepArt(0)
    const base = heldCanvases().canvases
    let builds = 0
    const idle = lazy(() => (builds++, canvas(4, 4)))
    const busy = lazy(() => canvas(4, 4))
    idle()
    busy()
    sweepArt(100)
    sweepArt(100)
    busy()
    const cache = canvasCache<string, ReturnType<typeof canvas>>()
    let sheds = 0
    onCanvasPressure(() => {
      sheds++
      cache.clear()
    })

    expect(holdCanvasBudget(crossedPast(base + 1))).toEqual({ canvases: base + 1, bytes: expect.any(Number) })
    expect(sheds).toBe(0)
    expect(canvasRoom.pressed).toBe(false)
    idle()
    expect(builds).toBe(2)

    sweepArt(100)
    sweepArt(100)
    busy()
    cache.set('a', canvas(4, 4))
    cache.set('b', canvas(4, 4))
    expect(holdCanvasBudget(crossedPast(base + 1))?.canvases).toBe(base + 1)
    expect(sheds).toBe(1)
    expect(canvasRoom.pressed).toBe(true)
  })

  it('at the cap itself lets go of the art no frame asked for lately, and keeps what is on screen', () => {
    sweepArt(0)
    let builds = 0
    const gone = lazy(() => (builds++, canvas(4, 4)))
    const onScreen = lazy(() => canvas(4, 4))
    const first = gone()
    const shown = onScreen()
    const held = heldCanvases()
    // Half a second of frames that draw only what's on screen.
    for (let f = 0; f < 31; f++) {
      tickArt()
      onScreen()
    }
    holdCanvasBudget({ canvases: held.canvases + 1, bytes: Number.MAX_SAFE_INTEGER })
    // Past the shed share, short of the cap: what was asked for this sweep stays.
    expect(gone()).toBe(first)
    for (let f = 0; f < 31; f++) {
      tickArt()
      onScreen()
    }
    holdCanvasBudget({ canvases: held.canvases, bytes: Number.MAX_SAFE_INTEGER })
    expect(onScreen()).toBe(shown)
    const again = gone()
    expect(again).not.toBe(first)
    expect(again.width).toBe(4)
    expect(builds).toBe(2)
  })

  it("never lets go of spared art (an equipped trail, the Boutique's preview), however idle the budget finds it", () => {
    sweepArt(0)
    let builds = 0
    const trail = lazy(() => (builds++, canvas(4, 4)), 'shared', true)
    let sheets = 0
    const preview = lazySheet(() => ({ n: ++sheets }), 'shared', true)
    const first = trail()
    preview()
    sweepArt(100)
    sweepArt(100)
    const held = heldCanvases().canvases
    // Past the cap whatever it holds: every step runs, the pressure comes on.
    holdCanvasBudget({ canvases: 1, bytes: 1 })
    expect(canvasRoom.pressed).toBe(true)
    expect(heldCanvases().canvases).toBeLessThanOrEqual(held)
    expect(trail()).toBe(first)
    expect(builds).toBe(1)
    expect(preview().n).toBe(1)
    // Only the sweeps let go of it, once it's gone undrawn for their whole idle time.
    sweepArt(0)
    trail()
    expect(builds).toBe(2)
  })

  it('turns tight when the bytes stay past their share once pressed, the art let go of and the caches trimmed', () => {
    canvasCache<string, ReturnType<typeof canvas>>().set('ground', canvas(64, 64))
    const held = heldCanvases()
    // The canvases have room to spare; the bytes don't, and nothing the budget lets go of holds them.
    holdCanvasBudget({ canvases: held.canvases * 10, bytes: held.bytes })
    expect(canvasRoom.pressed).toBe(true)
    expect(canvasRoom.tight).toBe(true)
    canvasRoom.tight = false
    holdCanvasBudget({ canvases: held.canvases, bytes: Number.MAX_SAFE_INTEGER })
    expect(canvasRoom.pressed).toBe(true)
    expect(canvasRoom.tight).toBe(false)
  })

  it('lifts the pressure once back under the relief share, and not before it held a while', () => {
    canvasCache<string, ReturnType<typeof canvas>>().set('chunk', canvas(4, 4))
    const base = heldCanvases()
    const roomy = { canvases: (base.canvases + 1) / BUDGET.relief, bytes: Number.MAX_SAFE_INTEGER }
    const now = performance.now()
    holdCanvasBudget({ canvases: base.canvases, bytes: 1 })
    expect(canvasRoom.pressed).toBe(true)
    holdCanvasBudget(roomy)
    expect(canvasRoom.pressed).toBe(true)
    canvasRoom.tight = true
    vi.spyOn(performance, 'now').mockReturnValue(now + BUDGET.hold + 1000)
    holdCanvasBudget(roomy)
    expect(canvasRoom.pressed).toBe(false)
    expect(canvasRoom.tight).toBe(false)
  })
})

describe('plot', () => {
  /** A context that writes down the path calls it gets. */
  const recorder = () => {
    const calls: string[] = []
    const sink: RectSink = {
      set fillStyle(c: string) {
        calls.push(`style ${c}`)
      },
      get fillStyle() {
        return ''
      },
      beginPath: () => calls.push('begin'),
      rect: (x: number, y: number, w: number, h: number) => calls.push(`rect ${x},${y},${w},${h}`),
      fill: () => calls.push('fill'),
    }
    return { calls, sink }
  }

  it('fills each color as one path, in the order the colors were first plotted', () => {
    const { calls, sink } = recorder()
    plot('#dark', 1.4, 2.6, 3, 3)
    plot('#core', 2, 3)
    plot('#dark', 5, 5)
    fillPlotted(sink)
    expect(calls).toEqual(['style #dark', 'begin', 'rect 1,3,3,3', 'rect 5,5,1,1', 'fill', 'style #core', 'begin', 'rect 2,3,1,1', 'fill'])
    calls.length = 0
    fillPlotted(sink)
    expect(calls).toEqual([])
  })

  it('keeps every rect of a color past its first buffer', () => {
    const { calls, sink } = recorder()
    for (let i = 0; i < 500; i++) plot('#ring', i, 0)
    fillPlotted(sink)
    expect(calls.filter((c) => c.startsWith('rect'))).toHaveLength(500)
    expect(calls.at(-2)).toBe('rect 499,0,1,1')
  })
})

describe('eachRingSpan', () => {
  /** The ring's pixels, one by one: centers within r + 0.5 of the middle but past r + 0.5 - thickness. */
  const scan = (r: number, thickness: number) => {
    const set = new Set<string>()
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y)
        if (d <= r + 0.5 && !(d <= r + 0.5 - thickness)) set.add(`${x + r},${y + r}`)
      }
    }
    return set
  }

  it('covers exactly the pixels of the ring, each once', () => {
    for (const [r, thickness] of [[3, 1], [40, 1], [57, 2], [120, 3], [9, 12]] as const) {
      const got: string[] = []
      eachRingSpan(r, thickness, (x, y, w) => {
        for (let i = 0; i < w; i++) got.push(`${x + i},${y}`)
      })
      expect(new Set(got).size).toBe(got.length)
      expect(new Set(got)).toEqual(scan(r, thickness))
    }
  })

  it('traces a big ring onto the context as one fill, where its sprite would be drawn', () => {
    const calls: string[] = []
    const ctx = {
      set fillStyle(c: string) {
        calls.push(`style ${c}`)
      },
      beginPath: () => calls.push('begin'),
      rect: (x: number, y: number, w: number, h: number) => calls.push(`rect ${x},${y},${w},${h}`),
      fill: () => calls.push('fill'),
    } as unknown as CanvasRenderingContext2D
    blitRing(ctx, 100, 1, '#a8f0f8', 300, 200)
    expect(calls.slice(0, 2)).toEqual(['style #a8f0f8', 'begin'])
    expect(calls.at(-1)).toBe('fill')
    // The top row's span starts at the bounding box's top, 100 px over (x, y).
    expect(calls[2]).toMatch(/^rect \d+,100,\d+,1$/)
    // A span on each side of its 201 rows, but one across the top row and one across the bottom.
    expect(calls.filter((c) => c.startsWith('rect'))).toHaveLength(400)
    expect(calls.filter((c) => c === 'fill')).toHaveLength(1)
  })
})

describe('drawThrew', () => {
  /** A context down to what a throw leaves behind: its transform and the `save` stack over it. */
  const fakeContext = () => {
    let x = 0
    const saved: number[] = []
    return {
      globalAlpha: 1,
      globalCompositeOperation: 'source-over' as GlobalCompositeOperation,
      save: () => void saved.push(x),
      translate: (dx: number) => void (x += dx),
      restore: () => void (x = saved.pop() ?? x),
      setTransform: () => void (x = 0),
      offset: () => x,
      depth: () => saved.length,
    }
  }

  it('leaves nothing of the failed frame on the context, however deep it threw', () => {
    const ctx = fakeContext()
    ctx.save()
    ctx.translate(-320)
    ctx.save()
    ctx.translate(40)
    ctx.globalAlpha = 0.3
    ctx.globalCompositeOperation = 'lighter'

    drawThrew(ctx, new Error('nested throw'), () => {})

    expect(ctx.offset()).toBe(0)
    expect(ctx.depth()).toBe(0)
    expect(ctx.globalAlpha).toBe(1)
    expect(ctx.globalCompositeOperation).toBe('source-over')
  })

  it('reports an error repeated every frame once', () => {
    const report = vi.fn()
    for (let i = 0; i < 3; i++) drawThrew(fakeContext(), new Error('every frame'), report)
    drawThrew(fakeContext(), new Error('another one'), report)
    expect(report).toHaveBeenCalledTimes(2)
  })
})

describe('artImages', () => {
  /** Images made so far: each ends loaded with nothing to draw, as a failed download does. */
  let made: { src: string; complete: boolean; naturalWidth: number; naturalHeight: number }[] = []
  let clock = 0

  const failing = () => {
    made = []
    clock = 0
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
    vi.stubGlobal(
      'Image',
      vi.fn(function fake() {
        const img = { src: '', complete: true, naturalWidth: 0, naturalHeight: 0 }
        made.push(img)
        return img
      }),
    )
    return artImages((file: string) => `/art/${file}.png`)
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('fetches a failed picture again past the HTTP cache, and only once its wait is over', () => {
    const art = failing()
    expect(art.copy('tree')).toBeNull()
    expect(art.copy('tree')).toBeNull()
    expect(made.map((m) => m.src)).toEqual(['/art/tree.png'])

    clock = 3_000
    expect(art.copy('tree')).toBeNull()
    expect(made.map((m) => m.src)).toEqual(['/art/tree.png', '/art/tree.png?retry=1'])
  })

  it('gives up after its last try, for the stand-in to stay', () => {
    const art = failing()
    for (const wait of [0, 3_000, 15_000, 60_000, 600_000]) {
      clock += wait
      art.copy('tree')
    }
    expect(made).toHaveLength(4)
  })

  it('starts over once a picture is forgotten', () => {
    const art = failing()
    art.copy('tree')
    art.forget('tree')
    art.copy('tree')
    expect(made.map((m) => m.src)).toEqual(['/art/tree.png', '/art/tree.png'])
  })
})
