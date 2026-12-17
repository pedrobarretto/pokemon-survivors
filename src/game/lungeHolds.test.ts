import { describe, expect, it } from 'vitest'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import { LANDMARK } from '../data/landmarks'
import { RAID } from '../data/tera'
import { holdsCarry, updateAttacks } from './attacks'
import { spawnEnemy } from './enemies'
import { step } from './game'
import { spawnMapEvent } from './mapEvents'
import { MOVES } from './moves'
import { NO_RANKS } from './meta'
import { startGame, TICK, type ReplayStart } from './replay'
import { openDen } from './teraRaid'
import { featureAt } from './terrain'
import type { Game } from './types'

/**
 * WAV-308: a lunge (Flame Charge, Aqua Step) ends on a spot that fills by
 * standing instead of carrying the player past it (`holdsCarry`): Natal's pine
 * and Delibird, and again WAV-139's cottage chest and Tera Raid den. The
 * special's dash (Flare Blitz) and chain jumps (Aerial Ace) stop there too.
 */
const START: ReplayStart = { seed: 12, starter: 'charmander', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

const run = (christmas: string | null, starter: ReplayStart['starter'] = 'charmander') => {
  const g = startGame({ ...START, starter, ...(christmas === null ? {} : { christmas }) })
  g.phase = 'playing'
  g.player.offers = []
  g.player.pendingLevelUps = 0
  return g
}

/** Flame Charge cast for real at a crowd 120 px to the right, then played out: where the player lands. */
const charge = (g: Game, from: { x: number; y: number }) => {
  const p = g.player
  Object.assign(p, { x: from.x, y: from.y, moving: false })
  g.enemies.length = 0
  g.attacks.length = 0
  for (let i = 0; i < 4; i++) spawnEnemy(g, 'rattata', from.x + 120, from.y + (i - 1.5) * 6)
  const def = MOVES.flameCharge
  def.fire(g, { ...def.base, status: def.status ?? null, mods: 0 }, { id: 'flameCharge', level: 1, cooldown: def.base.cooldown })
  for (let t = 0; t < 0.6; t += TICK) updateAttacks(g, TICK)
  return { x: p.x, y: p.y }
}

/** The first cottage around the run's start, with its chest. */
const cottage = (g: Game) => {
  for (let r = 0; r < 20; r++) {
    for (let cy = -r; cy <= r; cy++) {
      for (let cx = -r; cx <= r; cx++) {
        const lm = featureAt(g.terrain.seed, cx, cy)?.landmark
        if (lm?.id === 'cottage' && lm.treasure) return { lm, chest: lm.treasure }
      }
    }
  }
  throw new Error('no cottage')
}

const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

describe('a lunge stops on a spot that fills by standing (holdsCarry)', () => {
  it('without one in the way, Flame Charge carries the player onto the crowd', () => {
    const g = run('2026-12-14')
    const end = charge(g, { x: 0, y: 0 })
    expect(end.x).toBeGreaterThan(100)
  })

  it("holds at an unlit pine of a Christmas run, not once it's lit", () => {
    const g = run('2026-12-14')
    const ev = spawnMapEvent(g, 'lightPine', 60, 0)
    const reach = CHRISTMAS_RUN.pine.radius + g.player.radius
    const at = (dx: number) => ({ x: ev.x + dx, y: ev.y, radius: g.player.radius })
    expect(holdsCarry(g, at(reach - 2))).toBe(true)
    expect(holdsCarry(g, at(reach + 2))).toBe(false)
    expect(far(charge(g, { x: 0, y: 0 }), ev)).toBeLessThan(reach)
    ev.state.lit = CHRISTMAS_RUN.pine.shine
    expect(holdsCarry(g, at(0))).toBe(false)
  })

  it('holds with Delibird viajante while the sack can pay for a trade', () => {
    const g = run('2026-12-14')
    const C = CHRISTMAS_RUN.courier
    const ev = spawnMapEvent(g, 'courier', 60, 0)
    const reach = C.radius + g.player.radius
    const at = (dx: number) => ({ x: ev.x + dx, y: ev.y, radius: g.player.radius })
    g.christmas!.presents = C.cost
    expect(holdsCarry(g, at(reach - 2))).toBe(true)
    expect(holdsCarry(g, at(reach + 2))).toBe(false)
    expect(far(charge(g, { x: 0, y: 0 }), ev)).toBeLessThan(reach)
    // A sack too short to trade has nothing to wait for.
    g.christmas!.presents = C.cost - 1
    expect(holdsCarry(g, at(0))).toBe(false)
    ev.gone = 0
    g.christmas!.presents = C.cost
    expect(holdsCarry(g, at(0))).toBe(false)
  })

  it("still holds at a cottage's shut chest (the Oficina do Delibird in a Christmas run) and a Tera Raid den's mouth", () => {
    for (const day of [null, '2026-12-14']) {
      const g = run(day)
      const { chest } = cottage(g)
      const near = LANDMARK.treasureRadius + g.player.radius * 0.5
      expect(far(charge(g, { x: chest.x - 60, y: chest.y }), chest)).toBeLessThan(near)
      const den = { x: chest.x + 4000, y: chest.y }
      openDen(g, { boss: 'raidGarchomp', tera: 'ice', stars: 5 }, den)
      expect(far(charge(g, { x: den.x - 60, y: den.y }), den)).toBeLessThan(RAID.door)
    }
  })
})

/** The special pressed once, facing right from the start, then played out through `step`: where the player ends. */
const special = (g: Game) => {
  const p = g.player
  g.enemies.length = 0
  p.facing = { x: 1, y: 0 }
  step(g, { move: { x: 0, y: 0 }, special: true }, TICK)
  for (let t = 0; t < 1.5; t += TICK) step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
  return { x: p.x, y: p.y }
}

describe("the special's dash and chain jumps stop there too", () => {
  // Charmander's Flare Blitz dashes; Starly's Aerial Ace jumps in a chain (ahead, with no foe in reach).
  for (const starter of ['charmander', 'starly'] as const) {
    it(`${starter}: carried well ahead on open ground`, () => {
      const g = run('2026-12-14', starter)
      const from = { x: g.player.x, y: g.player.y }
      expect(special(g).x - from.x).toBeGreaterThan(60)
    })

    it(`${starter}: ends at an unlit pine, at Delibird, at a cottage's chest and in a Tera Raid den's mouth`, () => {
      const pine = run('2026-12-14', starter)
      const a = spawnMapEvent(pine, 'lightPine', pine.player.x + 30, pine.player.y)
      expect(far(special(pine), a)).toBeLessThan(CHRISTMAS_RUN.pine.radius + pine.player.radius)

      const courier = run('2026-12-14', starter)
      courier.christmas!.presents = CHRISTMAS_RUN.courier.cost
      const b = spawnMapEvent(courier, 'courier', courier.player.x + 30, courier.player.y)
      expect(far(special(courier), b)).toBeLessThan(CHRISTMAS_RUN.courier.radius + courier.player.radius)

      const house = run(null, starter)
      const { chest } = cottage(house)
      Object.assign(house.player, { x: chest.x - 30, y: chest.y })
      expect(far(special(house), chest)).toBeLessThan(LANDMARK.treasureRadius + house.player.radius * 0.5)

      const raid = run(null, starter)
      const den = { x: raid.player.x + 30, y: raid.player.y }
      openDen(raid, { boss: 'raidGarchomp', tera: 'ice', stars: 5 }, den)
      special(raid)
      // Held in its mouth, the player stood there long enough to be stepped into the hollow.
      expect(raid.raid.arena).not.toBeNull()
    })
  }
})
