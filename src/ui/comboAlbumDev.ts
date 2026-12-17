import { addCombo, comboIds, type Combos } from '../game/combos'
import { isDuo, recipeOf } from '../game/duoRules'
import { MOVE_IDS, MOVES } from '../game/moves'
import { loadSave, updateSave } from './save'

/**
 * Dev console helper for the combo album (`ps.combos` in dev builds): fills
 * its first `n` pages, each with `pairs` pairs of moves (0 empties it).
 * Returns the album as saved.
 */
export const stageCombos = (n: number, pairs = 1): Combos => {
  let combos: Combos = {}
  for (const id of comboIds().slice(0, n)) {
    const [first, second] = recipeOf(id)!.types.map((type) => MOVE_IDS.filter((m) => MOVES[m].type === type && !isDuo(m)))
    for (let i = 0; i < pairs; i++) combos = addCombo(combos, id, [first![i % first!.length]!, second![(i * 3) % second!.length]!])
  }
  updateSave((save) => ({ ...save, combos }))
  return loadSave().combos
}
