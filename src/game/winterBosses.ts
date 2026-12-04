import * as dm from '../engine/dmath'
import { WINTER_BOSS, isWinterBoss } from '../data/winterBosses'
import type { EnemyId } from '../data/enemies'
import { healPlayer } from './combat'
import { burst, floatText } from './effects'
import { momentBusy } from './legendMoments'
import { actAs, standing } from './players'
import { dropPresents } from './presents'
import { spawnWaveBoss } from './spawner'
import type { Enemy, Game, Hazard } from './types'
import { surprisesOf, type Surprise } from './winterBossCast'

/**
 * Natal 2026's Chefes da Nevasca in a run (`data/winterBosses.ts`), from the
 * event's second week on. The winter bosses take the regular wave boss slots
 * through the roster (`withWinter`, `drawWinterBosses`); this is what a run
 * holds for them, on `ChristmasRun.blizzard` (absent before the second week,
 * so those Christmas runs and every other run play bit for bit as they did):
 * the surprise bosses still to come (`updateWinterBosses`) and the winter
 * bosses beaten, for the Caça da Nevasca (`winterBossDown`; the save's side is
 * `game/blizzardHunt.ts`).
 */
export type BlizzardRun = {
  /** Winter bosses beaten this run, in order: the save ticks them off its Caça da Nevasca (`recordBlizzardHunt`). */
  beaten: EnemyId[]
  /** The surprise bosses still to come, soonest first (`surprisesOf`). */
  surprises: Surprise[]
}

/** The Chefes da Nevasca's side of a second-week Christmas run with `seed`. */
export const createBlizzard = (seed: number, night: boolean): BlizzardRun => ({ beaten: [], surprises: surprisesOf(seed, night) })

/** Whether the open map is busy with something a surprise boss shouldn't land on: a legendary's scene, or a legend moment under way (a roamer only flees). */
const mapBusy = (g: Game) => g.legendScene !== null || momentBusy(g, 'rift', ['roam']) || momentBusy(g, 'raid', ['roam'])

/**
 * The surprise bosses' tick on the open map (`updateChristmas`): the next one
 * arrives at its time as a wave boss of its own wave (`spawnWaveBoss`), once
 * the map is clear; a wave boss still standing holds it for `wait` s, then
 * runs off as the surprise comes in. One still held at its `until` (or due
 * while the team was in a room) is given up.
 */
export const updateWinterBosses = (g: Game) => {
  const b = g.christmas?.blizzard
  if (b === undefined || b.surprises.length === 0) return
  const s = b.surprises[0]!
  if (g.time < s.at) return
  if (g.time >= s.until) {
    b.surprises.shift()
    return
  }
  if (mapBusy(g) || (g.bossId !== null && g.time < s.at + s.wait)) return
  b.surprises.shift()
  spawnWaveBoss(g, s.enemy, s.wave)
}

/**
 * A boss fell (`killEnemy`) in a second-week Christmas run: Delibird Noel and
 * the night's guest leave their extra presents; a winter boss of the hunt goes
 * into the run's list (the save's checklist reads it from the run's results,
 * `recordBlizzardHunt`). The shell hears of each of the twelve.
 */
export const winterBossDown = (g: Game, e: Enemy) => {
  const b = g.christmas?.blizzard
  if (b === undefined) return
  if (e.kind === WINTER_BOSS.santa.enemy) dropPresents(g, e.x, e.y - 2, WINTER_BOSS.santa.presents)
  else if (e.kind === WINTER_BOSS.bundle.enemy) dropPresents(g, e.x, e.y - 2, WINTER_BOSS.bundle.presents)
  else if (!isWinterBoss(e.kind)) return
  else b.beaten.push(e.kind)
  g.events.push({ kind: 'winterBoss', enemy: e.kind })
}

const KIND_COLORS = ['#78e878', '#c8f8c8', '#ffffff', '#f8d040'] as const

/**
 * A kind present lands (a `giftKind` strike, `updateHazards`): it never
 * hurts. Every player standing where it lands is healed
 * (`WINTER_BOSS.santa.heal` of their max HP); one nobody caught still leaves
 * a present on the ground of a Christmas run.
 */
export const kindGiftLands = (g: Game, h: Hazard) => {
  burst(g, h.x, h.y - 4, { colors: KIND_COLORS, count: 16, speed: 70, ttl: 0.5, gravity: -30 })
  let caught = false
  for (const p of g.players) {
    if (!standing(g, p)) continue
    const reach = h.r + p.radius * 0.7
    if (dm.sq(h.x - p.x) + dm.sq(h.y - p.y) >= reach * reach) continue
    const before = actAs(g, p)
    const heal = dm.round(healPlayer(g, p.stats.maxHp * WINTER_BOSS.santa.heal))
    actAs(g, before)
    floatText(g, p.x, p.y - 30, `+${heal}`, '#58e858')
    caught = true
  }
  if (!caught && g.christmas !== null) dropPresents(g, h.x, h.y - 2, 1)
  g.events.push({ kind: 'kindGift', caught })
}
