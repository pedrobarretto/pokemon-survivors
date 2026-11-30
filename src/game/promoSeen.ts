import type { GemPromo } from '../data/gems'

/**
 * The gem promotions' lobby campaigns (`ui/promoCampaign.ts`): which ones a
 * player has already been shown. The save keeps the promotions' ids
 * (`Save.promos`, synced with the account, a union on merge), and the device
 * keeps its own list too (`ps:promoSeen`), so a sign out never shows it again.
 */

/** At most this many ids are kept: a few promotions a year, the oldest dropped first. */
const KEEP = 24

/** A promotion id as the save keeps it: short and plain. */
const isPromoId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 40

/** The save's (or the device's) promotions seen, from whatever was stored. */
export const parsePromosSeen = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.filter(isPromoId))].slice(-KEEP) : [])

/** Both sides' promotions seen: a union, so a campaign seen on any device is seen. */
export const mergePromosSeen = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])].slice(-KEEP)

/** Whether the lobby opens `promo`'s campaign by itself: one runs and the player wasn't shown it yet (in the save or on the device). */
export const campaignDue = (promo: GemPromo | null, ...seen: readonly (readonly string[])[]): promo is GemPromo => promo !== null && !seen.some((s) => s.includes(promo.id))
