import { describe, expect, it } from 'vitest'
import { CORNER_FLOOR, CORNER_STAIRS, REALM_ROOMS, type Point, type Shape, type Spot } from '../data/realmMap'
import { TOWN_LAYOUT } from './realmLayout'
import { NATAL_LAYOUT } from './realmNatalLayout'
import { ARCADE_NATAL, CAFE_NATAL, CORNER_NATAL, TRAIN_TRACK, type Gift } from './realmNatalRoomsLayout'

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

type Indoors = 'cafe' | 'arcade' | 'gameCorner'

/** Everything that stands on a room's floor (its feet): what a walker must be kept off. */
const STANDING: Record<Indoors, readonly Point[]> = {
  cafe: [CAFE_NATAL.tree, CAFE_NATAL.fireplace, CAFE_NATAL.logs, CAFE_NATAL.pet, CAFE_NATAL.poinsettia, ...CAFE_NATAL.gifts],
  arcade: [ARCADE_NATAL.tree, ...ARCADE_NATAL.tunnels.flat(), ...ARCADE_NATAL.gifts, ...ARCADE_NATAL.balloons],
  gameCorner: [CORNER_NATAL.tree, CORNER_NATAL.coal, CORNER_NATAL.guard, ...CORNER_NATAL.loot],
}

const SOLIDS: Record<Indoors, readonly Shape[]> = { cafe: CAFE_NATAL.solids, arcade: ARCADE_NATAL.solids, gameCorner: CORNER_NATAL.solids }

const ROOMS = ['cafe', 'arcade', 'gameCorner'] as const

/** Where a trainer sits or stands to use a spot: the spot itself, its seats, and a game table's stools round it. */
const places = (spot: Spot): Point[] => [spot.at, ...(spot.seats ?? [])]

describe("Natal's decoration inside the café, the arcade and the Game Corner", () => {
  it.each(ROOMS)('%s: its solids are the ones the town reads', (room) => {
    expect(NATAL_LAYOUT[room].solids).toBe(SOLIDS[room])
  })

  it.each(ROOMS)('%s: every piece that stands keeps walkers off its feet', (room) => {
    const kept = (p: Point) => [...SOLIDS[room], ...REALM_ROOMS[room].solid].some((s) => [0, 3, 6].some((up) => inShape(s, p.x, p.y - up)))
    for (const p of STANDING[room]) expect(kept(p), `at ${p.x},${p.y}`).toBe(true)
  })

  it.each(ROOMS)('%s: nothing of it stands on a piece of the room\'s own', (room) => {
    // But the café's tree, which stands over the north-west corner's potted one on purpose (it hides it whole).
    const under = (t: { art: string; x: number; y: number }) => room === 'cafe' && t.art === 'plant' && Math.hypot(t.x - CAFE_NATAL.tree.x, t.y - CAFE_NATAL.tree.y) < 10
    for (const s of SOLIDS[room]) for (const t of TOWN_LAYOUT[room].props) if (!under(t)) expect(inShape(s, t.x, t.y - 2), `${t.art} at ${t.x},${t.y}`).toBe(false)
    for (const s of SOLIDS[room]) for (const f of [...(TOWN_LAYOUT[room].hosts ?? []), ...(TOWN_LAYOUT[room].figures ?? [])]) expect(inShape(s, f.x, f.y - 2), `#${f.dex}`).toBe(false)
  })

  it.each(ROOMS)('%s: nothing stands inside the room\'s walls or past its edges', (room) => {
    const { w, h } = REALM_ROOMS[room]
    for (const p of STANDING[room]) {
      expect(p.x > 6 && p.x < w - 6, `at ${p.x},${p.y}`).toBe(true)
      expect(p.y > 64 && p.y <= h, `at ${p.x},${p.y}`).toBe(true)
    }
  })

  it.each(ROOMS)('%s: nothing is drawn over where a trainer sits or stands to play', (room) => {
    // A piece standing in front of a place (its feet lower on screen) within a trainer's width would cover them.
    for (const spot of REALM_ROOMS[room].spots) {
      for (const at of places(spot)) {
        for (const p of STANDING[room]) expect(Math.abs(p.x - at.x) < 14 && p.y > at.y && p.y - at.y < 30, `${spot.kind} at ${at.x},${at.y} behind the piece at ${p.x},${p.y}`).toBe(false)
      }
    }
  })

  it('the café keeps its counter, sofas and tables as they were', () => {
    // The runner lies between the round tables, off their stools.
    const r = CAFE_NATAL.runner
    for (const t of TOWN_LAYOUT.cafe.props.filter((p) => p.art === 'gameTable4')) expect(Math.abs(t.x - (r.x + r.w / 2)) - r.w / 2).toBeGreaterThanOrEqual(33)
    // The pile under the window leaves the lane before the sofa open, and the hearth's corner too.
    const sofaTop = 128
    for (const s of CAFE_NATAL.solids) if (s.kind === 'rect' && s.y < 110) expect(sofaTop - (s.y + s.h)).toBeGreaterThanOrEqual(23)
    // The choir sings on the counter's top, inside the counter's own solid.
    const counter = REALM_ROOMS.cafe.solid[1]!
    for (const c of CAFE_NATAL.choir) expect(inShape(counter, c.x, c.y)).toBe(true)
  })

  it('the arcade\'s train runs round the tree, between the heaps, on the rug', () => {
    const rug = TOWN_LAYOUT.arcade.ground.find((s) => s.kind === 'ballRug')!
    expect(rug.kind === 'ballRug' && rug.shape.kind === 'oval' && TRAIN_TRACK.rx < rug.shape.rx && TRAIN_TRACK.ry < rug.shape.ry).toBe(true)
    expect(Math.abs(ARCADE_NATAL.tree.x - TRAIN_TRACK.x)).toBeLessThanOrEqual(1)
    // Each heap hides an end of the oval, where the train turns round.
    for (const [i, heap] of ARCADE_NATAL.tunnels.entries()) {
      const end = TRAIN_TRACK.x + (i === 0 ? -1 : 1) * TRAIN_TRACK.rx
      expect(Math.min(...heap.map((g: Gift) => g.x)) - 6).toBeLessThanOrEqual(end)
      expect(Math.max(...heap.map((g: Gift) => g.x)) + 6).toBeGreaterThanOrEqual(end)
      for (const g of heap) expect(g.y).toBeGreaterThan(TRAIN_TRACK.y)
    }
    // The tinsel follows the cabinets the room has.
    expect(ARCADE_NATAL.cabinets).toEqual(TOWN_LAYOUT.arcade.props.filter((p) => p.art.startsWith('cabinet')).map((p) => p.x))
  })

  it('the Game Corner keeps its rug, its poster and the stairs to the Hideout as they are', () => {
    const hole = CORNER_STAIRS.hole
    const clear = (p: Point, margin: number) => p.x < hole.x - margin || p.x > hole.x + hole.w + margin || p.y < hole.y - margin || p.y > hole.y + hole.h + margin
    for (const p of [...STANDING.gameCorner, ...CORNER_NATAL.lumps]) {
      expect(clear(p, 16), `the stairs, from ${p.x},${p.y}`).toBe(true)
      // The R rug and the poster's spot, at the runner's head.
      expect(Math.hypot(p.x - 220, p.y - 84)).toBeGreaterThan(60)
    }
    // The floor lights run beside the runner, from the door up to below the rug.
    expect(CORNER_NATAL.lane.y0).toBeGreaterThan(92)
    for (const s of CORNER_NATAL.solids) expect(inShape(s, CORNER_STAIRS.spot.at.x, CORNER_STAIRS.spot.at.y)).toBe(false)
    // The tinsel follows `CORNER_FLOOR`'s rows, and the loot stays south of the last tables' stools.
    expect(CORNER_NATAL.rows).toBe(CORNER_FLOOR.rows)
    const stools = Math.max(...CORNER_FLOOR.tables.map((t) => t.y + 12))
    for (const g of CORNER_NATAL.loot) expect(g.y - 26).toBeGreaterThan(stools)
  })
})
