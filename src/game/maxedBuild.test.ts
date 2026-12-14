import { describe, expect, it } from 'vitest'
import { BUFFS } from '../data/consumables'
import { evolutionOf } from '../data/evolutions'
import { ITEMS, type ItemId } from '../data/items'
import { hasBuff } from './buffs'
import { useConsumable } from './consumables'
import { step } from './game'
import { buildMaxed, maxedBonus, maxedMight, recomputeStats } from './leveling'
import { NO_RANKS } from './meta'
import { maxMoveLevel, type MoveId } from './moves'
import { startGame, TICK, type ReplayStart } from './replay'
import type { GameEvent } from './types'

const START: ReplayStart = { seed: 11, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** Squirtle's Normal and Water moves: no duo between them, and none of the items below is their evolution's pair. */
const MOVES_HELD: readonly MoveId[] = ['rapidSpin', 'waterGun', 'razorShell', 'whirlpool', 'brine', 'waterShuriken']
const WITH_EGG: readonly ItemId[] = ['luckyEgg', 'muscleBand', 'wideLens', 'lightClay', 'leftovers', 'choiceScarf']
const WITHOUT_EGG: readonly ItemId[] = ['assaultVest', 'muscleBand', 'wideLens', 'lightClay', 'leftovers', 'choiceScarf']

/** A run past its opening draft holding `items` at their max and six of the line's moves, every one maxed unless `short`. */
const staged = (items: readonly ItemId[], short = false) => {
  const g = startGame(START)
  const moves = MOVES_HELD.map((id, i) => ({ id, level: short && i === 0 ? 1 : maxMoveLevel(id), cooldown: 1, path: 0 }))
  Object.assign(g, { phase: 'playing' })
  Object.assign(g.player, { phase: 'playing', pendingLevelUps: 0, offers: [], moves, items: items.map((id) => ({ id, level: ITEMS[id].levels.length })) })
  recomputeStats(g)
  g.events.length = 0
  return g
}

/** A tick with the stick at rest. */
const IDLE = { move: { x: 0, y: 0 }, special: false }

const maxedEvents = (events: readonly GameEvent[]) => events.filter((e) => e.kind === 'maxedBuild')

describe('the XP items on a maxed build', () => {
  it('only counts a build maxed when every move and item slot is full and at its max, with no move evolution left', () => {
    expect(buildMaxed(staged(WITH_EGG).player)).toBe(true)
    expect(buildMaxed(staged(WITH_EGG, true).player)).toBe(false)
    expect(buildMaxed(staged(WITH_EGG.slice(1)).player)).toBe(false)
    // A base move at its max with its paired item held still has its evolution to come.
    const g = staged(WITH_EGG)
    const evo = evolutionOf('waterShuriken')!
    g.player.items[1] = { id: evo.item, level: ITEMS[evo.item].levels.length }
    expect(buildMaxed(g.player)).toBe(false)
    // So does a duo fusion: Ice Shard beside Whirlpool makes Freeze-Dry.
    const duo = staged(WITH_EGG)
    duo.player.moves[0] = { id: 'iceShard', level: maxMoveLevel('iceShard'), cooldown: 1, path: 0 }
    expect(buildMaxed(duo.player)).toBe(false)
  })

  it("adds the Lucky Egg's damage on top of its EXP once the build is maxed, and only then", () => {
    const short = staged(WITH_EGG, true)
    const full = staged(WITH_EGG)
    expect(maxedBonus(short.player)).toBe(false)
    expect(full.player.maxedBuild).toBe(true)
    expect(full.player.stats.might - short.player.stats.might).toBeCloseTo(maxedMight('luckyEgg', 5))
    expect(maxedMight('luckyEgg', 5)).toBeCloseTo(0.25)
    // The EXP stays: in co-op the team's levels ride on it.
    expect(full.player.stats.growth).toBeCloseTo(short.player.stats.growth)
  })

  it('leaves a maxed build without a Lucky Egg as it was', () => {
    const g = staged(WITHOUT_EGG)
    expect(maxedBonus(g.player)).toBe(false)
    expect(g.player.maxedBuild).toBeUndefined()
  })

  it("turns on as the last move maxes (the tick's watch) and tells the shell once, and off when a move is erased", () => {
    const g = staged(WITH_EGG, true)
    const might = g.player.stats.might
    const first = g.player.moves[0]!
    first.level = maxMoveLevel(first.id)
    step(g, IDLE, TICK)
    expect(g.player.stats.might).toBeCloseTo(might + 0.25)
    expect(maxedEvents(g.events)).toEqual([{ kind: 'maxedBuild', items: ['luckyEgg'] }])
    g.events.length = 0
    step(g, IDLE, TICK)
    expect(maxedEvents(g.events)).toEqual([])
    g.player.moves.pop()
    step(g, IDLE, TICK)
    expect(g.player.maxedBuild).toBeUndefined()
    expect(g.player.stats.might).toBeCloseTo(might)
  })

  it('gives an X Attack with an Exp. Share picked up on a maxed build, and only then', () => {
    const short = staged(WITHOUT_EGG, true)
    useConsumable(short, 'expShare')
    expect(hasBuff(short.player.buffs, 'xAttack')).toBe(false)
    expect(short.events).toContainEqual({ kind: 'consumable', item: 'expShare' })

    const full = staged(WITHOUT_EGG)
    const might = full.player.stats.might
    useConsumable(full, 'expShare')
    expect(hasBuff(full.player.buffs, 'xAttack')).toBe(true)
    expect(full.player.stats.might).toBeCloseTo(might + BUFFS.xAttack.stats.might)
    expect(full.events).toContainEqual({ kind: 'consumable', item: 'expShare', maxed: true })
  })
})
