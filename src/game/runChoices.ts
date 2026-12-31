import { evolvedFrom } from '../data/evolutions'
import { runLearnset } from './learnsets'
import { runCharges } from './meta'
import type { MoveId } from './moves'
import type { StatDelta } from './stats'
import type { TmSource } from './tmRules'
import type { Game, Player } from './types'

/**
 * What keeps a run from always ending in the same build, as numbers and pure
 * rules: the TM drawn of the ones armed at the shop, what a level-up's reroll
 * or skip costs once the free one is gone, how many bosses give an Esquecer
 * charge, and Improviso, the reward for the moves a run finds outside the
 * Pokémon's own learnset.
 */

/**
 * With more than one TM armed the run draws one of them; to make up for the
 * one that stays home, the one drawn is learned at this level (short of the
 * first fork, which stays the player's pick). A single armed TM is never drawn
 * against anything: it always comes, at Lv 1.
 */
export const ARMED_DRAW = { level: 3 } as const

/**
 * The run's TMs of the ones armed (`ReplayStart.tms`) and the level they're
 * learned at. `roll` in [0, 1) comes from the run's seed, apart from its rng.
 */
export const drawArmed = (armed: readonly MoveId[], roll: number): { tms: MoveId[]; level: number } =>
  armed.length > 1 ? { tms: [armed[Math.floor(roll * armed.length)]!], level: ARMED_DRAW.level } : { tms: [...armed], level: 1 }

/** The run's ₽ each reroll costs, by how many were spent before it (skips count apart): the first is free. */
export const CHARGE_COSTS = [0, 300, 900] as const

type Charge = 'rerolls' | 'skips'

/** What the next reroll or skip costs this player, from the charges they started with and have left. */
export const chargeCost = (p: Pick<Player, 'ranks' | Charge>, kind: Charge): number => {
  const used = Math.max(0, runCharges(p.ranks)[kind] - p[kind])
  return CHARGE_COSTS[Math.min(used, CHARGE_COSTS.length - 1)]!
}

/** `chargeCost` as the run asks it: every one is free in training. */
export const chargePrice = (g: Pick<Game, 'training'>, p: Player, kind: Charge) => (g.training === null ? chargeCost(p, kind) : 0)

/** How many of a run's bosses give everyone an Esquecer charge: the first ones to fall. */
export const FORGET_BOSSES = 1

/** Improviso: the damage each found move adds while held, up to `cap` of them. */
export const IMPROV = { might: 0.06, cap: 3 } as const

/**
 * Whether learning `id` from a TM of `source` is improvising: a boss's own
 * disc or a Move Tutor's lesson, on a move the line never learns. The TM
 * brought from the shop isn't (it was planned), nor a legendary's gold disc
 * (it's its own reward).
 */
export const improvises = (p: Pick<Player, 'starter' | 'branch' | 'tm'>, id: MoveId, source: TmSource) =>
  (source === 'boss' || source === 'tutor') && !p.tm.brought.includes(id) && !runLearnset(p.starter, p.branch).includes(id)

/** Whether a held move counts as improvised: found this run, or evolved or fused from one that was (`fuseMoves`). */
export const isImprovised = (p: Pick<Player, 'tm'>, id: MoveId) => {
  if (p.tm.improvised.length === 0) return false
  const base = evolvedFrom(id)?.from
  return p.tm.improvised.includes(id) || (base !== undefined && p.tm.improvised.includes(base))
}

/** How many held moves pay the Improviso bonus now, up to its cap. */
export const improvCount = (p: Pick<Player, 'tm' | 'moves'>) => Math.min(IMPROV.cap, p.moves.filter((m) => isImprovised(p, m.id)).length)

/** The Improviso bonus as a stat layer (`recomputeStats`). */
export const improvDeltas = (p: Pick<Player, 'tm' | 'moves'>): StatDelta[] => {
  const n = improvCount(p)
  return n > 0 ? [{ might: IMPROV.might * n }] : []
}
