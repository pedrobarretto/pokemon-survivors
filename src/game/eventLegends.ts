import { CHRISTMAS } from '../data/christmas'
import { HALLOWEEN } from '../data/halloween'
import { ENEMIES } from '../data/enemies'
import { EVENT_LEGENDS, legendEvent, type LegendEvent, type LegendId } from '../data/legends'
import type { DayKey } from './day'

/**
 * The event legends' calendars (`LegendUnlock.event`): the Brasília days each
 * one's rift comes in, and whether it's a `secret` until they start. Darkrai
 * was announced with the Noite das Bruxas; Kyurem is Natal's second wave, and
 * nothing of it shows (the partner select, the boards, the Pokédex, the staff
 * bot) before the second week opens. From then on it shows for good. Pure day
 * rules, shared with the API; the simulation never reads them (a run's rift
 * comes from the day the run was dealt, `eventRiftOf`).
 */
export const LEGEND_EVENTS = {
  halloween: { from: HALLOWEEN.from, to: HALLOWEEN.to, secret: false },
  christmas: { from: CHRISTMAS.phases.secondWeek, to: CHRISTMAS.to, secret: true },
} as const satisfies Record<LegendEvent, { from: DayKey; to: DayKey; secret: boolean }>

/** Where `day` stands to an event legend's days: before them, on one, or after. */
export const eventStanding = (event: LegendEvent, day: DayKey): 'before' | 'on' | 'after' => {
  const { from, to } = LEGEND_EVENTS[event]
  return day < from ? 'before' : day > to ? 'after' : 'on'
}

/** Whether an event legend may show on `day`: always, but a secret one before its first day. */
export const eventRevealed = (id: LegendId, day: DayKey) => {
  const event = legendEvent(id)
  return event === null || !LEGEND_EVENTS[event].secret || day >= LEGEND_EVENTS[event].from
}

/** The dex numbers still secret on `day` (an event legend's before its reveal): the Pokédex leaves their slots out until then. */
export const secretDex = (day: DayKey): ReadonlySet<number> => new Set(EVENT_LEGENDS.filter((id) => !eventRevealed(id, day)).map((id) => ENEMIES[id].dex))
