import { describe, expect, it } from 'vitest'
import { applyGift, parseGift } from './gifts'
import { EXTRA_SKIN, KNIT_GIFT, knitDue, sealEarned, SEAL_DEADLINE, SNOM_GIFT, snomDue, snomOfferOpen, snowRow, supportsChristmas, type SupportFacts } from './christmasSupport'
import { EMPTY_SAVE, type Save } from './meta'
import { isSkinId } from '../data/skinCatalog'
import { canWalkWith, companionSparkles, walksShiny } from './supporters'

const NONE: SupportFacts = { patreon: null, og: null, donated: null }

describe("who earns the supporters' Christmas thank-you", () => {
  it('is a patron at any time, an OG, or whoever paid by the cutoff day in Brasília', () => {
    expect(supportsChristmas(NONE)).toBe(false)
    expect(supportsChristmas({ ...NONE, patreon: 'supporter' })).toBe(true)
    expect(supportsChristmas({ ...NONE, og: 'gold' })).toBe(true)
    // 2026-12-08T02:59Z is still Dec 7 in Brasília; a minute later is Dec 8.
    expect(supportsChristmas({ ...NONE, donated: '2026-12-08T02:59:00Z' })).toBe(true)
    expect(supportsChristmas({ ...NONE, donated: '2026-12-08T03:00:00Z' })).toBe(false)
    expect(supportsChristmas({ ...NONE, donated: '2026-12-20T12:00:00Z' })).toBe(false)
    expect(supportsChristmas({ ...NONE, donated: 'junk' })).toBe(false)
    // A new one-time donor who then pledges earns it through Patreon.
    expect(supportsChristmas({ patreon: 'gold', og: null, donated: '2026-12-20T12:00:00Z' })).toBe(true)
  })

  it('sends Snom from the opening through the grace only', () => {
    const patron: SupportFacts = { ...NONE, patreon: 'supporter' }
    expect(snomDue(patron, '2026-12-11')).toBe(false)
    expect(snomDue(patron, '2026-12-12')).toBe(true)
    expect(snomDue(patron, '2026-12-28')).toBe(true)
    expect(snomDue(patron, '2027-01-04')).toBe(true)
    expect(snomDue(patron, '2027-01-05')).toBe(false)
    expect(snomDue(NONE, '2026-12-20')).toBe(false)
  })

  it('gives the seal with a Snom sent by the last day of the event', () => {
    expect(sealEarned('2026-12-12T03:00:00Z')).toBe(true)
    expect(sealEarned('2026-12-29T02:59:59Z')).toBe(true)
    expect(sealEarned('2026-12-29T03:00:00Z')).toBe(false)
    expect(SEAL_DEADLINE).toBe('2026-12-29T03:00:00.000Z')
  })

  it('frosts a sealed line only on event days, and tells of the offer from the countdown through the grace', () => {
    expect(snowRow(true, new Date('2026-12-20T15:00:00Z'))).toBe(true)
    expect(snowRow(true, new Date('2026-12-30T15:00:00Z'))).toBe(false)
    expect(snowRow(true, new Date('2026-12-05T15:00:00Z'))).toBe(false)
    expect(snowRow(false, new Date('2026-12-20T15:00:00Z'))).toBe(false)
    expect(snowRow(undefined, new Date('2026-12-20T15:00:00Z'))).toBe(false)
    expect(['2026-12-07', '2026-12-08', '2027-01-04', '2027-01-05'].map(snomOfferOpen)).toEqual([false, true, true, false])
  })
})

describe('Snom, the companion', () => {
  const snom = { id: 'snom', shiny: false } as const
  const gift = { id: 'g1', content: SNOM_GIFT.content, reason: SNOM_GIFT.reason }
  const hatched: Save = { ...EMPTY_SAVE, hatched: { ...EMPTY_SAVE.hatched, snom: { shiny: false } } }

  it('reaches the game as the API sends it', () => {
    expect(parseGift({ id: 'g1', content: SNOM_GIFT.content, reason: SNOM_GIFT.reason })).toEqual(gift)
  })

  it('walks along once the gift lands, hatched or not, leaving snow, shiny for Gold', () => {
    expect(canWalkWith(EMPTY_SAVE, snom, 'supporter')).toBe(false)
    const out = applyGift(EMPTY_SAVE, gift)
    if (out.status !== 'applied') throw new Error('not applied')
    expect(out.save.companion).toEqual(snom)
    expect(canWalkWith(out.save, snom, 'supporter')).toBe(true)
    expect(canWalkWith(out.save, snom, null)).toBe(false)
    expect(companionSparkles(out.save, 'snom')).toBe('snow')
    expect(walksShiny(out.save, 'snom', 'supporter')).toBe(false)
    expect(walksShiny(out.save, 'snom', 'gold')).toBe(true)
    expect(canWalkWith(out.save, { id: 'snom', shiny: true }, 'diamond')).toBe(true)
  })

  it('stays the hatched family it was without the gift: no snow, shiny only if owned', () => {
    expect(canWalkWith(hatched, snom, 'supporter')).toBe(true)
    expect(companionSparkles(hatched, 'snom')).toBe(null)
    expect(walksShiny(hatched, 'snom', 'gold')).toBe(false)
    const shiny: Save = { ...EMPTY_SAVE, hatched: { ...EMPTY_SAVE.hatched, snom: { shiny: true } } }
    expect(walksShiny(shiny, 'snom', 'supporter')).toBe(true)
    expect(companionSparkles(shiny, 'snom')).toBe(null)
  })
})

describe("the supporters' Charmander de Tricô", () => {
  it("reaches Snom's holders whenever it runs, and who Snom is due on the day", () => {
    const patron: SupportFacts = { ...NONE, patreon: 'supporter' }
    expect(knitDue(NONE, true, '2027-02-01')).toBe(true)
    expect(knitDue(patron, false, '2026-12-20')).toBe(true)
    expect(knitDue(patron, false, '2027-01-05')).toBe(false)
    expect(knitDue(NONE, false, '2026-12-20')).toBe(false)
  })

  it('is a skin the catalog sells, opened as a look with Snom\'s reason', () => {
    expect(isSkinId(KNIT_GIFT.content.id)).toBe(true)
    expect(parseGift({ id: 'g', content: KNIT_GIFT.content, reason: KNIT_GIFT.reason })).toEqual({ id: 'g', content: KNIT_GIFT.content, reason: { kind: 'christmasSupport' } })
    expect(parseGift({ id: 'g', content: { kind: 'cosmetic', id: 'gengarElf' }, reason: EXTRA_SKIN.reason })?.reason).toEqual({ kind: 'christmasSupport' })
    expect(new Set([KNIT_GIFT.key, EXTRA_SKIN.key, SNOM_GIFT.key]).size).toBe(3)
  })
})
