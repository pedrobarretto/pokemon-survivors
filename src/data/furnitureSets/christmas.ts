import type { FurnitureDef } from '../furnitureDef'
import { light } from '../furnitureUse'

/**
 * Natal 2026's furniture: the carpentry's Natal page, on its shelves from the
 * event's opening day through the grace (`from`, `until`; the days are
 * `CHRISTMAS`'s, written again because the realm relay bundles the catalog,
 * and `christmas.test.ts` holds them to it). ₽ pieces a fresh base can afford
 * and two for gems; `xmasGifts` is never sold: the Chalé do Delibird gives it
 * in a present of the day. Whoever owns a piece keeps it; the page comes back
 * with the next Natal.
 */
const DAYS = { from: '2026-12-12', until: '2027-01-04' } as const

export const CHRISTMAS_FURNITURE = {
  xmasTree: { kind: 'floor', set: 'christmas', size: [1, 1], rarity: 'rare', price: { coins: 8000 }, blocks: true, ...DAYS },
  xmasSnowman: { kind: 'floor', set: 'christmas', size: [1, 1], rarity: 'rare', price: { coins: 6000 }, blocks: true, ...DAYS },
  xmasRug: { kind: 'rug', set: 'christmas', size: [2, 2], rarity: 'common', price: { coins: 3500 }, turn: 'still', ...DAYS },
  xmasStockings: { kind: 'wall', set: 'christmas', size: [1, 1], rarity: 'common', price: { coins: 2500 }, turn: 'still', ...DAYS },
  xmasWreath: { kind: 'wall', set: 'christmas', size: [1, 1], rarity: 'common', price: { coins: 2000 }, turn: 'still', ...DAYS },
  xmasLights: { kind: 'wall', set: 'christmas', size: [2, 1], rarity: 'rare', price: { gems: 120 }, turn: 'still', ...DAYS },
  xmasFireplace: { kind: 'floor', set: 'christmas', size: [2, 1], rarity: 'epic', price: { gems: 320 }, blocks: true, turn: 'still', use: light('fire', 0, -14), ...DAYS },
  xmasGifts: { kind: 'floor', set: 'christmas', size: [1, 1], rarity: 'rare', price: null, blocks: true, source: 'event', from: DAYS.from },
} as const satisfies Record<string, FurnitureDef>
