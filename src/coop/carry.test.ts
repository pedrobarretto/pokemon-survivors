import { describe, expect, it } from 'vitest'
import { BOSS_TMS } from '../data/tms'
import { killEnemy } from '../game/combat'
import { spawnEnemy } from '../game/enemies'
import { NO_RANKS } from '../game/meta'
import { stateHash } from '../game/snapshot'
import type { Pickup } from '../game/types'
import type { RunStart } from '../net/protocol'
import { seatLoadout } from './lobby'
import { loadoutOf, parseLoadout, settingsOf, startGame } from './start'

/** What a seat's save brings into a co-op run: its armed TMs and its evolution items, each player's own. */

const plain = { starter: 'pichu', ranks: {}, shiny: false } as const
const duo = (ana: object, bia: object, settings: RunStart['settings'] = { difficulty: 'normal' }): RunStart => ({
  id: 1,
  seed: 7,
  build: 'test',
  settings,
  players: [
    { seat: 0, name: 'Ana', account: true, loadout: { ...plain, ...ana } },
    { seat: 1, name: 'Bia', account: true, loadout: { ...plain, ...bia } },
  ],
})

const discs = (pickups: readonly Pickup[]) => pickups.filter((k): k is Extract<Pickup, { kind: 'tm' }> => k.kind === 'tm')

describe('a co-op seat carries its armed TMs and evolution items', () => {
  it('sends them only when there are any, and reads them back', () => {
    const pick = seatLoadout('pichu', null, NO_RANKS, () => false, { tms: ['rainDance', 'thief'], evo: ['waterStone'] })
    expect(parseLoadout(loadoutOf(pick))).toMatchObject({ tms: ['rainDance', 'thief'], evo: ['waterStone'] })
    const bare = loadoutOf(seatLoadout('pichu', null, NO_RANKS, () => false, { tms: [], evo: [] }))
    expect('tms' in bare || 'evo' in bare).toBe(false)
  })

  it('keeps known TMs only, each once and at most the shop’s most, and known evolution items', () => {
    const pick = parseLoadout({ ...plain, tms: ['thief', 'thief', 'notAMove', 'rainDance', 'payDay'], evo: ['waterStone', 'rock', 'waterStone'] })
    expect(pick.tms).toEqual(['thief', 'rainDance'])
    expect(pick.evo).toEqual(['waterStone'])
    expect(parseLoadout({ ...plain, tms: 'thief', evo: 3 })).not.toHaveProperty('tms')
  })

  it('gives each player their own, and an empty loadout plays as before', () => {
    const g = startGame(duo({ tms: ['rainDance'], evo: ['waterStone'] }, {}))
    expect(g.players.map((p) => p.tm.armed)).toEqual([['rainDance'], []])
    expect(g.players.map((p) => p.evoItems)).toEqual([['waterStone'], []])
    expect(stateHash(startGame(duo({ tms: [], evo: [] }, {})))).toBe(stateHash(startGame(duo({}, {}))))
  })

  it('makes a wave boss leave each player their own disc: the armed TM for its owner, the boss’s own for the rest', () => {
    const g = startGame(duo({ tms: ['rainDance'] }, { tms: ['thief'] }))
    const bare = startGame(duo({}, {}))
    killEnemy(g, spawnEnemy(g, 'onix', 40, 0))
    killEnemy(bare, spawnEnemy(bare, 'onix', 40, 0))
    expect(discs(g.pickups).map((k) => [k.owner, k.move, k.source])).toEqual([
      [0, 'rainDance', 'armed'],
      [1, 'thief', 'armed'],
    ])
    expect(discs(bare.pickups).map((k) => [k.owner, k.move])).toEqual([
      [0, BOSS_TMS.onix],
      [1, BOSS_TMS.onix],
    ])
    // Used up for the run: the next boss leaves its own disc again.
    expect(g.players.map((p) => p.tm.armed)).toEqual([[], []])
  })

  it('leaves them out of the Desafio co-op do dia, as solo’s', () => {
    const g = startGame(duo({ tms: ['rainDance'], evo: ['waterStone'] }, {}, settingsOf({ difficulty: 'normal', challenge: '2026-11-02' })))
    expect(g.players.map((p) => p.tm.armed)).toEqual([[], []])
    expect(g.players.map((p) => p.evoItems)).toEqual([[], []])
  })
})
