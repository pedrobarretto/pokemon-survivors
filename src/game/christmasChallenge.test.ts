import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { TEST_DRIVE } from '../data/christmasChallenge'
import { familySource } from '../data/familySource'
import { HATCHLINGS, isExclusiveFamily } from '../data/hatchlings'
import { WINTER_FAMILY_A_IDS } from '../data/winterFamiliesA'
import { WINTER_FAMILY_B_IDS } from '../data/winterFamiliesB'
import { challengeProblem, challengeStart, dailyChallenge } from './challenge'
import { isChristmasDay } from './christmas'
import { testDriveOf } from './christmasChallenge'
import { addDays } from './day'
import { NO_RANKS } from './meta'
import { startGame } from './replay'

const VIEW = { w: 480, h: 270 }

/** Every day from `from` through `to`. */
const days = (from: string, to: string) => {
  const out: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) out.push(day)
  return out
}

describe('testDriveOf', () => {
  it('walks the eight families in their order from the opening day, twice round and a day', () => {
    expect(days(CHRISTMAS.from, CHRISTMAS.to).map((day) => [day, testDriveOf(day)?.family])).toEqual([
      ['2026-12-12', 'delibird'],
      ['2026-12-13', 'stantler'],
      ['2026-12-14', 'vanillite'],
      ['2026-12-15', 'eiscue'],
      ['2026-12-16', 'chingling'],
      ['2026-12-17', 'cubchoo'],
      ['2026-12-18', 'cetoddle'],
      ['2026-12-19', 'bergmite'],
      ['2026-12-20', 'delibird'],
      ['2026-12-21', 'stantler'],
      ['2026-12-22', 'vanillite'],
      ['2026-12-23', 'eiscue'],
      ['2026-12-24', 'chingling'],
      ['2026-12-25', 'cubchoo'],
      ['2026-12-26', 'cetoddle'],
      ['2026-12-27', 'bergmite'],
      ['2026-12-28', 'delibird'],
    ])
  })

  it('is nobody’s outside the event: the teaser, the grace and any other year', () => {
    const outside = [...days('2026-12-01', '2026-12-11'), ...days('2026-12-29', '2027-01-10'), '2025-12-20', '2027-12-12', '2027-12-25']
    expect(outside.filter((day) => testDriveOf(day) !== null)).toEqual([])
  })

  it('is the eight families of the two winter batches, each once, and says where each one really comes from', () => {
    const families = TEST_DRIVE.map((d) => d.family)
    expect([...families].sort()).toEqual([...WINTER_FAMILY_A_IDS, ...WINTER_FAMILY_B_IDS].sort())
    for (const { family, from } of TEST_DRIVE) {
      // The Safári's exclusives, the Ovo de Natal's, and Delibird, which only the Saco brings.
      const source = familySource(family)
      expect([family, from]).toEqual([family, source === 'safari' ? 'safari' : source === 'christmas' ? 'egg' : 'sack'])
      // None of them is in the pool the other days draw from.
      expect(isExclusiveFamily(family)).toBe(true)
    }
    expect(TEST_DRIVE.find((d) => d.from === 'sack')?.family).toBe('delibird')
  })
})

describe('dailyChallenge on a test drive day', () => {
  /**
   * Pinned from before the test drive (2026-12-05): `[day, Pokémon, difficulty, seed, outbreak]`.
   * Every day outside the event is the challenge it was; a day already played must never change.
   * The days after the event (from `SUDOWOODO_CHALLENGE_DAY`, none played yet) were pinned again on
   * 2026-12-06 with the pool Bonsly's line joined: only their Pokémon moved.
   */
  const BEFORE = [
    ['2025-12-20', 'slakoth', 'normal', 1406669248, 'clefairy'],
    ['2026-10-15', 'houndour', 'hard', 2781291203, 'oddish'],
    ['2026-10-31', 'mudkip', 'hard', 902595233, 'gastly'],
    ['2026-11-20', 'wimpod', 'hard', 3058115066, 'litwick'],
    ['2026-11-29', 'skorupi', 'normal', 2940671733, 'silicobra'],
    ['2026-12-01', 'larvitar', 'hard', 136290376, 'shroomish'],
    ['2026-12-05', 'dewpider', 'normal', 203400852, 'vanillite'],
    ['2026-12-08', 'slakoth', 'normal', 18847043, 'cherubi'],
    ['2026-12-09', 'rookidee', 'normal', 2069424, 'mimeJr'],
    ['2026-12-10', 'toxel', 'hard', 52255186, 'gible'],
    ['2026-12-11', 'mudkip', 'hard', 69032805, 'deino'],
    ['2026-12-29', 'trapinch', 'normal', 68885710, 'petilil'],
    ['2026-12-30', 'honedge', 'hard', 1998061632, 'ekans'],
    ['2026-12-31', 'vulpix', 'normal', 2014839251, 'eevee'],
    ['2027-01-01', 'snover', 'normal', 4045740271, 'goomy'],
    ['2027-01-04', 'kabuto', 'hard', 3961852176, 'shellder'],
    ['2027-01-05', 'charmander', 'hard', 3978629795, 'munna'],
    ['2027-01-18', 'dreepy', 'normal', 4263996413, 'yamask'],
    ['2027-03-03', 'bulbasaur', 'hard', 2733361207, 'doduo'],
    ['2027-12-12', 'bounsweet', 'hard', 1128968427, 'abra'],
    ['2027-12-25', 'magikarp', 'hard', 3360538849, 'carvanha'],
  ] as const

  /** The event's days as they were drawn before it: only the Pokémon changes (`[day, difficulty, seed, outbreak]`). */
  const EVENT = [
    ['2026-12-12', 'normal', 18699948, 'snorunt'],
    ['2026-12-13', 'normal', 35477567, 'spheal'],
    ['2026-12-14', 'normal', 4280112006, 'vanillite'],
    ['2026-12-15', 'normal', 1922329, 'cubchoo'],
    ['2026-12-16', 'normal', 4246556768, 'bergmite'],
    ['2026-12-17', 'hard', 4263334387, 'smoochum'],
    ['2026-12-18', 'hard', 186476138, 'seel'],
    ['2026-12-19', 'normal', 203253757, 'frigibax'],
    ['2026-12-20', 'hard', 4246409673, 'wooloo'],
    ['2026-12-21', 'normal', 4229632054, 'shellder'],
    ['2026-12-22', 'normal', 4212854435, 'fidough'],
    ['2026-12-23', 'hard', 4196076816, 'litwick'],
    ['2026-12-24', 'normal', 18552853, 'chingling'],
    ['2026-12-25', 'hard', 1775234, 'delibird'],
    ['2026-12-26', 'hard', 4279964911, 'swablu'],
    ['2026-12-27', 'hard', 4263187292, 'mareep'],
    ['2026-12-28', 'hard', 85663329, 'pikachu'],
  ] as const

  it('leaves every day outside the event as it was, field for field', () => {
    for (const [day, starter, difficulty, seed, outbreak] of BEFORE) {
      expect(dailyChallenge(day)).toEqual({ day, seed, starter, difficulty, outbreak, halloween: day === '2026-10-31', christmas: null })
    }
  })

  it('changes only the Pokémon on the event’s days: the seed, difficulty and outbreak stay the day’s, on a Christmas run', () => {
    expect(EVENT.map(([day]) => day)).toEqual(days(CHRISTMAS.from, CHRISTMAS.to))
    for (const [day, difficulty, seed, outbreak] of EVENT) {
      expect(isChristmasDay(day)).toBe(true)
      expect(dailyChallenge(day)).toEqual({ day, seed, starter: testDriveOf(day)!.family, difficulty, outbreak, halloween: false, christmas: day })
    }
  })
})

describe('challengeProblem on a test drive day', () => {
  const DAY = '2026-12-13'
  const start = challengeStart(dailyChallenge(DAY), VIEW, false)

  it('takes the day’s family, whoever plays it: the check never asks who owns what', () => {
    expect(start.starter).toBe('stantler')
    expect(start.christmas).toBe(DAY)
    expect(start.ranks).toBe(NO_RANKS)
    expect(challengeProblem(start, DAY)).toBeNull()
    expect(challengeProblem({ ...start, shiny: true }, DAY)).toBeNull()
  })

  it('refuses any other Pokémon: the one the cycle would have drawn, another day’s family, one owned', () => {
    // 2026-12-13 drew Zubat before the test drive: a build from before it plays a run the API no longer takes.
    expect(challengeProblem({ ...start, starter: 'zubat' }, DAY)).toBe('starter')
    expect(challengeProblem({ ...start, starter: 'delibird' }, DAY)).toBe('starter')
    expect(challengeProblem({ ...start, starter: 'charmander' }, DAY)).toBe('starter')
  })

  it('refuses the family on a day that isn’t its own, in the event or out of it', () => {
    expect(challengeProblem({ ...start, seed: dailyChallenge('2026-12-14').seed, christmas: '2026-12-14' }, '2026-12-14')).toBe('starter')
    const after = challengeStart(dailyChallenge('2026-12-29'), VIEW, false)
    expect(challengeProblem({ ...after, starter: 'stantler' }, '2026-12-29')).toBe('starter')
  })

  it('still refuses what any challenge refuses: upgrades, items, a run that isn’t the day’s Christmas run', () => {
    expect(challengeProblem({ ...start, caps: 1 }, DAY)).toBe('ranks')
    expect(challengeProblem({ ...start, evo: ['iceStone'] }, DAY)).toBe('items')
    const { christmas: _, ...plain } = start
    expect(challengeProblem(plain, DAY)).toBe('christmas')
  })

  it('starts every family at its first stage, on its own signature, in the day’s Christmas run', () => {
    for (const day of days(CHRISTMAS.from, addDays(CHRISTMAS.from, TEST_DRIVE.length - 1))) {
      const c = dailyChallenge(day)
      const g = startGame(challengeStart(c, VIEW, false), VIEW)
      const p = g.players[0]!
      expect([day, p.starter, p.stage, p.moves.map((m) => m.id)]).toEqual([day, c.starter, 0, [HATCHLINGS[testDriveOf(day)!.family].signature]])
      expect(g.christmas?.day).toBe(day)
    }
  })
})
