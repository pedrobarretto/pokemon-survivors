import { describe, expect, it } from 'vitest'
import { FURNITURE, isFurnitureId } from './furniture'
import { FURNITURE_GAMES, GAME_DAYS, GAME_PRESENTS, MINIGAMES, MINIGAME_DAILY, MINIGAME_IDS, capped, coinsFor, gameOpen, presentsCapped, presentsFor, trophiesEarned, type Trophy } from './minigames'
import { CHRISTMAS } from './christmas'
import { REALM_EVENTS } from './realmEvents'
import { REALM_ROOMS, type Spot } from './realmMap'

describe('minigames', () => {
  it('pays a solo score per point up to the play cap, and nothing for a made-up or too quick game', () => {
    expect(coinsFor('fishing', { score: 120 }, 60_000)).toBe(120)
    expect(coinsFor('fishing', { score: 1999 }, 60_000)).toBe(MINIGAMES.fishing.pay.perPlay)
    expect(coinsFor('fishing', { score: 99_999 }, 60_000)).toBeNull()
    expect(coinsFor('fishing', { score: 100 }, 1_000)).toBeNull()
    expect(coinsFor('fishing', { result: 'win', vs: 'human' }, 60_000)).toBeNull()
  })

  it('pays a table result, halved against the bot', () => {
    expect(coinsFor('fourInRow', { result: 'win', vs: 'human' }, 60_000)).toBe(150)
    expect(coinsFor('fourInRow', { result: 'win', vs: 'bot' }, 60_000)).toBe(75)
    expect(coinsFor('fourInRow', { score: 10 }, 60_000)).toBeNull()
  })

  it('caps by the game and by the day across games', () => {
    expect(capped('fishing', 250, 700, 0)).toBe(100)
    expect(capped('fishing', 250, 0, MINIGAME_DAILY - 50)).toBe(50)
    expect(capped('fishing', 250, 800, 0)).toBe(0)
  })

  it('grants trophies from stats and feats', () => {
    expect(trophiesEarned('fishing', { plays: 0, wins: 0, best: 0, feats: [] })).toEqual([])
  })

  it('names only earned, unsold furniture as trophies, and only real pieces as game furniture', () => {
    for (const id of MINIGAME_IDS)
      for (const t of MINIGAMES[id].trophies as readonly Trophy[]) {
        expect(isFurnitureId(t.furniture), t.furniture).toBe(true)
        if (isFurnitureId(t.furniture)) expect(FURNITURE[t.furniture].price).toBeNull()
        if ('feat' in t.after) expect(MINIGAMES[id].feats as readonly string[]).toContain(t.after.feat)
      }
    for (const id of Object.keys(FURNITURE_GAMES)) expect(isFurnitureId(id), id).toBe(true)
  })

  it('opens Natal’s Guerra de Neve from the second week through the grace, and every other game always', () => {
    expect(GAME_DAYS.snowFight).toEqual({ from: CHRISTMAS.phases.secondWeek, to: CHRISTMAS.grace })
    expect(gameOpen('snowFight', '2026-12-18')).toBe(false)
    expect(gameOpen('snowFight', '2026-12-19')).toBe(true)
    expect(gameOpen('snowFight', '2027-01-04')).toBe(true)
    expect(gameOpen('snowFight', '2027-01-05')).toBe(false)
    for (const id of MINIGAME_IDS) if (!(id in GAME_DAYS)) expect(gameOpen(id, '2026-06-01'), id).toBe(true)
    // Its trophies are dated like it, so the trophies' page never tells of it early.
    for (const t of MINIGAMES.snowFight.trophies) expect(FURNITURE[t.furniture]).toMatchObject({ from: GAME_DAYS.snowFight!.from, until: GAME_DAYS.snowFight!.to })
    // The Nevasca pays it double, and only the café's round tables of four play it.
    expect(REALM_EVENTS.blizzard.games).toContain('snowFight')
    const tables = Object.values(REALM_ROOMS).flatMap((room) => room.spots.filter((s: Spot) => s.games?.includes('snowFight')).map((s: Spot) => s.id))
    expect(tables).toEqual(['cafe-3', 'cafe-4'])
    expect(Object.values(FURNITURE_GAMES).flat()).not.toContain('snowFight')
  })

  it('pays the event’s presents for a table result, halved against the bot, under the game’s own daily cap', () => {
    const pay = GAME_PRESENTS.snowFight!
    expect(presentsFor('snowFight', { result: 'win', vs: 'human' })).toBe(pay.win)
    expect(presentsFor('snowFight', { result: 'loss', vs: 'bot' })).toBe(Math.floor(pay.loss / 2))
    expect(presentsFor('unown', { result: 'win', vs: 'human' })).toBe(0)
    expect(presentsFor('fishing', { score: 500 })).toBe(0)
    expect(presentsCapped('snowFight', pay.win, 0)).toBe(pay.win)
    expect(presentsCapped('snowFight', pay.win, pay.daily - 5)).toBe(5)
    expect(presentsCapped('snowFight', pay.win, pay.daily)).toBe(0)
    expect(presentsCapped('unown', 10, 0)).toBe(0)
  })
})
