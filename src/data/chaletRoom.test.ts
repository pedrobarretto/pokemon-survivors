import { describe, expect, it } from 'vitest'
import { CHALET_BOX_IDS, CHALET_BOXES } from './chaletGifts'
import { CHALET_EGGS, CHALET_FLOOR, CHALET_LOT, CHALET_ROOM } from './chaletRoom'
import { CHRISTMAS } from './christmas'
import { REALM_ROOMS, ROOM_DAYS, brasiliaDayAt, openDoors, roomCap, roomOpen, type Point, type Shape, type Spot, type TownRoomId } from './realmMap'

/** The room's spots as plain spots (the table's own type narrows each to its literal). */
const SPOTS: readonly Spot[] = CHALET_ROOM.spots

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

const STEP = 2

/** Every grid point a trainer reaches in `room` from `from`, with `extra` in the way too. */
const reachable = (room: TownRoomId, from: Point, extra: readonly Shape[] = []) => {
  const { w, h } = REALM_ROOMS[room]
  const solid = [...REALM_ROOMS[room].solid, ...extra]
  const cols = Math.floor(w / STEP)
  const rows = Math.floor(h / STEP)
  const seen = new Uint8Array(cols * rows)
  const queue: (readonly [number, number])[] = [[Math.round(from.x / STEP), Math.round(from.y / STEP)]]
  seen[queue[0]![1] * cols + queue[0]![0]] = 1
  while (queue.length) {
    const [cx, cy] = queue.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[ny * cols + nx] || solid.some((s) => inShape(s, nx * STEP, ny * STEP))) continue
      seen[ny * cols + nx] = 1
      queue.push([nx, ny])
    }
  }
  return (p: Point, within: number) => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (seen[y * cols + x] && Math.hypot(x * STEP - p.x, y * STEP - p.y) <= within) return true
    return false
  }
}

describe("the chalet's days", () => {
  it("are the event's: from the opening day through the grace", () => {
    expect(ROOM_DAYS.chalet).toEqual({ from: CHRISTMAS.from, to: CHRISTMAS.grace })
  })

  it('open the room and its door on those days only', () => {
    expect(roomOpen('chalet', '2026-12-11')).toBe(false)
    expect(roomOpen('chalet', CHRISTMAS.from)).toBe(true)
    expect(roomOpen('chalet', CHRISTMAS.grace)).toBe(true)
    expect(roomOpen('chalet', '2027-01-05')).toBe(false)
    expect(roomOpen('cafe', '2026-06-01')).toBe(true)
    expect(openDoors('plaza', '2026-12-11').some((d) => d.to === 'chalet')).toBe(false)
    expect(openDoors('plaza', '2026-12-12').some((d) => d.to === 'chalet')).toBe(true)
    expect(openDoors('plaza', '2026-06-01')).toHaveLength(REALM_ROOMS.plaza.doors.length - 1)
  })

  it('turn over at midnight in Brasília', () => {
    expect(brasiliaDayAt(Date.parse('2026-12-12T02:59:59Z'))).toBe('2026-12-11')
    expect(brasiliaDayAt(Date.parse('2026-12-12T03:00:00Z'))).toBe('2026-12-12')
  })

  it('never cap the chalet below the city', () => {
    expect(roomCap('chalet')).toBeNull()
    expect(roomCap('cafe')).not.toBeNull()
  })
})

describe("the chalet's room", () => {
  it('stands every box once, each with its spot', () => {
    expect(CHALET_FLOOR.presents.map((p) => p.box)).toEqual([...CHALET_BOXES])
    const spots = SPOTS.filter((s) => s.kind === 'present').map((s) => s.id)
    expect([...spots].sort()).toEqual([...CHALET_BOX_IDS].sort())
  })

  it('has a spot for every easter egg, and one for Delibird', () => {
    expect(SPOTS.filter((s) => s.kind === 'chaletEgg').map((s) => s.id).sort()).toEqual([...CHALET_EGGS].sort())
    expect(SPOTS.filter((s) => s.kind === 'chaletHost')).toHaveLength(1)
  })

  it('lets a trainer stand on every spot and walk to it from the door', () => {
    const reach = reachable('chalet', CHALET_ROOM.spawn)
    for (const s of SPOTS) {
      expect(CHALET_ROOM.solid.some((shape) => inShape(shape, s.at.x, s.at.y)), `${s.kind} ${s.id ?? ''} stands free`).toBe(false)
      expect(reach(s.at, 4), `${s.kind} ${s.id ?? ''} is walked to`).toBe(true)
    }
  })

  it('puts each spot nearer its own box than any other', () => {
    for (const p of CHALET_FLOOR.presents) {
      const spot = SPOTS.find((s) => s.kind === 'present' && s.id === p.box)!
      const first = SPOTS.find((s) => Math.hypot(s.at.x - spot.at.x, s.at.y - spot.at.y) <= s.reach)
      expect(first?.id, `standing on ${p.box}'s spot`).toBe(p.box)
    }
  })
})

describe('the chalet on the plaza', () => {
  const lot: readonly Shape[] = CHALET_LOT.solids

  it("shares its door with the plaza's own", () => {
    const door = REALM_ROOMS.plaza.doors.find((d) => d.to === 'chalet')!
    expect(door.at).toEqual(CHALET_LOT.door)
    expect(inShape({ kind: 'rect', ...door.at }, REALM_ROOMS.chalet.doors[0]!.spawn.x, REALM_ROOMS.chalet.doors[0]!.spawn.y)).toBe(false)
  })

  it('is walked into with its walls up, and blocks no other way', () => {
    const plaza = REALM_ROOMS.plaza
    const reach = reachable('plaza', plaza.spawn, lot)
    for (const d of plaza.doors) expect(reach({ x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }, Math.max(d.at.w, d.at.h) / 2 + 2), `door to ${d.to}`).toBe(true)
    for (const s of plaza.spots) expect(reach(s.at, s.reach), `${s.kind}`).toBe(true)
    const out = REALM_ROOMS.chalet.doors[0]!.spawn
    expect(lot.some((s) => inShape(s, out.x, out.y)) || plaza.solid.some((s) => inShape(s, out.x, out.y))).toBe(false)
  })
})
