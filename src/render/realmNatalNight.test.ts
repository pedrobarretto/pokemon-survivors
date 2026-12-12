import { describe, expect, it } from 'vitest'
import { lightColor, lightMap, type NatalLight } from './realmNatalNight'

const AMBIENT = [0.5, 0.57, 0.88] as const
const at = (pixels: Uint8ClampedArray, w: number, x: number, y: number) => [...pixels.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)]

describe("the town's night light map", () => {
  it('reads a light color however a front writes it', () => {
    expect(lightColor('#ffc478')).toEqual([1, 196 / 255, 120 / 255])
    expect(lightColor('#fc8')).toEqual([1, 204 / 255, 136 / 255])
    expect(lightColor('255,196,120')).toEqual([1, 196 / 255, 120 / 255])
    expect(lightColor('rgb(255, 196, 120)')).toEqual([1, 196 / 255, 120 / 255])
    // Anything else is a warm white, never a throw.
    expect(lightColor('tomato')[0]).toBe(1)
  })

  it('is the ambient dark with no light, and adds nothing', () => {
    const { shade, glow } = lightMap(8, 8, [], [], AMBIENT)
    expect(at(shade, 8, 3, 3)).toEqual([128, 145, 224, 255])
    expect(at(glow, 8, 3, 3)[3]).toBe(0)
  })

  it('lifts the dark inside a pool, brightest in its middle, and leaves the ground beyond it dark', () => {
    const light: NatalLight = { x: 32, y: 32, r: 20, color: '#ffc478' }
    const { shade, glow } = lightMap(64, 64, [light], [], AMBIENT)
    const middle = at(shade, 64, 32, 32)
    const edge = at(shade, 64, 32 + 17, 32)
    const beyond = at(shade, 64, 32 + 26, 32)
    expect(middle[0]).toBeGreaterThan(edge[0]!)
    expect(edge[0]).toBeGreaterThanOrEqual(beyond[0]!)
    expect(beyond).toEqual([128, 145, 224, 255])
    // The glow carries the light's own color, strongest in the middle.
    expect(at(glow, 64, 32, 32).slice(0, 3)).toEqual([255, 196, 120])
    expect(at(glow, 64, 32, 32)[3]).toBeGreaterThan(at(glow, 64, 32 + 17, 32)[3]!)
    expect(at(glow, 64, 32 + 26, 32)[3]).toBe(0)
  })

  it('flattens a pool with `ry`, dims it with `power`, and never dims a pixel that shines on its own', () => {
    const flat = lightMap(64, 64, [{ x: 32, y: 32, r: 20, ry: 6, color: '#ffffff' }], [], AMBIENT).shade
    expect(at(flat, 64, 32 + 12, 32)[0]).toBeGreaterThan(128)
    expect(at(flat, 64, 32, 32 + 12)[0]).toBe(128)
    const dim = lightMap(64, 64, [{ x: 32, y: 32, r: 20, color: '#ffffff', power: 0.3 }], [], AMBIENT).shade
    const full = lightMap(64, 64, [{ x: 32, y: 32, r: 20, color: '#ffffff' }], [], AMBIENT).shade
    expect(at(dim, 64, 32, 32)[0]).toBeLessThan(at(full, 64, 32, 32)[0]!)
    const window = 5 * 64 + 5
    expect(at(lightMap(64, 64, [], [window], AMBIENT).shade, 64, 5, 5)).toEqual([255, 255, 255, 255])
  })

  it('ignores a light with no reach, and one outside the room', () => {
    const { shade } = lightMap(16, 16, [{ x: 8, y: 8, r: 0, color: '#fff' }, { x: 400, y: 400, r: 30, color: '#fff' }], [], AMBIENT)
    for (let i = 0; i < 16 * 16; i++) expect(shade[i * 4]).toBe(128)
  })
})
