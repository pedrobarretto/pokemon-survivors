import { ROAMER_IDS, SWORDS, type RoamerId, type SwordId } from '../data/legends'
import { SWORD_DUELS } from '../data/quests'
import { createDuel } from './duels'
import { createRoam, roamerBody } from './roamers'
import type { Game } from './types'
import { createStorm } from './zeraora'

/**
 * Dev console helpers for the open map's legends (`quests.ts`):
 * `ps.roam('uxie', 0.4)` brings a roaming legend (a lake legend or a Force of
 * Nature: `ps.roam('thundurus', 0.5)`, its weather and, on its first visit,
 * its entrance) with 40% of its HP now (a third `'shiny'`: shiny, as one that
 * got away before comes back, `WildStart.shiny`),
 * `ps.duel('cobalion')` puts a Sword waiting 70 px ahead of the player (whatever
 * the biome), `ps.duel('cobalion', 'now')` starts its duel at once,
 * `ps.storm()` gathers Zeraora's storm 110 px ahead of the player now
 * (whatever the biome and the sky; `ps.storm('wait')` only brings the storm to
 * the run, waiting for the rainy Power Plant as a seed's would), and
 * `ps.quests()` prints the run's roamer, duel and storm.
 */
export const questDevTools = (game: () => Game | undefined) => {
  const playing = (fn: (g: Game) => unknown) => () => {
    const g = game()
    if (!g || g.phase !== 'playing') return 'ps: start a run (and close menus) first'
    return fn(g)
  }
  return {
    roam: (legend: RoamerId = 'uxie', left = 1, shiny?: 'shiny') => {
      if (!ROAMER_IDS.includes(legend)) return `Roamers: ${ROAMER_IDS.join(', ')}`
      return playing((g) => {
        const body = roamerBody(g)
        if (body) body.hp = 0
        g.quests.roam = { ...createRoam(g.terrain.seed, legend, Math.min(1, Math.max(0.01, left)), false, shiny === 'shiny'), next: g.time }
        return `${legend} comes now with ${Math.round(left * 100)}% of its HP${shiny === 'shiny' ? ', shiny' : ''}`
      })()
    },
    /** `ps.duel('cobalion')` puts a Sword waiting 70 px ahead (`'now'` starts its duel at once); a third `'shiny'` stages one caught, back shiny for its shiny hunt. */
    duel: (sword: SwordId = 'cobalion', when?: 'now' | 'wait', shiny?: 'shiny') => {
      if (!SWORDS.includes(sword)) return `Swords: ${SWORDS.join(', ')}`
      return playing((g) => {
        const p = g.player
        const hunt = shiny === 'shiny' ? { again: true as const, shiny: true as const } : {}
        g.quests.duel = { ...createDuel(sword), ...hunt, stage: 'waiting', x: Math.round(p.x + 70), y: Math.round(p.y), left: 40, stand: when === 'now' ? 99 : 0 }
        return `${sword} waits (${SWORD_DUELS[sword].test.kind} test)${when === 'now' ? ': the duel starts' : ''}${shiny ? ', shiny' : ''}`
      })()
    },
    storm: (when?: 'wait') =>
      playing((g) => {
        const p = g.player
        g.quests.storm = when === 'wait' ? createStorm() : { ...createStorm(), stage: 'gathering', x: Math.round(p.x + p.facing.x * 110), y: Math.round(p.y + p.facing.y * 110) }
        if (when !== 'wait') g.events.push({ kind: 'storm', moment: 'gathering' })
        return when === 'wait' ? 'The storm waits for the rainy Power Plant' : 'The storm gathers: Zeraora comes'
      })(),
    quests: playing((g) => g.quests),
  }
}
