import type { UpgradeStep } from './moves'

/**
 * The level-up steps of Natal 2026's second batch of signatures
 * (`winterKitBMoves.ts`): plain stat steps, with forks at Lv 4 and Lv 7. Data
 * only, so the words (`i18n/winterFamiliesB.ts`) are built from the same
 * numbers in every language. No `trail` fork on Hail or Body Press: the ice
 * path and the walls are their moves' own ground (`dropPatch`).
 */
export const WINTER_KIT_B_UPGRADES = {
  uproar: [
    { damage: 2 }, { area: 0.15 },
    { fork: [{ stats: { damage: 2 }, mods: ['echo'] }, { stats: { cooldown: -0.15 }, mods: ['burstOnKill'] }] },
    { damage: 2 }, { amount: 1 },
    { fork: [{ stats: { damage: 3 }, mods: ['hunter'] }, { stats: { area: 0.2 }, mods: ['cruel'] }] },
    { damage: 3 },
  ],
  hail: [
    { damage: 2 }, { amount: 1 },
    { fork: [{ stats: { damage: 2 }, mods: ['burstOnKill'] }, { stats: { cooldown: -0.15 }, mods: ['cruel'] }] },
    { damage: 2 }, { area: 0.2 },
    { fork: [{ stats: { damage: 3 }, mods: ['hunter'] }, { stats: { amount: 1 }, mods: ['echo'] }] },
    { damage: 3 },
  ],
  iceSpinner: [
    { damage: 3 }, { cooldown: -0.15 },
    { fork: [{ stats: { damage: 3 }, mods: ['burstOnKill'] }, { stats: { area: 0.2 }, mods: ['arc'] }] },
    { damage: 3 }, { area: 0.2 },
    { fork: [{ stats: { damage: 5 }, mods: ['hunter'] }, { stats: { cooldown: -0.15 }, mods: ['echo'] }] },
    { damage: 4 },
  ],
  bodyPress: [
    { damage: 3 }, { area: 0.15 },
    { fork: [{ stats: { damage: 3 }, mods: ['burstOnKill'] }, { stats: { cooldown: -0.2 }, mods: ['echo'] }] },
    { damage: 3 }, { cooldown: -0.15 },
    { fork: [{ stats: { damage: 5 }, mods: ['hunter'] }, { stats: { area: 0.2 }, mods: ['cruel'] }] },
    { damage: 4 },
  ],
} as const satisfies Record<string, readonly UpgradeStep[]>

export type WinterKitBMoveId = keyof typeof WINTER_KIT_B_UPGRADES
