import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { parseSettings, settingsOf, startGame as startCoop } from '../coop/start'
import type { RunStart } from '../net/protocol'
import { challengeProblem, challengeStart, dailyChallenge } from './challenge'
import { christmasAt, christmasFits } from './christmas'
import { addDays } from './day'
import { NO_RANKS } from './meta'
import { parseReplay, startGame, startRecording, type ReplayStart } from './replay'

const START: ReplayStart = { seed: 12, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** Noon in Brasília (15:00 UTC) on a day. */
const noon = (day: string) => new Date(`${day}T15:00:00Z`)

describe('the Christmas run as a run input', () => {
  it('is dealt its Brasília day on an event day only', () => {
    expect(christmasAt(noon(addDays(CHRISTMAS.from, -1)))).toBeNull()
    expect(christmasAt(noon(CHRISTMAS.from))).toBe(CHRISTMAS.from)
    // 02:00 UTC is still the evening before in Brasília.
    expect(christmasAt(new Date('2026-12-25T02:00:00Z'))).toBe('2026-12-24')
    expect(christmasAt(noon(CHRISTMAS.to))).toBe(CHRISTMAS.to)
    expect(christmasAt(noon(addDays(CHRISTMAS.to, 1)))).toBeNull()
    expect(christmasAt(noon(CHRISTMAS.grace))).toBeNull()
  })

  it('fits the day the run started or the day before, on event days only', () => {
    expect(christmasFits(undefined, noon('2026-07-01'))).toBe(true)
    expect(christmasFits(null, noon('2026-12-20'))).toBe(true)
    expect(christmasFits('2026-12-20', noon('2026-12-20'))).toBe(true)
    // Planned just before midnight, started just after.
    expect(christmasFits('2026-12-20', noon('2026-12-21'))).toBe(true)
    expect(christmasFits('2026-12-20', noon('2026-12-22'))).toBe(false)
    expect(christmasFits('2026-12-21', noon('2026-12-20'))).toBe(false)
    // The Christmas Night's double presents can't be played on another day.
    expect(christmasFits('2026-12-25', noon('2026-12-14'))).toBe(false)
    // Nor a Christmas run before the opening, in the grace or any other time of the year.
    expect(christmasFits(addDays(CHRISTMAS.from, -1), noon(addDays(CHRISTMAS.from, -1)))).toBe(false)
    expect(christmasFits(CHRISTMAS.grace, noon(CHRISTMAS.grace))).toBe(false)
    expect(christmasFits(CHRISTMAS.to, noon(addDays(CHRISTMAS.to, 1)))).toBe(true)
    expect(christmasFits('2026-07-01', noon('2026-07-01'))).toBe(false)
  })

  it('reads an event day from a replay and drops anything else', () => {
    const replay = (christmas: unknown) => parseReplay({ ...JSON.parse(JSON.stringify(startRecording(START).replay)), start: { ...START, christmas } })!
    expect(replay('2026-12-24').start.christmas).toBe('2026-12-24')
    expect('christmas' in replay(undefined).start).toBe(false)
    expect('christmas' in replay('2026-07-01').start).toBe(false)
    expect('christmas' in replay(true).start).toBe(false)
    expect('christmas' in replay('2026-12-32').start).toBe(false)
  })

  it('starts a Christmas run from its day, and no other run knows of it', () => {
    expect(startGame(START).christmas).toBeNull()
    expect(startGame({ ...START, halloween: true }).christmas).toBeNull()
    const first = startGame({ ...START, christmas: CHRISTMAS.from }).christmas
    expect(first).toMatchObject({ day: CHRISTMAS.from, night: false, secondWeek: false, presents: 0 })
    expect(startGame({ ...START, christmas: CHRISTMAS.phases.secondWeek }).christmas).toMatchObject({ night: false, secondWeek: true })
    expect(startGame({ ...START, christmas: '2026-12-24' }).christmas).toMatchObject({ night: true, secondWeek: true })
    expect(startGame({ ...START, christmas: '2026-12-25' }).christmas).toMatchObject({ night: true })
    expect(startGame({ ...START, christmas: '2026-12-26' }).christmas).toMatchObject({ night: false, secondWeek: true })
  })

  it('makes the Desafio do dia of an event day a Christmas run, and holds its replay to it', () => {
    const before = dailyChallenge(addDays(CHRISTMAS.from, -1))
    expect(before.christmas).toBeNull()
    expect('christmas' in challengeStart(before, START.view, false)).toBe(false)
    const day = '2026-12-20'
    const c = dailyChallenge(day)
    expect(c.christmas).toBe(day)
    const start = challengeStart(c, START.view, false)
    expect(start.christmas).toBe(day)
    expect(challengeProblem(start, day)).toBeNull()
    const { christmas: _day, ...plain } = start
    expect(challengeProblem(plain, day)).toBe('christmas')
    expect(challengeProblem({ ...start, christmas: '2026-12-25' }, day)).toBe('christmas')
    expect(challengeProblem({ ...challengeStart(before, START.view, false), christmas: day }, before.day)).toBe('christmas')
  })

  it("plays a co-op room's Christmas run from its settings, an event day only", () => {
    expect(parseSettings(settingsOf({ difficulty: 'hard', christmas: '2026-12-24' })).christmas).toBe('2026-12-24')
    expect(parseSettings({ difficulty: 'hard', christmas: '2026-07-01' }).christmas).toBeUndefined()
    expect(parseSettings({ difficulty: 'hard', mode: 'versus', christmas: '2026-12-24' }).christmas).toBeUndefined()
    const run = (settings: RunStart['settings']): RunStart => ({
      id: 1,
      seed: 99,
      build: 'test',
      settings,
      players: [
        { seat: 0, name: 'a', loadout: { starter: 'squirtle', ranks: {}, shiny: false } },
        { seat: 1, name: 'b', loadout: { starter: 'pichu', ranks: {}, shiny: false } },
      ] as unknown as RunStart['players'],
    })
    expect(startCoop(run({ difficulty: 'normal' })).christmas).toBeNull()
    expect(startCoop(run({ difficulty: 'normal', christmas: '2026-12-24' })).christmas).toMatchObject({ day: '2026-12-24', night: true })
  })
})
