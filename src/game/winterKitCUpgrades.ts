import type { UpgradeStep } from './moves'

/**
 * The level-up steps of Iron Bundle's signature (`winterKitCMoves.ts`): plain
 * stat steps, with forks at Lv 4 and Lv 7. Data only, so the words
 * (`i18n/winterFamiliesC.ts`) are built from the same numbers in every
 * language. No Echo: a second cast would kick Iron Bundle twice.
 */
export const WINTER_KIT_C_UPGRADES = {
  chillingWater: [
    { damage: 2 }, { amount: 1 },
    { fork: [{ stats: { damage: 2 }, mods: ['cruel'] }, { stats: { area: 0.2 }, mods: ['trail'] }] },
    { cooldown: -0.12 }, { damage: 2 },
    { fork: [{ stats: { damage: 3 }, mods: ['hunter'] }, { stats: { amount: 1 }, mods: ['burstOnKill'] }] },
    { damage: 3 },
  ],
} as const satisfies Record<string, readonly UpgradeStep[]>

export type WinterKitCMoveId = keyof typeof WINTER_KIT_C_UPGRADES
