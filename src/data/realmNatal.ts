/**
 * Natal 2026 in the Poké Realm, as plain data: when the town is dressed, where
 * the community tree stands and what the relay looks for (the deeds behind
 * Natal's Estampas, `data/realmStamps.ts`). Import-free, like `net/realm.ts`:
 * the realm relay reads it, so the event's days are written here again
 * (`realmNatal.test.ts` holds them to `CHRISTMAS`, `data/christmas.ts`).
 *
 * Days are Brasília days (UTC-3 all year), each included, as everywhere in
 * the event. What the town looks like is the game's (`render/realmNatal*.ts`).
 */

/** The town's winter to the relay: from `from` through `grace` (the game takes the decoration down at `to`, `data/natalDecor.ts`, and keeps what a visit counts standing), the Christmas Night on `night`. */
export const REALM_NATAL_DAYS = {
  from: '2026-12-12',
  to: '2026-12-28',
  grace: '2027-01-04',
  night: { from: '2026-12-22', to: '2026-12-25' },
} as const

const DAY_MS = 86_400_000
/** Brasília is three hours behind UTC, all year. */
const BRASILIA_MS = 3 * 3_600_000

/** When a Brasília day starts (ms since the epoch). */
const startOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!) + BRASILIA_MS
}

const within = (now: number, from: string, to: string) => now >= startOf(from) && now < startOf(to) + DAY_MS

/** Whether the town wears its winter at `now`: from the opening day through the grace. */
export const realmWinterAt = (now: number) => within(now, REALM_NATAL_DAYS.from, REALM_NATAL_DAYS.grace)

/** Whether `now` is one of the event's days (the grace isn't). */
export const realmNatalAt = (now: number) => within(now, REALM_NATAL_DAYS.from, REALM_NATAL_DAYS.to)

/** Whether `now` is in the Christmas Night's days (the Festa de Natal to players). */
export const realmNightAt = (now: number) => within(now, REALM_NATAL_DAYS.night.from, REALM_NATAL_DAYS.night.to)

/**
 * The community tree, on the plaza where the fountain stands the rest of the
 * year (the basin is the fountain's, so what blocks walking doesn't change):
 * `foot` is the basin's bottom middle, `spot` where a trainer stands to look
 * at it (E or a tap) and how close counts as visiting it.
 */
export const NATAL_TREE = {
  foot: { x: 320, y: 318 },
  spot: { at: { x: 320, y: 330 }, reach: 30 },
} as const

/** The sleigh parked on the plaza, east of the Game Corner, with its two Stantler: standing this close is a visit. */
export const NATAL_SLEIGH = { at: { x: 566, y: 196 }, reach: 30 } as const

/** Snom, half buried by the trail's mine: standing this close finds it (a hidden Estampa). */
export const NATAL_SNOM = { room: 'trail', at: { x: 34, y: 318 }, reach: 20 } as const

/**
 * The Hora do Realm's Nevasca (`data/realmEvents.ts`): on every event day, two
 * windows of their own beside the usual three, so those keep their rotation.
 * UTC hours: 15:00 is noon in Brasília, 23:00 is 20:00.
 */
export const BLIZZARD_HOURS = [15, 23] as const
