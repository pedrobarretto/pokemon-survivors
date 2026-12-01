import { describe, expect, it } from 'vitest'
import { VERSUS, VERSUS_FORMATS } from '../data/versus'
import { MAPS } from '../data/versusMaps'
import { ARENA_FORMAT_IDS } from '../data/arenaFormats'
import { clock, GUIDE_COMMON, guideFacts } from './arenaGuide'
import { guideDue, mergeGuideSeen, parseGuideSeen, replayOf } from './arenaGuideSeen'
import { EMPTY_SAVE, parseSaveData } from './meta'
import { mergeSaves } from './sync'

describe('Como jogar a Arena: its numbers', () => {
  it('tells the 4v4: three goals a team (two lanes and the base), 7 minutes, Drednaw at 1:40, the last 2:00 double', () => {
    const f = guideFacts('standard')
    expect(f).toMatchObject({ teamSize: 4, ranked: true, length: '7:00', stretch: '2:00', drednawAt: '1:40', lanes: 2, lanePoints: 60, basePoints: 100 })
  })

  it('tells the 3v3: two lane goals and no base, 3 minutes, Drednaw at 0:40, the last 1:00 double, no Ranqueada', () => {
    const f = guideFacts('quick')
    expect(f).toMatchObject({ teamSize: 3, ranked: false, length: '3:00', stretch: '1:00', drednawAt: '0:40', lanes: 2, lanePoints: 80, basePoints: null })
  })

  it("reads every map of a format alike, so the format's first map tells its goals", () => {
    for (const format of ARENA_FORMAT_IDS) {
      const shapes = VERSUS_FORMATS[format].maps.map((id) =>
        MAPS[id].goals
          .filter((g) => g.team === 0)
          .map((g) => `${g.base}:${g.points}`)
          .sort()
          .join(),
      )
      expect(new Set(shapes).size, format).toBe(1)
    }
  })

  it('takes the shared numbers from the rules', () => {
    expect(GUIDE_COMMON.energyCap).toBe(VERSUS.energy.cap)
    expect(GUIDE_COMMON.dropPct).toBe(50)
    expect(GUIDE_COMMON.allyPct).toBe(50)
    expect(GUIDE_COMMON.pacePct).toBe(20)
    expect(GUIDE_COMMON.shieldPct).toBe(25)
  })

  it('writes a match clock as minutes:seconds', () => {
    expect(clock(100)).toBe('1:40')
    expect(clock(40)).toBe('0:40')
    expect(clock(420)).toBe('7:00')
  })
})

describe('Como jogar a Arena: when it opens by itself', () => {
  it('opens once: before the first match, never after it was shown or skipped', () => {
    let seen = { save: false, device: false }
    expect(guideDue(seen.save, seen.device)).toBe(true)
    // Read through or skipped, closing marks it alike on the save and the device.
    seen = { save: true, device: true }
    expect(guideDue(seen.save, seen.device)).toBe(false)
    expect(guideDue(seen.save, seen.device)).toBe(false)
  })

  it('stays shown on the device after a sign out, and on the account on a new device', () => {
    expect(guideDue(false, true)).toBe(false)
    expect(guideDue(true, false)).toBe(false)
  })

  it('keeps it seen through the account: either side of a merge, and an old save reads as not seen', () => {
    const shown = { ...EMPTY_SAVE, arenaGuide: true }
    expect(mergeSaves(shown, EMPTY_SAVE).arenaGuide).toBe(true)
    expect(mergeSaves(EMPTY_SAVE, shown).arenaGuide).toBe(true)
    expect(mergeSaves(EMPTY_SAVE, EMPTY_SAVE).arenaGuide).toBe(false)
    expect(mergeGuideSeen(false, false)).toBe(false)
    expect(parseSaveData({ ...EMPTY_SAVE, arenaGuide: undefined }).arenaGuide).toBe(false)
    expect(parseSaveData({ ...EMPTY_SAVE, arenaGuide: true }).arenaGuide).toBe(true)
    expect(parseGuideSeen('yes')).toBe(false)
  })
})

describe('Rever tutorial', () => {
  it('opens the guide only inside an Arena match: the lobby still replays the training run and its tour, a run has none', () => {
    expect(replayOf('arena')).toBe('arenaGuide')
    expect(replayOf('lobby')).toBe('tour')
    expect(replayOf('run')).toBe(null)
  })
})
