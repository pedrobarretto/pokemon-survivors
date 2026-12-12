import type { UpgradeStep } from './moves'

/**
 * The level-up steps of Bonsly's line's signature (`winterKitDMoves.ts`):
 * plain stat steps, with forks at Lv 4 and Lv 7. Data only, so the words
 * (`i18n/winterFamiliesD.ts`) are built from the same numbers in every
 * language. Cruel is the line's own fork: the foes its tears and its tree
 * pose fooled are marked, and a mark is a status.
 */
export const WINTER_KIT_D_UPGRADES = {
  rockThrow: [
    { damage: 2 }, { amount: 1 },
    { fork: [{ stats: { damage: 2 }, mods: ['cruel'] }, { stats: { area: 0.2 }, mods: ['burstOnKill'] }] },
    { damage: 3 }, { cooldown: -0.12 },
    { fork: [{ stats: { damage: 4 }, mods: ['hunter'] }, { stats: { amount: 1 }, mods: ['echo'] }] },
    { damage: 3 },
  ],
} as const satisfies Record<string, readonly UpgradeStep[]>

export type WinterKitDMoveId = keyof typeof WINTER_KIT_D_UPGRADES
