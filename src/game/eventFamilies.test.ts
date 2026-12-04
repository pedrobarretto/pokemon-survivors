import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { previousDay } from './day'
import { familyRanked, familyRevealed, familyShown } from './eventFamilies'

describe('event families', () => {
  const before = previousDay(CHRISTMAS.from)
  const after = '2027-01-10'

  it('show an event family locked only on its days, and always once owned', () => {
    expect(familyShown('delibird', false, before)).toBe(false)
    expect(familyShown('delibird', false, CHRISTMAS.from)).toBe(true)
    expect(familyShown('delibird', false, CHRISTMAS.grace)).toBe(true)
    expect(familyShown('delibird', false, after)).toBe(false)
    expect(familyShown('delibird', true, before)).toBe(true)
    expect(familyShown('delibird', true, after)).toBe(true)
    // The second batch's families follow the same days.
    expect(familyShown('cubchoo', false, before)).toBe(false)
    expect(familyShown('cubchoo', false, CHRISTMAS.from)).toBe(true)
  })

  it('keep the Christmas Night\'s secret family out of sight until the night, even on the event\'s days', () => {
    const night = CHRISTMAS.phases.night.from
    expect(familyShown('ironBundle', false, CHRISTMAS.from)).toBe(false)
    expect(familyShown('ironBundle', false, previousDay(night))).toBe(false)
    expect(familyShown('ironBundle', false, night)).toBe(true)
    expect(familyShown('ironBundle', false, CHRISTMAS.grace)).toBe(true)
    expect(familyShown('ironBundle', false, after)).toBe(false)
    expect(familyShown('ironBundle', true, after)).toBe(true)
    expect(familyRevealed('ironBundle', previousDay(night))).toBe(false)
    expect(familyRevealed('ironBundle', night)).toBe(true)
    expect(familyRevealed('ironBundle', after)).toBe(true)
    expect(familyRanked('ironBundle', previousDay(night))).toBe(false)
    // The other batches are out from the opening.
    expect(familyRevealed('delibird', CHRISTMAS.from)).toBe(true)
    expect(familyRevealed('gible', before)).toBe(true)
  })

  it('never hide any other family', () => {
    expect(familyShown('gible', false, before)).toBe(true)
    expect(familyRanked('gible', before)).toBe(true)
  })

  it('rank an event family from its opening on', () => {
    expect(familyRanked('eiscue', before)).toBe(false)
    expect(familyRanked('eiscue', CHRISTMAS.from)).toBe(true)
    expect(familyRanked('eiscue', after)).toBe(true)
  })
})
