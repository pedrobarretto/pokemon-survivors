import { neverEvolves } from '../data/evolutions'
import { PLAYABLE } from '../data/hatchlings'
import { legendSignature } from '../data/legends'
import type { MoveId } from './moves'
import type { Game, Offer, Player } from './types'

/**
 * The Move Deleter (Apagador de golpes): from 10:00 of the run clock, a
 * level-up screen lets the player spend an Esquecer charge to erase a move
 * they hold, freeing its slot. Pure rules here; the step itself is
 * `eraseMove` in `game.ts`, recorded as an `erase` replay event and tick entry.
 */
export const DELETER = {
  /** Run seconds (`Game.time`) from which a level-up offers it: 10:00. */
  from: 600,
} as const

/**
 * Why the move at `index` can't be erased: `fixed` is the species' own move,
 * the one it starts with when that one never evolves (a family's kit or a
 * legend's signature: their mechanics hang on it), and `last` the only move
 * left. Null when it can go.
 */
export const eraseLock = (p: Pick<Player, 'moves' | 'starter'>, index: number): 'fixed' | 'last' | null => {
  const move = p.moves[index]
  if (!move) return 'last'
  if (isFixedMove(p.starter, move.id)) return 'fixed'
  return p.moves.length <= 1 ? 'last' : null
}

/** The species' own move: its signature when that one never evolves, or a legend's signature. */
export const isFixedMove = (starter: Player['starter'], id: MoveId) => {
  const signature = PLAYABLE[starter].signature
  return id === legendSignature(starter) || (id === signature && neverEvolves(id))
}

/**
 * Whether a player's level-up screen offers the Move Deleter now: past
 * `DELETER.from`, on a regular level-up (not a fork's two branches), outside
 * the Dojo and the Arena. Charges aren't asked: without one it shows, off.
 */
export const deleterShown = (g: Pick<Game, 'time' | 'training'>, p: Pick<Player, 'offers' | 'versus' | 'gone'>) =>
  g.time >= DELETER.from && g.training === null && p.versus === undefined && !p.gone && !p.offers.some((o) => o.kind === 'branch')

/**
 * Whether a level-up card is about a move that was just erased: its upgrade,
 * its fork's branch, its evolution or a duo fusion spending it. Such a card
 * can't stand anymore, so its slot is drawn again (`eraseMove`).
 */
export const offerSpends = (offer: Offer, id: MoveId) =>
  offer.kind === 'move' || offer.kind === 'branch' ? offer.id === id
  : offer.kind === 'evolution' ? offer.from === id
  : offer.kind === 'duo' ? offer.from.includes(id)
  : false
