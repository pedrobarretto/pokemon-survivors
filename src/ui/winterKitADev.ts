import { recomputeStats } from '../game/leveling'
import type { Game } from '../game/types'
import { dropGift } from '../game/winterKitAMoves'
import { rainOf, sackNeed, WINTER_KIT_A } from '../game/winterKitARules'

/** A moment of a family's mechanic `ps.kitWA` stages by name. */
type Stage = 'rain' | 'sack' | 'gift' | 'evolve' | 'shield' | 'frost' | 'break' | 'face'

/**
 * Dev-console stage for Natal 2026's first batch of families
 * (`game/winterKitARules.ts`): `ps.kitWA()` prints the running player's kit,
 * `ps.kitWA({ kos: 60 })` merges fields into it (and recomputes the stats),
 * and a name stages a moment: Delibird's `'rain'` (the sack empties now),
 * `'sack'` (one KO short of full) and `'gift'` (a healing present);
 * Stantler's `'evolve'` (Psyshield Bash's KOs are enough) and `'shield'`;
 * Vanillite's `'frost'` (the cold is full); Eiscue's `'break'` (the Ice Face
 * is gone, as after a hit) and `'face'` (it is back). Wired in `main.ts` for
 * dev builds only.
 */
export const winterKitADevTools = (game: () => Game | undefined) => ({
  kitWA: (stage?: Stage | Readonly<Record<string, number | boolean>>) => {
    const g = game()
    const p = g?.player
    const k = p?.kitWA
    if (!g || !p || !k) return console.warn('ps: start a run with one of Natal 2026’s families: ps.startRun(\'delibird\') (stantler, vanillite, eiscue)')
    if (typeof stage === 'object') Object.assign(k, stage)
    else if (stage !== undefined) {
      if (k.kind === 'sack' && stage === 'rain') Object.assign(k, { rain: rainOf(p.level).presents, gifts: rainOf(p.level).gifts, next: 0 })
      else if (k.kind === 'sack' && stage === 'sack') k.kos = sackNeed(p.level) - 1
      else if (k.kind === 'sack' && stage === 'gift') dropGift(g)
      else if (k.kind === 'antlers' && stage === 'evolve') k.kos = WINTER_KIT_A.antlers.evolve
      else if (k.kind === 'antlers' && stage === 'shield') k.shield = WINTER_KIT_A.antlers.shield.hold
      else if (k.kind === 'chill' && stage === 'frost') k.cold = WINTER_KIT_A.chill.full
      else if (k.kind === 'face' && stage === 'break') k.down = k.total = WINTER_KIT_A.face.cooldown
      else if (k.kind === 'face' && stage === 'face') k.down = 0
      else return console.warn(`ps: '${stage}' is not a moment of this family (${k.kind})`)
    }
    recomputeStats(g)
    return { ...k }
  },
})
