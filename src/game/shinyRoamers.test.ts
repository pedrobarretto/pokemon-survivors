import { describe, expect, it } from 'vitest'
import { isForceLegend, ROAMER_IDS, type LegendId, type RoamerId } from '../data/legends'
import { captureByGift, NO_CAPTURES, recordLegendWin, type Captures } from './capture'
import { chooseOffer, createGame, step } from './game'
import { EMPTY_SAVE, parseSave, UPGRADE_IDS, UPGRADES, type Ranks, type Save } from './meta'
import { createQuests, parseWild, type WildStart } from './quests'
import { bankShinyRoamer, mergeShinyRoamers, parseShinyRoamers, wildOf } from './questSave'
import { moveOf, parseReplay, recordEvent, recordStep, resimulate, startGame, startRecording, TICK, type ReplayStart } from './replay'
import { createRoam, roamerBody, updateRoam } from './roamers'
import { mergeSaves } from './sync'

/** A roamer that showed up shiny comes back shiny until it's caught (WAV-301). */

const capture = (ids: readonly LegendId[]): Captures => ids.reduce(captureByGift, NO_CAPTURES)
/** A save where every roamer roams: the Forces' turns come once the ones before are caught (not their shinies). */
const everyRoamer = (shinyRoamers: readonly RoamerId[] = []): Save => ({
  ...EMPTY_SAVE,
  legends: capture(['uxie', 'mesprit', 'azelf', 'tornadus', 'thundurus', 'landorus']),
  shinyRoamers,
})
const seeds = Array.from({ length: 4000 }, (_, i) => i * 7919 + 13)

/** The roamer's body after its first visit starts, in a fresh game. */
const visit = (seed: number, legend: RoamerId, again: boolean, kept: boolean) => {
  const g = createGame('charmander', { w: 480, h: 270 }, seed)
  g.phase = 'playing'
  g.player.phase = 'playing'
  g.quests.roam = { ...createRoam(seed, legend, 1, again, kept), next: 0 }
  updateRoam(g, 1 / 60)
  return roamerBody(g)
}

describe('a roamer that showed up shiny', () => {
  it('is kept on the save until caught, then dropped', () => {
    expect(bankShinyRoamer([], 'thundurus', true)).toEqual(['thundurus'])
    expect(bankShinyRoamer(['azelf'], 'uxie', true)).toEqual(['uxie', 'azelf'])
    expect(bankShinyRoamer(['uxie', 'azelf'], 'uxie', true)).toEqual(['uxie', 'azelf'])
    expect(bankShinyRoamer(['uxie', 'azelf'], 'uxie', false)).toEqual(['azelf'])
    expect(bankShinyRoamer([], 'uxie', false)).toEqual([])
    // Read strictly: known roamers, each once; anything else is none.
    expect(parseShinyRoamers(['enamorus', 'mew', 'uxie', 'uxie', 3])).toEqual(['uxie', 'enamorus'])
    expect(parseShinyRoamers('uxie')).toEqual([])
    expect(parseSave(JSON.stringify({ ...EMPTY_SAVE, shinyRoamers: ['azelf'] })).shinyRoamers).toEqual(['azelf'])
    expect(parseSave(JSON.stringify({ ...EMPTY_SAVE, shinyRoamers: undefined })).shinyRoamers).toEqual([])
  })

  it('comes back shiny in the next runs, for all seven roamers', () => {
    expect(ROAMER_IDS).toHaveLength(7)
    const wild = wildOf(everyRoamer([...ROAMER_IDS]))
    expect(wild.shiny).toEqual([...ROAMER_IDS])
    const roams = seeds.map((s) => createQuests(s, wild, false).roam).filter((r) => r !== null)
    for (const id of ROAMER_IDS) expect(roams.some((r) => r.legend === id)).toBe(true)
    expect(roams.every((r) => r.shiny)).toBe(true)
    // Its body wears it on the map, whatever its own draw says: a Force's first visit, a lake legend from the start.
    for (const id of ROAMER_IDS) {
      const seed = seeds.find((s) => visit(s, id, !isForceLegend(id), false)?.shiny === false)!
      expect(visit(seed, id, !isForceLegend(id), true)?.shiny).toBe(true)
    }
  })

  it('a Force first met shiny comes back shiny before it’s ever caught', () => {
    const save: Save = { ...EMPTY_SAVE, shinyRoamers: ['tornadus'] }
    const wild = wildOf(save)
    expect(wild).toMatchObject({ forces: { tornadus: 1, thundurus: 1 }, shiny: ['tornadus'] })
    expect(wild.again).toBeUndefined()
    const roams = seeds.map((s) => createQuests(s, wild, false).roam).filter((r) => r !== null)
    expect(roams.filter((r) => r.legend === 'tornadus').every((r) => r.shiny)).toBe(true)
    // Thundurus, never seen shiny, still draws at its first visit.
    expect(roams.filter((r) => r.legend === 'thundurus').every((r) => !r.shiny)).toBe(true)
  })

  it('once caught, the draw is back to normal', () => {
    // Caught shiny: its shiny is owned, so it stops roaming and nothing carries over.
    const { save } = recordLegendWin({ ...everyRoamer(), shinyRoamers: bankShinyRoamer(['azelf', 'uxie'], 'azelf', false) }, { legend: 'azelf', shiny: true, endless: false })
    const wild = wildOf(save)
    expect(wild.lake.azelf).toBeUndefined()
    expect(wild.shiny).toEqual(['uxie'])
    // A save with none starts its runs exactly as before: no `shiny`, and a lake legend's own one-in-8.
    const plain = wildOf(everyRoamer())
    expect('shiny' in plain).toBe(false)
    const roams = seeds.map((s) => createQuests(s, plain, false).roam).filter((r) => r !== null && !isForceLegend(r.legend))
    expect(roams.some((r) => r?.shiny)).toBe(true)
    expect(roams.some((r) => !r?.shiny)).toBe(true)
  })

  it('a device that missed the catch can’t bring the shiny back', () => {
    const a = capture(['azelf'])
    // Device A caught Azelf; device B still remembers it shiny from before.
    expect(mergeShinyRoamers([], ['azelf', 'uxie'], { a, b: NO_CAPTURES })).toEqual(['uxie'])
    expect(mergeShinyRoamers(['azelf'], [], { a, b: a })).toEqual(['azelf'])
    expect(mergeShinyRoamers(['mesprit'], ['tornadus'])).toEqual(['mesprit', 'tornadus'])
    const caught: Save = { ...EMPTY_SAVE, legends: a }
    const stale: Save = { ...EMPTY_SAVE, shinyRoamers: ['azelf', 'landorus'] }
    expect(mergeSaves(caught, stale).shinyRoamers).toEqual(['landorus'])
    expect(mergeSaves(stale, caught).shinyRoamers).toEqual(['landorus'])
    // A guest's save keeps it locally the same way.
    expect(parseSave(JSON.stringify(stale)).shinyRoamers).toEqual(['azelf', 'landorus'])
  })
})

describe('the shiny roamers as a run input', () => {
  it('reads a replay’s `shiny` strictly, and replays without it as they were', () => {
    expect(parseWild({ lake: { azelf: 1 }, swords: [], shiny: ['azelf'] })).toEqual({ lake: { azelf: 1 }, swords: [], shiny: ['azelf'] })
    expect(parseWild({ lake: {}, swords: [], forces: { landorus: 0.5 }, shiny: ['landorus'] })).toEqual({ lake: {}, swords: [], forces: { landorus: 0.5 }, shiny: ['landorus'] })
    expect(parseWild({ lake: { azelf: 1 }, swords: [] })).toEqual({ lake: { azelf: 1 }, swords: [] })
    // Only roamers the run brings, each once.
    expect(parseWild({ lake: { azelf: 1 }, swords: [], shiny: ['uxie'] })).toBeNull()
    expect(parseWild({ lake: { azelf: 1 }, swords: [], shiny: ['azelf', 'azelf'] })).toBeNull()
    expect(parseWild({ lake: { azelf: 1 }, swords: ['cobalion'], shiny: ['cobalion'] })).toBeNull()
    expect(parseWild({ lake: { azelf: 1 }, swords: [], shiny: 'azelf' })).toBeNull()
  })

  it('plays the same when the API re-simulates it', () => {
    const wild: WildStart = { lake: { azelf: 0.7 }, swords: [], shiny: ['azelf'] }
    const seed = seeds.find((s) => { const r = createQuests(s, wild, false).roam; return r?.legend === 'azelf' && r.next < 75 })!
    // Every upgrade bought, so the bot outlives the wait for the first visit.
    const ranks = Object.fromEntries(UPGRADE_IDS.map((id) => [id, UPGRADES[id].maxRank])) as Ranks
    const start: ReplayStart = { seed, starter: 'squirtle', difficulty: 'normal', ranks, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], wild, view: { w: 480, h: 270 } }
    const g = startGame(start)
    const rec = startRecording(start)
    let dir = 0
    let shown = false
    while (g.time < 100 && g.phase !== 'gameover') {
      if (g.phase !== 'playing') {
        recordEvent(rec, ['offer', 0])
        const offer = g.player.offers[0]
        if (!offer) break
        chooseOffer(g, offer)
        continue
      }
      dir = (dir + 1) % 32
      step(g, { move: recordStep(rec, g.view, moveOf(1 + 6 * 32 + dir)), special: false }, TICK)
      shown ||= roamerBody(g)?.shiny === true
    }
    expect(shown).toBe(true)
    const replay = parseReplay(JSON.parse(JSON.stringify(rec.replay)))!
    expect(replay.start.wild?.shiny).toEqual(['azelf'])
    const again = startGame(replay.start)
    const out = resimulate(replay, again)
    expect(out.time).toBe(g.time)
    expect(out.kills).toBe(g.kills)
    expect(again.quests.roam).toEqual(g.quests.roam)
  }, 60_000)
})
