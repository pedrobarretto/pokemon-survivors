import { describe, expect, it } from 'vitest'
import { REALM_ROOMS, type Point, type Shape, type Spot } from '../data/realmMap'
import { NATAL_STALL } from './natalStallLayout'
import { TOWN_LAYOUT } from './realmLayout'
import { NATAL_LAYOUT, STALL_LOT } from './realmNatalLayout'

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

/** How far (px) a shape's edge lies from a point, about: 0 inside it. */
const reach = (s: Shape, p: Point) => (s.kind === 'rect' ? Math.hypot(Math.max(s.x - p.x, 0, p.x - (s.x + s.w)), Math.max(s.y - p.y, 0, p.y - (s.y + s.h))) : Math.max(0, Math.hypot(p.x - s.x, p.y - s.y) - Math.max(s.rx, s.ry)))

const trail = REALM_ROOMS.trail

/** The trail as it stands on an event day: its own solids, the winter decoration's and the stall's. */
const solids: readonly Shape[] = [...trail.solid, ...NATAL_LAYOUT.trail.solids, ...NATAL_STALL.solids]
const blocked = (x: number, y: number) => solids.some((s) => inShape(s, x, y))

const STEP = 4

/** Whether a trainer walking from the room's spawn gets within `within` px of `p`. */
const walks = (() => {
  const cols = Math.floor(trail.w / STEP)
  const rows = Math.floor(trail.h / STEP)
  const seen = new Uint8Array(cols * rows)
  const queue: (readonly [number, number])[] = [[Math.round(trail.spawn.x / STEP), Math.round(trail.spawn.y / STEP)]]
  seen[queue[0]![1] * cols + queue[0]![0]] = 1
  while (queue.length) {
    const [cx, cy] = queue.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[ny * cols + nx] || blocked(nx * STEP, ny * STEP)) continue
      seen[ny * cols + nx] = 1
      queue.push([nx, ny])
    }
  }
  return (p: Point, within: number) => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (seen[y * cols + x] && Math.hypot(x * STEP - p.x, y * STEP - p.y) <= within) return true
    return false
  }
})()

describe("Natal's winter stall on the trail", () => {
  it('stands inside the lot the decoration keeps free for it', () => {
    const { x, y, w, h } = STALL_LOT
    for (const s of NATAL_STALL.solids) {
      const box = s.kind === 'rect' ? s : { x: s.x - s.rx, y: s.y - s.ry, w: s.rx * 2, h: s.ry * 2 }
      expect(box.x).toBeGreaterThanOrEqual(x)
      expect(box.y).toBeGreaterThanOrEqual(y)
      expect(box.x + box.w).toBeLessThanOrEqual(x + w)
      expect(box.y + box.h).toBeLessThanOrEqual(y + h)
    }
    for (const p of [NATAL_STALL.at, NATAL_STALL.spot.at, NATAL_STALL.keeper]) {
      expect(p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h, `${p.x},${p.y}`).toBe(true)
    }
    // Nothing of the town's own stands on it.
    for (const p of TOWN_LAYOUT.trail.props) expect(p.x > x && p.x < x + w && p.y > y && p.y < y + h, `${p.art} at ${p.x},${p.y}`).toBe(false)
  })

  it('leaves every door and spot of the trail within a walk, its own counter too', () => {
    for (const d of trail.doors) expect(walks({ x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }, Math.max(d.at.w, d.at.h)), `door to ${d.to}`).toBe(true)
    for (const s of trail.spots) expect(walks(s.at, s.reach), `${s.kind} at ${s.at.x},${s.at.y}`).toBe(true)
    expect(blocked(NATAL_STALL.spot.at.x, NATAL_STALL.spot.at.y)).toBe(false)
    // A trainer gets right up to the counter, not only within the spot's reach.
    expect(walks(NATAL_STALL.spot.at, 4)).toBe(true)
  })

  it('stands by no spot, seat or door of the trail', () => {
    for (const s of NATAL_STALL.solids) {
      for (const d of trail.doors) expect(reach(s, { x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 })).toBeGreaterThan(24)
      for (const spot of trail.spots as readonly Spot[]) {
        expect(reach(s, spot.at), `${spot.kind} at ${spot.at.x},${spot.at.y}`).toBeGreaterThan(12)
        for (const seat of spot.seats ?? []) expect(reach(s, seat), 'a seat').toBeGreaterThan(12)
      }
    }
    // Its own spot is no other spot's: the nearest prompt is never a toss-up.
    for (const spot of trail.spots) expect(Math.hypot(spot.at.x - NATAL_STALL.spot.at.x, spot.at.y - NATAL_STALL.spot.at.y), spot.kind).toBeGreaterThan(spot.reach + NATAL_STALL.spot.reach)
  })

  it('keeps walkers off its keeper', () => {
    const { x, y } = NATAL_STALL.keeper
    expect([0, 3, 6].some((up) => NATAL_STALL.solids.some((s) => inShape(s, x, y - up)))).toBe(true)
  })
})
