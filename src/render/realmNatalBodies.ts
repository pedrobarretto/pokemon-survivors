import type { Look } from '../data/cosmetics'
import type { TownRoomId } from '../data/realmMap'
import type { Dir8 } from '../engine/math'
import { canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { isPerchAct, type RealmAct } from '../net/realm'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'
import { NATAL_LAYOUT } from './realmNatalLayout'
import { snowAt, snowMask } from './realmNatalSnowMask'
import { winterAir } from './realmNatalSky'
import { staffHat } from './realmNatalStaff'
import { clearTracks, createTracks, drawTracks, stepTracks, TRACKS, tracksHeld, type Gait, type Paw } from './realmNatalTracks'
import { GROVE_HOST, TOWN_LAYOUT, type Host } from './realmLayout'
import { sinkOf } from './realmScene'
import { loadedSprites, placeFrame, type FramePlace, type SpeciesSprites } from './sprites'
import { headSeat } from './wearables'

/**
 * Everyone out in the Poké Realm's cold (Natal 2026): each trainer and each
 * of the town's Pokémon standing outdoors, as the winter touches them. A
 * walker leaves footprints in the snow (`render/realmNatalTracks.ts`);
 * standing, its breath shows in the cold, and while snow falls a little pile
 * of it gathers on its head, which drops off in a puff the moment it walks.
 * The other trainers' are worked out from where the screen draws them (the
 * interpolation's answer), so every screen tells its own, alike.
 *
 * Indoors, in a base and outside the winter nothing here runs.
 */

type Ctx = CanvasRenderingContext2D

/** Someone the screen draws this frame: its id on the screen, where it stands and what it is. */
export type Walker = { x: number; y: number; facing: Dir8; moving: boolean; dex: number; shiny: boolean; look: Look; act?: RealmAct | null }

export const BODIES = {
  /** Seconds of a fine snow until a pile sits whole on a still head; it shows from `shows` of that. */
  pile: 34,
  shows: 0.55,
  /** Seconds standing before the snow starts to settle. */
  settle: 4,
  /** A breath every this many seconds, showing for `puff` of them, once someone stood `still` seconds. */
  breath: 3.6,
  puff: 1.15,
  still: 1.2,
  /** How long a fallen pile's snow takes to drop (s). */
  drop: 0.55,
} as const

type Body = {
  gait: Gait
  x: number
  y: number
  /** Seconds standing where it is. */
  still: number
  /** The snow gathered on its head, 0 to 1. */
  pile: number
  /** When its pile last fell (the drawing clock, s), from where (world px) and how much of one. */
  fell: number
  fellAt: { x: number; y: number; ground: number }
  fellSize: number
  /** The frame it was last seen on: who left the room is forgotten. */
  seen: number
}

/**
 * Pokémon of the town that walk about outdoors on their own (a front that
 * moves one puts it here each frame, under an id of its own below -2000, and
 * takes it out when it goes): they leave footprints and breathe like anyone.
 * Nothing walks the town on its own yet.
 */
export const townWalkers = new Map<number, Walker>()

const bodies = new Map<number, Body>()
const tracks = createTracks()
let roomNow: TownRoomId | null = null
let frame = 0
/** The town's standing Pokémon take ids below the trainers'. */
const FIGURE_ID = -1000

/** Species that float over the ground: no footprints behind them. */
const FLOATS: ReadonlySet<number> = new Set([41, 42, 81, 82, 92, 93, 109, 110, 137, 200, 201, 233, 329, 330, 343, 344, 355, 358, 425, 426, 429, 433, 436, 437, 442, 462, 474, 479, 562, 577, 578, 579, 592, 593, 607, 608, 609, 615, 708, 710, 711, 774, 778])

const pawOf = (s: SpeciesSprites): Paw => (s.bodyW < 15 ? 0 : s.bodyW < 27 ? 1 : 2)

const place: FramePlace = { anim: 'Idle', fw: 0, fh: 0, frames: 0, frame: 0, dx: 0, dy: 0 }

/**
 * Where a standing body's head is on screen (its feet at screen `x`, `y`):
 * the top of its skull from the wearables' head rig when the species has
 * one, else a guess from its body. `time` the clock its idle plays on.
 */
const headOf = (s: SpeciesSprites, facing: Dir8, time: number, x: number, y: number) => {
  const seat = headSeat(s, 'Idle', facing, time)
  if (seat && placeFrame(s, 'Idle', time, x, y, 1, true, place)) return { x: place.dx + Math.round(seat.x), y: place.dy + Math.round(seat.y), w: Math.round(seat.w), eyes: seat.eyes === null ? null : place.dy + Math.round(seat.eyes), rigged: true }
  return { x, y: y - s.bodyH + 2, w: Math.round(s.bodyW * 0.5), eyes: null, rigged: false }
}

/* ---------------- The frame's step ---------------- */

/**
 * Steps the room's bodies by a frame: `walkers` are the trainers the screen
 * draws now, by id. Outdoors under the winter only; anywhere else everything
 * is let go of.
 */
export const stepBodies = (room: TownRoomId | null, walkers: ReadonlyMap<number, Walker>, dt: number, time: number) => {
  const out = room !== null && realmWinter.on && !TOWN_LAYOUT[room].indoor
  if (room !== roomNow || !out) {
    roomNow = out ? room : null
    bodies.clear()
    clearTracks(tracks)
    if (!out) return
  }
  frame++
  const mask = snowMask(room!)
  const deep = realmWinter.depth >= TRACKS.puffFrom
  const lands = (x: number, y: number) => mask !== null && snowAt(mask, x, y)
  const step = (id: number, w: Walker, standing: boolean) => {
    let b = bodies.get(id)
    if (!b) {
      // Whoever was already standing there when the screen arrived has stood in the snow a while.
      const start = standing && winterAir.fall > 0.02 ? 0.5 + hash2(id, 3, 1311) * 0.5 : 0
      bodies.set(id, (b = { gait: { x: w.x, y: w.y, left: false }, x: w.x, y: w.y, still: standing ? 60 : 0, pile: start, fell: -1e9, fellAt: { x: 0, y: 0, ground: 0 }, fellSize: 0, seen: frame }))
    }
    b.seen = frame
    const moved = Math.hypot(w.x - b.x, w.y - b.y)
    b.x = w.x
    b.y = w.y
    if (moved > 0.05) {
      if (b.pile >= BODIES.shows) {
        const s = loadedSprites(w.dex, w.shiny)
        b.fell = time
        b.fellSize = b.pile
        b.fellAt = { x: w.x, y: w.y - (s ? s.bodyH - 3 : 16), ground: w.y }
      }
      b.pile = 0
      b.still = 0
      const s = loadedSprites(w.dex, w.shiny)
      if (s && !FLOATS.has(w.dex)) stepTracks(tracks, b.gait, w.x, w.y, pawOf(s), deep, time, lands)
      return
    }
    b.still += dt
    if (b.still > BODIES.settle) b.pile = Math.min(1, b.pile + (dt * winterAir.fall) / BODIES.pile)
  }
  for (const [id, w] of walkers) step(id, w, false)
  for (const [id, w] of townWalkers) step(id, w, false)
  for (const [i, f] of figuresOf(room!).entries()) step(FIGURE_ID - i, f, true)
  for (const [id, b] of bodies) if (b.seen !== frame) bodies.delete(id)
}

/** The town's Pokémon standing in a room, as walkers that never walk: its hosts and figures, and the winter's own (but one buried in the snow, and the grove's host, which its own front dresses). */
const figureLists = new Map<TownRoomId, readonly (Walker & { host: Host })[]>()
const figuresOf = (room: TownRoomId) => {
  let list = figureLists.get(room)
  if (!list) {
    const hosts: readonly (Host & { buried?: true })[] = [...(TOWN_LAYOUT[room].hosts ?? []), ...(TOWN_LAYOUT[room].figures ?? []), ...NATAL_LAYOUT[room].figures]
    list = hosts.filter((h) => !h.buried && h !== GROVE_HOST).map((h) => ({ x: h.x, y: h.y, facing: h.facing, moving: false, dex: h.dex, shiny: false, look: staffHat(h) ? { head: staffHat(h)! } : {}, host: h }))
    figureLists.set(room, list)
  }
  return list
}

/* ---------------- Under everyone ---------------- */

/** Draws the room's footprints, under everyone. */
export const drawBodyTracks = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, w: number, h: number, time: number) => {
  if (room !== roomNow) return
  // A heavy snow fills a print in half the time; a clear sky keeps it half as long again.
  drawTracks(ctx, tracks, Math.round(camX), Math.round(camY), w, h, time, 0.65 + winterAir.fall * 0.35)
}

/* ---------------- Among the walkers ---------------- */

/** The pile on a head, small to whole: 1 its lit top, 2 the snow, 3 its shade. */
const PILES = [
  ['.11.', '1223'],
  ['..11..', '.1221.', '122223'],
  ['..111..', '.12221.', '1222223', '.33333.'],
] as const
const PILE_INK: Record<string, string> = { 1: '#ffffff', 2: '#f2f6fc', 3: '#c6d5ea' }
const pileArt = canvasCache<number, HTMLCanvasElement>()
const pile = (size: number) => {
  let c = pileArt.get(size)
  if (!c) {
    const rows = PILES[size]!
    c = createCanvas(rows[0]!.length, rows.length)
    const g = context2d(c)
    rows.forEach((row, y) => [...row].forEach((ch, x) => PILE_INK[ch] && ((g.fillStyle = PILE_INK[ch]!), g.fillRect(x, y, 1, 1))))
    pileArt.set(size, c)
  }
  return c
}

/** Each facing's step (0 down, clockwise as seen from above). */
const STEPS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]] as const

/** A breath as it leaves, swells and thins: 1 the mist, 2 its shade (it has to read over the snow too). */
const BREATHS = [
  ['11', '22'],
  ['.11.', '1111', '.22.'],
  ['.111.', '11111', '.1122'],
  ['.1.1.', '1.1.1', '.2.2.'],
] as const
const BREATH_INK: Record<string, string> = { 1: '#ffffff', 2: '#c2d0e6' }
const breathArt = canvasCache<number, HTMLCanvasElement>()
const breath = (step: number) => {
  let c = breathArt.get(step)
  if (!c) {
    const rows = BREATHS[step]!
    c = createCanvas(rows[0]!.length, rows.length)
    const g = context2d(c)
    rows.forEach((row, y) => [...row].forEach((ch, x) => BREATH_INK[ch] && ((g.fillStyle = BREATH_INK[ch]!), g.fillRect(x, y, 1, 1))))
    breathArt.set(step, c)
  }
  return c
}

/** How far a body's breath is through its puff at `time` (under 1 while it shows): each on its own beat. */
const breathOf = (id: number, time: number) => ((time + hash2(id, 1, 1312) * BODIES.breath) % BODIES.breath) / BODIES.puff

const drawBreath = (ctx: Ctx, head: ReturnType<typeof headOf>, facing: Dir8, id: number, time: number) => {
  const k = breathOf(id, time)
  if (k >= 1) return
  const [fx, fy] = STEPS[facing]
  // Out of the mouth: under the eyes, on the side it faces (over the head's far side when it looks away).
  const mouthY = (head.eyes ?? head.y + Math.max(4, Math.round(head.w * 0.5))) + 3
  const x0 = head.x + fx * (Math.round(head.w / 2) + 2)
  const y0 = fy < 0 ? head.y + 1 : mouthY
  // It drifts out the way the head faces (with the wind, facing the camera or away), and up as it thins.
  const out = 1 + k * 7
  const art = breath(k < 0.2 ? 0 : k < 0.5 ? 1 : k < 0.8 ? 2 : 3)
  ctx.globalAlpha = k < 0.8 ? 0.9 : 0.6
  const x = x0 + (fx === 0 ? (winterAir.wind < 0 ? -1 : 1) * (2 + k * 4) : fx * out)
  const y = y0 + (fy > 0 ? 2 : 0) - k * k * 6
  ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height / 2))
  ctx.globalAlpha = 1
}

/** A pile's snow dropping off a head that just moved: specks falling to the ground it stood on. */
const drawFall = (ctx: Ctx, b: Body, camX: number, camY: number, time: number) => {
  const k = (time - b.fell) / BODIES.drop
  if (k < 0 || k >= 1) return
  const n = b.fellSize > 0.85 ? 9 : 6
  const x0 = b.fellAt.x - camX
  const y0 = b.fellAt.y - camY
  const ground = b.fellAt.ground - camY
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < n; i++) {
    const out = (hash2(i, 1, 1313) - 0.5) * 16 * k
    const drop = (hash2(i, 2, 1313) * 0.4 + 0.6) * k * k * (ground - y0 + 4) - Math.sin(k * Math.PI) * 3
    const y = Math.min(ground + 1, y0 + drop)
    const size = i % 3 === 0 ? 2 : 1
    ctx.fillRect(Math.round(x0 + out), Math.round(y), size, size)
  }
}

const NONE: readonly Piece[] = []

/**
 * What the cold adds over each body of `room`, as pieces sorted just in
 * front of whoever they belong to: the breath, the pile on the head and the
 * snow falling off it. `walkers` as `stepBodies` took them this frame.
 */
export const bodyPieces = (room: TownRoomId, walkers: ReadonlyMap<number, Walker>, time: number): readonly Piece[] => {
  if (room !== roomNow) return NONE
  const out: Piece[] = []
  const add = (id: number, w: Walker) => {
    const b = bodies.get(id)
    if (!b) return
    const falling = time - b.fell < BODIES.drop
    // Only while a breath is in the air: most of the time a standing body adds nothing to the frame.
    const breathing = !detail.lean && b.still > BODIES.still && w.act !== 'lie' && w.act !== 'soak' && breathOf(id, time) < 1
    const piled = b.pile >= BODIES.shows && w.look.head === undefined
    if (!falling && !breathing && !piled) return
    out.push({
      y: w.y + 0.3,
      draw: (ctx, camX, camY) => {
        if (falling) drawFall(ctx, b, camX, camY, time)
        if (!breathing && !piled) return
        const s = loadedSprites(w.dex, w.shiny)
        if (!s) return
        const sink = isPerchAct(w.act) ? sinkOf({ ...w, emote: null }) : 0
        const head = headOf(s, w.facing, time, Math.round(w.x - camX), Math.round(w.y - camY) + sink)
        if (piled) {
          // Never wider than the skull it lies on.
          const size = Math.min(b.pile >= 0.95 ? 2 : b.pile >= 0.75 ? 1 : 0, head.w >= 8 ? 2 : head.w >= 6 ? 1 : 0)
          const art = pile(size)
          ctx.drawImage(art, head.x - (art.width >> 1), head.y - art.height + (head.rigged ? 2 : 1))
        }
        if (breathing) drawBreath(ctx, head, w.facing, id, time)
      },
    })
  }
  for (const [id, w] of walkers) add(id, w)
  for (const [id, w] of townWalkers) add(id, w)
  for (const [i, f] of figuresOf(room).entries()) add(FIGURE_ID - i, f)
  return out
}

/** The snow gathered on a body's head (0 to 1), by the id the screen gave it; 0 for nobody. */
export const pileOf = (id: number) => bodies.get(id)?.pile ?? 0

/** Dev: how many footprints lie in the room and how many bodies it follows. */
export const bodiesHeld = () => ({ prints: tracksHeld(tracks), bodies: bodies.size, room: roomNow })

/** Dev: every body in the room has stood long enough for a whole pile (`pile` 1), or shakes it off (0). */
export const pileAll = (amount: number) => {
  for (const b of bodies.values()) {
    b.pile = amount
    b.still = amount > 0 ? 60 : 0
  }
}
