import { describe, expect, it } from 'vitest'
import type { PlayableId } from '../data/hatchlings'
import { spawnHazard } from './bosses'
import { hurtPlayer } from './combat'
import { spawnEnemy } from './enemies'
import { createGame, step } from './game'
import { snapshot } from './snapshot'
import type { Game } from './types'
import {
  createWinterKitB, echoShare, leaveBell, noseAfter, plateGrown, pressPower, relink, skateLevel, sneezePuffs, snowAfter, snowFull, spinArea, spinPower,
  tollPower, tollRadius, wallBlocks, WINTER_KIT_B, winterKitBDeltas, type Bell,
} from './winterKitBRules'
import { winterKitBCast } from './winterKitBSystem'

const run = (starter: PlayableId): Game => createGame(starter, { w: 480, h: 270 }, 7)

const idle = { move: { x: 0, y: 0 }, special: false }
const east = { move: { x: 1, y: 0 }, special: false }

const bell = (x: number, y: number, left = 5): Bell => ({ x, y, left, next: 1, links: 0 })

describe('winter batch B rules', () => {
  it('gives a kit only to its families', () => {
    expect(createWinterKitB('charmander')).toBeNull()
    expect(createWinterKitB('chingling')?.kind).toBe('chime')
    expect(createWinterKitB('cubchoo')?.kind).toBe('sneeze')
    expect(createWinterKitB('cetoddle')?.kind).toBe('snowball')
    expect(createWinterKitB('bergmite')?.kind).toBe('fortress')
  })

  it('links bells within reach of each other, up to the stage cap', () => {
    const C = WINTER_KIT_B.chime
    const bells = [bell(0, 0), bell(C.link[0], 0), bell(C.link[0] * 2 - 1, 0), bell(0, C.link[0] - 1)]
    relink(bells, 0)
    // The first reaches the second and the fourth; the third only the second.
    expect(bells.map((b) => b.links)).toEqual([2, 2, 1, 1])
    const cluster = [bell(0, 0), bell(30, 0), bell(0, 30), bell(30, 30)]
    relink(cluster, 0)
    expect(cluster.map((b) => b.links)).toEqual([C.links[0], C.links[0], C.links[0], C.links[0]])
    relink(cluster, 1)
    expect(cluster.every((b) => b.links === C.links[1])).toBe(true)
  })

  it('rings a bell again instead of stacking one on it, and lets the oldest give way past the count', () => {
    const C = WINTER_KIT_B.chime
    const bells: Bell[] = []
    leaveBell(bells, 0, 0, 0)
    bells[0]!.left = 1
    leaveBell(bells, C.apart - 1, 0, 0)
    expect(bells).toHaveLength(1)
    expect(bells[0]!.left).toBe(C.life[0])
    leaveBell(bells, 40, 0, 0)
    leaveBell(bells, 80, 0, 0)
    expect(bells).toHaveLength(C.max[0])
    bells[1]!.left = 0.5
    leaveBell(bells, 120, 0, 0)
    expect(bells).toHaveLength(C.max[0])
    expect(bells.some((b) => b.x === 40)).toBe(false)
  })

  it('tolls harder and wider for each bell it resonates with, and answers Uproar the same way', () => {
    const C = WINTER_KIT_B.chime
    expect(tollPower(0, 0)).toBe(C.power[0])
    expect(tollPower(1, 3)).toBeCloseTo(C.power[1] * (1 + 3 * C.bonus))
    expect(tollRadius(0, 2)).toBeCloseTo(C.r[0] * (1 + 2 * C.grow))
    expect(echoShare(0)).toBe(C.echo)
    expect(echoShare(2)).toBeGreaterThan(echoShare(1))
  })

  it("fills the nose in the stage's seconds, faster in the snow, and never past full", () => {
    const S = WINTER_KIT_B.sneeze
    expect(noseAfter(0, S.fill[0], 0, false)).toBe(1)
    expect(noseAfter(0, S.fill[0] / 2, 0, false)).toBeCloseTo(0.5)
    expect(noseAfter(0, S.fill[1] / S.snow, 1, true)).toBeCloseTo(1)
    expect(noseAfter(0.9, 99, 0, false)).toBe(1)
  })

  it('lets only Beartic skate, a level at a time up to its cap', () => {
    const K = WINTER_KIT_B.sneeze.skate
    expect(skateLevel(99, 0)).toBe(0)
    expect(skateLevel(K.ramp * 0.9, 1)).toBe(0)
    expect(skateLevel(K.ramp * 2.1, 1)).toBe(2)
    expect(skateLevel(99, 1)).toBe(K.levels[1])
    expect(winterKitBDeltas({ kind: 'sneeze', meter: 0, walked: 0, moving: 0, still: 0, level: 2, acc: 0 }, 1)).toEqual([{ speed: 2 * K.speed }])
  })

  it('lays the sneeze as a cone: three puffs along its way, each wider than the last', () => {
    const puffs = sneezePuffs(0, 0, 0, 100, 10)
    expect(puffs.map((p) => p.y)).toEqual([0, 0, 0])
    expect(puffs[0]!.x).toBeLessThan(puffs[1]!.x)
    expect(puffs[2]!.x).toBeLessThanOrEqual(100)
    expect(puffs[0]!.r).toBeLessThan(puffs[1]!.r)
    expect(puffs[1]!.r).toBeLessThan(puffs[2]!.r)
  })

  it('grows the snowball with the walk, twice as fast in the snow, and caps what it adds', () => {
    const B = WINTER_KIT_B.snowball
    expect(snowAfter(0, B.full[0] / 2, 0, false)).toBeCloseTo(0.5)
    expect(snowAfter(0, B.full[0] / 2, 0, true)).toBe(1)
    expect(snowAfter(0.5, -10, 0, false)).toBe(0.5)
    expect(snowFull(snowAfter(0.9, 9999, 1, false))).toBe(true)
    expect(spinPower(0, 0)).toBe(1)
    expect(spinPower(1, 1)).toBeCloseTo(1 + B.power[1])
    expect(spinPower(7, 1)).toBeCloseTo(1 + B.power[1])
    expect(spinArea(1)).toBeCloseTo(1 + B.area)
    expect(winterKitBDeltas({ kind: 'snowball', snow: 0, walked: 0, force: true }, 1)).toEqual([{ might: B.force[1] }])
    expect(winterKitBDeltas({ kind: 'snowball', snow: 1, walked: 0, force: false }, 1)).toEqual([])
  })

  it('grows plates up to the cap, then calves; each plate is armor and weighs on Body Press', () => {
    const F = WINTER_KIT_B.fortress
    expect(plateGrown(0, 0)).toEqual({ plates: 1, calved: false })
    expect(plateGrown(F.cap[0], 0)).toEqual({ plates: F.cap[0], calved: true })
    expect(plateGrown(F.cap[0], 1)).toEqual({ plates: F.cap[0] + 1, calved: false })
    expect(pressPower(0)).toBe(1)
    expect(pressPower(5)).toBeCloseTo(1 + 5 * F.press)
    expect(winterKitBDeltas({ kind: 'fortress', plates: 2, grow: 0, shed: 0 }, 0)).toEqual([{ armor: 2 * F.armor, damageTaken: 2 * F.damageTaken }])
    expect(winterKitBDeltas({ kind: 'fortress', plates: 0, grow: 0, shed: 0 }, 0)).toEqual([])
  })

  it('raises a wall across the way to the foe, its blocks side by side', () => {
    const W = WINTER_KIT_B.fortress.wall
    const east = wallBlocks(0, 0, 50, 0, 0)
    expect(east).toHaveLength(W.blocks[0])
    for (const b of east) expect(b.x).toBeCloseTo(W.dist[0])
    expect(east.map((b) => b.y)).toEqual([-W.gap, 0, W.gap])
    expect(wallBlocks(0, 0, 0, -9, 1)).toHaveLength(W.blocks[1])
    // No way at all: straight ahead, down the screen.
    for (const b of wallBlocks(0, 0, 0, 0, 0)) expect(b.y).toBeCloseTo(W.dist[0])
  })
})

describe('winter batch B kits in a run', () => {
  it('Chingling leaves a bell where it casts, one every gap, and the bells toll', () => {
    const g = run('chingling')
    const kit = g.player.kitWB
    if (kit?.kind !== 'chime') throw new Error('no chime')
    winterKitBCast(g)
    winterKitBCast(g)
    expect(kit.bells).toHaveLength(1)
    expect(kit.rest).toBe(WINTER_KIT_B.chime.gap)
    const before = g.attacks.filter((a) => a.visual === 'wbToll').length
    for (let i = 0; i < 30; i++) step(g, idle, 1 / 60)
    expect(g.attacks.filter((a) => a.visual === 'wbToll').length + g.player.moves.length).toBeGreaterThan(before)
  })

  it('Cubchoo holds a full nose until a foe is in reach, then the sneeze freezes it', () => {
    const g = run('cubchoo')
    const kit = g.player.kitWB
    if (kit?.kind !== 'sneeze') throw new Error('no sneeze')
    kit.meter = 1
    step(g, idle, 1 / 60)
    expect(kit.meter).toBe(1)
    spawnEnemy(g, 'geodude', g.player.x + 30, g.player.y)
    const e = g.enemies[g.enemies.length - 1]!
    e.hp = 1e9
    for (let i = 0; i < 6; i++) step(g, idle, 1 / 60)
    expect(kit.meter).toBeLessThan(0.1)
    expect(e.status.freeze.time).toBeGreaterThan(0)
  })

  it('Beartic builds skating speed as it walks and loses it when it stops', () => {
    const g = run('cubchoo')
    const kit = g.player.kitWB
    if (kit?.kind !== 'sneeze') throw new Error('no sneeze')
    g.player.stage = 1
    const slow = g.player.stats.speed
    for (let i = 0; i < 120; i++) step(g, east, 1 / 60)
    expect(kit.level).toBe(WINTER_KIT_B.sneeze.skate.levels[1])
    expect(g.player.stats.speed).toBeGreaterThan(slow)
    expect(g.attacks.some((a) => a.visual === 'wbIce' && a.ground)).toBe(true)
    for (let i = 0; i < 30; i++) step(g, idle, 1 / 60)
    expect(kit.level).toBe(0)
  })

  it('Cetoddle rolls its snowball as it walks and spends it on Ice Spinner', () => {
    const g = run('cetoddle')
    const kit = g.player.kitWB
    if (kit?.kind !== 'snowball') throw new Error('no snowball')
    g.player.moves[0]!.cooldown = 99
    for (let i = 0; i < 60; i++) step(g, east, 1 / 60)
    expect(kit.snow).toBeGreaterThan(0.2)
    const grown = kit.snow
    for (let i = 0; i < 30; i++) step(g, idle, 1 / 60)
    expect(kit.snow).toBe(grown)
    g.player.moves[0]!.cooldown = 0
    step(g, idle, 1 / 60)
    expect(kit.snow).toBe(0)
    expect(g.attacks.some((a) => a.visual === 'wbSpin' && a.tier > 0)).toBe(true)
  })

  it('Bergmite grows plates into armor, and a hit breaks one off as a wall', () => {
    const g = run('bergmite')
    const kit = g.player.kitWB
    if (kit?.kind !== 'fortress') throw new Error('no fortress')
    const armor = g.player.stats.armor
    kit.grow = 0
    step(g, idle, 1 / 60)
    expect(kit.plates).toBe(1)
    expect(g.player.stats.armor).toBeCloseTo(armor + WINTER_KIT_B.fortress.armor)
    g.player.iframes = 0
    hurtPlayer(g, 5)
    expect(kit.plates).toBe(0)
    expect(g.attacks.filter((a) => a.visual === 'wbWall')).toHaveLength(WINTER_KIT_B.fortress.wall.blocks[0])
    // Another hit right away breaks nothing more off.
    kit.plates = 2
    g.player.iframes = 0
    hurtPlayer(g, 5)
    expect(kit.plates).toBe(2)
  })

  it("stops an enemy shot that reaches one of Bergmite's walls", () => {
    const g = run('bergmite')
    const kit = g.player.kitWB
    if (kit?.kind !== 'fortress') throw new Error('no fortress')
    kit.plates = 1
    g.player.iframes = 0
    hurtPlayer(g, 5)
    const block = g.attacks.find((a) => a.visual === 'wbWall')
    if (!block) throw new Error('no wall')
    spawnHazard(g, { kind: 'shot', visual: 'rock', x: block.x, y: block.y + 6, r: 3, damage: 5, ttl: 5 })
    spawnHazard(g, { kind: 'shot', visual: 'rock', x: block.x + 200, y: block.y, r: 3, damage: 5, ttl: 5 })
    const [shot, far] = g.hazards.slice(-2)
    if (!shot || !far) throw new Error('no shots')
    step(g, idle, 1 / 60)
    step(g, idle, 1 / 60)
    expect(g.hazards.includes(shot) && shot.age < shot.ttl).toBe(false)
    expect(g.hazards.includes(far) && far.age < far.ttl).toBe(true)
  })

  it('keeps its state plain, so snapshots and co-op hashes take it', () => {
    for (const id of ['chingling', 'cubchoo', 'cetoddle', 'bergmite'] as const) {
      const g = run(id)
      for (let i = 0; i < 180; i++) step(g, east, 1 / 60)
      expect(() => snapshot(g)).not.toThrow()
    }
  })
})
