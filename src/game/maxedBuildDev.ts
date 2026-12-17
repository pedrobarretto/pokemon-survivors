import { evolutionOf } from '../data/evolutions'
import { legendSignature } from '../data/legends'
import { ITEM_IDS, ITEMS, type ItemDef, type ItemId } from '../data/items'
import { dropItem } from './consumables'
import { readyDuos } from './duoRules'
import { buildMaxed, gainXp, MAX_ITEMS, MAX_MOVES, maxedBonus, recomputeStats } from './leveling'
import { runLearnset } from './learnsets'
import { maxMoveLevel } from './moves'
import type { Game, OwnedMove } from './types'

/**
 * Dev-console helper for the XP items on a maxed build (WAV-52):
 * `ps.maxBuild()` fills the running game's six move slots (the line's own
 * moves, evolved, no duo between them) and six item slots (a Lucky Egg and items none
 * of the moves pair with) at their max but one move a level short, so the next
 * level-up's card maxes the build; `('full')` maxes it now, `('levelUp')`
 * brings that level-up, `('share')` drops an Exp. Share 40 px to the right,
 * and no argument after one prints where the build stands. Wired in `main.ts`
 * for dev builds only.
 */
export const maxedBuildDevTools = (game: () => Game | undefined) => ({
  maxBuild: (what: 'short' | 'full' | 'levelUp' | 'share' | 'state' = 'short') => {
    const g = game()
    if (!g) return 'ps: start a run first'
    const p = g.player
    if (what === 'share') return void dropItem(g, p.x + 40, p.y, 'expShare')
    if (what === 'levelUp') return void gainXp(g, p.xpNext - p.xp)
    if (what === 'state') return { maxed: buildMaxed(p), bonus: maxedBonus(p), might: p.stats.might, growth: p.stats.growth }
    const moves: OwnedMove[] = []
    // Evolved moves, as a build ends up late in a run: a base move at its max would still have its evolution (and a swap card) to come.
    for (const id of runLearnset(p.starter, p.branch).map((m) => evolutionOf(m)?.to ?? m)) {
      if (moves.length >= MAX_MOVES || moves.some((m) => m.id === id)) continue
      const next = [...moves, { id, level: maxMoveLevel(id), cooldown: 0.5, path: 0 }]
      if (readyDuos(next, legendSignature(p.starter), p.banished).length === 0) moves.splice(0, moves.length, ...next)
    }
    const pairs = new Set<ItemId>(moves.flatMap((m): ItemId[] => {
      const evo = evolutionOf(m.id)
      return evo ? [evo.item] : []
    }))
    const others = ITEM_IDS.filter((id) => id !== 'luckyEgg' && !pairs.has(id) && !(ITEMS[id] as ItemDef).boosts)
    const items: ItemId[] = ['luckyEgg', ...others.slice(0, MAX_ITEMS - 1)]
    if (what === 'short' && moves[0]) moves[0].level--
    p.moves = moves
    p.items = items.map((id) => ({ id, level: ITEMS[id].levels.length }))
    recomputeStats(g)
    return { moves: moves.map((m) => `${m.id}:${m.level}`), items: p.items.map((i) => `${i.id}:${i.level}`), maxed: buildMaxed(p) }
  },
})
