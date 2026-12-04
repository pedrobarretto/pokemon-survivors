import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../christmas'
import { tradable } from '../furniture'
import { soldOn } from '../furnitureDef'
import { clawPrizes, PLUSH_POOL, XMAS_CLAW_WEEKS, XMAS_PLUSH_IDS, plushDress } from '../plushes'
import { weeklyPrizes, CLAW } from '../../realm/games/claw.rules'
import { collectionsOn, pageOf } from '../../realm/catalog'
import { onSale } from '../../realm/placement'
import { weekStart } from '../../game/day'
import { CHRISTMAS_FURNITURE } from './christmas'

const ids = Object.keys(CHRISTMAS_FURNITURE) as (keyof typeof CHRISTMAS_FURNITURE)[]

const art = new Set(Object.keys(import.meta.glob('../../../public/assets/furniture/xmas*.png')).map((p) => p.slice(p.lastIndexOf('/') + 1, -4)))

describe("Natal's furniture", () => {
  it('is on the shelves from the opening day through the grace, and never outside', () => {
    for (const id of ids) {
      const def = CHRISTMAS_FURNITURE[id]
      expect(def.from, id).toBe(CHRISTMAS.from)
      if (def.price !== null) expect('until' in def && def.until, id).toBe(CHRISTMAS.grace)
    }
    const sold = ids.filter((id) => CHRISTMAS_FURNITURE[id].price !== null)
    expect(onSale(CHRISTMAS.from)).toEqual(expect.arrayContaining(sold))
    expect(onSale(CHRISTMAS.grace)).toEqual(expect.arrayContaining(sold))
    for (const day of ['2026-12-05', '2026-12-11', '2027-01-05', '2027-01-10']) for (const id of ids) expect(onSale(day)).not.toContain(id)
  })

  it('has a page of its own at the carpentry only while it sells', () => {
    expect(collectionsOn('2026-12-20')[0]).toBe('christmas')
    expect(pageOf('christmas', '2026-12-20')).toEqual(expect.arrayContaining(ids.filter((id) => CHRISTMAS_FURNITURE[id].price !== null)))
    expect(collectionsOn('2026-12-05')).not.toContain('christmas')
    expect(collectionsOn('2027-01-10')).not.toContain('christmas')
  })

  it('has art for every piece, and never trades what gems bought', () => {
    expect(ids.filter((id) => !art.has(id))).toEqual([])
    expect(tradable('xmasLights')).toBe(false)
    expect(tradable('xmasFireplace')).toBe(false)
    expect(soldOn({ from: '2026-12-12' }, '2030-01-01')).toBe(true)
  })
})

describe("Natal's plushes", () => {
  it('stand in the machine on the event\'s whole weeks only, the year\'s pool filling the rest', () => {
    for (const week of XMAS_CLAW_WEEKS) {
      expect(weekStart(week)).toBe(week)
      expect(week >= CHRISTMAS.from && week <= CHRISTMAS.grace).toBe(true)
      const prizes = clawPrizes(week, weeklyPrizes)
      expect(prizes).toHaveLength(CLAW.prizes)
      expect(prizes.slice(0, 3)).toEqual(XMAS_PLUSH_IDS)
      expect(new Set(prizes).size).toBe(CLAW.prizes)
    }
    for (const week of ['2026-11-30', '2026-12-07', '2027-01-04', '2027-12-13']) {
      expect(clawPrizes(week, weeklyPrizes)).toEqual(weeklyPrizes(week, PLUSH_POOL))
      for (const id of XMAS_PLUSH_IDS) expect(clawPrizes(week, weeklyPrizes)).not.toContain(id)
    }
  })

  it('leave the event\'s own families out of the year\'s machine', () => {
    for (const id of ['delibird', 'stantler', 'vanillite', 'eiscue', 'chingling', 'cubchoo', 'cetoddle', 'bergmite']) expect(PLUSH_POOL as readonly string[]).not.toContain(id)
    expect(PLUSH_POOL).toContain('snom')
  })

  it('are sewn with holly, and Snom wears the hat', () => {
    expect(plushDress('xmasSnom')).toEqual({ holly: true, hat: true })
    expect(plushDress('xmasDelibird')).toEqual({ holly: true, hat: false })
    expect(plushDress('charmander')).toEqual({ holly: false, hat: false })
    for (const id of XMAS_PLUSH_IDS) expect(tradable(`plush:${id}`)).toBe(false)
  })
})
