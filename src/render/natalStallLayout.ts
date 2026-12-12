import type { Shape, Spot } from '../data/realmMap'
import type { Host } from './realmLayout'
import { STALL_LOT } from './realmNatalLayout'

/**
 * Natal 2026's winter stall on the Poké Realm's trail, where the event's solo
 * mini games are played (Gelo Liso, Entrega Expressa): where it stands on the
 * lot the town's winter keeps free for it (`STALL_LOT`), as plain data
 * (`render/natalStall.ts` draws it; `natalStallLayout.test.ts` holds it to
 * the room). World px. Client art and the walker's own ground, like the
 * decoration: it's in neither `REALM_ROOMS` nor `TOWN_LAYOUT`, so the relays
 * never hear of it and the room's own spots keep their indices.
 */

const mid = STALL_LOT.x + STALL_LOT.w / 2

export const NATAL_STALL = {
  /** The booth's doorstep: the bottom middle of its picture. */
  at: { x: mid, y: 412 },
  /**
   * What it keeps walkers off: the booth and the ground its picture hides
   * behind it (the roof stands 84 px over the doorstep: a trainer behind the
   * walls alone was drawn under it whole, only its name showing), and its keeper.
   */
  solids: [
    { kind: 'rect', x: mid - 42, y: STALL_LOT.y, w: 84, h: 412 - STALL_LOT.y },
    { kind: 'oval', x: mid + 38, y: 428, rx: 6, ry: 3 },
  ],
  /** Where a trainer stands to play: before the counter's west half (the skates' side), facing it, clear of the lawn's bush to the south. */
  spot: { at: { x: mid - 22, y: 422 }, reach: 24, face: 4 },
  /** The stall's keeper: Cubchoo, by the counter's east end under the lantern, looking at whoever comes up the lawn. */
  keeper: { dex: 613, x: mid + 38, y: 430, facing: 7 },
} as const satisfies { at: { x: number; y: number }; solids: readonly Shape[]; spot: Pick<Spot, 'at' | 'reach' | 'face'>; keeper: Host }
