import { ITEMS, type ItemId } from '../data/items'
import { reacting, reactsTo } from '../game/itemKitRules'
import { MOVES, type MoveId } from '../game/moves'
import type { Player } from '../game/types'
import { t } from '../i18n'
import { itemIcon, moveIcon, sparkleIcon } from '../render/art'
import { h } from './dom'

/** Moves a chip draws before it stops: Kartana learns eight slicing ones. */
const CHIP_MOVES = 4

/**
 * "[Scope Lens] MAX + [moves] → ✦": an item at its max makes these moves
 * react (`game/itemKitRules.ts`), beside the evolution recipes on the
 * level-up cards. `on` lights it up.
 */
export const reactionChip = (item: ItemId, moves: readonly MoveId[], on: boolean) =>
  h(
    'span',
    { class: on ? 'evo-recipe reaction ready' : 'evo-recipe reaction', title: `${ITEMS[item].name} (${t().max}) + ${moves.map((id) => MOVES[id].name).join(', ')}` },
    h('img', { src: itemIcon(item), alt: '' }),
    h('small', {}, t().max),
    '+',
    ...moves.slice(0, CHIP_MOVES).map((id) => h('img', { src: moveIcon(id), alt: '' })),
    '→',
    h('img', { src: sparkleIcon(), alt: '' }),
  )

/** The item icon a move wears while it reacts to it (the pause menu's loadout), or nothing. */
export const reactionMark = (p: Player, id: MoveId, cls: string) => {
  const item = reactsTo(id)
  return item !== null && reacting(p, id) && h('img', { class: `ability-mark ${cls}`, src: itemIcon(item), alt: '', title: `${ITEMS[item].name}: ${t().reactions.effects[item]}` })
}
