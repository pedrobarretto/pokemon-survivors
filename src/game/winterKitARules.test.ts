import { describe, expect, it } from 'vitest'
import type { PlayableId } from '../data/hatchlings'
import { hurtPlayer, killEnemy } from './combat'
import { spawnEnemy } from './enemies'
import { createGame, step } from './game'
import { pendingEvolution } from './leveling'
import type { Game } from './types'
import {
  bashEvolves, castsInPairs, coldAfter, createWinterKitA, faceAfter, faceOn, giftTaken, HEAL_PRESENT, PRESENTS, rainOf, rollPresent, sackAfter, sackNeed,
  trailStep, WINTER_KIT_A, winterKitADeltas, winterKitAForm,
} from './winterKitARules'

describe('Delibird’s presents', () => {
  it('draws each kind by its weight, and no healing one where none may come', () => {
    const total = PRESENTS.reduce((sum, p) => sum + p.weight, 0)
    expect(rollPresent(0, true)).toBe(0)
    expect(rollPresent((PRESENTS[0].weight + 1) / total, true)).toBe(1)
    expect(rollPresent((PRESENTS[0].weight + PRESENTS[1].weight + 1) / total, true)).toBe(2)
    expect(rollPresent(0.999, true)).toBe(HEAL_PRESENT)
    expect(rollPresent(0.999, false)).toBe(1)
  })

  it('fills the sack with KOs, more of them as it levels up, never past the cap', () => {
    expect(sackNeed(1)).toBe(WINTER_KIT_A.sack.need.base)
    expect(sackNeed(10)).toBeGreaterThan(sackNeed(1))
    expect(sackNeed(500)).toBe(WINTER_KIT_A.sack.need.cap)
    expect(sackAfter(3, 1, false)).toEqual({ kos: 4, rain: false })
    expect(sackAfter(sackNeed(1) - 1, 1, false)).toEqual({ kos: 0, rain: true })
    // Raining, the sack doesn't count.
    expect(sackAfter(3, 1, true)).toEqual({ kos: 3, rain: false })
  })

  it('rains more presents with the level, capped, a healing one among them', () => {
    expect(rainOf(1).presents).toBe(WINTER_KIT_A.sack.rain.base)
    expect(rainOf(500).presents).toBe(WINTER_KIT_A.sack.rain.cap)
    expect(rainOf(1).gifts).toBeGreaterThan(0)
    expect(rainOf(500).gifts).toBeLessThan(rainOf(500).presents)
  })

  it('opens a healing present only from close by', () => {
    expect(giftTaken(0, 0, 10, 0, 8)).toBe(true)
    expect(giftTaken(0, 0, 40, 0, 8)).toBe(false)
  })
})

describe('Stantler’s antlers', () => {
  it('grows into Wyrdeer on enough Psyshield Bash KOs', () => {
    expect(bashEvolves(WINTER_KIT_A.antlers.evolve - 1)).toBe(false)
    expect(bashEvolves(WINTER_KIT_A.antlers.evolve)).toBe(true)
  })

  it('drops a patch of light every few px moved, and none across a jump', () => {
    const T = WINTER_KIT_A.antlers.trail
    expect(trailStep(0, T.every - 1)).toEqual({ drops: 0, acc: T.every - 1 })
    expect(trailStep(T.every - 1, 2)).toEqual({ drops: 1, acc: 1 })
    expect(trailStep(5, T.jump + 1)).toEqual({ drops: 0, acc: 0 })
  })

  it('adds the shield’s armor only while it stands', () => {
    const kit = createWinterKitA('stantler')
    expect(winterKitADeltas(kit ?? undefined, 0)).toEqual([])
    expect(winterKitADeltas({ kind: 'antlers', kos: 0, shield: 1, on: true, lx: 0, ly: 0, acc: 0 }, 1)).toEqual([
      { armor: WINTER_KIT_A.antlers.shield.armor[1], damageTaken: WINTER_KIT_A.antlers.shield.damageTaken[1] },
    ])
  })
})

describe('Vanillite’s cold', () => {
  it('gathers on its own, faster with foes around, up to the stage’s count and never past full', () => {
    const C = WINTER_KIT_A.chill
    expect(coldAfter(0, 0, 0, 1)).toBe(C.base)
    expect(coldAfter(0, 2, 0, 1)).toBe(C.base + 2 * C.perFoe)
    expect(coldAfter(0, 99, 0, 1)).toBe(C.base + C.foes[0] * C.perFoe)
    expect(coldAfter(0, 99, 2, 1)).toBeGreaterThan(coldAfter(0, 99, 0, 1))
    expect(coldAfter(C.full - 1, 99, 2, 1)).toBe(C.full)
  })

  it('casts in pairs only as Vanilluxe', () => {
    expect([castsInPairs(0), castsInPairs(1), castsInPairs(2)]).toEqual([false, false, true])
  })
})

describe('Eiscue’s Ice Face', () => {
  it('grows back on a fixed clock, sooner under snow', () => {
    const F = WINTER_KIT_A.face
    expect(faceAfter(F.cooldown, 1, false)).toBe(F.cooldown - 1)
    expect(faceAfter(F.cooldown, F.snow, true)).toBeCloseTo(0)
    expect(faceAfter(0.5, 1, false)).toBe(0)
    expect(faceOn(0)).toBe(true)
    expect(faceOn(0.1)).toBe(false)
  })

  it('is armor while on, speed while gone, and the Noice Face shows only then', () => {
    expect(winterKitADeltas({ kind: 'face', down: 0, total: 16 }, 0)).toEqual([WINTER_KIT_A.face.on])
    expect(winterKitADeltas({ kind: 'face', down: 4, total: 16 }, 0)).toEqual([WINTER_KIT_A.face.off])
    expect(winterKitAForm({ kind: 'face', down: 0, total: 16 })).toBeUndefined()
    expect(winterKitAForm({ kind: 'face', down: 4, total: 16 })).toBe('noice')
    expect(winterKitAForm(undefined)).toBeUndefined()
  })
})

describe('the kits', () => {
  it('exist only for their families', () => {
    expect(createWinterKitA('delibird')?.kind).toBe('sack')
    expect(createWinterKitA('stantler')?.kind).toBe('antlers')
    expect(createWinterKitA('vanillite')?.kind).toBe('chill')
    expect(createWinterKitA('eiscue')?.kind).toBe('face')
    expect(createWinterKitA('charmander')).toBeNull()
  })
})

describe('in a run', () => {
  const run = (starter: PlayableId): Game => createGame(starter, { w: 480, h: 270 }, 7)
  const idle = { move: { x: 0, y: 0 }, special: false }
  const ticks = (g: Game, n: number, input = idle) => {
    for (let i = 0; i < n; i++) step(g, input, 1 / 60)
  }
  const count = (g: Game, visual: string) => g.attacks.filter((a) => a.visual === visual).length

  it('leaves everyone else without the field', () => {
    expect('kitWA' in run('charmander').player).toBe(false)
  })

  it('empties Delibird’s full sack in a rain of presents, a healing one among them', () => {
    const g = run('delibird')
    for (let i = 0; i < sackNeed(1); i++) killEnemy(g, spawnEnemy(g, 'rattata', g.player.x + 300, g.player.y), 'present')
    const kit = g.player.kitWA
    expect(kit?.kind === 'sack' && kit.rain).toBe(rainOf(1).presents)
    ticks(g, 60 * 3)
    expect(kit?.kind === 'sack' && kit.rain).toBe(0)
    expect(count(g, 'waGift')).toBe(rainOf(1).gifts)
  })

  it('heals whoever opens a healing present, once', () => {
    const g = run('delibird')
    for (let i = 0; i < sackNeed(1); i++) killEnemy(g, spawnEnemy(g, 'rattata', g.player.x + 300, g.player.y), 'present')
    ticks(g, 60 * 3)
    const gift = g.attacks.find((a) => a.visual === 'waGift')
    if (!gift) throw new Error('no healing present fell')
    g.player.hp = 10
    g.player.x = gift.x
    g.player.y = gift.y
    ticks(g, 12)
    expect(g.player.hp).toBeGreaterThan(10)
    expect(count(g, 'waGift')).toBe(0)
  })

  it('grows Stantler into Wyrdeer on Psyshield Bash’s KOs, whatever its level', () => {
    const g = run('stantler')
    expect(pendingEvolution(g)).toBeNull()
    for (let i = 0; i < WINTER_KIT_A.antlers.evolve; i++) killEnemy(g, spawnEnemy(g, 'rattata', g.player.x + 300, g.player.y), 'psyshieldBash')
    expect(pendingEvolution(g)?.to).toBe(899)
    // Another move's KOs don't count.
    const other = run('stantler')
    for (let i = 0; i < WINTER_KIT_A.antlers.evolve; i++) killEnemy(other, spawnEnemy(other, 'rattata', other.player.x + 300, other.player.y), 'swift')
    expect(pendingEvolution(other)).toBeNull()
  })

  it('lays Wyrdeer’s trail of light as it moves, never as Stantler', () => {
    const g = run('stantler')
    ticks(g, 60, { move: { x: 1, y: 0 }, special: false })
    expect(count(g, 'waTrail')).toBe(0)
    g.player.stage = 1
    ticks(g, 60, { move: { x: 1, y: 0 }, special: false })
    expect(count(g, 'waTrail')).toBeGreaterThan(2)
  })

  it('lets Vanillite’s cold go in a frost once full, and Vanilluxe’s second head sends another', () => {
    const g = run('vanillite')
    const kit = g.player.kitWA
    if (kit?.kind !== 'chill') throw new Error('no kit')
    kit.cold = WINTER_KIT_A.chill.full
    ticks(g, 20)
    expect(count(g, 'waFrost')).toBe(1)
    expect(kit.cold).toBeLessThan(WINTER_KIT_A.chill.full / 2)
    g.player.stage = 2
    kit.cold = WINTER_KIT_A.chill.full
    ticks(g, 20)
    expect(kit.twin).toBeGreaterThan(0)
    ticks(g, Math.ceil(WINTER_KIT_A.chill.frost.twin * 60) + 2)
    expect(g.attacks.filter((a) => a.visual === 'waFrost' && a.tier === 1)).toHaveLength(1)
  })

  it('repeats Vanilluxe’s casts through the Echo, and no one else’s', () => {
    const g = run('vanillite')
    ticks(g, 120)
    expect(g.player.moves.every((m) => m.echo === undefined)).toBe(true)
    g.player.stage = 2
    ticks(g, 120)
    expect(g.player.moves.some((m) => m.echo !== undefined)).toBe(true)
  })

  it('lets the Ice Face take one hit, shatter, and come back after its cooldown', () => {
    const g = run('eiscue')
    const hp = g.player.hp
    hurtPlayer(g, 20)
    expect(g.player.hp).toBe(hp)
    expect(count(g, 'waShatter')).toBe(1)
    expect(count(g, 'waShard')).toBe(WINTER_KIT_A.face.shatter.shards)
    const kit = g.player.kitWA
    expect(kit?.kind === 'face' && kit.down).toBe(WINTER_KIT_A.face.cooldown)
    // Without the block the next hit lands.
    g.player.iframes = 0
    hurtPlayer(g, 20)
    expect(g.player.hp).toBeLessThan(hp)
    if (kit?.kind !== 'face') throw new Error('no kit')
    kit.down = 0.1
    ticks(g, 10)
    expect(kit.down).toBe(0)
  })
})
