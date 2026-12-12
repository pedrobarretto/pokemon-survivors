import { describe, expect, it } from 'vitest'
import { FURNITURE, isFurnitureId } from './furniture'
import { iceScore } from '../realm/games/iceSlide.rules'
import { scoreFits } from '../realm/games/scoreChecks'
import { CHRISTMAS } from './christmas'
import { FURNITURE_GAMES, MINIGAMES, MINIGAME_DAILY, MINIGAME_IDS, NATAL_GAMES, capped, coinsFor, gameOpen, presentsCapped, presentsFor, trophiesEarned, type Trophy } from './minigames'
import { REALM_EVENTS, hourPay } from './realmEvents'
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

  it('opens Natal’s Guerra de Neve from the event’s opening through its grace, at the café’s round tables only', () => {
    expect(MINIGAMES.snowFight.days).toEqual({ from: CHRISTMAS.from, to: CHRISTMAS.grace })
    expect(gameOpen('snowFight', '2026-12-11')).toBe(false)
    expect(gameOpen('snowFight', '2026-12-12')).toBe(true)
    expect(gameOpen('snowFight', '2027-01-04')).toBe(true)
    expect(gameOpen('snowFight', '2027-01-05')).toBe(false)
    // Its trophies are dated like it, so the trophies' page never tells of it early.
    for (const t of MINIGAMES.snowFight.trophies) expect(FURNITURE[t.furniture]).toMatchObject({ from: MINIGAMES.snowFight.days.from, until: MINIGAMES.snowFight.days.to })
    // The Nevasca pays it double, and only the café's round tables of four play it.
    expect(REALM_EVENTS.blizzard.games).toContain('snowFight')
    const tables = Object.values(REALM_ROOMS).flatMap((room) => room.spots.filter((s: Spot) => s.games?.includes('snowFight')).map((s: Spot) => s.id))
    expect(tables).toEqual(['cafe-3', 'cafe-4'])
    expect(Object.values(FURNITURE_GAMES).flat()).not.toContain('snowFight')
  })

  it('pays the event’s presents for a table result on event days, halved against the bot, under the game’s own daily cap', () => {
    const pay = MINIGAMES.snowFight.presents
    expect(pay).toMatchObject({ from: CHRISTMAS.from, to: CHRISTMAS.to })
    expect(presentsFor('snowFight', { result: 'win', vs: 'human' }, '2026-12-12')).toBe(pay.win)
    expect(presentsFor('snowFight', { result: 'loss', vs: 'bot' }, '2026-12-28')).toBe(Math.floor(pay.loss / 2))
    // Never before the event nor in its grace, nor for a score.
    expect(presentsFor('snowFight', { result: 'win', vs: 'human' }, '2026-12-11')).toBe(0)
    expect(presentsFor('snowFight', { result: 'win', vs: 'human' }, '2026-12-29')).toBe(0)
    expect(presentsFor('snowFight', { score: 500 }, '2026-12-12')).toBe(0)
    expect(presentsFor('unown', { result: 'win', vs: 'human' }, '2026-12-12')).toBe(0)
    expect(presentsCapped('snowFight', pay.win, 0)).toBe(pay.win)
    expect(presentsCapped('snowFight', pay.win, pay.daily - 5)).toBe(5)
    expect(presentsCapped('snowFight', pay.win, pay.daily)).toBe(0)
    expect(presentsCapped('unown', 10, 0)).toBe(0)
  })

  describe("Natal 2026's games", () => {
    it('are there only on their days: both from the opening through the grace', () => {
      for (const game of NATAL_GAMES) expect(MINIGAMES[game].days, game).toEqual({ from: CHRISTMAS.from, to: CHRISTMAS.grace })
      expect(NATAL_GAMES.map((g) => gameOpen(g, '2026-12-11'))).toEqual([false, false])
      expect(NATAL_GAMES.map((g) => gameOpen(g, '2026-12-12'))).toEqual([true, true])
      expect(NATAL_GAMES.map((g) => gameOpen(g, '2027-01-04'))).toEqual([true, true])
      expect(NATAL_GAMES.map((g) => gameOpen(g, '2027-01-05'))).toEqual([false, false])
      // The games of every day of the year are always there.
      for (const id of MINIGAME_IDS) if (!('days' in MINIGAMES[id])) expect(gameOpen(id, '2026-07-01'), id).toBe(true)
    })

    it('pay presents only on event days, never before nor in the grace', () => {
      for (const game of NATAL_GAMES) expect(MINIGAMES[game].presents, game).toMatchObject({ from: CHRISTMAS.from, to: CHRISTMAS.to })
      const solved = { score: iceScore(9, 9, 30) }
      expect(presentsFor('iceSlide', solved, '2026-12-12')).toBe(MINIGAMES.iceSlide.presents.perPlay)
      expect(presentsFor('iceSlide', { score: iceScore(19, 9, 30) }, '2026-12-12')).toBeLessThan(MINIGAMES.iceSlide.presents.perPlay)
      expect(presentsFor('iceSlide', solved, '2026-12-29')).toBe(0)
      expect(presentsFor('iceSlide', solved, '2026-12-11')).toBe(0)
      expect(presentsFor('delivery', { score: 1500 }, '2026-12-11')).toBe(0)
      expect(presentsFor('delivery', { score: 1500 }, '2026-12-12')).toBe(15)
      expect(presentsFor('delivery', { score: 6000 }, '2026-12-28')).toBe(MINIGAMES.delivery.presents.perPlay)
      expect(presentsFor('delivery', { score: 6000 }, '2026-12-29')).toBe(0)
      // No other game pays them, on any day.
      expect(presentsFor('fishing', { score: 500 }, '2026-12-20')).toBe(0)
      expect(presentsFor('fourInRow', { result: 'win', vs: 'human' }, '2026-12-20')).toBe(0)
    })

    it("cap the day's presents game by game", () => {
      const daily = MINIGAMES.delivery.presents.daily
      expect(presentsCapped('delivery', 25, 0)).toBe(25)
      expect(presentsCapped('delivery', 25, daily - 10)).toBe(10)
      expect(presentsCapped('delivery', 25, daily)).toBe(0)
      expect(presentsCapped('delivery', 25, daily + 40)).toBe(0)
      expect(presentsCapped('fishing', 25, 0)).toBe(0)
    })

    it('pay ₽ for a solve of the day, more at the minimum, and double in the Nevasca', () => {
      const atPar = coinsFor('iceSlide', { score: iceScore(9, 9, 30) }, 40_000)
      expect(atPar).toBe(MINIGAMES.iceSlide.pay.perPlay)
      expect(coinsFor('iceSlide', { score: iceScore(24, 9, 30) }, 40_000)).toBeLessThan(atPar!)
      expect(coinsFor('iceSlide', { score: iceScore(9, 9, 2) }, 3_000)).toBeNull()
      for (const game of NATAL_GAMES) {
        expect(REALM_EVENTS.blizzard.games as readonly string[]).toContain(game)
        expect(hourPay(game, Date.parse('2026-12-20T15:05:00Z'))).toBe(2)
        expect(hourPay(game, Date.parse('2026-12-20T16:05:00Z'))).toBe(1)
      }
    })

    it('refuse a Gelo Liso score whose seconds the game was too short for', () => {
      expect(scoreFits('iceSlide', { score: iceScore(9, 9, 20) }, 25_000)).toBe(true)
      expect(scoreFits('iceSlide', { score: iceScore(9, 9, 20) }, 12_000)).toBe(false)
      // Games with no check of their own always fit.
      expect(scoreFits('delivery', { score: 3000 }, 62_000)).toBe(true)
      expect(scoreFits('fourInRow', { result: 'win', vs: 'bot' }, 30_000)).toBe(true)
    })
  })
})
