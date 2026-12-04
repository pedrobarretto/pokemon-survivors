import { CHRISTMAS } from '../data/christmas'
import { HATCHLING_IDS, HATCHLINGS, type HatchlingId } from '../data/hatchlings'
import { WINTER_FAMILY_A_IDS } from '../data/winterFamiliesA'
import { WINTER_FAMILY_B_IDS } from '../data/winterFamiliesB'
import { WINTER_FAMILY_C_IDS } from '../data/winterFamiliesC'
import { isWinterDay } from './christmas'
import type { DayKey } from './day'

/**
 * Families that belong to an event: outside its days the game shows them
 * only to who has them, so before the event opens (and after its grace) the
 * partner select, the incubator's count and the Ranking's filter are what
 * they were. Shell rules over the day, never read by the simulation. A new
 * event batch is a line in `EVENT_FAMILIES`: `from` is the day the batch
 * comes out (a secret one's is later than its event's opening, and until
 * then no list, Pokédex or page shows it: `familyRevealed`).
 */
const EVENT_FAMILIES: readonly { ids: readonly HatchlingId[]; from: DayKey; locked: (day: DayKey) => boolean }[] = [
  // Natal 2026 (`data/winterFamiliesA.ts`, `data/winterFamiliesB.ts`): locked cards from the opening through the grace.
  { ids: [...WINTER_FAMILY_A_IDS, ...WINTER_FAMILY_B_IDS], from: CHRISTMAS.from, locked: isWinterDay },
  // Iron Bundle (`data/winterFamiliesC.ts`), the Christmas Night's secret: nowhere before the night, then locked through the grace.
  { ids: WINTER_FAMILY_C_IDS, from: CHRISTMAS.phases.night.from, locked: (day) => day >= CHRISTMAS.phases.night.from && isWinterDay(day) },
]

const eventOf = (id: HatchlingId) => EVENT_FAMILIES.find((e) => e.ids.includes(id))

/** Whether a family shows where the families are listed on `day`: always once owned; an event's, locked, only on its days. */
export const familyShown = (id: HatchlingId, owned: boolean, day: DayKey) => owned || (eventOf(id)?.locked(day) ?? true)

/**
 * Whether a family is out in the open on `day`: an event's from the day it
 * comes out on. Before it, the Pokédex (in game and on the site, whose pages
 * are built with the build's day) leaves its species out, so a secret family
 * gives nothing away.
 */
export const familyRevealed = (id: HatchlingId, day: DayKey) => day >= (eventOf(id)?.from ?? day)

/**
 * The dex numbers still secret on `day`: every stage of an event family not
 * out yet. The Pokédex leaves their slots out until then (`gameDex` in
 * `site/pokedex.ts`), whatever else would bring the species (a boss of it).
 */
export const secretFamilyDex = (day: DayKey): ReadonlySet<number> =>
  new Set(HATCHLING_IDS.filter((id) => !familyRevealed(id, day)).flatMap((id) => HATCHLINGS[id].line.map((stage) => stage.dex)))

/** Whether the Ranking lists a family on `day`: an event's from its opening on (its runs stay on the boards after it). */
export const familyRanked = familyRevealed
