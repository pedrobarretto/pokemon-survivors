import { describe, expect, it } from 'vitest'
import { GEM_PROMOS, promoOf } from '../data/gems'
import { PROMO_CAMPAIGNS } from '../data/promoCampaigns'
import { EMPTY_SAVE, parseSaveData } from './meta'
import { campaignDue, mergePromosSeen, parsePromosSeen } from './promoSeen'
import { mergeSaves } from './sync'

const blackFriday = GEM_PROMOS[0]

describe('promotion campaigns', () => {
  it('follow the shop’s own dates (`GEM_PROMOS` through `promoOf`)', () => {
    expect(campaignDue(promoOf(blackFriday.from), [])).toBe(true)
    expect(campaignDue(promoOf(blackFriday.to), [])).toBe(true)
    // The day after its last one, nothing runs: no sheet (and no Hoje card, which reads the same `livePromo`).
    expect(campaignDue(promoOf('2026-12-01'), [])).toBe(false)
    expect(campaignDue(promoOf('2026-11-26'), [])).toBe(false)
  })

  it('open once: seen in the save or on the device is seen', () => {
    const promo = promoOf(blackFriday.to)
    expect(campaignDue(promo, [], [])).toBe(true)
    expect(campaignDue(promo, [blackFriday.id], [])).toBe(false)
    expect(campaignDue(promo, [], [blackFriday.id])).toBe(false)
    // Another promotion seen doesn't count for this one.
    expect(campaignDue(promo, ['christmas2026'])).toBe(true)
  })

  it('has a campaign for every running promotion', () => {
    for (const p of GEM_PROMOS) expect(PROMO_CAMPAIGNS[p.name]).toBeDefined()
  })

  it('keeps what was seen through the save, and merges it as a union', () => {
    expect(parsePromosSeen(['a', 7, '', 'a', null, 'b'])).toEqual(['a', 'b'])
    expect(parsePromosSeen('nope')).toEqual([])
    expect(mergePromosSeen(['a'], ['b', 'a'])).toEqual(['a', 'b'])
    const seen = { ...EMPTY_SAVE, promos: [blackFriday.id] }
    expect(parseSaveData(JSON.parse(JSON.stringify(seen))).promos).toEqual([blackFriday.id])
    expect(mergeSaves(EMPTY_SAVE, seen).promos).toEqual([blackFriday.id])
    expect(mergeSaves(seen, EMPTY_SAVE).promos).toEqual([blackFriday.id])
  })
})
