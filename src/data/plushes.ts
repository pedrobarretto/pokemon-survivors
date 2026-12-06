import { HATCHLINGS, HATCHLING_IDS, type HatchlingId } from './hatchlings'
import { STARTERS, STARTER_IDS, type StarterId } from './starters'
import { WINTER_FAMILY_A_IDS } from './winterFamiliesA'
import { WINTER_FAMILY_D_IDS } from './winterFamiliesD'
import { WINTER_FAMILY_B_IDS } from './winterFamiliesB'

/**
 * The Máquina de Pelúcias' prizes (`realm/games/claw.rules.ts` rotates them):
 * a plush of any family a player can have, legends left out (and Natal's
 * three, `XMAS_PLUSHES`). Each is a piece
 * of furniture of its own (`plush:<family>`, `data/furniture.ts`), drawn from
 * the family's first form (`render/plush.ts`).
 */

/**
 * Natal 2026's plushes: three of the event's Pokémon, each a prize of its
 * own (`plush:xmasSnom`), sewn with a sprig of holly where the others wear
 * their tag (`hat`: a Santa hat too). They stand in the machine only on the
 * event's weeks (`clawPrizes`); whoever wins one keeps it.
 */
export const XMAS_PLUSHES = {
  xmasDelibird: { name: 'Delibird', dex: 225, hat: false },
  xmasStantler: { name: 'Stantler', dex: 234, hat: false },
  xmasSnom: { name: 'Snom', dex: 872, hat: true },
} as const satisfies Record<string, { name: string; dex: number; hat: boolean }>

export type XmasPlush = keyof typeof XMAS_PLUSHES

export const XMAS_PLUSH_IDS = Object.keys(XMAS_PLUSHES) as XmasPlush[]

export const isXmasPlush = (v: unknown): v is XmasPlush => typeof v === 'string' && Object.hasOwn(XMAS_PLUSHES, v)

/**
 * Natal's own families (`game/eventFamilies.ts` shows them on its days only)
 * and Bonsly's line, which came with it to the Rare Egg and stays: none has a
 * plush of the year's. `weeklyPrizes` shuffles the whole pool, so one more
 * family would change every week's plushes, the running week's too (with the
 * misses players already have on each): the machine's weeks are what they were.
 */
const EVENT_ONLY: readonly string[] = [...WINTER_FAMILY_A_IDS, ...WINTER_FAMILY_B_IDS, ...WINTER_FAMILY_D_IDS]

type EventFamily = (typeof WINTER_FAMILY_A_IDS)[number] | (typeof WINTER_FAMILY_B_IDS)[number] | (typeof WINTER_FAMILY_D_IDS)[number]

export type PlushFamily = StarterId | Exclude<HatchlingId, EventFamily> | XmasPlush

/** Every family that can stand in the machine the year round. */
export const PLUSH_POOL: readonly PlushFamily[] = [...STARTER_IDS, ...HATCHLING_IDS].filter((id): id is StarterId | Exclude<HatchlingId, EventFamily> => !EVENT_ONLY.includes(id))

/**
 * The machine's weeks (their Monday, Brasília) that hold Natal's plushes: the
 * whole weeks inside the event and its grace. The week the event opens in
 * started before it, so the three come with the first Monday after.
 */
export const XMAS_CLAW_WEEKS: readonly string[] = ['2026-12-14', '2026-12-21', '2026-12-28']

/**
 * The plushes standing in the machine the week starting `week`: `draw`'s pick
 * of the year's pool (`weeklyPrizes` in `realm/games/claw.rules.ts`) and, on
 * Natal's weeks, its three in the first places.
 */
export const clawPrizes = (week: string, draw: (week: string, pool: readonly PlushFamily[]) => PlushFamily[]): PlushFamily[] => {
  const year = draw(week, PLUSH_POOL)
  return XMAS_CLAW_WEEKS.includes(week) ? [...XMAS_PLUSH_IDS, ...year.slice(0, Math.max(0, year.length - XMAS_PLUSH_IDS.length))] : year
}

export type PlushPiece = `plush:${PlushFamily}`

export const isPlushFamily = (v: unknown): v is PlushFamily => typeof v === 'string' && !EVENT_ONLY.includes(v) && (Object.hasOwn(STARTERS, v) || Object.hasOwn(HATCHLINGS, v) || isXmasPlush(v))

/** The furniture piece a family's plush is. */
export const plushPiece = (family: PlushFamily): PlushPiece => `plush:${family}`

/** The family a furniture id is the plush of, or null for any other piece. */
export const plushFamily = (id: string): PlushFamily | null => {
  const family = id.startsWith('plush:') ? id.slice(6) : null
  return isPlushFamily(family) ? family : null
}

/** A family's first form, the one its plush shows (the Pokémon itself, for one of Natal's). */
export const plushForm = (family: PlushFamily): { name: string; dex: number } =>
  isXmasPlush(family) ? XMAS_PLUSHES[family] : (Object.hasOwn(STARTERS, family) ? STARTERS[family as StarterId] : HATCHLINGS[family as HatchlingId]).line[0]

/** How a family's plush is sewn: one of Natal's wears holly for a tag, and maybe a Santa hat. */
export const plushDress = (family: PlushFamily): { holly: boolean; hat: boolean } => (isXmasPlush(family) ? { holly: true, hat: XMAS_PLUSHES[family].hat } : { holly: false, hat: false })
