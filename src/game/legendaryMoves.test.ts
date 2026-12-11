import { describe, expect, it } from 'vitest'
import { runLearnset } from './learnsets'
import { EVOLUTIONS } from '../data/evolutions'
import { PLAYABLE_IDS } from '../data/hatchlings'
import { LEGENDARY_MOVE_OF } from '../data/legendaryMoves'
import { EVENT_LEGENDS, FESTIVAL_LEGENDS, FORCE_LEGENDS, MYTHICAL_LEGENDS, PATH_LEGENDS, QUEST_LEGENDS, RUINS_LEGENDS, SAFARI_LEGENDS, TERA_LEGENDS, ULTRA_LEGENDS } from '../data/legends'
import { RIFT_LEGENDS } from '../data/rifts'
import { MYTHICALS, TRIOS } from '../data/waves'
import { LEGENDARY_MOVES, lunarPhase } from './legendaryMoves'
import { LEGENDARY_MOVES_2 } from './legendaryMoves2'
import { ULTRA_MOVES } from './ultraMoves'
import { PATH_LEGEND_MOVES } from './pathLegendMoves'
import { LEGENDARY_MOVES_3 } from './legendaryMoves3'
import { LEGENDARY_MOVES_4 } from './legendaryMoves4'
import { LEGENDARY_MOVES_5 } from './legendaryMoves5'
import { LEGENDARY_MOVES_6 } from './legendaryMoves6'
import { LEGENDARY_MOVES_7 } from './legendaryMoves7'
import { forkAt, isLegendary, maxMoveLevel, MOVE_IDS, MOVES, type MoveId } from './moves'
import { SPECIALS } from './special'

const LEGENDARY = Object.keys({ ...LEGENDARY_MOVES, ...LEGENDARY_MOVES_2, ...ULTRA_MOVES, ...PATH_LEGEND_MOVES, ...LEGENDARY_MOVES_3, ...LEGENDARY_MOVES_4, ...LEGENDARY_MOVES_5, ...LEGENDARY_MOVES_6, ...LEGENDARY_MOVES_7 }) as MoveId[]

describe('legendary moves', () => {
  it('are taught by every legendary: rift, trio, Mewtwo, mythical, Arceus, the event, the festival, the Tera, the Ultra Beasts, the path, the quest and the Safari ones, the mythicals, the Ruins Regis and the Forces (the lake trio and the Swords share theirs)', () => {
    const legends = [...new Set([...RIFT_LEGENDS, ...Object.values(TRIOS).flat(), 'mewtwo', ...MYTHICALS, 'arceus', ...EVENT_LEGENDS, ...FESTIVAL_LEGENDS, ...TERA_LEGENDS, ...ULTRA_LEGENDS, ...PATH_LEGENDS, ...QUEST_LEGENDS, ...SAFARI_LEGENDS, ...MYTHICAL_LEGENDS, ...RUINS_LEGENDS, ...FORCE_LEGENDS])]
    expect(Object.keys(LEGENDARY_MOVE_OF).sort()).toEqual(legends.sort())
    expect([...new Set(Object.values(LEGENDARY_MOVE_OF))].sort()).toEqual([...LEGENDARY].sort())
  })

  it('are evolved-tier capstones: Lv1–5 with a fork at Lv4, never evolving and in no learnset', () => {
    const learnable = new Set<MoveId>(PLAYABLE_IDS.flatMap((id) => runLearnset(id, null)))
    const evolving = new Set<MoveId>(EVOLUTIONS.flatMap((e) => [e.from, e.to]))
    for (const id of LEGENDARY) {
      expect([id, isLegendary(id), maxMoveLevel(id)]).toEqual([id, true, 5])
      expect([2, 3, 4, 5].filter((level) => forkAt(id, level))).toEqual([4])
      expect(learnable.has(id) || evolving.has(id)).toBe(false)
    }
    expect(MOVE_IDS.filter(isLegendary).sort()).toEqual([...LEGENDARY].sort())
  })

  it('carry names no other move or special uses', () => {
    const others = [
      ...MOVE_IDS.filter((id) => !isLegendary(id)).map((id) => MOVES[id].name),
      ...Object.values(SPECIALS).flatMap((s) => [s.base.name, s.final.name]),
    ]
    for (const id of LEGENDARY) expect([id, others.includes(MOVES[id].name)]).toEqual([id, false])
  })
})

describe('Lunar Blessing', () => {
  /** Whether each of `casts` casts brings the full moon, the moon's phase carried on the move's stacks. */
  const fullMoons = (level: number, path: number, casts: number) => {
    const owned = { id: 'lunarBlessing' as const, level, cooldown: 0, path, stacks: 0 }
    return Array.from({ length: casts }, () => {
      const phase = lunarPhase(owned)
      owned.stacks = phase.next
      return phase.full
    })
  }

  it('brings the full moon every third cast, every other one with the Lua cheia branch', () => {
    expect(fullMoons(3, 0, 6)).toEqual([false, false, true, false, false, true])
    expect(fullMoons(4, 0, 4)).toEqual([false, true, false, true])
    expect(fullMoons(4, 1 << 2, 3)).toEqual([false, false, true])
  })
})
