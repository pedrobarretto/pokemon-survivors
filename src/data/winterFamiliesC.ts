import type { HatchlingDef } from './playableLines'

/**
 * Natal 2026's Christmas Night family: Iron Bundle, the Delibird of the
 * future, the community goal's last prize (it comes with its shiny, from the
 * goal's gift alone, never before the Christmas Night: `game/eventFamilies.ts`
 * keeps it out of sight until then). One stage, a regular Pokémon (never in
 * the Legend mode), with a machine's mechanic on `Player.kitWC`
 * (`game/winterKitCRules.ts` has the numbers, `game/winterKitCSystem.ts` runs
 * them), a signature in `game/winterKitCMoves.ts` and its words in
 * `i18n/winterFamiliesC.ts`.
 *
 * - Quark Drive: the sack on its back charges with everything Iron Bundle
 *   picks up. Full, it blasts the foes around and burns its thrusters for a
 *   few seconds, raising whichever stat the build made its best (Speed out of
 *   the egg, as in the games). Then it vents before charging again.
 * - Chilling Water: a jet of ice water out of the sack, whose kick sends Iron
 *   Bundle skating the other way (how it gets around in the games). With the
 *   thrusters burning, the jet freezes.
 *
 * `egg: 'found'`: it stays out of the Desafio do dia, the shiny tickets and
 * every egg and Safari pool; its locked card reads `where` in the words.
 */
export const WINTER_FAMILIES_C = {
  ironBundle: {
    name: 'Iron Bundle', color: '#e04040', egg: 'found', stats: { maxHp: 10, might: 0.14, speed: 10, cooldown: -0.04 }, signature: 'chillingWater',
    learnset: [['chillingWater', 'powderSnow', 'waterGun', 'whirlpool', 'auroraVeil', 'avalanche', 'drillPeck', 'acrobatics', 'airCutter', 'uTurn']],
    line: [{ name: 'Iron Bundle', dex: 991, types: ['ice', 'water'], bonus: {} }],
  },
} as const satisfies Record<string, HatchlingDef>

export const WINTER_FAMILIES_C_ABILITIES = {
  ironBundle: ['clearBody', 'lightMetal', 'keenEye'],
} as const

/** The batch's families, for the draws that must keep their old picks (the determinism runs) and the event's day lock. */
export const WINTER_FAMILY_C_IDS = Object.keys(WINTER_FAMILIES_C) as ReadonlyArray<keyof typeof WINTER_FAMILIES_C>

/** Iron Bundle's species: an event's own, which no region's Pokédex asks for (`game/dexRegions.ts`). */
export const IRON_BUNDLE_DEX = WINTER_FAMILIES_C.ironBundle.line[0].dex
