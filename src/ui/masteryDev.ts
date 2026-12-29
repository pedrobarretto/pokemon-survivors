import type { PlayableId } from '../data/hatchlings'
import { masteryRuns, NO_MASTERY, raiseMastery, settleMastery, statuesOf } from '../game/mastery'
import { isPlayable } from '../game/ranking'
import { paySyncedMastery } from '../masteryNews'
import { loadSave, updateSave } from './save'

/**
 * Dev console helper for the Pokémon's mastery (`ps.mastery` in dev builds):
 * sets a Pokémon's runs (the partner's without an id) and pays the milestones
 * they reach, as a run would. `'late'` leaves them for the lobby to tell, as
 * when a sync brings an account's older runs; `'reset'` forgets every count.
 * Returns where the save stands.
 */
export const devMastery = (id?: PlayableId | 'late' | 'reset', runs?: number) => {
  if (id === 'reset') updateSave((save) => ({ ...save, mastery: NO_MASTERY }))
  else if (id === 'late') {
    updateSave((save) => ({ ...save, mastery: raiseMastery(save.mastery, { [save.partner]: 50, trevenant: 12, gastly: 40, squirtle: 21 }) }))
    paySyncedMastery()
  } else if (runs !== undefined || id !== undefined) {
    updateSave((save) => {
      const who = id !== undefined && isPlayable(id) ? id : save.partner
      const n = runs ?? masteryRuns(save.mastery, who) + 1
      return settleMastery({ ...save, mastery: { ...save.mastery, runs: { ...save.mastery.runs, [who]: n } } }).save
    })
  }
  const { mastery } = loadSave()
  return { ...mastery, statues: statuesOf(mastery) }
}
