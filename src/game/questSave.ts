import { FORCE_LEGENDS, isForceLegend, LAKE_TRIO, LEGENDS, ROAMER_IDS, SWORDS, type ForceId, type LegendUnlock, type RoamerId, type SwordId } from '../data/legends'
import { DIFFICULTY_IDS, type Difficulty } from './difficulty'
import type { Captures } from './capture'
import { isCaptured, legendWantIn } from './capture'
import type { Save } from './meta'
import { isRecord } from './parse'
import type { WildStart } from './quests'

/**
 * The save's side of the legends met on the open map, shared with the API:
 * each roaming lake legend's HP carried from run to run (`Save.roamers`, the
 * share of its max HP left; absent is whole), and what a run brings along of
 * them (`wildOf`). A roamer caught keeps roaming until its shiny is owned
 * (`stillRoams`); its capture lives in `Save.legends` like any other. Pure.
 */

/** Each roaming legend's share of max HP left (the lake trio's, the Forces of Nature's), worn down across runs (absent: whole). */
export type Roamers = Readonly<Partial<Record<RoamerId, number>>>

export const NO_ROAMERS: Roamers = {}

/** The save's `roamers`: known roaming legends with a share in (0, 1). */
export const parseRoamers = (raw: unknown): Roamers =>
  isRecord(raw)
    ? Object.fromEntries(ROAMER_IDS.flatMap((id) => {
      const v = raw[id]
      return typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1 ? [[id, v]] : []
    }))
    : NO_ROAMERS

/**
 * Both sides in one: per legend, the lower share (the HP taken on either
 * device stays taken; safe to merge again). With the sides' captures, a share
 * from a side that hasn't seen the latest capture of that legend is left out:
 * it was taken from the one caught, and the hunt for its shiny starts whole.
 */
export const mergeRoamers = (a: Roamers, b: Roamers, caught?: { a: Captures; b: Captures }): Roamers =>
  Object.fromEntries(ROAMER_IDS.flatMap((id) => {
    const ca = caught?.a[id] ?? 0
    const cb = caught?.b[id] ?? 0
    const v = Math.min(ca >= cb ? (a[id] ?? 1) : 1, cb >= ca ? (b[id] ?? 1) : 1)
    return v < 1 ? [[id, v]] : []
  }))

/** The roamers after a visit left `legend` with `left` of its HP: never back up (a lower share stays); caught (0), it's whole again for the next hunt. */
export const bankRoamer = (roamers: Roamers, legend: RoamerId, left: number): Roamers => {
  const v = Math.min(roamers[legend] ?? 1, Math.max(0, left))
  return v > 0 && v < 1 ? { ...roamers, [legend]: v } : Object.fromEntries(Object.entries(roamers).filter(([id]) => id !== legend))
}

/** Whether the Forces a Force of Nature waits for are caught (Landorus after Tornadus and Thundurus, Enamorus after all three). */
const forceTurn = (legends: Captures, id: ForceId) => {
  const unlock: LegendUnlock = LEGENDS[id].unlock
  return (unlock.after ?? []).every((other) => isCaptured(legends, other))
}

/** Whether a Force of Nature may show for its capture: not caught yet, and its turn has come (`forceTurn`). */
export const forceDue = (legends: Captures, id: ForceId) => !isCaptured(legends, id) && forceTurn(legends, id)

/**
 * Whether a roamer still roams the save's runs: until it's caught, and once
 * caught until its shiny is owned (`legendWantIn`), its HP worn down again
 * from whole for each hunt. A Force waits for its turn either way.
 */
export const stillRoams = (save: Pick<Save, 'legends' | 'shinyStarters'>, id: RoamerId) =>
  legendWantIn(save, id) !== null && (!isForceLegend(id) || forceTurn(save.legends, id))

/** Whether a Sword of Justice still waits for duels in the save's runs: until it's caught, and once caught until its shiny is owned (`legendWantIn`). */
export const stillDuels = (save: Pick<Save, 'legends' | 'shinyStarters'>, id: SwordId) => legendWantIn(save, id) !== null

/**
 * What a run brings along: the lake legends and the Forces that still roam
 * (`stillRoams`) with their HP left, the Swords that still duel
 * (`stillDuels`), and `again`, the roamers and Swords among them already
 * caught, back for their shiny (absent when none is, so a save that caught
 * none starts runs as before).
 */
export const wildOf = (save: Pick<Save, 'legends' | 'shinyStarters' | 'roamers'>): WildStart => {
  const forces = Object.fromEntries(FORCE_LEGENDS.flatMap((id) => (stillRoams(save, id) ? [[id, save.roamers[id] ?? 1]] : [])))
  const swords = SWORDS.filter((id) => stillDuels(save, id))
  const again = [...ROAMER_IDS.filter((id) => stillRoams(save, id)), ...swords].filter((id) => isCaptured(save.legends, id))
  return {
    lake: Object.fromEntries(LAKE_TRIO.flatMap((id) => (stillRoams(save, id) ? [[id, save.roamers[id] ?? 1]] : []))),
    swords,
    ...(Object.keys(forces).length > 0 ? { forces } : {}),
    ...(again.length > 0 ? { again } : {}),
  }
}

/** Hoopa's Rings cleared: each level's best time in seconds (a level cleared has one). */
export type RushBest = Readonly<Partial<Record<Difficulty, number>>>

export const NO_RUSH: RushBest = {}

export const parseRushBest = (raw: unknown): RushBest =>
  isRecord(raw)
    ? Object.fromEntries(DIFFICULTY_IDS.flatMap((d) => {
      const v = raw[d]
      return typeof v === 'number' && Number.isFinite(v) && v > 0 ? [[d, v]] : []
    }))
    : NO_RUSH

/** Both sides in one: each level's faster time. */
export const mergeRushBest = (a: RushBest, b: RushBest): RushBest =>
  Object.fromEntries(DIFFICULTY_IDS.flatMap((d) => {
    const v = Math.min(a[d] ?? Infinity, b[d] ?? Infinity)
    return Number.isFinite(v) ? [[d, v]] : []
  }))

/** The best times after clearing `difficulty` in `seconds`, and whether it's a record. */
export const recordRush = (best: RushBest, difficulty: Difficulty, seconds: number): { best: RushBest; record: boolean } => {
  const was = best[difficulty]
  const record = was === undefined || seconds < was
  return { best: record ? { ...best, [difficulty]: seconds } : best, record }
}
