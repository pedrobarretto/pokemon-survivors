import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { previousDay } from './day'
import { familyRanked, familyShown } from './eventFamilies'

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
