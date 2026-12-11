import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { christmasDaysLeft, christmasPhase, christmasShows, christmasStanding, daysToChristmas, isChristmasDay, isChristmasNight, isWinterDay, secondWeekOpen, snowDepth } from './christmas'
import { mergeChristmas, NO_CHRISTMAS, parseChristmas, presentsLeft } from './christmasSave'
import { addDays } from './day'
import { EMPTY_SAVE, parseSaveData } from './meta'
import { applyPush, mergeSaves } from './sync'

describe('the Natal calendar', () => {
  it('lets the snow settle from the opening, whole from 12-22 (the Christmas Night) through the grace', () => {
    expect(snowDepth(CHRISTMAS.teaser)).toBe(0)
    expect(snowDepth(addDays(CHRISTMAS.from, -1))).toBe(0)
    expect(snowDepth(CHRISTMAS.from)).toBe(0.25)
    expect(snowDepth('2026-12-18')).toBeCloseTo(0.7)
    expect(snowDepth('2026-12-21')).toBeCloseTo(0.925)
    expect(snowDepth('2026-12-22')).toBe(1)
    expect(snowDepth(CHRISTMAS.phases.night.from)).toBe(1)
    expect(snowDepth(CHRISTMAS.to)).toBe(1)
    expect(snowDepth(CHRISTMAS.grace)).toBe(1)
    expect(snowDepth(addDays(CHRISTMAS.grace, 1))).toBe(0)
    let last = 0
    for (let day: string = CHRISTMAS.from; day <= CHRISTMAS.grace; day = addDays(day, 1)) {
      expect(snowDepth(day)).toBeGreaterThanOrEqual(last)
      last = snowDepth(day)
    }
  })

  it('stands before, on the teaser, open, in the grace and over, each day included', () => {
    expect(christmasStanding(addDays(CHRISTMAS.teaser, -1))).toBe('before')
    expect(christmasStanding(CHRISTMAS.teaser)).toBe('teaser')
    expect(christmasStanding(addDays(CHRISTMAS.from, -1))).toBe('teaser')
    expect(christmasStanding(CHRISTMAS.from)).toBe('open')
    expect(christmasStanding(CHRISTMAS.to)).toBe('open')
    expect(christmasStanding(addDays(CHRISTMAS.to, 1))).toBe('grace')
    expect(christmasStanding(CHRISTMAS.grace)).toBe('grace')
    expect(christmasStanding(addDays(CHRISTMAS.grace, 1))).toBe('over')
    expect(christmasStanding('2027-12-12')).toBe('over')
  })

  it('counts down only on the teaser days and counts the days left only while open', () => {
    expect(daysToChristmas(addDays(CHRISTMAS.teaser, -1))).toBeNull()
    expect(daysToChristmas(CHRISTMAS.teaser)).toBe(4)
    expect(daysToChristmas('2026-12-11')).toBe(1)
    expect(daysToChristmas(CHRISTMAS.from)).toBeNull()
    expect(christmasDaysLeft('2026-12-11')).toBeNull()
    expect(christmasDaysLeft(CHRISTMAS.from)).toBe(17)
    expect(christmasDaysLeft(CHRISTMAS.to)).toBe(1)
    expect(christmasDaysLeft(addDays(CHRISTMAS.to, 1))).toBeNull()
  })

  it('shows from the teaser through the grace, with the winter up from the opening', () => {
    expect([addDays(CHRISTMAS.teaser, -1), CHRISTMAS.teaser, CHRISTMAS.from, CHRISTMAS.grace, addDays(CHRISTMAS.grace, 1)].map(christmasShows)).toEqual([false, true, true, true, false])
    expect([CHRISTMAS.teaser, CHRISTMAS.from, CHRISTMAS.grace, addDays(CHRISTMAS.grace, 1)].map(isWinterDay)).toEqual([false, true, true, false])
    expect([CHRISTMAS.teaser, CHRISTMAS.from, CHRISTMAS.to, CHRISTMAS.grace].map(isChristmasDay)).toEqual([false, true, true, false])
  })

  it('goes through its phases: the first week, the second from 12-19, the Christmas Night from 12-22 to 12-25 and the last days', () => {
    expect(CHRISTMAS.phases.night).toEqual({ from: '2026-12-22', to: '2026-12-25' })
    expect(christmasPhase('2026-12-11')).toBeNull()
    expect(christmasPhase('2026-12-12')).toBe('first')
    expect(christmasPhase('2026-12-18')).toBe('first')
    expect(christmasPhase('2026-12-19')).toBe('second')
    expect(christmasPhase('2026-12-21')).toBe('second')
    expect(christmasPhase('2026-12-22')).toBe('night')
    expect(christmasPhase('2026-12-24')).toBe('night')
    expect(christmasPhase('2026-12-25')).toBe('night')
    expect(christmasPhase('2026-12-26')).toBe('last')
    expect(christmasPhase('2026-12-28')).toBe('last')
    expect(christmasPhase('2026-12-29')).toBeNull()
    expect(['2026-12-18', '2026-12-19', '2026-12-25', '2026-12-28', '2026-12-29'].map(secondWeekOpen)).toEqual([false, true, true, true, false])
    expect(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'].map(isChristmasNight)).toEqual([false, true, true, true, true, false])
  })
})

describe('the save’s side of Natal', () => {
  /** A side with only its presents set: the rest as an empty save has it. */
  const side = (presents: number, spent: number) => ({ ...NO_CHRISTMAS, presents, spent })

  it('parses untrusted data: whole counts, spending never past what was earned, an older save empty', () => {
    expect(parseChristmas(undefined)).toEqual(NO_CHRISTMAS)
    expect(parseChristmas({ presents: 120.7, spent: 500, hunted: 'no' })).toEqual(side(120, 120))
    expect(parseChristmas({ presents: -3, spent: 'x', hunted: ['notABoss'] })).toEqual(NO_CHRISTMAS)
    expect(parseSaveData({ version: 1 }).christmas).toEqual(EMPTY_SAVE.christmas)
  })

  it('merges two devices by the larger count earned and the larger spending, never adding them up', () => {
    const merged = mergeChristmas(side(300, 40), side(180, 150))
    expect(merged).toEqual(side(300, 150))
    expect(presentsLeft(merged)).toBe(150)
    expect(presentsLeft(side(10, 30))).toBe(0)
  })

  it('goes through the API’s parse, push and merge', () => {
    const device = { ...EMPTY_SAVE, christmas: side(900, 300) }
    const pushed = parseSaveData(JSON.parse(JSON.stringify(device)))
    expect(pushed.christmas).toEqual(device.christmas)
    const account = { ...EMPTY_SAVE, christmas: side(1_200, 100) }
    expect(mergeSaves(account, pushed).christmas).toEqual(side(1_200, 300))
    // Another device pushed in between (`base` behind the stored revision): both sides merge.
    expect(applyPush({ save: account, revision: 3, build: null }, { save: pushed, base: 2, build: null }).save.christmas).toEqual(side(1_200, 300))
  })
})
