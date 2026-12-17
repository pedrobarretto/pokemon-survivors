import { DUO_RECIPES, isDuo, recipeOf, type DuoRecipe } from './duoRules'
import type { DuoMoveId } from './duoMoves'
import { MOVES, type MoveId } from './moves'
import { isRecord } from './parse'

/**
 * The combo album (WAV-37): every duo move the player fused in a run and the
 * pairs of moves each was fused from. Banked by the shell the moment a fusion
 * happens (`duoFused`), shown by `ui/comboAlbum.ts`. A save from before it
 * starts empty: nothing older says which duos were made. It only ever grows,
 * so two saves merge as a union. Pure; the simulation never reads it.
 *
 * The move tables may still be loading when this module is (the save reaches
 * it), so they're only read inside functions.
 */

/** The two moves a duo was fused from, in the recipe's order of types. */
export type ComboPair = readonly [MoveId, MoveId]

/** The duos fused, each with its pairs, oldest first. A duo with no pair was still fused (its moves may be of a game newer than this one). */
export type Combos = Partial<Record<DuoMoveId, readonly ComboPair[]>>

/** Every duo move there is, in the recipes' order (Fusion Bolt after its twin, Fusion Flare): the album's pages. */
export const comboIds = (): DuoMoveId[] => DUO_RECIPES.flatMap((r: DuoRecipe) => (r.alt ? [r.to, r.alt] : [r.to]))

/** How many of the album's duos were fused, out of how many. */
export const comboCount = (combos: Combos) => {
  const ids = comboIds()
  return { made: ids.filter((id) => combos[id] !== undefined).length, total: ids.length }
}

const samePair = (a: ComboPair, b: ComboPair) => a[0] === b[0] && a[1] === b[1]

/** Both lists' pairs, each once, `a`'s first. */
const union = (a: readonly ComboPair[], b: readonly ComboPair[]): readonly ComboPair[] => {
  const fresh = b.filter((p, i) => !a.some((x) => samePair(x, p)) && b.findIndex((x) => samePair(x, p)) === i)
  return fresh.length === 0 ? a : [...a, ...fresh]
}

/** The album with duo `to` fused from `from`; itself when it already had that pair. */
export const addCombo = (combos: Combos, to: MoveId, from: ComboPair): Combos => {
  const id = comboIds().find((x) => x === to)
  if (!id) return combos
  const had = combos[id]
  const pairs = union(had ?? [], [from])
  return had === pairs ? combos : { ...combos, [id]: pairs }
}

/** Two saves' albums in one: every duo of either, with every pair of either. */
export const mergeCombos = (base: Combos, incoming: Combos): Combos => {
  const out: Combos = {}
  for (const id of comboIds()) {
    const [a, b] = [base[id], incoming[id]]
    const pairs = a && b ? union(a, b) : (a ?? b)
    if (pairs) out[id] = pairs
  }
  return out
}

/** Whether `have` lacks a duo or a pair of `need`'s: a push from a game too old to know the album must merge (`behind` in `sync.ts`). */
export const combosBehind = (have: Combos, need: Combos) =>
  comboIds().some((id) => {
    const [mine, theirs] = [have[id], need[id]]
    return theirs !== undefined && (mine === undefined || theirs.some((p) => !mine.some((x) => samePair(x, p))))
  })

const isMove = (v: unknown): v is MoveId => typeof v === 'string' && Object.hasOwn(MOVES, v)

/** An album from untrusted data: known duos, and the pairs that can make them (a move of each of the recipe's types), each once. */
export const parseCombos = (raw: unknown): Combos => {
  if (!isRecord(raw)) return {}
  const out: Combos = {}
  for (const id of comboIds()) {
    const list = Object.hasOwn(raw, id) ? raw[id] : undefined
    if (!Array.isArray(list)) continue
    const types = recipeOf(id)!.types
    const pairs = list.flatMap((p: unknown): ComboPair[] => {
      if (!Array.isArray(p) || p.length !== 2) return []
      const [a, b]: unknown[] = p
      return isMove(a) && isMove(b) && !isDuo(a) && !isDuo(b) && MOVES[a].type === types[0] && MOVES[b].type === types[1] ? [[a, b]] : []
    })
    out[id] = union([], pairs)
  }
  return out
}
