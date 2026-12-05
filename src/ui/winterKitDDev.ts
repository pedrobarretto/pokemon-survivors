import type { Game } from '../game/types'
import { WINTER_KIT_D } from '../game/winterKitDRules'

/** A moment of the line's mechanic `ps.kitWD` stages by name. */
type Stage = 'tears' | 'pose' | 'full' | 'whack' | 'ready' | 'wait'

/**
 * Dev-console stage for Natal 2026's Bonsly line
 * (`game/winterKitDRules.ts`): `ps.kitWD()` prints the running player's kit,
 * `ps.kitWD({ ready: 3 })` merges fields into it, and a name stages a moment:
 * `'tears'` makes Bonsly cry at the next tick it stands still (as Sudowoodo,
 * it strikes the pose), `'pose'` puts Sudowoodo in its tree pose now
 * (`ps.evolve()` a Bonsly first), `'full'` in the pose wound all the way up (step
 * to whack at the peak), `'whack'` breaks the pose now, `'ready'` ends the
 * wait and `'wait'` starts it. Wired in `main.ts` for dev builds only.
 */
export const winterKitDDevTools = (game: () => Game | undefined) => ({
  kitWD: (stage?: Stage | Readonly<Record<string, number | boolean>>) => {
    const g = game()
    const p = g?.player
    const k = p?.kitWD
    if (!g || !p || !k) return console.warn("ps: start a run with Bonsly: ps.startRun('bonsly')")
    const P = WINTER_KIT_D.pose
    if (typeof stage === 'object') Object.assign(k, stage)
    else if (stage === 'tears' || stage === 'ready') {
      k.ready = 0
      // Standing still long enough already, so the next tick starts it.
      if (stage === 'tears') p.still = Math.max(p.still, P.settle + WINTER_KIT_D.tears.settle)
    } else if (stage === 'pose' || stage === 'full') {
      if (p.stage < 1) return console.warn('ps: only Sudowoodo poses: ps.evolve() first')
      p.hidden = { left: stage === 'full' ? 60 : P.hold, move: 'rockThrow' }
      Object.assign(k, { on: true, ready: 0, wet: false, posed: stage === 'full' ? P.hold : 0 })
    } else if (stage === 'whack') {
      // The system sees the pose gone on its next tick and whacks.
      if (p.hidden?.move === 'rockThrow') p.hidden = null
    } else if (stage === 'wait') Object.assign(k, { on: false, ready: p.stage >= 1 ? P.cooldown : WINTER_KIT_D.tears.cooldown })
    return { ...k }
  },
})
