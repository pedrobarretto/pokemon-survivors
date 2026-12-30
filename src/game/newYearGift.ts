import type { DayKey } from './day'
import type { BundledContent, Gift } from './gifts'

/**
 * New Year 2027's present (WAV-344): every player, guest or account, gets one
 * Mystery Gift made by the game (`game/gameGifts.ts`) with a thank-you note.
 * It waits in the lobby's gift box from midnight of January 1 to the end of
 * January 7 on the **device's own clock**, as the fireworks do
 * (`data/newYear.ts`), never Brasília's day.
 *
 * Everything in it lands at once under one id (a `bundle`), so an incubator
 * with no room holds it whole: the ₽ and the Bag's items never land ahead of
 * the egg, nor twice. The id joins the save's `gifts` once opened (a union in
 * every merge), so another time zone, a reload or another device never brings
 * it back. Pure; shared with the API, which keeps what's in it as pushed
 * (`keepGiven` never takes back eggs, Bag items or ₽), whether or not it
 * knows this id.
 */

/** What's in the present: a line each, so one can go by itself. */
const ITEMS: readonly BundledContent[] = [
  { kind: 'egg', tier: 'kecleon' },
  { kind: 'bag', item: 'lure', count: 1 },
  { kind: 'coins', amount: 2027 },
]

/** The first and the last day it can be opened, both included (the device's days). */
export const NEW_YEAR_GIFT_DAYS = { from: '2027-01-01', to: '2027-01-07' } as const satisfies Record<string, DayKey>

export const NEW_YEAR_GIFT = { id: 'newYear2027', content: { kind: 'bundle', items: ITEMS }, reason: { kind: 'newYear' } } as const satisfies Gift

/** Whether a gift id is New Year's (the game's own, never claimed in the API). */
export const isNewYearGift = (id: string) => id === NEW_YEAR_GIFT.id

/** Whether the present can be opened on `localDay`, the device's own day (`dayKey` in `game/missions.ts`). */
export const newYearGiftOpen = (localDay: DayKey) => localDay >= NEW_YEAR_GIFT_DAYS.from && localDay <= NEW_YEAR_GIFT_DAYS.to

/** The present, waiting in the gift box on `localDay` until the save opened it. */
export const newYearGifts = (save: { gifts: readonly string[] }, localDay: DayKey): Gift[] =>
  newYearGiftOpen(localDay) && !save.gifts.includes(NEW_YEAR_GIFT.id) ? [NEW_YEAR_GIFT] : []
