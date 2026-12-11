import { describe, expect, it } from 'vitest'
import { isExclusiveFamily, PLAYABLE_IDS } from '../data/hatchlings'
import { isLegend } from '../data/legends'
import { dexGoal } from './dexRegions'
import { createGame } from './game'
import { BASE_STATS } from './stats'
import type { Game, Pickup } from './types'
import {
  bestStat, createWinterKitC, pickupWorth, quarkAfter, quarkAfterPickup, quarkFill, quarkNeed, QUARK_STATS, WINTER_KIT_C, winterKitCDeltas, type WinterKitC,
} from './winterKitCRules'
import { updateWinterKitC, winterKitCPickup } from './winterKitCSystem'

const Q = WINTER_KIT_C.quark

const fresh = (patch: Partial<WinterKitC> = {}): WinterKitC => ({ kind: 'quark', charge: 0, on: 0, span: Q.hold, ext: 0, down: 0, stat: 'speed', ...patch })

describe('Iron Bundle’s Quark Drive', () => {
  it('belongs to Iron Bundle alone', () => {
    expect(createWinterKitC('ironBundle')).toEqual(fresh())
    expect(createWinterKitC('delibird')).toBeNull()
    expect(createWinterKitC('charmander')).toBeNull()
  })

  it('needs more charge as it levels up, never past the cap', () => {
    expect(quarkNeed(1)).toBe(Q.need.base)
    expect(quarkNeed(10)).toBeGreaterThan(quarkNeed(1))
    expect(quarkNeed(500)).toBe(Q.need.cap)
  })

  it('charges with every pickup, an Exp. gem the least, and ignites when full', () => {
    expect(pickupWorth('xp')).toBe(Q.gain.xp)
    expect(pickupWorth('coin')).toBe(Q.gain.other)
    expect(pickupWorth('present')).toBeGreaterThan(pickupWorth('xp'))
    expect(quarkAfterPickup(fresh({ charge: 3 }), 1, 1)).toMatchObject({ charge: 4, ignite: false })
    expect(quarkAfterPickup(fresh({ charge: quarkNeed(1) - 1 }), 1, 1)).toMatchObject({ charge: 0, ignite: true })
    // A big pickup spills over: the sack starts the next charge empty.
    expect(quarkAfterPickup(fresh({ charge: quarkNeed(1) - 1 }), 1, Q.gain.other)).toMatchObject({ charge: 0, ignite: true })
  })

  it('feeds the burning thrusters with pickups, up to the cap of a burn', () => {
    const burning = fresh({ on: 3, span: Q.hold })
    const fed = quarkAfterPickup(burning, 1, 1)
    expect(fed.ignite).toBe(false)
    expect(fed.charge).toBe(0)
    expect(fed.on).toBeCloseTo(3 + Q.extend.per)
    expect(fed.span).toBeCloseTo(Q.hold + Q.extend.per)
    // However much is picked up, a burn is never fed past the cap.
    let kit = burning
    for (let i = 0; i < 500; i++) kit = { ...kit, ...quarkAfterPickup(kit, 1, Q.gain.other) }
    expect(kit.ext).toBeCloseTo(Q.extend.cap)
    expect(kit.on).toBeCloseTo(3 + Q.extend.cap)
    expect(kit.span).toBeCloseTo(Q.hold + Q.extend.cap)
  })

  it('charges nothing while it vents: the wait is fixed', () => {
    const venting = fresh({ down: 5, charge: 0 })
    expect(quarkAfterPickup(venting, 1, 50)).toMatchObject({ charge: 0, on: 0, ignite: false })
  })

  it('burns down into the vent, then vents down to a sack that charges again', () => {
    expect(quarkAfter(2, 0, 0.5)).toEqual({ on: 1.5, down: 0, ended: false })
    expect(quarkAfter(0.3, 0, 0.5)).toEqual({ on: 0, down: Q.cooldown, ended: true })
    expect(quarkAfter(0, Q.cooldown, 2)).toEqual({ on: 0, down: Q.cooldown - 2, ended: false })
    expect(quarkAfter(0, 0.1, 2)).toEqual({ on: 0, down: 0, ended: false })
  })

  it('raises the stat the build is furthest ahead in, Speed on a tie', () => {
    expect(bestStat(BASE_STATS)).toBe('speed')
    expect(bestStat({ ...BASE_STATS, might: BASE_STATS.might + 3 * Q.step.might })).toBe('might')
    expect(bestStat({ ...BASE_STATS, cooldown: BASE_STATS.cooldown - 2 * Q.step.haste, might: BASE_STATS.might + Q.step.might })).toBe('haste')
    expect(bestStat({ ...BASE_STATS, area: BASE_STATS.area + 2 * Q.step.area })).toBe('area')
    // A level of each held item weighs the same: the tie goes to Speed, then Damage.
    expect(bestStat({ ...BASE_STATS, speed: BASE_STATS.speed + Q.step.speed, might: BASE_STATS.might + Q.step.might })).toBe('speed')
    expect(bestStat({ ...BASE_STATS, might: BASE_STATS.might + Q.step.might, area: BASE_STATS.area + Q.step.area })).toBe('might')
  })

  it('boosts only while the thrusters burn, by a fixed amount per stat', () => {
    expect(winterKitCDeltas(undefined)).toEqual([])
    expect(winterKitCDeltas(fresh())).toEqual([])
    expect(winterKitCDeltas(fresh({ down: 3 }))).toEqual([])
    for (const stat of QUARK_STATS) expect(winterKitCDeltas(fresh({ on: 1, stat }))).toEqual([Q.boost[stat]])
  })

  it('reads its meter as the charge, the burn left, then the vent’s progress', () => {
    expect(quarkFill(fresh({ charge: quarkNeed(1) / 2 }), 1)).toBeCloseTo(0.5)
    expect(quarkFill(fresh({ on: Q.hold / 4, span: Q.hold }), 1)).toBeCloseTo(0.25)
    expect(quarkFill(fresh({ down: Q.cooldown }), 1)).toBe(0)
    expect(quarkFill(fresh({ down: Q.cooldown / 4 }), 1)).toBeCloseTo(0.75)
  })
})

describe('Iron Bundle in a run', () => {
  const start = (starter: 'ironBundle' | 'delibird' = 'ironBundle'): Game => createGame(starter, { w: 480, h: 270 }, 7)

  const gem = (g: Game): Pickup => ({ id: g.nextId++, x: g.player.x, y: g.player.y, vx: 0, vy: 0, attracted: true, age: 0, kind: 'xp', value: 0 })

  const fill = (g: Game) => {
    for (let i = 0; i < quarkNeed(g.player.level); i++) winterKitCPickup(g, gem(g))
  }

  it('carries the kit, and nobody else does', () => {
    expect(start().player.kitWC).toEqual(fresh())
    expect('kitWC' in start('delibird').player).toBe(false)
  })

  it('ignites on the pickup that fills the sack: Speed out of the egg, a blast, and the boost on', () => {
    const g = start()
    const speed = g.player.stats.speed
    fill(g)
    const kit = g.player.kitWC
    expect(kit).toMatchObject({ charge: 0, on: Q.hold, span: Q.hold, down: 0, stat: 'speed' })
    expect(g.player.stats.speed).toBeCloseTo(speed + Q.boost.speed.speed)
    expect(g.attacks.some((a) => a.visual === 'wcIgnite')).toBe(true)
  })

  it('drops the boost as the burn ends, vents for the fixed wait, then charges again', () => {
    const g = start()
    const speed = g.player.stats.speed
    fill(g)
    // The kit's own tick, so nothing the world does (a hitstop, a gem pulled in) moves the clock.
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) updateWinterKitC(g, 1 / 60)
    }
    run(Q.hold + 0.5)
    expect(g.player.kitWC?.on).toBe(0)
    expect(g.player.kitWC?.down).toBeGreaterThan(Q.cooldown - 1)
    expect(g.player.stats.speed).toBeCloseTo(speed)
    winterKitCPickup(g, gem(g))
    expect(g.player.kitWC?.charge).toBe(0)
    run(Q.cooldown)
    expect(g.player.kitWC?.down).toBe(0)
    winterKitCPickup(g, gem(g))
    expect(g.player.kitWC?.charge).toBe(1)
  })
})

describe('Iron Bundle, the event’s own', () => {
  it('is a regular Pokémon out of every draw: no Legend mode, no Desafio do dia, no shiny ticket', () => {
    expect(isLegend('ironBundle')).toBe(false)
    expect(PLAYABLE_IDS).toContain('ironBundle')
    expect(isExclusiveFamily('ironBundle')).toBe(true)
  })

  it('is asked for by no region’s Pokédex', () => {
    expect(dexGoal('paldea')).not.toContain(991)
  })
})
