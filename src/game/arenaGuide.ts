import { ARENA_FORMATS, type ArenaFormat } from '../data/arenaFormats'
import { MAX_ITEMS } from './leveling'
import { VERSUS, VERSUS_FORMATS, VERSUS_KIT } from '../data/versus'
import { MAPS } from '../data/versusMaps'

/**
 * Como jogar a Arena (`ui/arenaGuide.ts`): the numbers its pages say, read
 * from the Arena's own rules (`VERSUS`, `VERSUS_FORMATS`, the maps' goals),
 * so the guide never says what a match doesn't do. When it opens by itself
 * is `arenaGuideSeen.ts`.
 */

/** The guide's pages, in order. */
export const GUIDE_PAGES = ['goal', 'score', 'goals', 'objectives', 'stretch', 'roles', 'controls', 'items', 'formats'] as const

export type GuidePage = (typeof GUIDE_PAGES)[number]

/** "1:40", "0:40": a match's seconds as minutes and seconds. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

/** What a format plays like, as the guide tells it. */
export type GuideFacts = {
  format: ArenaFormat
  teamSize: number
  ranked: boolean
  /** Match length and the last stretch, in minutes:seconds. */
  length: string
  stretch: string
  /** Each team's goals: the lane goals' points, and the base goal's (null: the format has none). */
  lanes: number
  lanePoints: number
  basePoints: number | null
  /** Drednaw's first arrival (match time) and Zapdos's gifts. */
  drednawAt: string
  evolveAt: readonly [number, number]
  /** EXP multiplier. */
  xp: number
}

/**
 * `format`'s facts. Every map of a format has the same goals' shape (two
 * lane goals, and a base goal in the 4v4), so the format's first map tells it.
 */
export const guideFacts = (format: ArenaFormat): GuideFacts => {
  const rules = VERSUS_FORMATS[format]
  const goals = MAPS[rules.maps[0]].goals.filter((g) => g.team === 0)
  const lanes = goals.filter((g) => !g.base)
  const base = goals.find((g) => g.base) ?? null
  return {
    format,
    teamSize: rules.teamSize,
    ranked: ARENA_FORMATS[format].ranked,
    length: clock(rules.length),
    stretch: clock(rules.stretch),
    lanes: lanes.length,
    lanePoints: lanes[0]?.points ?? 0,
    basePoints: base?.points ?? null,
    drednawAt: clock(rules.drednaw.first),
    evolveAt: rules.evolveAt,
    xp: rules.xp,
  }
}

/** The numbers every format shares, as the guide tells them (shares as whole percents). */
export const GUIDE_COMMON = {
  energyCap: VERSUS.energy.cap,
  dropPct: Math.round(VERSUS.energy.dropShare * 100),
  allyPct: Math.round(VERSUS.score.allyBoost * 100),
  healPct: Math.round(VERSUS.ownGoal.heal * 100),
  pacePct: Math.round((VERSUS.ownGoal.pace - 1) * 100),
  drednawEnergy: VERSUS.drednaw.energy,
  shieldPct: Math.round(VERSUS.drednaw.shield * 100),
  zapdosEnergy: VERSUS.zapdos.energy,
  blessing: VERSUS.zapdos.blessing,
  secondMove: VERSUS_KIT.secondMove,
  maxItems: MAX_ITEMS,
} as const
