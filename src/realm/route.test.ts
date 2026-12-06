import { describe, expect, it } from 'vitest'
import { REALM_ROOMS, TOWN_ROOMS, type Point } from '../data/realmMap'
import { NATAL_LAYOUT } from '../render/realmNatalLayout'
import { blocked, type Ground } from './interp'
import { doorPoint, doorToward, routeTo, routeToward } from './route'

describe('the way to a room', () => {
  it('picks the first door on the shortest way', () => {
    expect(doorToward('trail', 'arcade')?.to).toBe('plaza')
    expect(doorToward('plaza', 'arcade')?.to).toBe('pier')
    expect(doorToward('pier', 'arcade')?.to).toBe('arcade')
    expect(doorToward('pier', 'pier')).toBeNull()
  })

  it('walks from where a trainer lands to every door of every room, on open ground and into the door', () => {
    for (const id of TOWN_ROOMS) {
      const room = REALM_ROOMS[id]
      for (const door of room.doors) {
        const end = doorPoint(room, door.at)
        expect(end, `${id} → ${door.to}`).not.toBeNull()
        const route = routeTo(room, room.spawn, end as Point)
        expect(route.length, `${id} → ${door.to}`).toBeGreaterThan(0)
        expect(route.at(-1)).toEqual(end)
        for (const p of route) expect(blocked(room, p.x, p.y), `${id} → ${door.to} at ${p.x},${p.y}`).toBe(false)
      }
    }
  })

  it("goes round Natal's decoration too, on the ground the screen hands it: no corner in a solid, no leg through one", () => {
    for (const id of TOWN_ROOMS) {
      const room = REALM_ROOMS[id]
      const ground: Ground = { w: room.w, h: room.h, solid: [...room.solid, ...NATAL_LAYOUT[id].solids] }
      for (const door of room.doors) {
        const route = routeToward(id, door.to, room.spawn, ground)
        expect(route.length, `${id} → ${door.to}`).toBeGreaterThan(0)
        let at: Point = room.spawn
        for (const p of route) {
          const steps = Math.ceil(Math.hypot(p.x - at.x, p.y - at.y) / 2)
          for (let i = 1; i <= steps; i++) {
            const x = at.x + ((p.x - at.x) * i) / steps
            const y = at.y + ((p.y - at.y) * i) / steps
            expect(blocked(ground, x, y), `${id} → ${door.to} at ${Math.round(x)},${Math.round(y)}`).toBe(false)
          }
          at = p
        }
      }
    }
  })

  it('walks around what stands in a straight line', () => {
    // The plaza's fountain stands between its south spawn and the café's door.
    const route = routeToward('plaza', 'cafe', REALM_ROOMS.plaza.spawn)
    expect(route.length).toBeGreaterThan(1)
  })
})
