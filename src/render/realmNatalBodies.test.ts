import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { realmWinter } from './realmNatalArt'
import { BODIES, bodiesHeld, pileOf, stepBodies, type Walker } from './realmNatalBodies'
import { winterAir } from './realmNatalSky'

const walker = (x: number, y: number): Walker => ({ x, y, facing: 0, moving: false, dex: 4, shiny: false, look: {} })

/** Steps the plaza with `who` for `seconds` at 30 Hz from clock `from`, and returns the clock it ended at. */
const stand = (who: Map<number, Walker>, seconds: number, from = 0, room: 'plaza' | 'cafe' | null = 'plaza') => {
  const dt = 1 / 30
  let t = from
  for (let i = 0; i < seconds * 30; i++) stepBodies(room, who, dt, (t += dt))
  return t
}

beforeEach(() => {
  realmWinter.on = true
  realmWinter.depth = 0.8
  winterAir.fall = 1
  stepBodies(null, new Map(), 0, 0)
})

afterEach(() => {
  realmWinter.on = false
  stepBodies(null, new Map(), 0, 0)
})

describe('everyone out in the cold', () => {
  it('gathers snow on a head that stands still while it falls, slowly, up to a whole pile', () => {
    const who = new Map([[7, walker(100, 100)]])
    stand(who, BODIES.settle - 1)
    expect(pileOf(7)).toBe(0)
    stand(who, BODIES.pile * 0.5 + 1, 10)
    expect(pileOf(7)).toBeGreaterThan(0.4)
    expect(pileOf(7)).toBeLessThan(0.6)
    stand(who, BODIES.pile, 100)
    expect(pileOf(7)).toBe(1)
  })

  it('gathers it faster under a heavy snow and not at all under a clear sky', () => {
    const who = new Map([[7, walker(100, 100)]])
    winterAir.fall = 3
    stand(who, BODIES.settle + BODIES.pile / 3 + 1)
    expect(pileOf(7)).toBe(1)
    stepBodies(null, new Map(), 0, 0)
    winterAir.fall = 0
    stand(who, 120)
    expect(pileOf(7)).toBe(0)
  })

  it('drops the pile the moment the head moves', () => {
    const me = walker(100, 100)
    const who = new Map([[7, me]])
    const t = stand(who, BODIES.settle + BODIES.pile + 1)
    expect(pileOf(7)).toBe(1)
    me.x += 2
    stepBodies('plaza', who, 1 / 30, t + 1 / 30)
    expect(pileOf(7)).toBe(0)
  })

  it('follows nobody indoors, in a base or outside the winter, and forgets who left', () => {
    const who = new Map([[7, walker(100, 100)], [8, walker(200, 100)]])
    stand(who, 1)
    // The plaza's own standing Pokémon are followed along with the two trainers.
    const standing = bodiesHeld().bodies - 2
    expect(standing).toBeGreaterThanOrEqual(0)
    who.delete(8)
    stand(who, 1, 2)
    expect(bodiesHeld().bodies).toBe(standing + 1)
    stand(who, 1, 4, 'cafe')
    expect(bodiesHeld()).toMatchObject({ bodies: 0, prints: 0, room: null })
    stand(who, 1, 6, null)
    expect(bodiesHeld().bodies).toBe(0)
    realmWinter.on = false
    stand(who, 1, 8)
    expect(bodiesHeld().bodies).toBe(0)
  })
})
