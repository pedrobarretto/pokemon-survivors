import type { GiftContent } from '../game/gifts'
import type { FurnitureId } from './furniture'

/**
 * The Chalé do Delibird's presents (Natal 2026's Presente do dia): fourteen
 * wrapped boxes, one opened a day, in any order, and the golden one that
 * waits for Christmas Day (`CHRISTMAS.chalet.golden`). Every box holds the
 * same thing for everyone, so players find out and tell each other which box
 * has what. The rules are `game/chaletGifts.ts`; the API opens them
 * (`server/src/christmasGifts.ts`) and sends what's inside.
 *
 * What a box looks like (its shape, paper and bow, a hint of what's inside)
 * is the game's art, `render/chaletPresents.ts`, keyed by the same ids; where
 * it stands in the room is `CHALET_FLOOR` (`data/chaletRoom.ts`).
 */

/** The fourteen boxes (`b01`…`b14`: the ids say nothing of what's inside) and the golden one. */
export const CHALET_BOXES = ['b01', 'b02', 'b03', 'b04', 'b05', 'b06', 'b07', 'b08', 'b09', 'b10', 'b11', 'b12', 'b13', 'b14'] as const

export const GOLDEN_BOX = 'golden'

export type ChaletBoxId = (typeof CHALET_BOXES)[number] | typeof GOLDEN_BOX

export const CHALET_BOX_IDS: readonly ChaletBoxId[] = [...CHALET_BOXES, GOLDEN_BOX]

export const isChaletBox = (v: unknown): v is ChaletBoxId => typeof v === 'string' && (CHALET_BOX_IDS as readonly string[]).includes(v)

/**
 * What a box holds: a Mystery Gift (`GiftContent`, which lands on the save at
 * once), gems, which only the API holds (credited to the account's ledger as
 * the box opens), or a piece of furniture for the secret base (a plush is
 * one), which only the API holds too: it goes among the account's pieces as
 * the carpentry's and the Máquina de Pelúcias' do. A prize of another nature
 * is a new kind here and a case in the API's `grant`.
 */
export type ChaletPrize = { kind: 'gift'; content: GiftContent } | { kind: 'gems'; amount: number } | { kind: 'furniture'; id: FurnitureId }

const gift = (content: GiftContent): ChaletPrize => ({ kind: 'gift', content })

/**
 * What's in each box. The one table to change a present in: the API sends
 * from it and the game names what came out from it. `b12` and `b13` hold the
 * Realm's pieces made for them (`xmasGifts` in `data/furnitureSets/christmas.ts`,
 * never sold; Delibird's plush, `XMAS_PLUSHES` in `data/plushes.ts`).
 */
export const CHALET_PRIZES = {
  b01: { prize: gift({ kind: 'coins', amount: 3000 }) },
  b02: { prize: gift({ kind: 'bag', item: 'rareCandy', count: 3 }) },
  b03: { prize: gift({ kind: 'bag', item: 'luckyEgg', count: 2 }) },
  b04: { prize: gift({ kind: 'quick', count: 2 }) },
  b05: { prize: gift({ kind: 'cap' }) },
  b06: { prize: gift({ kind: 'evoItem', item: 'iceStone' }) },
  b07: { prize: gift({ kind: 'egg', tier: 'christmas' }) },
  b08: { prize: gift({ kind: 'egg', tier: 'christmas' }) },
  b09: { prize: gift({ kind: 'style', style: { slot: 'background', id: 'christmasSnow' } }) },
  b10: { prize: gift({ kind: 'style', style: { slot: 'wallpaper', id: 'christmas' } }) },
  b11: { prize: gift({ kind: 'cosmetic', id: 'spawnGift' }) },
  b12: { prize: { kind: 'furniture', id: 'xmasGifts' } },
  b13: { prize: { kind: 'furniture', id: 'plush:xmasDelibird' } },
  b14: { prize: { kind: 'gems', amount: 100 } },
  golden: { prize: gift({ kind: 'cosmetic', id: 'dragoniteCourier' }) },
} as const satisfies Record<ChaletBoxId, { prize: ChaletPrize }>

export const chaletPrize = (box: ChaletBoxId): ChaletPrize => CHALET_PRIZES[box].prize
