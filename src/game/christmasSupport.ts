import { CHRISTMAS } from '../data/christmas'
import { isChristmasDay } from './christmas'
import { brasiliaDay, type DayKey } from './day'
import type { Gift } from './gifts'
import type { SupporterTier } from './supporters'

/**
 * Natal 2026's thank-you to the supporters: Snom as a companion that leaves
 * snow behind (`SPECIAL_COMPANIONS.snom`, shiny for Gold and up) and a
 * snowflake seal by their name, for good. It goes to whoever supports the
 * game through Patreon and to whoever had already donated before the event
 * (`supportsChristmas`); a new one-time donation doesn't bring it.
 *
 * The API decides and sends (`server/src/christmasSupport.ts`), never the
 * device, so a supporter who only shows up on the last day, or not at all,
 * still has Snom waiting in the gift box. Pure; shared with the API.
 */

/** Snom's gift: `key` keeps it to one per account, however often the API looks. */
export const SNOM_GIFT = { key: 'natal2026:snom', content: { kind: 'companion', id: 'snom' }, reason: { kind: 'christmasSupport' } } as const satisfies Pick<Gift, 'content' | 'reason'> & { key: string }

/**
 * What the API knows of an account's support: its active Patreon tier (null
 * without a pledge), its OG tier, and when its first payment that reached the
 * account was confirmed (ISO; a one-time donation or a Patreon charge), or null.
 */
export type SupportFacts = { patreon: SupporterTier | null; og: SupporterTier | null; donated: string | null }

/**
 * Whether the account's support earns the thank-you: an active Patreon
 * pledge, at any time, or a payment confirmed by `CHRISTMAS.support.donatedBy`
 * (Brasília day; every OG is one of those).
 */
export const supportsChristmas = (f: SupportFacts) => {
  const at = f.donated ? Date.parse(f.donated) : Number.NaN
  return f.patreon !== null || f.og !== null || (Number.isFinite(at) && brasiliaDay(new Date(at)) <= CHRISTMAS.support.donatedBy)
}

/** Whether Snom goes out on `day`: from the opening through the grace. */
export const snomOpen = (day: DayKey) => day >= CHRISTMAS.from && day <= CHRISTMAS.grace

/** Whether an account with these facts is sent Snom on `day`. */
export const snomDue = (f: SupportFacts, day: DayKey) => snomOpen(day) && supportsChristmas(f)

/**
 * Whether a Snom sent at `sent` (ISO) brings the snowflake seal: the ones
 * that went out by the event's last day. A patron who joins in the grace gets
 * Snom, not the seal.
 */
export const sealEarned = (sent: string) => brasiliaDay(new Date(sent)) <= CHRISTMAS.to

/** The first instant after the event's last Brasília day (UTC−3, no daylight saving), ISO: seals are for Snoms sent before it (`sealEarned`, in SQL). */
export const SEAL_DEADLINE = new Date(Date.parse(`${CHRISTMAS.to}T00:00:00-03:00`) + 86_400_000).toISOString()

/** Whether a sealed supporter's ranking line wears the Christmas look at `now`: only on the event's days. */
export const snowRow = (snow: boolean | undefined, now: Date) => snow === true && isChristmasDay(brasiliaDay(now))

/** Whether the game tells who doesn't support yet about the thank-you on `day`: from the countdown through the grace, while Snom still goes out. */
export const snomOfferOpen = (day: DayKey) => day >= CHRISTMAS.teaser && day <= CHRISTMAS.grace

/**
 * The supporters' second present (sent by hand, `server/src/supporterSkins.ts`):
 * the Charmander de Tricô skin (`charmanderKnit`) as a gem shop look, for
 * everyone Snom's thank-you reaches (`knitDue`). `key` keeps it to one per
 * account; the card says why with Snom's own line (`christmasSupport`).
 */
export const KNIT_GIFT = { key: 'natal2026:knit', content: { kind: 'cosmetic', id: 'charmanderKnit' }, reason: { kind: 'christmasSupport' } } as const satisfies Pick<Gift, 'content' | 'reason'> & { key: string }

/**
 * What an account that already holds the skin (owned, or waiting in a
 * present) gets instead: gems, under a ledger ref of its own per account. An
 * account gets either the skin or these, never both (`sendKnits`).
 */
export const KNIT_GEMS = { gems: 400, ref: (userId: string) => `natal2026:knit:gems:${userId}` } as const

/**
 * Whether an account gets the Charmander de Tricô: it already got Snom
 * (`snom`, whenever it went out), or its support earns Snom on `day`
 * (`snomDue`), so the job's lag, or a run before the job reached a new patron,
 * leaves nobody out. After the grace only Snom's holders.
 */
export const knitDue = (f: SupportFacts, snom: boolean, day: DayKey) => snom || snomDue(f, day)

/**
 * A skin chosen by hand as one more present for an account (one per account,
 * whatever the skin: `key`). Its card says why with Snom's line too.
 */
export const EXTRA_SKIN = { key: 'natal2026:extraSkin', reason: { kind: 'christmasSupport' } } as const satisfies Pick<Gift, 'reason'> & { key: string }

