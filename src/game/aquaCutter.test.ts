import { describe, expect, it } from 'vitest'
import * as dm from '../engine/dmath'
import { createGame, step } from './game'
import { recomputeStats } from './leveling'
import { NO_RANKS } from './meta'
import { maxMoveLevel, withBranch, type MoveId } from './moves'
import { startGame, TICK, type ReplayStart } from './replay'
import { spawnWaveBoss } from './spawner'
import { setFork, setMove, startTraining } from './training'
import type { Game } from './types'

/**
 * WAV-310: evolving Water Shuriken (Quick Claw) must never be a step down.
 * Aqua Cutter at Lv 1 is measured against a maxed Water Shuriken on each of
 * its four fork paths, against one foe and against a group.
 */

const START: ReplayStart = { seed: 5, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }
const PATHS = [[0, 0], [0, 1], [1, 0], [1, 1]] as const
type Path = (typeof PATHS)[number]
type Move = { id: MoveId; level: number; path: Path | null }

const shuriken = (path: Path): Move => ({ id: 'waterShuriken', level: maxMoveLevel('waterShuriken'), path })
const CUTTER: Move = { id: 'aquaCutter', level: 1, path: null }
const pathOf = (m: Move) => (m.path ? withBranch(withBranch(0, 4, m.path[0]), 7, m.path[1]) : 0)

/** Damage a second at the Dojo, the dummies standing or circling the player at a horde's pace. */
const dojo = (m: Move, count: number, moving: boolean, secs = 10) => {
  const g = createGame('squirtle', START.view, 7)
  startTraining(g, 'wobbuffet', count)
  g.player.moves.length = 0
  setMove(g, m.id, m.level)
  if (m.path) {
    setFork(g, m.id, 4, m.path[0])
    setFork(g, m.id, 7, m.path[1])
  }
  const posts = g.training!.posts
  const start = posts.map((q) => ({ x: q.x, y: q.y }))
  for (let i = 0; i < secs / TICK; i++) {
    if (moving) {
      const a = i * TICK * 0.5
      posts.forEach((q, j) => {
        const s = start[j]!
        q.x = s.x * dm.cos(a) - s.y * dm.sin(a)
        q.y = s.x * dm.sin(a) + s.y * dm.cos(a)
      })
    }
    step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
  }
  return (g.player.damageByMove[m.id] ?? 0) / secs
}

/**
 * Useful damage a second (no overkill) in a real run at `minute`, holding only
 * the move, kept alive and walking a circle. With `boss`, a duel: a wave boss
 * too sturdy to fall, the horde swept off every tick.
 */
const field = (m: Move, minute: number, boss: 'snorlax' | null, secs = 15) => {
  const g: Game = startGame(START)
  const p = g.player
  g.time = minute * 60
  const playing = () => {
    Object.assign(g, { phase: 'playing' })
    Object.assign(p, { phase: 'playing', pendingLevelUps: 0, offers: [] })
    p.hp = p.stats.maxHp
  }
  playing()
  p.items = []
  p.moves = [{ id: m.id, level: m.level, cooldown: 0.2, path: pathOf(m) }]
  recomputeStats(g)
  if (boss) spawnWaveBoss(g, boss, g.time)
  const bossId = g.bossId
  for (const e of g.enemies) if (e.id === bossId) e.hp = e.maxHp = 1e6
  let useful = 0
  const hp = new Map<number, number>()
  for (let i = 0; i < secs / TICK; i++) {
    if (boss) g.enemies.splice(0, g.enemies.length, ...g.enemies.filter((e) => e.id === bossId))
    hp.clear()
    for (const e of g.enemies) if (e.dying < 0) hp.set(e.id, e.hp)
    const a = i * TICK * 0.6
    step(g, { move: { x: dm.cos(a), y: dm.sin(a) }, special: false }, TICK)
    for (const e of g.enemies) {
      const before = hp.get(e.id)
      if (before === undefined) continue
      useful += Math.max(0, before - Math.max(0, e.hp))
      hp.delete(e.id)
    }
    // Whoever fainted and was cleared off this tick gave all it had left.
    for (const before of hp.values()) useful += before
    playing()
  }
  return useful / secs
}

const best = (measure: (m: Move) => number) => Math.max(...PATHS.map((path) => measure(shuriken(path))))

describe('Aqua Cutter against the Water Shuriken it evolves from', () => {
  it('outdoes every fork of a maxed Water Shuriken on one foe', () => {
    expect(dojo(CUTTER, 1, false)).toBeGreaterThan(best((m) => dojo(m, 1, false)))
    expect(field(CUTTER, 5, 'snorlax')).toBeGreaterThan(best((m) => field(m, 5, 'snorlax')))
  })

  it('outdoes every fork of a maxed Water Shuriken on a group', () => {
    expect(dojo(CUTTER, 8, true)).toBeGreaterThan(best((m) => dojo(m, 8, true)))
    expect(field(CUTTER, 8, null)).toBeGreaterThan(best((m) => field(m, 8, null)))
  })
})
