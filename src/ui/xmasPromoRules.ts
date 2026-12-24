import { XMAS_PROMO_AUTO, XMAS_PROMO_COPIES, XMAS_PROMO_COUPONS, XMAS_PROMO_ON, XMAS_PROMO_SITES, XMAS_PROMO_WINDOW, type PromoCopy, type PromoSite } from '../data/xmasPromo'
import { brasiliaDay, isDayKey, type DayKey } from '../game/day'
import type { Locale } from '../i18n'

/**
 * The Christmas advertisement's rules (`data/xmasPromo.ts`), apart from its
 * screen (`ui/xmasPromo.ts`): when it shows, when it may open by itself, what
 * the country of access says, where it leads and which copy it shows. Pure; the caller hands the
 * clock (the missions', `today()`).
 */

/* ---------------- When ---------------- */

/** Whether the advertisement is up: switched on and inside its days. */
export const promoLive = (now: Date, on: boolean = XMAS_PROMO_ON) => on && now.getTime() >= XMAS_PROMO_WINDOW.from && now.getTime() < XMAS_PROMO_WINDOW.until

/** Milliseconds until it ends (0 once it did). */
export const promoLeftMs = (now: Date) => Math.max(0, XMAS_PROMO_WINDOW.until - now.getTime())

/* ---------------- How often ---------------- */

/** What the browser remembers: on `day`, how many times the sheet opened by itself and whether its link was followed; `seenAt`, the last moment a sheet was known open (it closed then). */
export type PromoSeen = { day: DayKey; opened: number; clicked: boolean; seenAt: number }

const NEVER: PromoSeen = { day: '1970-01-01', opened: 0, clicked: false, seenAt: 0 }

/** The stored state; anything that isn't one reads as never seen. */
export const parsePromoSeen = (raw: string | null): PromoSeen => {
  try {
    const v: unknown = JSON.parse(raw ?? 'null')
    if (typeof v !== 'object' || v === null) return NEVER
    const { day, opened, clicked, seenAt } = v as Partial<Record<keyof PromoSeen, unknown>>
    if (!isDayKey(day) || typeof clicked !== 'boolean') return NEVER
    if (typeof opened !== 'number' || !Number.isInteger(opened) || opened < 0) return NEVER
    if (typeof seenAt !== 'number' || !Number.isFinite(seenAt) || seenAt < 0) return NEVER
    return { day, opened, clicked, seenAt }
  } catch {
    return NEVER
  }
}

/** Two memories of the same browser (the page's own, what storage holds): the stricter of both, so neither a wiped nor a broken storage opens it once more. */
export const mergePromoSeen = (a: PromoSeen, b: PromoSeen): PromoSeen => {
  const [last, other] = a.day >= b.day ? [a, b] : [b, a]
  const same = last.day === other.day
  return {
    day: last.day,
    opened: same ? Math.max(last.opened, other.opened) : last.opened,
    clicked: last.clicked || (same && other.clicked),
    seenAt: Math.max(last.seenAt, other.seenAt),
  }
}

/** The state as of `now`: another Brasília day starts its count over, and only the time of the last sheet stays. */
const onDay = (s: PromoSeen, now: Date): PromoSeen => {
  const day = brasiliaDay(now)
  return s.day === day ? s : { ...NEVER, day, seenAt: s.seenAt }
}

/**
 * Whether the sheet may open by itself now: while it runs, at most
 * `perDay` times a Brasília day, `gap` after the last sheet closed (past
 * midnight too, and one the player opened from the button counts: it never
 * comes back right after being sent away), and not again on a day its link was
 * followed. A last sheet from the future is a clock put right: no wait for it.
 */
export const promoAutoDue = (s: PromoSeen, now: Date) => {
  if (!promoLive(now)) return false
  const today = onDay(s, now)
  const since = now.getTime() - today.seenAt
  return !today.clicked && today.opened < XMAS_PROMO_AUTO.perDay && (since < 0 || since >= XMAS_PROMO_AUTO.gap)
}

/** The sheet opened by itself. */
export const promoOpened = (s: PromoSeen, now: Date): PromoSeen => {
  const today = onDay(s, now)
  return { ...today, opened: today.opened + 1, seenAt: now.getTime() }
}

/** A sheet is open, or closes, now. */
export const promoSeenNow = (s: PromoSeen, now: Date): PromoSeen => ({ ...onDay(s, now), seenAt: now.getTime() })

/** Its link was followed. */
export const promoClicked = (s: PromoSeen, now: Date): PromoSeen => ({ ...promoSeenNow(s, now), clicked: true })

/* ---------------- Where from ---------------- */

/** A country of access (ISO 3166-1), or null when nobody can say. */
export type Country = string | null

/**
 * The `loc` of a Cloudflare trace (`/cdn-cgi/trace`: a `key=value` a line), and
 * nothing else of it: the rest holds the player's address. Null for anything
 * that isn't a country there, a page of HTML (the dev server's, a host with no
 * Cloudflare in front) included, nor for its codes for "no idea" (`XX`) and Tor (`T1`).
 */
export const parseTraceCountry = (body: string): Country => {
  if (/^\s*</.test(body)) return null
  const loc = /^loc=([A-Z]{2})\r?$/m.exec(body)?.[1]
  return loc && loc !== 'XX' ? loc : null
}

/* ---------------- Where to ---------------- */

/** How the sheet was opened: by itself (`modal`) or from the lobby's button (`banner`). */
export type PromoOrigin = 'modal' | 'banner'

export const promoSite = (country: string): PromoSite => (country === 'BR' ? 'br' : 'intl')

/**
 * The site's home with where the player came from, and nothing more: no
 * coupon, nothing of the player's. `utm_content` is how the sheet opened and
 * its version (`-video`), so the sites tell its orders from the first sheet's.
 */
export const promoUrl = (site: PromoSite, origin: PromoOrigin) => {
  const url = new URL(XMAS_PROMO_SITES[site].url)
  const utm = { utm_source: 'pokemon_survivors', utm_medium: 'referral', utm_campaign: 'natal_2026', utm_content: `${origin}-video` }
  for (const [key, value] of Object.entries(utm)) url.searchParams.set(key, value)
  return url.href
}

export type PromoCoupon = { code: string; percent: number; field: string }

/** The coupon of `site`, or null while its offer is switched off. The screen shows no other. */
export const promoCoupon = (site: PromoSite, coupons: Readonly<Record<PromoSite, PromoCoupon & { on: boolean }>> = XMAS_PROMO_COUPONS): PromoCoupon | null => {
  const { on, ...coupon } = coupons[site]
  return on ? coupon : null
}

/** The site's language when the player reads another one in the game, for the note on it; null when it's the same. */
export const promoForeign = (site: PromoSite, locale: Locale) => {
  const { language } = XMAS_PROMO_SITES[site]
  return language === locale ? null : language
}

/**
 * The ad's video: the one of the site it leads to. While nobody can tell where
 * the player is, the language they read in the game picks it.
 */
export const promoVideo = (site: PromoSite | null, locale: Locale): PromoSite => site ?? (locale === 'pt' ? 'br' : 'intl')

/* ---------------- How big ---------------- */

/** How the lobby's banner stands in a stage: `full` across its top, `strip` under the cast (a phone on its side), `mini` a thin one (the shortest phones). `height` in CSS px (0: the stylesheet's). */
export type PromoFit = { shape: 'full' | 'strip' | 'mini'; height: number }

/** The banner for a stage `tall` CSS px high: as big as it gets with the cast still standing under it. */
export const promoFit = (layout: 'wide' | 'narrow' | 'landscape', tall: number): PromoFit => {
  if (layout === 'landscape') return { shape: 'strip', height: 0 }
  if (tall < 150) return { shape: 'mini', height: 46 }
  const [share, most] = layout === 'wide' ? [0.46, 176] : [tall < 240 ? 0.39 : 0.43, 148]
  return { shape: 'full', height: Math.min(most, Math.round(tall * share)) }
}

/* ---------------- What it says ---------------- */

/**
 * The copy after `last` (what the browser kept, whatever it is), round and
 * round; a browser that saw none starts anywhere (`roll`, 0..1), so each copy
 * is somebody's first.
 */
export const nextPromoCopy = (last: string | null, roll: number): PromoCopy => {
  const at = XMAS_PROMO_COPIES.findIndex((id) => id === last)
  const next = at < 0 ? Math.floor(roll * XMAS_PROMO_COPIES.length) : at + 1
  return XMAS_PROMO_COPIES[next % XMAS_PROMO_COPIES.length]!
}
