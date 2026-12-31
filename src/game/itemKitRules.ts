import { ITEM_IDS, ITEMS, type ItemDef, type ItemId } from '../data/items'
import { hasTag, MOVES, type MoveId, type MoveTag } from './moves'

/**
 * The held items with an effect of their own, one per family of moves
 * (`ItemDef.family`): the Scope Lens's critical hits (slicing moves), the
 * Rocky Helmet's answer to a blow (punches), the Razor Fang's finish (bites)
 * and the Shell Bell's toll (sound moves). Each level is a number on the
 * stats (`critChance`, `retaliate`, `finish`, `toll`); at its max the item
 * also changes how the moves of its family act, signatures and TMs included:
 * the reaction. Pure rules and numbers here, what they do in a run in
 * `itemKitSystem.ts`.
 */
export const ITEM_KIT = {
  /** Scope Lens. A critical hit deals `mult` times the damage. Reaction: a slicing one cuts up to `foes` more within `range` px for `share` of it. */
  crit: { mult: 2, cleave: { foes: 2, range: 64, share: 0.4 } },
  /** Rocky Helmet. A blow taken strikes every foe within `r` px for `retaliate` times the contact power. Reaction: punches recharge at once, at most every `rest` s. */
  helmet: { r: 52, knockback: 110, rest: 2 },
  /** Razor Fang. Reaction: a bite's KO makes regular foes within `range` px flinch for `stun` s, up to `foes` of them. */
  fang: { range: 56, foes: 4, stun: 0.4 },
  /** Shell Bell. Tolls every `kos` KOs, at most every `rest` s. Reaction: sound moves echo `echo` s after it, at the Echo's half damage. */
  bell: { kos: 25, rest: 4, echo: 0.3 },
} as const

/** What the items remember of a player in a run (`Player.itemKit`), absent until one of them needs it. */
export type ItemKit = {
  /** KOs toward the Shell Bell's next toll. */
  kos: number
  /** Game time (`g.now`) the bell may toll again. */
  bellAt: number
  /** Game time (`g.now`) the Rocky Helmet may recharge the punches again. */
  punchAt: number
  /** The items whose reaction is on, for the shell to tell when one comes on. */
  lit: FamilyItemId[]
}

export const createItemKit = (): ItemKit => ({ kos: 0, bellAt: 0, punchAt: 0, lit: [] })

/** The items that work with a family of moves. */
export type FamilyItemId = { [K in ItemId]: (typeof ITEMS)[K] extends { family: MoveTag } ? K : never }[ItemId]

/** The kind of move an item works with (`ItemDef.family`), or null for the rest. */
export const familyOf = (id: ItemId): MoveTag | null => (ITEMS[id] as ItemDef).family ?? null

const isFamilyItem = (id: ItemId): id is FamilyItemId => familyOf(id) !== null

/** The same, in catalog order. */
export const FAMILY_ITEMS = ITEM_IDS.filter(isFamilyItem)

/** Whether a move is of an item's family. */
export const inFamily = (item: ItemId, move: MoveId) => {
  const tag = familyOf(item)
  return tag !== null && hasTag(MOVES[move], tag)
}

/** The item a move reacts to at its max, or null. No move is of two families (`itemKit.test.ts`). */
export const reactsTo = (move: MoveId): FamilyItemId | null => FAMILY_ITEMS.find((id) => inFamily(id, move)) ?? null

type Held = { items: readonly { id: ItemId; level: number }[] }

/** Whether an item is held at its max, which turns its reaction on. */
export const itemMaxed = (p: Held, id: ItemId) => p.items.some((i) => i.id === id && i.level >= ITEMS[id].levels.length)

/** Whether `move` reacts to a held item right now. */
export const reacting = (p: Held, move: MoveId) => {
  const item = reactsTo(move)
  return item !== null && itemMaxed(p, item)
}

/** The items whose reaction is on: at their max with a move of their family held. */
export const litItems = (p: Held & { moves: readonly { id: MoveId }[] }): FamilyItemId[] =>
  FAMILY_ITEMS.filter((id) => itemMaxed(p, id) && p.moves.some((m) => inFamily(id, m.id)))
