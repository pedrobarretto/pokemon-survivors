import type { GiftTitleId } from '../data/achievements'
import { GAME_SPECIES } from '../data/species'
import { dexCounts, type Pokedex } from './dex'
import { EVENT_DEX } from './dexRegions'
import type { Gift, GiftContent } from './gifts'

/**
 * The National Dex's milestones: how many of its entries the player caught,
 * as a share of them all, each share paying one game-made Mystery Gift
 * (`game/gameGifts.ts`), guests too. The regions' rewards ask for species
 * seen (`game/dexRegions.ts`); these ask for species caught.
 *
 * A gift's id is its share (`dex:caught:25`), never a count, and stays in the
 * save once applied, so a Pokédex that grows later never pays a share twice.
 * Every gift is something two devices merge at the larger side (₽, the Bag's
 * and the Quick Incubators' counters, a title), so one opened on both while
 * apart lands once. Never an egg: hatched on one device, the other's copy
 * would come back with the merge (`mergeIncubated`). Pure; shared with the API.
 */
export const DEX_MILESTONES = [
  { percent: 10, gift: { kind: 'bag', item: 'lure', count: 3 } },
  { percent: 25, gift: { kind: 'coins', amount: 10_000 } },
  { percent: 50, gift: { kind: 'quick', count: 3 } },
  { percent: 75, gift: { kind: 'coins', amount: 50_000 } },
  { percent: 100, gift: { kind: 'title', title: 'dexMaster' } },
] as const satisfies readonly { percent: number; gift: GiftContent }[]

export type DexMilestone = (typeof DEX_MILESTONES)[number]

/**
 * The entries 100% asks for: every one but the event Pokémon (`EVENT_DEX`),
 * which nobody could catch once their event is over. One of them caught still
 * counts, so the count is the Pokédex screen's own.
 */
export const DEX_MILESTONE_TOTAL = [...GAME_SPECIES].filter((n) => !EVENT_DEX.has(n)).length

/** Entries to catch for a milestone (rounded up). */
export const milestoneNeed = (m: DexMilestone) => Math.ceil((DEX_MILESTONE_TOTAL * m.percent) / 100)

const PREFIX = 'dex:caught:'

/** The Mystery Gift id of a milestone (under the Pokédex's `dex:`, so `isDexGift` knows it, in games from before the milestones too). */
export const milestoneGiftId = (m: DexMilestone) => `${PREFIX}${m.percent}`

const GAME_ENTRIES = [...GAME_SPECIES]

/** The entries the save caught. */
const caughtCount = (dex: Pokedex) => dexCounts(dex, GAME_ENTRIES).caught

type Holder = { dex: Pokedex; gifts: readonly string[] }

/** The milestones' gifts waiting to be opened: each share reached that the save didn't apply yet, those passed before the milestones came too. */
export const milestoneGifts = (save: Holder): Gift[] => {
  const caught = caughtCount(save.dex)
  return DEX_MILESTONES.filter((m) => caught >= milestoneNeed(m) && !save.gifts.includes(milestoneGiftId(m))).map((m) => ({
    id: milestoneGiftId(m),
    content: m.gift,
    reason: { kind: 'dexCaught', percent: m.percent },
  }))
}

/** Every milestone's gift, earned or not, as the API vouches for them once applied (a Pokédex that grows later never takes one back). */
export const milestoneGiftContents = (): Array<readonly [string, GiftContent]> => DEX_MILESTONES.map((m) => [milestoneGiftId(m), m.gift] as const)

/**
 * The titles of the milestone gifts a save applied. An API from before the
 * milestones keeps a gift's id but drops a title it doesn't know, and an
 * applied gift never lands again: the save's parse (`parseSaveData`) gives
 * the title back from the id.
 */
export const milestoneTitles = (gifts: readonly string[]): GiftTitleId[] =>
  DEX_MILESTONES.flatMap((m) => (m.gift.kind === 'title' && gifts.includes(milestoneGiftId(m)) ? [m.gift.title] : []))

/**
 * Where the save stands for the Pokédex screen: the entries caught, the next
 * milestone (null once all are reached; one already paid is never next, even
 * if the Pokédex grew past it) and how many gifts wait in the lobby.
 */
export const milestoneProgress = (save: Holder) => {
  const caught = caughtCount(save.dex)
  const next = DEX_MILESTONES.find((m) => caught < milestoneNeed(m) && !save.gifts.includes(milestoneGiftId(m))) ?? null
  return { caught, next, waiting: milestoneGifts(save).length }
}
