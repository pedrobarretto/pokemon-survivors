import { XMAS_ECONOMY } from '../data/christmasEconomy'
import { createRng, pick, seedFrom } from '../engine/rng'
import { addToBag, type BagItem } from './bag'
import { isChristmasDay } from './christmas'
import { addPresents, countTrade, tradedOn } from './christmasSave'
import type { DayKey } from './day'
import type { Save } from './meta'

/**
 * The Kecleon Shop's Christmas cards (`XMAS_ECONOMY.vitrine`): on Natal's
 * days the Vitrine do dia shows two more, beside the day's own and never part
 * of its rotation: Kecleon's present (free presents, once a Brasília day) and
 * the Meia de Natal (presents and a Bag item drawn from the day, for ₽, once
 * a day). What the save took today is in `Save.christmas.trade`. Pure;
 * shared with the API.
 */

/** The cards' keys in `Save.christmas.trade`. */
const GIFT = 'vitrineGift'
const STOCKING = 'stocking'

/** Whether the Vitrine shows its Christmas cards on `day`: an event day. */
export const christmasCardsOn = (day: DayKey) => isChristmasDay(day)

/** Whether the save already took Kecleon's present on `day`. */
export const giftTaken = (save: Save, day: DayKey) => tradedOn(save.christmas, GIFT, day) > 0

/** Takes Kecleon's present on `day`: its presents into what the save earned. Null outside the event or once taken. */
export const takeChristmasGift = (save: Save, day: DayKey): Save | null =>
  christmasCardsOn(day) && !giftTaken(save, day) ? countTrade(addPresents(save, XMAS_ECONOMY.vitrine.gift), GIFT, day) : null

/** The Bag item in the Meia de Natal of `day`, drawn from the date alone (the same for everyone). */
export const stockingItem = (day: DayKey): BagItem => pick(createRng(seedFrom(`stocking:${day}`)), XMAS_ECONOMY.vitrine.stocking.items)

export type StockingBlock = 'closed' | 'soldOut' | 'poor'

/** Why the Meia de Natal can't be bought on `day`, or null: outside the event, bought already, or the wallet can't pay. */
export const stockingBlock = (save: Save, day: DayKey): StockingBlock | null =>
  !christmasCardsOn(day) ? 'closed' : tradedOn(save.christmas, STOCKING, day) > 0 ? 'soldOut' : save.wallet < XMAS_ECONOMY.vitrine.stocking.price ? 'poor' : null

/** Buys the Meia de Natal on `day`: its presents and the day's Bag item, the ₽ into `spent`. Null when blocked. */
export const buyStocking = (save: Save, day: DayKey): Save | null => {
  if (stockingBlock(save, day)) return null
  const { price, presents } = XMAS_ECONOMY.vitrine.stocking
  const paid = { ...save, wallet: save.wallet - price, spent: save.spent + price, bag: addToBag(save.bag, stockingItem(day)) }
  return countTrade(addPresents(paid, presents), STOCKING, day)
}
