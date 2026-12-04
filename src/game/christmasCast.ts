import { CHRISTMAS_RUN } from '../data/christmasRun'
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies'
import { STAGES } from '../data/waves'
import * as dm from '../engine/dmath'
import { hash2 } from '../engine/rng'
import type { DayKey } from './day'
import { secondWeekOpen } from './christmas'
import type { Roster } from './roster'
import { drawWinterBosses } from './winterBossCast'

/**
 * Who a Christmas run meets (Natal 2026, `data/christmasRun.ts`): the event
 * days' outbreaks and the winter Pokémon of each stage. Pure functions of the
 * data, with no import of the simulation's (the outbreak's module reads this
 * one), so they load in any order.
 */

/** The event's outbreak of `day` (`CHRISTMAS_RUN.outbreaks`), or null to keep the drawn one. */
export const christmasOutbreak = (day: DayKey): EnemyId | null => (CHRISTMAS_RUN.outbreaks as Readonly<Record<string, EnemyId>>)[day] ?? null

/** Every event day with its outbreak, in order: the event's calendar. */
export const CHRISTMAS_CALENDAR = Object.entries(CHRISTMAS_RUN.outbreaks).map(([day, outbreak]) => ({ day, outbreak }))

/** The species the event's days break out, each once. */
export const CHRISTMAS_OUTBREAKS: readonly EnemyId[] = [...new Set<EnemyId>(Object.values(CHRISTMAS_RUN.outbreaks))]

/**
 * The first stage an outbreak of `id` joins: a basic (tier `basic` or below)
 * breaks out from the first minute, as every outbreak did; a species above it
 * (Delibird on Christmas Day) from the first stage whose cast draws its tier,
 * so the first minutes never meet a horde of evolved Pokémon.
 */
export const outbreakFrom = (id: EnemyId, basic: number): number => {
  const def: EnemyDef = ENEMIES[id]
  const tier = def.tier ?? 1
  if (tier <= basic) return 0
  const from = STAGES.findIndex((s) => s.cast.some((t) => t >= tier))
  return from < 0 ? STAGES.length - 1 : from
}

/** The winter Pokémon a legend's run meets: the event's evolved ones (tier 4 up), like the rest of its horde (`LEGEND_HORDE`). */
const LEGEND_WINTER: readonly EnemyId[] = CHRISTMAS_RUN.winter.filter((id) => {
  const def: EnemyDef = ENEMIES[id]
  return (def.tier ?? 1) >= 4
})

/** The winter Pokémon of stage `stage` (`CHRISTMAS_RUN.winter`, `LEGEND_WINTER` in a legend's run); past the list, its last one. */
export const winterAt = (stage: number, legend = false): EnemyId => {
  const cast = legend ? LEGEND_WINTER : CHRISTMAS_RUN.winter
  return cast[Math.min(stage, cast.length - 1)]!
}

/** Odds of the winter Pokémon next to the stage's other species: as common as an average one. */
const winterWeight = (pool: Roster['stages'][number]) => pool.reduce((sum, [, w]) => sum + w, 0) / Math.max(1, pool.length)

/**
 * The cast of a Christmas run with `seed` dealt for `day` (null: any other
 * run, the roster as it was): the stage's winter Pokémon (`winterAt`, a
 * legend's own) in each stage and, from the event's second week on, the winter
 * bosses in the regular boss slots (`drawWinterBosses`; before it the slots
 * stay as drawn). Done after the draw, so the rest of the cast stays the same;
 * doing it again changes nothing.
 */
export const withWinter = (roster: Roster, day: DayKey | null, seed: number, legend = false): Roster => {
  if (day === null) return roster
  const bosses = secondWeekOpen(day) ? drawWinterBosses(seed) : null
  return {
    ...roster,
    stages: roster.stages.map((pool, i) => {
      const winter = winterAt(i, legend)
      return pool.some(([id]) => id === winter) ? pool : [...pool, [winter, winterWeight(pool)] as const]
    }),
    ...(bosses ? { events: roster.events.map((id, i) => bosses[i] ?? id) } : {}),
  }
}

/** Dex numbers of the winter cast, for the shell to warm up. */
export const WINTER_DEX = [...new Set(CHRISTMAS_RUN.winter.map((id) => ENEMIES[id].dex))]

/**
 * Whether the lake lying at (x, y) is frozen over in a Christmas run
 * (`CHRISTMAS_RUN.frozenLake`). Pure, from where it lies, so the map looks the
 * same when revisited and every client agrees.
 */
export const lakeFreezes = (lake: { x: number; y: number }) => hash2(dm.round(lake.x), dm.round(lake.y), 1912) < CHRISTMAS_RUN.frozenLake.share
