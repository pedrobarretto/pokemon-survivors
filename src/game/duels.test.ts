import { describe, expect, it } from 'vitest'
import { DUEL, SWORD_DUELS } from '../data/quests'
import { EVENTS, RUN_LENGTH } from '../data/waves'
import { SWORDS } from '../data/legends'
import type { SwordId } from '../data/legends'
import { holdsCarry } from './attacks'
import { createDuel, updateDuel, type DuelState } from './duels'
import { spawnEnemy } from './enemies'
import { startEndless } from './endless'
import { createGame, step } from './game'
import { TICK } from './replay'
import { isManual, type MoveId } from './moves'
import type { Game } from './types'
import { surprisesOf } from './winterBossCast'

/** A run with `sword` waiting where the player stands, a crowd 70 px off for the lunges to go for. */
const waiting = (sword: SwordId, move: MoveId, time = 0) => {
  const g = createGame('charmander', { w: 480, h: 270 }, 1234)
  g.phase = 'playing'
  setClock(g, time)
  const p = g.player
  p.moves = [{ id: move, level: 1, cooldown: 0 }]
  g.quests.duel = { ...createDuel(sword), stage: 'waiting', x: Math.round(p.x), y: Math.round(p.y), left: DUEL.wait }
  for (let i = 0; i < 6; i++) spawnEnemy(g, 'rattata', p.x + 70 + (i % 3) * 6, p.y + (i - 3) * 6)
  return g
}

describe('a Sword waiting for its duel', () => {
  it('holds a lunge in its circle while it waits, not before it shows nor once the duel is on (holdsCarry)', () => {
    const g = waiting('cobalion', 'quickAttack')
    const d = g.quests.duel!
    const at = (dx: number) => ({ x: d.x + dx, y: d.y, radius: g.player.radius })
    expect(holdsCarry(g, at(DUEL.circle - 2))).toBe(true)
    expect(holdsCarry(g, at(DUEL.circle + 2))).toBe(false)
    for (const stage of ['hidden', 'dueling', 'done'] as const) {
      d.stage = stage
      expect(holdsCarry(g, at(0))).toBe(false)
    }
  })

  it('starts for a player standing in its circle with Flame Charge, Aqua Step or Quick Attack', () => {
    const cases = [
      ['cobalion', 'flameCharge'],
      ['terrakion', 'aquaStep'],
      ['virizion', 'quickAttack'],
    ] as const
    for (const [sword, move] of cases) {
      const g = waiting(sword, move)
      lungeIn(g, sword, move)
    }
  })

  it('starts for a lunging player in the last seconds before Onix is too close for it', () => {
    const cases = [
      ['cobalion', 'flameCharge'],
      ['terrakion', 'aquaStep'],
      ['virizion', 'quickAttack'],
    ] as const
    for (const [sword, move] of cases) {
      // Just time enough left to stand in the circle and still fit the test before Onix.
      const g = waiting(sword, move, bossAfter(DUEL.from) - SWORD_DUELS[sword].test.time - DUEL.clear - DUEL.stand - 0.5)
      lungeIn(g, sword, move)
    }
  })
})

/** Steps a full run with `sword` waiting where the player stands and `move` trying to carry them off: the duel starts. */
const lungeIn = (g: Game, sword: SwordId, move: MoveId) => {
  {
    {
      let lunged = false
      for (let t = 0; t < DUEL.stand + 1 && g.quests.duel!.stage === 'waiting'; t += TICK) {
        // Quick Attack and Flame Charge wait for the lunge button: the player keeps pressing it.
        step(g, { move: { x: 0, y: 0 }, special: false, lunge: isManual(move) }, TICK)
        lunged ||= g.attacks.some((a) => a.move === move && a.motion.kind === 'lunge')
      }
      // The move did try to carry the player off: the circle held them.
      expect(lunged, `${move} lunged`).toBe(true)
      expect(g.quests.duel!.stage, `${sword} with ${move}`).toBe('dueling')
    }
  }
}

/** A quiet solo run at `time` with `sword`'s duel hidden, the player in a biome that fits it. */
const quiet = (sword: SwordId, time: number, again = false, seed = 1234) => {
  const g = createGame('charmander', { w: 480, h: 270 }, seed)
  g.phase = 'playing'
  g.player.biome = SWORD_DUELS[sword].biomes[0]
  g.quests.duel = createDuel(sword, seed, again)
  setClock(g, time)
  return g
}

/** Moves the run's clock to `time`, the wave events before it spent. */
const setClock = (g: Game, time: number) => {
  g.time = time
  const next = EVENTS.findIndex((e) => e.at > time)
  g.nextEvent = next < 0 ? EVENTS.length : next
}

/** The run time of the first wave boss due at or after `time`. */
const bossAfter = (time: number) => EVENTS.find((e) => e.kind === 'boss' && e.at >= time)!.at

/** Ticks the duel alone (no horde, no spawner) until `time`, the player stepping into a waiting circle from `arrive` on. */
const runTo = (g: Game, time: number, arrive = 0): DuelState => {
  const d = g.quests.duel!
  while (g.time < time && d.stage !== 'dueling' && d.stage !== 'done') {
    if (d.stage === 'waiting' && g.time >= arrive) {
      g.player.x = d.x
      g.player.y = d.y
    }
    updateDuel(g, TICK)
    setClock(g, g.time + TICK)
  }
  return d
}

describe('a Sword of Justice and the wave bosses (WAV-240)', () => {
  it('Virizion waiting in the meadow before Onix starts its duel for a player standing in its circle at 2:10', () => {
    // The report: the circle showed ahead after 1:40 and the player stood in it from 2:10 on, with Onix due at 2:30.
    const g = quiet('virizion', DUEL.from)
    g.player.biome = 'meadow'
    const d = runTo(g, bossAfter(DUEL.from), 130)
    // Either it never showed before Onix, or standing in it started the duel.
    expect(['hidden', 'dueling']).toContain(d.stage)
  })
})

/** The next boss a duel must keep clear of after `time` in `g`: a wave boss, a Christmas run's surprise, the endless Arceus. */
const nextBoss = (g: Game, time: number) =>
  Math.min(
    EVENTS.find((e) => e.kind === 'boss' && e.at > time)?.at ?? Infinity,
    ...(g.christmas?.blizzard.surprises.map((s) => s.at) ?? []),
    g.endless?.reaperAt ?? Infinity,
  )

/**
 * Offers `sword`'s duel at every `step` s from `from` to `to` on `g` and walks
 * into the circle `arrive` s after it shows: it either left before the
 * player got there, or it started, with its whole test clear of the next boss.
 */
const sweep = (g: Game, sword: SwordId, from: number, to: number, step = 3) => {
  const test = SWORD_DUELS[sword].test
  let offered = 0
  let started = 0
  // A surprise boss comes on its time and is beaten (`updateWinterBosses`, which this doesn't run): only the ones still to come wait.
  const surprises = g.christmas?.blizzard.surprises.slice() ?? []
  for (let at = from; at < to; at += step) {
    for (const arrive of [0, 6, 14, 22, 30, 38]) {
      if (g.christmas) g.christmas.blizzard.surprises = surprises.filter((s) => s.at > at)
      g.quests.duel = createDuel(sword)
      g.enemies.length = 0
      g.bossId = null
      setClock(g, at)
      const d = g.quests.duel
      while (d.stage === 'hidden' && g.time < at + DUEL.dwell + 1) {
        updateDuel(g, TICK)
        setClock(g, g.time + TICK)
      }
      if (d.stage !== 'waiting') continue
      offered++
      // The tick it showed on (the clock has moved one since).
      const shown = g.time - TICK
      expect(d.left, `${sword} shown at ${shown}`).toBeGreaterThanOrEqual(DUEL.least - TICK)
      expect(shown + d.left + test.time + DUEL.clear).toBeLessThanOrEqual(nextBoss(g, shown) + 1e-6)
      const reach = shown + arrive
      const after = runTo(g, shown + DUEL.wait + 1, reach)
      if (after.stage === 'done') {
        // Gone before the player could have stood in it long enough.
        expect(g.time, `${sword} shown at ${shown}, reached at ${reach}`).toBeLessThan(reach + DUEL.stand + 2 * TICK)
        continue
      }
      expect(after.stage, `${sword} shown at ${shown}, reached at ${reach}`).toBe('dueling')
      started++
      const began = g.time - TICK
      expect(began + test.time + DUEL.clear).toBeLessThanOrEqual(nextBoss(g, began) + 1e-6)
    }
  }
  return { offered, started }
}

describe('a Sword of Justice keeps its duel clear of the bosses', () => {
  for (const sword of SWORDS) {
    it(`${sword}: a circle on screen always starts for a player standing in it, and its test ends before the next wave boss`, () => {
      const r = sweep(quiet(sword, DUEL.from), sword, DUEL.from, RUN_LENGTH)
      expect(r.offered).toBeGreaterThan(0)
      expect(r.started).toBeGreaterThan(0)
    })
  }

  it('is never offered before Onix: no circle there could last for a test', () => {
    for (const sword of SWORDS) {
      const g = quiet(sword, DUEL.from)
      const d = runTo(g, bossAfter(DUEL.from))
      expect(d.stage, sword).toBe('hidden')
    }
  })

  it('keeps clear of a Christmas run\'s surprise bosses too (Delibird Noel, the Christmas Night\'s guest)', () => {
    const seed = Array.from({ length: 400 }, (_, i) => i + 1).find((s) => surprisesOf(s, true).length === 2)!
    for (const sword of SWORDS) {
      const g = createGame('charmander', { w: 480, h: 270 }, seed, undefined, undefined, { christmas: '2026-12-23' })
      g.phase = 'playing'
      g.player.biome = SWORD_DUELS[sword].biomes[0]
      expect(g.christmas?.blizzard.surprises.length).toBe(2)
      const r = sweep(g, sword, DUEL.from, RUN_LENGTH)
      expect(r.started).toBeGreaterThan(0)
    }
  })

  it('keeps clear of the endless mode\'s Arceus', () => {
    for (const sword of SWORDS) {
      const g = quiet(sword, RUN_LENGTH + 1)
      g.endless = startEndless(RUN_LENGTH + 1)
      const r = sweep(g, sword, RUN_LENGTH + 1, g.endless.reaperAt + 60)
      expect(r.started).toBeGreaterThan(0)
    }
  })

  it('starts the same way for a Sword back for its shiny, which comes shiny, and for one met for the first time, which never does', () => {
    const seed = Array.from({ length: 2000 }, (_, i) => i + 1).find((s) => createDuel('virizion', s, true).shiny === true)!
    for (const sword of SWORDS) {
      for (const again of [false, true]) {
        const g = quiet(sword, bossAfter(DUEL.from) + 30, again, seed)
        const d = runTo(g, bossAfter(DUEL.from) + 120, 0)
        expect(d.stage, `${sword} again=${again}`).toBe('dueling')
        const body = g.enemies.find((e) => e.id === d.body)!
        expect(body.kind).toBe(sword)
        expect(body.shiny === true, `${sword} again=${again}`).toBe(again && d.shiny === true)
        if (again) expect(d.shiny).toBe(createDuel(sword, seed, true).shiny)
      }
    }
  })
})
