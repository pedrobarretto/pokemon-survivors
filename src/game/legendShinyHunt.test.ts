import { describe, expect, it } from 'vitest'
import { WAVE_LEGEND_SHINY } from '../data/legendBosses'
import { COSMOG, KUBFU } from '../data/legendPaths'
import { SWORDS, type LegendId } from '../data/legends'
import { OWN_WAY_SHINIES } from '../data/ownWayShinies'
import { GATED_SHINY, gatedShinyKey, gatedShinyOf } from '../data/safari'
import { captureByGift, NO_CAPTURES, recordLegendWin, type Captures } from './capture'
import { createDuel, updateDuel } from './duels'
import { createGame } from './game'
import { cosmogGrew, cosmogHere, cosmogLean, KUBFU_FLOOR, kubfuHunt, NO_COSMOG, NO_PATHS, pathGiftList, recordCosmog, retakeFloor, ruinsRun, type CosmogSave } from './legendPaths'
import { EMPTY_SAVE, type Save } from './meta'
import { questGiftList } from './questGifts'
import { createQuests, parseWild } from './quests'
import { stillDuels, wildOf } from './questSave'

/** The legends met once (or never fought) keep a way to their shiny after they're caught (WAV-152). */

const capture = (ids: readonly LegendId[]): Captures => ids.reduce(captureByGift, NO_CAPTURES)
const saveWith = (legends: readonly LegendId[], shinies: readonly LegendId[] = []): Save => ({
  ...EMPTY_SAVE,
  legends: capture(legends),
  shinyStarters: Object.fromEntries(shinies.map((id) => [id, false])),
})
const seeds = Array.from({ length: 4000 }, (_, i) => i * 7919 + 13)
const share = (hits: number, of: number) => hits / Math.max(1, of)

describe('a Sword of Justice caught (a duel)', () => {
  it('keeps waiting for duels, back for its shiny, and only then comes shiny, one duel in 8', () => {
    const wild = wildOf(saveWith(['cobalion']))
    expect(wild.swords).toEqual([...SWORDS])
    expect(wild.again).toEqual(['cobalion'])
    const duels = seeds.map((s) => createQuests(s, wild, false).duel).filter((d) => d !== null)
    const again = duels.filter((d) => d.sword === 'cobalion')
    expect(again.length).toBeGreaterThan(0)
    expect(again.every((d) => d.again === true)).toBe(true)
    const shiny = share(again.filter((d) => d.shiny).length, again.length)
    expect(shiny).toBeGreaterThan(WAVE_LEGEND_SHINY * 0.6)
    expect(shiny).toBeLessThan(WAVE_LEGEND_SHINY * 1.4)
    // A first duel never comes shiny, and its state is as before WAV-152.
    const first = duels.filter((d) => d.sword !== 'cobalion')
    expect(first.some((d) => d.shiny || d.again)).toBe(false)
    expect(createDuel('terrakion')).not.toHaveProperty('again')
    expect(createDuel('terrakion')).not.toHaveProperty('shiny')
  })

  it('fights shiny when its duel came shiny', () => {
    const g = createGame('charmander', { w: 480, h: 270 }, 11)
    g.phase = 'playing'
    g.player.phase = 'playing'
    g.quests.duel = { ...createDuel('virizion'), again: true, shiny: true, stage: 'waiting', x: Math.round(g.player.x), y: Math.round(g.player.y), left: 40, stand: 99 }
    updateDuel(g, 1 / 60)
    const sword = g.enemies.find((e) => e.id === g.quests.duel?.body)
    expect(g.quests.duel?.stage).toBe('dueling')
    expect(sword?.shiny).toBe(true)
  })

  it('caught shiny, unlocks its shiny, keeps the normal one and stops waiting; caught normal again, gives nothing new', () => {
    const { save, result } = recordLegendWin(saveWith(['cobalion']), { legend: 'cobalion', shiny: true, endless: false })
    expect(result).toMatchObject({ outcome: 'owned', shiny: true })
    expect(stillDuels(save, 'cobalion')).toBe(false)
    expect(wildOf(save).swords).toEqual(['terrakion', 'virizion'])
    expect(wildOf(save).again).toBeUndefined()
    const before = saveWith(['terrakion'])
    const again = recordLegendWin(before, { legend: 'terrakion', shiny: false, endless: false })
    expect(again.result).toMatchObject({ outcome: 'owned', shiny: false })
    expect(again.save.shinyStarters).toEqual(before.shinyStarters)
    expect(again.save.legends).toEqual({ terrakion: 2 })
    expect(stillDuels(again.save, 'terrakion')).toBe(true)
  })

  it('reads a replay’s Swords in `again` strictly, and a save that caught none starts runs as before', () => {
    expect(parseWild({ lake: {}, swords: ['cobalion'], again: ['cobalion'] })).toEqual({ lake: {}, swords: ['cobalion'], again: ['cobalion'] })
    expect(parseWild({ lake: {}, swords: [], again: ['cobalion'] })).toBeNull()
    expect(wildOf(EMPTY_SAVE)).toEqual({ lake: { uxie: 1, mesprit: 1, azelf: 1 }, swords: [...SWORDS], forces: { tornadus: 1, thundurus: 1 } })
  })
})

describe('Keldeo (the Swords’ gift)', () => {
  it('keeps its unlock and brings its shiny once the three Swords’ shinies are owned', () => {
    const swords = saveWith([...SWORDS])
    expect(questGiftList(swords).map((g) => g.id)).toEqual(['quest:keldeo'])
    expect(questGiftList(saveWith([...SWORDS], ['cobalion', 'terrakion'])).map((g) => g.id)).toEqual(['quest:keldeo'])
    const all = questGiftList(saveWith([...SWORDS], [...SWORDS]))
    expect(all.map((g) => g.id)).toEqual(['quest:keldeo', 'quest:keldeoShiny'])
    expect(all[1]?.content).toEqual({ kind: 'legend', legend: 'keldeo', shiny: true })
    // Shinies without the Swords caught (an edited save) bring nothing.
    expect(questGiftList(saveWith(['cobalion'], [...SWORDS]))).toEqual([])
  })
})

describe('the Ruínas da Decisão’s Regis (a wave legendary)', () => {
  const caught = (ids: readonly LegendId[]) => (id: LegendId) => ids.includes(id)
  const ruinsSeed = seeds.find((s) => ruinsRun(s, caught(['regigigas'])).length > 0)!

  it('keep a Regi caught in its ruin until its shiny is owned', () => {
    const owned = caught(['regigigas', 'regieleki'])
    // The old rule (no `wanted`): a Regi caught leaves its ruin dark.
    expect(ruinsRun(ruinsSeed, owned)).toEqual(['regidrago'])
    const save = saveWith(['regigigas', 'regieleki'])
    const wanted = (id: LegendId) => !(id in save.shinyStarters)
    expect(ruinsRun(ruinsSeed, owned, wanted)).toEqual(['regieleki', 'regidrago'])
    const both = saveWith(['regigigas', 'regieleki', 'regidrago'], ['regieleki', 'regidrago'])
    expect(ruinsRun(ruinsSeed, caught(['regigigas', 'regieleki', 'regidrago']), (id) => !(id in both.shinyStarters))).toEqual([])
    // Without Regigigas they never come.
    expect(ruinsRun(ruinsSeed, caught([]), () => true)).toEqual([])
  })
})

describe('Kubfu (the Torre)', () => {
  const joined = { ...NO_PATHS, trials: ['fist', 'crowd', 'chase'] as const }

  it('opens the last floor again once Kubfu joined, its shiny one clear in 8', () => {
    expect(kubfuHunt(NO_PATHS, false)).toBe(false)
    expect(kubfuHunt(joined, false)).toBe(true)
    expect(kubfuHunt(joined, true)).toBe(false)
    expect(retakeFloor(joined, KUBFU_FLOOR, false, 0.5)).toEqual({ paths: joined, outcome: 'again' })
    const shiny = retakeFloor(joined, KUBFU_FLOOR, false, KUBFU.shiny / 2)
    expect(shiny?.outcome).toBe('shiny')
    expect(shiny?.paths.kubfuShiny).toBe(true)
    // Another trial, or no hunt: nothing here.
    expect(retakeFloor(joined, 'dark', false, 0)).toBeNull()
    expect(retakeFloor({ ...joined, trials: ['fist', 'crowd'] }, KUBFU_FLOOR, false, 0)).toBeNull()
    expect(retakeFloor({ ...joined, kubfuShiny: true }, KUBFU_FLOOR, false, 0)).toBeNull()
  })

  it('brings its shiny as a gift beside Kubfu’s own', () => {
    const save = { ...EMPTY_SAVE, paths: { ...joined, kubfuShiny: true } }
    expect(pathGiftList(save).map((g) => g.id)).toEqual(['path:kubfu', 'path:kubfuShiny'])
    expect(pathGiftList({ ...EMPTY_SAVE, paths: joined }).map((g) => g.id)).toEqual(['path:kubfu'])
  })
})

describe('Solgaleo and Lunala (Cosmog)', () => {
  const both: CosmogSave = { ...NO_COSMOG, research: [...COSMOG.research], raised: ['solgaleo', 'lunala'] }
  const run = { time: COSMOG.minRun, victory: true, rift: false }
  const grow = (c: CosmogSave, hour: number, roll: number) => {
    let next = c
    for (let i = 0; i < COSMOG.evolve; i++) next = recordCosmog(next, run, hour, true, roll)
    return next
  }

  it('keeps sending Cosmogs once both are raised, until both shinies are', () => {
    expect(cosmogHere(both)).toBe(true)
    expect(cosmogHere({ ...both, shiny: ['solgaleo', 'lunala'] })).toBe(false)
    // One shiny raised: the next Cosmog grows into the other, whatever the hours.
    expect(cosmogLean({ ...both, shiny: ['solgaleo'], sun: 9 }, true)).toBe('lunala')
  })

  it('grows into one already raised shiny one time in 8, else nothing new', () => {
    const plain = grow(both, 10, 0.5)
    expect(plain.raised).toEqual(['solgaleo', 'lunala'])
    expect(plain.shiny).toEqual([])
    expect(cosmogGrew(recordCosmogBefore(both, 10), plain, 10)).toEqual({ legend: 'solgaleo', outcome: 'again' })
    const shiny = grow(both, 21, COSMOG.shiny / 2)
    expect(shiny.shiny).toEqual(['lunala'])
    expect(cosmogGrew(recordCosmogBefore(both, 21), shiny, 21)).toEqual({ legend: 'lunala', outcome: 'shiny' })
    expect(pathGiftList({ ...EMPTY_SAVE, paths: { ...NO_PATHS, cosmog: shiny } }).map((g) => g.id)).toEqual(['path:solgaleo', 'path:lunala', 'path:lunalaShiny'])
  })

  it('never raises a first legend shiny: whoever never raised it sees no change', () => {
    const first = grow({ ...NO_COSMOG, research: [...COSMOG.research] }, 10, 0)
    expect(first.raised).toEqual(['solgaleo'])
    expect(first.shiny).toEqual([])
  })
})

/** Cosmog one counted run short of growing, as the run that grows it starts. */
const recordCosmogBefore = (c: CosmogSave, hour: number) => {
  let next = c
  const run = { time: COSMOG.minRun, victory: true, rift: false }
  for (let i = 0; i < COSMOG.evolve - 1; i++) next = recordCosmog(next, run, hour, true, 1)
  return next
}

describe('Manaphy (the Safári’s Phione)', () => {
  it('makes each Phione caught a try at shiny Manaphy, once Manaphy is owned and until its shiny is', () => {
    expect(gatedShinyOf('phione', () => ({ legend: true, shiny: false }))).toBe('manaphy')
    expect(gatedShinyOf('phione', () => ({ legend: true, shiny: true }))).toBeNull()
    expect(gatedShinyOf('phione', () => ({ legend: false, shiny: false }))).toBeNull()
    expect(gatedShinyOf('lapras', () => ({ legend: true, shiny: false }))).toBeNull()
    expect(GATED_SHINY).toBe(1 / 8)
    expect(gatedShinyKey('manaphy')).toBe('safari:manaphyShiny')
  })
})

describe('the words', () => {
  it('tell every legend of the card one in 8', () => {
    for (const id of ['kubfu', 'solgaleo', 'lunala', 'manaphy', 'keldeo', 'cobalion', 'terrakion', 'virizion', 'regieleki', 'regidrago'] as const) expect(OWN_WAY_SHINIES[id]).toBe(8)
  })
})
