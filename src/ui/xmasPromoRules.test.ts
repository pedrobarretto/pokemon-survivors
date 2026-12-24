import { describe, expect, it } from 'vitest'
import { BR_COUPON_ON, INTL_COUPON_ON, XMAS_PROMO_COPIES, XMAS_PROMO_COUPONS, XMAS_PROMO_WINDOW } from '../data/xmasPromo'
import {
  mergePromoSeen,
  nextPromoCopy,
  parsePromoSeen,
  parseTraceCountry,
  promoAutoDue,
  promoClicked,
  promoCoupon,
  promoFit,
  promoForeign,
  promoLeftMs,
  promoLive,
  promoOpened,
  promoSeenNow,
  promoSite,
  promoUrl,
  promoVideo,
} from './xmasPromoRules'

const at = (iso: string) => new Date(iso)
const NEVER = parsePromoSeen(null)
const HOUR = 3_600_000
const plus = (d: Date, ms: number) => new Date(d.getTime() + ms)

describe('the ad’s days', () => {
  it('ends as the 26th starts in Brasília', () => {
    expect(XMAS_PROMO_WINDOW.until).toBe(Date.parse('2026-12-26T00:00:00-03:00'))
    expect(promoLive(at('2026-12-25T23:59:59.999-03:00'))).toBe(true)
    expect(promoLive(at('2026-12-26T00:00:00-03:00'))).toBe(false)
    // The same instant from another time zone.
    expect(promoLive(at('2026-12-26T02:59:59Z'))).toBe(true)
    expect(promoLive(at('2026-12-26T03:00:00Z'))).toBe(false)
    expect(promoLive(at('2026-12-21T23:59:59-03:00'))).toBe(false)
  })

  it('tells an open tab how long is left, and never a negative time', () => {
    expect(promoLeftMs(at('2026-12-25T23:59:30-03:00'))).toBe(30_000)
    expect(promoLeftMs(at('2026-12-27T12:00:00-03:00'))).toBe(0)
  })

  it('is off as a whole with its switch', () => {
    expect(promoLive(at('2026-12-24T12:00:00-03:00'), false)).toBe(false)
  })
})

describe('opening by itself', () => {
  const noon = at('2026-12-23T12:00:00-03:00')

  it('opens twice a day at most, the second time 4 hours after the first one closed', () => {
    expect(promoAutoDue(NEVER, noon)).toBe(true)
    const opened = promoOpened(NEVER, noon)
    expect(promoAutoDue(opened, noon)).toBe(false)
    // Read for an hour: the wait counts from the closing.
    const closed = promoSeenNow(opened, plus(noon, HOUR))
    expect(promoAutoDue(closed, plus(noon, 5 * HOUR - 1))).toBe(false)
    expect(promoAutoDue(closed, plus(noon, 5 * HOUR))).toBe(true)
    const twice = promoSeenNow(promoOpened(closed, plus(noon, 5 * HOUR)), plus(noon, 5 * HOUR))
    expect(promoAutoDue(twice, plus(noon, 11 * HOUR))).toBe(false)
  })

  it('stays away for the day once its link was followed', () => {
    const clicked = promoClicked(promoOpened(NEVER, noon), noon)
    expect(promoAutoDue(clicked, plus(noon, 11 * HOUR))).toBe(false)
    expect(promoAutoDue(clicked, plus(noon, 13 * HOUR))).toBe(true)
  })

  it('starts the count over at midnight in Brasília, still 4 hours after the last one', () => {
    const late = at('2026-12-23T22:00:00-03:00')
    const twice = promoOpened(promoOpened(NEVER, late), late)
    expect(promoAutoDue(twice, at('2026-12-23T23:59:59-03:00'))).toBe(false)
    expect(promoAutoDue(twice, at('2026-12-24T00:30:00-03:00'))).toBe(false)
    expect(promoAutoDue(twice, at('2026-12-24T02:00:00-03:00'))).toBe(true)
    // 23:30 UTC on the 23rd and 01:00 UTC on the 24th are one Brasília day.
    const evening = promoOpened(promoOpened(NEVER, at('2026-12-23T12:00:00Z')), at('2026-12-23T17:00:00Z'))
    expect(promoAutoDue(evening, at('2026-12-24T01:00:00Z'))).toBe(false)
  })

  it('never opens outside its days', () => {
    expect(promoAutoDue(NEVER, at('2026-12-26T00:00:00-03:00'))).toBe(false)
  })

  it('doesn’t wait for a last time from the future (a clock put right)', () => {
    expect(promoAutoDue({ day: '2026-12-22', opened: 1, clicked: false, seenAt: plus(noon, 48 * HOUR).getTime() }, noon)).toBe(true)
  })

  it('reads its own state back and a broken one as never seen', () => {
    const s = promoOpened(NEVER, noon)
    expect(parsePromoSeen(JSON.stringify(s))).toEqual(s)
    for (const raw of ['', '{', 'null', '7', '[]', '{}', '{"day":"x","opened":1,"clicked":false,"seenAt":0}', JSON.stringify({ ...s, opened: -1 }), JSON.stringify({ ...s, opened: '2' }), JSON.stringify({ ...s, seenAt: null })])
      expect(parsePromoSeen(raw)).toEqual(NEVER)
  })

  it('keeps the stricter of the page’s memory and the browser’s', () => {
    const once = promoOpened(NEVER, noon)
    // Another tab opened it: this page knows nothing of it. And storage wiped under the page.
    expect(mergePromoSeen(once, NEVER)).toEqual(once)
    expect(mergePromoSeen(NEVER, once)).toEqual(once)
    const clicked = promoClicked(once, plus(noon, HOUR))
    expect(mergePromoSeen(clicked, promoOpened(once, plus(noon, 5 * HOUR)))).toEqual({ day: '2026-12-23', opened: 2, clicked: true, seenAt: plus(noon, 5 * HOUR).getTime() })
    // Yesterday's click doesn't reach today.
    expect(mergePromoSeen(clicked, promoOpened(NEVER, plus(noon, 24 * HOUR))).clicked).toBe(false)
  })
})

describe('the country of access', () => {
  const trace = (loc: string) => `fl=1f1\nh=example.com\nip=203.0.113.7\nts=1766000000.1\nvisit_scheme=https\nuag=Mozilla/5.0 loc=AR\ncolo=GRU\n${loc}\ntls=TLSv1.3\nwarp=off\n`

  it('reads loc alone', () => {
    expect(parseTraceCountry(trace('loc=BR'))).toBe('BR')
    expect(parseTraceCountry(trace('loc=US'))).toBe('US')
    expect(parseTraceCountry('ip=1\r\nloc=PT\r\n')).toBe('PT')
  })

  it('knows no country in anything else', () => {
    for (const body of [trace('loc=XX'), trace('loc=T1'), trace('loc='), trace('loc=br'), trace('loc=BRA'), trace('x=1'), '', '<!doctype html>\nloc=BR\n']) expect(parseTraceCountry(body)).toBeNull()
  })
})

describe('where it leads', () => {
  it('sends Brazil to the Brazilian site and everyone else to the other', () => {
    expect(promoSite('BR')).toBe('br')
    for (const country of ['US', 'PT', 'AR', 'FR', 'TW']) expect(promoSite(country)).toBe('intl')
  })

  it('links to the home page with the UTMs alone', () => {
    const utm = 'utm_source=pokemon_survivors&utm_medium=referral&utm_campaign=natal_2026&utm_content='
    expect(promoUrl('br', 'modal')).toBe(`https://noelnoflagra.com.br/?${utm}modal-video`)
    expect(promoUrl('br', 'banner')).toBe(`https://noelnoflagra.com.br/?${utm}banner-video`)
    expect(promoUrl('intl', 'modal')).toBe(`https://spottedsanta.com/?${utm}modal-video`)
    expect(promoUrl('intl', 'banner')).toBe(`https://spottedsanta.com/?${utm}banner-video`)
  })

  it('notes a site in another language than the game’s', () => {
    expect(promoForeign('br', 'pt')).toBeNull()
    expect(promoForeign('br', 'en')).toBe('pt')
    expect(promoForeign('intl', 'en')).toBeNull()
    expect(promoForeign('intl', 'zhHans')).toBe('en')
  })
})

describe('its video', () => {
  it('is the site’s own, whatever language the game is in', () => {
    expect(promoVideo(promoSite('BR'), 'en')).toBe('br')
    for (const country of ['US', 'PT', 'AR', 'TW']) expect(promoVideo(promoSite(country), 'pt')).toBe('intl')
  })

  it('goes by the game’s language while the country is unknown', () => {
    expect(promoVideo(null, 'pt')).toBe('br')
    for (const locale of ['en', 'es', 'fr', 'zh', 'zhHans'] as const) expect(promoVideo(null, locale)).toBe('intl')
  })
})

describe('the banner’s size', () => {
  it('leaves the cast most of the stage', () => {
    for (const layout of ['wide', 'narrow'] as const)
      for (const tall of [150, 188, 302, 554, 900]) {
        const { shape, height } = promoFit(layout, tall)
        expect(shape).toBe('full')
        expect(height).toBeLessThan(tall / 2)
        expect(height).toBeGreaterThanOrEqual(58)
      }
  })

  it('is a thin one on the shortest phones, and a strip on one held sideways', () => {
    expect(promoFit('narrow', 92).shape).toBe('mini')
    expect(promoFit('landscape', 123).shape).toBe('strip')
  })
})

describe('the coupons', () => {
  const NATAL10 = { code: 'NATAL10', percent: 10, field: 'Adicionar código promocional' }
  const SANTA10 = { code: 'SANTA10', percent: 10, field: 'Add promotion code' }

  it('gives each site its own', () => {
    expect([BR_COUPON_ON, INTL_COUPON_ON]).toEqual([true, true])
    expect(promoCoupon(promoSite('BR'))).toEqual(NATAL10)
    for (const country of ['US', 'PT', 'AR', 'FR', 'TW']) expect(promoCoupon(promoSite(country))).toEqual(SANTA10)
  })

  it('hides all of a site’s offer with its switch, the other’s staying', () => {
    const { br, intl } = XMAS_PROMO_COUPONS
    expect(promoCoupon('br', { br: { ...br, on: false }, intl })).toBeNull()
    expect(promoCoupon('intl', { br: { ...br, on: false }, intl })).toEqual(SANTA10)
    expect(promoCoupon('intl', { br, intl: { ...intl, on: false } })).toBeNull()
  })
})

describe('the copies', () => {
  it('shows them one after the other, round and round', () => {
    const seen = [nextPromoCopy(null, 0)]
    while (seen.length < XMAS_PROMO_COPIES.length) seen.push(nextPromoCopy(seen.at(-1)!, 0.9))
    expect(seen).toEqual([...XMAS_PROMO_COPIES])
    expect(nextPromoCopy(seen.at(-1)!, 0.9)).toBe(seen[0])
  })

  it('starts anywhere on a browser that saw none, or kept something else', () => {
    expect([0, 0.3, 0.6, 0.999].map((roll) => nextPromoCopy(null, roll))).toEqual([...XMAS_PROMO_COPIES])
    expect(nextPromoCopy('{', 0)).toBe(XMAS_PROMO_COPIES[0])
  })
})
