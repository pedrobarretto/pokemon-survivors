import { describe, expect, it } from 'vitest'
import { ACTIONS, DEFAULT_BINDINGS, type Context } from './bindings'
import { heldWhilePlaying, padChanges, padStates, type PadRead, type PadState } from './gamepad'
import { moveFrom } from './input'
import type { Vec } from './math'

/**
 * How a frame's move is read (`createInput`'s `poll` then `readMove`), from
 * the keys held and the pads the browser lists, without the DOM.
 */
const reader = (context: Context = 'run') => {
  let pads: PadState[] = []
  return (keys: readonly string[], list: readonly (PadRead | null)[]): Vec => {
    const changes = padChanges(pads, padStates(list, pads))
    pads = changes.pads
    const held = heldWhilePlaying(DEFAULT_BINDINGS.pad, changes, context).map((a) => ACTIONS[a].code)
    return moveFrom(null, [...keys, ...held], changes.move)
  }
}

/** A DualSense as Firefox's `DualSenseRemapper` lists it: standard mapping, the D-pad on buttons 12 to 15. */
const dualSense = (axes: readonly number[], pressed: readonly number[] = []): PadRead => ({
  index: 0,
  id: '054c-0ce6-DualSense Wireless Controller',
  connected: true,
  axes: [...axes, 0, 0].slice(0, 4),
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })),
})

/** The same pad with an empty mapping (no remapper): HID order, L2 and R2 resting at -1 on axes 3 and 4, the hat switch alone on axis 9 (8/7·2−1 at rest). */
const rawDualSense = (lx: number, ly: number, hat = 2 * (8 / 7) - 1): PadRead => ({
  index: 0,
  id: '054c-0ce6-Wireless Controller',
  connected: true,
  axes: [lx, ly, 0, -1, -1, 0, 0, 0, 0, hat],
  buttons: Array.from({ length: 14 }, () => ({ pressed: false })),
})

/** A generic pad as Chrome lists it with an empty mapping: its cross a hat switch alone on axis 9 (-1 up, 2/7 a step clockwise, 9/7 at rest). */
const genericPad = (hat: number, axes: readonly number[] = [0, 0]): PadRead => ({
  index: 0,
  id: 'USB Gamepad (Vendor: 0079 Product: 0006)',
  connected: true,
  mapping: '',
  axes: [...axes, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 9).concat(hat),
  buttons: Array.from({ length: 12 }, () => ({ pressed: false })),
})
const HAT_REST = 9 / 7
const hatAt = (step: number) => (2 * step) / 7 - 1

const near = (v: Vec, x: number, y: number) => {
  expect(v.x).toBeCloseTo(x)
  expect(v.y).toBeCloseTo(y)
}
const angle = (v: Vec) => (Math.atan2(-v.y, v.x) * 180) / Math.PI
const tilt = (deg: number, travel = 1) => [Math.cos((deg * Math.PI) / 180) * travel, -Math.sin((deg * Math.PI) / 180) * travel]

describe('moveFrom', () => {
  it('walks the diagonal with two keys held, arrows or WASD', () => {
    for (const keys of [['ArrowUp', 'ArrowRight'], ['KeyW', 'KeyD'], ['KeyS', 'ArrowLeft']]) {
      const v = moveFrom(null, keys, { x: 0, y: 0 })
      near({ x: Math.abs(v.x), y: Math.abs(v.y) }, Math.SQRT1_2, Math.SQRT1_2)
    }
  })

  it('puts the touch stick first, then the keys, then the pad stick', () => {
    const pad = { x: 0.3, y: 0.4 }
    expect(moveFrom({ x: -1, y: 0 }, ['ArrowUp'], pad)).toEqual({ x: -1, y: 0 })
    expect(moveFrom(null, ['ArrowUp'], pad)).toEqual({ x: 0, y: -1 })
    expect(moveFrom(null, [], pad)).toBe(pad)
    // Opposite keys cancel out: the stick walks.
    expect(moveFrom(null, ['ArrowUp', 'ArrowDown'], pad)).toBe(pad)
  })
})

describe('a pad while playing', () => {
  it('walks the angle the left stick points at, every angle around a diagonal (WAV-282)', () => {
    for (const context of ['run', 'arena'] as const) {
      const read = reader(context)
      read([], [dualSense([0, 0])])
      for (let deg = 0; deg <= 90; deg += 5) expect(angle(read([], [dualSense(tilt(deg))]))).toBeCloseTo(deg, 0)
    }
  })

  it('keeps reading the stick analog with an empty mapping (the hat switch on its own axis)', () => {
    const read = reader()
    expect(read([], [rawDualSense(0, 0)])).toEqual({ x: 0, y: 0 })
    for (const deg of [30, 45, 60]) {
      const [x = 0, y = 0] = tilt(deg)
      expect(angle(read([], [rawDualSense(x, y)]))).toBeCloseTo(deg, 0)
    }
  })

  it('walks the D-pad in 8 directions', () => {
    const read = reader()
    near(read([], [dualSense([0, 0], [12, 15])]), Math.SQRT1_2, -Math.SQRT1_2)
    near(read([], [dualSense([0, 0], [13])]), 0, 1)
  })

  it('walks a generic pad\'s hat switch in 8 directions, on one axis with an empty mapping (WAV-303)', () => {
    for (const context of ['run', 'arena'] as const) {
      const read = reader(context)
      expect(read([], [genericPad(HAT_REST)])).toEqual({ x: 0, y: 0 })
      const r = Math.SQRT1_2
      const ways = [[0, -1], [r, -r], [1, 0], [r, r], [0, 1], [-r, r], [-1, 0], [-r, -r]] as const
      ways.forEach(([x, y], step) => near(read([], [genericPad(hatAt(step))]), x, y))
      expect(read([], [genericPad(HAT_REST)])).toEqual({ x: 0, y: 0 })
    }
  })

  it('presses the hat as the D-pad in menus, and keeps its stick analog', () => {
    const rested = padChanges([], padStates([genericPad(HAT_REST)]))
    const left = padChanges(rested.pads, padStates([genericPad(hatAt(6))], rested.pads))
    expect([...left.fresh]).toEqual([14])
    const read = reader()
    read([], [genericPad(HAT_REST)])
    expect(angle(read([], [genericPad(HAT_REST, tilt(30))]))).toBeCloseTo(30, 0)
  })

  it('leaves a standard pad\'s axes alone, even one past ±1', () => {
    const standard = { ...dualSense([0, 0]), mapping: 'standard' as const, axes: [0, 0, 0, 0, HAT_REST] }
    expect(padStates([standard])[0]?.hat).toBeUndefined()
    expect(padStates([{ ...standard, axes: [0, 0, 0, 0, -1] }], padStates([standard]))[0]?.buttons).toEqual(new Set())
  })

  it('lets the keys win while held, and hands back to the stick once they let go', () => {
    const read = reader()
    read([], [dualSense([0, 0])])
    near(read(['ArrowUp', 'ArrowRight'], [dualSense(tilt(20))]), Math.SQRT1_2, -Math.SQRT1_2)
    expect(angle(read([], [dualSense(tilt(20))]))).toBeCloseTo(20, 0)
    near(read(['ArrowLeft'], [dualSense(tilt(20))]), -1, 0)
  })

  it('leaves the stick pressing directions in menus', () => {
    const rested = padChanges([], padStates([dualSense([0, 0])]))
    const pushed = padChanges(rested.pads, padStates([dualSense(tilt(20))]))
    expect([...pushed.freshStick]).toEqual(['right'])
  })
})
