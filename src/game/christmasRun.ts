import { chance, hash2, range } from '../engine/rng'
import * as dm from '../engine/dmath'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import type { EnemyId } from '../data/enemies'
import { isChristmasDay, isChristmasNight, secondWeekOpen } from './christmas'
import type { DayKey } from './day'
import { burst } from './effects'
import { spawnEnemy } from './enemies'
import { teamLegend } from './legend'
import { inPlay, nearestPlayer } from './players'
import { dropPresents } from './presents'
import { roomOf } from './room'
import { isOpen } from './terrain'
import type { Enemy, Game } from './types'
import { createBlizzard, updateWinterBosses, type BlizzardRun } from './winterBosses'

/**
 * A Christmas run (Natal 2026, `data/christmas.ts`): a run started on an event
 * day, a run input like the outbreak (`ReplayStart.christmas`, the Brasília
 * day it was dealt for: with a ranked run's ticket by the API's clock, checked
 * with `christmasFits`; a co-op room's `christmas` setting, set by the host's
 * Start). Everything the event changes in a run hangs from `Game.christmas`,
 * null in every other run, so those play bit for bit as they did: a winter
 * Pokémon joins each stage (`withWinter` in `christmasCast.ts`), fainted foes
 * leave presents (`faintPresents`), some breakables are snowmen
 * (`crackSnowman`: a gift of presents, or a prank, a ring of the snow's
 * Pokémon) and now and then presents blow in with the snow (the Nevasca de
 * presentes, `updateChristmas`). The simulation never reads the clock: what
 * depends on the day (the Christmas Night, the second week) is worked out
 * once from the day dealt, here. Numbers in `CHRISTMAS_RUN`.
 */
export type ChristmasRun = {
  /** The Brasília day the run was dealt for: the shell draws its snow as deep as that day's (`snowDepth`). */
  day: DayKey
  /** The Christmas Night (24 and 25/12): presents count double, and the shell lights the aurora. */
  night: boolean
  /** The event's second week is open (from 19/12): what the fronts stacked on this one bring from then on. */
  secondWeek: boolean
  /** Presents collected this run, the team's in co-op: banked into the save at the end (`Save.christmas.presents`). */
  presents: number
  /** The run's seed: the Nevasca de presentes is timed from it, never from the run's rng. */
  seed: number
  /** The Nevasca de presentes (`CHRISTMAS_RUN.flurry`). */
  flurry: {
    /** Which one comes next (`flurryAt`). */
    next: number
    /** Whether the next one's warning was given. */
    warned: boolean
    /** Run time the one blowing ends at; 0 while none blows. */
    until: number
    /** Seconds to the next present from the sky. */
    fall: number
  }
  /** The Chefes da Nevasca (`game/winterBosses.ts`): the surprise bosses to come and the winter bosses beaten. Only from the second week on, absent before it. */
  blizzard?: BlizzardRun
}

/** The Christmas side of a run with `seed` dealt for `day`: null for any run outside the event's days. */
export const createChristmasRun = (seed: number, day: DayKey | null): ChristmasRun | null =>
  day !== null && isChristmasDay(day)
    ? {
        day,
        night: isChristmasNight(day),
        secondWeek: secondWeekOpen(day),
        presents: 0,
        seed,
        flurry: { next: 0, warned: false, until: 0, fall: 0 },
        ...(secondWeekOpen(day) ? { blizzard: createBlizzard(seed, isChristmasNight(day)) } : {}),
      }
    : null

/* ---------------- Presents ---------------- */

export { dropPresents }

const isIce = (e: Pick<Enemy, 'types'>) => e.types.includes('ice')

/**
 * How many presents a fainted foe leaves: a boss, an Alpha and a shiny always
 * several; a regular one now and then, an Ice-type one far more often; an
 * elite likelier still, and a pair when it does. `odds` multiplies a regular's
 * or an elite's chance (the pressure director's loot share, the Nevasca's
 * boost).
 */
export const presentsOf = (rng: () => number, e: Pick<Enemy, 'types' | 'boss' | 'alpha' | 'elite' | 'shiny'>, odds = 1) => {
  const c = CHRISTMAS_RUN.presents
  if (e.boss) return c.boss
  if (e.alpha) return c.alpha
  if (e.shiny) return c.shiny
  const base = (isIce(e) ? c.ice : c.any) * odds
  if (e.elite) return chance(rng, base * c.eliteOdds) ? c.elite : 0
  return chance(rng, base) ? 1 : 0
}

/** Whether the Nevasca de presentes is blowing where the team is: on the open map, until its time is up (one left blowing as the team stepped into a room ends on the way out). */
export const flurryBlows = (g: Game) => g.christmas !== null && g.christmas.flurry.until > g.time && roomOf(g) === null

/** A Christmas run's presents from a fainted foe (`killEnemy`). `share` is the pressure director's loot share (`tension.ts`). */
export const faintPresents = (g: Game, e: Enemy, share: number) => {
  if (g.christmas === null) return
  const n = presentsOf(g.rng, e, share * (flurryBlows(g) ? CHRISTMAS_RUN.flurry.boost : 1))
  if (n > 0) dropPresents(g, e.x, e.y - 2, n)
}

/** What a present picked up counts in this run: double on the Christmas Night. */
export const presentWorth = (c: ChristmasRun) => (c.night ? CHRISTMAS_RUN.presents.night : 1)

/** A present picked up: into the run's sack (the team's, in co-op). */
export const collectPresent = (g: Game) => {
  if (g.christmas === null) return
  const count = presentWorth(g.christmas)
  g.christmas.presents += count
  g.events.push({ kind: 'present', count })
}

/* ---------------- Snowmen ---------------- */

/** Whether a breakable in world cell (cx, cy) of a Christmas run is a snowman. Pure, so the map looks the same when revisited. */
export const isSnowmanCell = (cx: number, cy: number) => hash2(cx, cy, 2512) < CHRISTMAS_RUN.snowman.share

const SNOW_COLORS = ['#ffffff', '#dcecf8', '#a8c8e8', '#f08030'] as const
const PRANK_COLORS = ['#ffffff', '#c8e4ff', '#88b8f0', '#e8f4ff'] as const

/** Who a snowman's prank sends at run time `time`: Snom while the run is young, Snorunt after; Glalie against a legend. */
export const pranksterAt = (time: number, legend: boolean): EnemyId => {
  const s = CHRISTMAS_RUN.snowman
  return legend ? s.prankster.legend : time < s.snomUntil ? s.prankster.early : s.prankster.late
}

/**
 * A snowman knocked down at (x, y): mostly a gift, presents spilling out of
 * the snow; else a prank, a ring of the snow's Pokémon closing in on the
 * player nearest to it (and still one present).
 */
export const crackSnowman = (g: Game, x: number, y: number) => {
  const s = CHRISTMAS_RUN.snowman
  const gift = chance(g.rng, s.gift)
  const prank = gift ? null : pranksterAt(g.time, teamLegend(g) !== null)
  burst(g, x, y - 8, { colors: SNOW_COLORS, count: 24, speed: 95, ttl: 0.6, gravity: 110 })
  if (!prank) {
    dropPresents(g, x, y - 4, s.giftPresents)
  } else {
    dropPresents(g, x, y - 4, s.prankPresents)
    const offset = range(g.rng, 0, Math.PI * 2)
    const { x: px, y: py } = nearestPlayer(g, x, y)
    for (let i = 0; i < s.prankCount; i++) {
      const a = offset + (i / s.prankCount) * Math.PI * 2
      const ex = px + dm.cos(a) * s.prankRadius
      const ey = py + dm.sin(a) * s.prankRadius
      spawnEnemy(g, prank, ex, ey)
      burst(g, ex, ey - 8, { colors: PRANK_COLORS, count: 8, speed: 50, ttl: 0.6, gravity: -40 })
    }
  }
  g.events.push({ kind: 'snowman', prank })
}

/* ---------------- Nevasca de presentes ---------------- */

/** Run time the `n`-th Nevasca de presentes of a run with `seed` starts at. Pure: the seed's, never the rng's. */
export const flurryAt = (seed: number, n: number) => {
  const f = CHRISTMAS_RUN.flurry
  return f.first + n * f.every + dm.round((hash2(seed, n, 1224) * 2 - 1) * f.jitter)
}

/** How far from a player (a share of the view, each way) a present from the sky lands. */
const SKY_REACH = 0.42

/** One present from the sky near each player in play, on ground a Pokémon can walk on. */
const skyPresents = (g: Game) => {
  for (const p of g.players) {
    // Drawn for every seat, so the rng moves the same whoever is standing.
    const x = dm.round(p.x + range(g.rng, -SKY_REACH, SKY_REACH) * g.view.w)
    const y = dm.round(p.y + range(g.rng, -SKY_REACH, SKY_REACH) * g.view.h)
    if ((g.coop !== null && !inPlay(p)) || !isOpen(g, x, y, 6)) continue
    g.pickups.push({ id: g.nextId++, x, y, vx: 0, vy: 0, attracted: false, age: 0, kind: 'present', sky: true })
  }
}

/**
 * A Christmas run's tick on the open map: the Nevasca de presentes comes at
 * its times (`flurryAt`), warned a few seconds ahead; while it blows, presents
 * fall from the sky around each player. One that came due inside a room
 * starts on the way out, and the ones missed meanwhile are skipped. From the
 * second week on, the surprise bosses come by too (`updateWinterBosses`).
 */
export const updateChristmas = (g: Game, dt: number) => {
  const c = g.christmas
  if (c === null) return
  updateWinterBosses(g)
  const F = CHRISTMAS_RUN.flurry
  const f = c.flurry
  if (f.until > 0) {
    if (g.time >= f.until) {
      f.until = 0
      g.events.push({ kind: 'presentFlurry', moment: 'end' })
      return
    }
    f.fall -= dt
    while (f.fall <= 0) {
      f.fall += F.fall
      skyPresents(g)
    }
    return
  }
  while (flurryAt(c.seed, f.next + 1) <= g.time) f.next++
  const at = flurryAt(c.seed, f.next)
  if (!f.warned && g.time >= at - F.warn) {
    f.warned = true
    g.events.push({ kind: 'presentFlurry', moment: 'warn' })
  }
  if (g.time < at) return
  f.next++
  f.warned = false
  f.until = g.time + F.lasts
  f.fall = 0
  g.events.push({ kind: 'presentFlurry', moment: 'start' })
}
