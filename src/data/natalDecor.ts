import { isWinterDay, snowDepth } from '../game/christmas'
import type { DayKey } from '../game/day'
import { CHRISTMAS } from './christmas'

/**
 * How long Natal 2026 is dressed up, apart from how long it lasts: the snow,
 * the decoration, the night's lights and the carols the game plays by itself
 * stay through `to`, the event's last day. What was promised to players goes
 * on through `CHRISTMAS.grace` (the chalet and its late presents, Delibird's
 * stall, the missions' and the goal's gifts), with only a few pieces left
 * standing by it (`isLeftoverDay`).
 *
 * Looks only, for the shell and the drawing: the rules keep asking
 * `isWinterDay`. It lives outside `CHRISTMAS` (which the simulation imports)
 * so moving it never changes the simulation's build, and co-op rooms opened
 * before a deploy go on.
 */
export const NATAL_DECOR = { to: '2026-12-28' } as const satisfies { to: string }

/** Whether the winter decoration is up on `day`: from the opening through `NATAL_DECOR.to`. */
export const isDecorDay = (day: DayKey) => isWinterDay(day) && day <= NATAL_DECOR.to

/** Whether `day` is past the decoration but still in the grace: only the pieces by the chalet, the presents and the stall stand. */
export const isLeftoverDay = (day: DayKey) => isWinterDay(day) && day > NATAL_DECOR.to && day <= CHRISTMAS.grace

/** How deep the snow is drawn on `day`, 0 to 1: `snowDepth` while the decoration is up, none after it. */
export const decorSnow = (day: DayKey) => (isDecorDay(day) ? snowDepth(day) : 0)
