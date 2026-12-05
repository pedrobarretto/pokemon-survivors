import type { TownRoomId } from '../data/realmMap'
import type { BaseExterior } from '../data/secretBases'
import { nextSky, weatherAt, WEATHER, type Weather, type WinterSky } from '../realm/natalWeather'
import { realmWinter } from '../render/realmNatalArt'
import { bodiesHeld, pileAll, type Walker } from '../render/realmNatalBodies'
import { stepLife } from '../render/realmNatalLife'
import { nightLights, relight } from '../render/realmNatalNight'
import { winterAir } from '../render/realmNatalSky'
import { today } from './save'

/**
 * The winter's life on the Poké Realm's screen (`ui/realm.ts` calls
 * `lifeFrame` once a frame, by one line): what the hour's weather is, from
 * the missions' clock (`realm/natalWeather.ts`: the same sky for everyone),
 * and who walks the room, handed to the layers that live in every room
 * (`render/realmNatalLife.ts`). Outside Natal's winter it does nothing.
 */

/** What the dev console holds whatever the clock says (`ps.realmLife`); null follows the clock. */
const held: { sky: WinterSky | null; wind: number | null } = { sky: null, wind: null }

/** The clock's weather, read once a second (it eases over a minute and a half: a frame never tells the difference). */
let read: { at: number; weather: Weather } = { at: -1e9, weather: { sky: 'fine', fall: 1, wind: 0 } }

/** The weather now: the clock's, or what the dev console holds. */
const weatherNow = (clock: number): Weather => {
  if (clock - read.at >= 1 || clock < read.at) read = { at: clock, weather: weatherAt(today().getTime()) }
  const w = read.weather
  if (held.sky === null && held.wind === null) return w
  const sky = held.sky ?? w.sky
  return { sky, fall: held.sky ? WEATHER.fall[sky] : w.fall, wind: held.wind ?? (held.sky ? Math.sign(w.wind || 1) * WEATHER.wind[sky] : w.wind) }
}

/** The room last stepped, for the dev console. */
let roomNow: TownRoomId | null = null

/**
 * Steps the winter's life for this frame: `room` the town room on screen
 * (null in a base), `walkers` every trainer as the screen draws it now,
 * `chalet` whether the chalet stands on the plaza's lot, `exterior` the
 * player's own base entrance, `dt` the frame (s), `clock` the screen's own,
 * `w` × `h` the view (view px).
 */
export const lifeFrame = (room: TownRoomId | null, walkers: ReadonlyMap<number, Walker>, chalet: boolean, exterior: BaseExterior, dt: number, clock: number, w: number, h: number) => {
  roomNow = room
  if (!realmWinter.on) return
  stepLife({ room, walkers, weather: weatherNow(clock), chalet, exterior, w, h }, dt, clock)
}

/**
 * `ps.realmLife` (dev builds), in the Realm with its winter up
 * (`ps.natal('2026-12-14')`, `ps.realm('local')`): no argument prints the
 * hour's weather, when the sky next changes, the footprints and bodies
 * followed and how many lights the room's night has; `('sky', 'heavy')` holds
 * a sky (`'fine'`, `'clear'`; null back to the clock), `('wind', -0.8)` the
 * wind (-1 west to 1 east; null back), `('pile', 1)` puts a whole pile of
 * snow on every head in the room (0 shakes them off), `('lights')` lists the
 * room's night lights (the town's own and the fronts') and `('relight')`
 * bakes the night again. The night itself is `ps.realmNatal('night', true)`.
 */
export const realmLifeDev = (what?: 'sky' | 'wind' | 'pile' | 'lights' | 'relight' | 'reset', value?: WinterSky | number | null) => {
  if (what === 'sky') held.sky = value === 'clear' || value === 'fine' || value === 'heavy' ? value : null
  if (what === 'wind') held.wind = typeof value === 'number' ? Math.max(-1, Math.min(1, value)) : null
  if (what === 'pile') pileAll(typeof value === 'number' ? Math.max(0, Math.min(1, value)) : 1)
  if (what === 'reset') held.sky = held.wind = null
  if (what === 'relight') relight()
  if (what === 'lights') return roomNow ? nightLights(roomNow) : []
  const now = today().getTime()
  const next = nextSky(now)
  return { held: { ...held }, air: { ...winterAir }, clock: weatherAt(now), next: { sky: next.sky, inMinutes: Math.round((next.at - now) / 60_000) }, ...bodiesHeld(), lights: roomNow ? nightLights(roomNow).length : 0 }
}
