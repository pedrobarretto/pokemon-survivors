import * as dm from '../engine/dmath'
import { TAU } from '../engine/math'
import { recomputeStats } from './leveling'
import type { Game } from './types'
import { atStage, relink, WINTER_KIT_B } from './winterKitBRules'

/**
 * Dev-console stage for Natal 2026's second batch of families
 * (`winterKitBRules.ts`): `ps.kitWB()` prints the running player's kit,
 * `ps.kitWB({ snow: 1 })` merges fields into it (and recomputes the stats) and
 * `ps.kitWB('peak')` sets the mechanic at its peak: a full ring of bells that
 * all resonate, a nose about to sneeze, a full snowball, every plate on and
 * the next one about to calve. Wired in `main.ts` for dev builds only.
 */
export const winterKitBDevTools = (game: () => Game | undefined) => ({
  kitWB: (patch?: 'peak' | Readonly<Record<string, number | boolean>>) => {
    const g = game()
    const p = g?.player
    const k = p?.kitWB
    if (!g || !p || !k) return console.warn('ps: start a run with one of the winter families (chingling, cubchoo, cetoddle, bergmite)')
    if (patch === 'peak') {
      switch (k.kind) {
        case 'chime': {
          const C = WINTER_KIT_B.chime
          const n = atStage(C.max, p.stage)
          k.bells = Array.from({ length: n }, (_, i) => ({
            x: p.x + dm.cos((i / n) * TAU) * 34, y: p.y + dm.sin((i / n) * TAU) * 34, left: atStage(C.life, p.stage), next: 0.2 + i * 0.25, links: 0,
          }))
          relink(k.bells, p.stage)
          break
        }
        case 'sneeze':
          k.meter = 1
          k.moving = 9
          break
        case 'snowball':
          k.snow = 1
          break
        case 'fortress':
          k.plates = atStage(WINTER_KIT_B.fortress.cap, p.stage)
          k.grow = 0.5
          break
        default:
      }
    } else if (patch) Object.assign(k, patch)
    recomputeStats(g)
    return { ...k }
  },
})
