import { describe, expect, it } from 'vitest'
import { BIOMES } from './biomes'
import { bandOf, LOBBY_ROTATION, pickLobbyTheme, type LobbyClock } from './lobbyMusic'

const at = (clock: Partial<LobbyClock>): LobbyClock => ({ hour: 9, day: 0, visit: 0, festival: false, halloween: false, natal: null, ...clock })

describe('pickLobbyTheme', () => {
  it('splits the day into bands, night running past midnight', () => {
    expect([4, 5, 10, 11, 16, 17, 20, 21, 0].map(bandOf)).toEqual(['night', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night'])
  })

  it("takes turns in the band's rotation, a step further each day", () => {
    expect(pickLobbyTheme(at({ visit: 0 })).theme).toBe('lobbyMorning')
    expect(pickLobbyTheme(at({ visit: 1 })).theme).toBe('menu')
    expect(pickLobbyTheme(at({ visit: 2 })).theme).toBe('lobbyMorning')
    expect(pickLobbyTheme(at({ day: 1 })).theme).toBe('menu')
    expect(pickLobbyTheme(at({ hour: 23 })).theme).toBe('lobbyNight')
    expect(pickLobbyTheme(at({ hour: 18 })).theme).toBe('lobbyRain')
  })

  it('plays the festival every other pick while one runs', () => {
    const picks = [0, 1, 2, 3].map((visit) => pickLobbyTheme(at({ visit, festival: true })).theme)
    expect(picks).toEqual(['lobbyFestival', 'lobbyMorning', 'lobbyFestival', 'menu'])
  })

  it('keeps the Noite das Bruxas tower over everything on its days', () => {
    expect(pickLobbyTheme(at({ halloween: true, festival: true, hour: 23, visit: 3 }))).toEqual({ theme: BIOMES.tower.theme, why: 'halloween' })
  })

  it("plays Natal's rotation by the band on the event's days, a step further each pick and each day", () => {
    expect([0, 1, 2, 3].map((visit) => pickLobbyTheme(at({ natal: 'open', visit })).theme)).toEqual(['lobbyChristmas', 'carolJoy', 'carolWish', 'lobbyChristmas'])
    expect(pickLobbyTheme(at({ natal: 'open', day: 1 })).theme).toBe('carolJoy')
    expect(pickLobbyTheme(at({ natal: 'open', hour: 23 }))).toEqual({ theme: 'lobbyChristmasNight', why: 'natal' })
    expect(pickLobbyTheme(at({ natal: 'open', festival: true })).why).toBe('natal')
  })

  it('rings the bells one pick in three while the lobby counts down, the usual tunes between', () => {
    const picks = [0, 1, 2, 3].map((visit) => pickLobbyTheme(at({ natal: 'teaser', visit })).theme)
    expect(picks).toEqual(['carolBells', 'menu', 'lobbyMorning', 'carolBells'])
  })

  it('winds down in the grace: Natal every other pick, the usual tunes each in its turn between', () => {
    const picks = [0, 1, 2, 3, 4].map((visit) => pickLobbyTheme(at({ natal: 'grace', visit })).theme)
    expect(picks).toEqual(['lobbyChristmas', 'lobbyMorning', 'carolJoy', 'menu', 'carolWish'])
  })

  it("is today's lobby on any other day", () => {
    for (const hour of [3, 9, 14, 19, 23]) {
      for (const visit of [0, 1, 2, 3]) {
        const pick = pickLobbyTheme(at({ hour, visit, day: 4 }))
        expect(LOBBY_ROTATION[bandOf(hour)]).toContain(pick.theme)
        expect(pick.why).toBe(bandOf(hour))
      }
    }
  })
})
