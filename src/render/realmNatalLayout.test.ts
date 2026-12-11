import { describe, expect, it } from 'vitest'
import { REALM_ROOMS, TOWN_ROOMS, type Point, type Shape, type Spot, type TownRoomId } from '../data/realmMap'
import { NATAL_SLEIGH, NATAL_SNOM, NATAL_TREE } from '../data/realmNatal'
import { NATAL_SITE } from './natalSite'
import { TOWN_LAYOUT } from './realmLayout'
import { NATAL_LAYOUT, STALL_LOT, TREE_GUARD, type NatalRoom } from './realmNatalLayout'

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

const layoutOf = (room: TownRoomId): NatalRoom => NATAL_LAYOUT[room]

/** The room's own solids and the decoration's. */
const solidsOf = (room: TownRoomId) => [...REALM_ROOMS[room].solid, ...layoutOf(room).solids]

const blocked = (room: TownRoomId, x: number, y: number) => solidsOf(room).some((s) => inShape(s, x, y))

const STEP = 4

/** Every grid point a trainer reaches from the room's spawn with the decoration standing. */
const reachable = (room: TownRoomId) => {
  const { w, h, spawn } = REALM_ROOMS[room]
  const cols = Math.floor(w / STEP)
  const rows = Math.floor(h / STEP)
  const seen = new Uint8Array(cols * rows)
  const queue: (readonly [number, number])[] = [[Math.round(spawn.x / STEP), Math.round(spawn.y / STEP)]]
  seen[queue[0]![1] * cols + queue[0]![0]] = 1
  while (queue.length) {
    const [cx, cy] = queue.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[ny * cols + nx] || blocked(room, nx * STEP, ny * STEP)) continue
      seen[ny * cols + nx] = 1
      queue.push([nx, ny])
    }
  }
  return (p: Point, within: number) => {
    for (let y = Math.max(0, Math.floor((p.y - within) / STEP)); y <= Math.min(rows - 1, Math.ceil((p.y + within) / STEP)); y++)
      for (let x = Math.max(0, Math.floor((p.x - within) / STEP)); x <= Math.min(cols - 1, Math.ceil((p.x + within) / STEP)); x++)
        if (seen[y * cols + x] && Math.hypot(x * STEP - p.x, y * STEP - p.y) <= within) return true
    return false
  }
}

/** How far (px) a shape's edge lies from a point, about: 0 inside it. */
const reach = (s: Shape, p: Point) => (s.kind === 'rect' ? Math.hypot(Math.max(s.x - p.x, 0, p.x - (s.x + s.w)), Math.max(s.y - p.y, 0, p.y - (s.y + s.h))) : Math.max(0, Math.hypot(p.x - s.x, p.y - s.y) - Math.max(s.rx, s.ry)))

describe("Natal's decoration in the town", () => {
  it.each(TOWN_ROOMS)('%s: with it standing, a trainer still walks from the spawn to every door and spot', (room) => {
    const r = REALM_ROOMS[room]
    const walks = reachable(room)
    expect(blocked(room, r.spawn.x, r.spawn.y)).toBe(false)
    for (const d of r.doors) expect(walks({ x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }, Math.max(d.at.w, d.at.h)), `door to ${d.to}`).toBe(true)
    for (const s of r.spots) {
      expect(blocked(room, s.at.x, s.at.y), `${s.kind} at ${s.at.x},${s.at.y}`).toBe(false)
      expect(walks(s.at, s.reach), `${s.kind} at ${s.at.x},${s.at.y}`).toBe(true)
    }
    for (const d of TOWN_ROOMS.flatMap((from) => REALM_ROOMS[from].doors.filter((door) => door.to === room))) expect(blocked(room, d.spawn.x, d.spawn.y), 'a landing').toBe(false)
  })

  it.each(TOWN_ROOMS)('%s: nothing of it stands by a door, a spot, a seat or the spawn', (room) => {
    const r = REALM_ROOMS[room]
    for (const s of layoutOf(room).solids) {
      for (const d of r.doors) expect(reach(s, { x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }), `door to ${d.to}`).toBeGreaterThan(24)
      for (const spot of r.spots) {
        expect(reach(s, spot.at), `${spot.kind} at ${spot.at.x},${spot.at.y}`).toBeGreaterThan(12)
        for (const seat of (spot as Spot).seats ?? []) expect(reach(s, seat), 'a seat').toBeGreaterThan(12)
      }
      expect(reach(s, r.spawn)).toBeGreaterThan(24)
    }
  })

  it.each(TOWN_ROOMS)('%s: every piece that stands keeps walkers off its feet, on ground the room left free', (room) => {
    const { props, figures, solids } = layoutOf(room)
    const own = (x: number, y: number) => solids.some((s) => [0, 3, 6].some((up) => inShape(s, x, y - up)))
    // A piece indoors may stand where the room already keeps walkers off (a corner).
    const kept = (x: number, y: number) => own(x, y) || REALM_ROOMS[room].solid.some((s) => [0, 3, 6].some((up) => inShape(s, x, y - up)))
    for (const p of props) expect(kept(p.x, p.y), `${p.pic} at ${p.x},${p.y}`).toBe(true)
    for (const f of figures) expect(kept(f.x, f.y), `#${f.dex} at ${f.x},${f.y}`).toBe(true)
    // Outdoors nothing of it overlaps a piece of the town's own (indoors `realmNatalRooms.test.ts` holds it, the café's tree standing over a corner's potted one).
    if (!TOWN_LAYOUT[room].indoor) for (const s of solids) for (const t of TOWN_LAYOUT[room].props) expect(inShape(s, t.x, t.y - 2), `${t.art} at ${t.x},${t.y}`).toBe(false)
  })

  it('leaves the chalet its lot and its forecourt on the plaza', () => {
    const lot = { x: 140, y: 60, w: 126, h: 110 }
    for (const s of NATAL_SITE.solids) expect(s.x >= lot.x && s.x + s.w <= lot.x + lot.w && s.y >= lot.y && s.y + s.h <= lot.y + lot.h).toBe(true)
    const inLot = (x: number, y: number) => x >= lot.x && x <= lot.x + lot.w && y >= lot.y && y <= lot.y + lot.h
    const { props, figures, strands, solids } = layoutOf('plaza')
    for (const p of [...props, ...figures]) expect(inLot(p.x, p.y), `at ${p.x},${p.y}`).toBe(false)
    for (const s of solids) expect(reach(s, { x: lot.x + lot.w / 2, y: lot.y + lot.h / 2 })).toBeGreaterThan(70)
    for (const s of strands) expect(inLot(s.from.x, s.from.y) || (s.to !== 'tree' && inLot(s.to.x, s.to.y))).toBe(false)
  })

  it('keeps the trail a lot free for the mini games\' stall, on ground a trainer walks to', () => {
    const { props, figures, solids } = layoutOf('trail')
    const inLot = (x: number, y: number) => x >= STALL_LOT.x - 8 && x <= STALL_LOT.x + STALL_LOT.w + 8 && y >= STALL_LOT.y - 8 && y <= STALL_LOT.y + STALL_LOT.h + 8
    for (const p of [...props, ...figures]) expect(inLot(p.x, p.y)).toBe(false)
    for (const s of solids) expect(inLot(s.x, s.y)).toBe(false)
    // The room itself keeps it clear too, and it's reached from the spawn.
    for (let y = STALL_LOT.y; y <= STALL_LOT.y + STALL_LOT.h; y += 4) for (let x = STALL_LOT.x; x <= STALL_LOT.x + STALL_LOT.w; x += 4) expect(blocked('trail', x, y), `${x},${y}`).toBe(false)
    expect(reachable('trail')({ x: STALL_LOT.x + STALL_LOT.w / 2, y: STALL_LOT.y + STALL_LOT.h + 6 }, 8)).toBe(true)
  })

  it('stands where the relay looks: the guard by the tree, the sleigh, Snom on the trail', () => {
    expect(Math.hypot(TREE_GUARD.x - NATAL_TREE.spot.at.x, TREE_GUARD.y - NATAL_TREE.spot.at.y)).toBeLessThan(60)
    const team = layoutOf('plaza').props.find((p) => p.pic === 'team')!
    expect(Math.hypot(team.x + 18 - NATAL_SLEIGH.at.x, team.y - NATAL_SLEIGH.at.y)).toBeLessThan(NATAL_SLEIGH.reach)
    expect(reachable('plaza')(NATAL_SLEIGH.at, NATAL_SLEIGH.reach)).toBe(true)
    const snom = layoutOf(NATAL_SNOM.room).figures.find((f) => f.buried)!
    expect(Math.hypot(snom.x - NATAL_SNOM.at.x, snom.y - NATAL_SNOM.at.y)).toBeLessThan(NATAL_SNOM.reach)
    expect(reachable(NATAL_SNOM.room)(NATAL_SNOM.at, NATAL_SNOM.reach - 6)).toBe(true)
    expect(reachable('plaza')(NATAL_TREE.spot.at, 4)).toBe(true)
  })
})
