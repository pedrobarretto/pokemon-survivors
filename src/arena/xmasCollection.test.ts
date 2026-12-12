import { describe, expect, it } from 'vitest'
import { XMAS_SALE } from '../data/christmasLooks'
import { cosmeticPrice } from '../data/cosmetics'
import { lineOf, SKIN_IDS, SKINS, type SkinDef } from '../data/skinCatalog'
import { xmasSkins } from './xmasCollection'

const sold = SKIN_IDS.filter((id) => (SKINS[id] as SkinDef).season === 'christmas' && cosmeticPrice(id) !== null)

describe('xmasSkins', () => {
  it('is every Christmas skin sold, on the sale’s days alone', () => {
    expect(xmasSkins(XMAS_SALE.from, new Set())).toEqual(sold)
    expect(xmasSkins(XMAS_SALE.to, new Set())).toEqual(sold)
    expect(xmasSkins('2026-12-11', new Set())).toEqual([])
    expect(xmasSkins('2027-01-05', new Set(sold))).toEqual([])
  })

  it('shows the gift skin only to who has it', () => {
    expect(xmasSkins(XMAS_SALE.from, new Set())).not.toContain('dragoniteCourier')
    expect(xmasSkins(XMAS_SALE.from, new Set(['dragoniteCourier'] as const))).toContain('dragoniteCourier')
  })

  it('puts the partner’s line first, then the lines the player has', () => {
    const list = xmasSkins(XMAS_SALE.from, new Set(), 'togepi', (line) => line === 'mudkip' || line === 'squirtle')
    expect(list.slice(0, 3).map(lineOf)).toEqual(['togepi', 'mudkip', 'squirtle'])
    expect(list.slice().sort()).toEqual(sold.slice().sort())
  })
})
