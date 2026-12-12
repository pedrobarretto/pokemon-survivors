import type { Spot } from '../data/realmMap'
import { rinkWords } from '../i18n/natal/pista'
import { walk, type Ground, type Walker } from '../realm/interp'
import { createGlide, RINK, stride } from '../realm/rink'
import { drawPierGround } from '../render/realmNatalPier'
import { drawRinkUnder, hurryRink, mirrored, rinkState, skatingView, stepRink } from '../render/realmNatalRink'
import { drawTrainer, type TrainerView } from '../render/realmScene'

/**
 * Natal 2026's pier on the Poké Realm's screen (`ui/realm.ts` calls here by
 * a line each): the lagoon is a skating rink while the town's winter is up.
 * Whether it is follows the Realm as it opened (`openPier`, like the
 * decoration's ground: never around a trainer already walking); outside the
 * winter everything here answers as if it weren't there, and the pier is
 * what it always was. The rules are `realm/rink.ts`, the drawing
 * `render/realmNatalRink.ts` and `render/realmNatalPier.ts`.
 */

let up = false
/** The player's own trainer's glide on the ice. */
const glide = createGlide()
/** The screen's clock at the last frame, for the dev console. */
let lastClock = 0

/** Decides the rink for the Realm that's opening: `winter`, whether Natal's winter stands in the town. */
export const openPier = (winter: boolean) => {
  up = winter
  Object.assign(glide, createGlide())
}

const here = (room: string | null) => up && room === RINK.room

/** The player's own trainer's step, in `walk`'s place: on the rink's ice it skates. */
export const pierStride = (room: string | null, w: Walker, move: { x: number; y: number }, dt: number, ground: Ground) => (here(room) ? stride(w, move, dt, ground, glide) : walk(w, move, dt, ground))

/**
 * The pier's frame, under everyone: the rink steps (who cut which lines),
 * then the pier's shadows and what lies on the ice are drawn. `views`: the
 * room's trainers as the screen draws them this frame.
 */
export const pierUnder = (ctx: CanvasRenderingContext2D, room: string | null, views: readonly TrainerView[], camX: number, camY: number, clock: number) => {
  if (!here(room)) return
  lastClock = clock
  stepRink(views, clock)
  drawPierGround(ctx, camX, camY)
  drawRinkUnder(ctx, views, camX, camY, clock, (v) => mirrored(ctx, Math.round(v.y - camY), () => drawTrainer(ctx, v, camX, camY, clock)))
}

/** A trainer as it's drawn in `room`: skating when it's on the rink's ice. */
export const pierView = <T extends TrainerView>(room: string | null, v: T, clock: number): T => (here(room) ? skatingView(v, clock) : v)

/** What the lagoon's spot is called while it's a rink; null for any other spot, and outside the winter. */
export const rinkLabel = (s: Spot): string | null => (up && s.kind === 'pool' ? rinkWords().label : null)

/** What the lagoon's spot says while it's a rink; null outside the winter. */
export const rinkToast = (): string | null => (up ? rinkWords().toast : null)

/**
 * `ps.rink` (dev builds), on the pier with the winter up (`ps.natal('2026-12-14')`,
 * `ps.realm('local')`, `ps.realm('room', 'pier')`): `('smooth')` brings the
 * smoother out now (the skaters leave first), `('fall')` makes the clumsy
 * skater fall in a second, and no argument prints the rink (its clock, the
 * cast, the player's glide).
 */
export const rinkDev = (what?: 'smooth' | 'fall') => {
  if (what) hurryRink(what, lastClock)
  return { up, glide: { ...glide }, ...rinkState(lastClock) }
}
