import { describe, expect, it } from 'vitest'
import { SAFARI_HABITAT_IDS } from '../../data/safari'
import { MAP_H, MAP_W, PLAZA, SAFARI_MAPS, TILE } from '../../data/safariMaps'
import { behindPlaza, buildWorld, tallTileAt, walkable, type SafariWorld } from './safariWorld'

const STEP = 6

/** Every spot a walker can reach from the spawn, on a grid of `STEP` px (`walk` may close more of the map). */
const flood = (w: SafariWorld, walk = (x: number, y: number) => walkable(w, x, y)) => {
  const key = (x: number, y: number) => y * 10000 + x
  const start = { x: Math.round((PLAZA.spawn.x * TILE) / STEP) * STEP, y: Math.round((PLAZA.spawn.y * TILE) / STEP) * STEP }
  const seen = new Set([key(start.x, start.y)])
  const open = [start]
  while (open.length > 0) {
    const { x, y } = open.pop()!
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]] as const) {
      const nx = x + dx
      const ny = y + dy
      if (seen.has(key(nx, ny)) || !walk(nx, ny)) continue
      seen.add(key(nx, ny))
      open.push({ x: nx, y: ny })
    }
  }
  return seen
}

describe.each(SAFARI_HABITAT_IDS)('the %s preserve', (habitat) => {
  const world = buildWorld(SAFARI_MAPS[habitat])

  it('lets a walker stand at the spawn', () => {
    expect(walkable(world, PLAZA.spawn.x * TILE, PLAZA.spawn.y * TILE)).toBe(true)
  })

  it('walks in along open ground and stops in front of the arch, clear of its threshold', () => {
    const x = PLAZA.entry.x * TILE
    for (let y = PLAZA.spawn.y * TILE; y >= PLAZA.entry.y * TILE; y -= 2) expect(walkable(world, x, y)).toBe(true)
    // The arch's art ends 4 px below its anchor.
    expect(PLAZA.entry.y * TILE).toBeGreaterThan(PLAZA.gate.y * TILE + 4)
    expect(behindPlaza(x, PLAZA.entry.y * TILE)).toBe(false)
  })

  it('reaches both sides of the arch', () => {
    const seen = [...flood(world)].map((k) => ({ x: k % 10000, y: Math.floor(k / 10000) }))
    const inArch = seen.filter((p) => Math.abs(p.x - PLAZA.gate.x * TILE) < PLAZA.gate.posts * TILE)
    expect(inArch.some((p) => p.y < (PLAZA.gate.y - 3) * TILE)).toBe(true)
    expect(inArch.some((p) => p.y > (PLAZA.gate.y + 3) * TILE)).toBe(true)
  })

  it('has plenty of tall grass, nearly all of it reachable', () => {
    expect(world.tallList.length).toBeGreaterThan(90)
    const seen = flood(world)
    const reachedTiles = new Set<number>()
    for (const k of seen) {
      const x = k % 10000
      const y = (k - x) / 10000
      const tile = tallTileAt(world, x, y)
      if (tile >= 0) reachedTiles.add(tile)
    }
    expect(reachedTiles.size / world.tallList.length).toBeGreaterThan(0.9)
  })

  it('lands every bridge on footing at both ends, across its whole width', () => {
    for (const b of world.bridges) {
      const horizontal = b.y0 === b.y1
      // Just past each end, at every point across the planks, so a walker off the middle steps off too.
      for (const side of [-12, -6, 0, 6, 12]) {
        for (const past of [4, 10]) {
          const start = horizontal ? [b.x0 * TILE - past, b.y0 * TILE + side] : [b.x0 * TILE + side, b.y0 * TILE - past]
          const end = horizontal ? [b.x1 * TILE + past, b.y1 * TILE + side] : [b.x1 * TILE + side, b.y1 * TILE + past]
          expect(walkable(world, start[0]!, start[1]!), `${habitat} bridge ${JSON.stringify(b)} start, ${side} across`).toBe(true)
          expect(walkable(world, end[0]!, end[1]!), `${habitat} bridge ${JSON.stringify(b)} end, ${side} across`).toBe(true)
        }
      }
    }
  })

  it('keeps every bridge clear to walk along, end to end', () => {
    for (const b of world.bridges) {
      const horizontal = b.y0 === b.y1
      const [from, to] = horizontal ? [b.x0 * TILE, b.x1 * TILE] : [b.y0 * TILE, b.y1 * TILE]
      for (let along = from; along <= to; along += 4) {
        for (const side of [-8, 0, 8]) {
          const [x, y] = horizontal ? [along, b.y0 * TILE + side] : [b.x0 * TILE + side, along]
          expect(walkable(world, x, y), `${habitat} bridge ${JSON.stringify(b)} at ${x},${y}`).toBe(true)
        }
      }
    }
  })

  it('stays inside the map', () => {
    expect(walkable(world, 0, 0)).toBe(false)
    expect(walkable(world, MAP_W * TILE, MAP_H * TILE)).toBe(false)
  })
})

describe('the marsh', () => {
  const world = buildWorld(SAFARI_MAPS.marsh)
  const grassReached = (seen: Set<number>) => {
    const tiles = new Set<number>()
    for (const k of seen) {
      const x = k % 10000
      const tile = tallTileAt(world, x, (k - x) / 10000)
      if (tile >= 0) tiles.add(tile)
    }
    return tiles
  }

  it('walls its plaza: no grass is reached without crossing the arch', () => {
    const arch = (x: number, y: number) => Math.abs(x - PLAZA.gate.x * TILE) < 3 * TILE && Math.abs(y - PLAZA.gate.y * TILE) < 0.6 * TILE
    expect(grassReached(flood(world, (x, y) => !arch(x, y) && walkable(world, x, y))).size).toBe(0)
  })

  it('reaches each of its four grass patches across the island', () => {
    const seen = flood(world)
    for (const [x, y] of [[9, 24.5], [33, 22.5], [9.5, 9.5], [32.5, 9]] as const) {
      const near = [...seen].some((k) => Math.hypot((k % 10000) - x * TILE, Math.floor(k / 10000) - y * TILE) < TILE)
      expect(near, `grass at ${x},${y}`).toBe(true)
    }
  })
})
