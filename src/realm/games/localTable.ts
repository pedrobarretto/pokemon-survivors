import { turnMsOf, type TableGame, type TableMatch, type TableView } from '../../net/realmTables'
import type { TableSource } from './frame'

/** How long the bot thinks before its move (ms): long enough to read the board. */
const BOT_THINK_MS = 700

/** Dev only (`ps.minigame(id, 'auto')`): the bot plays the player's seat too, for clips and long checks. */
export const localTableDev = { autopilot: false }

/** A seed from a number, mixed (the rules' randomness comes only from seeds). */
const mix = (n: number) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  x ^= x >>> 13
  return Math.imul(x, 0xc2b2ae35) >>> 0
}

/**
 * A table on this device: the player in seat 0 against the game's bot in
 * the others, through the same rules the relay runs (`TableGame`). The
 * player's avatar id is `you` (seat 0), the bots' are negative. A match
 * starts at once; after it, `ready` starts the next (the bot is always
 * ready). Its clock is the frame's `now` (ms), so it needs no timers.
 *
 * At an open table (`TableGame.open`) the bots think `open.botMs`, and a
 * player whose clock runs out gets the bot's move instead of forfeiting.
 * Where every seat moves at once (`open.together`) the clock is the round's,
 * and each bot locks in `stagger` ms after the one before, as on the relay.
 */
export const localTable = (id: string, gameId: string, game: TableGame, you: number, seed: number): TableSource => {
  const seats = Array.from({ length: game.seats }, (_, i) => (i === 0 ? you : -i))
  let round = 0
  let match: TableMatch = game.start(mix(seed))
  let waitingSince = 0
  let botAt: number | null = null
  let now = 0
  const think = game.open?.botMs ?? BOT_THINK_MS
  const together = game.open?.together ?? null
  /** Where every seat moves at once: the seats awaited as of the last frame (a new one among them starts the round's clock). */
  let awaited: readonly number[] = []
  const turnMs = turnMsOf(game)
  const view = (): TableView => {
    const result = match.result()
    const pending = match.pending()
    return {
      id,
      game: gameId,
      seats,
      phase: result ? 'over' : 'playing',
      view: match.view(0),
      pending,
      leftMs: pending.length > 0 ? Math.max(0, turnMs - (now - waitingSince)) : null,
      result,
      ready: result ? seats.slice(1) : [],
    }
  }
  let current: TableView | null = null
  const refresh = () => {
    current = view()
  }
  return {
    vs: 'bot',
    table: () => current,
    seat: () => 0,
    play: (move) => {
      if (match.play(0, move)) {
        if (!together) waitingSince = now
        refresh()
      }
    },
    ready: () => {
      if (!match.result()) return
      round++
      match = game.start(mix(seed + round))
      waitingSince = now
      awaited = []
      refresh()
    },
    frame: (at) => {
      if (now === 0) waitingSince = at
      now = at
      if (together) {
        const pending = match.pending()
        // A round starts when a seat that had moved is awaited again.
        if (pending.some((s) => !awaited.includes(s))) waitingSince = now
        awaited = pending
        const waited = now - waitingSince
        for (const s of pending) {
          const bot = s !== 0 || localTableDev.autopilot
          const due = bot ? think + (s === 0 ? 0 : s - 1) * together.stagger : turnMs
          if (waited >= due) match.play(s, match.bot(s, mix(seed + round * 997 + s * 131 + Math.floor(now))))
        }
        return refresh()
      }
      const pending = match.pending()
      const bot = pending.find((s) => s !== 0 || localTableDev.autopilot)
      if (bot === undefined) botAt = null
      else if (botAt === null) botAt = now + think
      else if (now >= botAt) {
        botAt = null
        if (match.play(bot, match.bot(bot, mix(seed + round * 997 + Math.floor(now))))) waitingSince = now
      }
      if (pending.includes(0) && now - waitingSince > turnMs) {
        if (!game.open) match.forfeit(0)
        else if (match.play(0, match.bot(0, mix(seed + round * 991 + Math.floor(now))))) waitingSince = now
      }
      refresh()
    },
    leave: () => {},
  }
}
