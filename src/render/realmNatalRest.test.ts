import { describe, expect, it } from 'vitest'
import { CHALET_LOT } from '../data/chaletRoom'
import { REALM_ROOMS, TOWN_ROOMS, type Point, type Shape, type Spot, type TownRoomId } from '../data/realmMap'
import { NATAL_SLEIGH, NATAL_SNOM, NATAL_TREE } from '../data/realmNatal'
import { TOWN_LAYOUT } from './realmLayout'
import { restOf } from './realmNatalRest'

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

const solidsOf = (room: TownRoomId): readonly Shape[] => [...REALM_ROOMS[room].solid, ...(room === 'plaza' ? CHALET_LOT.solids : []), ...restOf(room).solids]
const blocked = (room: TownRoomId, x: number, y: number) => solidsOf(room).some((s) => inShape(s, x, y))

/** Whether a trainer walks from the room's spawn to within `within` px of a point, on a 4 px grid. */
const walksTo = (room: TownRoomId) => {
  const { w, h, spawn } = REALM_ROOMS[room]
  const seen = new Set<number>()
  const at: Point[] = []
  const queue: Point[] = [{ x: Math.round(spawn.x / 4) * 4, y: Math.round(spawn.y / 4) * 4 }]
  while (queue.length) {
    const p = queue.pop()!
    const key = p.y * 4096 + p.x
    if (p.x < 0 || p.y < 0 || p.x >= w || p.y >= h || seen.has(key) || blocked(room, p.x, p.y)) continue
    seen.add(key)
    at.push(p)
    queue.push({ x: p.x + 4, y: p.y }, { x: p.x - 4, y: p.y }, { x: p.x, y: p.y + 4 }, { x: p.x, y: p.y - 4 })
  }
  return (p: Point, within: number) => at.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= within)
}

const reach = (s: Shape, p: Point) => (s.kind === 'rect' ? Math.hypot(Math.max(s.x - p.x, 0, p.x - (s.x + s.w)), Math.max(s.y - p.y, 0, p.y - (s.y + s.h))) : Math.max(0, Math.hypot(p.x - s.x, p.y - s.y) - Math.max(s.rx, s.ry)))

describe('what the grace leaves of Natal in the town', () => {
  it.each(TOWN_ROOMS)('%s: a trainer still walks to every door and spot, and lands on free ground', (room) => {
    const r = REALM_ROOMS[room]
    const walks = walksTo(room)
    for (const d of r.doors) expect(walks({ x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }, Math.max(d.at.w, d.at.h)), `door to ${d.to}`).toBe(true)
    for (const s of r.spots) expect(walks(s.at, s.reach), `${s.kind} at ${s.at.x},${s.at.y}`).toBe(true)
    for (const d of TOWN_ROOMS.flatMap((from) => REALM_ROOMS[from].doors.filter((door) => door.to === room))) expect(blocked(room, d.spawn.x, d.spawn.y), 'a landing').toBe(false)
  })

  it.each(TOWN_ROOMS)('%s: nothing of it stands on a spot, a seat, the spawn or a piece of the town', (room) => {
    const r = REALM_ROOMS[room]
    for (const s of restOf(room).solids) {
      for (const spot of r.spots) for (const at of [spot.at, ...((spot as Spot).seats ?? [])]) expect(reach(s, at), `${spot.kind} at ${at.x},${at.y}`).toBeGreaterThan(12)
      expect(reach(s, r.spawn)).toBeGreaterThan(24)
      for (const t of TOWN_LAYOUT[room].props) expect(inShape(s, t.x, t.y - 2), `${t.art} at ${t.x},${t.y}`).toBe(false)
    }
  })

  it('leaves the way in at the chalet open', () => {
    const { door } = CHALET_LOT
    const walks = walksTo('plaza')
    expect(walks({ x: door.x + door.w / 2, y: door.y + door.h - 2 }, 4)).toBe(true)
    // A body's width stays free in front of the doorway.
    for (let x = door.x; x <= door.x + door.w; x += 2) for (let y = 122; y <= 150; y += 2) expect(blocked('plaza', x, y), `${x},${y}`).toBe(false)
  })

  it('keeps the tree, the sleigh and Snom where the relay looks for a visit', () => {
    const plaza = walksTo('plaza')
    expect(plaza(NATAL_TREE.spot.at, 4)).toBe(true)
    expect(plaza(NATAL_SLEIGH.at, NATAL_SLEIGH.reach)).toBe(true)
    const tree = restOf('plaza').pieces.find((p) => p.art === 'tree')!
    expect(Math.hypot(tree.x - NATAL_TREE.spot.at.x, tree.y - NATAL_TREE.spot.at.y)).toBeLessThan(60)
    const team = restOf('plaza').props.find((p) => p.pic === 'team')!
    expect(Math.hypot(team.x + 18 - NATAL_SLEIGH.at.x, team.y - NATAL_SLEIGH.at.y)).toBeLessThan(NATAL_SLEIGH.reach)
    const snom = restOf(NATAL_SNOM.room).figures.find((f) => f.buried)!
    expect(Math.hypot(snom.x - NATAL_SNOM.at.x, snom.y - NATAL_SNOM.at.y)).toBeLessThan(NATAL_SNOM.reach)
    expect(walksTo(NATAL_SNOM.room)(NATAL_SNOM.at, NATAL_SNOM.reach - 6)).toBe(true)
  })
})
