import { describe, expect, it } from 'vitest'
import { REALM_ROOMS, type Shape } from '../data/realmMap'
import { blocked, inside, type Ground } from '../realm/interp'
import { gateAt, onIce, RINK } from '../realm/rink'
import { RINK_CAST, SMOOTHER } from '../realm/rinkLife'
import { TOWN_LAYOUT } from './realmLayout'
import { NATAL_LAYOUT } from './realmNatalLayout'
import { EVE_STRANDS, GIFT_PILES, PIER_PROPS, pierLights, RINK_HUT, RINK_POLES } from './realmNatalPierLayout'

const room = REALM_ROOMS.pier
/** The pier as the walker reads it while the winter is up. */
const pier: Ground = { w: room.w, h: room.h, solid: [...room.solid, ...NATAL_LAYOUT.pier.solids] }

const free = (x: number, y: number) => inside(pier, x, y) && !blocked(pier, x, y)

const STEP = 3

/** Every grid point a trainer's feet reach from the pier's spawn, the fence and the decoration standing. */
const walked = (() => {
  const cols = Math.floor(room.w / STEP)
  const rows = Math.floor(room.h / STEP)
  const seen = new Uint8Array(cols * rows)
  const queue = [Math.round(room.spawn.y / STEP) * cols + Math.round(room.spawn.x / STEP)]
  seen[queue[0]!] = 1
  while (queue.length) {
    const at = queue.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const c = (at % cols) + dx
      const r = Math.floor(at / cols) + dy
      if (c < 0 || r < 0 || c >= cols || r >= rows || seen[r * cols + c] || !free(c * STEP, r * STEP)) continue
      seen[r * cols + c] = 1
      queue.push(r * cols + c)
    }
  }
  return (x: number, y: number, within = 4) => {
    for (let r = Math.max(0, Math.floor((y - within) / STEP)); r <= Math.min(rows - 1, Math.ceil((y + within) / STEP)); r++)
      for (let c = Math.max(0, Math.floor((x - within) / STEP)); c <= Math.min(cols - 1, Math.ceil((x + within) / STEP)); c++) if (seen[r * cols + c]) return true
    return false
  }
})()

const inShape = (s: Shape, x: number, y: number) => (s.kind === 'rect' ? x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1)

describe("Natal's pier", () => {
  it('lets a trainer walk from the road onto the ice through every gate', () => {
    expect(walked(RINK.at.x, RINK.at.y)).toBe(true)
    for (const g of RINK.gates) {
      for (const out of [-12, 0, 12]) expect(walked(gateAt(g.id, out).x, gateAt(g.id, out).y), `${g.id} gate, ${out} px out`).toBe(true)
      // A way in at least 24 px wide: its two posts stand further apart than that, feet and all.
      const posts = RINK_POLES.filter((p) => p.gate).sort((a, b) => Math.hypot(a.x - gateAt(g.id).x, a.y - gateAt(g.id).y) - Math.hypot(b.x - gateAt(g.id).x, b.y - gateAt(g.id).y))
      expect(Math.hypot(posts[0]!.x - posts[1]!.x, posts[0]!.y - posts[1]!.y)).toBeGreaterThanOrEqual(30)
    }
  })

  it('keeps the fishing platform, the bench, the arcade and the road walkable', () => {
    for (const s of room.spots) if (s.kind !== 'pool') expect(walked(s.at.x, s.at.y, s.reach), `${s.kind} at ${s.at.x},${s.at.y}`).toBe(true)
    for (const d of room.doors) expect(walked(d.at.x + d.at.w / 2, d.at.y + d.at.h / 2, Math.max(d.at.w, d.at.h)), `door to ${d.to}`).toBe(true)
    // The arcade's landing leads on to the rink.
    expect(walked(383, 154)).toBe(true)
  })

  it('stands its own pieces on ground it keeps walkers off, clear of the town\'s', () => {
    const solids = NATAL_LAYOUT.pier.solids
    const kept = (x: number, y: number) => solids.some((s) => [0, 3, 6, 9].some((up) => inShape(s, x, y - up)))
    for (const p of PIER_PROPS) expect(kept(p.x, p.y), `${p.art} at ${p.x},${p.y}`).toBe(true)
    for (const g of GIFT_PILES) expect(kept(g.x, g.y), `presents at ${g.x},${g.y}`).toBe(true)
    expect(kept(RINK_HUT.keeper.x, RINK_HUT.keeper.y)).toBe(true)
    expect(kept(SMOOTHER.nook.x, SMOOTHER.nook.y)).toBe(true)
    for (const p of [...PIER_PROPS, ...GIFT_PILES]) {
      expect(onIce(p.x, p.y)).toBe(false)
      for (const t of TOWN_LAYOUT.pier.props) expect(Math.hypot(t.x - p.x, t.y - p.y), `${t.art} at ${t.x},${t.y}`).toBeGreaterThan(14)
    }
  })

  it('has the skaters wait for the smoother off the ice, where nothing stands', () => {
    for (const k of RINK_CAST) {
      expect(onIce(k.wait.x, k.wait.y), k.id).toBe(false)
      expect(free(k.wait.x, k.wait.y), k.id).toBe(true)
    }
  })

  it('lists its lights in the room, the Festa adding its own, and ties the canopy to the poles', () => {
    const lights = pierLights()
    expect(lights.length).toBeGreaterThan(6)
    expect(pierLights(true).length).toBeGreaterThan(lights.length)
    for (const l of pierLights(true)) {
      expect(l.x >= 0 && l.x <= room.w && l.y >= 0 && l.y <= room.h && l.r > 0).toBe(true)
      expect(l.color).toMatch(/^\d+,\d+,\d+$/)
    }
    for (const s of EVE_STRANDS) for (const end of [s.from, s.to]) expect(RINK_POLES.some((p) => p.x === end.x && Math.abs(p.y - end.y) < 40)).toBe(true)
  })
})
