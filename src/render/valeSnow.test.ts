import { describe, expect, it } from 'vitest'
import { VERSUS } from '../data/versus'
import { laneYAt, MAPS, type MapId } from '../data/versusMaps'
import { onFloor, valeSnowAt, zoneAt } from './vale'
import { shelfBands, snowDrift, snowLie, SURFACE, sweptBy } from './valeSnow'

const MAP_IDS = Object.keys(MAPS) as MapId[]
const DEPTHS = [0.25, 0.5, 0.875, 1]

/** The share of a map's open lane ground (off the paths, the goals and the camps' nests) the snow lies on, sampled on a grid. */
const share = (id: MapId, depth: number) => {
  const map = MAPS[id]
  let open = 0
  let white = 0
  for (let y = -500; y <= 500; y += 7) {
    for (let x = -700; x <= 700; x += 7) {
      if (!onFloor(map.rects, x, y) || zoneAt(map.look, x, y) !== 'lane') continue
      if (Math.abs(Math.abs(y) - laneYAt(map.look.lane, Math.abs(x))) < 40) continue
      if (map.goals.some((goal) => Math.hypot(x - goal.x, y - goal.y) < goal.r + 12)) continue
      if (map.camps.some((camp) => Math.hypot(x - camp.x, y - camp.y) < 44) || map.look.passages.some((p) => Math.abs(x - p.x) < 30)) continue
      open++
      if (valeSnowAt(id, x, y, depth) > 0) white++
    }
  }
  return white / open
}

describe("the Arena's snow", () => {
  it('lies nowhere outside the winter', () => {
    for (const surface of Object.values(SURFACE)) expect(snowLie(surface, 1, 0, 0, false)).toBeLessThan(0)
    for (const id of MAP_IDS) expect(valeSnowAt(id, 0, -MAPS[id].look.laneFrom - 60, 0)).toBeLessThan(0)
  })

  it('gains the open ground as the days go, all of it once the snow is whole', () => {
    for (const id of MAP_IDS) {
      const shares = DEPTHS.map((depth) => share(id, depth))
      for (let i = 1; i < shares.length; i++) expect(shares[i]!).toBeGreaterThanOrEqual(shares[i - 1]!)
      expect(shares[0]!).toBeGreaterThan(0.1)
      expect(shares[0]!).toBeLessThan(0.6)
      expect(shares[shares.length - 1]!).toBe(1)
    }
  })

  it('never settles on the goal zones or the spawn pads', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id]
      const discs = [...map.goals.map((goal) => ({ x: goal.x, y: goal.y, r: goal.r })), ...map.spawn.map((pad) => ({ x: pad.x, y: pad.y, r: VERSUS.spawnPad.r }))]
      for (const depth of DEPTHS) {
        for (const disc of discs) {
          for (let a = 0; a < 12; a++) {
            for (const k of [0, 0.5, 1]) {
              const x = Math.round(disc.x + Math.cos((a / 12) * Math.PI * 2) * disc.r * k)
              const y = Math.round(disc.y + Math.sin((a / 12) * Math.PI * 2) * disc.r * k)
              if (onFloor(map.rects, x, y)) expect(valeSnowAt(id, x, y, depth)).toBeLessThanOrEqual(0)
            }
          }
        }
      }
    }
  })

  it("leaves the lanes' paths, the carpets and the center swept", () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id]
      const { look } = map
      for (const depth of DEPTHS) {
        for (let ax = 0; ax < look.baseX - 20; ax += 13) {
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) expect(valeSnowAt(id, sx * ax, sy * Math.round(laneYAt(look.lane, ax)), depth)).toBeLessThanOrEqual(0)
        }
        for (const sx of [-1, 1]) expect(valeSnowAt(id, sx * look.plaza.spine, 30, depth)).toBeLessThanOrEqual(0)
        expect(valeSnowAt(id, map.center.x + 20, map.center.y + 10, depth)).toBeLessThanOrEqual(0)
      }
    }
  })

  it('holds a whole snow off a swept disc and lets it back in past its rim', () => {
    expect(sweptBy(0, 30)).toBeGreaterThan(1.25)
    expect(sweptBy(30, 30)).toBeGreaterThan(1.25)
    expect(sweptBy(33, 30)).toBeGreaterThan(0)
    expect(sweptBy(40, 30)).toBe(0)
    // The deepest a drift lies is under what a sweep takes off.
    let most = 0
    for (let y = 0; y < 400; y += 9) for (let x = 0; x < 400; x += 9) most = Math.max(most, snowLie(SURFACE.ground, snowDrift(x, y), 1, 0, false))
    expect(most).toBeLessThan(sweptBy(0, 30))
  })

  it('keeps the wet sand by the water bare and freezes the surf a band at a time', () => {
    expect(snowLie(SURFACE.ground, 1, 0.875, 1, true)).toBeLessThan(0)
    expect(snowLie(SURFACE.ground, 1, 0.875, 0, true)).toBeGreaterThan(0)
    expect(shelfBands(0.25)).toBe(1)
    expect(shelfBands(1)).toBe(3)
  })
})
