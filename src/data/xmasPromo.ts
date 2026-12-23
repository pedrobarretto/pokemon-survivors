import { addDays } from '../game/day'
import { CHRISTMAS } from './christmas'

/**
 * The lobby's Christmas advertisement (`ui/xmasPromo.ts`; its rules in
 * `ui/xmasPromoRules.ts`, its words in `i18n/natal/promo.ts`): an ad of a site
 * that makes a picture of Santa in the player's living room. It is no part of the game: nothing in `src/game` knows it, it gives
 * nothing and it changes nothing of the event. Everything about it that may
 * have to change in a hurry is a constant here.
 */

/** The whole advertisement. False: no sheet, no button in the lobby, no request for the country. */
export const XMAS_PROMO_ON = true

/** Brazil's offer. False: the code, the 10%, the Copy button and the line on where to paste it go away together. */
export const BR_COUPON_ON = true

/** Every other country's offer, on the English site. False: SANTA10 and all that comes with it go away together. */
export const INTL_COUPON_ON = true

/**
 * When it shows: the Christmas Night's days (`CHRISTMAS.phases.night`; the
 * event itself goes on to the 28th), `until` being the first instant after
 * them, midnight in Brasília (always UTC-3).
 */
export const XMAS_PROMO_WINDOW = {
  from: Date.parse(`${CHRISTMAS.phases.night.from}T00:00:00-03:00`),
  until: Date.parse(`${addDays(CHRISTMAS.phases.night.to, 1)}T00:00:00-03:00`),
} as const

/** How often the sheet opens by itself, per browser: times a Brasília day, and the hours since the last one closed. */
export const XMAS_PROMO_AUTO = { perDay: 2, gap: 4 * 3_600_000 } as const

/** Where it leads, by where the player is, and the language each site is written in. */
export const XMAS_PROMO_SITES = {
  br: { url: 'https://noelnoflagra.com.br/', language: 'pt' },
  intl: { url: 'https://spottedsanta.com/', language: 'en' },
} as const

export type PromoSite = keyof typeof XMAS_PROMO_SITES

/**
 * The sheet's copies (their words in `i18n/natal/promo.ts`): each opening
 * shows the next one (`nextPromoCopy`), and the analytics say which.
 */
export const XMAS_PROMO_COPIES = ['surprise', 'proof', 'camera', 'faces'] as const

export type PromoCopy = (typeof XMAS_PROMO_COPIES)[number]

/**
 * The coupons, by the site that takes them. `field` is what the checkout there
 * calls the place to paste it, never translated: it's what the player reads on
 * the site. The sites read no coupon from a link, so none ever goes in one.
 */
export const XMAS_PROMO_COUPONS = {
  br: { code: 'NATAL10', percent: 10, field: 'Adicionar código promocional', on: BR_COUPON_ON },
  intl: { code: 'SANTA10', percent: 10, field: 'Add promotion code', on: INTL_COUPON_ON },
} as const satisfies Record<PromoSite, { code: string; percent: number; field: string; on: boolean }>
