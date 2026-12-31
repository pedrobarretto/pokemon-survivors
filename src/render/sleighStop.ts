import { dir8, type Dir8, type Vec } from '../engine/math'
import { assetUrl } from '../assets'
import { artImages, blitCentered, context2d, createCanvas, drawable, lazy } from '../engine/pixelart'
import { EMOTES } from './art'
import { shadow } from './draw'
import { presentSprite, type Wrap } from './natalArt'
import { drawNatalPic, drawSleighTeam, loadSleighArt } from './natalMeadow'
import type { Piece } from './plaza'
import { drawPokemon, loadedSprites } from './sprites'

/**
 * The Parada do trenó: Natal 2026's place on the lobby's meadow, north of the
 * partner's home (the plaza is east, the Dojo west, the Estádio south).
 * Delibird waits there beside its sleigh, two Stantler in harness: the way to
 * the Chalé do Delibird. It stands only on the event's days and through the
 * grace (`TitleScene.sleighOut`), drawn in code but for its pictures
 * (`render/natalMeadow.ts`). In the grace the snow is gone: no packed snow
 * under it, no snowy sign, and little potted trees in the pines' places.
 * Pure presentation, like the rest of the lobby.
 */

export const SLEIGH_KEEPER = { dex: 225, name: 'Delibird' } as const

/** Where the stop's feet stand from home (the lobby's resting view center), world px: above a tall phone's top edge. */
export const SLEIGH_OFFSET = { x: 0, y: -350 } as const

/** Where everyone and everything stands, relative to the stop's feet (world px). Within the narrowest phone's view (±97 px). */
const SPOTS = {
  keeper: { x: -30, y: 22, dir: 0 },
  /** Where the partner stands to talk to Delibird. */
  partner: { x: -30, y: 48 },
  sleigh: { x: 8, y: 12 },
  sign: { x: -72, y: 10 },
  pines: [
    { x: -86, y: -18 },
    { x: 84, y: -14 },
  ],
  presents: [
    { x: -58, y: 16, wrap: 'green' },
    { x: -50, y: 24, wrap: 'red' },
    { x: -66, y: 26, wrap: 'blue' },
  ] satisfies readonly { x: number; y: number; wrap: Wrap }[],
} as const

/** The packed snow the stop stands on, and the two tracks its runners left, off to the east. */
const PAD = { x: 0, y: 18, rx: 98, ry: 30 } as const
const TRACKS = { from: 30, to: 150, y: [9, 15] } as const

export type SleighStop = {
  x: number
  y: number
  /** Scene time Delibird last hopped (a greeting) and its facing. */
  hopAt: number
  dir: Dir8
}

export const createSleighStop = (home: Vec): SleighStop => ({ x: home.x + SLEIGH_OFFSET.x, y: home.y + SLEIGH_OFFSET.y, hopAt: -9, dir: 0 })

const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)] as const
const PACKED = ['#dbe6f4', '#d2dff0', '#e3ecf7'].map(rgb)
const RIM = rgb('#b4c5e0')
const RIM_LIGHT = rgb('#f6faff')
const TRACK = rgb('#b9c9e2')

/** A hash of a pixel, 0..1, so the pad's grain is the same every visit. */
const grain = (x: number, y: number) => {
  const n = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
}

/** The pad's pixels, made once: trodden snow, a lit rim up top and a shaded one below, and the runners' tracks leaving east. */
const pad = lazy(() => {
  const w = TRACKS.to + PAD.rx + 1
  const h = PAD.ry * 2 + 1
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const img = ctx.createImageData(w, h)
  const set = (x: number, y: number, c: readonly [number, number, number]) => {
    const i = (y * w + x) * 4
    img.data[i] = c[0]
    img.data[i + 1] = c[1]
    img.data[i + 2] = c[2]
    img.data[i + 3] = 255
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < PAD.rx * 2 + 1; x++) {
      const dx = (x - PAD.rx) / PAD.rx
      const dy = (y - PAD.ry) / PAD.ry
      const d = dx * dx + dy * dy
      if (d > 1 - grain(x, y) * 0.05) continue
      const r = grain(x + 7, y + 3)
      set(x, y, d > 0.9 ? (dy < 0 ? RIM_LIGHT : RIM) : PACKED[r < 0.7 ? 0 : r < 0.88 ? 1 : 2]!)
    }
  }
  // The tracks: two thin lines from under the sleigh, fading out past the pad.
  for (const ty of TRACKS.y) {
    for (let x = PAD.rx + TRACKS.from; x < w; x++) {
      const out = (x - PAD.rx - TRACKS.from) / (TRACKS.to - TRACKS.from)
      if (grain(x, ty) < out * out) continue
      set(x, PAD.ry - PAD.y + SPOTS.sleigh.y + ty - 12, TRACK)
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}, 'lobby')

/** Draws the pad under everyone, when it's in view. */
export const drawSleighGround = (ctx: CanvasRenderingContext2D, s: SleighStop, camX: number, camY: number, w: number, h: number) => {
  if (s.x + TRACKS.to - camX < 0 || s.x - PAD.rx - camX > w || s.y + PAD.y + PAD.ry - camY < 0 || s.y - 90 - camY > h) return
  ctx.drawImage(pad(), Math.round(s.x + PAD.x - PAD.rx - camX), Math.round(s.y + PAD.y - PAD.ry - camY))
}

/** The grace's trees: the café's little potted one, with no snow on it. */
const potted = artImages<'tree'>(() => assetUrl('realm/natal/rooms/cafe-tree.png'))

const drawPotted = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  const img = potted.get('tree')
  if (!img || !drawable(img)) return
  shadow(ctx, x, y - 2, 24)
  ctx.drawImage(img, Math.round(x) - (img.width >> 1), Math.round(y) - img.height)
}

/** Starts the stop's own art loading, without the rest of the winter's (the grace). */
export const loadSleighStop = () => {
  loadSleighArt()
  potted.get('tree')
}

const hop = (since: number, count: number, height: number) => (since < 0 || since >= 0.3 * count ? 0 : Math.round(Math.sin((Math.PI * (since % 0.3)) / 0.3) * height))

/** Delibird hops at scene time `time`, a note over its head. */
export const greetSleighKeeper = (s: SleighStop, time: number) => {
  s.hopAt = time
}

/** Turns Delibird to the partner when it comes close. */
export const stepSleighStop = (s: SleighStop, partner: Vec | null) => {
  const x = s.x + SPOTS.keeper.x
  const y = s.y + SPOTS.keeper.y
  s.dir = partner && Math.hypot(partner.x - x, partner.y - y) < 70 ? dir8(partner.x - x, partner.y - y) : SPOTS.keeper.dir
}

/** The stop's sign, pines and presents, the sleigh with its team and Delibird, for the meadow to sort among the walkers by their feet; `snowy` with the winter up, else as the grace leaves it. */
export const sleighPieces = (s: SleighStop, snowy: boolean): Piece[] => {
  const pieces: Piece[] = []
  if (snowy) {
    const sg = SPOTS.sign
    pieces.push({ y: s.y + sg.y, draw: (ctx, camX, camY, time) => drawNatalPic(ctx, 'sign', s.x + sg.x - camX, s.y + sg.y - camY, time) })
  }
  for (const [i, p] of SPOTS.pines.entries())
    pieces.push({ y: s.y + p.y, draw: (ctx, camX, camY, time) => (snowy ? drawNatalPic(ctx, 'pineLights', s.x + p.x - camX, s.y + p.y - camY, time, 1, 40 + i) : drawPotted(ctx, s.x + p.x - camX, s.y + p.y - camY)) })
  for (const p of SPOTS.presents) {
    pieces.push({
      y: s.y + p.y,
      draw: (ctx, camX, camY) => {
        const sprite = presentSprite(p.wrap)
        ctx.drawImage(sprite, Math.round(s.x + p.x - camX - sprite.width / 2), Math.round(s.y + p.y - camY - sprite.height))
      },
    })
  }
  const sl = SPOTS.sleigh
  // The sleigh waits with nobody in it: Delibird stands out front.
  pieces.push({ y: s.y + sl.y, draw: (ctx, camX, camY, time) => drawSleighTeam(ctx, Math.round(s.x + sl.x - camX), Math.round(s.y + sl.y - camY), time, false, false) })
  const k = SPOTS.keeper
  pieces.push({
    y: s.y + k.y,
    draw: (ctx, camX, camY, time) => {
      const sprite = loadedSprites(SLEIGH_KEEPER.dex)
      if (!sprite) return
      const x = s.x + k.x - camX
      const y = s.y + k.y - camY
      const since = time - s.hopAt
      const lift = hop(since, 2, 4)
      shadow(ctx, x, y, sprite.bodyW)
      drawPokemon(ctx, sprite, 'Idle', s.dir, time, x, y - lift)
      if (since >= 0 && since < 1.4) blitCentered(ctx, EMOTES().note, x, y - sprite.bodyH - lift - 8 - (Math.floor(since * 4) % 2))
    },
  })
  return pieces
}

/** Where the partner stands to talk to Delibird, world px. */
export const sleighSpot = (s: Vec): Vec => ({ x: s.x + SPOTS.partner.x, y: s.y + SPOTS.partner.y })

/** How close (world px) a walker may come to Delibird's feet, and the sleigh's footprint with its team (from the sleigh's feet). */
const ROOM = 11
const TEAM = { left: -26, right: 80, top: -22, bottom: 9 } as const

/** Pushes feet at `v` off Delibird and out of the sleigh and its team, so walkers go around (mutates `v`). */
export const pushOutSleigh = (s: SleighStop, v: Vec) => {
  const k = SPOTS.keeper
  const dx = v.x - s.x - k.x
  const dy = v.y - s.y - k.y
  const dist = Math.hypot(dx, dy)
  if (dist < ROOM) {
    v.x = s.x + k.x + (dist > 1e-6 ? (dx / dist) * ROOM : ROOM)
    v.y = s.y + k.y + (dist > 1e-6 ? (dy / dist) * ROOM : 0)
  }
  const left = s.x + SPOTS.sleigh.x + TEAM.left
  const right = s.x + SPOTS.sleigh.x + TEAM.right
  const top = s.y + SPOTS.sleigh.y + TEAM.top
  const bottom = s.y + SPOTS.sleigh.y + TEAM.bottom
  if (v.x > left && v.x < right && v.y > top && v.y < bottom) {
    if (v.y - top < bottom - v.y) v.y = top
    else v.y = bottom
  }
}

/**
 * Where the camera (its top-left, world px) frames the stop for a `w`×`h`
 * view: the stop two fifths of the way down a tall view, the pines' tops
 * near the top of a shorter one. A short view (a phone held sideways) drops
 * until Delibird and the partner before it stand clear of the dialogue box.
 */
export const sleighFrame = (s: SleighStop, w: number, h: number): Vec => {
  const top = Math.min(s.y - 78 - Math.min(8, h * 0.03), s.y - h * 0.4)
  const partner = s.y + SPOTS.partner.y + 10 - h * 0.66
  return { x: Math.round(s.x - w / 2), y: Math.round(Math.max(top, partner)) }
}
