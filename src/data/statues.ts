/** How a mastery statue is finished (`game/mastery.ts`): carved in stone, then cast in gold. */
export const STATUE_FINISHES = ['stone', 'gold'] as const

export type StatueFinish = (typeof STATUE_FINISHES)[number]
