import { REALM_ROOMS, type Point, type TownRoomId } from '../data/realmMap'
import { hash2 } from '../engine/rng'
import type { Piece } from './plaza'
import { detail, safeShare } from './quality'
import { CORNER_BOARD } from './realmArt'
import { realmWinter } from './realmNatalArt'
import {
  adventWreath,
  candle,
  coalLump,
  FIRE,
  heap,
  heart,
  holly,
  loadRoomPictures,
  mistletoe,
  neon,
  NEON_SIGNS,
  note,
  paperFlake,
  picture,
  pool,
  runner,
  smallHat,
  stand,
  stocking,
  swag,
  swagY,
  tinsel,
  track,
  TRAIN_CARS,
  treeLights,
  wire,
  WREATH_WICKS,
  type RoomPicture,
  type TinselColor,
} from './realmNatalRoomsArt'
import { ARCADE_NATAL as A, CAFE_NATAL as C, CORNER_NATAL as R, TRAIN_TRACK, type Gift } from './realmNatalRoomsLayout'
import { TOWN_LAYOUT } from './realmLayout'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'

/**
 * Natal 2026 inside the Poké Realm's three rooms (`render/realmNatal.ts`
 * calls here by a line per layer): the café's cozy Christmas, the arcade's
 * party and Team Rocket's at the Game Corner. Where each piece stands is
 * `render/realmNatalRoomsLayout.ts`; its art, `render/realmNatalRoomsArt.ts`.
 *
 * Three layers, like the town's own: `drawRoomGround` under everyone (rugs,
 * rails, the walls' dress, shadows, the light a fire throws on the floor),
 * `roomPieces` sorted by their feet among the walkers, and `drawRoomOverhead`
 * over them (what hangs from the ceiling, and the device's night). Everything
 * that moves is a function of the clock; what doesn't is painted once and
 * kept. Reads `realmWinter` like the rest of the town's winter: a lean frame
 * sheds twinkles, steam and half of what floats.
 *
 * The rooms' lights are `cafeLights`, `arcadeLights` and `gameCornerLights`
 * (world px, a halo's radius, a color as `r,g,b`): what the night adds back.
 */

type Ctx = CanvasRenderingContext2D

/** A source of light: where it is, how far its halo reaches and its color (`r,g,b`). */
export type RoomLight = { x: number; y: number; r: number; color: string }

/** The three rooms dressed here. */
type Indoors = 'cafe' | 'arcade' | 'gameCorner'
const isIndoors = (room: TownRoomId): room is Indoors => room === 'cafe' || room === 'arcade' || room === 'gameCorner'

/** Whether the lights are at their brightest: by night, and all the Christmas Night long. */
const lit = () => realmWinter.night || realmWinter.eve

/** The screen's clock at the last ground drawn, for what sorts itself by where it is now (the train). */
let now = 0

/** Starts the rooms' art loading (with the rest of the winter's). */
export const loadRoomArt = () => {
  loadRoomPictures()
  for (const dex of [C.pet.dex, R.guard.dex, ...C.choir.map((c) => c.dex)]) void loadSpecies(dex).catch(() => {})
}

/* ---------------- Bulbs ---------------- */

const BULBS = [
  { lit: '#ff5a4a', rest: '#b8303a', glow: '255,90,74' },
  { lit: '#ffd84a', rest: '#c8962a', glow: '255,216,74' },
  { lit: '#5fe07a', rest: '#2a9a4c', glow: '95,224,122' },
  { lit: '#5ab4ff', rest: '#3468c8', glow: '90,180,255' },
] as const
const RED = BULBS[0]
const GREEN = BULBS[2]
const WARM_BULB = { lit: '#fff0b0', rest: '#c8a050', glow: '255,220,150' } as const

type Bulb = { lit: string; rest: string; glow: string }

/** A bulb two px wide hanging at (x, y): lit with a white glint, or resting. */
const bulb = (ctx: Ctx, x: number, y: number, color: Bulb, on: boolean, tall = 3) => {
  ctx.fillStyle = on ? color.lit : color.rest
  ctx.fillRect(x, y, 2, tall)
  if (on) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x, y, 1, 1)
  }
}

/** Whether bulb `i` of a string shines now: most of them by night, chasing; by day a few at a time. */
const shines = (i: number, time: number, pace = 2.2) => {
  const beat = Math.floor(time * pace)
  return lit() ? detail.lean || (i + beat) % 3 !== 0 : (i * 5 + beat) % 4 === 0
}

/** A candle's flame at (x, y) (its foot): two px that lean and stretch, brighter by night. */
const flame = (ctx: Ctx, x: number, y: number, time: number, seed: number) => {
  const k = Math.floor(time * 7 + seed * 3.7) % 4
  ctx.fillStyle = '#ff9a30'
  ctx.fillRect(x, y - 2, 1, 2)
  ctx.fillStyle = '#fff0a0'
  ctx.fillRect(x + (k === 1 ? 1 : k === 3 ? -1 : 0), y - (k === 2 ? 4 : 3), 1, k === 2 ? 2 : 1)
}

/** Steam rising from a cup at (x, y): three puffs that drift up and thin out. */
const steam = (ctx: Ctx, x: number, y: number, time: number, seed: number) => {
  if (detail.lean) return
  for (let k = 0; k < 3; k++) {
    const age = (time * 0.55 + k / 3 + seed * 0.37) % 1
    ctx.fillStyle = `rgba(255,255,255,${(0.55 * (1 - age)).toFixed(2)})`
    ctx.fillRect(Math.round(x + Math.sin(age * 5 + k * 2 + seed) * 1.6), Math.round(y - age * 9), age < 0.5 ? 2 : 1, age < 0.3 ? 2 : 1)
  }
}

/* ---------------- Trees ---------------- */

/**
 * A tree standing at (x, y): its picture, its painted lights blinking (a
 * glint on each in turn, read from its pixels) and its topper twinkling.
 */
const drawTree = (ctx: Ctx, key: RoomPicture, x: number, y: number, time: number, seed: number) => {
  const art = picture(key)
  if (!art) return
  const left = Math.round(x - art.width / 2)
  const top = Math.round(y - art.height)
  ctx.drawImage(art, left, top)
  if (detail.lean) return
  const beat = Math.floor(time * 3)
  for (const [i, p] of treeLights(key).entries()) {
    const on = lit() ? hash2(i + seed, beat, 1251) < 0.5 : hash2(i + seed, Math.floor(time * 1.5), 1251) < 0.2
    if (!on) continue
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(left + p.x, top + p.y, 1, 1)
    if (lit()) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.fillRect(left + p.x - 1, top + p.y, 3, 1)
      ctx.fillRect(left + p.x, top + p.y - 1, 1, 3)
    }
  }
  // The topper: four rays that come and go.
  const ray = (time * 0.8 + seed) % 2.4
  if (ray < 0.5) {
    const cx = Math.round(x)
    const cy = top + 5
    const long = ray < 0.15 || ray > 0.35 ? 3 : 5
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.fillRect(cx - long, cy, long * 2 + 1, 1)
    ctx.fillRect(cx, cy - long, 1, long * 2 + 1)
  }
}

/* ---------------- Presents ---------------- */

/** The presents of a pile that are out today. */
const out = (gifts: readonly Gift[]) => gifts.filter((g) => (g.eve ? realmWinter.eve : (g.from ?? 0) <= realmWinter.day))

/** Draws a pile of presents: the ones out today, as one picture. */
const drawPile = (ctx: Ctx, key: string, gifts: readonly Gift[], camX: number, camY: number) => {
  const shown = out(gifts)
  if (shown.length === 0) return
  const art = heap(`${key}:${realmWinter.eve}`, shown)
  ctx.drawImage(art, art.at.x - Math.round(camX), art.at.y - Math.round(camY))
}

/** A pile of presents as a piece sorted at its front row's feet; `shine`: something in it glints now and then. */
const pile = (key: string, gifts: readonly Gift[], shine = 0): Piece => ({
  y: Math.max(...gifts.map((g) => g.y)),
  draw: (ctx, camX, camY, time) => {
    drawPile(ctx, key, gifts, camX, camY)
    if (shine) glints(ctx, gifts, camX, camY, time, shine)
  },
})

/** A glint on a pile now and then: something in it shines. */
const glints = (ctx: Ctx, gifts: readonly Gift[], camX: number, camY: number, time: number, seed: number) => {
  if (detail.lean) return
  const shown = out(gifts)
  const beat = Math.floor(time * 2.5)
  const g = shown[Math.floor(hash2(beat, seed, 1252) * shown.length)]
  if (!g || hash2(beat, seed, 1253) > 0.6) return
  const x = Math.round(g.x - camX + (hash2(beat, 3, 1252) - 0.5) * 8)
  const y = Math.round(g.y - camY - 6 - hash2(beat, 4, 1252) * 8)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x - 1, y, 3, 1)
  ctx.fillRect(x, y - 1, 1, 3)
}

/* ---------------- The café ---------------- */

/** The counter's front: where its garland hangs (world px) and how its swags run. */
const COUNTER = { x: 114, y: 84, w: 172, span: 43, sag: 4 } as const
const COUNTER_SOCKS = ['red', 'green', 'white', 'gold', 'red'] as const

/** The cups on the counter and the side tables that steam (world px, the cup's rim). */
const CUPS: readonly Point[] = [
  { x: 123, y: 66 },
  { x: 231, y: 65 },
  { x: 69, y: 164 },
  { x: 329, y: 164 },
]

/** The café's windows (their middles, as `TOWN_LAYOUT.cafe`'s wall has them): 36 px wide from y 12 to 38. */
const WINDOWS = [60, 340] as const

/** A window's dress on the wall: a swag of pine over it and bulbs down its sides and along its sill. */
const drawWindowDress = (ctx: Ctx, wx: number, camX: number, camY: number, time: number, n: number) => {
  const left = wx - 18 - camX
  const top = 12 - camY
  ctx.drawImage(swag(44, 44, 4, 'pine'), left - 4, top - 7)
  // Bulbs down both sides and along the bottom of the frame.
  const path: Point[] = []
  for (let y = 2; y <= 26; y += 6) path.push({ x: -3, y })
  for (let x = 2; x <= 32; x += 6) path.push({ x, y: 28 })
  for (let y = 26; y >= 2; y -= 6) path.push({ x: 37, y })
  ctx.fillStyle = '#174428'
  ctx.fillRect(left - 3, top, 1, 29)
  ctx.fillRect(left + 38, top, 1, 29)
  for (const [i, p] of path.entries()) bulb(ctx, left + p.x, top + p.y, BULBS[(i + n) % BULBS.length]!, shines(i + n * 3, time), 2)
  // A candle on the sill, lit once it's dark out.
  const cx = left + 17
  ctx.fillStyle = '#4a3010'
  ctx.fillRect(cx - 1, top + 22, 4, 1)
  ctx.fillStyle = '#fff4e0'
  ctx.fillRect(cx, top + 18, 2, 4)
  if (lit()) flame(ctx, cx, top + 18, time, n)
}

/** The fog on a window's lower panes, a heart drawn in it with a finger. */
const drawFog = (ctx: Ctx, wx: number, camX: number, camY: number, n: number) => {
  const left = wx - 18 - camX
  const top = 12 - camY
  ctx.fillStyle = 'rgba(255,255,255,0.28)'
  ctx.fillRect(left + 2, top + 13, 15, 9)
  ctx.fillRect(left + 19, top + 13, 15, 9)
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  ctx.fillRect(left + 2, top + 9, 15, 4)
  ctx.fillRect(left + 19, top + 9, 15, 4)
  // Wiped clear by a finger: a heart on one window, a smile on the other.
  ctx.fillStyle = realmWinter.night ? 'rgba(30,42,90,0.75)' : 'rgba(120,180,230,0.7)'
  const marks = n === 0 ? [[1, 0], [3, 0], [0, 1], [2, 1], [4, 1], [1, 2], [3, 2], [2, 3]] : [[0, 0], [4, 0], [0, 2], [4, 2], [1, 3], [2, 3], [3, 3]]
  for (const [dx, dy] of marks) ctx.fillRect(left + (n === 0 ? 24 : 6) + dx!, top + 15 + dy!, 1, 1)
}

/** The fire's light on the floor before the hearth: a pool in steps that flickers with the flames. */
const drawHearthLight = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const flicker = 0.7 + 0.3 * Math.sin(time * 9.1) * Math.sin(time * 4.3)
  const strong = lit() ? 0.34 : 0.2
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = `rgba(255,150,60,${((strong - k * 0.07) * flicker).toFixed(3)})`
    ctx.fillRect(Math.round(C.fireplace.x - 16 - k * 5 - camX), Math.round(C.fireplace.y + 1 + k * 4 - camY), 32 + k * 10, 4)
  }
}

const cafeGround = (ctx: Ctx, camX: number, camY: number, time: number) => {
  for (const [n, wx] of WINDOWS.entries()) {
    drawFog(ctx, wx, camX, camY, n)
    drawWindowDress(ctx, wx, camX, camY, time, n)
  }
  ctx.drawImage(runner(C.runner.w, C.runner.h), C.runner.x - camX, C.runner.y - camY)
  drawHearthLight(ctx, camX, camY, time)
  ctx.fillStyle = SHADOW
  shade(ctx, C.tree.x - camX + 2, C.tree.y - camY, 17, 5)
  shade(ctx, C.poinsettia.x - camX + 2, C.poinsettia.y - camY, 11, 3)
  shade(ctx, C.logs.x - camX + 2, C.logs.y - camY, 17, 3)
  shade(ctx, C.pet.x - camX, C.pet.y - camY, 7, 3)
  ctx.fillRect(Math.round(C.fireplace.x - 27 - camX), Math.round(C.fireplace.y - 2 - camY), 58, 4)
  const gifts = out(C.gifts)
  if (gifts.length) ctx.fillRect(48 - camX, 100 - camY, 60, 7)
}

/** The Chingling on the counter on the Christmas Night, and the notes of what they sing. */
const drawChoir = (ctx: Ctx, camX: number, camY: number, time: number, front: boolean) => {
  for (const [i, c] of C.choir.entries()) {
    // The middle one stands behind the wreath, the others beside it.
    if ((i === 1) === front) continue
    const s = loadedSprites(c.dex)
    if (s) drawPokemon(ctx, s, 'Idle', c.facing, time + i * 0.4, Math.round(c.x - camX), Math.round(c.y - camY))
  }
  if (!front || detail.lean) return
  for (let k = 0; k < 5; k++) {
    const age = (time * 0.35 + k / 5) % 1
    const from = C.choir[k % C.choir.length]!
    const x = from.x + (k % 2 ? 7 : -9) + Math.sin(age * 6 + k) * 4
    const y = from.y - 20 - age * 26
    ctx.globalAlpha = age < 0.75 ? 1 : (1 - age) * 4
    ctx.drawImage(note(['#fff0a0', '#ffffff', '#ffb8d8'][k % 3]!), Math.round(x - camX), Math.round(y - camY))
  }
  ctx.globalAlpha = 1
}

/** The counter dressed: its garland, bulbs and stockings along the front, and on top the gingerbread house, the Advent wreath and the steam of its cups. */
const drawCounter = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const x0 = COUNTER.x - Math.round(camX)
  const y0 = COUNTER.y - Math.round(camY)
  ctx.drawImage(swag(COUNTER.w, COUNTER.span, COUNTER.sag, 'pine'), x0, y0)
  for (let x = 7, i = 0; x < COUNTER.w - 4; x += 9, i++) {
    if (x % COUNTER.span < 5 || x % COUNTER.span > COUNTER.span - 6) continue
    bulb(ctx, x0 + x, y0 + swagY(x, COUNTER.span, COUNTER.sag) + 4, BULBS[i % BULBS.length]!, shines(i, time), 2)
  }
  for (const [i, kind] of COUNTER_SOCKS.entries()) ctx.drawImage(stocking(kind), x0 + Math.min(COUNTER.w - 6, Math.max(0, i * COUNTER.span - 3)), y0 + 5)
  const house = picture('gingerbread')
  if (house) stand(ctx, house, 279 - camX, 84 - camY)
  if (realmWinter.eve) drawChoir(ctx, camX, camY, time, false)
  const wreath = adventWreath()
  const wx = 196 - Math.round(camX) - Math.floor(wreath.width / 2)
  const wy = 84 - Math.round(camY) - wreath.height
  ctx.drawImage(wreath, wx, wy)
  // A candle more each week of Advent; all four on the Christmas Night.
  const alight = realmWinter.eve ? 4 : Math.min(4, 2 + Math.floor(realmWinter.day / 5))
  for (let i = 0; i < alight; i++) flame(ctx, wx + WREATH_WICKS[i]!, wy + 1, time, i)
  if (realmWinter.eve) drawChoir(ctx, camX, camY, time, true)
  for (const [i, cup] of CUPS.slice(0, 2).entries()) steam(ctx, cup.x - camX, cup.y - camY, time, i)
  // The espresso machine lets off a puff now and then.
  if (time % 9 < 1.4) steam(ctx, 146 - camX, 54 - camY, time * 2.5, 7)
}

/** The side tables: a candle and holly beside each cup, and the cup's steam. */
const drawSideTable = (ctx: Ctx, n: number, camX: number, camY: number, time: number) => {
  const cup = CUPS[2 + n]!
  const x = Math.round(cup.x - camX)
  const y = Math.round(cup.y - camY)
  const c = candle()
  ctx.drawImage(c, x - 14, y + 2)
  flame(ctx, x - 12, y + 3, time, n + 5)
  ctx.drawImage(holly(), x + 8, y + 7)
  steam(ctx, x, y - 1, time, n + 2)
}

const cafePieces = (): Piece[] => [
  { y: C.tree.y, draw: (ctx, camX, camY, time) => drawTree(ctx, 'cafeTree', C.tree.x - camX, C.tree.y - camY, time, 1) },
  pile('cafe', C.gifts, 1),
  {
    y: C.fireplace.y,
    draw: (ctx, camX, camY, time) => {
      const art = picture('fireplace')
      if (!art) return
      const left = Math.round(C.fireplace.x - camX - art.width / 2)
      const top = Math.round(C.fireplace.y - camY - art.height)
      ctx.drawImage(art, left, top)
      const fire = picture('fire')
      if (fire) ctx.drawImage(fire, (Math.floor(time * FIRE.fps) % FIRE.frames) * FIRE.w, 0, FIRE.w, FIRE.h, left + FIRE.x, top + FIRE.y, FIRE.w, FIRE.h)
    },
  },
  { y: C.logs.y, draw: (ctx, camX, camY) => void (picture('logs') && stand(ctx, picture('logs')!, C.logs.x - camX, C.logs.y - camY)) },
  { y: TOWN_COUNTER_Y + 0.5, draw: (ctx, camX, camY, time) => drawCounter(ctx, camX, camY, time) },
  { y: 196.5, draw: (ctx, camX, camY, time) => (drawSideTable(ctx, 0, camX, camY, time), drawSideTable(ctx, 1, camX, camY, time)) },
  { y: C.poinsettia.y, draw: (ctx, camX, camY) => void (picture('poinsettia') && stand(ctx, picture('poinsettia')!, C.poinsettia.x - camX, C.poinsettia.y - camY)) },
]

/** Where the café's counter stands (its feet), as `TOWN_LAYOUT.cafe` has it: its dress sorts just in front. */
const TOWN_COUNTER_Y = TOWN_LAYOUT.cafe.props.find((p) => p.art === 'counter')!.y

/** A string of fairy lights from `from` to `to`, sagging: its wire (painted once) and its bulbs, over everyone. */
const drawFairyLights = (ctx: Ctx, s: { from: Point; to: Point; sag: number }, camX: number, camY: number, time: number) => {
  const w = s.to.x - s.from.x
  const at = (x: number) => Math.round(Math.sin((x / w) * Math.PI) * s.sag)
  ctx.drawImage(wire(w + 1, s.sag, at), s.from.x - camX, s.from.y - camY)
  for (let x = 6, i = 0; x < w - 4; x += 9, i++) bulb(ctx, s.from.x + x - camX, s.from.y + at(x) + 1 - camY, i % 3 === 1 ? WARM_BULB : BULBS[(i >> 1) % BULBS.length]!, shines(i, time, 1.8))
}

/** The door's dress, over everyone: a swag of pine across the doorway and the mistletoe hanging from its middle, swinging a little; hearts rise while the player stands under it. */
const drawMistletoe = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const art = mistletoe()
  const sway = Math.round(Math.sin(time * 1.3) * 1)
  const x = C.mistletoe.x - camX
  const y = C.mistletoe.y - camY
  // It goes faint over the player's own trainer, so whoever walks in sees themselves.
  const me = realmWinter.me
  const under = me !== null && Math.abs(me.x - C.mistletoe.x) < C.mistletoe.w / 2 + 8 && me.y > C.mistletoe.y - 14
  ctx.globalAlpha = under ? 0.35 : 1
  const arch = swag(C.mistletoe.w, C.mistletoe.w, 5, 'pine')
  ctx.drawImage(arch, x - C.mistletoe.w / 2, y - 14)
  for (let dx = 6, i = 0; dx < C.mistletoe.w - 4; dx += 8, i++) {
    if (Math.abs(dx - C.mistletoe.w / 2) < 6) continue
    bulb(ctx, x - C.mistletoe.w / 2 + dx, y - 14 + swagY(dx, C.mistletoe.w, 5) + 5, BULBS[i % BULBS.length]!, shines(i + 2, time), 2)
  }
  ctx.fillStyle = '#d83a3a'
  ctx.fillRect(x + sway, y - 6, 1, 4)
  ctx.drawImage(art, x - Math.floor(art.width / 2) + sway, y - 3)
  ctx.globalAlpha = 1
  if (!me || Math.abs(me.x - C.mistletoe.x) > 12 || Math.abs(me.y - C.mistletoe.under) > 10) return
  for (let k = 0; k < 3; k++) {
    const age = (time * 0.6 + k / 3) % 1
    ctx.globalAlpha = 1 - age
    ctx.drawImage(heart(), Math.round(x - 2 + Math.sin(age * 5 + k * 2) * 6), Math.round(y - 12 - age * 18))
  }
  ctx.globalAlpha = 1
}

const cafeOverhead = (ctx: Ctx, camX: number, camY: number, time: number) => {
  drawFairyLights(ctx, C.strand, camX, camY, time)
  drawMistletoe(ctx, camX, camY, time)
}

/* ---------------- The arcade ---------------- */

/** The arcade's Christmas signs on its neon wall (their middles). */
const SIGNS = [
  { key: 'flake', x: 28, y: 20 },
  { key: 'cane', x: 383, y: 20 },
] as const

/** Where the tinsel runs over the cabinets: each one's two top corners (world px), a swag hanging between neighbors. */
const cabinetLine = (): Point[] => A.cabinets.flatMap((x) => [{ x: x - 9, y: A.cabinetY - 38 }, { x: x + 9, y: A.cabinetY - 34 }])

/** The height (world px) of a line strung through `points` at `x`: straight over a piece, sagging `sag` between two. */
const lineY = (points: readonly Point[], x: number, sag: number) => {
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i]!, points[i + 1]!]
    if (x < a.x || x > b.x) continue
    const k = (x - a.x) / (b.x - a.x)
    return Math.round(a.y + (b.y - a.y) * k + (i % 2 === 1 ? Math.sin(k * Math.PI) * sag : 0))
  }
  return points[0]!.y
}

/**
 * Tinsel along a line through `points` (`key` names the line): its foil, `thick` px deep with frills hanging off it, painted once;
 * live over it, glints running along and bulbs of `colors` every `every` px.
 */
const drawTinselLine = (ctx: Ctx, key: string, points: readonly Point[], sag: number, of: TinselColor, colors: readonly Bulb[], every: number, camX: number, camY: number, time: number, seed: number, thick = 3) => {
  const x0 = points[0]!.x
  const x1 = points[points.length - 1]!.x
  const foil = tinsel(key, x1 - x0 + 1, of, thick, seed, (x) => lineY(points, x0 + x, sag))
  ctx.drawImage(foil, x0 - camX, foil.top - 1 - camY)
  if (!detail.lean) {
    // Glints that run along the foil: one every 37 px of it, on the move.
    ctx.fillStyle = '#ffffff'
    for (let x = x0 + ((Math.floor(time * 14) + seed * 7) % 37); x <= x1; x += 37) ctx.fillRect(x - camX, lineY(points, x, sag) - camY, 1, 2)
  }
  for (let x = x0 + 3, i = 0; colors.length > 0 && x < x1 - 2; x += every, i++) bulb(ctx, x - camX, lineY(points, x, sag) + thick - 1 - camY, colors[i % colors.length]!, shines(i + seed, time, 4), 2)
}

/** The toy train's track as points an equal step apart (px of arc), from the oval's east end round by the near side. */
const TRAIN_STEP = 1
const trainPath = (() => {
  let path: { x: number; y: number; right: boolean }[] | null = null
  return () => {
    if (path) return path
    const fine: Point[] = []
    for (let i = 0; i <= 2000; i++) {
      const a = (i / 2000) * Math.PI * 2
      fine.push({ x: TRAIN_TRACK.x + Math.cos(a) * TRAIN_TRACK.rx, y: TRAIN_TRACK.y + Math.sin(a) * TRAIN_TRACK.ry })
    }
    path = []
    let walked = 0
    let next = 0
    for (let i = 1; i < fine.length; i++) {
      const [p, q] = [fine[i - 1]!, fine[i]!]
      walked += Math.hypot(q.x - p.x, q.y - p.y)
      if (walked >= next) {
        // On the near side the train runs west (its picture's way); on the far side, east.
        path.push({ x: q.x, y: q.y, right: q.y < TRAIN_TRACK.y })
        next += TRAIN_STEP
      }
    }
    return path
  }
})()

/** How fast the train runs (px a second) and how far behind the engine's middle each car's is. */
const TRAIN = { speed: 26, cars: [0, 17, 30] } as const

/** Where car `i` is now on the track. */
const carAt = (i: number, time: number) => {
  const path = trainPath()
  const at = Math.floor((time * TRAIN.speed) / TRAIN_STEP - TRAIN.cars[i]! / TRAIN_STEP)
  return path[((at % path.length) + path.length) % path.length]!
}

/** A car of the train as a piece that sorts itself where it is now. */
const trainCar = (i: number): Piece => ({
  get y() {
    return carAt(i, now).y
  },
  draw: (ctx, camX, camY, time) => {
    const art = picture('train')
    if (!art) return
    const p = carAt(i, time)
    const car = TRAIN_CARS[i]!
    const x = Math.round(p.x - camX)
    const y = Math.round(p.y - camY) + 1
    if (p.right) {
      ctx.save()
      ctx.translate(x, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(art, car.x, 0, car.w, art.height, -Math.floor(car.w / 2), y - art.height, car.w, art.height)
      ctx.restore()
    } else ctx.drawImage(art, car.x, 0, car.w, art.height, x - Math.floor(car.w / 2), y - art.height, car.w, art.height)
    // The engine puffs.
    if (i === 0 && !detail.lean) {
      for (let k = 0; k < 3; k++) {
        const age = (time * 1.4 + k / 3) % 1
        ctx.fillStyle = `rgba(255,255,255,${(0.7 * (1 - age)).toFixed(2)})`
        ctx.fillRect(x + (p.right ? 5 : -6) + Math.round((p.right ? -1 : 1) * age * 6), y - art.height - 1 - Math.round(age * 7), 2, 2)
      }
    }
  },
})

/** A balloon's foil, light to dark. */
const BALLOONS = [
  ['#ff9a90', '#e83838', '#8a1c28'],
  ['#a8f0a8', '#38c858', '#167034'],
  ['#fff0a0', '#f8c838', '#a87010'],
] as const

/** A bunch of three balloons tied down at (x, y), bobbing on their strings. */
const drawBalloons = (ctx: Ctx, x: number, y: number, time: number, seed: number) => {
  const bx = Math.round(x)
  const by = Math.round(y)
  for (const [i, tones] of BALLOONS.entries()) {
    const k = (i + seed) % 3
    const dx = (k - 1) * 9 + Math.round(Math.sin(time * 0.9 + k * 2.1 + seed) * 1.5)
    const top = by - 44 - (k === 1 ? 6 : 0) + Math.round(Math.sin(time * 1.2 + k * 1.3 + seed * 2) * 1)
    // The string, from the knot down to where the bunch is tied.
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    for (let j = 0; j <= 10; j++) ctx.fillRect(Math.round(bx + (dx * (10 - j)) / 10), Math.round(top + 13 + ((by - top - 13) * j) / 10), 1, Math.ceil((by - top - 13) / 10))
    ctx.fillStyle = tones[2]
    ctx.fillRect(bx + dx - 3, top, 7, 11)
    ctx.fillRect(bx + dx - 4, top + 2, 9, 7)
    ctx.fillRect(bx + dx - 1, top + 11, 3, 2)
    ctx.fillStyle = tones[1]
    ctx.fillRect(bx + dx - 3, top + 1, 6, 9)
    ctx.fillRect(bx + dx - 4, top + 3, 8, 5)
    ctx.fillStyle = tones[0]
    ctx.fillRect(bx + dx - 2, top + 2, 2, 3)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(bx + dx - 2, top + 2, 1, 1)
  }
  // The weight they're tied to: a little wrapped box.
  ctx.fillStyle = '#3a1018'
  ctx.fillRect(bx - 3, by - 5, 7, 5)
  ctx.fillStyle = '#e83838'
  ctx.fillRect(bx - 2, by - 4, 5, 3)
  ctx.fillStyle = '#f8c838'
  ctx.fillRect(bx, by - 4, 1, 3)
}

const arcadeGround = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const rails = track(TRAIN_TRACK.rx, TRAIN_TRACK.ry)
  ctx.drawImage(rails, TRAIN_TRACK.x - Math.floor(rails.width / 2) - Math.round(camX), TRAIN_TRACK.y - Math.floor(rails.height / 2) - Math.round(camY))
  for (const [i, sign] of SIGNS.entries()) {
    const art = neon(sign.key, NEON_SIGNS[sign.key])
    const beat = Math.floor(time * 10)
    if (hash2(beat, i, 1256) < 0.02) continue
    ctx.globalAlpha = 0.85 + 0.15 * Math.sin(time * 2.3 + i * 2.9)
    ctx.drawImage(art, Math.round(sign.x - art.width / 2 - camX), Math.round(sign.y - art.height / 2 - camY))
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = SHADOW
  shade(ctx, A.tree.x - camX + 2, A.tree.y - camY, 14, 4)
  for (const t of A.tunnels) shade(ctx, (t[0].x + t[1].x) / 2 - camX + 1, 207 - camY, 14, 3)
  if (out(A.gifts).length) ctx.fillRect(10 - camX, 244 - camY, 40, 6)
}

const arcadePieces = (): Piece[] => [
  { y: A.tree.y, draw: (ctx, camX, camY, time) => drawTree(ctx, 'arcadeTree', A.tree.x - camX, A.tree.y - camY, time, 2) },
  ...A.tunnels.map((gifts, i) => pile(`tunnel${i}`, gifts)),
  ...TRAIN_CARS.map((_, i) => trainCar(i)),
  {
    y: A.cabinetY + 0.5,
    draw: (ctx, camX, camY, time) => {
      drawTinselLine(ctx, 'cabinets', cabinetLine(), 6, 'silver', [RED, GREEN], 5, Math.round(camX), Math.round(camY), time, 3)
      for (const h of A.hats.slice(0, 2)) stand(ctx, smallHat(), h.x - camX, h.y - camY)
    },
  },
  { y: 208.5, draw: (ctx, camX, camY) => A.hats.slice(2).forEach((h) => stand(ctx, smallHat(), h.x - camX, h.y - camY)) },
  ...A.balloons.map((b, i): Piece => ({ y: b.y, draw: (ctx, camX, camY, time) => drawBalloons(ctx, b.x - camX, b.y - camY, time, i) })),
  pile('claws', A.gifts, 2),
]

/** The mirror ball's spots of light sweeping the room (the Christmas Night): each on its own ring round the ball, in the ball's colors. */
const drawBallLights = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const count = detail.lean ? 12 : 28
  const { w, h } = REALM_ROOMS.arcade
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < count; i++) {
    const turn = time * (0.35 + (i % 3) * 0.08) + i * 2.1
    const reach = 40 + ((i * 37) % 150)
    const x = A.ball.x + Math.cos(turn) * reach
    const y = 170 + Math.sin(turn) * reach * 0.55
    if (x < 8 || x > w - 10 || y < 66 || y > h - 4) continue
    ctx.fillStyle = `rgba(${['255,255,255', '255,120,200', '120,230,255', '255,230,120'][i % 4]},0.5)`
    ctx.fillRect(Math.round(x - camX), Math.round(y - camY), 4, 2)
    ctx.fillRect(Math.round(x - camX) + 1, Math.round(y - camY) - 1, 2, 4)
  }
  ctx.globalCompositeOperation = 'source-over'
}

const arcadeOverhead = (ctx: Ctx, camX: number, camY: number, time: number) => {
  // Paper snowflakes on their threads, turning; the one over the player's head goes faint.
  const me = realmWinter.me
  for (const [i, f] of A.flakes.entries()) {
    if (detail.lean && i % 2 === 1) continue
    const sway = Math.round(Math.sin(time * 0.9 + i * 1.7) * 1.4)
    const x = f.x - Math.round(camX) + sway
    const y = f.y - Math.round(camY)
    const over = me !== null && Math.abs(me.x - f.x) < 12 && me.y - f.y > -4 && me.y - f.y < 34
    ctx.globalAlpha = over ? 0.3 : 1
    ctx.fillStyle = 'rgba(255,255,255,0.45)'
    ctx.fillRect(f.x - Math.round(camX), y - 12, 1, 8)
    const art = paperFlake(Math.floor(time * 0.5 + i * 0.37) % 2 === 0 ? 0 : 1, i)
    ctx.drawImage(art, x - 4, y - 4)
  }
  ctx.globalAlpha = 1
  if (!realmWinter.eve) return
  drawBallLights(ctx, camX, camY, time)
  const ball = picture('mirrorBall')
  if (!ball) return
  const bx = A.ball.x - Math.round(camX)
  const by = A.ball.y - Math.round(camY)
  ctx.fillStyle = '#5a6070'
  ctx.fillRect(bx, by - ball.height - 30, 1, 30)
  stand(ctx, ball, bx, by)
  // The mirrors catch the light: glints hopping over the ball.
  const beat = Math.floor(time * 8)
  ctx.fillStyle = '#ffffff'
  for (let k = 0; k < 3; k++) ctx.fillRect(bx - 8 + Math.floor(hash2(beat, k, 1257) * 16), by - 16 + Math.floor(hash2(beat, k + 9, 1257) * 12), 1, 1)
}

/* ---------------- The Game Corner ---------------- */

/** A machine of the Game Corner's rows: red and purple in turn (`CORNER_SLOTS` in `render/realmLayout.ts`), the ledge under the purple ones' reels three px higher. */
const ledgeOf = (row: number, col: number) => R.rows[row]! - ((col + row) % 2 ? 18 : 15)

/** The tinsel's line across a row of machines: along each one's ledge under the reels. */
const rowLine = (row: number): Point[] => R.slots.flatMap((x, col) => [{ x: x - 9, y: ledgeOf(row, col) }, { x: x + 9, y: ledgeOf(row, col) }])

/** Each row's tinsel, loud on purpose. */
const ROW_TINSEL: readonly TinselColor[] = ['green', 'red', 'gold']

const R_GLYPH = ['1111.', '1...1', '1111.', '1.1..', '1..11']

/** The bulbs round the GAME CORNER board, as `drawCornerLights` hangs them (`render/realmArt.ts`): every 6 px round its frame. */
const boardRing = (() => {
  let ring: Point[] | null = null
  return () => {
    if (ring) return ring
    const b = CORNER_BOARD
    ring = []
    for (let x = 2; x < b.w - 2; x += 6) ring.push({ x, y: 1 })
    for (let y = 7; y < b.h - 2; y += 6) ring.push({ x: b.w - 3, y })
    for (let x = b.w - 3 - 6; x >= 2; x -= 6) ring.push({ x, y: b.h - 3 })
    for (let y = b.h - 3 - 6; y > 2; y -= 6) ring.push({ x: 1, y })
    return ring
  }
})()

/** A bulb of the Game Corner's signs, in red or green over the gold one it replaces. */
const signBulb = (ctx: Ctx, x: number, y: number, color: Bulb, on: boolean) => {
  ctx.fillStyle = on ? color.lit : color === RED ? '#5a1418' : '#12401e'
  ctx.fillRect(x, y, 2, 2)
  if (!on) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x, y, 1, 1)
  ctx.fillStyle = `rgba(${color.glow},0.6)`
  ctx.fillRect(x - 1, y, 1, 2)
  ctx.fillRect(x + 2, y, 1, 2)
  ctx.fillRect(x, y - 1, 2, 1)
  ctx.fillRect(x, y + 2, 2, 1)
}

const cornerGround = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const cx = Math.round(camX)
  const cy = Math.round(camY)
  // Gold tinsel along the top of the wall, red bulbs in it.
  const top = swag(REALM_ROOMS.gameCorner.w - 16, 53, 5, 'gold', false)
  ctx.drawImage(top, 8 - cx, 1 - cy)
  for (let x = 6, i = 0; x < top.width - 4; x += 11, i++) bulb(ctx, 8 + x - cx, 1 + swagY(x, 53, 5) + 4 - cy, i % 2 ? GREEN : RED, shines(i, time), 2)
  // The board's bulbs and the ones along the wall's foot, in red and green; on the Christmas Night they all flash together.
  const b = CORNER_BOARD
  const ring = boardRing()
  const strobe = realmWinter.eve && time % 5 > 3.6
  const flash = time % 7 > 6
  const head = Math.floor(time * 12)
  for (const [i, p] of ring.entries()) {
    const on = strobe ? Math.floor(time * 6) % 2 === i % 2 : flash ? Math.floor(time * 8) % 2 === 0 : (head - i + ring.length * 99) % 6 < 2
    signBulb(ctx, b.x + p.x - cx, b.y + p.y - cy, i % 2 ? GREEN : RED, on)
  }
  const run = Math.floor(time * 6)
  for (let x = 9, i = 0; x < REALM_ROOMS.gameCorner.w - 8; x += 8, i++) signBulb(ctx, x - cx, 58 - cy, i % 2 ? GREEN : RED, strobe ? Math.floor(time * 6) % 2 === i % 2 : (i - run + 999) % 4 === 0)
  // Lights set in the floor down both sides of the runner, chasing toward the poster.
  const chase = Math.floor(time * 7)
  for (let y = R.lane.y1, i = 0; y >= R.lane.y0; y -= 9, i++) {
    const on = strobe ? Math.floor(time * 6) % 2 === i % 2 : (i - chase + 9999) % 5 < 2
    for (const x of R.lane.xs) signBulb(ctx, x - cx, y - cy, i % 2 ? GREEN : RED, on)
  }
  for (const l of R.lumps) ctx.drawImage(coalLump(), l.x - 2 - cx, l.y - 3 - cy)
  ctx.fillStyle = SHADOW
  shade(ctx, R.tree.x - camX + 2, R.tree.y - camY, 15, 4)
  shade(ctx, R.coal.x - camX + 1, R.coal.y - camY, 11, 3)
  shade(ctx, R.guard.x - camX, R.guard.y - camY, 7, 3)
  if (out(R.loot).length) ctx.fillRect(280 - cx, 306 - cy, 124, 10)
}

const cornerPieces = (): Piece[] => [
  {
    y: R.tree.y,
    draw: (ctx, camX, camY, time) => {
      const art = picture('cornerTree')
      drawTree(ctx, 'cornerTree', R.tree.x - camX, R.tree.y - camY, time, 3)
      if (!art) return
      // Team Rocket's R on the star.
      const x = Math.round(R.tree.x - camX) - 2
      const y = Math.round(R.tree.y - camY - art.height) + 4
      ctx.fillStyle = '#ffffff'
      R_GLYPH.forEach((row, ry) => [...row].forEach((ch, rx) => ch === '1' && ctx.fillRect(x + rx, y + ry, 1, 1)))
    },
  },
  { y: R.coal.y, draw: (ctx, camX, camY) => void (picture('coalSack') && stand(ctx, picture('coalSack')!, R.coal.x - camX, R.coal.y - camY)) },
  ...R.rows.map(
    (y, row): Piece => ({
      y: y + 0.5,
      draw: (ctx, camX, camY, time) => drawTinselLine(ctx, `row${row}`, rowLine(row), 3, ROW_TINSEL[row % ROW_TINSEL.length]!, [], 0, Math.round(camX), Math.round(camY), time, row * 5 + 1, 4),
    }),
  ),
  {
    y: 124.5,
    draw: (ctx, camX, camY) => {
      for (const s of R.stockings) ctx.drawImage(stocking('rocket'), s.x - Math.round(camX), s.y - 3 - Math.round(camY))
    },
  },
  ...R.tables.map(
    (t, i): Piece => ({
      y: t.y + 0.5,
      draw: (ctx, camX, camY, time) => drawTinselLine(ctx, `table${i}`, [{ x: t.x - 27, y: t.y - 12 }, { x: t.x + 27, y: t.y - 12 }], 0, i % 2 ? 'pink' : 'silver', [RED, GREEN], 6, Math.round(camX), Math.round(camY), time, 20 + i),
    }),
  ),
  pile('loot', R.loot, 3),
  {
    y: 298.5,
    draw: (ctx, camX, camY) => {
      const hat = picture('hat')
      if (hat) stand(ctx, hat, 58 - camX, 256 - camY)
    },
  },
]

/** The Christmas Night at the Game Corner: tokens and confetti raining over the floor (a function of the clock, nothing kept). */
const drawJackpot = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const { w, h } = REALM_ROOMS.gameCorner
  const count = Math.round((detail.lean ? 24 : 54) * safeShare(detail.safe))
  const span = h - 50
  for (let i = 0; i < count; i++) {
    const speed = 26 + hash2(i, 1, 1258) * 30
    const y = 56 + ((hash2(i, 2, 1258) * span + time * speed) % span)
    const x = 8 + hash2(i, 3, 1258) * (w - 16) + Math.sin(time * 1.7 + i) * 5
    const sx = Math.round(x - camX)
    const sy = Math.round(y - camY)
    if (i % 4 === 0) {
      // A token, turning as it falls.
      const wide = Math.floor(time * 6 + i) % 3
      ctx.fillStyle = '#7a5008'
      ctx.fillRect(sx - 1, sy - 1, wide === 0 ? 5 : wide === 1 ? 4 : 3, 5)
      ctx.fillStyle = '#f8c838'
      ctx.fillRect(sx, sy, wide === 0 ? 3 : wide === 1 ? 2 : 1, 3)
      ctx.fillStyle = '#fff0a0'
      ctx.fillRect(sx, sy, 1, 1)
    } else {
      ctx.fillStyle = ['#e83838', '#38c858', '#f8c838', '#ffffff'][i % 4]!
      const flip = Math.floor(time * 5 + i) % 2
      ctx.fillRect(sx, sy, flip ? 2 : 1, flip ? 1 : 2)
    }
  }
}

/* ---------------- Lights ---------------- */

const WARM = '255,196,120'

/** The café's lights: the tree, the hearth, the candles in the windows and on the tables, the counter's garland and the fairy lights across the room. */
export const cafeLights = (): readonly RoomLight[] => CAFE_LIGHTS
const CAFE_LIGHTS: readonly RoomLight[] = [
  { x: C.tree.x, y: C.tree.y - 34, r: 34, color: '255,220,150' },
  { x: C.fireplace.x, y: C.fireplace.y - 10, r: 44, color: '255,150,70' },
  ...WINDOWS.map((x): RoomLight => ({ x, y: 32, r: 18, color: WARM })),
  { x: 196, y: 78, r: 16, color: WARM },
  ...CUPS.slice(2).map((c): RoomLight => ({ x: c.x - 12, y: c.y + 2, r: 14, color: WARM })),
]

/** The arcade's lights: the tinsel tree, the bulbs along the cabinets and its neon signs (the mirror ball too, on the Christmas Night). */
export const arcadeLights = (): readonly RoomLight[] => (realmWinter.eve ? ARCADE_EVE_LIGHTS : ARCADE_LIGHTS)
const ARCADE_LIGHTS: readonly RoomLight[] = [
  { x: A.tree.x, y: A.tree.y - 34, r: 36, color: '150,220,255' },
  ...A.cabinets.map((x, i): RoomLight => ({ x, y: A.cabinetY - 34, r: 18, color: i % 2 ? GREEN.glow : RED.glow })),
  { x: SIGNS[0].x, y: SIGNS[0].y, r: 16, color: '122,232,255' },
  { x: SIGNS[1].x, y: SIGNS[1].y, r: 16, color: '255,90,106' },
]
const ARCADE_EVE_LIGHTS: readonly RoomLight[] = [...ARCADE_LIGHTS, { x: A.ball.x, y: A.ball.y - 14, r: 34, color: '255,255,255' }]

/** The Game Corner's lights: Team Rocket's tree, the board's bulbs and the tinsel on each row of machines. */
export const gameCornerLights = (): readonly RoomLight[] => CORNER_LIGHTS
const CORNER_LIGHTS: readonly RoomLight[] = [
  { x: R.tree.x, y: R.tree.y - 36, r: 36, color: '255,90,74' },
  { x: CORNER_BOARD.x + CORNER_BOARD.w / 2 - 40, y: CORNER_BOARD.y + CORNER_BOARD.h / 2, r: 30, color: RED.glow },
  { x: CORNER_BOARD.x + CORNER_BOARD.w / 2 + 40, y: CORNER_BOARD.y + CORNER_BOARD.h / 2, r: 30, color: GREEN.glow },
  ...R.rows.flatMap((y, row): RoomLight[] => [60, 150].map((x) => ({ x, y: y - 16, r: 24, color: ['95,224,122', '255,90,74', '255,216,74'][row % 3]! }))),
  { x: 340, y: 306, r: 30, color: '255,216,74' },
]

const LIGHTS: Record<Indoors, () => readonly RoomLight[]> = { cafe: cafeLights, arcade: arcadeLights, gameCorner: gameCornerLights }

/**
 * The night's tint indoors (multiplied): the lamps are low, so what's lit stands out. Warm, never the lilac of the
 * town's night outdoors: a room at night is lit by its fire, candles and bulbs. Amber by the café's hearth, a rosier
 * amber at the Game Corner (gold and crimson, its machines still purple) and a near-neutral dark at the arcade, whose
 * navy carpet and neon a real amber turns to mud. One tone a room, the device's night and the Christmas Night alike;
 * about as light as each other, and lighter than the town's outdoors.
 */
const DUSK: Record<Indoors, string> = { cafe: '#cc9a6c', arcade: '#c8aeae', gameCorner: '#d4a288' }

/** The device's night inside a room: the room dims and each of its lights adds its pool back. */
const drawNightfall = (ctx: Ctx, room: Indoors, camX: number, camY: number) => {
  const { w, h } = REALM_ROOMS[room]
  ctx.save()
  ctx.beginPath()
  ctx.rect(-camX, -camY, w, h)
  ctx.clip()
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = DUSK[room]
  ctx.fillRect(-camX, -camY, w, h)
  ctx.globalCompositeOperation = 'lighter'
  for (const l of LIGHTS[room]()) ctx.drawImage(pool(l.r, l.color), Math.round(l.x - l.r - camX), Math.round(l.y - l.r - camY))
  ctx.restore()
}

/* ---------------- The three layers ---------------- */

const SHADOW = 'rgba(30,40,30,0.3)'

const shade = (ctx: Ctx, x: number, y: number, rx: number, ry: number) => {
  ctx.beginPath()
  ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** Under everyone in a room: its rug or rails, the walls' dress, the shadows of what stands. Outside the three rooms and the winter, nothing. */
export const drawRoomGround = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  now = time
  if (!realmWinter.on || !isIndoors(room)) return
  const [x, y] = [Math.round(camX), Math.round(camY)]
  if (room === 'cafe') cafeGround(ctx, x, y, time)
  else if (room === 'arcade') arcadeGround(ctx, x, y, time)
  else cornerGround(ctx, x, y, time)
}

const lists = new Map<Indoors, readonly Piece[]>()
const NONE: readonly Piece[] = []

/** A room's standing decoration, sorted by its feet among the walkers; empty outside the three rooms. */
export const roomPieces = (room: TownRoomId): readonly Piece[] => {
  if (!isIndoors(room)) return NONE
  let list = lists.get(room)
  if (!list) lists.set(room, (list = room === 'cafe' ? cafePieces() : room === 'arcade' ? arcadePieces() : cornerPieces()))
  return list
}

/** Over everyone in a room: what hangs from the ceiling, the Christmas Night's extra and the device's night. */
export const drawRoomOverhead = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  if (!realmWinter.on || !isIndoors(room)) return
  const [x, y] = [Math.round(camX), Math.round(camY)]
  if (room === 'cafe') cafeOverhead(ctx, x, y, time)
  else if (room === 'arcade') arcadeOverhead(ctx, x, y, time)
  else if (realmWinter.eve) drawJackpot(ctx, x, y, time)
  if (lit()) drawNightfall(ctx, room, x, y)
}
