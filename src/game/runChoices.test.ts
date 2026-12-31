import { describe, expect, it } from 'vitest'
import { killEnemy } from './combat'
import { spawnEnemy } from './enemies'
import { chooseOffer, createCoopGame, rerollOffers, skipLevelUp, step } from './game'
import { applyOffer, gainXp } from './leveling'
import { stepTick } from './lockstep'
import { NO_RANKS } from './meta'
import { forkAt, MOVES, type MoveId } from './moves'
import { startGame, TICK, type ReplayStart } from './replay'
import { ARMED_DRAW, chargeCost, chargePrice, CHARGE_COSTS, drawArmed, FORGET_BOSSES, IMPROV, improvCount } from './runChoices'
import type { TmSource } from './tmRules'
import { shelfTms } from './tmShelf'
import { forgetMove, openTm } from './tms'
import { startTraining } from './training'
import type { Game } from './types'

const START: ReplayStart = { seed: 11, starter: 'charmander', difficulty: 'normal', ranks: { ...NO_RANKS, abilityCapsule: 3, escapeRope: 3 }, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** A run past the opening draft, playing. */
const run = (start: Partial<ReplayStart> = {}): Game => {
  const g = startGame({ ...START, ...start })
  chooseOffer(g, g.player.offers[0]!)
  return g
}

/** Learns `id` as a TM of `source` would teach it. */
const learn = (g: Game, id: MoveId, source: TmSource) => {
  openTm(g, [id], source)
  chooseOffer(g, g.player.offers[0]!)
}

describe('the TM a run brings from the shop', () => {
  it('is drawn of the two armed, by the seed alone, and learned at a higher level', () => {
    const drawn = (seed: number) => run({ seed, tms: ['payDay', 'iceBeam'] }).player.tm
    const seeds = Array.from({ length: 40 }, (_, i) => i + 1)
    const moves = seeds.map((seed) => drawn(seed).armed)
    expect(moves.every((m) => m.length === 1)).toBe(true)
    // Either may come, about as often.
    const first = moves.filter(([m]) => m === 'payDay').length
    expect(first).toBeGreaterThan(10)
    expect(first).toBeLessThan(30)
    expect(seeds.map((seed) => drawn(seed).armed)).toEqual(moves)
    const g = run({ tms: ['payDay', 'iceBeam'] })
    const [id] = g.player.tm.armed
    killEnemy(g, spawnEnemy(g, 'onix', 40, 0))
    expect(g.pickups.find((k) => k.kind === 'tm')).toMatchObject({ move: id, source: 'armed' })
    learn(g, id!, 'armed')
    expect(g.player.moves.find((m) => m.id === id)?.level).toBe(ARMED_DRAW.level)
  })

  it('is the only one armed, for sure, at Lv 1', () => {
    for (const roll of [0, 0.5, 0.999]) expect(drawArmed(['payDay'], roll)).toEqual({ tms: ['payDay'], level: 1 })
    const g = run({ tms: ['payDay'] })
    learn(g, 'payDay', 'armed')
    expect(g.player.moves.find((m) => m.id === 'payDay')?.level).toBe(1)
  })

  it('never comes past a fork, which stays the player’s pick', () => {
    for (const id of shelfTms()) for (let level = 2; level <= ARMED_DRAW.level; level++) expect(forkAt(id, level)).toBeFalsy()
  })

  it('leaves the run’s rng where it was, whatever is armed', () => {
    const next = (tms: ReplayStart['tms']) => startGame({ ...START, tms }).rng()
    expect(next(['payDay', 'iceBeam'])).toBe(next([]))
  })
})

describe('the reroll and the skip', () => {
  const pending = (coins: number) => {
    const g = run()
    gainXp(g, 8)
    for (let i = 0; i < 5 && g.phase === 'playing'; i++) step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
    expect(g.phase).toBe('levelup')
    g.coins = coins
    return g
  }

  it('are free once each, then cost the run’s ₽, counted apart', () => {
    const g = pending(2000)
    const spent: number[] = []
    for (let i = 0; i < 3; i++) {
      const before = g.coins
      expect(chargePrice(g, g.player, 'rerolls')).toBe(CHARGE_COSTS[i])
      rerollOffers(g)
      spent.push(before - g.coins)
    }
    expect(spent).toEqual([...CHARGE_COSTS])
    expect(g.player.rerolls).toBe(0)
    expect(chargeCost(g.player, 'skips')).toBe(0)
  })

  it('take nothing when the run can’t pay', () => {
    const g = pending(CHARGE_COSTS[1] - 1)
    rerollOffers(g)
    const { offers, pendingLevelUps } = g.player
    rerollOffers(g)
    expect(g.player.offers).toBe(offers)
    g.player.skips = 2
    skipLevelUp(g)
    expect(g.player).toMatchObject({ rerolls: 2, skips: 2, pendingLevelUps })
    expect(g.coins).toBe(CHARGE_COSTS[1] - 1)
  })

  it('are free in training', () => {
    const g = pending(0)
    startTraining(g)
    g.player.rerolls = 1
    expect(chargePrice(g, g.player, 'rerolls')).toBe(0)
  })

  it('open a new round when a teammate spent the team’s ₽ first', () => {
    const g = createCoopGame(7, [
      { starter: 'charmander', ranks: START.ranks, shiny: false, name: 'Ana' },
      { starter: 'squirtle', ranks: START.ranks, shiny: false, name: 'Bia' },
    ], { draft: false })
    const p = g.players[1]!
    p.pendingLevelUps = 1
    stepTick(g, [])
    expect(p.phase).toBe('levelup')
    p.rerolls = 2
    g.coins = 0
    const { round } = p
    stepTick(g, [{ slot: 1, kind: 'reroll', round }])
    expect(p.rerolls).toBe(2)
    expect(p.round).toBeGreaterThan(round)
    expect(p.offers.length).toBeGreaterThan(0)
  })
})

describe('Esquecer', () => {
  it('comes from the run’s first boss only', () => {
    const g = run()
    const had = g.player.banishes
    for (const kind of ['onix', 'snorlax', 'onix'] as const) killEnemy(g, spawnEnemy(g, kind, 40, 0))
    expect(g.player.banishes - had).toBe(FORGET_BOSSES)
  })
})

describe('Improviso', () => {
  // None of them in Charmander's learnset.
  const found = ['iceBeam', 'yawn', 'discharge', 'rockSlide'] as const satisfies MoveId[]
  const base = () => {
    const g = run()
    g.player.moves = g.player.moves.slice(0, 1)
    return g
  }

  it('pays for each move found outside the learnset, up to its cap', () => {
    const g = base()
    const { might } = g.player.stats
    const gains = found.map((id, i) => {
      learn(g, id, i % 2 === 0 ? 'boss' : 'tutor')
      return g.player.stats.might - might
    })
    gains.forEach((gain, i) => expect(gain).toBeCloseTo(IMPROV.might * Math.min(i + 1, IMPROV.cap), 6))
    expect(improvCount(g.player)).toBe(IMPROV.cap)
  })

  it('leaves out the shop’s TM, a legendary’s disc and the line’s own moves', () => {
    const g = run({ tms: ['iceBeam'] })
    g.player.moves = g.player.moves.slice(0, 1)
    learn(g, 'iceBeam', 'armed')
    learn(g, 'sacredFire', 'legendary')
    learn(g, 'ember', 'tutor')
    expect(g.player.moves.length).toBeGreaterThan(2)
    expect(improvCount(g.player)).toBe(0)
  })

  it('goes with the move, and stays with the duo made of it', () => {
    const g = base()
    const { might } = g.player.stats
    learn(g, 'iceBeam', 'boss')
    forgetMove(g, 'iceBeam')
    learn(g, 'yawn', 'tutor')
    expect(g.player.stats.might).toBeCloseTo(might + IMPROV.might, 6)
    expect(improvCount(g.player)).toBe(1)
    const duo = base()
    duo.player.moves.push({ id: 'ember', level: 8, cooldown: 0, path: 0 })
    learn(duo, 'razorLeaf', 'tutor')
    expect(MOVES.razorLeaf.type).toBe('grass')
    applyOffer(duo, { kind: 'duo', from: ['ember', 'razorLeaf'], to: 'firePledge' })
    expect(improvCount(duo.player)).toBe(1)
  })
})
