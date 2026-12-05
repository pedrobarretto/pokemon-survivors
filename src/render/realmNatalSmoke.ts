import { CHALET_LOT } from '../data/chaletRoom'
import type { TownRoomId } from '../data/realmMap'
import { canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { detail } from './quality'
import { townArtPlaced } from './realmArt'
import { nightScene } from './realmNatalNight'
import { winterAir } from './realmNatalSky'
import type { TownArt } from './realmLayout'

/**
 * Smoke over the Poké Realm's roofs under Natal 2026's winter: the steam off
 * the café's giant cup, the smoke of the carpentry's stove (its chimney is
 * drawn here: the cabin's art has none) and more of it over the
 * chalet's chimney. Puffs that rise, swell and thin out, leaning with the
 * wind of the hour (`render/realmNatalSky.ts`); each a pure function of the
 * clock, nothing kept between frames. Drawn over everyone: it's above the
 * roofs. A lean frame draws half the puffs.
 */

type Ctx = CanvasRenderingContext2D

/**
 * Where smoke leaves a piece, in px of its winter twin's picture (`w`: the
 * twin's width, so nothing is drawn from a picture it wasn't measured on).
 * `steam`: thin wisps, off something hot; `pipe`: a chimney stands there
 * (drawn here); `east`: it always leans east, as the puffs it rises with do.
 */
type Vent = { x: number; y: number; w: number; steam?: true; pipe?: true; east?: true; rise: number }

const VENTS: Partial<Record<TownArt, Vent>> = {
  cafe: { x: 58, y: 11, w: 136, steam: true, rise: 13 },
  carpentry: { x: 86, y: 20, w: 120, pipe: true, rise: 34 },
}

/** The chalet's chimney mouth, from its lot's anchor (`render/chaletOutside.ts` draws the chalet and its first puffs: these rise on from them). */
const CHALET_VENT = { x: -19, y: -95, rise: 27 }

/** A puff's blob: round, lit above and shaded below, grey enough to read against a snowy roof and the white ground behind it. */
const puffArt = canvasCache<number, HTMLCanvasElement>()
const puff = (d: number) => {
  let c = puffArt.get(d)
  if (c) return c
  c = createCanvas(d, d)
  const g = context2d(c)
  const r = d / 2
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < d; x++) {
      if (Math.hypot(x + 0.5 - r, y + 0.5 - r) > r) continue
      g.fillStyle = y + 0.5 > r * 1.3 || x + 0.5 > r * 1.5 ? '#7f899c' : '#aab3c4'
      g.fillRect(x, y, 1, 1)
    }
  }
  puffArt.set(d, c)
  return c
}

/**
 * The carpentry's chimney, of stone, standing on its roof's snow: 0 its
 * outline, 1 the stone, 2 a stone lit, 3 its rim, 4 the snow capping it, 5
 * the cap's shade, 7 the cap's outline (the roofs' own snow is outlined so).
 */
const CHIMNEY = ['..77777777..', '.7444444447.', '.7444444447.', '.7555555557.', '..03333330..', '..01221210..', '..02112120..', '..01221210..', '..02112120..', '..01221210..', '..02112120..', '..00000000..']
const CHIMNEY_INK: Record<string, string> = { 0: '#2a1e22', 1: '#8a7a70', 2: '#aa9a8c', 3: '#4e3f3c', 4: '#ffffff', 5: '#c6d5ea', 7: '#8fa5c8' }
const chimneyArt = canvasCache<'chimney', HTMLCanvasElement>()
const chimney = () => {
  let c = chimneyArt.get('chimney')
  if (!c) {
    c = createCanvas(CHIMNEY[0]!.length, CHIMNEY.length)
    const g = context2d(c)
    CHIMNEY.forEach((row, y) => [...row].forEach((ch, x) => CHIMNEY_INK[ch] && ((g.fillStyle = CHIMNEY_INK[ch]!), g.fillRect(x, y, 1, 1))))
    chimneyArt.set('chimney', c)
  }
  return c
}

/** How a column of smoke is drawn: how many puffs, how fast one rises through it (cycles/s), and how far a full wind leans its top (px). */
const COLUMN = { puffs: 7, pace: 0.16, lean: 30 } as const

/** Smoke: puffs of two blobs each that rise, swell and thin out, the wind taking them more the higher they get. */
const drawColumn = (ctx: Ctx, x: number, y: number, rise: number, east: boolean, seed: number, time: number) => {
  const wind = east ? Math.max(0.35, Math.abs(winterAir.wind)) : winterAir.wind
  const n = detail.lean ? COLUMN.puffs >> 1 : COLUMN.puffs
  for (let i = 0; i < n; i++) {
    const k = (time * COLUMN.pace + i / n + hash2(i, seed, 1301) * 0.08) % 1
    const size = 3 + Math.round(k * 4)
    const lean = wind * COLUMN.lean * k * k
    const sway = Math.sin(time * 0.9 + i * 2.1 + seed) * (1 + k * 2)
    ctx.globalAlpha = k < 0.1 ? 0.3 + k * 3 : k < 0.45 ? 0.62 : k < 0.7 ? 0.42 : k < 0.86 ? 0.26 : 0.12
    const px = Math.round(x + lean + sway - size / 2)
    const py = Math.round(y - k * rise - size)
    ctx.drawImage(puff(size), px, py)
    // A second, smaller blob off its shoulder: a puff, not a ball.
    const side = hash2(i, seed, 1302) < 0.5 ? -1 : 1
    ctx.drawImage(puff(Math.max(2, size - 2)), px + side * Math.round(size * 0.55) + (side < 0 ? 0 : 1), py + 1 + Math.round(hash2(i, seed, 1303) * 2))
  }
  ctx.globalAlpha = 1
}

/** Steam off the café's cup: three wisps wavering up from where the picture's own leave off, thinning as they go. */
const drawSteam = (ctx: Ctx, x: number, y: number, rise: number, time: number) => {
  ctx.fillStyle = '#a9b3c6'
  for (let wisp = -1; wisp <= 1; wisp++) {
    if (detail.lean && wisp !== 0) continue
    // Each wisp comes and goes on its own beat.
    const breath = 0.6 + 0.4 * Math.sin(time * 0.7 + wisp * 2.1)
    const tall = Math.round(rise * breath)
    for (let j = 0; j < tall; j++) {
      const k = j / rise
      ctx.globalAlpha = (1 - k) * 0.85
      const wave = Math.sin(j * 0.75 - time * 2.6 + wisp * 1.7) * (1 + k)
      ctx.fillRect(Math.round(x + wisp * 5 + wave + winterAir.wind * 8 * k * k), y - j, k < 0.4 ? 2 : 1, 1)
    }
  }
  ctx.globalAlpha = 1
}

/** A room's vents as they stand now (world px): asked a few times a second, the art grows as it loads. */
let vents: { room: TownRoomId; chalet: boolean; at: number; list: { x: number; y: number; vent: Vent }[] } | null = null

const ventsOf = (room: TownRoomId, time: number) => {
  if (vents && vents.room === room && vents.chalet === nightScene.chalet && time - vents.at < 1 && time >= vents.at) return vents.list
  const list = townArtPlaced(room, nightScene.exterior).flatMap((p) => {
    const vent = VENTS[p.id]
    return vent && p.img.width === vent.w && !p.flip ? [{ x: p.x + vent.x, y: p.y + vent.y, vent }] : []
  })
  if (room === 'plaza' && nightScene.chalet) list.push({ x: CHALET_LOT.at.x + CHALET_VENT.x, y: CHALET_LOT.at.y + CHALET_VENT.y, vent: { x: 0, y: 0, w: 0, east: true, rise: CHALET_VENT.rise } })
  vents = { room, chalet: nightScene.chalet, at: time, list }
  return list
}

/** Draws the smoke over a room's roofs (and the carpentry's chimney), camera at (`camX`, `camY`). */
export const drawSmoke = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  for (const [i, v] of ventsOf(room, time).entries()) {
    const x = Math.round(v.x - camX)
    const y = Math.round(v.y - camY)
    if (v.vent.pipe) ctx.drawImage(chimney(), x - 6, y)
    if (v.vent.steam) drawSteam(ctx, x, y, v.vent.rise, time)
    else drawColumn(ctx, x, y, v.vent.rise, v.vent.east === true, i * 7 + 3, time)
  }
}
