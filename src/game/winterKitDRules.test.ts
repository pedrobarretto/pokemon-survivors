import { describe, expect, it } from 'vitest'
import { HATCHLINGS, isExclusiveFamily, PLAYABLE_IDS } from '../data/hatchlings'
import { isPlushFamily, PLUSH_POOL } from '../data/plushes'
import { SUDOWOODO_EGG } from '../data/winterFamiliesD'
import { ENEMIES } from '../data/enemies'
import { createGame, step, type StepInput } from './game'
import type { Game } from './types'
import {
  createWinterKitD, mimicFill, posedAfter, poseCharge, poseHold, poseReady, posesAt, surpriseFull, surprisePower, tearsReady, WINTER_KIT_D, type WinterKitD,
} from './winterKitDRules'
import { treePosed } from './winterKitDSystem'

const P = WINTER_KIT_D.pose
const T = WINTER_KIT_D.tears
const TICK = 1 / 60
const VIEW = { w: 480, h: 270 }

const fresh = (patch: Partial<WinterKitD> = {}): WinterKitD => ({ kind: 'mimic', ready: 0, on: false, posed: 0, wet: false, ...patch })

const STILL: StepInput = { move: { x: 0, y: 0 }, special: false }
const WALK: StepInput = { move: { x: 1, y: 0 }, special: false }

/** A Bonsly run, as Sudowoodo when `stage` is 1, with no horde around. */
const run = (stage = 0): Game => {
  const g = createGame('bonsly', VIEW, 7)
  g.player.stage = stage
  g.enemies.length = 0
  return g
}

const steps = (g: Game, input: StepInput, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / TICK); i++) step(g, input, TICK)
}

describe('Bonsly’s line', () => {
  it('has the kit, and nobody else does', () => {
    expect(createWinterKitD('bonsly')).toEqual(fresh())
    expect(createWinterKitD('stantler')).toBeNull()
    expect(createWinterKitD('charmander')).toBeNull()
    expect(createGame('charmander', VIEW, 1).player.kitWD).toBeUndefined()
  })

  it('is a Rare Egg family like any other, but for the plush machine', () => {
    expect(SUDOWOODO_EGG).toBe('rare')
    expect(HATCHLINGS.bonsly.egg).toBe(SUDOWOODO_EGG)
    expect(isExclusiveFamily('bonsly')).toBe(false)
    expect(PLAYABLE_IDS).toContain('bonsly')
    // The machine shuffles its whole pool each week: one more family would change the weeks already drawn.
    expect(isPlushFamily('bonsly')).toBe(false)
    expect((PLUSH_POOL as readonly string[]).includes('bonsly')).toBe(false)
    // Its two species still roam the horde as wild Pokémon.
    expect(ENEMIES.bonsly.dex).toBe(HATCHLINGS.bonsly.line[0].dex)
    expect(ENEMIES.sudowoodo.dex).toBe(HATCHLINGS.bonsly.line[1].dex)
  })

  it('cries as Bonsly and poses as Sudowoodo', () => {
    expect(posesAt(0)).toBe(false)
    expect(posesAt(1)).toBe(true)
  })
})

describe('Fake Tears', () => {
  it('start once Bonsly stood still long enough, recharged', () => {
    expect(tearsReady(0, T.settle)).toBe(true)
    expect(tearsReady(0, T.settle - 0.01)).toBe(false)
    expect(tearsReady(0.5, 10)).toBe(false)
  })

  it('leave the foes around marked, then wait a fixed time', () => {
    const g = run()
    steps(g, STILL, T.settle + 0.1)
    expect(g.attacks.some((a) => a.visual === 'wdTears' && a.status?.kind === 'mark')).toBe(true)
    expect(g.player.kitWD?.ready).toBeGreaterThan(T.cooldown - 0.2)
    // However much cooldown the build cuts, the wait is the wait.
    g.player.stats.cooldown = 0.3
    steps(g, STILL, 2)
    expect(g.attacks.filter((a) => a.visual === 'wdTears' && a.age < 0.5)).toHaveLength(0)
    expect(g.player.kitWD?.ready).toBeGreaterThan(T.cooldown - 2.3)
    // Bonsly never hides.
    expect(g.player.hidden).toBeNull()
  })
})

describe('the tree pose', () => {
  it('is struck standing still, recharged and not posing already', () => {
    expect(poseReady(fresh(), P.settle)).toBe(true)
    expect(poseReady(fresh(), P.settle - 0.01)).toBe(false)
    expect(poseReady(fresh({ ready: 1 }), 10)).toBe(false)
    expect(poseReady(fresh({ on: true }), 10)).toBe(false)
  })

  it('winds up a second a second, never past the full pose', () => {
    expect(posedAfter(0, 1, false)).toBe(1)
    expect(posedAfter(P.hold - 0.1, 5, false)).toBe(P.hold)
    expect(poseCharge(0)).toBe(0)
    expect(poseCharge(P.hold / 2)).toBeCloseTo(0.5)
    expect(poseCharge(P.hold * 3)).toBe(1)
  })

  it('whacks at once for the base, and up to its capped peak fully wound up', () => {
    expect(surprisePower(0)).toBe(P.power)
    expect(surprisePower(P.hold)).toBeCloseTo(P.power * (1 + P.bonus))
    expect(surprisePower(P.hold * 10)).toBeCloseTo(P.power * (1 + P.bonus))
    expect(surprisePower(P.hold / 2)).toBeGreaterThan(surprisePower(0))
    expect(surpriseFull(P.hold)).toBe(true)
    expect(surpriseFull(P.hold - 0.1)).toBe(false)
  })

  it('can’t be held as long in the rain, and winds up as much faster: the peak is the same', () => {
    expect(poseHold(true)).toBeCloseTo(P.hold * P.wet.hold)
    expect(poseHold(false)).toBe(P.hold)
    expect(posedAfter(0, poseHold(true), true)).toBeCloseTo(posedAfter(0, poseHold(false), false))
  })

  it('reads its meter as the charge while posing, the wait otherwise', () => {
    expect(mimicFill(fresh({ on: true, posed: P.hold / 2 }), 1)).toBeCloseTo(0.5)
    expect(mimicFill(fresh({ ready: P.cooldown }), 1)).toBe(0)
    expect(mimicFill(fresh(), 1)).toBe(1)
    expect(mimicFill(fresh({ ready: T.cooldown / 2 }), 0)).toBeCloseTo(0.5)
  })

  it('hides Sudowoodo while it stands still, and whacks the moment it moves', () => {
    const g = run(1)
    steps(g, STILL, P.settle + 0.1)
    expect(treePosed(g.player)).toBe(true)
    expect(g.player.hidden?.move).toBe('rockThrow')
    steps(g, STILL, 1)
    expect(g.player.kitWD?.posed).toBeGreaterThan(0.9)
    steps(g, WALK, 0.05)
    expect(treePosed(g.player)).toBe(false)
    expect(g.player.hidden).toBeNull()
    const whack = g.attacks.find((a) => a.visual === 'wdWhack')
    expect(whack?.tier).toBe(0)
    expect(whack?.status?.kind).toBe('mark')
    expect(g.player.kitWD).toMatchObject({ on: false, posed: 0 })
    expect(g.player.kitWD?.ready).toBeGreaterThan(P.cooldown - 0.1)
  })

  it('whacks on its own at the peak when the pose runs out, then waits its fixed cooldown', () => {
    const g = run(1)
    steps(g, STILL, P.settle + P.hold + 0.2)
    expect(treePosed(g.player)).toBe(false)
    expect(g.attacks.find((a) => a.visual === 'wdWhack')?.tier).toBe(1)
    // Standing still through the wait strikes no second pose before it is over.
    g.player.stats.cooldown = 0.3
    steps(g, STILL, P.cooldown - 1)
    expect(treePosed(g.player)).toBe(false)
    steps(g, STILL, 1.2)
    expect(treePosed(g.player)).toBe(true)
  })

  it('claims the ward: no pose while another move’s window is open', () => {
    const g = run(1)
    g.player.guard = { left: 5, move: 'protect' }
    steps(g, STILL, P.settle + 0.5)
    expect(treePosed(g.player)).toBe(false)
    expect(g.player.kitWD?.on).toBe(false)
  })
})
