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
 * the café's giant cup, the smoke of the carpentry's stove (its stovepipe is
 * drawn here: the cabin's art has no chimney) and more of it over the
 * chalet's chimney. Puffs that rise, swell and thin out, leaning with the
 * wind of the hour (`render/realmNatalSky.ts`); each a pure function of the
 * clock, nothing kept between frames. Drawn over everyone: it's above the
 * roofs. A lean frame draws half the puffs.
 */

type Ctx = CanvasRenderingContext2D

/**
 * Where smoke leaves a piece, in px of its winter twin's picture (`w`: the
 * twin's width, so nothing is drawn from a picture it wasn't measured on).
 * `steam`: thin and white, off something hot; `pipe`: a stovepipe stands
 * there; `east`: it always leans east, as the puffs it rises with do.
 */
type Vent = { x: number; y: number; w: number; steam?: true; pipe?: true; east?: true; rise: number }

const VENTS: Partial<Record<TownArt, Vent>> = {
  cafe: { x: 58, y: 13, w: 136, steam: true, rise: 16 },
  carpentry: { x: 93, y: 20, w: 120, pipe: true, rise: 34 },
}

/** The chalet's chimney mouth, from its lot's anchor (`render/chaletOutside.ts` draws the chalet and its first puffs: these rise on from them). */
const CHALET_VENT = { x: -19, y: -95, rise: 27 }

/** A puff: a round blob, lit above and shaded below. */
const puffArt = canvasCache<string, HTMLCanvasElement>()
const puff = (d: number, steam: boolean) => {
  const key = `${d}:${steam ? 1 : 0}`
  let c = puffArt.get(key)
  if (c) return c
  c = createCanvas(d, d)
  const g = context2d(c)
  const r = d / 2
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < d; x++) {
      const k = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r
      if (k > 1) continue
      const low = y + 0.5 > r * 1.3 || x + 0.5 > r * 1.5
      g.fillStyle = steam ? (low ? '#e6eef8' : '#ffffff') : low ? '#b9c3d4' : '#e2e8f2'
      g.fillRect(x, y, 1, 1)
    }
  }
  puffArt.set(key, c)
  return c
}

/** The carpentry's stovepipe: 1 its dark iron, 2 the iron lit, 3 its cap, 4 the snow on the cap, 5 soot. */
const PIPE = ['.4444.', '333333', '.1225.', '.1225.', '.1225.', '.1225.', '.1225.', '.1225.']
const PIPE_INK: Record<string, string> = { 1: '#2c3040', 2: '#565c70', 3: '#1c2030', 4: '#ffffff', 5: '#3a4052' }
const pipeArt = canvasCache<'pipe', HTMLCanvasElement>()
const pipe = () => {
  let c = pipeArt.get('pipe')
  if (!c) {
    c = createCanvas(6, PIPE.length)
    const g = context2d(c)
    PIPE.forEach((row, y) => [...row].forEach((ch, x) => PIPE_INK[ch] && ((g.fillStyle = PIPE_INK[ch]!), g.fillRect(x, y, 1, 1))))
    pipeArt.set('pipe', c)
  }
  return c
}

/** How a column of smoke is drawn: how many puffs, how fast one rises through it (cycles/s), and how far a full wind leans its top (px). */
const COLUMN = { puffs: 7, pace: 0.16, lean: 30 } as const

const drawColumn = (ctx: Ctx, x: number, y: number, rise: number, steam: boolean, east: boolean, seed: number, time: number) => {
  const wind = east ? Math.max(0.35, Math.abs(winterAir.wind)) : winterAir.wind
  const n = detail.lean ? COLUMN.puffs >> 1 : COLUMN.puffs
  const pace = steam ? COLUMN.pace * 1.5 : COLUMN.pace
  for (let i = 0; i < n; i++) {
    const k = (time * pace + i / n + hash2(i, seed, 1301) * 0.08) % 1
    const size = steam ? 2 + Math.round(k * 3) : 3 + Math.round(k * 5)
    // The wind takes it more the higher it gets; a puff wavers on its way.
    const lean = wind * COLUMN.lean * k * k * (steam ? 0.5 : 1)
    const sway = Math.sin(time * 0.9 + i * 2.1 + seed) * (1 + k * 2)
    const alpha = k < 0.12 ? 0.45 + k * 3 : k < 0.5 ? 0.8 : k < 0.72 ? 0.55 : k < 0.88 ? 0.32 : 0.15
    ctx.globalAlpha = steam ? alpha * 0.8 : alpha
    ctx.drawImage(puff(size, steam), Math.round(x + lean + sway - size / 2), Math.round(y - k * rise - size))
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

/** Draws the smoke over a room's roofs (and the carpentry's stovepipe), camera at (`camX`, `camY`). */
export const drawSmoke = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  for (const [i, v] of ventsOf(room, time).entries()) {
    const x = Math.round(v.x - camX)
    const y = Math.round(v.y - camY)
    if (v.vent.pipe) ctx.drawImage(pipe(), x - 3, y)
    drawColumn(ctx, x, y, v.vent.rise, v.vent.steam === true, v.vent.east === true, i * 7 + 3, time)
  }
}
