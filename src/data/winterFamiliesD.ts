import type { EggTier } from '../game/eggs'
import { line2, type HatchlingDef } from './playableLines'

/**
 * Natal 2026's fourth batch: Bonsly's line, brought in for the Christmas tree
 * the Realm's grove made of its Sudowoodo. Its mechanic rides on
 * `Player.kitWD` (`game/winterKitDRules.ts` has the numbers,
 * `game/winterKitDSystem.ts` runs them), its signature is in
 * `game/winterKitDMoves.ts` and its words in `i18n/winterFamiliesD.ts`.
 *
 * - Bonsly stops and bursts into Fake Tears: the foes around fall for it and
 *   take harder hits for a moment.
 * - Sudowoodo pretends to be a tree. Standing still it freezes in its pose:
 *   the foes lose track of it and nothing hurts it while it holds. The moment
 *   it moves (or can't hold the pose any longer) it whacks everything around,
 *   harder the longer it stood there. A Rock type that hates water: wet, it
 *   can't hold still half as long, and winds up twice as fast.
 * - Rock Throw, the signature: rocks lobbed at the nearest foes.
 *
 * Where the family comes from is `SUDOWOODO_EGG` alone: the Ovo de Natal's,
 * with Stantler, Vanillite, Eiscue and Chingling (a provisional call: change
 * that one line, the `where` words and the test that lists the egg's four).
 * Like them it stays out of the Desafio do dia's pool, the shiny tickets and
 * the determinism scenarios. Its two species keep roaming the horde as wild
 * Pokémon (`ENEMIES.bonsly`, `ENEMIES.sudowoodo`), like Stantler and Delibird.
 */
export const SUDOWOODO_EGG = 'christmas' satisfies EggTier

export const WINTER_FAMILIES_D = {
  bonsly: {
    name: 'Bonsly', color: '#b07840', egg: SUDOWOODO_EGG, stats: { maxHp: 20, armor: 1, speed: -2 }, signature: 'rockThrow',
    learnset: [['rockThrow', 'flail', 'rockTomb', 'lowKick', 'suckerPunch'], ['woodHammer', 'hammerArm', 'stealthRock', 'rollout', 'earthquake']],
    line: line2(['Bonsly', 438, ['rock']], ['Sudowoodo', 185, ['rock']], { maxHp: 50, might: 0.22, armor: 1 }),
  },
} as const satisfies Record<string, HatchlingDef>

export const WINTER_FAMILIES_D_ABILITIES = {
  bonsly: ['sturdy', 'rockHead', 'rattled'],
} as const

/** The batch's families, for the draws that must keep their old picks (the determinism runs) and the event's day lock. */
export const WINTER_FAMILY_D_IDS = Object.keys(WINTER_FAMILIES_D) as ReadonlyArray<keyof typeof WINTER_FAMILIES_D>
