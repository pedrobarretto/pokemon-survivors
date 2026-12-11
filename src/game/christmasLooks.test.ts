import { describe, expect, it } from 'vitest'
import { dailyPicks, shopCatalog } from '../arena/gemShop'
import { xmasShown } from '../arena/xmasCollection'
import { CHRISTMAS } from '../data/christmas'
import { XMAS_LOOKS, XMAS_ORIGIN, XMAS_SALE, XMAS_STYLES, xmasFeatured, xmasOrigin } from '../data/christmasLooks'
import { COSMETIC_IDS, cosmeticPrice, type CosmeticId } from '../data/cosmetics'
import { GEM_PROMOS, packGems, packGemsOn, promoOf } from '../data/gems'
import { LOOK_BUNDLES, bundleDef } from '../data/lookBundles'
import { SKIN_IDS, SKINS, type SkinDef } from '../data/skinCatalog'
import { STYLE_SHELF } from '../data/style'
import { EMPTY_SAVE } from './meta'
import { bundleMissing, bundleOnSale, bundlePrice, giftedLooks, onSale } from './gems'
import { applyGift, parseGiftContent, type Gift } from './gifts'

/** The collection's pieces that were in the shop before the event, and stay. */
const ALL_YEAR: readonly CosmeticId[] = ['santaHat', 'snowTrail']

const before = '2026-12-11'
const after = '2027-01-05'

describe("Natal's collection in the shop", () => {
  it('sells its pieces only from the opening through the grace', () => {
    expect(XMAS_SALE).toEqual({ from: CHRISTMAS.from, to: CHRISTMAS.grace })
    for (const id of XMAS_LOOKS.filter((id) => !ALL_YEAR.includes(id) && xmasOrigin(id) === null)) {
      expect([id, onSale(id, before), onSale(id, XMAS_SALE.from), onSale(id, XMAS_SALE.to), onSale(id, after)]).toEqual([id, false, true, true, false])
    }
    for (const id of ALL_YEAR) expect(onSale(id, '2026-07-01') && onSale(id, XMAS_SALE.from)).toBe(true)
  })

  it('never sells what comes as a present, a look or a style', () => {
    for (const id of Object.keys(XMAS_ORIGIN) as CosmeticId[]) {
      expect(cosmeticPrice(id)).toBeNull()
      expect(onSale(id, '2026-12-20')).toBe(false)
    }
    for (const s of XMAS_STYLES) expect(STYLE_SHELF[s.slot]).toMatchObject({ [s.id]: null })
  })

  it('leaves the shop as it was outside its days, but for what the account owns', () => {
    const mine = (day: string, owned: CosmeticId[] = []) => shopCatalog(day, new Set(owned)).flatMap((g) => g.items).filter((id) => (XMAS_LOOKS as readonly CosmeticId[]).includes(id) && !ALL_YEAR.includes(id))
    expect(mine(before)).toEqual([])
    expect(mine(after)).toEqual([])
    expect(mine(after, ['antlers', 'elfHat']).sort()).toEqual(['antlers', 'elfHat'])
    expect(mine('2026-12-12').length).toBeGreaterThan(10)
    for (const day of [before, after]) for (const id of dailyPicks(day)) expect(ALL_YEAR.includes(id) || !(XMAS_LOOKS as readonly CosmeticId[]).includes(id)).toBe(true)
    expect([xmasFeatured(before), xmasFeatured(XMAS_SALE.from), xmasFeatured(XMAS_SALE.to), xmasFeatured(after)]).toEqual([false, true, true, false])
  })

  it("shows the hunt's title and frame from the opening, like the rest", () => {
    expect(xmasShown(CHRISTMAS.from, new Set())).toContain('blizzardTitle')
    expect(XMAS_STYLES.find((s) => s.id === 'blizzard')?.from).toBe(CHRISTMAS.from)
    // All of it but the surprise: the hunt's second lap shows only to who was let in on it.
    expect(xmasShown(CHRISTMAS.from, new Set())).toEqual(XMAS_LOOKS.filter((id) => id !== 'blizzardTerrorTitle'))
    expect(xmasShown(CHRISTMAS.from, new Set(), true)).toEqual([...XMAS_LOOKS])
  })

  it('lists only catalog ids, each once', () => {
    expect(new Set(XMAS_LOOKS).size).toBe(XMAS_LOOKS.length)
    for (const id of XMAS_LOOKS) expect(COSMETIC_IDS).toContain(id)
  })
})

describe("Natal's gem promotion", () => {
  it('adds 40% to the paid packs from the second week through Christmas Day', () => {
    const promo = promoOf('2026-12-22')
    expect(promo).toMatchObject({ id: 'christmas2026', from: CHRISTMAS.phases.secondWeek, to: CHRISTMAS.phases.night.to, extra: 40 })
    expect(promoOf('2026-12-18')).toBeNull()
    expect(promoOf('2026-12-26')).toBeNull()
    expect(packGemsOn('pouch', '2026-12-19')).toBe(280)
    expect(packGemsOn('vault', '2026-12-25')).toBe(9800)
    expect(packGemsOn('pouch', '2026-12-26')).toBe(packGems('pouch'))
    // The welcome pack sits it out, as in every promotion that doesn't name it.
    expect(packGemsOn('welcome', '2026-12-24')).toBe(packGems('welcome'))
  })

  it('never overlaps another promotion', () => {
    const sorted = [...GEM_PROMOS].sort((a, b) => a.from.localeCompare(b.from))
    sorted.forEach((p, i) => i > 0 && expect(sorted[i - 1]!.to < p.from).toBe(true))
  })
})

describe('the Coleção Completa', () => {
  const id = 'christmasCollection'
  const items: readonly CosmeticId[] = LOOK_BUNDLES[id].items

  it('holds every sold Christmas skin, the hat and the lights, for 2,600 of their 6,400', () => {
    const sold = SKIN_IDS.filter((s) => (SKINS[s] as SkinDef).season === 'christmas' && cosmeticPrice(s) !== null)
    expect(sold).toHaveLength(14)
    expect(new Set(items)).toEqual(new Set([...sold, 'santaHat', 'lightsTrail']))
    for (const s of sold) expect(cosmeticPrice(s)).toBe(400)
    expect(items.reduce((n, i) => n + (cosmeticPrice(i) ?? 0), 0)).toBe(6400)
    expect(bundlePrice(id, new Set())).toBe(2600)
    expect([bundleOnSale(id, before), bundleOnSale(id, XMAS_SALE.from), bundleOnSale(id, XMAS_SALE.to), bundleOnSale(id, after)]).toEqual([false, true, true, false])
  })

  it('costs less for who already has a skin, or the Pacote de Natal', () => {
    expect(bundlePrice(id, new Set(['squirtleGift']))).toBe(2440)
    expect(bundlePrice(id, new Set(LOOK_BUNDLES.christmasPack.items))).toBe(1790)
    // And the other way round: whoever has it all has the small one too.
    expect(bundlePrice('christmasPack', new Set(items))).toBeNull()
  })
})

describe('the Pacote de Natal', () => {
  const pack = 'christmasPack'

  it('is on sale with the collection, every item of it sold then', () => {
    expect([bundleOnSale(pack, before), bundleOnSale(pack, XMAS_SALE.from), bundleOnSale(pack, XMAS_SALE.to), bundleOnSale(pack, after)]).toEqual([false, true, true, false])
    for (const id of LOOK_BUNDLES[pack].items) expect(onSale(id, XMAS_SALE.from)).toBe(true)
  })

  it('costs less than its items one by one, and less still for what the account owns', () => {
    const { items, price } = bundleDef(pack)
    const singles = items.reduce((n, id) => n + (cosmeticPrice(id) ?? 0), 0)
    expect(bundlePrice(pack, new Set())).toBe(price)
    expect(price).toBeLessThan(singles)
    // Owning the hat, the rest of the pack still comes out under its items one by one.
    const left = bundlePrice(pack, new Set(['santaHat']))!
    const rest = items.filter((id) => id !== 'santaHat').reduce((n, id) => n + (cosmeticPrice(id) ?? 0), 0)
    expect(left).toBeLessThan(price)
    expect(left).toBeLessThan(rest)
    expect(bundleMissing(pack, new Set(['santaHat']))).toEqual(items.filter((id) => id !== 'santaHat'))
    expect(bundlePrice(pack, new Set(items))).toBeNull()
  })

  it('reads the skins bundles as before', () => {
    expect(bundleDef('bulbasaurSeasons')).toMatchObject({ price: 1200, to: null })
    expect(bundleDef('winterLaunch').to).toBe('2026-11-18')
  })
})

describe('a look as a gift', () => {
  const gift = (id: string, look: string): Gift => ({ id, content: { kind: 'cosmetic', id: look }, reason: null })

  it('parses a catalog id and nothing shaped otherwise', () => {
    expect(parseGiftContent({ kind: 'cosmetic', id: 'elfHat' })).toEqual({ kind: 'cosmetic', id: 'elfHat' })
    expect(parseGiftContent({ kind: 'cosmetic', id: 'drop table' })).toBeNull()
    expect(parseGiftContent({ kind: 'cosmetic' })).toBeNull()
  })

  it('leaves the save as it was but for the gift opened', () => {
    const out = applyGift(EMPTY_SAVE, gift('g1', 'elfHat'))
    expect(out.status).toBe('applied')
    if (out.status !== 'applied') return
    expect(out.save).toEqual({ ...EMPTY_SAVE, gifts: ['g1'] })
    expect(applyGift(out.save, gift('g1', 'elfHat')).status).toBe('claimed')
  })

  it('grants only the looks of gifts the save opened, known ids only', () => {
    const given = [gift('g1', 'elfHat'), gift('g2', 'helperTitle'), gift('g3', 'notInTheCatalog'), { id: 'g4', content: { kind: 'coins', amount: 5 } } as const, gift('g5', 'elfHat')]
    expect(giftedLooks(['g1', 'g3', 'g4', 'g5'], given)).toEqual(['elfHat'])
    expect(giftedLooks(['g1', 'g2'], given)).toEqual(['elfHat', 'helperTitle'])
    expect(giftedLooks([], given)).toEqual([])
    // An id the save lists but no vouched gift carries (an edited save) grants nothing.
    expect(giftedLooks(['forged'], given)).toEqual([])
  })
})
