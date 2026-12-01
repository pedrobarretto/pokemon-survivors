import { describe, expect, it } from 'vitest'
import { createRng } from '../engine/rng'
import { banishOffer, chooseOffer, createGame, pairDuo } from './game'
import { DUO_RECIPES, duoPairs, fusable, isDuo, readyDuos } from './duoRules'
import { applyOffer, loadout, offerPool, rollOffers } from './leveling'
import { maxMoveLevel, MOVE_IDS, MOVES, type MoveId } from './moves'
import { phaseOf, setPhase } from './players'
import { parseEvent, resimulate, type Replay } from './replay'
import { parseTickEntry } from './lockstep'
import type { OwnedMove } from './types'

const maxed = (id: MoveId): OwnedMove => ({ id, level: maxMoveLevel(id), cooldown: 0 })
const at = (id: MoveId, level: number): OwnedMove => ({ id, level, cooldown: 0 })

describe('duo recipes', () => {
  it('fuse a max-level move of each type', () => {
    expect(readyDuos([maxed('ember'), maxed('razorLeaf')])).toEqual([{ from: ['ember', 'razorLeaf'], to: 'firePledge' }])
    expect(readyDuos([at('ember', 7), maxed('razorLeaf')])).toEqual([])
    expect(readyDuos([maxed('ember'), maxed('swift')])).toEqual([])
  })

  it('never spend the move kept back (a legend’s own legendary move)', () => {
    expect(readyDuos([maxed('sacredFire'), maxed('razorLeaf')], 'sacredFire')).toEqual([])
    expect(readyDuos([maxed('sacredFire'), maxed('ember'), maxed('razorLeaf')], 'sacredFire').map((d) => d.from)).toEqual([['ember', 'razorLeaf']])
  })

  it('take an evolved move at any level', () => {
    expect(fusable(at('flamethrower', 1))).toBe(true)
    expect(readyDuos([at('flamethrower', 1), maxed('vineWhip')]).map((d) => d.from)).toEqual([['flamethrower', 'vineWhip']])
  })

  it('spend the weaker move of a type, keeping the stronger one', () => {
    const [duo] = readyDuos([at('flamethrower', 5), maxed('ember'), maxed('razorLeaf')])
    expect(duo?.from).toEqual(['ember', 'razorLeaf'])
  })

  it('list every recipe the loadout makes, in recipe order', () => {
    const duos = readyDuos([maxed('ember'), maxed('razorLeaf'), maxed('waterGun')])
    expect(duos.map((d) => d.to)).toEqual(['firePledge', 'waterPledge', 'grassPledge'])
  })

  it("offer both Fusion Flare and Fusion Bolt, the stronger move's type first", () => {
    expect(readyDuos([at('flamethrower', 5), maxed('shockWave')]).map((d) => d.to)).toEqual(['fusionFlare', 'fusionBolt'])
    expect(readyDuos([maxed('ember'), at('wildboltStorm', 5)]).map((d) => d.to)).toEqual(['fusionBolt', 'fusionFlare'])
  })

  it('stop once the loadout holds a duo move: one per run', () => {
    expect(readyDuos([at('firePledge', 1), maxed('ember'), maxed('waterGun')])).toEqual([])
  })

  it('name only duo moves, each made by one recipe', () => {
    const made = DUO_RECIPES.flatMap((r) => ('alt' in r ? [r.to, r.alt] : [r.to]))
    expect(new Set(made).size).toBe(made.length)
    expect(MOVE_IDS.filter(isDuo).sort()).toEqual([...made].sort())
    for (const id of made) expect([id, maxMoveLevel(id)]).toEqual([id, 5])
    for (const r of DUO_RECIPES) expect(MOVES[r.to].type).toBe(r.types[0])
  })
})

describe('duo offers', () => {
  const lv = { starter: 'charmander', items: [] } as const

  it('come right after evolutions, and the Poké Ball never fuses on its own', () => {
    const moves = [maxed('ember'), maxed('razorLeaf')]
    expect(rollOffers({ ...lv, moves }, createRng(1), 3)[0]).toEqual({ kind: 'duo', from: ['ember', 'razorLeaf'], to: 'firePledge' })
    const ember = rollOffers({ ...lv, moves, items: [{ id: 'charcoal', level: 1 }] }, createRng(1), 3)
    expect(ember.slice(0, 2).map((o) => o.kind)).toEqual(['evolution', 'duo'])
    expect(rollOffers({ ...lv, moves }, createRng(1), 1, { duos: false })[0]?.kind).not.toBe('duo')
  })

  it('fuse into the first slot, free the second and never offer either again', () => {
    const g = createGame('charmander', { w: 400, h: 240 }, 5)
    g.player.moves = [maxed('ember'), at('fireSpin', 3), maxed('razorLeaf')]
    applyOffer(g, { kind: 'duo', from: ['ember', 'razorLeaf'], to: 'firePledge' })
    expect(g.player.moves.map((m) => `${m.id}:${m.level}`)).toEqual(['firePledge:1', 'fireSpin:3'])
    const offered = offerPool(loadout(g)).flatMap(([o]) => (o.kind === 'move' ? [o.id] : []))
    expect(offered).not.toContain('ember')
    expect(offered).not.toContain('razorLeaf')
    expect(offered).toContain('firePledge')
    expect(g.events.some((e) => e.kind === 'duoFused')).toBe(true)
  })

  it('banish the base move of an evolved ingredient too', () => {
    const g = createGame('charmander', { w: 400, h: 240 }, 5)
    g.player.moves = [at('flamethrower', 2), maxed('vineWhip')]
    applyOffer(g, { kind: 'duo', from: ['flamethrower', 'vineWhip'], to: 'firePledge' })
    expect([...g.player.banished].sort()).toEqual(['ember', 'flamethrower', 'vineWhip'])
  })

  it('can be forgotten one by one: the card is drawn again, that duo never comes back, the other stays', () => {
    const g = createGame('charmander', { w: 400, h: 240 }, 5)
    g.player.moves = [at('flamethrower', 5), maxed('shockWave')]
    setPhase(g, 'levelup')
    g.player.banishes = 2
    g.player.offers = rollOffers(loadout(g), g.rng, 3)
    expect(g.player.offers.slice(0, 2)).toMatchObject([{ kind: 'duo', to: 'fusionFlare' }, { kind: 'duo', to: 'fusionBolt' }])
    banishOffer(g, 0)
    expect(g.player.banishes).toBe(1)
    expect(readyDuos(g.player.moves, null, g.player.banished).map((d) => d.to)).toEqual(['fusionBolt'])
    expect(g.player.offers.filter((o) => o.kind === 'duo')).toMatchObject([{ to: 'fusionBolt' }])
    banishOffer(g, g.player.offers.findIndex((o) => o.kind === 'duo'))
    expect(g.player.offers.some((o) => o.kind === 'duo')).toBe(false)
    g.player.moves = [maxed('ember'), at('wildboltStorm', 5)]
    expect(readyDuos(g.player.moves, null, g.player.banished)).toEqual([])
    expect(readyDuos([maxed('ember'), maxed('razorLeaf')], null, g.player.banished).map((d) => d.to)).toEqual(['firePledge'])
  })
})

describe('duo pairs (the player picks which moves a fusion spends)', () => {
  it('have nothing to ask with a single pair', () => {
    expect(duoPairs([maxed('ember'), maxed('razorLeaf')], 'firePledge')).toEqual([['ember', 'razorLeaf']])
    expect(duoPairs([maxed('ember'), at('razorLeaf', 3)], 'firePledge')).toEqual([])
    expect(duoPairs([at('firePledge', 1), maxed('ember'), maxed('razorLeaf')], 'grassPledge')).toEqual([])
  })

  it('list every pair with two or more, the one the card spends first', () => {
    const moves = [at('flamethrower', 5), maxed('ember'), maxed('razorLeaf'), maxed('vineWhip')]
    const pairs = duoPairs(moves, 'firePledge')
    expect(pairs).toHaveLength(4)
    expect(new Set(pairs.map((p) => p.join('+'))).size).toBe(4)
    expect(pairs[0]).toEqual(readyDuos(moves).find((d) => d.to === 'firePledge')?.from)
    expect(pairs.flat()).not.toContain('sacredFire')
    expect(duoPairs([maxed('sacredFire'), maxed('ember'), maxed('razorLeaf')], 'firePledge', 'sacredFire')).toEqual([['ember', 'razorLeaf']])
  })

  it('make the same duo whatever the pair: only which moves go changes', () => {
    const g = createGame('charmander', { w: 400, h: 240 }, 5)
    g.player.moves = [at('flamethrower', 5), maxed('ember'), maxed('razorLeaf')]
    setPhase(g, 'levelup')
    g.player.pendingLevelUps = 1
    g.player.offers = [{ kind: 'duo', from: ['ember', 'razorLeaf'], to: 'firePledge' }, { kind: 'berry' }]
    const pairs = duoPairs(g.player.moves, 'firePledge')
    expect(pairs).toEqual([['ember', 'razorLeaf'], ['flamethrower', 'razorLeaf']])
    pairDuo(g, 0, 1)
    expect(g.player.offers[0]).toEqual({ kind: 'duo', from: ['flamethrower', 'razorLeaf'], to: 'firePledge' })
    chooseOffer(g, g.player.offers[0]!)
    expect(g.player.moves.map((m) => m.id)).toEqual(['firePledge', 'ember'])
    expect(phaseOf(g)).not.toBe('levelup')
  })

  it('leave anything but a duo card, or a pair out of range, as it was', () => {
    const g = createGame('charmander', { w: 400, h: 240 }, 5)
    g.player.moves = [maxed('ember'), maxed('razorLeaf')]
    const duo = { kind: 'duo', from: ['ember', 'razorLeaf'], to: 'firePledge' } as const
    g.player.offers = [duo, { kind: 'berry' }]
    pairDuo(g, 0, 3)
    pairDuo(g, 1, 1)
    expect(g.player.offers).toEqual([duo, { kind: 'berry' }])
  })

  it('re-simulate from a replay: the pair recorded is the pair spent', () => {
    const staged = () => {
      const g = createGame('charmander', { w: 400, h: 240 }, 5)
      g.player.moves = [maxed('ember'), maxed('fireSpin'), maxed('vineWhip')]
      setPhase(g, 'levelup')
      g.player.pendingLevelUps = 1
      g.player.offers = rollOffers(loadout(g), g.rng, 3)
      return g
    }
    const replay = (events: Replay['events']): Replay => ({ rules: 1, start: {} as Replay['start'], moves: [0, 30], events })
    const plain = staged()
    resimulate(replay([[0, 'offer', 0]]), plain)
    const chosen = staged()
    resimulate(replay([[0, 'offer', 0, 1]]), chosen)
    expect(plain.player.moves.map((m) => m.id)).toEqual(['ember', 'firePledge'])
    expect(chosen.player.moves.map((m) => m.id)).toEqual(['firePledge', 'fireSpin'])
  })

  it('travel in a replay event and a co-op pick, and plain picks read as before', () => {
    expect(parseEvent([10, 'offer', 1, 2])).toEqual([10, 'offer', 1, 2])
    expect(parseEvent([10, 'offer', 1])).toEqual([10, 'offer', 1])
    expect(parseEvent([10, 'offer', 1, -1])).toBeNull()
    expect(parseEvent([10, 'banish', 1, 2])).toEqual([10, 'banish', 1])
    const pick = { slot: 0, kind: 'pick', screen: 'levelup', round: 3, index: 1 }
    expect(parseTickEntry({ ...pick, pair: 2 }, 2)).toEqual({ ...pick, pair: 2 })
    expect(parseTickEntry(pick, 2)).toEqual(pick)
    expect(parseTickEntry({ ...pick, pair: 'x' }, 2)).toBeNull()
  })
})
