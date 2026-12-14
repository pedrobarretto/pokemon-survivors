import { describe, expect, it } from 'vitest'
import * as dm from '../engine/dmath'
import { FAMILY_ABILITIES } from '../data/abilities'
import { evolutionOf } from '../data/evolutions'
import { MEGAS } from '../data/megas'
import { runLearnset } from './learnsets'
import { NO_RANKS } from './meta'
import { MOVES, moveStats } from './moves'
import { NIHIL } from './pathLegendMoves'
import { startGame, type ReplayStart } from './replay'
import { spawnEnemy } from './enemies'
import { BASE_STATS } from './stats'
import type { Attack, Game } from './types'

const start: ReplayStart = { seed: 5, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** A run with the player facing right and one foe straight below it, `dy` px away. */
const withFoeBelow = (dy: number) => {
  const g = startGame(start)
  const p = g.player
  g.enemies.length = 0
  g.attacks.length = 0
  p.facing = { x: 1, y: 0 }
  spawnEnemy(g, 'rattata', p.x, p.y + dy)
  return g
}

/** The angle a hitbox travels or points at, from the player's body. */
const headingOf = (g: Game, a: Attack) =>
  a.motion.kind === 'linear' ? dm.atan2(a.motion.vy, a.motion.vx) : dm.atan2(a.y - (g.player.y - 8), a.x - g.player.x)

describe('Water Gun and Hydro Pump', () => {
  it('Water Gun aims at the nearest foe in reach, like Ember, and the way the player faces with none', () => {
    const g = withFoeBelow(120)
    MOVES.waterGun.fire(g, moveStats('waterGun', 1, BASE_STATS))
    const jet = g.attacks.find((a) => a.move === 'waterGun')!
    expect(Math.abs(headingOf(g, jet) - Math.PI / 2)).toBeLessThan(0.1)

    const far = withFoeBelow(400)
    MOVES.waterGun.fire(far, moveStats('waterGun', 1, BASE_STATS))
    expect(Math.abs(headingOf(far, far.attacks.find((a) => a.move === 'waterGun')!))).toBeLessThan(0.1)
  })

  it('Hydro Pump turns its jets to the nearest foe within their length', () => {
    const g = withFoeBelow(120)
    MOVES.hydroPump.fire(g, moveStats('hydroPump', 1, BASE_STATS))
    const splash = g.attacks.filter((a) => a.visual === 'pumpSplash')
    expect(splash.length).toBeGreaterThan(0)
    for (const a of splash) expect(a.y).toBeGreaterThan(g.player.y + 100)
  })
})

describe('Mega Zygarde', () => {
  it('casts Core Enforcer as Nihil Light: a beam to the crowd that goes through wards', () => {
    const g = withFoeBelow(120)
    const s = moveStats('coreEnforcer', 1, BASE_STATS)
    MOVES.coreEnforcer.fire(g, s)
    expect(g.attacks.some((a) => a.visual === 'nihilBeam')).toBe(false)

    const mega = withFoeBelow(120)
    mega.player.mega.stone = 'zygarde'
    mega.player.mega.active = 10
    MOVES.coreEnforcer.fire(mega, s)
    const beam = mega.attacks.find((a) => a.visual === 'nihilBeam')!
    expect(Math.abs(headingOf(mega, beam) - Math.PI / 2)).toBeLessThan(0.15)
    const hits = mega.attacks.filter((a) => a.move === 'coreEnforcer' && a.visual === 'hitbox')
    expect(hits).toHaveLength(NIHIL.segments)
    for (const a of hits) expect(a.ignoreWards).toBe(true)
  })

  it('Zygarde can learn Thousand Arrows as a move: Bonemerang, evolved with Soft Sand', () => {
    expect(runLearnset('zygarde', null)).toContain('bonemerang')
    expect(evolutionOf('bonemerang')).toMatchObject({ to: 'thousandArrows', item: 'softSand' })
  })
})

describe('requested learnsets and abilities', () => {
  it("Mega Gardevoir's Pixilate has a Normal move to power on Gardevoir", () => {
    expect(MEGAS.gardevoir.stats.typeDamage.normal).toBeGreaterThan(0)
    expect(runLearnset('ralts', 'gardevoir').some((m) => MOVES[m].type === 'normal')).toBe(true)
  })

  it('Budew learns Solar Beam for its sunny Weather Ball and can pick Chlorophyll', () => {
    expect(runLearnset('budew', null)).toContain('solarBeam')
    expect(FAMILY_ABILITIES.budew).toContain('chlorophyll')
  })
})
