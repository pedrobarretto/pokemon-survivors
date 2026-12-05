import { snowDepth } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { arenaSnow } from '../render/valeSnow'
import { today } from './save'

/**
 * Natal 2026 in the Arena: on the winter days (the opening through the
 * grace) a match's map lies under snow, as deep as everywhere else that day
 * (`snowDepth`). Looks only (`render/valeSnow.ts`), each screen's own: the
 * shell asks its Brasília day on the missions' clock as a match starts and
 * the match keeps that snow to its end (no tile is baked again at midnight);
 * the simulation never hears of it.
 */

/** A depth the dev console holds whatever the day (`ps.arenaSnow`); null follows the day. */
let held: number | null = null

/** Sets the snow a match starting now is drawn under: today's, or the one held. */
export const dressArena = () => {
  arenaSnow.depth = held ?? snowDepth(brasiliaDay(today()))
}

/**
 * Dev: `ps.arenaSnow(0.5)` holds the Arena's snow at a depth (0 to 1, 0 none)
 * and lays it on the match running now; `ps.arenaSnow(null)` goes back to the
 * day's (`ps.natal`); `ps.arenaSnow()` prints what lies now.
 */
export const arenaSnowDev = (depth?: number | null) => {
  if (depth !== undefined) {
    held = depth === null ? null : Math.max(0, Math.min(1, depth))
    dressArena()
  }
  const day = brasiliaDay(today())
  return { depth: arenaSnow.depth, held, day, today: snowDepth(day) }
}
