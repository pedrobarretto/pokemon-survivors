import { line2, line3, type HatchlingDef } from './playableLines'

/**
 * Natal 2026's first batch of playable families, each with a mechanic of its
 * own on `Player.kitWA` (`game/winterKitARules.ts` has the numbers,
 * `game/winterKitASystem.ts` runs them), a signature in
 * `game/winterKitAMoves.ts` and its words in `i18n/winterFamiliesA.ts`.
 *
 * - Delibird, the event's face, throws presents: boxes of three sizes that
 *   burst, and now and then one that heals whoever opens it. Its sack fills
 *   with KOs and empties in a rain of presents. It never evolves.
 * - Stantler charges behind a psychic shield. Psyshield Bash's KOs grow it
 *   into Wyrdeer, as in Hisui (or its level does), whose antlers pull a trail
 *   of light that puts the foes on it to sleep.
 * - Vanillite gathers cold from the foes around it and lets it go in a frost
 *   that freezes them. Vanilluxe's two heads cast every move in pairs.
 * - Eiscue's Ice Face takes a hit and shatters; without it Eiscue runs faster
 *   until the block grows back (sooner in the snow). It never evolves.
 *
 * Stantler, Vanillite and Eiscue hatch from the Ovo de Natal alone
 * (`EGG_TIERS.christmas`, Delibird's stall); Delibird is `egg: 'found'`: only
 * the Saco do Delibird brings it (`game/christmasSack.ts`). The locked card
 * reads `where` in the words.
 */
export const WINTER_FAMILIES_A = {
  delibird: {
    name: 'Delibird', color: '#e04848', egg: 'found', stats: { maxHp: 25, might: 0.12, speed: 4, cooldown: -0.04 }, signature: 'present',
    learnset: [['present', 'iceShard', 'drillPeck', 'quickAttack', 'gust', 'bounce', 'roost', 'sheerCold', 'braveBird', 'swift']],
    line: [{ name: 'Delibird', dex: 225, types: ['ice', 'flying'], bonus: {} }],
  },
  stantler: {
    name: 'Stantler', color: '#b08858', egg: 'christmas', stats: { maxHp: 15, speed: 4, might: 0.04 }, signature: 'psyshieldBash',
    learnset: [['psyshieldBash', 'hornAttack', 'swift', 'wildCharge', 'suckerPunch'], ['psyshock', 'futureSight', 'earthquake', 'thunder']],
    line: line2(['Stantler', 234, ['normal']], ['Wyrdeer', 899, ['normal', 'psychic']], { maxHp: 55, might: 0.22, speed: 3 }),
  },
  vanillite: {
    name: 'Vanillite', color: '#c8e0f8', egg: 'christmas', stats: { maxHp: 5, speed: -3, area: 0.04 }, signature: 'mirrorShot',
    learnset: [['mirrorShot', 'icicleSpear', 'iceShard', 'waterGun'], ['frostBreath', 'avalanche', 'flashCannon'], ['sheerCold', 'selfDestruct', 'gyroBall']],
    // Vanilluxe's second head repeats every cast (`winterKitACast`), so its own bonus is lean.
    line: line3(['Vanillite', 582, ['ice']], ['Vanillish', 583, ['ice']], ['Vanilluxe', 584, ['ice']], [
      { maxHp: 30, might: 0.08, area: 0.04 },
      { maxHp: 55, might: 0.1, area: 0.06 },
    ]),
  },
  eiscue: {
    name: 'Eiscue', color: '#88c8f0', egg: 'christmas', stats: { maxHp: 30, might: 0.22, area: 0.04 }, signature: 'headbutt',
    learnset: [['headbutt', 'iceShard', 'icicleCrash', 'powderSnow', 'auroraVeil', 'brine', 'waterfall', 'dive', 'whirlpool', 'sheerCold']],
    line: [{ name: 'Eiscue', dex: 875, types: ['ice'], bonus: {} }],
  },
} as const satisfies Record<string, HatchlingDef>

export const WINTER_FAMILIES_A_ABILITIES = {
  delibird: ['vitalSpirit', 'hustle', 'insomnia'],
  stantler: ['intimidate', 'frisk', 'innerFocus'],
  vanillite: ['iceBody', 'snowCloak', 'weakArmor'],
  eiscue: ['iceBody', 'slushRush', 'snowWarning'],
} as const

/** The batch's families, for the draws that must keep their old picks (the Desafio do dia, the determinism runs). */
export const WINTER_FAMILY_A_IDS = Object.keys(WINTER_FAMILIES_A) as ReadonlyArray<keyof typeof WINTER_FAMILIES_A>
