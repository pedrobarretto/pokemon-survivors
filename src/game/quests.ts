import { DUEL, ROAM } from '../data/quests'
import { FORCE_ROAM } from '../data/forces'
import { FORCE_LEGENDS, isRoamer, LAKE_TRIO, ROAMER_IDS, SWORDS, type ForceId, type LakeId, type RoamerId, type SwordId } from '../data/legends'
import { hash2 } from '../engine/rng'
import { coopLocked } from '../data/coop'
import { createDuel, updateDuel, type DuelState } from './duels'
import { isRecord } from './parse'
import { createRoam, updateRoam, type RoamState } from './roamers'
import { ZERAORA } from '../data/mythicals'
import { createStorm, updateStorm, type StormState } from './zeraora'
import type { Game } from './types'

/**
 * The legends met on the open map: the roaming lake trio (`roamers.ts`), the
 * Swords of Justice's duels (`duels.ts`) and Zeraora's storm (`zeraora.ts`). What the save still has to
 * catch comes in with the run (`WildStart`, part of `ReplayStart`), and the
 * run's seed decides whether one shows up, apart from the run's rng: a run
 * that brings none plays exactly as one before them did. Solo only, on the
 * open map (`COOP_LOCKS`).
 */

/** A legend of the open map that may come back once caught, for its shiny: a roamer or a Sword of Justice. */
export type HuntId = RoamerId | SwordId

const HUNT_IDS: readonly HuntId[] = [...ROAMER_IDS, ...SWORDS]

/**
 * The legends still free in the save as a run starts: each lake legend's
 * share of HP left (one caught is left out once its shiny is owned too), the
 * Swords still to duel (one caught is left out once its shiny is owned too),
 * each Force of Nature's share that may show (`forces`: only those whose turn
 * has come, `wildOf`; absent in replays from before them), and `again`: the
 * roamers and Swords listed that are already caught, back only for their
 * shiny (absent when none is, and in replays from before), and `shiny`: the
 * roamers listed that showed up shiny in an earlier run and got away, so they
 * come shiny for sure (`Save.shinyRoamers`; absent when none did, and in
 * replays from before, which play as they did).
 */
export type WildStart = {
  lake: Partial<Record<LakeId, number>>
  swords: readonly SwordId[]
  forces?: Partial<Record<ForceId, number>>
  again?: readonly HuntId[]
  shiny?: readonly RoamerId[]
}

export const NO_WILD: WildStart = { lake: {}, swords: [] }

/** A run's roamer, duel and storm (each null when its seed didn't bring it). */
export type QuestState = { roam: RoamState | null; duel: DuelState | null; storm: StormState | null }

const SALT = 4421

/** A number 0..1 of the seed for draw `n`, apart from the run's rng. */
export const seedDraw = (seed: number, n: number) => hash2(seed, n, SALT)

/** A pick among `list` by a 0..1 draw. */
const pickBy = <T>(list: readonly T[], k: number) => list[Math.min(list.length - 1, Math.floor(k * list.length))]

/** Which free lake legend this seed brings, if any (`ROAM.odds`). */
export const rollRoamer = (seed: number, wild: WildStart): LakeId | null => {
  const free = LAKE_TRIO.filter((id) => (wild.lake[id] ?? 0) > 0)
  if (free.length === 0 || seedDraw(seed, 1) >= ROAM.odds) return null
  return pickBy(free, seedDraw(seed, 2)) ?? null
}

/** Which free Force of Nature this seed brings, if any (`FORCE_ROAM.odds`): only in a run whose seed brought no lake legend, so the lake trio's draws stay as they were. */
export const rollForce = (seed: number, wild: WildStart): ForceId | null => {
  const free = FORCE_LEGENDS.filter((id) => (wild.forces?.[id] ?? 0) > 0)
  if (free.length === 0 || rollRoamer(seed, wild) !== null || seedDraw(seed, 6) >= FORCE_ROAM.odds) return null
  return pickBy(free, seedDraw(seed, 7)) ?? null
}

/** Which free Sword this seed brings, if any (`DUEL.odds`). */
export const rollSword = (seed: number, wild: WildStart): SwordId | null => {
  if (wild.swords.length === 0 || seedDraw(seed, 3) >= DUEL.odds) return null
  return pickBy(wild.swords, seedDraw(seed, 4)) ?? null
}

/** Whether this seed brings Zeraora's storm (`ZERAORA.odds`): it comes caught or not, a rematch for an owner. */
export const rollStorm = (seed: number) => seedDraw(seed, 5) < ZERAORA.odds

/** A run's quests from its seed and the save's free legends; none in co-op. */
export const createQuests = (seed: number, wild: WildStart | undefined, coop: boolean): QuestState => {
  if (coop || !wild) return { roam: null, duel: null, storm: null }
  const lake = rollRoamer(seed, wild)
  const force = rollForce(seed, wild)
  const sword = rollSword(seed, wild)
  const again = (id: HuntId) => wild.again?.includes(id) === true
  const kept = (id: RoamerId) => wild.shiny?.includes(id) === true
  const roam = lake
    ? createRoam(seed, lake, wild.lake[lake] ?? 1, again(lake), kept(lake))
    : force
      ? createRoam(seed, force, wild.forces?.[force] ?? 1, again(force), kept(force))
      : null
  return { roam, duel: sword ? createDuel(sword, seed, again(sword)) : null, storm: rollStorm(seed) ? createStorm() : null }
}

/** The run's roamer, duel and storm, every tick on the open map (solo). */
export const updateQuests = (g: Game, dt: number) => {
  if (coopLocked(g, 'quests') || g.versus || g.training !== null) return
  updateRoam(g, dt)
  updateDuel(g, dt)
  updateStorm(g, dt)
}

/** Shares within 0..1 for known ids of `ids`, or null when one is off. */
const parseShares = <K extends string>(raw: Record<string, unknown>, ids: readonly K[]): Partial<Record<K, number>> | null => {
  const out: Partial<Record<K, number>> = {}
  for (const [id, v] of Object.entries(raw)) {
    const known = ids.find((l) => l === id)
    if (!known || typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > 1) return null
    out[known] = v
  }
  return out
}

/** A replay's `wild`, or null when its shape is wrong: shares within 0..1 for known lake legends (and Forces, when listed), known Swords once each, `again` (when listed) naming roamers and Swords listed, once each, and `shiny` (when listed) naming roamers listed, once each. */
export const parseWild = (raw: unknown): WildStart | null => {
  if (!isRecord(raw) || !isRecord(raw.lake) || !Array.isArray(raw.swords)) return null
  if (raw.forces !== undefined && !isRecord(raw.forces)) return null
  if (raw.again !== undefined && !Array.isArray(raw.again)) return null
  if (raw.shiny !== undefined && !Array.isArray(raw.shiny)) return null
  const listed: unknown[] = raw.swords
  const lake = parseShares(raw.lake, LAKE_TRIO)
  const forces = isRecord(raw.forces) ? parseShares(raw.forces, FORCE_LEGENDS) : {}
  if (!lake || !forces) return null
  const swords = SWORDS.filter((s) => listed.includes(s))
  if (swords.length !== listed.length) return null
  const named: unknown[] = Array.isArray(raw.again) ? raw.again : []
  const shares: Partial<Record<RoamerId, number>> = { ...lake, ...forces }
  const along = (id: HuntId) => (isRoamer(id) ? shares[id] !== undefined : swords.includes(id))
  const again = HUNT_IDS.filter((id) => named.includes(id) && along(id))
  if (again.length !== named.length) return null
  const kept: unknown[] = Array.isArray(raw.shiny) ? raw.shiny : []
  const shiny = ROAMER_IDS.filter((id) => kept.includes(id) && shares[id] !== undefined)
  if (shiny.length !== kept.length) return null
  return {
    lake,
    swords,
    ...(Object.keys(forces).length > 0 ? { forces } : {}),
    ...(again.length > 0 ? { again } : {}),
    ...(shiny.length > 0 ? { shiny } : {}),
  }
}
