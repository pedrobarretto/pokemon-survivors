import type { PokeType } from './types'

/**
 * Companions only a Mystery Gift brings (`game/supporters.ts`, the save's
 * `companions`): they only walk along. `sparkles` is what one leaves behind
 * as it walks (`render/companion.ts`): candy sparkles, or snow. `shiny:
 * 'gold'`: Gold supporters may take it along shiny. One whose id is a
 * playable family's too (Snom) is that family's companion with the gift's
 * extras on top: without the gift it walks as any hatched family does, no
 * sparkles and shiny only if owned so.
 */
export const SPECIAL_COMPANIONS = {
  /** The Noite das Bruxas supporters' (`game/halloween.ts`), shiny for the Gold ones. */
  pumpkaboo: { name: 'Pumpkaboo', dex: 710, types: ['ghost', 'grass'], sparkles: 'candy', shiny: 'gold' },
  /** Natal 2026's, for patrons and whoever donated before the event (`game/christmasSupport.ts`), shiny for the Gold ones. */
  snom: { name: 'Snom', dex: 872, types: ['ice', 'bug'], sparkles: 'snow', shiny: 'gold' },
} as const satisfies Record<string, { name: string; dex: number; types: readonly PokeType[]; sparkles?: CompanionSparkles; shiny?: 'gold' }>

/** What a gift-only companion leaves behind as it walks. */
export type CompanionSparkles = 'candy' | 'snow'

export type SpecialCompanionId = keyof typeof SPECIAL_COMPANIONS

export const SPECIAL_COMPANION_IDS = Object.keys(SPECIAL_COMPANIONS) as SpecialCompanionId[]

export const isSpecialCompanion = (v: unknown): v is SpecialCompanionId => SPECIAL_COMPANION_IDS.some((id) => id === v)
