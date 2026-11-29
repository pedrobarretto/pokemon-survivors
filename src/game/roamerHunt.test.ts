import { describe, expect, it } from 'vitest'
import { WAVE_LEGEND_SHINY } from '../data/legendBosses'
import { isForceLegend, SWORDS, type LegendId } from '../data/legends'
import { canPlay, captureByGift, NO_CAPTURES, recordLegendWin, type Captures } from './capture'
import { createGame } from './game'
import { EMPTY_SAVE, type Save } from './meta'
import { createQuests, parseWild } from './quests'
import { bankRoamer, mergeRoamers, stillRoams, wildOf } from './questSave'
import { createRoam, roamerBody, updateRoam } from './roamers'

/** The roamers caught keep roaming until their shiny comes (WAV-156). */

const capture = (ids: readonly LegendId[]): Captures => ids.reduce(captureByGift, NO_CAPTURES)
const saveWith = (legends: readonly LegendId[], shinies: readonly LegendId[] = []): Save => ({
  ...EMPTY_SAVE,
  legends: capture(legends),
  shinyStarters: Object.fromEntries(shinies.map((id) => [id, false])),
})
const seeds = Array.from({ length: 4000 }, (_, i) => i * 7919 + 13)

describe('a roamer caught', () => {
  it('keeps roaming the runs, at full HP, as one back for its shiny', () => {
    const save = saveWith(['azelf'])
    const wild = wildOf(save)
    expect(wild.lake.azelf).toBe(1)
    expect(wild.again).toEqual(['azelf'])
    const roams = seeds.map((s) => createQuests(s, wild, false).roam).filter((r) => r?.legend === 'azelf')
    expect(roams.length).toBeGreaterThan(0)
    expect(roams.every((r) => r?.again === true && r.left === 1)).toBe(true)
  })

  it('comes shiny one hunt in 8, as the other legends do', () => {
    const wild = wildOf(saveWith(['uxie', 'mesprit', 'azelf']))
    const roams = seeds.map((s) => createQuests(s, wild, false).roam).filter((r) => r !== null)
    const share = roams.filter((r) => r.shiny).length / roams.length
    expect(share).toBeGreaterThan(WAVE_LEGEND_SHINY * 0.6)
    expect(share).toBeLessThan(WAVE_LEGEND_SHINY * 1.4)
    // Its body wears it on the map.
    const g = createGame('charmander', { w: 480, h: 270 }, 11)
    g.phase = 'playing'
    g.player.phase = 'playing'
    g.quests.roam = { ...createRoam(11, 'azelf', 1, true), shiny: true, next: 0 }
    updateRoam(g, 1 / 60)
    expect(roamerBody(g)?.shiny).toBe(true)
  })

  it('caught shiny, unlocks its shiny and keeps the normal one, then stops roaming', () => {
    const { save, result } = recordLegendWin(saveWith(['azelf']), { legend: 'azelf', shiny: true, endless: false })
    expect(result).toMatchObject({ outcome: 'owned', shiny: true })
    expect('azelf' in save.shinyStarters).toBe(true)
    expect(canPlay(save, 'azelf')).toBe(true)
    expect(stillRoams(save, 'azelf')).toBe(false)
    const wild = wildOf(save)
    expect(wild.lake.azelf).toBeUndefined()
    expect(wild.again).toBeUndefined()
    expect(seeds.some((s) => createQuests(s, wild, false).roam?.legend === 'azelf')).toBe(false)
  })

  it('caught normal again, gives nothing new', () => {
    const before = saveWith(['mesprit'])
    const { save, result } = recordLegendWin(before, { legend: 'mesprit', shiny: false, endless: false })
    expect(result).toMatchObject({ outcome: 'owned', shiny: false })
    expect(save.shinyStarters).toEqual(before.shinyStarters)
    expect(save.hatched).toEqual(before.hatched)
    // Still out there for its shiny.
    expect(stillRoams(save, 'mesprit')).toBe(true)
  })

  it('keeps the Forces’ order: Landorus after the first two, Enamorus after all three', () => {
    expect(wildOf(saveWith(['tornadus'])).forces).toEqual({ tornadus: 1, thundurus: 1 })
    const two = wildOf(saveWith(['tornadus', 'thundurus']))
    expect(two.forces).toEqual({ tornadus: 1, thundurus: 1, landorus: 1 })
    expect(two.again).toEqual(['tornadus', 'thundurus'])
    expect(wildOf(saveWith(['tornadus', 'thundurus', 'landorus'])).forces).toEqual({ tornadus: 1, thundurus: 1, landorus: 1, enamorus: 1 })
    // A save edited to hold Enamorus before Landorus doesn't bring it.
    expect(stillRoams(saveWith(['enamorus']), 'enamorus')).toBe(false)
    expect(wildOf(saveWith(['tornadus', 'thundurus', 'landorus', 'enamorus'], ['tornadus', 'thundurus', 'landorus', 'enamorus'])).forces).toBeUndefined()
  })

  it('starts each hunt whole: its HP is whole again once caught, and a device that missed the catch can’t bring back the last hunt’s', () => {
    expect(bankRoamer({ azelf: 0.3, uxie: 0.5 }, 'azelf', 0)).toEqual({ uxie: 0.5 })
    expect(wildOf({ ...saveWith(['azelf']), roamers: bankRoamer({ azelf: 0.3 }, 'azelf', 0) }).lake.azelf).toBe(1)
    // Device A caught it (and wore the new hunt to 0.8); device B still holds 0.3 from before the catch.
    const a = capture(['azelf'])
    expect(mergeRoamers({ azelf: 0.8 }, { azelf: 0.3, uxie: 0.6 }, { a, b: NO_CAPTURES })).toEqual({ azelf: 0.8, uxie: 0.6 })
    expect(mergeRoamers({}, { azelf: 0.3 }, { a, b: NO_CAPTURES })).toEqual({})
    // Both on the same hunt: the HP taken on either stays taken.
    expect(mergeRoamers({ azelf: 0.8 }, { azelf: 0.5 }, { a, b: a })).toEqual({ azelf: 0.5 })
  })
})

describe('a save that caught no roamer', () => {
  it('starts its runs as before', () => {
    expect(wildOf(EMPTY_SAVE)).toEqual({ lake: { uxie: 1, mesprit: 1, azelf: 1 }, swords: [...SWORDS], forces: { tornadus: 1, thundurus: 1 } })
    const first = createRoam(11, 'azelf', 0.6)
    expect('again' in first).toBe(false)
    expect(first.shiny).toBe(false)
    const wild = wildOf({ ...EMPTY_SAVE, roamers: { uxie: 0.4 } })
    expect(seeds.every((s) => createQuests(s, wild, false).roam?.again === undefined)).toBe(true)
    // A first hunt's lake legend never comes shiny.
    expect(seeds.some((s) => { const r = createQuests(s, wild, false).roam; return r !== null && !isForceLegend(r.legend) && r.shiny })).toBe(false)
  })

  it('reads a replay’s `again` strictly, and replays without it as they were', () => {
    expect(parseWild({ lake: { azelf: 1 }, swords: [], again: ['azelf'] })).toEqual({ lake: { azelf: 1 }, swords: [], again: ['azelf'] })
    expect(parseWild({ lake: { azelf: 1 }, swords: [] })).toEqual({ lake: { azelf: 1 }, swords: [] })
    expect(parseWild({ lake: {}, swords: [], again: ['azelf'] })).toBeNull()
    expect(parseWild({ lake: { azelf: 1 }, swords: [], again: ['mew'] })).toBeNull()
    expect(parseWild({ lake: { azelf: 1 }, swords: [], again: 'azelf' })).toBeNull()
  })
})
