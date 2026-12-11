import type { UpgradeStep } from './moves'

/**
 * The level-up steps of Natal 2026's first batch of signatures
 * (`winterKitAMoves.ts`): plain stat steps, with forks at Lv 4 and Lv 7. Data
 * only, so the words (`i18n/winterFamiliesA.ts`) are built from the same
 * numbers in every language.
 */
export const WINTER_KIT_A_UPGRADES = {
  present: [
    { damage: 2 }, { amount: 1 },
    { fork: [{ stats: { area: 0.2 }, mods: ['burstOnKill'] }, { stats: { cooldown: -0.15 }, mods: ['echo'] }] },
    { damage: 3 }, { area: 0.15 },
    { fork: [{ stats: { damage: 4 }, mods: ['hunter'] }, { stats: { amount: 1 }, mods: ['drain'] }] },
    { damage: 3 },
  ],
  psyshieldBash: [
    { damage: 2 }, { cooldown: -0.1 },
    { fork: [{ stats: { damage: 2 }, mods: ['cruel'] }, { stats: { area: 0.2 }, mods: ['burstOnKill'] }] },
    { damage: 3 }, { area: 0.2 },
    { fork: [{ stats: { damage: 4 }, mods: ['hunter'] }, { stats: { cooldown: -0.1 }, mods: ['echo'] }] },
    { damage: 3 },
  ],
  mirrorShot: [
    { damage: 2 }, { pierce: 1 },
    { fork: [{ stats: { damage: 2 }, mods: ['cruel'] }, { stats: { cooldown: -0.12 }, mods: ['split'] }] },
    { damage: 2 }, { amount: 1 },
    { fork: [{ stats: { damage: 3 }, mods: ['hunter'] }, { stats: { area: 0.2 }, mods: ['bounce'] }] },
    { damage: 3 },
  ],
  headbutt: [
    { damage: 3 }, { area: 0.15 },
    { fork: [{ stats: { damage: 3 }, mods: ['burstOnKill'] }, { stats: { cooldown: -0.15 }, mods: ['cruel'] }] },
    { damage: 3 }, { cooldown: -0.12 },
    { fork: [{ stats: { damage: 4 }, mods: ['hunter'] }, { stats: { area: 0.2 }, mods: ['echo'] }] },
    { damage: 4 },
  ],
} as const satisfies Record<string, readonly UpgradeStep[]>

export type WinterKitAMoveId = keyof typeof WINTER_KIT_A_UPGRADES
