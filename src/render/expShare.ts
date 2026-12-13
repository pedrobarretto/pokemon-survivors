import { localPlayer } from '../game/players'
import type { Game, Pickup } from '../game/types'

/**
 * Whether `p` is an Exp. Share lying on the ground for this screen's player to take: not yet pulled in, and
 * anyone's or theirs in co-op. The minimap (`render/minimap.ts`) and the edge arrow (`drawShareMarkers` in
 * `render/mapEvents.ts`) show only these, so the marker goes the moment it's taken: late in a run it's easy
 * to lose in the crowd. Presentation only: the simulation never reads it.
 */
export const shareToFind = (g: Game, p: Pickup) =>
  p.kind === 'consumable' && p.item === 'expShare' && !p.attracted && (p.owner === undefined || p.owner === localPlayer(g).slot)
