import { MINIGAMES, NATAL_GAMES, presentsFor } from '../../data/minigames'
import { hourAt } from '../../data/realmEvents'
import { isDayKey } from '../../game/day'
import { today } from '../../ui/save'
import { fakeClaims } from '../api'
import { cellAt, icePuzzle, iceSolution } from './iceSlide.rules'
import { holdNatalGamesDay, natalGamesDay, natalGamesDev, stallGames } from './natalGames'

/**
 * Dev: `ps.natalGames(...)`, Natal 2026's solo mini games at the winter stall
 * (`ps.minigame('iceSlide')` and `ps.minigame('delivery')` open them, on the
 * missions' clock's day: `ps.natal('2026-12-20')` moves it).
 *
 * - `ps.natalGames()` prints where they stand: the day they play on, the
 *   games the stall offers, the day's puzzle and what each pays.
 * - `('day', '2026-12-20')` holds the day the games play on (the stall as the
 *   Realm next opens, the puzzle, the faked claims' presents) whatever the
 *   clock says; `('day', null)` follows the clock again.
 * - `('puzzle', '2026-12-25')` prints any day's puzzle (its grid, its minimum
 *   and a shortest way out) without holding it; today's without a day.
 * - `('auto', true)` has the games play themselves (Gelo Liso takes the
 *   shortest way, Entrega Expressa lets go on time): for clips and long
 *   checks; `('auto', false)` gives them back.
 *
 * The stall on the trail: `ps.realm('local')`, `ps.realm('room', 'trail')`
 * and `ps.realm('walk', '414,422')` stand the trainer before its counter.
 */
export const natalGamesTools = (what?: 'day' | 'puzzle' | 'auto', value?: string | boolean | null) => {
  if (what === 'day') {
    const day = typeof value === 'string' && isDayKey(value) ? value : null
    holdNatalGamesDay(day)
    fakeClaims.day = day
  }
  if (what === 'auto') natalGamesDev.autopilot = value !== false
  const day = what === 'puzzle' && typeof value === 'string' && isDayKey(value) ? value : natalGamesDay()
  const puzzle = icePuzzle(day)
  const grid = Array.from({ length: puzzle.h }, (_, y) =>
    Array.from({ length: puzzle.w }, (_, x) => (puzzle.start.x === x && puzzle.start.y === y ? 'S' : { ice: '.', snow: 'o', rock: '#', exit: 'E' }[cellAt(puzzle, x, y)])).join(''),
  )
  const solution = iceSolution(puzzle) ?? []
  if (what === undefined || what === 'puzzle') console.log(`Gelo Liso ${day}: ${puzzle.par} moves\n${grid.join('\n')}\n${solution.join(' ')}`)
  return {
    day: natalGamesDay(),
    stall: stallGames(natalGamesDay()),
    blizzard: hourAt(today().getTime())?.kind === 'blizzard',
    autopilot: natalGamesDev.autopilot,
    puzzle: { day, par: puzzle.par, solution, grid },
    pays: Object.fromEntries(NATAL_GAMES.map((g) => [g, { coins: MINIGAMES[g].pay, presents: MINIGAMES[g].presents, presentsToday: presentsFor(g, { score: MINIGAMES[g].maxScore }, natalGamesDay()) > 0 }])),
  }
}
