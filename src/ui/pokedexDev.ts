import { DEX_REGIONS, type DexRegion } from '../data/nationalDex'
import { markCaught, markDefeated, markSeen } from '../game/dex'
import { DEX_MILESTONES, milestoneNeed, milestoneProgress } from '../game/dexMilestones'
import { dexGoal, regionProgress } from '../game/dexRegions'
import { GAME_SPECIES } from '../data/species'
import { loadSave, updateSave } from './save'

/**
 * Dev console helper for the regional Pokédexes (`ps.dexSee` in dev builds):
 * marks a region's goal seen but its last `missing` species (`'all'` every
 * region's), so seeing one more completes it, or with 0 completes it and its
 * title waits in the lobby's gift box. Returns each region's progress.
 */
export const dexSee = (region: DexRegion | 'all' = 'kanto', missing = 1) => {
  const regions = region === 'all' ? DEX_REGIONS : [region]
  updateSave((save) => ({ ...save, dex: regions.flatMap((r) => dexGoal(r).slice(0, Math.max(0, dexGoal(r).length - missing))).reduce(markSeen, save.dex) }))
  const dex = loadSave().dex
  return Object.fromEntries(DEX_REGIONS.map((r) => [r, `${regionProgress(dex, r).seen}/${regionProgress(dex, r).total}`]))
}

/**
 * Dev console helper for the catch milestones (`ps.dexCatch` in dev builds):
 * catches species in number order until the Pokédex holds `n` (none, or
 * `'<percent>%'` of a milestone: exactly what it asks for). The milestones
 * reached put their gifts in the lobby's box. Returns where the save stands.
 */
export const dexCatch = (n?: number | `${number}%`) => {
  const milestone = typeof n === 'string' ? DEX_MILESTONES.find((m) => `${m.percent}%` === n) : undefined
  const goal = milestone ? milestoneNeed(milestone) : typeof n === 'number' ? n : 0
  updateSave((save) => {
    const missing = [...GAME_SPECIES].sort((a, b) => a - b).filter((dex) => ((save.dex[dex]?.[1] ?? 0) & 1) === 0)
    const add = missing.slice(0, Math.max(0, goal - milestoneProgress(save).caught))
    return { ...save, dex: add.reduce((dex, s) => markCaught(markDefeated(dex, s), s), save.dex) }
  })
  return milestoneProgress(loadSave())
}
