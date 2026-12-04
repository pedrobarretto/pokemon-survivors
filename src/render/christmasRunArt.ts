import { blitCentered, blitEllipse, context2d, createCanvas, glow } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { art, lazy, toIconUrl } from './art'
import { detail } from './quality'

/**
 * A Christmas run's art (Natal 2026, `game/christmasRun.ts`), code-authored:
 * the present foes leave, the snowman among the breakables, the presents the
 * Nevasca blows in and the Christmas Night's aurora. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- The present ---------------- */

/** The present on the ground, Delibird's red under a golden bow: 1 the box's edge, 2 the paper, 3 the lid's light, 4 the ribbon, 5 its shine, 6 the paper in shade. */
const PRESENT = [
  '.44...44.',
  '4554.4554',
  '.4444444.',
  '111141111',
  '133345331',
  '111141111',
  '.1224221.',
  '.1444441.',
  '.1224261.',
  '.1111111.',
]
const PRESENT_COLORS = { 1: '#6a1420', 2: '#d83a3a', 3: '#f27a6a', 4: '#f2b824', 5: '#ffe98a', 6: '#a82430' } as const

const PRESENT_ART = lazy(() => art(PRESENT, PRESENT_COLORS))

/** The present's warm light in the Christmas Night, added over the dark. */
const PRESENT_GLOW = lazy(() => glow(8, '#ffc860', 0.14))

/** A present's light at (x, y) on the Christmas Night (after the night falls, so the sack's coin still catches the eye). */
export const drawPresentGlow = (ctx: Ctx, x: number, y: number) => blitCentered(ctx, PRESENT_GLOW(), Math.round(x), Math.round(y))

/** The light a Pokémon carries through the Christmas Night, so the fight around it reads. */
const LANTERN = lazy(() => glow(60, '#ffe2b0', 0.07))

export const drawNightLantern = (ctx: Ctx, x: number, y: number) => blitCentered(ctx, LANTERN(), Math.round(x), Math.round(y))

/** The present's glint, now and then: a four-point twinkle. */
const GLINT = lazy(() => art(['.1.', '121', '.1.'], { 1: '#fff6c8', 2: '#ffffff' }))

/** How long (s) a present from the sky takes to land, and how high (px) it starts. */
const FALL = { time: 0.7, height: 96 } as const

/** How far above its spot (px) a present from the sky still is at `age` seconds; 0 once landed (or pulled in). */
export const presentDrop = (age: number, attracted: boolean) => {
  if (attracted || age >= FALL.time) return 0
  const left = 1 - age / FALL.time
  return Math.round(left * left * FALL.height)
}

/** A present on the ground at (x, y), or still on its way down from the sky (`drop` px up, over its growing shadow). */
export const drawPresent = (ctx: Ctx, id: number, x: number, y: number, t: number, drop = 0) => {
  if (drop > 0) {
    const near = 1 - drop / FALL.height
    blitEllipse(ctx, 1 + Math.round(near * 3), 1, 'rgba(16,24,40,0.3)', Math.round(x), Math.round(y + 4))
  }
  blitCentered(ctx, PRESENT_ART(), x, y - drop)
  if (drop === 0 && (t * 1.3 + id * 0.37) % 2.4 < 0.18) blitCentered(ctx, GLINT(), x + 3, y - 4)
}

/** The present as a small icon (the HUD's counter, the results' chip, toasts). */
export const presentChip = () => toIconUrl('natal:presentSmall', () => art(PRESENT, PRESENT_COLORS))

/* ---------------- The snowman ---------------- */

/**
 * A snowman in a bucket hat and a scarf: 1 the snow's edge, 2 the snow, 3 its
 * shade, 4 the carrot, 5 the hat, 6 the hat's band and the scarf, 7 coal, 8
 * the twig arms, 9 the scarf in shade.
 */
const SNOWMAN = [
  '.....55555.....',
  '.....55555.....',
  '.....66666.....',
  '...555555555...',
  '....1222221....',
  '...122222231...',
  '...127227231...',
  '...122244431...',
  '...122222331...',
  '..66666666661..',
  '.8.1966666931.8',
  '.8812222669188.',
  '..812272222318.',
  '..122222222331.',
  '..122272222331.',
  '..122222223331.',
  '...1222233331..',
  '....11111111...',
]
const SNOWMAN_COLORS = { 1: '#8aa8cc', 2: '#ffffff', 3: '#cfe0f2', 4: '#f08030', 5: '#38405c', 6: '#d83a3a', 7: '#28283c', 8: '#7a5030', 9: '#a82430' } as const

const SNOWMAN_ART = lazy(() => art(SNOWMAN, SNOWMAN_COLORS, '#3a4a6c'))

/** The snowman among the breakables, on its shadow; its scarf's end flutters now and then. `x` carries the hit wobble. */
export const drawSnowman = (ctx: Ctx, x: number, y: number, id: number, t: number) => {
  blitEllipse(ctx, 7, 2, 'rgba(24,40,72,0.3)', Math.round(x), Math.round(y))
  const s = SNOWMAN_ART()
  ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height + 2))
  // A snowflake settles on it now and then.
  if (!detail.lean && (t * 0.9 + id * 0.53) % 3.2 < 0.3) blitCentered(ctx, GLINT(), x - 5, y - 15)
}

export const snowmanIcon = () => toIconUrl('natal:snowman', SNOWMAN_ART)

/* ---------------- Nevasca de presentes ---------------- */

/** One flake per this many px² of view while the Nevasca blows: a thick snow driven sideways. */
const FLURRY_AREA = 150

/**
 * The Nevasca de presentes over a `w` × `h` view: thick snow driven across
 * the screen, the near flakes streaking, each a pure function of the clock;
 * `share` fades it in and out (0..1). A lean frame draws a third of the flakes.
 */
export const drawFlurry = (ctx: Ctx, w: number, h: number, time: number, share: number) => {
  if (share <= 0) return
  const count = Math.round(((w * h) / FLURRY_AREA) * share * (detail.lean ? 0.34 : 1))
  const spanY = h + 12
  const spanX = w + 40
  // The air goes white with it.
  ctx.fillStyle = `rgba(232,242,252,${(0.1 * share).toFixed(3)})`
  ctx.fillRect(0, 0, w, h)
  // Far flakes first (small and slower), then the near ones (streaks leaning with the wind).
  for (const near of [false, true]) {
    ctx.fillStyle = near ? '#ffffff' : '#eef5fc'
    for (let i = 0; i < count; i++) {
      if (hash2(i, 2, 2512) < 0.38 !== near) continue
      const fall = (near ? 92 : 54) + hash2(i, 1, 2512) * 46
      const y = Math.round(((hash2(i, 3, 2512) * spanY + time * fall) % spanY) - 6)
      const x = Math.round(((hash2(i, 4, 2512) * spanX + time * fall * 1.25 + Math.sin(time * 2 + i) * 4) % spanX) - 20)
      if (near) {
        ctx.fillRect(x, y, 2, 2)
        ctx.fillRect(x - 2, y - 1, 2, 1)
      } else ctx.fillRect(x, y, 2, 1)
    }
  }
}

/* ---------------- The Christmas Night's aurora ---------------- */

/** The Christmas Night's moonlight, multiplied over the world: the snow turns blue rather than just darker, and the aurora has a night to glow in. */
const NIGHT_MOON = '#a9b7ee'

/** Night over a `w` × `h` view (view px), under the aurora: a clear, cold one, light enough for the fight to read. */
export const drawChristmasNight = (ctx: Ctx, w: number, h: number) => {
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = NIGHT_MOON
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
}

/** The aurora's light from a ribbon's bright edge up its trail: green, teal, blue, violet (RGB). */
const AURORA = [
  [72, 240, 150],
  [64, 216, 208],
  [104, 140, 248],
  [176, 112, 240],
] as const

/** 4×4 Bayer order: the aurora's light steps down in hard pixels, never a gradient. */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** The aurora's ribbons: one every `gap` px across the map, each a wavy edge `edge` px sharp below and trailing `trail` px above. */
const RIBBON = { gap: 250, edge: 9, trail: 78, levels: 4, alpha: 20 } as const

/** How much of the camera's travel the aurora follows: it hangs in the sky, so the ground slides under it. */
const AURORA_PARALLAX = 0.4

let auroraBuffer: { w: number; h: number; canvas: HTMLCanvasElement; ctx: Ctx; img: ImageData } | null = null

/**
 * The aurora over a `w` × `h` view on the Christmas Night (view px, after
 * `drawChristmasNight`): ribbons of light drifting across the map, each a
 * bright wavy edge with rays trailing off it, green into violet. Worked out
 * on a coarse grid (2 px cells, 4 on a lean frame) and added over the world in
 * a few dithered steps, so it stays pixel art and the fight reads through it.
 */
export const drawAurora = (ctx: Ctx, w: number, h: number, time: number, camX = 0, camY = 0) => {
  const cell = detail.lean ? 4 : 2
  const bw = Math.ceil(w / cell)
  const bh = Math.ceil(h / cell)
  if (!auroraBuffer || auroraBuffer.w !== bw || auroraBuffer.h !== bh) {
    const canvas = createCanvas(bw, bh)
    const bctx = context2d(canvas)
    auroraBuffer = { w: bw, h: bh, canvas, ctx: bctx, img: bctx.createImageData(bw, bh) }
  }
  const { canvas, ctx: bctx, img } = auroraBuffer
  const data = img.data
  const ox = camX * AURORA_PARALLAX
  const oy = camY * AURORA_PARALLAX
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      const i = (by * bw + bx) * 4
      const x = bx * cell + ox
      const y = by * cell + oy
      // Along a ribbon and across it: they run a little off the horizontal.
      const u = x * 0.94 + y * 0.34
      const s = y * 0.94 - x * 0.34 + time * 3
      const n = Math.floor(s / RIBBON.gap)
      const across = s - n * RIBBON.gap - RIBBON.gap / 2
      const d = across - 36 * Math.sin(u * 0.011 + time * 0.21 + n * 1.7) - 15 * Math.sin(u * 0.027 - time * 0.33 + n * 0.6)
      // Below its edge a ribbon ends at once; above it, its rays trail off.
      const fade = d > 0 ? 1 - d / RIBBON.edge : 1 + d / RIBBON.trail
      if (fade <= 0) {
        data[i + 3] = 0
        continue
      }
      const rays = 0.6 + 0.4 * Math.sin(u * 0.085 + n * 3 + time * 0.9 + Math.sin(u * 0.013 + time * 0.2) * 2)
      const light = fade * rays * RIBBON.levels
      const level = Math.floor(light) + ((light % 1) * 16 > BAYER4[(by & 3) * 4 + (bx & 3)]! ? 1 : 0)
      if (level <= 0) {
        data[i + 3] = 0
        continue
      }
      const c = AURORA[Math.min(AURORA.length - 1, Math.floor(Math.max(0, -d / RIBBON.trail) * AURORA.length))]!
      data[i] = c[0]
      data[i + 1] = c[1]
      data[i + 2] = c[2]
      data[i + 3] = Math.min(RIBBON.levels, level) * RIBBON.alpha
    }
  }
  bctx.putImageData(img, 0, 0)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.globalCompositeOperation = 'lighter'
  ctx.drawImage(canvas, 0, 0, bw, bh, 0, 0, bw * cell, bh * cell)
  ctx.restore()
}
