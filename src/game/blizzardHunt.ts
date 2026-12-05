import { WINTER_BOSSES } from '../data/christmas'
import type { EnemyId } from '../data/enemies'
import { WINTER_BOSS } from '../data/winterBosses'
import { isChristmasDay, isWinterDay } from './christmas'
import type { ChristmasSave } from './christmasSave'
import type { DayKey } from './day'
import type { Difficulty } from './difficulty'
import type { Gift, GiftContent } from './gifts'

/**
 * The Caça da Nevasca (Natal 2026, `data/winterBosses.ts`), the save's side,
 * in the Caça aos Fantasmas's mold: each winter boss's first defeat in a
 * Christmas run ticks it off `Save.christmas.hunted` and pays
 * presents; beating all ten pays `BLIZZARD_REWARDS` as gifts the game makes
 * itself (`game/gameGifts.ts`).
 *
 * Its second lap asks for the same ten in a Nightmare run
 * (`Save.christmas.huntedNightmare`, `NIGHTMARE_REWARDS`). The two laps walk
 * together: a Nightmare win ticks both, whenever it comes; the second only
 * shows once the first is complete (`lapShows`), with what it already ticked.
 * Pure; shared with the API.
 */

/** The hunt's laps: the ten winter bosses in any run, then the same ten in a Nightmare run. */
export type HuntLap = 'first' | 'nightmare'

export const HUNT_LAPS = ['first', 'nightmare'] as const satisfies readonly HuntLap[]

/** The winter bosses of a list, once each, in `WINTER_BOSSES` order (unknown ids dropped). */
const huntOf = (ids: readonly unknown[]) => WINTER_BOSSES.filter((id) => ids.includes(id))

/** The winter bosses a lap has ticked. */
export const lapHunted = (c: ChristmasSave, lap: HuntLap): readonly EnemyId[] => (lap === 'nightmare' ? c.huntedNightmare : c.hunted)

/** The presents a winter boss's first defeat pays on a lap. */
export const lapPresents = (lap: HuntLap): number => (lap === 'nightmare' ? WINTER_BOSS.hunt.nightmare.presents : WINTER_BOSS.hunt.presents)

/** Whether a lap has every winter boss. */
export const lapDone = (c: ChristmasSave, lap: HuntLap) => lapHunted(c, lap).length >= WINTER_BOSSES.length

/** Whether a run of `difficulty` ticks a lap: any run the first, a Nightmare run the second too. */
export const lapCounts = (lap: HuntLap, difficulty: Difficulty) => lap === 'first' || difficulty === WINTER_BOSS.hunt.nightmare.difficulty

/** Whether a lap shows (its page, its count, its pieces in the Boutique): the first always, the second once the first is complete. */
export const lapShows = (c: ChristmasSave, lap: HuntLap) => lap === 'first' || lapDone(c, 'first')

/** The lap the hunt stands on, for whatever shows one count: the second once it shows. */
export const currentLap = (c: ChristmasSave): HuntLap => (lapShows(c, 'nightmare') ? 'nightmare' : 'first')

/** The winter bosses of `beaten` a run of `difficulty` newly ticks on a lap. */
export const lapFresh = (c: ChristmasSave, lap: HuntLap, beaten: readonly EnemyId[], difficulty: Difficulty): EnemyId[] =>
  lapCounts(lap, difficulty) ? huntOf(beaten).filter((id) => !lapHunted(c, lap).includes(id)) : []

/**
 * Ticks a run's beaten winter bosses (`RunSummary.winterBosses`) off the Caça
 * da Nevasca: each one new to a lap the run counts for (`lapCounts`, by its
 * `difficulty`) pays that lap's presents (`lapPresents`) into what the save
 * earned, so a boss first beaten in a Nightmare run pays both. Safe to record
 * again: a boss already ticked pays nothing.
 */
export const recordBlizzardHunt = (c: ChristmasSave, beaten: readonly EnemyId[], difficulty: Difficulty): ChristmasSave => {
  const first = lapFresh(c, 'first', beaten, difficulty)
  const nightmare = lapFresh(c, 'nightmare', beaten, difficulty)
  if (first.length === 0 && nightmare.length === 0) return c
  return {
    ...c,
    presents: c.presents + first.length * lapPresents('first') + nightmare.length * lapPresents('nightmare'),
    hunted: huntOf([...c.hunted, ...first]),
    huntedNightmare: huntOf([...c.huntedNightmare, ...nightmare]),
  }
}

/** Whether every winter boss has been beaten (the first lap). */
export const blizzardHuntDone = (c: ChristmasSave) => lapDone(c, 'first')

/** What the Caça da Nevasca pays once every winter boss fell: the Caçador da Nevasca title and the Nevasca frame (`data/christmasLooks.ts`). */
export const BLIZZARD_REWARDS = [
  { kind: 'cosmetic', id: 'blizzardTitle' },
  { kind: 'style', style: { slot: 'frame', id: 'blizzard' } },
] as const satisfies readonly GiftContent[]

/** What its second lap pays once all ten fell in Nightmare runs: the Terror da Nevasca title and the Noite da Nevasca sky, the frame's pair on the Trainer Card. */
export const NIGHTMARE_REWARDS = [
  { kind: 'cosmetic', id: 'blizzardTerrorTitle' },
  { kind: 'style', style: { slot: 'background', id: 'blizzardNight' } },
] as const satisfies readonly GiftContent[]

/** A lap's rewards, in the order they're given. */
export const lapRewards = (lap: HuntLap): readonly GiftContent[] => (lap === 'nightmare' ? NIGHTMARE_REWARDS : BLIZZARD_REWARDS)

/**
 * The Mystery Gift id of a Caça da Nevasca reward (made by the game: the save
 * keeps it once applied, so each lands once, on any device): the first lap's
 * are `natal2026:blizzard<n>`, the second's `natal2026:blizzardNightmare<n>`.
 */
export const blizzardGiftId = (index: number, lap: HuntLap = 'first') => `natal2026:blizzard${lap === 'nightmare' ? 'Nightmare' : ''}${index}`

/** Whether a gift is one of the hunt's, either lap's, made by the game rather than listed by the API. */
export const isBlizzardGift = (id: string) => id.startsWith('natal2026:blizzard')

/** The lap a gift of the hunt's rewards belongs to, or null for any other gift. */
export const blizzardGiftLap = (id: string): HuntLap | null => (!isBlizzardGift(id) ? null : id.startsWith('natal2026:blizzardNightmare') ? 'nightmare' : 'first')

/** Every id the hunt gives and what it brought, for a save that finished a lap (none before): what the API vouches for (`gameGiftContents`). */
export const blizzardGiftList = (save: { christmas: ChristmasSave }): (Pick<Gift, 'id' | 'content'> & { lap: HuntLap })[] =>
  HUNT_LAPS.flatMap((lap) => (lapDone(save.christmas, lap) ? lapRewards(lap).map((content, i) => ({ id: blizzardGiftId(i, lap), content, lap })) : []))

/** The hunt's gifts waiting to be opened: a lap's rewards once every winter boss fell on it, each until the save applied it. */
export const blizzardGifts = (save: { christmas: ChristmasSave; gifts: readonly string[] }): Gift[] =>
  blizzardGiftList(save).flatMap(({ id, content, lap }) =>
    save.gifts.includes(id) ? [] : [{ id, content, reason: lap === 'nightmare' ? { kind: 'blizzardHunt', nightmare: true } : { kind: 'blizzardHunt' } } satisfies Gift],
  )

/**
 * Whether the Caça da Nevasca shows on `day`: from the day the event opens
 * through the grace after it. Nothing of the hunt (its sheet, its doors, its
 * toasts) shows before.
 */
export const blizzardHuntShows = (day: DayKey) => isWinterDay(day)

/** Whether the hunt can still be ticked off on `day`: an event day (after the event its bosses are gone). */
export const blizzardHuntOpen = (day: DayKey) => isChristmasDay(day)
