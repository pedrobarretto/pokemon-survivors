import { CHRISTMAS } from '../data/christmas'
import type { DayKey } from './day'
import type { Gift } from './gifts'

/**
 * Natal 2026's apology (WAV-298): the calendar opened the event on 12/12 but
 * it only reached the game hours later, so every player, guest or account,
 * gets one Ovo de Natal as a Mystery Gift made by the game (`game/gameGifts.ts`),
 * with a note saying sorry. It waits in the lobby's gift box from the opening
 * through the last day of the grace (Brasília days, `CHRISTMAS.from` to
 * `CHRISTMAS.grace`, both included), and an incubator with no room holds it
 * there like any egg gift. Its id joins the save's `gifts` once opened (a
 * union in every merge), so it lands once per save and per account. Pure;
 * shared with the API, which keeps it like any egg (`keepGiven` never takes
 * eggs back) and vouches for it among the game's own (`gameGiftsApplied`).
 */
export const LATE_GIFT = { id: 'natal2026:late', content: { kind: 'egg', tier: 'christmas' }, reason: { kind: 'christmasLate' } } as const satisfies Gift

/** Whether a gift id is the apology's (the game's own, never claimed in the API). */
export const isLateGift = (id: string) => id === LATE_GIFT.id

/** Whether the apology can be opened on `day` (a Brasília day): the opening through the grace. */
export const lateGiftOpen = (day: DayKey) => day >= CHRISTMAS.from && day <= CHRISTMAS.grace

/** The apology, waiting in the gift box on `day` until the save opened it. */
export const lateGifts = (save: { gifts: readonly string[] }, day: DayKey): Gift[] => (lateGiftOpen(day) && !save.gifts.includes(LATE_GIFT.id) ? [LATE_GIFT] : [])
