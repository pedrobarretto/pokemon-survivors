import { ITEM_IDS, ITEMS, type ItemId } from '../data/items'
import * as dm from '../engine/dmath'
import { hurtPlayer } from './combat'
import { spawnEnemy } from './enemies'
import { FAMILY_ITEMS, inFamily, litItems, type FamilyItemId } from './itemKitRules'
import { MAX_ITEMS, MAX_MOVES, recomputeStats } from './leveling'
import { runLearnset } from './learnsets'
import { maxMoveLevel, MOVE_IDS } from './moves'
import type { Game } from './types'

/**
 * Dev-console helper for the items moves react to (`itemKitRules.ts`):
 * `ps.itemKit('scopeLens')` holds one at its max, with a move of its family
 * (the line's own, else any) if the build has none, so its reaction comes on;
 * a second argument sets another level. `ps.itemKit('blow')` lands a blow on
 * the player (the Rocky Helmet), `ps.itemKit('bell')` leaves the Shell Bell
 * one KO short, `ps.itemKit('crowd')` rings the player with foes and
 * `ps.itemKit()` prints where the four stand. Wired in `main.ts` for dev builds only.
 */
export const itemKitDevTools = (game: () => Game | undefined) => ({
  itemKit: (what?: FamilyItemId | 'blow' | 'bell' | 'crowd', level?: number) => {
    const g = game()
    if (!g) return 'ps: start a run first'
    const p = g.player
    if (what === 'blow') {
      p.iframes = 0
      return void hurtPlayer(g, 10)
    }
    if (what === 'bell') return void (p.itemKit && Object.assign(p.itemKit, { kos: 24, bellAt: 0 }))
    if (what === 'crowd') {
      for (let i = 0; i < 40; i++) spawnEnemy(g, 'rattata', p.x + dm.cos(i * 2.4) * (50 + i * 2), p.y + dm.sin(i * 2.4) * (50 + i * 2))
      return
    }
    if (what && FAMILY_ITEMS.includes(what)) {
      const lv = Math.max(1, Math.min(level ?? 99, ITEMS[what].levels.length))
      const held = p.items.find((i) => i.id === what)
      if (held) held.level = lv
      else {
        if (p.items.length >= MAX_ITEMS) p.items.pop()
        p.items.push({ id: what, level: lv })
      }
      if (!p.moves.some((m) => inFamily(what, m.id))) {
        const id = [...runLearnset(p.starter, p.branch), ...MOVE_IDS].find((move) => inFamily(what, move))!
        if (p.moves.length >= MAX_MOVES) p.moves.pop()
        p.moves.push({ id, level: maxMoveLevel(id), cooldown: 0.5, path: 0 })
      }
      recomputeStats(g)
    }
    const { critChance, retaliate, finish, toll } = p.stats
    return { items: ITEM_IDS.filter((id: ItemId) => p.items.some((i) => i.id === id)), on: litItems(p), critChance, retaliate, finish, toll, kit: p.itemKit }
  },
})
