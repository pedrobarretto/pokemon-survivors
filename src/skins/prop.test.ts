import { describe, expect, it } from 'vitest'
import { emptyGrid } from './propagate'
import { colorId, newColors, withProp, type Baked, type BakedFrame, type SheetGrids, type SkinAnim, type VariantSource } from './source'

describe('withProp', () => {
  const c = newColors()
  const body = colorId(c, '111111')
  const frame = (w: number, h: number): BakedFrame => ({ grid: { ...emptyGrid(w, h), px: new Int32Array(w * h).fill(body) }, doubt: new Uint8Array(w * h), key: -1, own: false, fixed: false })
  const sheet = (w: number, h: number): SheetGrids => ({ fw: w, fh: h, frames: [] })
  const sheets: Record<SkinAnim, SheetGrids> = { Walk: sheet(2, 2), Idle: sheet(2, 2), Hurt: sheet(4, 4) }
  const baked: Baked = { Walk: [[frame(2, 2)], [frame(2, 2)]], Idle: [[frame(2, 2)]], Hurt: [[frame(4, 4)]] }
  const variant: VariantSource = {
    palette: { b: '0000ff', f: 'ff0000' },
    keys: [],
    fixes: [],
    // 4x4 layers round a 2x2 frame: the back fills the top row and the frame's top left, the front its bottom right.
    prop: { pad: [1, 1], rows: [{ row: 0, back: ['bbbb', '.b..', '....', '....'], front: ['....', '....', '..f.', '...f'] }] },
  }
  const text = (g: { w: number; h: number; px: Int32Array }) =>
    Array.from({ length: g.h }, (_, y) => Array.from({ length: g.w }, (_, x) => ['.', 'o', 'b', 'f'][g.px[y * g.w + x]!]).join(''))

  it('pads the frame and stacks back, frame, front', () => {
    const out = withProp(baked, sheets, variant, c)
    expect([out.Walk.fw, out.Walk.fh]).toEqual([4, 4])
    expect(text(out.Walk.frames[0]![0]!.grid)).toEqual(['bbbb', '.oo.', '.of.', '...f'])
  })

  it('centers the layers in a bigger anim and leaves a row without layers bare', () => {
    const out = withProp(baked, sheets, variant, c)
    expect(text(out.Hurt.frames[0]![0]!.grid)).toEqual(['......', '.oooo.', '.oooo.', '.oofo.', '.ooof.', '......'])
    expect(text(out.Walk.frames[1]![0]!.grid)).toEqual(['....', '.oo.', '.oo.', '....'])
  })

  it('lifts the frame and its layers together', () => {
    const out = withProp(baked, sheets, { ...variant, prop: { ...variant.prop!, lift: 1 } }, c)
    expect(text(out.Walk.frames[0]![0]!.grid)).toEqual(['.oo.', '.of.', '...f', '....'])
  })

  it('keeps a variant without a prop as it was', () => {
    const out = withProp(baked, sheets, { ...variant, prop: undefined }, c)
    expect(out.Hurt.fw).toBe(4)
    expect(out.Hurt.frames).toBe(baked.Hurt)
  })
})
