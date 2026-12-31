import { MOD, hasMod } from './mods'
import { MOVES, moveStats, type MoveDef, type MoveId } from './moves'
import { BASE_STATS } from './stats'
import type { DamageSource, OwnedMove, Player } from './types'

/**
 * A move that evolves or fuses into a duo keeps its heal on hit (WAV-39): the
 * new move's hits heal the greatest share among what it came from (the old
 * move's own drain, its fork's Drain mod, or what it had inherited in turn),
 * never summed, and never below the new move's own (`damageEnemy` takes the
 * greater of the hitbox's and the inherited share). It heals through the new
 * move's own drain budget (`drainHeal`), so the per-move cap and the
 * difficulty's healing (Nightmare halves) apply as to any drain. Nothing else
 * the old move had carries over. Pure; `OwnedMove.drain` holds the share.
 */

type Slot = Pick<OwnedMove, 'id' | 'level' | 'path' | 'drain'>

/** The share a move's hits heal at its level and forks: its own drain, its Drain mod's or what it inherited, the greatest (0: none). */
export const healOf = (m: Slot) => {
  const def: MoveDef = MOVES[m.id]
  const s = moveStats(m.id, m.level, BASE_STATS, m.path ?? 0)
  const own = typeof def.drain === 'function' ? def.drain(s) : (def.drain ?? 0)
  const mod = hasMod(s.mods, 'drain') ? MOD.drain.share : 0
  return Math.max(own, mod, m.drain ?? 0)
}

/** The heal an evolution or a duo made from `from` inherits: the greatest of theirs, not their sum (0: none). */
export const inheritedHeal = (from: readonly Slot[]) => from.reduce((best, m) => Math.max(best, healOf(m)), 0)

/** Sets (or clears) the inherited heal on a slot that just became a new move, keeping the field absent when there is none. */
export const inherit = (slot: OwnedMove, share: number) => {
  if (share > 0) slot.drain = share
  else delete slot.drain
}

/** The inherited heal of `p`'s move behind a hitbox (`source`): 0 for the special, abilities and moves that inherited nothing. */
export const inheritedDrain = (p: Pick<Player, 'moves'>, source: DamageSource) => {
  if (source === 'special' || source === 'ability' || source === 'item') return 0
  for (const m of p.moves) if (m.id === source) return m.drain ?? 0
  return 0
}

/** The inherited heal a card shows for `id`: the share when it beats the move's own at that level and path, else 0. */
export const shownInherited = (id: MoveId, level: number, path: number, share: number) =>
  share > healOf({ id, level, path }) ? share : 0

/**
 * The heal on hit a duo `to` made from the pair `from` of `moves` will have
 * (WAV-302: the pair picker shows it per row): what `fuseMoves` gives its slot
 * (`inheritedHeal` of the two) or the duo's own at Lv 1, the greater, as
 * `damageEnemy` reads them. 0: it won't heal.
 */
export const fusedHeal = (moves: readonly Slot[], from: readonly [MoveId, MoveId], to: MoveId) => {
  const pair = moves.filter((m) => m.id === from[0] || m.id === from[1])
  return Math.max(inheritedHeal(pair), healOf({ id: to, level: 1, path: 0 }))
}
