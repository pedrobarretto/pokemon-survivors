import { describe, expect, it } from 'vitest'
import { CHALET_BOXES } from './chaletGifts'
import { CHALET_EGGS, CHALET_ROOM, chaletEggSpot } from './chaletRoom'
import { claimable, MINIGAME_IDS, MINIGAMES, NATAL_GAMES } from './minigames'
import { REALM_EVENTS } from './realmEvents'
import { REALM_ROOMS, ROOM_DAYS, TOWN_ROOMS } from './realmMap'
import { isDeed, STAMP_IDS, STAMP_MILESTONES, STAMPS, type StampCondition } from './realmStamps'
import { REALM_EMOTES } from '../net/realm'
import { drawErrands } from '../realm/errands'
import { newStamps, stampProgress } from '../realm/stamps'

const deedsOf = (when: StampCondition) => ('all' in when ? when.all : [when.deed])

describe('the stamp book', () => {
  it('names every town room, bench and free emote', () => {
    const benches = TOWN_ROOMS.flatMap((room) => REALM_ROOMS[room].spots.flatMap((s, i) => (s.kind === 'bench' ? [`bench:${room}:${i}`] : [])))
    expect(STAMPS.benchWarmer.when.all).toEqual(benches)
    // The rooms that are always there: one that only exists on some days (`ROOM_DAYS`: Natal's chalet) is no part of the tour.
    expect(STAMPS.tourist.when.all).toEqual(TOWN_ROOMS.filter((r) => !(r in ROOM_DAYS)).map((r) => `room:${r}`))
    expect(STAMPS.expressive.when.all).toEqual(REALM_EMOTES.filter((e) => e !== 'look').map((e) => `emote:${e}`))
  })

  it('knows every claimed mini game, feat and kind of hour, and nothing a claim for the others could make up', () => {
    for (const game of MINIGAME_IDS) {
      const claimed = claimable(game)
      expect(isDeed(`game:${game}`)).toBe(claimed)
      for (const feat of MINIGAMES[game].feats) expect(isDeed(`feat:${game}:${feat}`)).toBe(claimed)
    }
    for (const kind of Object.keys(REALM_EVENTS)) expect(isDeed(`event:${kind}`)).toBe(true)
  })

  it("takes Natal's tour through every room of the dressed town, the chalet among them", () => {
    expect([...STAMPS.natalTour.when.all].sort()).toEqual(TOWN_ROOMS.map((r) => `natal:room:${r}`).sort())
  })

  it("hangs Natal's stamps on the chalet's presents, its secrets and the winter stall's games", () => {
    expect(STAMPS.natalAllGifts.when.at).toBe(CHALET_BOXES.length)
    expect(STAMPS.natalSecrets.when.all).toEqual(CHALET_EGGS.map((id) => `natal:egg:${id}`))
    for (const id of CHALET_EGGS) expect(CHALET_ROOM.spots[chaletEggSpot(id)]).toMatchObject({ kind: 'chaletEgg', id })
    // Every game the event brought (the ones that pay its presents): one that joins them joins the stamp.
    const natal = MINIGAME_IDS.filter((g) => 'presents' in MINIGAMES[g])
    expect(natal).toEqual(expect.arrayContaining([...NATAL_GAMES, 'snowFight']))
    expect([...STAMPS.natalGames.when.all].sort()).toEqual(natal.map((g) => `game:${g}`).sort())
    for (const id of STAMP_IDS) if (STAMPS[id].group === 'natal') expect(STAMPS[id]).toMatchObject({ season: 'christmas' })
  })

  it('has milestones the book can reach', () => {
    expect(STAMP_MILESTONES.at(-1)!.at).toBeLessThanOrEqual(STAMP_IDS.length)
  })

  it('earns a stamp once its condition holds and never twice', () => {
    expect(newStamps({ say: 1 }, new Set())).toEqual(['hello'])
    expect(newStamps({ say: 1 }, new Set(['hello']))).toEqual([])
    expect(newStamps({ 'base:visit': 14 }, new Set(['neighbor']))).toEqual([])
    expect(newStamps({ 'base:visit': 15 }, new Set(['neighbor']))).toEqual(['wanderer'])
  })

  it('counts progress for a count and for a list', () => {
    expect(stampProgress('wanderer', { 'base:visit': 3 })).toEqual({ done: 3, of: 15 })
    expect(stampProgress('arcadeRat', { 'game:berryCatch': 9 })).toEqual({ done: 1, of: 2 })
  })

  it('only uses deeds that exist', () => {
    for (const id of STAMP_IDS) for (const deed of deedsOf(STAMPS[id].when)) expect(isDeed(deed)).toBe(true)
  })
})

describe('the errands', () => {
  it('draws the same three for everyone on a day, and they differ across days', () => {
    expect(drawErrands('2026-11-10')).toEqual(drawErrands('2026-11-10'))
    expect(drawErrands('2026-11-10')).toHaveLength(3)
    const week = Array.from({ length: 7 }, (_, i) => drawErrands(`2026-11-1${i}`).map((e) => e.id).join())
    expect(new Set(week).size).toBeGreaterThan(1)
  })
})
