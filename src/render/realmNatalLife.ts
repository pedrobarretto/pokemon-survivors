import type { TownRoomId } from '../data/realmMap'
import type { BaseExterior } from '../data/secretBases'
import { WEATHER, type Weather } from '../realm/natalWeather'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'
import { bodyPieces, drawBodyTracks, stepBodies, type Walker } from './realmNatalBodies'
import { drawNightLayer, halo, nightScene, nightUp } from './realmNatalNight'
import { drawGroundDrift, drawSnowGlints, drawSnowfall, stepAir } from './realmNatalSky'
import { drawSmoke } from './realmNatalSmoke'
import { snowMask } from './realmNatalSnowMask'
import { TOWN_LAYOUT } from './realmLayout'

/**
 * The life of the winter in the Poké Realm's town (Natal 2026): the layers
 * that run in every room, over whatever each room's own decoration puts in
 * it, and place nothing of their own. Footprints in the snow, breath in the
 * cold and snow gathering on whoever stands still
 * (`render/realmNatalBodies.ts`), smoke over the roofs
 * (`render/realmNatalSmoke.ts`), the weather of the hour
 * (`render/realmNatalSky.ts`, from `realm/natalWeather.ts`), the night with
 * every light's pool on the ground (`render/realmNatalNight.ts`) and the
 * staff's Christmas hats (`render/realmNatalStaff.ts`).
 *
 * The screen steps it once a frame (`stepLife`, from `ui/realmLife.ts`) and
 * the town's winter draws it in its own three passes (`render/realmNatal.ts`
 * calls `drawLifeGround` and `drawLifeOverhead`; the screen sorts
 * `lifePieces` among the walkers). With `realmWinter` off none of it runs.
 */

type Ctx = CanvasRenderingContext2D

/** What the screen shows this frame: who walks the room, and the view's size (view px). */
let walkers: ReadonlyMap<number, Walker> = new Map()
const view = { w: 0, h: 0 }

/** What the screen tells the winter's life each frame. */
export type LifeFrame = {
  room: TownRoomId | null
  walkers: ReadonlyMap<number, Walker>
  weather: Weather
  /** The chalet stands on the plaza's lot. */
  chalet: boolean
  /** The exterior the player's own base entrance wears. */
  exterior: BaseExterior
  w: number
  h: number
}

/** Steps the winter's life by a frame of `dt` seconds (`time`: the drawing clock, s). */
export const stepLife = (f: LifeFrame, dt: number, time: number) => {
  walkers = f.walkers
  view.w = f.w
  view.h = f.h
  nightScene.chalet = f.chalet
  nightScene.exterior = f.exterior
  // Under the Hora do Realm's Nevasca the snow settles on heads and fills footprints as a heavy one does, whatever the hour's sky.
  stepAir(f.weather.sky, realmWinter.blizzard ? Math.max(f.weather.fall, WEATHER.fall.heavy) : f.weather.fall, f.weather.wind, dt)
  stepBodies(f.room, f.walkers, dt, time)
}

const outdoors = (room: TownRoomId) => realmWinter.on && !TOWN_LAYOUT[room].indoor

/** Under everyone, over the snow: the footprints, the powder the wind drives and the snow's glints. */
export const drawLifeGround = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  if (!outdoors(room)) return
  drawBodyTracks(ctx, room, camX, camY, view.w, view.h, time)
  const mask = snowMask(room)
  if (mask) drawSnowGlints(ctx, mask, camX, camY, view.w, view.h, time, realmWinter.night)
}

/** Among the walkers, each just in front of whoever it belongs to: breath, the snow on a still head, a pile falling off. */
export const lifePieces = (room: TownRoomId, time: number): readonly Piece[] => (outdoors(room) ? bodyPieces(room, walkers, time) : NONE)

const NONE: readonly Piece[] = []

/** A walker's lantern light by night: how wide its pool is (px). */
const LANTERN = 22

/**
 * Over everyone, before the snow in the air. Outdoors: the powder driven
 * over the ground, the smoke over the roofs, then the night (`drawNightLayer`)
 * with a small pool of light round each walker; indoors only the night's warm
 * lamplight. Returns whether the night is up, with the context left adding
 * (`lighter`) for the caller's own blinking lights: the caller sets
 * `source-over` back.
 */
export const drawLifeOverhead = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, w: number, h: number, time: number) => {
  if (!realmWinter.on) return false
  if (outdoors(room)) {
    // The Nevasca blows its own gusts.
    if (!realmWinter.blizzard) drawGroundDrift(ctx, w, h, camX, camY, time)
    drawSmoke(ctx, room, camX, camY, time)
  }
  if (!nightUp(room) || !drawNightLayer(ctx, room, camX, camY, time)) return false
  if (!detail.lean && outdoors(room)) {
    const art = halo(LANTERN, '#ffd29a')
    for (const p of walkers.values()) {
      const x = Math.round(p.x - camX) - LANTERN
      const y = Math.round(p.y - camY) - (LANTERN >> 1) - 2
      if (x > w || y > h || x + LANTERN * 2 < 0 || y + LANTERN < 0) continue
      ctx.drawImage(art, x, y)
    }
  }
  return true
}

/** The snow in the air over the view, last of all: the hour's weather, thicker as the days go (the Nevasca draws its own in its place). */
export const drawLifeSnow = (ctx: Ctx, camX: number, camY: number, w: number, h: number, time: number) => drawSnowfall(ctx, w, h, camX, camY, time, 0.7 + realmWinter.depth * 0.9)
