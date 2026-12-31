import { fakeEra1Board } from './era1Fakes'
import type { Board, BoardPeriod, RunMode } from './game/ranking'

/** How many wins each period's made-up board holds: a day's is short, the season's full. */
const FIELD: Record<BoardPeriod, number> = { day: 6, week: 18, all: 60, era1: 0 }

/** The clock of the made-up win at place `n` (0 the best) in seconds, on whole ticks; two places share it, as ties do. */
const winAt = (n: number) => Math.round((912.4 + (n === 3 ? 2 : n) * 3.7 + n * n * 0.21) * 60) / 60

/**
 * A made-up fastest win board (`ps.winBoard('open')`), so it can be seen
 * without the API: the Era 1 fakes' trainers with a win each, the same shots
 * every time. The player's own line sits below the top on the season's.
 */
export const fakeWinBoard = (mode: RunMode, period: BoardPeriod): Board => {
  const board = fakeEra1Board(mode, 60)
  const field = FIELD[period]
  const now = Date.now()
  const win = (e: Board['entries'][number], rank: number) => ({ ...e, rank, time: winAt(rank - 1), outcome: 'victory' as const, at: new Date(now - rank * 1_800_000).toISOString() })
  return { entries: board.entries.slice(0, field).map((e, n) => win(e, n + 1)), me: period === 'all' && board.me ? win(board.me, 57) : null, total: field, by: 'win' }
}
