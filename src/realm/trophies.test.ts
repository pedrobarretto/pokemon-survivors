import { describe, expect, it } from 'vitest'
import { winsNeeded } from '../game/capture'
import { NO_MASTERY } from '../game/mastery'
import { addFurniture, trophyFurniture } from './trophies'

describe('trophyFurniture', () => {
  it('gives a doll only for each legend captured, not one on its way', () => {
    expect(trophyFurniture({ mastery: NO_MASTERY, legends: {} })).toEqual({})
    const got = trophyFurniture({ mastery: NO_MASTERY, legends: { kyogre: winsNeeded('kyogre'), groudon: winsNeeded('groudon') - 1 } })
    expect(got).toEqual({ 'doll:kyogre': 1 })
  })

  it("gives a legend's painting once every legend it shows is captured", () => {
    const got = trophyFurniture({ mastery: NO_MASTERY, legends: { kyogre: winsNeeded('kyogre'), groudon: winsNeeded('groudon'), lugia: winsNeeded('lugia') } })
    expect(got).toEqual({ 'doll:kyogre': 1, 'doll:groudon': 1, 'doll:lugia': 1, clashPainting: 1, lugiaPainting: 1 })
  })
})

describe("the mastery's statues", () => {
  const at = (runs: number) => trophyFurniture({ legends: {}, mastery: { runs: { gastly: runs }, paid: {} } })

  it('come with the count, one of each finish, never from what was paid', () => {
    expect(at(39)).toEqual({})
    expect(at(40)).toEqual({ 'statue:stone:gastly': 1 })
    expect(at(500)).toEqual({ 'statue:stone:gastly': 1, 'statue:gold:gastly': 1 })
    expect(trophyFurniture({ legends: {}, mastery: { runs: {}, paid: { gastly: 50 } } })).toEqual({})
  })
})

describe('addFurniture', () => {
  it('sums piece by piece and drops what nothing holds', () => {
    expect(addFurniture({ woodChair: 2, candle: 0 }, { woodChair: 1, 'doll:kyogre': 1 })).toEqual({ woodChair: 3, 'doll:kyogre': 1 })
  })
})
