import { blitCentered, blitEllipse, blitPacked, context2d, createCanvas, glow, textSprite, type PixelSprite } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import { ENEMIES } from '../data/enemies'
import type { MapEventOf } from '../game/mapEvents'
import { art, lazy, outlined, toIconUrl } from './art'
import { presentChip } from './christmasRunArt'
import { detail } from './quality'
import { drawPokemon, loadedSprites } from './sprites'
import { dashedRing } from './strokes'

/**
 * A Christmas run's map events on the ground (`game/christmasEvents.ts`): the
 * Pinheiro de luzes and the Delibird viajante, code-authored. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- Pinheiro de luzes ---------------- */

/** The pine's three tiers of boughs, top to bottom: where each starts and ends (rows) and how wide it gets (px each side of the trunk). */
const TIERS = [
  { apex: 5, base: 15, half: 6 },
  { apex: 11, base: 23, half: 9 },
  { apex: 18, base: 31, half: 12 },
] as const
const PINE_W = 27
const PINE_H = 36
const PINE_CX = 13

/** Boughs lit, in the light, in shade and under the tier above; snow lit and shaded; the trunk. */
const PINE = { lit: '#4aa860', body: '#2f8a4a', shade: '#1f6a3c', under: '#16502e', snow: '#ffffff', snowShade: '#cfe0f2', trunk: '#6b4426', trunkShade: '#4a2c16' } as const

/** Half the width of tier `t` at row `y`, its lower edge ragged like boughs. */
const tierHalf = (t: (typeof TIERS)[number], y: number) => {
  if (y < t.apex || y > t.base) return -1
  const k = (y - t.apex) / (t.base - t.apex)
  return Math.round(k * t.half + (y === t.base ? -1 : 0))
}

/** The tier a pixel of the tree belongs to (the topmost one drawn there), or -1 off the boughs. */
const tierAt = (x: number, y: number) => {
  for (let i = 0; i < TIERS.length; i++) {
    const half = tierHalf(TIERS[i]!, y)
    // The lowest rows of a tier hang in tufts.
    if (half >= 0 && Math.abs(x - PINE_CX) <= half - (y >= TIERS[i]!.base - 1 && (x + i) % 3 === 0 ? 1 : 0)) return i
  }
  return -1
}

/** The pine, sculpted pixel by pixel: boughs lit from the left, snow lying on each tier, a short trunk. */
const sculptPine = (): PixelSprite => {
  const canvas = createCanvas(PINE_W, PINE_H)
  const ctx = context2d(canvas)
  const put = (x: number, y: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, 1, 1)
  }
  for (let y = 32; y < PINE_H; y++) for (let x = PINE_CX - 1; x <= PINE_CX + 1; x++) put(x, y, x === PINE_CX + 1 ? PINE.trunkShade : PINE.trunk)
  for (let y = 0; y < PINE_H; y++) {
    for (let x = 0; x < PINE_W; x++) {
      const i = tierAt(x, y)
      if (i < 0) continue
      const t = TIERS[i]!
      const half = tierHalf(t, y)
      const side = (x - PINE_CX) / Math.max(1, half)
      // Snow lies on the top of each tier: its apex, and its shoulders where the tier above doesn't cover them.
      const above = tierAt(x, y - 1)
      const above2 = tierAt(x, y - 2)
      if (above !== i && above < 0) put(x, y, PINE.snow)
      else if (above2 !== i && above2 < 0) put(x, y, side > 0.2 ? PINE.snowShade : PINE.snow)
      else if (y >= t.base - 1) put(x, y, PINE.under)
      else put(x, y, side < -0.35 ? PINE.lit : side > 0.4 || hash2(x, y, 25) < 0.12 ? PINE.shade : PINE.body)
    }
  }
  return outlined(canvas, '#12301f')
}

/** The bulbs on the pine, bottom garland first: (x, y) on the sculpted sprite (before its outline) and each one's color. */
const BULBS: ReadonlyArray<readonly [number, number, number]> = TIERS.slice()
  .reverse()
  .flatMap((t, row) => {
    const count = 3 + (2 - row)
    return Array.from({ length: count }, (_, i): readonly [number, number, number] => {
      const k = count === 1 ? 0.5 : i / (count - 1)
      // Each garland hangs across its tier, sagging from left to right.
      const y = Math.round(t.apex + (t.base - t.apex) * (0.5 + 0.28 * k))
      const half = tierHalf(t, y) - 1
      return [Math.round(PINE_CX - half + 2 * half * k), y, (i + row * 2) % 4]
    })
  })

const BULB_COLORS = ['#ffd84a', '#ff5a52', '#58c8ff', '#7ae87a'] as const

/** A five-point star for the top: dull until the lights come on. */
const STAR = ['..1..', '.121.', '12221', '.121.', '.1.1.']

const PINE_ART = lazy(() => ({
  tree: sculptPine(),
  starOff: art(STAR, { 1: '#8c8468', 2: '#b4ac8c' }, '#3a3626'),
  starOn: art(STAR, { 1: '#f2b824', 2: '#fff6c0' }, '#6a4a08'),
  glow: glow(26, '#ffd070', 0.22),
  twinkle: art(['.1.', '121', '.1.'], { 1: '#fff6c8', 2: '#ffffff' }),
}))

export const pineIcon = () => toIconUrl('natal:pine', () => PINE_ART().tree)

/** The pine's small sign in an edge arrow. */
const PINE_MARK = lazy(() => art(['..5..', '..2..', '.222.', '.121.', '22222', '21212', '..4..'], { 1: '#ffd84a', 2: '#2f8a4a', 4: '#6b4426', 5: '#f2b824' }, '#12301f'))
export const pineMark = () => PINE_MARK()

/**
 * The Pinheiro de luzes: dark until someone stands by it, its bulbs coming on
 * from the bottom garland up as `glow` fills; lit, they chase each other, the
 * star shines and the snow around it catches the light.
 */
export const drawLightPine = (ctx: Ctx, ev: MapEventOf<'lightPine'>, t: number) => {
  const a = PINE_ART()
  const s = ev.state
  const lit = s.lit > 0
  const x = Math.round(ev.x)
  const y = Math.round(ev.y)
  const left = x - Math.floor(a.tree.width / 2)
  const top = y - a.tree.height + 3
  // Where to stand, until it's lit.
  if (!lit && ev.gone < 0) dashedRing(ctx, x, y, CHRISTMAS_RUN.pine.radius, t * 1.5, ['#ffd84a', '#ffffff'], 0.3, 0.55)
  blitEllipse(ctx, 9, 3, 'rgba(16,40,24,0.32)', x, y)
  if (lit && !detail.lean) {
    ctx.globalCompositeOperation = 'lighter'
    blitCentered(ctx, a.glow, x, y - 14)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.drawImage(a.tree, left, top)
  const on = lit ? BULBS.length : Math.floor(s.glow * BULBS.length + 0.001)
  for (let i = 0; i < BULBS.length; i++) {
    const [bx, by, c] = BULBS[i]!
    // The sprite's outline shifts everything a pixel.
    const px = left + 1 + bx
    const py = top + 1 + by
    if (i >= on) {
      ctx.fillStyle = '#3a4a44'
      ctx.fillRect(px, py, 1, 1)
      continue
    }
    // Lit, the bulbs chase along the garlands; while they come on they just glow.
    const bright = !lit || (Math.floor(t * 5) + i) % 3 !== 0
    ctx.fillStyle = bright ? BULB_COLORS[c]! : '#7a6a3a'
    ctx.fillRect(px, py, 2, 2)
    if (bright) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(px, py, 1, 1)
    }
  }
  const star = lit ? a.starOn : a.starOff
  ctx.drawImage(star, x - Math.floor(star.width / 2), top - 2)
  if (lit && (t * 2 + ev.id * 0.3) % 1 < 0.35) blitCentered(ctx, a.twinkle, x + (Math.floor(t * 2) % 2 ? 4 : -4), top - 1)
}

/* ---------------- Delibird viajante ---------------- */

const DELIBIRD_DEX = ENEMIES.delibird.dex

/** The price tag's plate over Delibird: a small dark board, the present and its number on it. */
const TAG = lazy(() => art(['.111111111111111111.', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '12222222222222222221', '.111111111111111111.', '.........11.........', '..........1.........'], { 1: '#2a1c2c', 2: '#f8f0dc' }))

/** The present in the tag and in the edge arrow: the HUD's, drawn small. */
const TAG_PRESENT = lazy(() => art(['.4.4.', '11411', '12421', '14441', '12421', '11111'], { 1: '#6a1420', 2: '#d83a3a', 4: '#f2b824' }))
export const courierMark = () => TAG_PRESENT()

export const courierIcon = presentChip

/**
 * The Delibird viajante: Delibird itself (its sheet, facing whoever is near)
 * over the ring to stand in, the arc of the trade filling round it and its
 * price on a tag above: that many presents out of the run's sack. Nothing but
 * the ring while its sheet is still on the way.
 */
export const drawCourier = (ctx: Ctx, ev: MapEventOf<'courier'>, t: number, sack: number) => {
  const C = CHRISTMAS_RUN.courier
  const s = ev.state
  const x = Math.round(ev.x)
  const y = Math.round(ev.y)
  const short = sack < C.cost
  if (ev.gone < 0) {
    dashedRing(ctx, x, y, C.radius, t * 1.5, short ? ['#8a8a98', '#d8d8e0'] : ['#d83a3a', '#ffffff'], 0.35, 0.55)
    // The trade filling, clockwise from the top.
    if (s.stand > 0) {
      const k = Math.min(1, s.stand / C.stand)
      const steps = Math.ceil(C.radius * Math.PI * 3)
      ctx.fillStyle = '#f2b824'
      for (let i = 0; i <= steps * k; i++) {
        const a = -Math.PI / 2 + (i / steps) * Math.PI * 2
        ctx.fillRect(Math.round(x + Math.cos(a) * C.radius), Math.round(y + Math.sin(a) * C.radius * 0.55), 2, 2)
      }
    }
  }
  const sprites = loadedSprites(DELIBIRD_DEX)
  let head = y - 22
  if (sprites) {
    blitEllipse(ctx, Math.max(4, Math.round(sprites.bodyW * 0.36)), 2, 'rgba(16,40,16,0.3)', x, y)
    drawPokemon(ctx, sprites, 'Idle', s.dir, ev.age, x, y, {})
    head = y - sprites.bodyH - 4
  }
  if (ev.gone >= 0) return
  // The tag bobs over its head: the present, then the price (grey while the sack is short).
  const tag = TAG()
  const ty = head - tag.height + Math.round(Math.sin(t * 3 + ev.id) * 1.2)
  const tx = x - Math.floor(tag.width / 2)
  ctx.drawImage(tag, tx, ty)
  ctx.drawImage(TAG_PRESENT(), tx + 3, ty + 3)
  blitPacked(ctx, textSprite(String(C.cost), short ? '#8a8a98' : '#b8232e', '#f8f0dc'), tx + 14, ty + 6)
}
