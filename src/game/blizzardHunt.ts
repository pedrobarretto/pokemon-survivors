import { CHRISTMAS, WINTER_BOSSES } from '../data/christmas'
import type { EnemyId } from '../data/enemies'
import { WINTER_BOSS } from '../data/winterBosses'
import { secondWeekOpen } from './christmas'
import type { ChristmasSave } from './christmasSave'
import type { DayKey } from './day'
import type { Gift, GiftContent } from './gifts'

/**
 * The Caça da Nevasca (Natal 2026, `data/winterBosses.ts`), the save's side,
 * in the Caça aos Fantasmas's mold: each winter boss's first defeat in a
 * second-week Christmas run ticks it off `Save.christmas.hunted` and pays
 * presents; beating all ten pays `BLIZZARD_REWARDS` as gifts the game makes
 * itself (`game/gameGifts.ts`). Pure; shared with the API.
 */

/** The winter bosses of a list, once each, in `WINTER_BOSSES` order (unknown ids dropped). */
const huntOf = (ids: readonly unknown[]) => WINTER_BOSSES.filter((id) => ids.includes(id))

/**
 * Ticks a run's beaten winter bosses (`RunSummary.winterBosses`) off the Caça
 * da Nevasca: each one new to it pays `WINTER_BOSS.hunt.presents` into what
 * the save earned. Safe to record again: a boss already ticked pays nothing.
 */
export const recordBlizzardHunt = (c: ChristmasSave, beaten: readonly EnemyId[]): ChristmasSave => {
  const fresh = huntOf(beaten).filter((id) => !c.hunted.includes(id))
  return fresh.length === 0 ? c : { ...c, presents: c.presents + fresh.length * WINTER_BOSS.hunt.presents, hunted: huntOf([...c.hunted, ...fresh]) }
}

/** Whether every winter boss has been beaten. */
export const blizzardHuntDone = (c: ChristmasSave) => c.hunted.length >= WINTER_BOSSES.length

/** What the Caça da Nevasca pays once every winter boss fell: the Caçador da Nevasca title and the Nevasca frame (`data/christmasLooks.ts`). */
export const BLIZZARD_REWARDS = [
  { kind: 'cosmetic', id: 'blizzardTitle' },
  { kind: 'style', style: { slot: 'frame', id: 'blizzard' } },
] as const satisfies readonly GiftContent[]

/** The Mystery Gift id of a Caça da Nevasca reward (made by the game: the save keeps it once applied, so each lands once, on any device). */
export const blizzardGiftId = (index: number) => `natal2026:blizzard${index}`

/** Whether a gift is one of the hunt's, made by the game rather than listed by the API. */
export const isBlizzardGift = (id: string) => id.startsWith('natal2026:blizzard')

/** Every id the hunt gives and what it brought, for a save that finished it (none before): what the API vouches for (`gameGiftContents`). */
export const blizzardGiftList = (save: { christmas: ChristmasSave }): Pick<Gift, 'id' | 'content'>[] =>
  blizzardHuntDone(save.christmas) ? BLIZZARD_REWARDS.map((content, i) => ({ id: blizzardGiftId(i), content })) : []

/** The hunt's gifts waiting to be opened: its rewards once every winter boss fell, each until the save applied it. */
export const blizzardGifts = (save: { christmas: ChristmasSave; gifts: readonly string[] }): Gift[] =>
  blizzardGiftList(save).flatMap(({ id, content }) => (save.gifts.includes(id) ? [] : [{ id, content, reason: { kind: 'blizzardHunt' } } satisfies Gift]))

/**
 * Whether the Caça da Nevasca shows on `day`: from the event's second week
 * through the grace after it. Nothing of the hunt (its sheet, its doors, its
 * toasts) shows before.
 */
export const blizzardHuntShows = (day: DayKey) => secondWeekOpen(day) || (day > CHRISTMAS.to && day <= CHRISTMAS.grace)

/** Whether the hunt can still be ticked off on `day`: an event day of the second week (after the event its bosses are gone). */
export const blizzardHuntOpen = (day: DayKey) => secondWeekOpen(day)
