import { describe, expect, it } from 'vitest'
import { CHALET_LOT } from '../data/chaletRoom'
import { GOLDEN_BOX } from '../data/chaletGifts'
import { REALM_ROOMS, type Point, type Shape } from '../data/realmMap'
import { NATAL_SLEIGH, NATAL_TREE } from '../data/realmNatal'
import { TOWN_LAYOUT } from './realmLayout'
import { NATAL_LAYOUT } from './realmNatalLayout'
import { CANES, CHOIR, FORT, FORT_GUEST, GATES, GIFTS, HEAPS, KEEPERS, LANTERNS, LINES, MAILBOX, PINES, POLES, SCULPTURES, SNOWMAN_SITE, STALLS, VILLAGE_SOLIDS } from './realmNatalPlazaLayout'

const plaza = REALM_ROOMS.plaza

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

/** Whether a body `half` px to each side stands on `s` at (x, y): the shape grown by `half`. */
const touches = (s: Shape, x: number, y: number, half: number) =>
  s.kind === 'rect' ? x >= s.x - half && x < s.x + s.w + half && y >= s.y - half && y < s.y + s.h + half : ((x - s.x) / (s.rx + half)) ** 2 + ((y - s.y) / (s.ry + half)) ** 2 <= 1

const STEP = 4

/** Every grid point a body `half` px to each side reaches from the spawn, walking round `solids`. */
const reachable = (solids: readonly Shape[], half: number) => {
  const cols = Math.floor(plaza.w / STEP)
  const rows = Math.floor(plaza.h / STEP)
  const seen = new Uint8Array(cols * rows)
  const blocked = (x: number, y: number) => solids.some((s) => touches(s, x, y, half))
  const queue: (readonly [number, number])[] = [[Math.round(plaza.spawn.x / STEP), Math.round(plaza.spawn.y / STEP)]]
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
    for (let y = Math.max(0, Math.floor((p.y - within) / STEP)); y <= Math.min(rows - 1, Math.ceil((p.y + within) / STEP)); y++)
      for (let x = Math.max(0, Math.floor((p.x - within) / STEP)); x <= Math.min(cols - 1, Math.ceil((p.x + within) / STEP)); x++)
        if (seen[y * cols + x] && Math.hypot(x * STEP - p.x, y * STEP - p.y) <= within) return true
    return false
  }
}

/** The plaza as a trainer walks it in winter: its own solids, the chalet's walls and the decoration's. */
const bare = [...plaza.solid, ...CHALET_LOT.solids]
const dressed = [...bare, ...NATAL_LAYOUT.plaza.solids]

/** Everywhere a trainer goes on the plaza: its doors, its spots and their seats, the tree's spot, the sleigh. */
const places: readonly { name: string; at: Point; within: number }[] = [
  ...plaza.doors.map((d) => ({ name: `door to ${d.to}`, at: { x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }, within: Math.max(d.at.w, d.at.h) })),
  ...plaza.spots.map((s) => ({ name: `${s.kind} at ${s.at.x},${s.at.y}`, at: s.at, within: s.reach })),
  ...plaza.spots.flatMap((s) => ('seats' in s ? s.seats : []).map((seat) => ({ name: 'a seat', at: { x: seat.x, y: seat.y }, within: 16 }))),
  { name: "the tree's spot", at: NATAL_TREE.spot.at, within: NATAL_TREE.spot.reach },
  { name: 'the sleigh', at: NATAL_SLEIGH.at, within: NATAL_SLEIGH.reach },
]

/** Everything of the village standing on the ground, by name. */
const standing: readonly { name: string; x: number; y: number }[] = [
  ...STALLS.map((s) => ({ name: s.art, x: s.x, y: s.y })),
  ...PINES.map((s) => ({ name: s.art, x: s.x, y: s.y })),
  { name: 'fort', ...FORT },
  { name: 'mailbox', ...MAILBOX },
  ...[...KEEPERS, ...CHOIR, FORT_GUEST, SNOWMAN_SITE.patter].map((v) => ({ name: `#${v.dex}`, x: v.x, y: v.y })),
  { name: 'snowman', ...SNOWMAN_SITE.at },
  ...SCULPTURES.map((s) => ({ name: `sculpture #${s.dex}`, x: s.x, y: s.y })),
  ...POLES.map((p) => ({ name: 'pole', ...p })),
  ...GATES.flatMap((g) => [...g.north, ...g.south].map((p) => ({ name: 'gate post', ...p }))),
  ...GIFTS.map((g) => ({ name: `gift ${g.box}`, x: g.x, y: g.y })),
  ...HEAPS.map((h) => ({ name: 'heap', x: h.x, y: h.y })),
]

describe("Natal's village on the plaza", () => {
  it('keeps walkers off the feet of everything that stands', () => {
    for (const p of standing) expect(VILLAGE_SOLIDS.some((s) => [0, 2, 4].some((up) => inShape(s, p.x, p.y - up))), `${p.name} at ${p.x},${p.y}`).toBe(true)
  })

  it('stands in the room, on ground the town left free', () => {
    for (const p of standing) {
      expect(p.x > 4 && p.x < plaza.w - 4 && p.y > 4 && p.y < plaza.h, `${p.name} at ${p.x},${p.y}`).toBe(true)
      expect(bare.some((s) => inShape(s, p.x, p.y - 2)), `${p.name} at ${p.x},${p.y}`).toBe(false)
    }
    // Nothing stands on a piece of the town's own.
    for (const s of VILLAGE_SOLIDS) for (const t of TOWN_LAYOUT.plaza.props) expect(inShape(s, t.x, t.y - 2), `${t.art} at ${t.x},${t.y}`).toBe(false)
    // The luminárias and the canes lie on open ground too.
    for (const p of [...LANTERNS, ...CANES]) expect(dressed.some((s) => inShape(s, p.x, p.y - 1)), `at ${p.x},${p.y}`).toBe(false)
  })

  it('leaves a trainer every place it went: a body 24 px wide still walks from the spawn to all it reached before', () => {
    const narrow = { before: reachable(bare, 0), after: reachable(dressed, 0) }
    const wide = { before: reachable(bare, 12), after: reachable(dressed, 12) }
    // Most places were reached that wide before (the doors between two tables weren't): the check below isn't an empty one.
    expect(places.filter((p) => wide.before(p.at, p.within + 12)).length).toBeGreaterThanOrEqual(places.length - 2)
    for (const p of places) {
      expect(narrow.after(p.at, p.within), p.name).toBe(true)
      if (wide.before(p.at, p.within + 12)) expect(wide.after(p.at, p.within + 12), `${p.name}, 24 px wide`).toBe(true)
    }
    // The square's four ways across stay wide open: north to south past the tree, and from each exit to the other.
    for (const at of [{ x: 320, y: 150 }, { x: 320, y: 380 }, { x: 112, y: 262 }, { x: 528, y: 262 }, { x: 220, y: 330 }, { x: 420, y: 330 }]) expect(wide.after(at, 8), `${at.x},${at.y}`).toBe(true)
  })

  it('keeps off the doors, the spots, the seats, the spawn and the tree', () => {
    const far = (s: Shape, p: Point) => (s.kind === 'rect' ? Math.hypot(Math.max(s.x - p.x, 0, p.x - (s.x + s.w)), Math.max(s.y - p.y, 0, p.y - (s.y + s.h))) : Math.max(0, Math.hypot(p.x - s.x, p.y - s.y) - Math.max(s.rx, s.ry)))
    for (const s of VILLAGE_SOLIDS) {
      for (const d of plaza.doors) expect(far(s, { x: d.at.x + d.at.w / 2, y: d.at.y + d.at.h / 2 }), `door to ${d.to}`).toBeGreaterThan(24)
      for (const d of plaza.doors) expect(inShape(s, d.spawn.x, d.spawn.y)).toBe(false)
      for (const spot of plaza.spots) expect(far(s, spot.at), `${spot.kind}`).toBeGreaterThan(12)
      expect(far(s, NATAL_TREE.spot.at), "the tree's spot").toBeGreaterThan(12)
      expect(far(s, plaza.spawn), 'the spawn').toBeGreaterThan(24)
    }
  })

  it("leaves the chalet its lot and its forecourt, and the teaser's site the same ground", () => {
    const lot = { x: 140, y: 60, w: 126, h: 110 }
    const inLot = (p: Point) => p.x >= lot.x && p.x <= lot.x + lot.w && p.y >= lot.y && p.y <= lot.y + lot.h
    for (const p of [...standing, ...LANTERNS, ...CANES, ...LINES.flatMap((l) => [l.from, l.to])]) expect(inLot(p), `at ${p.x},${p.y}`).toBe(false)
    for (const s of VILLAGE_SOLIDS) for (const c of CHALET_LOT.solids) expect(touches(c, s.x, s.y, 20), `near the chalet at ${s.x},${s.y}`).toBe(false)
  })

  it("wraps its presents in the chalet's papers, never the golden one, and grows the tree's heaps stage by stage", () => {
    for (const g of [...GIFTS, ...HEAPS.flatMap((h) => h.boxes)]) expect(g.box).not.toBe(GOLDEN_BOX)
    for (const h of HEAPS) {
      const counts = [0, 1, 2, 3, 4, 5].map((stage) => h.boxes.filter((b) => b.from <= stage).length)
      expect(counts[0]).toBeGreaterThan(0)
      for (let i = 1; i < counts.length; i++) expect(counts[i]!, `stage ${i}`).toBeGreaterThan(counts[i - 1]!)
    }
  })
})
