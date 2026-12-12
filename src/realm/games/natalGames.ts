import { NATAL_GAMES, gameOpen, type MinigameId } from '../../data/minigames'
import { playSfx } from '../../engine/audio'
import { addPresents } from '../../game/christmasSave'
import { brasiliaDay, type DayKey } from '../../game/day'
import { gameClock, natalGamesWords } from '../../i18n/natal/minigames'
import { presentIconUrl } from '../../natalIcons'
import { h } from '../../ui/dom'
import { today, updateSave } from '../../ui/save'
import { iceResult } from './iceSlide.rules'
import './natalGames.css'

/**
 * What Natal 2026's two solo mini games share on the device (Gelo Liso,
 * `iceSlide.ts`, and Entrega Expressa, `delivery.ts`): the Brasília day they
 * play on, which of them the winter stall offers that day and the presents a
 * claim paid. The day is the missions' clock's (`ps.natal(day)` moves it), or
 * the one the dev console holds here.
 */

/** Dev: `autopilot` has the games play themselves (`ps.iceSlide('auto')`, `ps.delivery('auto')`), for clips and long checks. */
export const natalGamesDev = { autopilot: false }

let heldDay: DayKey | null = null

/** Dev: holds the day the games play on (`ps.iceSlide('2026-12-20')`); null follows the clock. */
export const holdNatalGamesDay = (day: DayKey | null) => void (heldDay = day)

/** The Brasília day the games play on now. */
export const natalGamesDay = (): DayKey => heldDay ?? brasiliaDay(today())

/** The games the winter stall offers on `day`, in its order: none outside their days (`MINIGAMES[id].days`: both from the event's opening through the grace). */
export const stallGames = (day: DayKey): MinigameId[] => NATAL_GAMES.filter((g) => gameOpen(g, day))

/**
 * Banks the presents a claim paid (`GameClaimed.presents`, decided by the API
 * under the game's daily cap) into the save, the way a run's are
 * (`addPresents`), and answers the end sheet's line for them; null when it
 * paid none.
 */
export const landPresents = (presents: number | undefined): HTMLElement | null => {
  if (!presents || presents <= 0) return null
  updateSave((save) => addPresents(save, presents))
  playSfx('giftPickup', 60)
  return h('p', { class: 'minigame-trophy minigame-presents' }, h('img', { src: presentIconUrl(), alt: '', width: 20, height: 20 }), natalGamesWords().presents(presents))
}

/**
 * A line's score as the Placar says it, for a game whose score isn't a count
 * of points: Gelo Liso's packs the moves over the day's minimum and the time
 * (`iceScore`). Null for every other game (the board's own words).
 */
export const natalBoardScore = (game: MinigameId, score: number): string | null => {
  if (game !== 'iceSlide') return null
  const { over, secs } = iceResult(score)
  const w = natalGamesWords().ice
  return over <= 0 ? w.boardPar(gameClock(secs)) : w.boardOver(over, gameClock(secs))
}
