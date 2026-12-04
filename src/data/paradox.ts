import type { HatchlingId } from './hatchlings'

/**
 * The Paradox Pokémon among the playable families (Iron Bundle, Natal 2026's
 * `data/winterFamiliesC.ts`): the partner select lists them in a section of
 * their own, under its heading, instead of among the egg families. A new one
 * is an id here.
 */
export const PARADOX_FAMILIES: readonly HatchlingId[] = ['ironBundle']

export const isParadox = (id: HatchlingId) => PARADOX_FAMILIES.includes(id)
