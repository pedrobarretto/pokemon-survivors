import type { GiftContent } from '../game/gifts'
import type { MissionGoal } from './missions'
import type { BagItem } from './shop'
import { CHRISTMAS } from './christmas'

/**
 * Natal 2026's economy: where the presents a run brings home go
 * (`Save.christmas.presents`, banked by the runs' front). Every number of it
 * lives here, apart from the calendar (`CHRISTMAS`), so tuning after the
 * first day never touches a file another front edits:
 *
 * - `goal`, the Meta da comunidade (`game/christmasGoal.ts`): the API sums
 *   every account's presents and each stage reached pays everyone a gift and
 *   grows the tree (the lobby's and the Realm's).
 * - `SACK`, the Saco do Delibird (`game/christmasSack.ts`): the personal
 *   ladder, by the presents earned over the event (spending takes none back).
 * - `stall`, Delibird's stall (`STALLS.christmas`, `game/stalls.ts`): what
 *   the presents buy.
 * - `vitrine`, the Kecleon Shop's Christmas cards (`game/christmasShop.ts`).
 * - `missions`, the event's daily and weekly missions (`game/christmasMissions.ts`).
 */
export const XMAS_ECONOMY = {
  goal: {
    /**
     * The presents that reach each of the five stages, summed over every
     * account. Sized from the Noite das Bruxas (about 3.5M candies a day,
     * 222 a run) and the 184 presents a 15-minute Christmas run brings: about
     * 2.9M a day at that pace, so the stages fall on days 1, 2, 4, 6 and 9,
     * and at 60% of it the last still falls by the 26th.
     */
    stages: [1_500_000, 5_000_000, 10_000_000, 16_000_000, 24_000_000],
    /** The most presents one account counts for: about ten full runs a day, every day (a sack far past it is a script's). */
    cap: 30_000,
    /** The last stage's gift is never out before this day, even with the goal reached earlier (the API's clock says it). */
    finalFrom: CHRISTMAS.phases.night.to,
  },
  stall: {
    /** The Ovo de Natal's price: in ₽ and in presents (a full run brings about 184, so about three runs an egg). */
    egg: { coins: 6_000, presents: 500 },
    /** A Quick Incubator for presents (₽8,000 at the shop's Incubadora). No stock: the heavy players' sink. */
    quick: 300,
    /** Bag items for presents, each with a stock a Brasília day per save. */
    bag: { lure: { presents: 120, stock: 2 }, rareCandy: { presents: 150, stock: 2 }, luckyEgg: { presents: 180, stock: 2 } },
  },
  vitrine: {
    /** Kecleon's Christmas present: free presents once a Brasília day, for coming by the shop. */
    gift: 20,
    /** The Meia de Natal: once a day, presents and one Bag item drawn from the day, for ₽. */
    stocking: { price: 2_500, presents: 40, items: ['lure', 'incense', 'honey', 'rareCandy', 'luckyEgg', 'xAttack'] },
  },
  missions: {
    /** How many of each the event draws: a day's, and a stretch's (the event's two: up to the second week, and from it on). */
    slots: { daily: 2, weekly: 1 },
  },
} as const satisfies {
  goal: { stages: readonly number[]; cap: number; finalFrom: string }
  stall: { egg: { coins: number; presents: number }; quick: number; bag: Partial<Record<BagItem, { presents: number; stock: number }>> }
  vitrine: { gift: number; stocking: { price: number; presents: number; items: readonly BagItem[] } }
  missions: { slots: { daily: number; weekly: number } }
}

/** How many stages the Meta da comunidade has (the tree's too). */
export const GOAL_STAGES = XMAS_ECONOMY.goal.stages.length

/**
 * The last stage's gift. PROVISIONAL: the Iron Bundle's family (`ironBundle`,
 * WAV-266) isn't in this branch, so an ultra egg stands in. Once the family is
 * merged this one line becomes `{ kind: 'shinyHatch', family: 'ironBundle' }`
 * (the family and its shiny at once, with the hatching scene). The screens
 * never name it before `goal.finalFrom`: it's a secret until then.
 */
export const GOAL_FINAL_PRIZE: GiftContent = { kind: 'egg', tier: 'ultra' }

/**
 * What each stage of the Meta da comunidade pays everyone, in order: a rare
 * egg, the Christmas frame, three Lures, the shiny Delibird (the family comes
 * along for who hasn't got it) and the last prize (`GOAL_FINAL_PRIZE`).
 */
export const GOAL_PRIZES: readonly GiftContent[] = [
  { kind: 'egg', tier: 'rare' },
  { kind: 'style', style: { slot: 'frame', id: 'christmas' } },
  { kind: 'bag', item: 'lure', count: 3 },
  { kind: 'shinyHatch', family: 'delibird' },
  GOAL_FINAL_PRIZE,
]

/**
 * The Saco do Delibird: at each count of presents earned, its gifts. The
 * elf's hat, an Ovo de Natal, the Ajudante do Delibird title, another egg
 * with a Max Revive, Delibird itself and, far up, a shiny of the player's
 * choice (the supporters' ticket, its rules unchanged). Sized by the 184
 * presents a full run brings and the event's missions (about 100 a day):
 * Delibird after about 8 full runs, or a week of dailies with a run a day;
 * the ticket after about 50 full runs, three a day through the event.
 */
export const SACK = [
  { presents: 50, gifts: [{ kind: 'cosmetic', id: 'elfHat' }] },
  { presents: 150, gifts: [{ kind: 'egg', tier: 'christmas' }] },
  { presents: 400, gifts: [{ kind: 'cosmetic', id: 'helperTitle' }] },
  { presents: 800, gifts: [{ kind: 'egg', tier: 'christmas' }, { kind: 'bag', item: 'maxRevive', count: 1 }] },
  { presents: 1_500, gifts: [{ kind: 'family', family: 'delibird' }] },
  { presents: 10_000, gifts: [{ kind: 'shinyPick' }] },
] as const satisfies readonly { presents: number; gifts: readonly GiftContent[] }[]

/**
 * Furniture Delibird's stall sells for presents, by furniture id
 * (`data/furnitureSets/christmas.ts`): the Realm's Christmas pieces the
 * carpentry sells for ₽, here at about the egg's rate (₽12 a present); the
 * gem pieces stay the carpentry's. An entry here shows on the stall's shelf
 * and sells through `POST /christmas/stall/furniture` (the API takes the
 * presents out of the stored save and owns the piece), nothing else to wire.
 */
export const STALL_FURNITURE: readonly { id: string; presents: number }[] = [
  { id: 'xmasWreath', presents: 170 },
  { id: 'xmasStockings', presents: 210 },
  { id: 'xmasRug', presents: 290 },
  { id: 'xmasSnowman', presents: 500 },
  { id: 'xmasTree', presents: 650 },
]

/** What a Christmas mission asks for: one of the game's mission goals, or the event's own (presents collected in runs). */
export type XmasGoal = MissionGoal | { kind: 'presents' }

/** A family of Christmas missions: the draw picks one goal and one tier (`[target, presents paid]`). */
export type XmasMissionTemplate = { goals: readonly XmasGoal[]; tiers: readonly (readonly [target: number, presents: number])[] }

/** A day draws `missions.slots.daily` of these, one per template. */
export const XMAS_DAILY_POOL = [
  { goals: [{ kind: 'presents' }], tiers: [[120, 40], [250, 70]] },
  { goals: [{ kind: 'typeKills', type: 'ice' }], tiers: [[60, 40], [120, 60]] },
  { goals: [{ kind: 'outbreakKills' }], tiers: [[150, 50]] },
  { goals: [{ kind: 'bossKills' }], tiers: [[2, 40], [4, 70]] },
  { goals: [{ kind: 'survive' }], tiers: [[8, 40], [12, 60]] },
  { goals: [{ kind: 'steps' }], tiers: [[2000, 40], [3500, 60]] },
] as const satisfies readonly XmasMissionTemplate[]

/** Each of the event's two stretches (`missionStretch`) draws `missions.slots.weekly` of these. */
export const XMAS_WEEKLY_POOL = [
  { goals: [{ kind: 'presents' }], tiers: [[1500, 300], [2500, 450]] },
  { goals: [{ kind: 'bossKills' }], tiers: [[15, 300], [25, 450]] },
  { goals: [{ kind: 'wins' }], tiers: [[1, 300], [3, 450]] },
  { goals: [{ kind: 'typeKills', type: 'ice' }], tiers: [[600, 300], [1000, 450]] },
] as const satisfies readonly XmasMissionTemplate[]
