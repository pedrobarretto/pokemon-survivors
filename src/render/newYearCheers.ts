import { blitCentered } from '../engine/pixelart'
import { EMOTES } from './art'
import { createMove, partyMove, type Party, type PartyEmote, type PartyMove } from './newYearShow'

/**
 * New Year's party in the Poké Realm: the shell sets `town` each frame (the
 * party while the room is out under the fireworks, null otherwise), whoever
 * draws a trainer or a Pokémon of the town asks `cheerOf` for its hop and its
 * spin, and the emotes wait for `drawCheers`, over the night and the shells.
 */

export const cheers: { town: Party | null } = { town: null }

const move = createMove()
type Bubble = { x: number; y: number; emote: PartyEmote }
/** The frame's bubbles, reused. */
const bubbles: Bubble[] = []
let waiting = 0

/** What Pokémon `id` does now, the same object each time; null when there's no party. */
export const cheerOf = (id: number): PartyMove | null => cheers.town && partyMove(id, cheers.town, move)

/** Leaves a bubble for `drawCheers`: over a head at (x, y), screen px. */
export const leaveCheer = (emote: PartyEmote, x: number, y: number) => {
  const b = bubbles[waiting]
  if (b) Object.assign(b, { x, y, emote })
  else bubbles.push({ x, y, emote })
  waiting++
}

/** Draws the frame's bubbles and lets go of them. */
export const drawCheers = (ctx: CanvasRenderingContext2D) => {
  for (let i = 0; i < waiting; i++) blitCentered(ctx, EMOTES()[bubbles[i]!.emote], bubbles[i]!.x, bubbles[i]!.y - 8)
  waiting = 0
}
