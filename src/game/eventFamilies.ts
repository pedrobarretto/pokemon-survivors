import { CHRISTMAS } from '../data/christmas'
import { HATCHLING_IDS, HATCHLINGS, type HatchlingId } from '../data/hatchlings'
import { WINTER_FAMILY_A_IDS } from '../data/winterFamiliesA'
import { WINTER_FAMILY_B_IDS } from '../data/winterFamiliesB'
import { WINTER_FAMILY_C_IDS } from '../data/winterFamiliesC'
import { WINTER_FAMILY_D_IDS } from '../data/winterFamiliesD'
import { isWinterDay } from './christmas'
import type { DayKey } from './day'

/**
 * Families that belong to an event: outside its days the game shows them
 * only to who has them, so before the event opens (and after its grace) the
 * partner select, the incubator's count and the Ranking's filter are what
 * they were. Shell rules over the day, never read by the simulation. A new
 * event batch is a line in `EVENT_FAMILIES`: `from` is the day the batch
 * comes out. A `secret` one is a surprise until then: before `from` no list,
 * Pokédex or page shows it or its species (`familySecret`), where the others
 * are only kept off the lists of families.
 */
/** Natal's families that came to stay (the cove's, `SAFARI_HABITATS.cove.only`). */
const SAFARI_STAYS: readonly HatchlingId[] = ['cubchoo', 'cetoddle', 'bergmite']

const EVENT_FAMILIES: readonly { ids: readonly HatchlingId[]; from: DayKey; locked: (day: DayKey) => boolean; secret?: true }[] = [
  // Natal 2026 (`data/winterFamiliesA.ts`, `data/winterFamiliesB.ts`): locked cards from the opening through the grace.
  { ids: [...WINTER_FAMILY_A_IDS, ...WINTER_FAMILY_B_IDS].filter((id) => !SAFARI_STAYS.includes(id)), from: CHRISTMAS.from, locked: isWinterDay },
  // Bonsly's line (`data/winterFamiliesD.ts`), the Ovo de Natal's like Stantler's: locked cards from the opening through the grace.
  { ids: WINTER_FAMILY_D_IDS, from: CHRISTMAS.from, locked: isWinterDay },
  // The Safári de Natal's three (`WINTER_VISITORS` in `data/safari.ts`) stay in the Zona Safári after it: locked cards from the opening on, for good.
  { ids: SAFARI_STAYS, from: CHRISTMAS.from, locked: (day) => day >= CHRISTMAS.from },
  // Iron Bundle (`data/winterFamiliesC.ts`), the Christmas Night's secret: nowhere before the night, then locked through the grace.
  { ids: WINTER_FAMILY_C_IDS, from: CHRISTMAS.phases.night.from, locked: (day) => day >= CHRISTMAS.phases.night.from && isWinterDay(day), secret: true },
]

const eventOf = (id: HatchlingId) => EVENT_FAMILIES.find((e) => e.ids.includes(id))

/** Whether a family shows where the families are listed on `day`: always once owned; an event's, locked, only on its days. */
export const familyShown = (id: HatchlingId, owned: boolean, day: DayKey) => owned || (eventOf(id)?.locked(day) ?? true)

/** Whether the Ranking lists a family on `day`: an event's from its opening on (its runs stay on the boards after it). */
export const familyRanked = (id: HatchlingId, day: DayKey) => day >= (eventOf(id)?.from ?? day)

/**
 * Whether a family is still a secret on `day`: a `secret` event family's
 * before the day it comes out. Until then the Pokédex (in game and on the
 * site, whose pages are built with the build's day) names neither it, its
 * species nor its move.
 */
export const familySecret = (id: HatchlingId, day: DayKey) => {
  const event = eventOf(id)
  return event?.secret === true && day < event.from
}

/**
 * The dex numbers still secret on `day`: every stage of a secret family not
 * out yet. The Pokédex leaves their slots out until then (`gameDex` in
 * `site/pokedex.ts`), whatever else would bring the species (a boss of it).
 */
export const secretFamilyDex = (day: DayKey): ReadonlySet<number> =>
  new Set(HATCHLING_IDS.filter((id) => familySecret(id, day)).flatMap((id) => HATCHLINGS[id].line.map((stage) => stage.dex)))
