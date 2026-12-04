import { STALL_IDS, STALLS, type StallGoodDef, type StallGoodId, type StallId } from '../data/visitors'
import { addToBag } from './bag'
import { countTrade, presentsLeft, spendPresents, tradedOn } from './christmasSave'
import type { DayKey } from './day'
import { grantEgg, incubatorFull } from './eggs'
import { candiesLeft, spendCandies } from './halloween'
import type { Save } from './meta'

/**
 * Seasonal stalls (`STALLS` in `data/visitors.ts`): during an event's Brasília
 * days its stall stands on the plaza, and one with goods sells them from its
 * shelf in the shop: Duskull's Haunted Egg on the Noite das Bruxas, for ₽ or
 * for candies; on Natal, Delibird's Ovo de Natal for ₽ or for presents, and
 * Quick Incubators and a few Bag items for presents. An egg sells while the
 * incubator has room and a Quick Incubator always; a Bag item has a stock a
 * Brasília day per save (`Save.christmas.trade`). ₽ go into `spent`, like the
 * Vitrine; candies into the jar's `spent`, presents into Natal's. Pure;
 * shared with the API.
 */

/** The seasonal stall standing on the plaza on a Brasília `day` (`STALLS`), or null between events. */
export const stallOn = (day: DayKey): StallId | null => STALL_IDS.find((id) => day >= STALLS[id].from && day <= STALLS[id].to) ?? null

/** A good's terms, with the stall that sells it. */
type Good = { stall: StallId } & StallGoodDef

const GOODS = Object.fromEntries(
  STALL_IDS.flatMap((stall) => Object.entries(STALLS[stall].goods).map(([key, good]) => [key, { stall, ...good }] as const)),
) as Record<StallGoodId, Good>

/** What a stall sells, in its order. */
export const stallGoods = (id: StallId) => (Object.keys(GOODS) as StallGoodId[]).filter((good) => GOODS[good].stall === id)

/** A good's terms: its stall, what it is (an egg's tier, a Quick Incubator, a Bag item with its daily stock), its price and what pays it. */
export const stallGood = (good: StallGoodId): Good => GOODS[good]

export type StallBlock = 'closed' | 'full' | 'soldOut' | 'poor'

/** What the save has to pay `good` with: ₽ in the wallet, the candies or the presents left to spend. */
export const stallFunds = (save: Save, good: StallGoodId) => {
  const pay = GOODS[good].pay
  return pay === 'candies' ? candiesLeft(save.halloween) : pay === 'presents' ? presentsLeft(save.christmas) : save.wallet
}

/** How many of `good` the save may still take on `day`: what's left of a Bag item's stock, null for a good without one. */
export const stallStockLeft = (save: Save, good: StallGoodId, day: DayKey): number | null => {
  const g = GOODS[good]
  return 'bag' in g ? Math.max(0, g.stock - tradedOn(save.christmas, good, day)) : null
}

/** Why `good` can't be bought on `day`, or null: its stall isn't up, the incubator is full (an egg), the day's stock is gone (a Bag item) or the save can't pay. */
export const stallBlock = (save: Save, good: StallGoodId, day: DayKey): StallBlock | null => {
  const g = GOODS[good]
  if (stallOn(day) !== g.stall) return 'closed'
  if ('egg' in g && incubatorFull(save)) return 'full'
  if (stallStockLeft(save, good, day) === 0) return 'soldOut'
  return stallFunds(save, good) < g.price ? 'poor' : null
}

/** Buys `good` on `day`: its egg goes into the incubator, its Quick Incubator or Bag item to the save, paid in ₽, candies or presents. Null when blocked. */
export const buyFromStall = (save: Save, good: StallGoodId, day: DayKey): Save | null => {
  if (stallBlock(save, good, day)) return null
  const g = GOODS[good]
  const paid = g.pay === 'candies' ? spendCandies(save, g.price) : g.pay === 'presents' ? spendPresents(save, g.price) : { ...save, wallet: save.wallet - g.price, spent: save.spent + g.price }
  if ('egg' in g) return grantEgg(paid, g.egg).save
  if ('bag' in g) return countTrade({ ...paid, bag: addToBag(paid.bag, g.bag) }, good, day)
  const { quick } = paid.incubator
  return { ...paid, incubator: { ...paid.incubator, quick: { ...quick, got: quick.got + 1 } } }
}
