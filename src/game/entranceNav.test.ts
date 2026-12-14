import { describe, expect, it } from 'vitest'
import { ENTRANCE_PIECES, entranceFeet, PLACE_IDS } from '../data/places'
import { TERRAIN } from '../data/terrain'
import { rebuildGrid, spawnEnemy, updateEnemies } from './enemies'
import { entranceRing, roundEntrance } from './entranceNav'
import { createGame } from './game'
import { openEntrance } from './placeEntrance'
import { updateTerrain } from './terrain'

/** The cave's rocky hill around a door at the origin, as `openEntrance` stands it. */
const caveFeet = ENTRANCE_PIECES.cave.flatMap(([piece, dx, dy]) => entranceFeet(piece).map((e) => ({ ...e, x: e.x + dx, y: e.y + dy })))

describe('going round an entrance (roundEntrance)', () => {
  const ring = entranceRing(caveFeet)!
  const out = { x: 0, y: 0 }

  it('leaves a walker that sees its target, or is far off, to go straight', () => {
    expect(roundEntrance(ring, 6, 0, 60, 0, 0, out)).toBe(false)
    expect(roundEntrance(ring, 6, 0, -400, 0, 0, out)).toBe(false)
  })

  it('takes a walker behind the hill round it the shorter way, the middle one too', () => {
    expect(roundEntrance(ring, 6, 30, -60, 0, 0, out)).toBe(true)
    expect(out.x).toBeGreaterThan(30)
    expect(roundEntrance(ring, 6, -30, -60, 0, 0, out)).toBe(true)
    expect(out.x).toBeLessThan(-30)
    expect(roundEntrance(ring, 6, 0, -60, 0, 0, out)).toBe(true)
    expect(out.x).not.toBe(0)
  })
})

describe('walkers chasing a player at an entrance door (WAV-309)', () => {
  const cellKey = (cx: number, cy: number) => ((cx & 0x7fff) << 15) | (cy & 0x7fff)

  it.each(PLACE_IDS)('all reach the player at the %s door from behind it, none stuck on its pieces', (id) => {
    const g = createGame('charmander', { w: 480, h: 270 }, 1234)
    const X = 3000
    const Y = 3000
    // Nothing of the map around: only the entrance stands there.
    const C = TERRAIN.cell
    for (let cy = -6; cy <= 6; cy++) for (let cx = -6; cx <= 6; cx++) g.terrain.cells.set(cellKey(Math.floor(X / C) + cx, Math.floor(Y / C) + cy), null)
    g.player.x = X
    g.player.y = Y
    openEntrance(g, id, { x: X, y: Y })
    g.enemies.length = 0
    const n = 24
    const walkers = Array.from({ length: n }, (_, i) => {
      const a = Math.PI + (i / (n - 1)) * Math.PI
      const e = spawnEnemy(g, 'rattata', X + Math.cos(a) * 160, Y + Math.sin(a) * 160)
      e.speed = 40
      return e
    })
    const reached = new Set<number>()
    const dt = 1 / 60
    for (let t = 0; t < 10 * 60; t++) {
      g.time += dt
      g.now += dt
      rebuildGrid(g)
      updateEnemies(g, dt)
      updateTerrain(g, dt)
      for (const e of walkers) if (Math.hypot(e.x - X, e.y - Y) < 32) reached.add(e.id)
    }
    expect(reached.size).toBe(n)
  })
})
