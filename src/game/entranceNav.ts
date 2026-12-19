import type { Ellipse } from '../data/terrain'

/**
 * Steering past a place's entrance on the open map (`placeEntrance.ts`): its
 * pieces stand close together (the cave's rocky hill, the graveyard's gate and
 * fence, the Underground's boulder between two rocks), with notches and gaps
 * between them a walker pressed against them can't slide out of, and the
 * player waits at its door, right against them, to step in. So a walker whose
 * way to its target runs into the entrance goes round it instead, along a ring
 * just clear of all its pieces, the shorter way, until it sees the target, as
 * `dungeonNav` leads walkers through the cave's corridors. Pure.
 */

/** The ring round an entrance: its center and the reach of its farthest piece from it, px. */
export type EntranceRing = { x: number; y: number; reach: number; feet: readonly Ellipse[] }

/** Px a walker keeps between itself and the ring, and how far out of the ring it starts looking for the entrance in its way. */
export const ENTRANCE_NAV = { gap: 4, notice: 48 } as const

/** The ring round an entrance's feet: centered on the box they fill, reaching as far as the farthest of them. */
export const entranceRing = (feet: readonly Ellipse[]): EntranceRing | null => {
  if (feet.length === 0) return null
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const e of feet) {
    x0 = Math.min(x0, e.x - e.rx)
    y0 = Math.min(y0, e.y - e.ry)
    x1 = Math.max(x1, e.x + e.rx)
    y1 = Math.max(y1, e.y + e.ry)
  }
  const x = (x0 + x1) / 2
  const y = (y0 + y1) / 2
  let reach = 0
  for (const e of feet) reach = Math.max(reach, Math.sqrt((e.x - x) * (e.x - x) + (e.y - y) * (e.y - y)) + Math.max(e.rx, e.ry))
  return { x, y, reach, feet }
}

/** Whether the segment from (ax, ay) to (bx, by) crosses ellipse `e` grown by `r`. */
const crosses = (e: Ellipse, r: number, ax: number, ay: number, bx: number, by: number) => {
  // In the ellipse's own space it's a unit circle: the segment's nearest point to its center.
  const sx = 1 / (e.rx + r)
  const sy = 1 / (e.ry + r)
  const px = (ax - e.x) * sx
  const py = (ay - e.y) * sy
  const dx = (bx - ax) * sx
  const dy = (by - ay) * sy
  const len = dx * dx + dy * dy
  const t = len > 0 ? Math.max(0, Math.min(1, -(px * dx + py * dy) / len)) : 0
  const cx = px + dx * t
  const cy = py + dy * t
  return cx * cx + cy * cy < 1
}

/**
 * Where a walker of foot `r` at (x, y) heading for (tx, ty) should go instead,
 * written into `out` (a spot a step along the ring), or false when nothing of
 * the entrance stands in its way (or it's too far off to care).
 */
export const roundEntrance = (ring: EntranceRing, r: number, x: number, y: number, tx: number, ty: number, out: { x: number; y: number }) => {
  const ox = x - ring.x
  const oy = y - ring.y
  const d = Math.sqrt(ox * ox + oy * oy)
  const orbit = ring.reach + r + ENTRANCE_NAV.gap
  if (d > orbit + ENTRANCE_NAV.notice || d === 0) return false
  let blocked = false
  for (const e of ring.feet) if ((blocked = crosses(e, r, x, y, tx, ty))) break
  if (!blocked) return false
  // Round the ring the shorter way toward the target, by which side of the line from the center to the target the walker is on.
  const side = ox * (ty - ring.y) - oy * (tx - ring.x)
  const turn = side > 0 || (side === 0 && ox >= 0) ? 1 : -1
  const ux = ox / d
  const uy = oy / d
  // Along the ring, leaning out to it from inside and in to it from outside.
  const lean = Math.max(-1, Math.min(1, (orbit - d) / ENTRANCE_NAV.notice))
  out.x = x + (-uy * turn + ux * lean) * 32
  out.y = y + (ux * turn + uy * lean) * 32
  return true
}
