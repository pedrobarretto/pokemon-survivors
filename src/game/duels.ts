import { dirTo, TAU } from '../engine/math'
import { momentBusy } from './legendMoments'
import { hash2, range } from '../engine/rng'
import { WAVE_LEGEND_SHINY } from '../data/legendBosses'
import { ENEMIES } from '../data/enemies'
import type { SwordId } from '../data/legends'
import { DUEL, SWORD_DUELS, type DuelTest } from '../data/quests'
import { EVENTS } from '../data/waves'
import { phasesOf } from './bossFight'
import { killEnemy } from './combat'
import { burst, shakeScreen } from './effects'
import { despawnEnemy, spawnEnemy } from './enemies'
import { standing } from './players'
import { riftScale } from './rift'
import { roomOf } from './room'
import { clearSpot, footOf } from './terrain'
import type { Enemy, Game, Player } from './types'
import * as dm from '../engine/dmath'

/**
 * The Swords of Justice's duels (`DUEL`, `SWORD_DUELS` in `data/quests.ts`):
 * a run whose seed brings a Sword has it wait in a biome that fits it. Once
 * the player has lingered in one, it shows up ahead and waits; standing in its
 * circle starts the duel: a ring closes around both (the horde kept out of
 * it) and the Sword fights (its phase in `SWORD_PHASES`) while it tests the
 * player: Cobalion's defense (hold out with your HP up), Terrakion's power
 * (beat it in time), Virizion's speed (step on its leaf marks in time).
 * Passing (or knocking it out) catches it (`legendBeaten`); failing sends it
 * away, to wait in a later run. Caught, it keeps waiting in the save's runs
 * until its shiny is caught too (`WildStart.again`, `stillDuels` in
 * `questSave.ts`), shiny one duel in `WAVE_LEGEND_SHINY`; the normal one
 * stays caught.
 */

/** Where the duel is: still to come (`hidden`), the Sword waiting for the player, the duel on, or over. */
export type DuelStage = 'hidden' | 'waiting' | 'dueling' | 'done'

export type DuelState = {
  sword: SwordId
  stage: DuelStage
  /** Seconds the player has spent in a biome that fits the Sword (hidden). */
  dwell: number
  /** The circle's (and then the ring's) center. */
  x: number
  y: number
  /** Seconds left: of the wait, then of the test. */
  left: number
  /** Seconds stood in the circle (it drains outside). */
  stand: number
  /** The Sword's body in the duel (-1 before). */
  body: number
  /** The speed test: marks stepped on, and where the next one waits. */
  marks: number
  mark: { x: number; y: number } | null
  /** Already caught: back only for its shiny (`WildStart.again`), and whether it comes shiny this run; both absent otherwise, so a first duel's state is as before. */
  again?: true
  shiny?: true
}

/** The moments the shell hears of. */
export type DuelMoment = 'waiting' | 'began' | 'mark' | 'passed' | 'failed' | 'left'

/**
 * A run's duel. `again`: the Sword is already caught and back for its shiny,
 * which it brings one time in `WAVE_LEGEND_SHINY` (drawn from the seed apart
 * from the run's rng); a first duel's Sword never comes shiny.
 */
export const createDuel = (sword: SwordId, seed = 0, again = false): DuelState => ({
  sword,
  stage: 'hidden',
  dwell: 0,
  x: 0,
  y: 0,
  left: 0,
  stand: 0,
  body: -1,
  marks: 0,
  mark: null,
  ...(again ? { again: true as const } : {}),
  ...(again && hash2(seed, 12, 4421) < WAVE_LEGEND_SHINY ? { shiny: true as const } : {}),
})

const notify = (g: Game, d: DuelState, moment: DuelMoment) => g.events.push({ kind: 'duel', sword: d.sword, moment })

/** The test of `sword`'s duel. */
export const duelTest = (sword: SwordId): DuelTest => SWORD_DUELS[sword].test

/**
 * Seconds until the next boss comes onto the open map: the next wave boss,
 * a Christmas run's next surprise boss (`updateWinterBosses`; one due and
 * held counts as now) or the endless mode's Arceus. Infinity with none.
 */
const bossIn = (g: Game) => {
  let at = Infinity
  for (let i = g.nextEvent; i < EVENTS.length; i++) {
    const e = EVENTS[i]!
    if (e.kind !== 'boss') continue
    at = e.at
    break
  }
  const surprise = g.christmas?.blizzard.surprises[0]
  if (surprise !== undefined) at = Math.min(at, surprise.at)
  if (g.endless !== null && g.endless.reaperId === null) at = Math.min(at, g.endless.reaperAt)
  return at - g.time
}

/** How long a duel can still wait to start: its whole test, and `DUEL.clear` s more, must end before the next boss comes. */
const startsWithin = (g: Game, test: DuelTest) => bossIn(g) - test.time - DUEL.clear

/** A duel may be offered or start: the open map, no boss or legendary scene, no other legend moment under way (a rift on its way, a Tera den, a roamer, the temple waking). */
const calm = (g: Game) => roomOf(g) === null && g.bossId === null && g.legendScene === null && !momentBusy(g, 'duel')

/** The Sword shows up ahead of the player and waits, never past the moment its duel could still start (`startsWithin`). */
const show = (g: Game, d: DuelState, within: number) => {
  const p = g.player
  const ahead = DUEL.distance[0] + (DUEL.distance[1] - DUEL.distance[0]) / 2
  const spot = clearSpot(g, { x: p.x + p.facing.x * ahead, y: p.y + p.facing.y * ahead }, 30)
  d.x = dm.round(spot.x)
  d.y = dm.round(spot.y)
  d.stage = 'waiting'
  d.left = Math.min(DUEL.wait, within)
  d.stand = 0
  burst(g, d.x, d.y - 16, { colors: ['#ffffff', '#f8e070', '#c8d8f0'], count: 30, speed: 110, ttl: 0.6 })
  notify(g, d, 'waiting')
}

const begin = (g: Game, d: DuelState) => {
  const def = ENEMIES[d.sword]
  const e = spawnEnemy(g, d.sword, d.x, d.y - 36)
  e.hp = e.maxHp = dm.round(def.hp * riftScale(g.time).hp * DUEL.hp[g.difficulty] * SWORD_DUELS[d.sword].hp)
  e.xp = 0
  if (d.shiny) e.shiny = true
  d.body = e.id
  g.bossId = e.id
  d.stage = 'dueling'
  d.left = duelTest(d.sword).time
  d.marks = 0
  d.mark = null
  shakeScreen(g, 6, 'team')
  burst(g, d.x, d.y - 10, { colors: ['#ffffff', '#f8e070'], count: 60, speed: 200, ttl: 0.6 })
  notify(g, d, 'began')
}

/** The duel is over: passed (the Sword is caught where it stands) or failed (it leaves). */
const end = (g: Game, d: DuelState, e: Enemy | undefined, passed: boolean) => {
  d.stage = 'done'
  d.mark = null
  if (g.bossId === d.body) g.bossId = null
  if (e && e.dying < 0) {
    if (passed) {
      // Through its last phase at once, so it falls now (`holdsOn`) and its capture plays.
      if (e.fight) e.fight.phase = (phasesOf(e.kind)?.length ?? 1) - 1
      killEnemy(g, e)
    } else {
      burst(g, e.x, e.y - 14, { colors: ['#ffffff', '#c8d8f0'], count: 30, speed: 140, ttl: 0.5 })
      despawnEnemy(e)
    }
  }
  notify(g, d, passed ? 'passed' : 'failed')
}

/** Keeps the player in the ring and the horde out of it. */
const holdRing = (g: Game, d: DuelState, sword: Enemy | undefined) => {
  const r = DUEL.ring
  for (const p of g.players) {
    if (!standing(g, p)) continue
    const dx = p.x - d.x
    const dy = p.y - d.y
    const len = dm.hypot(dx, dy)
    const max = r - footOf(p) - 2
    if (len > max) {
      p.x = d.x + (dx / len) * max
      p.y = d.y + (dy / len) * max
    }
  }
  for (const e of g.enemies) {
    if (e.dying >= 0 || e === sword || e.boss) continue
    const dx = e.x - d.x
    const dy = e.y - d.y
    const len = dm.hypot(dx, dy) || 1
    if (len < r + e.radius) {
      e.x = d.x + (dx / len) * (r + e.radius)
      e.y = d.y + (dy / len) * (r + e.radius)
    }
  }
  if (sword && sword.dying < 0) {
    const dx = sword.x - d.x
    const dy = sword.y - d.y
    const len = dm.hypot(dx, dy)
    if (len > r - 12) {
      sword.x = d.x + (dx / len) * (r - 12)
      sword.y = d.y + (dy / len) * (r - 12)
    }
  }
}

/** The speed test: a leaf mark waits somewhere in the ring, away from the player; stepping on it counts. */
const leafMarks = (g: Game, d: DuelState, marks: number) => {
  const p = g.player
  if (!d.mark) {
    for (let i = 0; i < 8 && !d.mark; i++) {
      const a = range(g.rng, 0, TAU)
      const k = range(g.rng, 0.25, 0.8) * DUEL.ring
      const x = d.x + dm.cos(a) * k
      const y = d.y + dm.sin(a) * k
      if (dm.sq(x - p.x) + dm.sq(y - p.y) > 60 * 60) d.mark = { x: dm.round(x), y: dm.round(y) }
    }
    return false
  }
  const reach = DUEL.mark + footOf(p)
  if (dm.sq(d.mark.x - p.x) + dm.sq(d.mark.y - p.y) > reach * reach) return false
  burst(g, d.mark.x, d.mark.y - 4, { colors: ['#78d850', '#f8f8a0', '#ffffff'], count: 16, speed: 80, ttl: 0.4, gravity: -30 })
  d.marks++
  d.mark = null
  notify(g, d, 'mark')
  return d.marks >= marks
}

/**
 * Whether `p` stands in a waiting Sword's circle, where standing starts the
 * duel: a lunge stops there (`holdsCarry` in `attacks.ts`), like at a doorway,
 * so a move that keeps carrying the player (Flame Charge, Aqua Step) can't hop
 * them out of it every time.
 */
export const atDuel = (g: Pick<Game, 'quests'>, p: Pick<Player, 'x' | 'y'>) => {
  const d = g.quests.duel
  return d !== null && d.stage === 'waiting' && dm.sq(p.x - d.x) + dm.sq(p.y - d.y) < DUEL.circle * DUEL.circle
}

/** Every tick on the open map: offers the duel in the right biome, starts it from the circle, and judges its test. */
export const updateDuel = (g: Game, dt: number) => {
  const d = g.quests.duel
  if (!d || d.stage === 'done') return
  const test = duelTest(d.sword)
  if (d.stage === 'hidden') {
    const fits = (SWORD_DUELS[d.sword].biomes as readonly string[]).includes(g.player.biome)
    d.dwell = g.time >= DUEL.from && fits && calm(g) ? d.dwell + dt : 0
    if (d.dwell < DUEL.dwell) return
    const within = startsWithin(g, test)
    if (within >= DUEL.least) show(g, d, within)
    return
  }
  if (d.stage === 'waiting') {
    // While it waits, its duel can start: it leaves once a boss is too close for the test.
    d.left = Math.min(d.left - dt, startsWithin(g, test))
    const p = g.player
    const inside = standing(g, p) && dm.sq(p.x - d.x) + dm.sq(p.y - d.y) < DUEL.circle * DUEL.circle
    d.stand = inside ? d.stand + dt : Math.max(0, d.stand - dt * 0.5)
    if (d.stand >= DUEL.stand && d.left > 0 && calm(g)) return begin(g, d)
    if (d.left > 0) return
    d.stage = 'done'
    burst(g, d.x, d.y - 16, { colors: ['#ffffff', '#c8d8f0'], count: 24, speed: 100, ttl: 0.5 })
    return notify(g, d, 'left')
  }
  const sword = g.enemies.find((e) => e.id === d.body)
  // Knocked out (or gone): it passes any test.
  if (!sword || sword.dying >= 0) return end(g, d, sword, true)
  d.left -= dt
  holdRing(g, d, sword)
  if (test.kind === 'endure') {
    if (g.player.hp < g.player.stats.maxHp * test.floor) return end(g, d, sword, false)
    if (d.left <= 0) return end(g, d, sword, true)
    return
  }
  if (test.kind === 'speed' && leafMarks(g, d, test.marks)) return end(g, d, sword, true)
  if (d.left <= 0) end(g, d, sword, false)
}

/** Which way the waiting Sword looks: at the player. */
export const duelFacing = (g: Game, d: DuelState) => dirTo(d.x, d.y, g.player.x, g.player.y)
