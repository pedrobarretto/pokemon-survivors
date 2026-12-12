import { describe, expect, it } from 'vitest'
import { REALM_ROOMS, type Point, type Shape } from '../data/realmMap'
import { NATAL_SNOM } from '../data/realmNatal'
import { BASE_EXTERIORS } from '../data/secretBases'
import { blocked as walled, createWalker, walk } from '../realm/interp'
import { NATAL_STALL } from './natalStallLayout'
import { GROVE_HOST, TOWN_LAYOUT } from './realmLayout'
import { ENTRANCE_DRESS, EVE_GUESTS, GROVE_ART, GROVE_FIRE, GROVE_IGLOO, GROVE_PIECES, GROVE_PRESENTS, GROVE_ROOM, IGLOO_DOOR, IGLOO_GUEST, groveLights } from './realmNatalGroveLayout'
import { STALL_LOT } from './realmNatalLayout'

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

const trail = REALM_ROOMS.trail

/** The trail on an event day: its own solids, the grove's and the winter stall's. */
const solids: readonly Shape[] = [...trail.solid, ...GROVE_ROOM.solids, ...NATAL_STALL.solids]
const ground = { w: trail.w, h: trail.h, solid: solids }
/** As the walker finds it: the solids grown by its feet. */
const blocked = (x: number, y: number) => walled(ground, x, y)

/** Where a tap at `to` leaves a trainer standing at `from`: the straight walk, sliding along what's in the way. */
const tap = (from: Point, to: Point, on = ground) => {
  const w = createWalker(from.x, from.y)
  w.target = { ...to }
  for (let i = 0; i < 60 * 20 && w.target; i++) walk(w, { x: 0, y: 0 }, 1 / 60, on)
  return Math.hypot(w.x - to.x, w.y - to.y)
}

const STEP = 2
const cols = Math.floor(trail.w / STEP)
const rows = Math.floor(trail.h / STEP)

/** Every grid point a trainer reaches from the spawn; `wide`: keeping `wide` px clear either side (a corridor that wide). */
const flood = (wide: number) => {
  const free = (x: number, y: number) => [[0, 0], [wide, 0], [-wide, 0], [0, wide], [0, -wide]].every(([dx, dy]) => !blocked(x + dx!, y + dy!))
  const seen = new Uint8Array(cols * rows)
  const queue: (readonly [number, number])[] = [[Math.round(trail.spawn.x / STEP), Math.round(trail.spawn.y / STEP)]]
  seen[queue[0]![1] * cols + queue[0]![0]] = 1
  while (queue.length) {
    const [cx, cy] = queue.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[ny * cols + nx] || !free(nx * STEP, ny * STEP)) continue
      seen[ny * cols + nx] = 1
      queue.push([nx, ny])
    }
  }
  return (p: Point, within: number) => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (seen[y * cols + x] && Math.hypot(x * STEP - p.x, y * STEP - p.y) <= within) return true
    return false
  }
}

const standing = [...GROVE_PIECES.filter((p) => !p.flat), ...GROVE_PRESENTS]

describe("Natal's Christmas grove on the trail", () => {
  it('leaves a corridor 20 px wide for the walker\'s feet from the road in to every door and spot, the stall and Snom', () => {
    const walks = flood(6)
    for (const d of trail.doors) expect(walks({ x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }, Math.max(d.at.w, d.at.h)), `door to ${d.to}`).toBe(true)
    for (const s of trail.spots) expect(walks(s.at, s.reach), `${s.kind} at ${s.at.x},${s.at.y}`).toBe(true)
    expect(walks(NATAL_STALL.spot.at, NATAL_STALL.spot.reach), 'the stall').toBe(true)
    expect(walks(NATAL_SNOM.at, NATAL_SNOM.reach - 4), 'Snom').toBe(true)
  })

  it('still walks a tap on Sudowoodo straight there, from wherever on the road by it that it did without the grove', () => {
    const host = trail.spots.find((s) => s.kind === 'host')!
    const bare = { w: trail.w, h: trail.h, solid: trail.solid }
    let reached = 0
    for (let x = 510; x <= 630; x += 6) {
      for (const y of [250, 262, 272]) {
        const from = { x, y }
        if (blocked(x, y) || tap(from, host.at, bare) >= host.reach) continue
        reached++
        expect(tap(from, host.at), `from ${x},${y}`).toBeLessThan(host.reach)
      }
    }
    expect(reached).toBeGreaterThan(30)
    expect(tap(trail.spawn, host.at)).toBeLessThan(host.reach)
  })

  it('still walks a tap on any spot there from close by, wherever it did without the grove', () => {
    // With the stall standing either way: it's the mini games' own.
    const bare = { w: trail.w, h: trail.h, solid: [...trail.solid, ...NATAL_STALL.solids] }
    const stuck: string[] = []
    for (const spot of [...trail.spots, { kind: 'stall', ...NATAL_STALL.spot }]) {
      for (const far of [36, 60]) {
        for (let a = 0; a < 16; a++) {
          const from = { x: Math.round(spot.at.x + Math.cos((a / 16) * Math.PI * 2) * far), y: Math.round(spot.at.y + Math.sin((a / 16) * Math.PI * 2) * far) }
          if (walled(bare, from.x, from.y) || tap(from, spot.at, bare) >= spot.reach) continue
          if (!blocked(from.x, from.y) && tap(from, spot.at) >= spot.reach) stuck.push(`${spot.kind} at ${spot.at.x},${spot.at.y} from ${from.x},${from.y}`)
        }
      }
    }
    expect(stuck).toEqual([])
  })

  it('lets a trainer walk up to the fire, the igloo and Sudowoodo', () => {
    const walks = flood(0)
    expect(walks({ x: GROVE_FIRE.x, y: GROVE_FIRE.y + 6 }, 8)).toBe(true)
    expect(walks({ x: IGLOO_GUEST.x, y: GROVE_IGLOO.y + 6 }, 8)).toBe(true)
    expect(walks({ x: GROVE_HOST.x, y: GROVE_HOST.y + 14 }, 6)).toBe(true)
  })

  it('stands inside the room, off the stall\'s lot and off the town\'s own pieces', () => {
    const inLot = (x: number, y: number) => x >= STALL_LOT.x - 8 && x <= STALL_LOT.x + STALL_LOT.w + 8 && y >= STALL_LOT.y - 8 && y <= STALL_LOT.y + STALL_LOT.h + 8
    for (const p of [...standing, ...EVE_GUESTS]) {
      expect(p.x > 4 && p.x < trail.w - 4 && p.y > 8 && p.y <= trail.h, `at ${p.x},${p.y}`).toBe(true)
      expect(inLot(p.x, p.y), `at ${p.x},${p.y}`).toBe(false)
      // Never on the feet of a tree, a lamp or a bench of the town's.
      for (const t of TOWN_LAYOUT.trail.props) expect(Math.hypot(t.x - p.x, t.y - p.y), `${t.art} at ${t.x},${t.y}`).toBeGreaterThan(8)
    }
  })

  it('never stands a piece on another, nor on a Pokémon', () => {
    const feet = [...standing.filter((p) => !('eve' in p)), ...GROVE_ROOM.figures, ...GROVE_ROOM.props, GROVE_FIRE, GROVE_HOST]
    for (const [i, a] of feet.entries()) for (const b of feet.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.x},${a.y} and ${b.x},${b.y}`).toBeGreaterThan(7)
  })

  it('keeps the Festa\'s extras off every spot, seat, door and the spawn (they add no solid)', () => {
    const extras = [...GROVE_PIECES, ...GROVE_PRESENTS].filter((p) => p.eve)
    expect(extras.length).toBeGreaterThan(0)
    for (const p of extras) {
      for (const s of trail.spots) {
        expect(Math.hypot(s.at.x - p.x, s.at.y - p.y), `${s.kind}`).toBeGreaterThan(14)
        for (const seat of ('seats' in s ? s.seats : [])) expect(Math.hypot(seat.x - p.x, seat.y - p.y)).toBeGreaterThan(14)
      }
      expect(Math.hypot(trail.spawn.x - p.x, trail.spawn.y - p.y)).toBeGreaterThan(30)
    }
  })

  it('has Spheal in the igloo\'s doorway and a wreath for every exterior a base wears', () => {
    const left = GROVE_IGLOO.x - (GROVE_ART.igloo.w >> 1) + IGLOO_DOOR.x
    expect(IGLOO_GUEST.x).toBeGreaterThanOrEqual(left)
    expect(IGLOO_GUEST.x).toBeLessThanOrEqual(left + IGLOO_DOOR.w)
    expect(IGLOO_DOOR.x + IGLOO_DOOR.w).toBeLessThanOrEqual(GROVE_ART.igloo.w)
    expect(IGLOO_DOOR.y + IGLOO_DOOR.h).toBeLessThanOrEqual(GROVE_ART.igloo.h)
    for (const e of BASE_EXTERIORS) expect(ENTRANCE_DRESS[e]).toBeDefined()
  })

  it('perches the Festa\'s guests on seats that already keep walkers off', () => {
    for (const g of EVE_GUESTS) expect(GROVE_ROOM.solids.some((s) => inShape(s, g.x, g.y - 3)), `#${g.dex}`).toBe(true)
  })

  it('lists its lights inside the room, the Festa adding to the everyday ones', () => {
    const everyday = groveLights(false)
    const eve = groveLights(true)
    expect(everyday.length).toBeGreaterThan(20)
    expect(eve.length).toBeGreaterThan(everyday.length)
    for (const l of eve) {
      expect(l.x >= 0 && l.x <= trail.w && l.y >= 0 && l.y <= trail.h, `${l.x},${l.y}`).toBe(true)
      expect(l.r).toBeGreaterThan(0)
      expect(l.color).toMatch(/^\d+,\d+,\d+$/)
    }
  })
})
