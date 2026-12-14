import { describe, expect, it } from 'vitest'
import { damageEnemy } from './combat'
import { spawnEnemy } from './enemies'
import { duoPairs } from './duoRules'
import { fusedHeal, healOf, inheritedDrain, inheritedHeal, shownInherited } from './healInherit'
import { DRAIN } from './kitRules'
import { applyOffer } from './leveling'
import { NO_RANKS } from './meta'
import { MOD } from './mods'
import { maxMoveLevel, moveStats, withBranch, type MoveId } from './moves'
import { startGame, type ReplayStart } from './replay'
import { punchDrain } from './shopTmMoves2'
import { BASE_STATS } from './stats'
import { GIGA_DRAIN } from './typeEvolutions'
import { spawnAttack } from './spawn'
import type { Game, OwnedMove } from './types'

const run = (difficulty: ReplayStart['difficulty'] = 'normal'): Game => {
  const g = startGame({ seed: 3, starter: 'squirtle', difficulty, ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } })
  g.player.hp = 1
  return g
}

/** A maxed move, its Lv 4 fork on `branch` (Whirlpool's second branch is Drain). */
const maxed = (id: MoveId, branch: 0 | 1 = 0): OwnedMove => ({ id, level: maxMoveLevel(id), cooldown: 0, path: withBranch(0, 4, branch) })
const DRAINING = 1 as const

/** HP the player gets back from one hit of `move`'s hitbox (`drain` its own share) on a sturdy foe, and the damage it dealt. */
const hitWith = (g: Game, move: MoveId, drain = 0) => {
  const e = spawnEnemy(g, 'rattata', g.player.x + 40, g.player.y)
  e.hp = e.maxHp = 10_000
  const a = spawnAttack(g, { move, type: 'normal', visual: 'hitbox', x: e.x, y: e.y, shape: { kind: 'circle', r: 8 }, motion: { kind: 'static' }, damage: 20, ttl: 1, drain })
  const hp = g.player.hp
  damageEnemy(g, e, a)
  return { healed: g.player.hp - hp, dealt: 10_000 - e.hp }
}

describe('healOf', () => {
  it('reads a fork’s Drain mod, a move’s own drain and an inherited share, the greatest', () => {
    expect(healOf(maxed('whirlpool', DRAINING))).toBe(MOD.drain.share)
    expect(healOf(maxed('whirlpool'))).toBe(0)
    expect(healOf({ id: 'gigaDrain', level: 1 })).toBe(GIGA_DRAIN)
    expect(healOf({ id: 'drainPunch', level: 1 })).toBeCloseTo(punchDrain(moveStats('drainPunch', 1, BASE_STATS)))
    expect(healOf({ id: 'surf', level: 1, drain: 0.2 })).toBe(0.2)
    expect(healOf({ id: 'gigaDrain', level: 1, drain: 0.2 })).toBe(GIGA_DRAIN)
  })

  it('keeps the greatest of a duo’s two moves, never their sum', () => {
    expect(inheritedHeal([maxed('whirlpool', DRAINING), { id: 'gigaDrain', level: 1 }])).toBe(GIGA_DRAIN)
    expect(inheritedHeal([maxed('whirlpool', DRAINING), maxed('whirlpool', DRAINING)])).toBe(MOD.drain.share)
    expect(inheritedHeal([maxed('ember'), maxed('razorLeaf')])).toBe(0)
  })

  it('shows the inherited share only where it beats the move’s own', () => {
    expect(shownInherited('surf', 1, 0, 0.2)).toBe(0.2)
    expect(shownInherited('gigaDrain', 1, 0, 0.2)).toBe(0)
    expect(shownInherited('surf', 1, 0, 0)).toBe(0)
  })
})

describe('a move evolving or fusing keeps its heal on hit', () => {
  it('Whirlpool with its Drain fork evolves into a Surf that heals the same share', () => {
    const g = run()
    g.player.moves = [maxed('whirlpool', DRAINING)]
    applyOffer(g, { kind: 'evolution', from: 'whirlpool', to: 'surf' })
    expect(g.player.moves[0]).toMatchObject({ id: 'surf', level: 1, path: 0, drain: MOD.drain.share })
    const { healed, dealt } = hitWith(g, 'surf')
    expect(dealt).toBeGreaterThan(0)
    expect(healed).toBeCloseTo(dealt * MOD.drain.share)
  })

  it('a base move without a heal evolves as before: no field, no heal', () => {
    const g = run()
    g.player.moves = [maxed('whirlpool')]
    applyOffer(g, { kind: 'evolution', from: 'whirlpool', to: 'surf' })
    expect(g.player.moves[0]).not.toHaveProperty('drain')
    expect(hitWith(g, 'surf').healed).toBe(0)
  })

  it('an evolved move with a heal of its own heals the greater share, not both', () => {
    const g = run()
    g.player.moves = [{ ...maxed('drumBeating'), path: withBranch(0, 4, 1) }]
    expect(healOf(g.player.moves[0]!)).toBe(MOD.drain.share)
    applyOffer(g, { kind: 'evolution', from: 'drumBeating', to: 'gigaDrain' })
    const { healed, dealt } = hitWith(g, 'gigaDrain', GIGA_DRAIN)
    expect(healed).toBeCloseTo(dealt * GIGA_DRAIN)
  })

  it('a duo keeps the greater heal of its two moves', () => {
    const g = run()
    g.player.moves = [maxed('whirlpool', DRAINING), maxed('ember')]
    applyOffer(g, { kind: 'duo', from: ['whirlpool', 'ember'], to: 'waterPledge' })
    expect(g.player.moves).toEqual([expect.objectContaining({ id: 'waterPledge', drain: MOD.drain.share })])
    const { healed, dealt } = hitWith(g, 'waterPledge')
    expect(healed).toBeCloseTo(dealt * MOD.drain.share)
  })

  it('an evolved move fused into a duo hands its inherited heal on', () => {
    const g = run()
    g.player.moves = [{ id: 'surf', level: 1, cooldown: 0, path: 0, drain: 0.2 }, maxed('ember')]
    applyOffer(g, { kind: 'duo', from: ['surf', 'ember'], to: 'waterPledge' })
    expect(g.player.moves[0]?.drain).toBe(0.2)
  })

  it('heals through the new move’s own budget, capped as any drain', () => {
    const g = run()
    g.player.moves = [maxed('whirlpool', DRAINING)]
    applyOffer(g, { kind: 'evolution', from: 'whirlpool', to: 'surf' })
    const cap = g.player.stats.maxHp * DRAIN.rate * DRAIN.hold
    let total = 0
    for (let i = 0; i < 40; i++) total += hitWith(g, 'surf').healed
    expect(total).toBeCloseTo(cap)
  })

  it('heals half as much in Nightmare', () => {
    const g = run('nightmare')
    g.player.moves = [maxed('whirlpool', DRAINING)]
    applyOffer(g, { kind: 'evolution', from: 'whirlpool', to: 'surf' })
    const { healed, dealt } = hitWith(g, 'surf')
    expect(healed).toBeCloseTo((dealt * MOD.drain.share) / 2)
  })

  it('never reaches the special or an ability', () => {
    const p = { moves: [{ id: 'surf', level: 1, cooldown: 0, drain: 0.2 }] as OwnedMove[] }
    expect(inheritedDrain(p, 'surf')).toBe(0.2)
    expect(inheritedDrain(p, 'special')).toBe(0)
    expect(inheritedDrain(p, 'ability')).toBe(0)
    expect(inheritedDrain(p, 'ember')).toBe(0)
  })
})

describe('fusedHeal (the duo pair picker, WAV-302)', () => {
  it('tells each pair’s heal as the fusion gives it, the healing pair apart from the default', () => {
    const loadout = (): OwnedMove[] => [maxed('whirlpool', DRAINING), { id: 'surf', level: 1, cooldown: 0, path: 0 }, maxed('ember')]
    const pairs = duoPairs(loadout(), 'waterPledge')
    expect(pairs.length).toBe(2)
    const shown = pairs.map((from) => fusedHeal(loadout(), from, 'waterPledge'))
    expect(shown.filter((s) => s > 0)).toEqual([MOD.drain.share])
    expect(shown.filter((s) => s === 0).length).toBe(1)
    for (const [i, from] of pairs.entries()) {
      const g = run()
      g.player.moves = loadout()
      applyOffer(g, { kind: 'duo', from, to: 'waterPledge' })
      expect(g.player.moves[0]?.drain ?? 0).toBe(shown[i])
      const { healed, dealt } = hitWith(g, 'waterPledge')
      expect(healed).toBeCloseTo(dealt * shown[i]!)
    }
  })

  it('takes the greater of the two, never their sum', () => {
    const moves: OwnedMove[] = [{ id: 'surf', level: 1, cooldown: 0, path: 0, drain: 0.2 }, { ...maxed('ember'), drain: 0.1 }]
    expect(fusedHeal(moves, ['surf', 'ember'], 'waterPledge')).toBe(0.2)
  })
})
