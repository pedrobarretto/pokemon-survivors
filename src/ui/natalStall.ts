import { REALM_ROOMS, type Point, type Shape, type Spot, type TownRoomId } from '../data/realmMap'
import { natalGamesWords } from '../i18n/natal/minigames'
import { natalGamesDay, stallGames } from '../realm/games/natalGames'
import { drawStallGround, stallLabelTop, stallPieces } from '../render/natalStall'
import { NATAL_STALL } from '../render/natalStallLayout'
import type { Piece } from '../render/plaza'

/**
 * Natal 2026's winter stall on the Poké Realm's screen (`ui/realm.ts` calls
 * here by a line each): whether it stands on the trail today, its spot, its
 * ground and its pieces. It's there on the days its games are
 * (`stallGames`: from the event's opening through the grace), decided as the Realm opens, never
 * around a trainer already walking; outside them everything here answers as
 * if it weren't there and the trail is what it always was.
 */

/** The stall's room. */
const ROOM: TownRoomId = 'trail'

/** The trail's spots with the stall's, while it stands; its spot is each player's own (never in the room's `spots`, so their indices stay). */
let spots: readonly Spot[] | null = null
let spot: Spot | null = null

/** Decides the stall for the Realm that's opening: the games it offers on the day the games play on. */
export const openStall = () => {
  const games = stallGames(natalGamesDay())
  spot = games.length > 0 ? { kind: 'cabinet', ...NATAL_STALL.spot, games } : null
  spots = spot ? [...REALM_ROOMS[ROOM].spots, spot] : null
}

/** The room's spots with the stall's, when it stands in it; else null. */
export const stallSpots = (room: string): readonly Spot[] | null => (room === ROOM ? spots : null)

/** What the stall's spot is called (it opens more than one game, so no game names it); null for any other spot. */
export const stallLabel = (s: Spot): string | null => (spot !== null && s === spot ? natalGamesWords().stall.label : null)

type Ground = { w: number; h: number; solid: readonly Shape[] }

const grounds = new WeakMap<Ground, Ground>()

/** `ground` with the stall standing on it, when it's the trail's and the stall is up: built once per ground, so the walker reads the same object every frame. */
export const stallGround = (room: string, ground: Ground): Ground => {
  if (room !== ROOM || !spot) return ground
  let with$ = grounds.get(ground)
  if (!with$) grounds.set(ground, (with$ = { ...ground, solid: [...ground.solid, ...NATAL_STALL.solids] }))
  return with$
}

const NONE: readonly Piece[] = []

/** The stall's standing pieces in `room` (the booth, its keeper), none when it isn't there. */
export const stallPiecesIn = (room: TownRoomId): readonly Piece[] => (room === ROOM && spot ? stallPieces() : NONE)

/** Paints what the stall lays on the ground of `room` (its shadow, its light at night). */
export const stallGroundIn = (ctx: CanvasRenderingContext2D, room: TownRoomId, camX: number, camY: number, time: number) => {
  if (room === ROOM && spot) drawStallGround(ctx, camX, camY, time)
}

/** Where the label over the spot at `at` floats when it's the stall's (world px, its bottom): over the booth's roof; else null. */
export const stallLabelAt = (room: TownRoomId, at: Point): number | null => (room === ROOM && spot && at.x === spot.at.x && at.y === spot.at.y ? stallLabelTop() : null)
