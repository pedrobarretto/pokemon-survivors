import * as dm from '../engine/dmath'
import { createRng, hash2, pick, seedFrom } from '../engine/rng'
import type { EnemyId } from '../data/enemies'
import { EVENTS, winterCandidates, type WaveEvent } from '../data/waves'
import { WINTER_BOSS } from '../data/winterBosses'

/**
 * Who Natal 2026's Chefes da Nevasca bring to a Christmas run
 * (`data/winterBosses.ts`), from its seed alone: the winter bosses of the
 * regular wave boss slots and the surprise bosses off the schedule. Pure
 * functions of the data, like `christmasCast.ts` (which deals them into the
 * roster), so the run's rng never moves for them.
 */

/**
 * The winter bosses of a Christmas run with `seed`, aligned with `events`:
 * each regular boss slot takes one of its pool (`winterCandidates`), never one
 * already drawn; null for every other event. Drawn on an rng of their own
 * (from the seed), so the rest of the roster stays the same and drawing again
 * gives the same bosses.
 */
export const drawWinterBosses = (seed: number, events: readonly WaveEvent[] = EVENTS): (EnemyId | null)[] => {
  const rng = createRng(seedFrom(`winter:${seed}`))
  const drawn = new Set<EnemyId>()
  return events.map((e) => {
    if (e.kind !== 'boss') return null
    const open = winterCandidates(e).filter((id) => !drawn.has(id))
    if (open.length === 0) return null
    const id = pick(rng, open)
    drawn.add(id)
    return id
  })
}

/**
 * A boss a Christmas run brings off the schedule: due `at` (run time), given
 * up at `until`; it waits `wait` s for a wave boss still standing, and counts
 * as the wave of `wave` (`bossWaveAt`), so the next slot's boss chases it off.
 */
export type Surprise = { enemy: EnemyId; at: number; until: number; wait: number; wave: number }

/** A surprise's time: its `at`, moved by up to ±`jitter` from the seed (`salt` tells the surprises apart). */
const surpriseAt = (seed: number, salt: number, s: { at: number; jitter: number }) => s.at + dm.round((hash2(seed, salt, 1225) * 2 - 1) * s.jitter)

/**
 * The surprise bosses of a second-week Christmas run with `seed`, soonest
 * first: Delibird Noel in some runs (`WINTER_BOSS.santa.chance`), and on the
 * Christmas Night (`night`) its guest in every one.
 */
export const surprisesOf = (seed: number, night: boolean): Surprise[] => {
  const { santa, bundle } = WINTER_BOSS
  return [
    ...(hash2(seed, 0, 1225) < santa.chance ? [{ enemy: santa.enemy, at: surpriseAt(seed, 1, santa), until: santa.until, wait: santa.wait, wave: santa.wave } satisfies Surprise] : []),
    ...(night ? [{ enemy: bundle.enemy, at: surpriseAt(seed, 2, bundle), until: bundle.until, wait: bundle.wait, wave: bundle.wave } satisfies Surprise] : []),
  ]
}
