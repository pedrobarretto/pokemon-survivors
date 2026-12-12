import { fakeEra1Board } from './era1Fakes'
import type { Board, RunMode } from './game/ranking'

/**
 * A made-up board for Natal 2026's snowflake seal (`ps.snow('board')`): the
 * Era 1 fakes' trainers with runs of this week, every supporter among them
 * sealed but one (a new one-time donor), and one sealed with no heart (a
 * pledge that ended keeps the seal).
 */
export const fakeSnowBoard = (mode: RunMode): Board => {
  const board = fakeEra1Board(mode, 14)
  const now = Date.now()
  const entries = board.entries.map((e, n) => ({
    ...e,
    at: new Date(now - (n + 1) * 5_400_000).toISOString(),
    // Before the Noite das Bruxas' last day they'd wear its jack-o'-lantern heart: these became supporters after it.
    supporterSince: e.supporter ? '2026-11-20T12:00:00Z' : null,
    snow: e.handle === 'ozzy99' ? false : e.supporter != null || e.handle === 'lucy.b',
  }))
  return { ...board, entries }
}
