import { describe, expect, it } from 'vitest'
import { legendSignature } from '../data/legends'
import { chooseOffer, createCoopGame, eraseMove, step, type CoopLoadout } from './game'
import { loadout, offerPool, recomputeStats } from './leveling'
import { parseTickEntry, stepTick, type TickEntry } from './lockstep'
import { NO_RANKS } from './meta'
import { DELETER, eraseLock, isFixedMove } from './moveDeleter'
import type { MoveId } from './moves'
import { setPhase } from './players'
import { parseEvent, parseReplay, recordEvent, recordStep, resimulate, RULES_VERSION, startGame, startRecording, TICK, type Replay, type ReplayStart } from './replay'
import { tutorPool } from './tmRules'
import type { Game, Offer, Player } from './types'

const START: ReplayStart = { seed: 11, starter: 'charmander', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** Charmander's six slots full: its first stage's learnset. */
const SIX: readonly MoveId[] = ['ember', 'fireSpin', 'dragonBreath', 'pyroBall', 'flameWheel', 'willOWisp']

const owned = (ids: readonly MoveId[]) => ids.map((id) => ({ id, level: 2, cooldown: 1, path: 0 }))

/** Ember's next level, a held item and a new move: the cards of a level-up at `time` with `charges` Esquecer charges. */
const CARDS: readonly Offer[] = [
  { kind: 'move', id: 'ember', level: 3 },
  { kind: 'item', id: 'charcoal', level: 1 },
  { kind: 'move', id: 'dragonTail', level: 1 },
]

const stage = (time: number, charges = 1, moves: readonly MoveId[] = SIX, start = START) => {
  const g = startGame(start)
  g.time = time
  const p = g.player
  Object.assign(p, { moves: owned(moves), banishes: charges, pendingLevelUps: 1, offers: [...CARDS] })
  setPhase(g, 'levelup')
  recomputeStats(g)
  return g
}

const ids = (p: Player) => p.moves.map((m) => m.id)

describe('the Move Deleter', () => {
  it('does nothing before 10:00 and erases from 10:00 on', () => {
    const early = stage(DELETER.from - 1)
    eraseMove(early, 1)
    expect([ids(early.player), early.player.banishes]).toEqual([SIX, 1])
    const now = stage(DELETER.from)
    eraseMove(now, 1)
    expect(ids(now.player)).toEqual(SIX.filter((id) => id !== 'fireSpin'))
    expect(now.player.banishes).toBe(0)
  })

  it('needs an Esquecer charge and spends exactly one', () => {
    const none = stage(DELETER.from, 0)
    eraseMove(none, 1)
    expect(ids(none.player)).toEqual(SIX)
    const two = stage(DELETER.from, 2)
    eraseMove(two, 1)
    expect(two.player.banishes).toBe(1)
  })

  it('never takes the last move, nor the species’ own move', () => {
    const last = stage(DELETER.from, 3, ['fireSpin'])
    eraseMove(last, 0)
    expect([ids(last.player), last.player.banishes]).toEqual([['fireSpin'], 3])
    expect(eraseLock(last.player, 0)).toBe('last')
    // Bonsly's Rock Throw carries its kit; Charmander's Ember is a regular move that evolves.
    expect(isFixedMove('bonsly', 'rockThrow')).toBe(true)
    expect(isFixedMove('charmander', 'ember')).toBe(false)
    expect(isFixedMove('kyogre', legendSignature('kyogre')!)).toBe(true)
    const bonsly = stage(DELETER.from, 2, ['rockThrow', 'flail'], { ...START, starter: 'bonsly' })
    eraseMove(bonsly, 0)
    expect(ids(bonsly.player)).toEqual(['rockThrow', 'flail'])
    eraseMove(bonsly, 1)
    expect(ids(bonsly.player)).toEqual(['rockThrow'])
  })

  it('ignores an index with no move, a fork’s branches and other screens', () => {
    const g = stage(DELETER.from, 3)
    eraseMove(g, 6)
    expect(ids(g.player)).toEqual(SIX)
    g.player.offers = [{ kind: 'branch', id: 'ember', level: 4, branch: 0 }, { kind: 'branch', id: 'ember', level: 4, branch: 1 }]
    eraseMove(g, 1)
    expect(ids(g.player)).toEqual(SIX)
    g.player.offers = [{ kind: 'tm', id: 'flamethrower', level: 1, source: 'boss', price: 0 }, { kind: 'pass' }]
    setPhase(g, 'tm')
    eraseMove(g, 1)
    expect(ids(g.player)).toEqual(SIX)
  })

  it('frees a slot of a full build for the new move on the same screen', () => {
    const g = stage(DELETER.from)
    eraseMove(g, 1)
    // The other cards stay as they were.
    expect(g.player.offers.slice(1)).toEqual(CARDS.slice(1))
    chooseOffer(g, g.player.offers[2]!)
    expect(ids(g.player)).toEqual([...SIX.filter((id) => id !== 'fireSpin'), 'dragonTail'])
  })

  it('draws again a card about the erased move, and the move never comes back as an offer', () => {
    const g = stage(DELETER.from)
    eraseMove(g, 0)
    const [first] = g.player.offers
    expect(first).not.toEqual(CARDS[0])
    expect(JSON.stringify(first)).not.toContain('"ember"')
    expect(g.player.offers.slice(1)).toEqual(CARDS.slice(1))
    expect(g.player.banished.has('ember')).toBe(true)
    // However the run goes on: no level-up card, at any stage, nor a Move Tutor's lesson.
    for (const stage of [0, 1, 2]) {
      g.player.stage = stage
      expect(offerPool(loadout(g)).some(([o]) => JSON.stringify(o).includes('"ember"'))).toBe(false)
    }
    expect(tutorPool({ starter: 'charmander', branch: null, types: ['fire'], moves: g.player.moves, banished: g.player.banished })).not.toContain('ember')
  })

  it('takes an evolved move’s base along, so it can’t come back and evolve again', () => {
    const g = stage(DELETER.from, 1, ['flamethrower', ...SIX.slice(1)])
    eraseMove(g, 0)
    expect([g.player.banished.has('flamethrower'), g.player.banished.has('ember')]).toEqual([true, true])
  })

  it('leaves nothing of the move behind: hitboxes, guard, burrow and timed stats', () => {
    const g = startGame(START)
    g.time = DELETER.from
    const p = g.player
    Object.assign(p, { moves: owned(['ember', 'fireSpin']).map((m) => ({ ...m, cooldown: 0 })), banishes: 1, pendingLevelUps: 0, offers: [] })
    setPhase(g, 'playing')
    for (let i = 0; i < 30; i++) step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
    expect(g.attacks.some((a) => a.move === 'fireSpin')).toBe(true)
    p.moveBuffs.push({ move: 'fireSpin', left: 30, stats: { might: 0.5 }, applied: false })
    p.guard = { left: 5, move: 'fireSpin' }
    p.hidden = { left: 5, move: 'fireSpin' }
    recomputeStats(g)
    const might = p.stats.might
    Object.assign(p, { pendingLevelUps: 1, offers: [...CARDS] })
    setPhase(g, 'levelup')
    eraseMove(g, 1)
    expect(g.attacks.some((a) => a.move === 'fireSpin')).toBe(false)
    expect([p.guard, p.hidden, p.moveBuffs]).toEqual([null, null, []])
    expect(p.stats.might).toBeLessThan(might)
  })
})

describe('the Move Deleter in co-op', () => {
  const TEAM: CoopLoadout[] = [
    { starter: 'charmander', ranks: NO_RANKS, shiny: false, name: 'Ash' },
    { starter: 'squirtle', ranks: NO_RANKS, shiny: false, name: 'Misty' },
  ]
  const team = () => {
    const g = createCoopGame(42, TEAM, { draft: false })
    g.enemies.length = 0
    g.nextEvent = Infinity
    g.spawnBudget = -1e9
    g.time = DELETER.from
    const [a, b] = g.players as [Player, Player]
    a.moves = owned(SIX)
    b.moves = owned(['waterGun', 'razorShell', 'iceShard'])
    for (const p of g.players) Object.assign(p, { banishes: 1, pendingLevelUps: 1 })
    stepTick(g, [])
    return { g, a, b }
  }
  const tick = (g: Game, entries: TickEntry[]) => stepTick(g, entries)

  it('erases each player’s own move, on their own screen, once', () => {
    const { g, a, b } = team()
    expect([a.phase, b.phase]).toEqual(['levelup', 'levelup'])
    const round = b.round
    tick(g, [{ slot: 1, kind: 'erase', round, index: 1 }])
    expect(ids(b)).toEqual(['waterGun', 'iceShard'])
    expect(ids(a)).toEqual(SIX)
    expect([b.banishes, a.banishes]).toEqual([0, 1])
    expect(b.round).toBeGreaterThan(round)
    // The same entry again (an older round) is dropped.
    tick(g, [{ slot: 1, kind: 'erase', round, index: 0 }])
    expect(ids(b)).toEqual(['waterGun', 'iceShard'])
    tick(g, [{ slot: 0, kind: 'erase', round: a.round, index: 5 }])
    expect(ids(a)).toEqual(SIX.slice(0, 5))
  })

  it('reads the entry off the wire, and refuses a malformed one', () => {
    expect(parseTickEntry({ slot: 1, kind: 'erase', round: 3, index: 2 }, 2)).toEqual({ slot: 1, kind: 'erase', round: 3, index: 2 })
    expect(parseTickEntry({ slot: 1, kind: 'erase', round: 3 }, 2)).toBeNull()
    expect(parseTickEntry({ slot: 1, kind: 'erase', round: 3, index: 99 }, 2)).toBeNull()
  })
})

describe('the Move Deleter in a replay', () => {
  /** A staged level-up at `time`: erase the second move, take the new move, walk a while. */
  const play = (time: number) => {
    const view = { ...START.view }
    const g = stage(time)
    const rec = startRecording(START)
    recordEvent(rec, ['erase', 1])
    eraseMove(g, 1)
    recordEvent(rec, ['offer', 2])
    chooseOffer(g, g.player.offers[2]!)
    for (let i = 0; i < 120; i++) step(g, { move: recordStep(rec, view, { x: 1, y: 0 }), special: false }, TICK)
    return { g, replay: JSON.parse(JSON.stringify(rec.replay)) as unknown }
  }

  it('plays the erase again to the same end', () => {
    const { g, replay } = play(DELETER.from)
    expect(ids(g.player)).toEqual([...SIX.filter((id) => id !== 'fireSpin'), 'dragonTail'])
    const again = stage(DELETER.from)
    const result = resimulate(parseReplay(replay)!, again)
    expect(result).toEqual({ time: g.time, kills: g.kills, level: g.player.level, branch: g.player.branch, phase: g.phase, stuck: false })
    expect(ids(again.player)).toEqual(ids(g.player))
  })

  it('refuses an erase the run can’t make (before 10:00) in the simulation too', () => {
    const { replay } = play(DELETER.from)
    const early = stage(DELETER.from - 1)
    resimulate(parseReplay(replay)!, early)
    // The erase is ignored, so the new move found no free slot: the build stays full, fireSpin kept.
    expect(ids(early.player)).toContain('fireSpin')
  })

  it('reads the event, and refuses a malformed one', () => {
    expect(parseEvent([5, 'erase', 2])).toEqual([5, 'erase', 2])
    expect(parseEvent([5, 'erase', 8])).toBeNull()
    expect(parseEvent([5, 'erase'])).toBeNull()
    const bad: Replay = { rules: RULES_VERSION, start: START, moves: [0, 1], events: [] }
    expect(parseReplay({ ...bad, events: [[0, 'erase', -1]] })).toBeNull()
  })

  it('leaves an older replay, without the event, reading and playing as before', () => {
    // A replay as rules 57 wrote them: picks, Esquecer and Largar item only.
    const old = { rules: 57, start: START, moves: [0, 30, 9, 60], events: [[0, 'offer', 0], [40, 'drop', 0]] }
    const parsed = parseReplay(old)
    expect(parsed?.events).toEqual([[0, 'offer', 0], [40, 'drop', 0]])
    expect(resimulate(parsed!)).toEqual(resimulate(parseReplay(JSON.parse(JSON.stringify(old)))!))
  })
})
