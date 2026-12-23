import { assetUrl } from '../assets'
import type { ChaletBoxId } from '../data/chaletGifts'
import type { Dir8 } from '../engine/math'
import { artImages, canvasCache, context2d, createCanvas, fromStrings, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { outlined } from './art'
import { presentSprite } from './chaletPresents'
import type { TreeStage } from './natalMeadow'
import { HEAPS, VILLAGE_ART, type VillageArt } from './realmNatalPlazaLayout'
import { walkSheet } from './sprites'

/**
 * The art of Natal 2026's village on the Poké Realm's plaza
 * (`render/realmNatalPlaza.ts` places it): its PixelLab pictures read for
 * their feet, and everything small made here in code, once each: the
 * necklace's candy-cane poles and the gates' tall posts, hooked canes,
 * luminárias, the choir's notes, wreaths and garlands, the
 * presents' heaps (the chalet's own wrappings, `render/chaletPresents.ts`),
 * the snowman going up, and the ice sculptures, each species' own sprite
 * turned to ice (`freeze`).
 */

type Canvas = HTMLCanvasElement

/** A sprite and where its feet are on it (px from its top left): what stands on the ground at the spot it's drawn at. */
export type Standing = { canvas: Canvas; fx: number; fy: number }

/* ---------------- The pictures ---------------- */

const pictures = artImages((id: VillageArt) => assetUrl(`realm/natal/plaza/${VILLAGE_ART[id]}.png`))
const stands = canvasCache<VillageArt, Standing>()
/** The pictures and the sculptures in so far, whether their canvases are kept or were let go of (`canvasCache`): what's baked from them only goes stale when one more lands. */
const landed = { pictures: new Set<VillageArt>(), sculptures: new Set<string>() }

/** Starts the village's pictures loading. */
export const loadVillagePictures = () => {
  for (const id of Object.keys(VILLAGE_ART) as VillageArt[]) pictures.get(id)
}

/** How many of the pictures are in, for what's baked from them to know it's stale. */
export const picturesIn = () => landed.pictures.size

/** A picture standing on the bottom middle of what it paints; null until it's in. */
export const standing = (id: VillageArt): Standing | null => {
  const held = stands.get(id)
  if (held) return held
  const canvas = pictures.copy(id)
  if (!canvas) return null
  const { width: w, height: h } = canvas
  const data = readPixels(context2d(canvas), 0, 0, w, h)?.data
  let [minX, maxX, maxY] = [w, -1, -1]
  if (data) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3]! <= 40) continue
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
  }
  const made = maxX < 0 ? { canvas, fx: w >> 1, fy: h } : { canvas, fx: Math.round((minX + maxX + 1) / 2), fy: maxY + 1 }
  stands.set(id, made)
  landed.pictures.add(id)
  return made
}

/* ---------------- Paint ---------------- */

const made = canvasCache<string, Canvas>()
const keep = (key: string, make: () => Canvas) => {
  let c = made.get(key)
  if (!c) made.set(key, (c = make()))
  return c
}

const SNOW = { top: '#ffffff', body: '#eef4fb', shade: '#c6d5ea', lip: '#aebfdc' } as const
const CANDY = { line: '#6a1420', red: '#d83a3a', redLo: '#a82430', white: '#f6f8fc', whiteLo: '#c6d5ea' } as const
const GOLD = { line: '#8a5a10', body: '#f2b824', light: '#ffe98a' } as const
const PINE = ['#3f9a52', '#2a7a40', '#17542c'] as const
const BOW = { red: '#d83a3a', dark: '#8a1c28' } as const

/** The bulbs' colors, as the town's strings' (`render/realmNatal.ts`): lit, resting, and the glow each throws (r,g,b). */
export const BULBS = [
  { lit: '#ff5a4a', rest: '#b8303a', glow: '255,90,74' },
  { lit: '#ffd84a', rest: '#c8962a', glow: '255,216,74' },
  { lit: '#5fe07a', rest: '#2a9a4c', glow: '95,224,122' },
  { lit: '#5ab4ff', rest: '#3468c8', glow: '90,180,255' },
] as const

/** A star: 1 its outline, 2 gold, 3 its light. */
const STAR = ['...1...', '..121..', '1112111', '1233321', '.12321.', '.12121.', '.11.11.']

export const starSprite = (lit: boolean) => keep(`star:${lit}`, () => fromStrings(STAR, lit ? { 1: '#c88a18', 2: '#ffe060', 3: '#ffffff' } : { 1: GOLD.line, 2: GOLD.body, 3: GOLD.light }))

/**
 * A candy-striped post `tall` px high standing in a dab of snow, a gold ball
 * on top (the necklace's poles) or room for a star (`star`: the gates' tall
 * posts, which also wear a wreath). Its feet are its bottom middle.
 */
export const postSprite = (tall: number, star: boolean): Standing => {
  const wide = star ? 5 : 3
  const w = wide + 8
  const head = star ? 2 : 4
  const canvas = keep(`post:${tall}:${star}`, () => {
    const c = createCanvas(w, tall + head + 2)
    const g = context2d(c)
    const x0 = 4
    g.fillStyle = CANDY.line
    g.fillRect(x0 - 1, head, wide + 2, tall)
    for (let y = 0; y < tall - 1; y++) {
      for (let x = 0; x < wide; x++) {
        const red = (x + y) % 6 < 3
        const lo = x === wide - 1
        g.fillStyle = red ? (lo ? CANDY.redLo : CANDY.red) : lo ? CANDY.whiteLo : CANDY.white
        g.fillRect(x0 + x, head + y, 1, 1)
      }
    }
    if (!star) {
      // The gold ball on top.
      g.fillStyle = GOLD.line
      g.fillRect(x0 - 1, 0, wide + 2, 5)
      g.fillStyle = GOLD.body
      g.fillRect(x0, 1, wide, 3)
      g.fillStyle = GOLD.light
      g.fillRect(x0, 1, 1, 1)
    } else {
      // A wreath a third of the way down.
      const wr = wreathSprite()
      g.drawImage(wr, x0 + (wide >> 1) - (wr.width >> 1), head + 9)
    }
    // The snow it stands in.
    g.fillStyle = SNOW.lip
    g.fillRect(1, tall + head, w - 2, 2)
    g.fillStyle = SNOW.body
    g.fillRect(2, tall + head - 1, w - 4, 2)
    g.fillStyle = SNOW.top
    g.fillRect(3, tall + head - 2, w - 7, 1)
    return c
  })
  return { canvas, fx: 4 + (wide >> 1), fy: tall + head + 1 }
}

/** A little hooked candy cane stuck in the snow: 1 its outline, 2 white, 3 red. */
const CANE = ['..111..', '.13231.', '131.131', '121.111', '131....', '121....', '131....', '121....', '131....', '121....', '131....', '111....']

export const caneSprite = (flip: boolean) => keep(`cane:${flip}`, () => fromStrings(CANE, { 1: CANDY.line, 2: CANDY.white, 3: CANDY.red }, { mirror: flip }))

/** A luminária, a paper lantern on the ground with a candle in it: 1 the bag's edge, 2 the lit paper, 3 the glow, 4 the flame. */
const LUMINARIA = ['.11111.', '1222221', '1223221', '1234321', '1233321', '1222221', '1111111']

export const luminaria = () => keep('luminaria', () => fromStrings(LUMINARIA, { 1: '#a8743a', 2: '#ffe2a0', 3: '#ffc850', 4: '#fff8d0' }))

/** A music note: 1 its ink. */
const NOTES = [
  ['..11.', '..1.1', '..1..', '..1..', '.11..', '111..', '.1...'],
  ['.11111', '.1...1', '.1...1', '.1...1', '11..11', '11..11'],
]
const NOTE_INK = ['#ffffff', '#ffe98a', '#ffc0d4', '#c8f4ff'] as const

/** A note in one of four inks, outlined in night blue so it reads over the snow and the lights alike. */
export const noteSprite = (shape: number, ink: number) => keep(`note:${shape % 2}:${ink % 4}`, () => outlined(fromStrings(NOTES[shape % 2]!, { 1: NOTE_INK[ink % 4]! }), '#22305a'))

/** A small pine wreath with a red bow, nine px across. */
export const wreathSprite = () =>
  keep('wreath', () => {
    const c = createCanvas(9, 10)
    const g = context2d(c)
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const d = Math.hypot(x - 4, y - 4)
        if (d < 1.7 || d > 4.5) continue
        g.fillStyle = d > 3.7 || d < 2.2 ? PINE[2] : x + y < 8 ? PINE[0] : PINE[1]
        g.fillRect(x, y, 1, 1)
      }
    }
    g.fillStyle = '#ff5a4a'
    g.fillRect(2, 2, 1, 1)
    g.fillRect(6, 3, 1, 1)
    g.fillStyle = BOW.dark
    g.fillRect(2, 7, 5, 3)
    g.fillStyle = BOW.red
    g.fillRect(3, 7, 1, 2)
    g.fillRect(5, 7, 1, 2)
    g.fillRect(4, 8, 1, 2)
    return c
  })

/** A garland of pine `w` px long, hanging `sag` px in its middle, a red bow at each end (its bulbs are drawn live). */
export const swagSprite = (w: number, sag: number) =>
  keep(`swag:${w}:${sag}`, () => {
    const c = createCanvas(w, sag + 9)
    const g = context2d(c)
    for (let x = 0; x < w; x++) {
      const y = Math.round(Math.sin((x / (w - 1)) * Math.PI) * sag)
      const r = hash2(x, 5, 1226)
      g.fillStyle = PINE[2]
      g.fillRect(x, y, 1, 4)
      g.fillStyle = PINE[1]
      g.fillRect(x, y + 1, 1, 2)
      if (r < 0.45) {
        g.fillStyle = PINE[0]
        g.fillRect(x, y + 1 + Math.floor(r * 4), 1, 1)
      }
      if (r > 0.8) {
        g.fillStyle = PINE[1]
        g.fillRect(x, y + 4, 1, 1)
      }
    }
    for (const x of [3, w - 4]) {
      g.fillStyle = BOW.dark
      g.fillRect(x - 3, 0, 7, 4)
      g.fillRect(x - 1, 4, 3, 3)
      g.fillStyle = BOW.red
      g.fillRect(x - 2, 1, 2, 2)
      g.fillRect(x + 1, 1, 2, 2)
      g.fillRect(x, 4, 1, 2)
    }
    return c
  })

/** A ball of packed snow `r` px in radius, lit from the top left. */
const snowball = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y)
      if (d > r + 0.4) continue
      g.fillStyle = d > r - 0.6 ? '#7f98c4' : x + y > r * 0.7 ? SNOW.shade : x + y < -r * 0.6 ? SNOW.top : SNOW.body
      g.fillRect(cx + x, cy + y, 1, 1)
    }
  }
}

/** A snowball on its own (the one being rolled), `r` px in radius. */
export const ballSprite = (r: number) =>
  keep(`ball:${r}`, () => {
    const c = createCanvas(r * 2 + 1, r * 2 + 1)
    snowball(context2d(c), r, r, r)
    return c
  })

/** The snowman going up: its two snowballs so far, stick arms already in, no head yet. */
export const halfSnowman = (): Standing => {
  const canvas = keep('halfSnowman', () => {
    const c = createCanvas(27, 30)
    const g = context2d(c)
    snowball(g, 13, 20, 9)
    snowball(g, 13, 8, 7)
    g.fillStyle = '#5a3418'
    g.fillRect(2, 5, 5, 1)
    g.fillRect(2, 3, 1, 2)
    g.fillRect(20, 6, 5, 1)
    g.fillRect(24, 4, 1, 2)
    g.fillStyle = '#2a2a34'
    g.fillRect(13, 6, 1, 1)
    g.fillRect(13, 10, 1, 1)
    return c
  })
  return { canvas, fx: 13, fy: 30 }
}

/* ---------------- Presents ---------------- */

/** A wrapped box standing on its feet. */
export const giftStanding = (box: ChaletBoxId): Standing => {
  const canvas = presentSprite(box)
  return { canvas, fx: canvas.width >> 1, fy: canvas.height }
}

/** Heap `i` of the tree's presents as it stands at the goal's `stage`: the boxes come so far, back to front, on one sprite. */
export const heapSprite = (i: number, stage: TreeStage): Standing => {
  const boxes = HEAPS[i]!.boxes.filter((b) => b.from <= stage)
  const ox = 40
  const oy = 52
  const canvas = keep(`heap:${i}:${stage}`, () => {
    const c = createCanvas(ox * 2, oy + 14)
    const g = context2d(c)
    for (const b of boxes) {
      const art = presentSprite(b.box)
      g.drawImage(art, ox + b.dx - (art.width >> 1), oy + b.dy - (b.lift ?? 0) - art.height)
    }
    return c
  })
  return { canvas, fx: ox, fy: oy }
}

/* ---------------- Ice sculptures ---------------- */

const sheets = artImages((dex: number) => walkSheet(dex)?.url ?? '')
const carved = canvasCache<string, Standing>()

/** The pedestal: a block of pale stone, its top showing, snow lying on it. */
const PLINTH = { w: 20, top: 5, h: 8 } as const

const plinth = (g: CanvasRenderingContext2D, x: number, y: number) => {
  const { w, top, h } = PLINTH
  g.fillStyle = '#3c4a6c'
  g.fillRect(x + 1, y, w - 2, top + h)
  g.fillRect(x, y + 1, w, top + h - 2)
  // Its top, under snow, and its front.
  g.fillStyle = '#eef4fb'
  g.fillRect(x + 1, y + 1, w - 2, top - 1)
  g.fillStyle = '#ffffff'
  g.fillRect(x + 2, y + 1, w - 4, 2)
  g.fillStyle = '#b8c6de'
  g.fillRect(x + 1, y + top, w - 2, h - 1)
  g.fillStyle = '#d2dcee'
  g.fillRect(x + 1, y + top, w - 2, 1)
  g.fillStyle = '#93a4c6'
  g.fillRect(x + w - 4, y + top + 1, 3, h - 2)
  g.fillRect(x + 1, y + top + h - 3, w - 2, 2)
  g.fillStyle = '#eef4fb'
  g.fillRect(x + 3, y + top, 4, 1)
  g.fillRect(x + w - 9, y + top, 5, 1)
}

/** Ice, dark to light: a carving's outline and its deep lines, then its body's four tones. */
const ICE = { line: [28, 58, 116], deep: [46, 92, 160], tones: [[78, 138, 206], [120, 178, 232], [170, 214, 248], [228, 246, 255]] } as const

/**
 * Turns a sprite frame to ice, in place: its own shading told in four tones of
 * ice, spread over the frame's own range of brightness (a yellow Pokémon and a
 * brown one both come out with darks and lights, so the carving reads), its
 * outline and dark lines in deep blue, and streaks of light slanting across
 * it as on a polished block.
 */
const freeze = (px: Uint8ClampedArray, w: number, h: number) => {
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3]! > 96
  const lumAt = (i: number) => (px[i]! * 0.3 + px[i + 1]! * 0.55 + px[i + 2]! * 0.15) / 255
  // The body's brightness, sorted: its quarters are where one tone gives way to the next.
  const body: number[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && lumAt((y * w + x) * 4) >= 0.2) body.push(lumAt((y * w + x) * 4))
  body.sort((a, b) => a - b)
  const cut = (share: number) => body[Math.min(body.length - 1, Math.floor(body.length * share))] ?? 1
  const cuts = [cut(0.22), cut(0.55), cut(0.86)]
  const out = new Uint8ClampedArray(px.length)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue
      const i = (y * w + x) * 4
      const lum = lumAt(i)
      const rim = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)
      // A streak of light every few px, slanting down to the left.
      const streak = (x + y) % 11 === 0 ? 1 : 0
      const tone = Math.min(3, (lum <= cuts[0]! ? 0 : lum <= cuts[1]! ? 1 : lum <= cuts[2]! ? 2 : 3) + streak)
      const c = rim ? ICE.line : lum < 0.2 ? ICE.deep : ICE.tones[tone]!
      out[i] = c[0]
      out[i + 1] = c[1]
      out[i + 2] = c[2]
      out[i + 3] = 255
    }
  }
  px.set(out)
}

/**
 * A species carved in ice, standing on its pedestal: its Walk sheet's first
 * frame facing `facing`, frozen (`freeze`), snow on its head. Null until the
 * sheet is in.
 */
export const sculpture = (dex: number, facing: Dir8): Standing | null => {
  const key = `${dex}:${facing}`
  const held = carved.get(key)
  if (held) return held
  const meta = walkSheet(dex)
  const sheet = meta ? sheets.copy(dex) : null
  if (!meta || !sheet) return null
  const { fw, fh } = meta
  const frame = createCanvas(fw, fh)
  const fctx = context2d(frame)
  fctx.drawImage(sheet, 0, facing * fh, fw, fh, 0, 0, fw, fh)
  const data = readPixels(fctx, 0, 0, fw, fh)
  // The whole sheet was only needed for this one frame.
  sheet.width = sheet.height = 0
  sheets.forget(dex)
  if (!data) return null
  freeze(data.data, fw, fh)
  const px = data.data
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < fw && y < fh && px[(y * fw + x) * 4 + 3]! > 0
  let [minX, maxX, minY, maxY] = [fw, -1, fh, -1]
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      if (!solid(x, y)) continue
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }
  if (maxX < 0) return null
  // Snow lying on its top: the first rows of every column that reaches near the head's height.
  for (let x = minX; x <= maxX; x++) {
    let top = -1
    for (let y = minY; y <= maxY; y++) {
      if (!solid(x, y)) continue
      top = y
      break
    }
    if (top < 0 || top > minY + 4 || !solid(x, top + 3)) continue
    for (const [k, c] of [[1, [255, 255, 255]], [2, [214, 228, 246]]] as const) {
      const i = ((top + k) * fw + x) * 4
      px[i] = c[0]
      px[i + 1] = c[1]
      px[i + 2] = c[2]
    }
  }
  fctx.putImageData(data, 0, 0)
  const wide = maxX - minX + 1
  const tall = maxY - minY + 1
  const w = Math.max(PLINTH.w, wide) + 2
  // The carving stands on the pedestal's top, a little way in from its front edge.
  const sink = PLINTH.top - 2
  const canvas = createCanvas(w, tall - sink + PLINTH.top + PLINTH.h)
  const g = context2d(canvas)
  plinth(g, (w - PLINTH.w) >> 1, tall - sink)
  g.drawImage(frame, minX, minY, wide, tall, (w - wide) >> 1, 0, wide, tall)
  frame.width = frame.height = 0
  const out = { canvas, fx: w >> 1, fy: canvas.height }
  carved.set(key, out)
  landed.sculptures.add(key)
  return out
}

/** Starts the sculptures' sheets loading. */
export const loadSculptures = (dexes: readonly number[]) => {
  for (const dex of dexes) if (walkSheet(dex)) sheets.get(dex)
}

/** How many sculptures are carved, for what's baked from them. */
export const sculpturesIn = () => landed.sculptures.size

/* ---------------- Shadows ---------------- */

/** How flat a piece's shadow lies, as the town's pieces' (`render/realmArt.ts`). */
const SQUASH = 0.28

/** Draws a sprite's shadow, opaque, on a mask (the ground layer lays the whole mask down once, so shadows that overlap don't darken twice). */
export const castShadow = (mask: CanvasRenderingContext2D, s: Standing, x: number, y: number) => {
  const h = Math.max(1, Math.round(s.fy * SQUASH))
  mask.drawImage(s.canvas, 0, 0, s.canvas.width, s.fy, Math.round(x - s.fx) + 2, Math.round(y - h) + 2, s.canvas.width, h)
}
