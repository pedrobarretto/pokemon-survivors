import { describe, expect, it } from 'vitest'
import { INCUBATOR, SHOP_LEVELS, VITRINE } from '../data/shop'
import { UPGRADE_IDS, UPGRADES, upgradePrice } from './meta'

/**
 * What an hour of play brings: a won Normal run with every stat upgrade, as
 * estimated with bot runs. The shop's long prices are read against it.
 */
const COINS_PER_HOUR = 50_000

const hours = (coins: number) => coins / COINS_PER_HOUR
const sum = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0)

const slots = INCUBATOR.slots.map((s) => s.price)
const ladder = VITRINE.kecleonEgg.prices
const levels = sum(Object.values(SHOP_LEVELS).map((l) => l.cost))
const upgrades = sum(UPGRADE_IDS.flatMap((id) => Array.from({ length: UPGRADES[id].maxRank }, (_, rank) => upgradePrice(id, rank))))

describe("the shop's prices against what an hour of play brings", () => {
  it('sell the first incubator slot for less than an hour, under the whole Poké Mart, and each one after for double', () => {
    expect(hours(slots[0]!)).toBeLessThan(1)
    expect(slots[0]).toBeLessThan(upgrades)
    slots.slice(1).forEach((price, i) => expect(price).toBe(slots[i]! * 2))
  })

  it('ask for the last slot and for all five what growing the shop asks: long goals, never out of reach', () => {
    expect(hours(slots.at(-1)!)).toBeLessThan(15)
    expect(sum(slots) / levels).toBeCloseTo(1, 1)
    expect(hours(sum(slots))).toBeLessThan(30)
  })

  it('open a slot at each shop level, never a later one before an earlier', () => {
    const gates = INCUBATOR.slots.map((s) => s.minLevel)
    expect(gates).toEqual([...gates].sort())
    expect([...new Set(gates)]).toEqual([2, 3, 4, 5])
  })

  it("keep the day's Kecleon Eggs a climb of its own, all six within a long day", () => {
    ladder.slice(1).forEach((price, i) => expect(price).toBeGreaterThan(ladder[i]!))
    expect(hours(sum(ladder))).toBeLessThan(5)
    expect(hours(ladder.at(-1)!)).toBeLessThan(2)
  })
})
