import type { PlayableId } from '../data/hatchlings'

/**
 * What the partner select's Aleatório draws from: the Pokémon of the shown tab
 * the player may pick in this mode (`playable`: hatched, captured, bought, a
 * legend room's captured legends), but the one already selected.
 */
export const randomPool = (shown: readonly PlayableId[], selected: PlayableId, playable: (id: PlayableId) => boolean): PlayableId[] =>
  shown.filter((id) => id !== selected && playable(id))

/**
 * One of `pool` for `roll` in [0, 1), or null when it's empty. The screen rolls
 * `Math.random`: the pick is the shell's, never the simulation's seeded rng.
 */
export const drawRandom = <T>(pool: readonly T[], roll: number): T | null => (pool.length === 0 ? null : pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))]!)
