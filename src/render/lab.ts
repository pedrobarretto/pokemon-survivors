import { assetUrl } from '../assets'
import { dir8, type Dir8, type Vec } from '../engine/math'
import { blitCentered, blitPacked, context2d, createCanvas, drawable, ellipse, lazy } from '../engine/pixelart'
import { EMOTES } from './art'
import { shadow } from './draw'
import { floorSnow, snowyArt } from './natalDress'
import type { Piece } from './plaza'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'

/**
 * The Laboratório Pokémon: the lobby's way to the Pokédex, the guide and the
 * sprite artists' credits (`ui/lab.ts`), a place in the meadow north-west of
 * the partner's home, beyond the Dojo. One building for its three rooms: the
 * lab under the glass dome, the library behind the window of books and the
 * studio with its easel out front, where Smeargle, the painter, keeps the
 * door. The terrace, splashed with its paints, is drawn in code (and cached);
 * the building is a PixelLab PNG (`public/assets/lab/`) standing on it by the
 * bottom center of what it paints, with a snowy twin for Natal's winter.
 * Pure presentation, like the rest of the lobby.
 */

export const LAB_KEEPER = { dex: 235, name: 'Smeargle' } as const
/** The species the Laboratório draws, for the menus' sprite stream to keep. */
export const LAB_DEX = [LAB_KEEPER.dex] as const

/** Where the building's feet stand from home (the lobby's resting view center), world px: clear of the Dojo's yard and, in Natal's winter, of the Parada do trenó. */
export const LAB_OFFSET = { x: -430, y: -330 } as const

/** Where everyone stands, relative to the building's feet (world px): Smeargle beside the double door, the partner before it. */
const SPOTS = {
  keeper: { x: 2, y: 16, dir: 0 },
  partner: { x: 2, y: 40 },
} as const

/** The terrace before the door: a paved ellipse. */
const TERRACE = { x: 0, y: 18, rx: 88, ry: 34 } as const

/** Smeargle's paint on the terrace: splashes (px from its center), each a few overlapping drops. */
const PAINT = [
  { x: 48, y: 4, r: 5, color: '#e0584c' },
  { x: 60, y: 11, r: 4, color: '#4a90d8' },
  { x: 39, y: 14, r: 4, color: '#f0c040' },
  { x: 54, y: 20, r: 3, color: '#58b060' },
  { x: -44, y: 16, r: 4, color: '#4a90d8' },
  { x: -56, y: 8, r: 3, color: '#e0584c' },
] as const

/** The building's PNG once it's in, and its size until then. */
let art: HTMLImageElement | null = null
const SIZE = { w: 119, h: 94 } as const
let asked = false

/** Starts loading the building's PNG and Smeargle's sheets (once): they show up as they arrive. */
const loadLabArt = () => {
  if (asked) return
  asked = true
  void loadSpecies(LAB_KEEPER.dex).catch(() => {})
  const img = new Image()
  img.src = assetUrl('lab/lab.png')
  const landed = () => void (drawable(img) && (art = img))
  void img.decode().then(landed, landed)
}

export type Lab = {
  x: number
  y: number
  /** Scene time Smeargle last hopped (a greeting) and its facing. */
  hopAt: number
  dir: Dir8
}

export const createLab = (home: Vec): Lab => {
  loadLabArt()
  return { x: home.x + LAB_OFFSET.x, y: home.y + LAB_OFFSET.y, hopAt: -9, dir: 0 }
}

const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)] as const
const PAVE = ['#d8cdb4', '#cfc3a8', '#ded5bf', '#c8bb9e'].map(rgb)
const PAVE_EDGE = rgb('#a89878')
const SEAM = rgb('#b9ab8c')

/** A hash of a pixel, 0..1, so the paving's grain is the same every visit. */
const grain = (x: number, y: number) => {
  const n = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
}

/** The paint on terrace px (dx, dy) from its center, or null: round splashes with a ragged rim, flat as the ground is seen. */
const paintAt = (dx: number, dy: number) => {
  for (const p of PAINT) {
    const d = Math.hypot(dx - p.x, (dy - p.y) * 1.6)
    if (d <= p.r - grain(dx + 90, dy + 40) * 1.6 || (d < p.r + 3 && grain(dx + 7, dy + 91) > 0.88)) return p.color
  }
  return null
}

/** The terrace's pixels, made once: small slabs with a darker rim, and the paint. */
const terrace = lazy(() => {
  const { rx, ry } = TERRACE
  const w = rx * 2 + 1
  const h = ry * 2 + 1
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = ((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2
      if (d > 1 - grain(x, y) * 0.04) continue
      // Slabs 12×6, every other row staggered half a slab.
      const row = Math.floor(y / 6)
      const sx = x + (row % 2) * 6
      const slab = PAVE[Math.floor(grain(Math.floor(sx / 12), row) * PAVE.length)]!
      const paint = d < 0.86 ? paintAt(x - rx, y - ry) : null
      const c = paint ? rgb(paint) : d > 0.88 ? PAVE_EDGE : y % 6 === 0 || sx % 12 === 0 ? SEAM : slab
      const i = (y * w + x) * 4
      img.data[i] = c[0]
      img.data[i + 1] = c[1]
      img.data[i + 2] = c[2]
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}, 'lobby')

const SHADOW = 'rgba(30,40,30,0.3)'

/** Draws the terrace and the building's shadow under everyone, when it's in view. */
export const drawLabGround = (ctx: CanvasRenderingContext2D, l: Lab, camX: number, camY: number, w: number, h: number) => {
  const x = l.x + TERRACE.x - camX
  const y = l.y + TERRACE.y - camY
  if (x + TERRACE.rx < 0 || x - TERRACE.rx > w || y + TERRACE.ry < 0 || l.y - SIZE.h - camY > h) return
  blitCentered(ctx, terrace(), x, y)
  // Natal's winter: snow between the slabs and drifts round the terrace.
  const snow = floorSnow('lab', terrace(), (px, py) => Math.hypot((px - TERRACE.rx) / TERRACE.rx, (py - TERRACE.ry) / TERRACE.ry), [SEAM])
  if (snow) blitCentered(ctx, snow, x, y)
  if (art) blitPacked(ctx, ellipse(Math.round(SIZE.w * 0.44), 8, SHADOW), l.x - camX, l.y - camY - 4)
}

/** Height (px) of Smeargle's greeting `since` seconds in: two hops. */
const hop = (since: number) => (since < 0 || since >= 0.6 ? 0 : Math.round(Math.sin((Math.PI * (since % 0.3)) / 0.3) * 4))

/** Smeargle hops at scene time `time`, a note over its head. */
export const greetLabKeeper = (l: Lab, time: number) => {
  l.hopAt = time
}

/** Turns Smeargle to the partner when it comes close. */
export const stepLab = (l: Lab, partner: Vec | null) => {
  const dx = partner ? partner.x - l.x - SPOTS.keeper.x : Infinity
  const dy = partner ? partner.y - l.y - SPOTS.keeper.y : Infinity
  l.dir = Math.hypot(dx, dy) < 70 ? dir8(dx, dy) : SPOTS.keeper.dir
}

/** The building and Smeargle, for the meadow to sort among the wanderers by their feet. */
export const labPieces = (l: Lab): Piece[] => [
  {
    y: l.y,
    draw: (ctx, camX, camY) => {
      if (!art) return
      // Natal's winter draws the building's snowy twin, on the same canvas (`render/natalDress.ts`).
      ctx.drawImage(snowyArt(assetUrl('lab/lab-snow.png')) ?? art, Math.round(l.x - camX - SIZE.w / 2), Math.round(l.y - camY - SIZE.h))
    },
  },
  {
    y: l.y + SPOTS.keeper.y,
    draw: (ctx, camX, camY, time) => {
      const sprite = loadedSprites(LAB_KEEPER.dex)
      if (!sprite) return
      const x = l.x + SPOTS.keeper.x - camX
      const y = l.y + SPOTS.keeper.y - camY
      const since = time - l.hopAt
      const lift = hop(since)
      shadow(ctx, x, y, sprite.bodyW)
      drawPokemon(ctx, sprite, 'Idle', l.dir, time, x, y - lift)
      if (since >= 0 && since < 1.6) blitCentered(ctx, EMOTES().note, x, y - sprite.bodyH - lift - 8 - (Math.floor(since * 3) % 2))
    },
  },
]

/** Where the partner stands to talk to Smeargle, world px. */
export const labSpot = (l: Vec): Vec => ({ x: l.x + SPOTS.partner.x, y: l.y + SPOTS.partner.y })

/** How close (world px) a walker may come to Smeargle's feet, and to the building's walls. */
const ROOM = 11
const WALL = 8

/** Pushes feet at `v` off Smeargle and out of the building's footprint (and the ground behind it), so walkers go around (mutates `v`). */
export const pushOutLab = (l: Lab, v: Vec) => {
  const kx = l.x + SPOTS.keeper.x
  const ky = l.y + SPOTS.keeper.y
  const dist = Math.hypot(v.x - kx, v.y - ky)
  if (dist < ROOM) {
    const [ux, uy] = dist > 1e-6 ? [(v.x - kx) / dist, (v.y - ky) / dist] : [1, 0]
    v.x = kx + ux * ROOM
    v.y = ky + uy * ROOM
  }
  const half = SIZE.w / 2 + WALL
  const top = l.y - SIZE.h - WALL
  const bottom = l.y + 6
  if (v.y <= top || v.y >= bottom || Math.abs(v.x - l.x) >= half) return
  const side = half - Math.abs(v.x - l.x)
  const up = v.y - top
  const down = bottom - v.y
  if (up < side && up < down) v.y = top
  else if (down < side) v.y = bottom
  else v.x = l.x + Math.sign(v.x - l.x || 1) * half
}

/**
 * Where the camera (its top-left, world px) frames the Laboratório for a
 * `w`×`h` view, as `lotFrame` frames a plaza shop: under the top on portrait
 * screens (the sheet and Smeargle's box below it), on the left beside the
 * sheet elsewhere.
 */
export const labFrame = (l: Lab, w: number, h: number): Vec => {
  if (h > w * 1.1) return { x: Math.round(l.x - w / 2), y: l.y - Math.min(SIZE.h + 8, Math.round(h * 0.33)) }
  const left = Math.round(Math.max(w * 0.27, SIZE.w / 2 + 20))
  const feet = Math.round(Math.min(h - 48, Math.max(h * 0.5, SIZE.h + 12)))
  return { x: l.x - left, y: l.y - feet }
}
