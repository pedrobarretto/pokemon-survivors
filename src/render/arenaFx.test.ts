import { afterEach, describe, expect, it } from 'vitest'
import type { CosmeticId } from '../data/cosmetics'
import { createFxPreview, createTrailLayer, type TrailWalker } from './arenaFx'
import { detail } from './quality'

/** Steps a preview walking east wearing `trail` for `seconds` at 60 Hz, from clock `t0`. */
const walk = (fx: ReturnType<typeof createFxPreview>, trail: CosmeticId, seconds: number, t0 = 0) => {
  for (let i = 0; i <= seconds * 60; i++) fx.step({ trail }, 4, i, 0, true, false, t0 + i / 60)
}

afterEach(() => {
  detail.lean = false
})

describe('the shop previews (WAV-165)', () => {
  it('keep each its own trail when several step every frame', () => {
    const a = createFxPreview()
    const b = createFxPreview()
    const c = createFxPreview()
    // As the Boutique's Loja steps them: one after the other, every frame.
    for (let i = 0; i <= 120; i++) for (const [fx, trail] of [[a, 'heartTrail'], [b, 'rainbowTrail'], [c, 'starTrail']] as const) fx.step({ trail }, 4, i, 0, true, false, i / 60)
    expect(a.particles()).toBeGreaterThan(5)
    expect(b.particles()).toBeGreaterThan(5)
    expect(c.particles()).toBeGreaterThan(5)
    for (const fx of [a, b, c]) fx.dispose()
  })

  it('drop nothing standing still', () => {
    const fx = createFxPreview()
    for (let i = 0; i <= 60; i++) fx.step({ trail: 'heartTrail' }, 4, 0, 0, false, false, i / 60)
    expect(fx.particles()).toBe(0)
    fx.dispose()
  })

  it('keep a share for the trail however many bursts play', () => {
    detail.lean = true
    const fx = createFxPreview()
    // Confetti throws 40 particles a burst (each lives over 1.5 s): a dozen would fill the lean cap alone.
    for (let i = 0; i < 12; i++) fx.burst('goalConfetti', 0, 0)
    const bursts = fx.particles()
    expect(bursts).toBeLessThan(140)
    walk(fx, 'sparkTrail', 0.5)
    expect(fx.particles() - bursts).toBeGreaterThan(10)
    fx.dispose()
  })
})

describe('the Realm’s trails', () => {
  it('drop behind walkers wearing one, and clear on a new room', () => {
    const layer = createTrailLayer()
    const who = new Map<number, TrailWalker>([
      [1, { x: 0, y: 0, moving: true, look: { trail: 'heartTrail' } }],
      [2, { x: 50, y: 0, moving: true, look: {} }],
    ])
    for (let i = 0; i <= 60; i++) {
      who.get(1)!.x = i
      layer.step('plaza', who, i / 60)
    }
    expect(layer.particles()).toBeGreaterThan(5)
    who.get(1)!.moving = false
    layer.step('cafe', who, 2)
    expect(layer.particles()).toBe(0)
  })
})
