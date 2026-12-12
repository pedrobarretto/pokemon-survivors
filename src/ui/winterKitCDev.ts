import { recomputeStats } from '../game/leveling'
import type { Game } from '../game/types'
import { quarkNeed, QUARK_STATS, WINTER_KIT_C, type QuarkStat } from '../game/winterKitCRules'
import { winterKitCPickup } from '../game/winterKitCSystem'

/** A moment of the Quark Drive `ps.kitWC` stages by name. */
type Stage = 'drive' | 'full' | 'vent' | 'ready' | QuarkStat

const isStat = (s: string): s is QuarkStat => (QUARK_STATS as readonly string[]).includes(s)

/**
 * Dev-console stage for Natal 2026's Iron Bundle
 * (`game/winterKitCRules.ts`): `ps.kitWC()` prints the running player's kit,
 * `ps.kitWC({ charge: 20 })` merges fields into it (and recomputes the
 * stats), and a name stages a moment: `'drive'` ignites the Quark Drive now
 * (blast and all, raising the build's best stat), `'speed'`, `'might'`,
 * `'haste'` or `'area'` ignite it on that stat whatever the build, `'full'`
 * leaves the sack one pickup short, `'vent'` cuts the thrusters into the
 * vent and `'ready'` ends the vent. Wired in `main.ts` for dev builds only.
 */
export const winterKitCDevTools = (game: () => Game | undefined) => ({
  kitWC: (stage?: Stage | Readonly<Record<string, number | string>>) => {
    const g = game()
    const p = g?.player
    const k = p?.kitWC
    if (!g || !p || !k) return console.warn("ps: start a run with Iron Bundle: ps.startRun('ironBundle')")
    if (typeof stage === 'object') Object.assign(k, stage)
    else if (stage === 'drive' || (stage !== undefined && isStat(stage))) {
      // The sack fills on a made-up pickup, as a real one would fill it.
      Object.assign(k, { on: 0, down: 0, charge: quarkNeed(p.level) })
      recomputeStats(g)
      winterKitCPickup(g, { id: -1, x: p.x, y: p.y, vx: 0, vy: 0, attracted: true, age: 0, kind: 'xp', value: 0 })
      if (stage !== 'drive') k.stat = stage
    } else if (stage === 'full') Object.assign(k, { on: 0, down: 0, charge: quarkNeed(p.level) - 1 })
    else if (stage === 'vent') Object.assign(k, { on: 0, down: WINTER_KIT_C.quark.cooldown })
    else if (stage === 'ready') k.down = 0
    recomputeStats(g)
    return { ...k }
  },
})
