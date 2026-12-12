import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { previousDay } from './day'
import { familyOut, familyRanked, familySecret, familyShown, secretFamilyDex } from './eventFamilies'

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
    expect(familySecret('ironBundle', previousDay(night))).toBe(true)
    expect(familySecret('ironBundle', night)).toBe(false)
    expect(familySecret('ironBundle', after)).toBe(false)
    expect(familyRanked('ironBundle', previousDay(night))).toBe(false)
    expect(secretFamilyDex(previousDay(night))).toEqual(new Set([991]))
    expect(secretFamilyDex(night).size).toBe(0)
    // The other batches are no secret: their species roam the horde, and only their cards wait for the opening.
    expect(familySecret('delibird', before)).toBe(false)
    expect(familySecret('gible', before)).toBe(false)
  })

  it('show a family that came with the event and stayed locked from the opening on, for good', () => {
    // The Safári de Natal's three (the cove's) and Bonsly's line (the Rare Egg's).
    for (const id of ['cubchoo', 'cetoddle', 'bergmite', 'bonsly'] as const) {
      expect(familyShown(id, false, before)).toBe(false)
      expect(familyShown(id, false, CHRISTMAS.from)).toBe(true)
      expect(familyShown(id, false, CHRISTMAS.grace)).toBe(true)
      expect(familyShown(id, false, after)).toBe(true)
      expect(familyShown(id, true, before)).toBe(true)
    }
  })

  it('never hide any other family', () => {
    expect(familyShown('gible', false, before)).toBe(true)
    expect(familyRanked('gible', before)).toBe(true)
    expect(familyOut('gible', before)).toBe(true)
  })

  it('bring an event family out on its opening day, never before', () => {
    for (const id of ['bonsly', 'stantler', 'cubchoo'] as const) {
      expect(familyOut(id, before)).toBe(false)
      expect(familyOut(id, CHRISTMAS.from)).toBe(true)
      expect(familyOut(id, after)).toBe(true)
    }
    expect(familyOut('ironBundle', CHRISTMAS.from)).toBe(false)
    expect(familyOut('ironBundle', CHRISTMAS.phases.night.from)).toBe(true)
  })

  it('rank an event family from its opening on', () => {
    expect(familyRanked('eiscue', before)).toBe(false)
    expect(familyRanked('eiscue', CHRISTMAS.from)).toBe(true)
    expect(familyRanked('eiscue', after)).toBe(true)
  })
})
