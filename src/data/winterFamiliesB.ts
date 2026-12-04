import { line2, type HatchlingDef } from './playableLines'

/**
 * Natal 2026's second batch of families, each with a mechanic of its own
 * (`game/winterKitBRules.ts` has the numbers, `game/winterKitBSystem.ts` runs
 * them on `Player.kitWB`), a signature in `game/winterKitBMoves.ts` and its
 * words in `i18n/winterFamiliesB.ts`. Chingling hatches from the Ovo de Natal
 * alone (`EGG_TIERS.christmas`, Delibird's stall); no egg brings the other
 * three (`egg: 'found'`): theirs is the Safári de Natal.
 *
 * - Chingling leaves a bell where it casts: bells near each other resonate,
 *   tolling harder, and all of them answer its Uproar.
 * - Cubchoo's nose fills with ice until it sneezes a blast that freezes;
 *   Beartic's sneeze lays an ice path, and it skates as it walks.
 * - Cetoddle rolls a snowball along as it walks: the bigger, the harder its
 *   next Ice Spinner. Sheer Force while it snows.
 * - Bergmite grows ice plates (armor) and calves them off as short walls that
 *   hold the horde and stop shots; a hit breaks one off too.
 */
export const WINTER_FAMILIES_B = {
  chingling: {
    name: 'Chingling', color: '#f0d048', egg: 'christmas', stats: { area: 0.08, maxHp: -10, speed: 2 }, signature: 'uproar',
    learnset: [['uproar', 'psyshock', 'disarmingVoice', 'futureSight'], ['magicCoat', 'hex', 'shockWave', 'dreamEater', 'solarBeam']],
    line: line2(['Chingling', 433, ['psychic']], ['Chimecho', 358, ['psychic']], { maxHp: 40, might: 0.2, area: 0.1 }),
  },
  cubchoo: {
    name: 'Cubchoo', color: '#88c8e8', egg: 'found', stats: { maxHp: 10, might: 0.04 }, signature: 'hail',
    learnset: [['hail', 'iceShard', 'furySwipes', 'brine'], ['sheerCold', 'icicleCrash', 'focusPunch', 'thrash', 'whirlpool']],
    line: line2(['Cubchoo', 613, ['ice']], ['Beartic', 614, ['ice']], { maxHp: 55, might: 0.24, speed: 2 }),
  },
  cetoddle: {
    name: 'Cetoddle', color: '#e8f0f8', egg: 'found', stats: { maxHp: 25, speed: -2, might: 0.02 }, signature: 'iceSpinner',
    learnset: [['iceSpinner', 'iceShard', 'echoedVoice', 'bounce'], ['icicleSpear', 'earthquake', 'flail', 'brine', 'sheerCold']],
    line: line2(['Cetoddle', 974, ['ice']], ['Cetitan', 975, ['ice']], { maxHp: 75, might: 0.24, speed: 2 }),
  },
  bergmite: {
    name: 'Bergmite', color: '#a8e0f0', egg: 'found', stats: { maxHp: 15, armor: 1, speed: -6 }, signature: 'bodyPress',
    learnset: [['bodyPress', 'iceShard', 'iceBall', 'crunch'], ['sheerCold', 'gyroBall', 'flashCannon', 'stealthRock', 'curse']],
    line: line2(['Bergmite', 712, ['ice']], ['Avalugg', 713, ['ice']], { maxHp: 65, armor: 2, might: 0.2 }),
  },
} as const satisfies Record<string, HatchlingDef>

export const WINTER_FAMILIES_B_ABILITIES = {
  chingling: ['levitate', 'synchronize', 'sereneGrace'],
  cubchoo: ['snowCloak', 'slushRush', 'swiftSwim'],
  cetoddle: ['thickFat', 'slushRush', 'iceBody'],
  bergmite: ['sturdy', 'iceBody', 'shellArmor'],
} as const

/** The batch's families, for the draws that must keep their old picks (the determinism runs). */
export const WINTER_FAMILY_B_IDS = Object.keys(WINTER_FAMILIES_B) as ReadonlyArray<keyof typeof WINTER_FAMILIES_B>
