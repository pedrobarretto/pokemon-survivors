import { GOLDEN_BOX, type ChaletBoxId } from '../data/chaletGifts'
import { PRESENT_COLORS } from '../data/natalIcons'
import { canvasCache, context2d, createCanvas } from '../engine/pixelart'

/**
 * The Chalé do Delibird's presents, drawn in code: each of the fourteen boxes
 * and the golden one has a shape, a paper and a bow of its own (`WRAPS`), and
 * the shape hints at what's inside (a pouch, a sweet's twisted wrapper, an
 * egg, a roll of wallpaper…). Painted once per box at world size, wrapped or
 * torn open, in the event's present colors (`PRESENT_COLORS`) and a few more;
 * the opening scene draws the same sprites upscaled.
 */

type Ramp = readonly [light: string, mid: string, dark: string]

/** A present's body: a box seen from the front with its lid's top showing, an upright tin, a roll lying down (`candy`: its ends twisted), or a soft parcel (its half widths, row by row from the top). */
type Shape = { kind: 'box'; w: number; h: number; d: number } | { kind: 'tin'; w: number; h: number } | { kind: 'roll'; w: number; h: number; candy?: true } | { kind: 'soft'; rows: readonly number[] }

type Pattern = 'plain' | 'stripes' | 'diagonal' | 'dots' | 'checks' | 'stars' | 'flakes' | 'zigzag' | 'diamonds'

/** `band`: how the ribbon runs (`neck`: tied round a pouch's neck). `bow`: on top, and how big. */
type Wrap = { shape: Shape; paper: Ramp; ribbon: Ramp; outline: string; pattern: Pattern; accent?: string; band: 'cross' | 'vertical' | 'horizontal' | 'neck' | 'none'; bow: 'big' | 'small' | 'none' }

const C = PRESENT_COLORS
const PINK: Ramp = ['#ffb8d8', '#f078a8', '#b04878']
const TEAL: Ramp = ['#78e0d0', '#30a8a0', '#187070']
const ORANGE: Ramp = ['#ffc070', '#f08830', '#b05818']
const KRAFT: Ramp = ['#e0b888', '#c09058', '#8a6038']
const NAVY: Ramp = ['#5870c8', '#304890', '#182858']
const MINT: Ramp = ['#c8f8d8', '#88d8a8', '#489870']
const ICE: Ramp = ['#e8f8ff', '#a8d8f8', '#6098d0']
const WHITE: Ramp = C.presentWhite.paper
const RED: Ramp = C.present.paper
const GOLD: Ramp = C.present.ribbon
const GREEN: Ramp = C.presentGreen.paper
const SILVER: Ramp = C.presentBlue.ribbon

const box = (w: number, h: number, d: number): Shape => ({ kind: 'box', w, h, d })

/** A pouch: a narrow neck over a round belly. */
const POUCH = [3, 4, 4, 2, 2, 4, 6, 7, 8, 8, 8, 8, 7, 6]
/** An egg standing: narrow on top, widest below the middle. */
const EGG = [2, 4, 5, 6, 7, 7, 8, 8, 8, 8, 7, 7, 6, 4]
/** A soft, lumpy parcel (something stuffed inside). */
const LUMP = [3, 5, 4, 6, 8, 9, 10, 10, 10, 10, 9, 9, 8]

/**
 * Every box's wrapping, by id. The shapes hint at the contents of
 * `CHALET_PRIZES` in order (a pouch of ₽, a sweet, an egg-shaped tin, a tall
 * tin, a tiny cap box, an icy cube, two wrapped eggs, a flat frame, a roll, a
 * starry box, a big crate, a soft parcel, a jewel box): when a prize changes
 * its box, change the shape with it.
 */
const WRAPS: Record<ChaletBoxId, Wrap> = {
  b01: { shape: { kind: 'soft', rows: POUCH }, paper: KRAFT, ribbon: RED, outline: '#3a2414', pattern: 'plain', band: 'neck', bow: 'small' },
  b02: { shape: { kind: 'roll', w: 20, h: 9, candy: true }, paper: C.presentBlue.paper, ribbon: WHITE, outline: C.presentBlue.outline, pattern: 'diagonal', accent: '#ffffff', band: 'none', bow: 'none' },
  b03: { shape: { kind: 'tin', w: 13, h: 14 }, paper: WHITE, ribbon: RED, outline: C.presentWhite.outline, pattern: 'dots', accent: '#f86858', band: 'vertical', bow: 'big' },
  b04: { shape: { kind: 'tin', w: 11, h: 19 }, paper: TEAL, ribbon: GOLD, outline: '#0c3838', pattern: 'stripes', band: 'horizontal', bow: 'small' },
  b05: { shape: box(9, 6, 3), paper: ORANGE, ribbon: GREEN, outline: '#48200c', pattern: 'plain', band: 'cross', bow: 'small' },
  b06: { shape: box(12, 10, 4), paper: ICE, ribbon: SILVER, outline: '#203860', pattern: 'flakes', accent: '#ffffff', band: 'cross', bow: 'big' },
  b07: { shape: { kind: 'soft', rows: EGG }, paper: GREEN, ribbon: RED, outline: C.presentGreen.outline, pattern: 'dots', accent: '#c8f8d8', band: 'horizontal', bow: 'big' },
  b08: { shape: { kind: 'soft', rows: EGG }, paper: PINK, ribbon: WHITE, outline: '#501830', pattern: 'zigzag', accent: '#ffffff', band: 'horizontal', bow: 'big' },
  b09: { shape: box(22, 15, 2), paper: C.presentPurple.paper, ribbon: GOLD, outline: C.presentPurple.outline, pattern: 'diamonds', accent: '#d8b8ff', band: 'cross', bow: 'small' },
  b10: { shape: { kind: 'roll', w: 26, h: 7 }, paper: MINT, ribbon: RED, outline: '#184830', pattern: 'checks', accent: '#ffffff', band: 'vertical', bow: 'small' },
  b11: { shape: box(14, 12, 5), paper: NAVY, ribbon: GOLD, outline: '#080c28', pattern: 'stars', accent: '#fff088', band: 'cross', bow: 'big' },
  b12: { shape: box(24, 18, 7), paper: RED, ribbon: GOLD, outline: C.present.outline, pattern: 'stripes', band: 'cross', bow: 'big' },
  b13: { shape: { kind: 'soft', rows: LUMP }, paper: RED, ribbon: WHITE, outline: C.present.outline, pattern: 'dots', accent: '#ffffff', band: 'vertical', bow: 'big' },
  b14: { shape: box(10, 8, 4), paper: ['#f8f0ff', '#d0b8f0', '#9070c0'], ribbon: C.presentPurple.paper, outline: '#281040', pattern: 'diamonds', accent: '#ffffff', band: 'vertical', bow: 'small' },
  golden: { shape: box(22, 17, 8), paper: C.presentGold.paper, ribbon: RED, outline: C.presentGold.outline, pattern: 'stars', accent: '#fffbe0', band: 'cross', bow: 'big' },
}

/** The present that is a Ditto: a lilac box with nothing given away (its face comes and goes, `drawDittoFace`). */
const DITTO_WRAP: Wrap = { shape: box(14, 11, 4), paper: ['#e0c8f8', '#c098e8', '#8860b8'], ribbon: PINK, outline: '#382058', pattern: 'plain', band: 'cross', bow: 'big' }

const BOW_BIG = ['.22...22.', '2112.2112', '211232112', '.2223222.', '..2...2..']
const BOW_SMALL = ['.2...2.', '2123212', '.2.3.2.']

/** Room the bow takes above the body, and the outline's margin all round. */
const MARGIN = 1

type Grid = { w: number; h: number; px: (string | null)[] }

const patternAt = (p: Pattern, x: number, y: number): boolean => {
  switch (p) {
    case 'plain':
      return false
    case 'stripes':
      return x % 4 < 2
    case 'diagonal':
      return (x + y) % 5 < 2
    case 'dots':
      return x % 4 === 1 && y % 4 === (x % 8 < 4 ? 1 : 3)
    case 'checks':
      return (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0
    case 'stars':
      return (x % 6 === 2 && y % 5 === 1) || (x % 6 === 5 && y % 5 === 3)
    case 'flakes': {
      const lx = x % 6
      const ly = y % 6
      return (lx === 2 && ly >= 1 && ly <= 3) || (ly === 2 && lx >= 1 && lx <= 3)
    }
    case 'zigzag':
      return (y + Math.abs((x % 6) - 3)) % 4 === 0
    case 'diamonds':
      return Math.abs((x % 6) - 3) + Math.abs((y % 6) - 3) === 2
  }
}

/** A wrap painted on a grid: the body (its faces shaded, its paper's pattern), the ribbon, the bow and a one-pixel outline; `torn`: ripped open, the top gone and the inside showing. */
const paint = (wrap: Wrap, torn: boolean): Grid => {
  const { shape, paper, ribbon } = wrap
  const bow = wrap.bow === 'big' ? BOW_BIG : wrap.bow === 'small' ? BOW_SMALL : []
  const bodyW = shape.kind === 'soft' ? Math.max(...shape.rows) * 2 : shape.w + (shape.kind === 'roll' && shape.candy ? 8 : 0)
  const bodyH = shape.kind === 'box' ? shape.h + shape.d : shape.kind === 'soft' ? shape.rows.length : shape.h + (shape.kind === 'tin' ? 3 : 0)
  // The bow sits on the lid: half of it above the body.
  const lift = bow.length ? Math.max(1, bow.length - (shape.kind === 'box' ? Math.min(shape.d, 2) : 1)) : 0
  const w = Math.max(bodyW, bow[0]?.length ?? 0) + MARGIN * 2
  const h = bodyH + lift + MARGIN * 2
  const g: Grid = { w, h, px: new Array<string | null>(w * h).fill(null) }
  const x0 = Math.floor((w - bodyW) / 2)
  const y0 = MARGIN + lift
  const cx = x0 + Math.floor(bodyW / 2)
  const set = (x: number, y: number, c: string | null) => {
    if (x >= 0 && y >= 0 && x < w && y < h) g.px[y * w + x] = c
  }
  const get = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < h ? g.px[y * w + x]! : null)
  const accent = wrap.accent ?? paper[0]
  /** A body pixel: `face` 0 the lit top, 1 the front; shaded toward the right and the bottom. */
  const body = (x: number, y: number, face: 0 | 1, edge: boolean) => {
    const lx = x - x0
    const ly = y - y0
    const base = face === 0 ? paper[0] : edge ? paper[2] : paper[1]
    set(x, y, patternAt(wrap.pattern, lx, ly) && !edge ? (face === 0 && accent === paper[0] ? paper[1] : accent) : base)
  }
  let frontTop = y0
  if (shape.kind === 'box') {
    frontTop = y0 + shape.d
    for (let y = 0; y < shape.d; y++) for (let x = 0; x < shape.w; x++) body(x0 + x, y0 + y, 0, false)
    for (let y = 0; y < shape.h; y++) for (let x = 0; x < shape.w; x++) body(x0 + x, frontTop + y, 1, x >= shape.w - 2 || y === shape.h - 1)
    // The lid's lip: a darker line where the top meets the front.
    for (let x = 0; x < shape.w; x++) set(x0 + x, frontTop, paper[2])
  } else if (shape.kind === 'tin') {
    frontTop = y0 + 3
    const r = shape.w / 2
    for (let y = 0; y < shape.h + 3; y++) {
      for (let x = 0; x < shape.w; x++) {
        const k = (x + 0.5 - r) / r
        // An ellipse for the lid and one for the foot: the tin's round ends.
        const lid = y < 4 && k * k + ((y - 1.5) / 2) ** 2 <= 1
        const foot = y >= shape.h && k * k + ((y - shape.h - 0.5) / 2.5) ** 2 <= 1
        const wall = y >= 2 && y <= shape.h
        if (lid) body(x0 + x, y0 + y, 0, false)
        else if (wall || foot) body(x0 + x, y0 + y, 1, k > 0.5)
      }
    }
  } else if (shape.kind === 'roll') {
    const ends = shape.candy ? 4 : 0
    for (let y = 0; y < shape.h; y++) {
      const k = Math.abs(y + 0.5 - shape.h / 2) / (shape.h / 2)
      const inset = k > 0.75 ? 2 : k > 0.45 ? 1 : 0
      for (let x = inset; x < shape.w - inset; x++) body(x0 + ends + x, y0 + y, y < shape.h / 3 ? 0 : 1, y >= shape.h - 2)
      // A sweet's wrapper: its twisted ends fanning out.
      if (shape.candy) {
        const fan = Math.round((1 - Math.abs(k - 0.1)) * 2)
        for (let x = 0; x < 4; x++) {
          const open = Math.abs(y + 0.5 - shape.h / 2) <= 1 + (3 - x) * 0.9 + fan * 0
          if (open) {
            set(x0 + x, y0 + y, x === 3 ? paper[2] : y < shape.h / 2 ? paper[0] : paper[1])
            set(x0 + ends + shape.w + 3 - x, y0 + y, x === 3 ? paper[2] : y < shape.h / 2 ? paper[0] : paper[1])
          }
        }
      }
    }
  } else {
    shape.rows.forEach((half, y) => {
      for (let x = -half; x < half; x++) body(cx + x, y0 + y, y < 2 || (x < -half / 2 && y < shape.rows.length / 2) ? 0 : 1, x >= half - 2 || y === shape.rows.length - 1)
    })
  }
  // The ribbon, over the paper.
  const tape = (x: number, y: number, tone: 0 | 1 | 2) => get(x, y) !== null && set(x, y, ribbon[tone])
  const bandW = bodyW >= 18 ? 3 : 2
  if (wrap.band === 'cross' || wrap.band === 'vertical') for (let y = y0; y < y0 + bodyH; y++) for (let x = 0; x < bandW; x++) tape(cx - Math.floor(bandW / 2) + x, y, y < frontTop ? 0 : x === bandW - 1 ? 2 : 1)
  if (wrap.band === 'cross' || wrap.band === 'horizontal') {
    const mid = frontTop + Math.floor((y0 + bodyH - frontTop) / 2)
    for (let x = x0; x < x0 + bodyW; x++) {
      tape(x, mid - 1, 1)
      tape(x, mid, 2)
    }
  }
  if (wrap.band === 'neck' && shape.kind === 'soft') {
    const neck = shape.rows.indexOf(Math.min(...shape.rows.slice(1, 6)), 1)
    for (let x = x0; x < x0 + bodyW; x++) tape(x, y0 + neck, 1)
  }
  if (torn) {
    // Ripped open: everything above a jagged line is gone, the inside dark behind the torn edge.
    const line = (x: number) => frontTop + Math.max(2, Math.floor((y0 + bodyH - frontTop) * 0.35)) + [0, 1, 2, 1, 0, -1][(x + 60) % 6]!
    for (let x = 0; x < w; x++) {
      const cut = line(x)
      let had = false
      for (let y = 0; y < cut; y++) {
        had ||= get(x, y) !== null
        set(x, y, null)
      }
      if (had && get(x, cut) !== null) {
        set(x, cut - 1, '#2a1a1c')
        set(x, cut, paper[0])
      }
    }
  } else {
    const top = y0 - lift
    const neck = wrap.band === 'neck' && shape.kind === 'soft' ? shape.rows.indexOf(Math.min(...shape.rows.slice(1, 6)), 1) - 1 : 0
    bow.forEach((row, y) => {
      const left = cx - Math.floor(row.length / 2)
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') set(left + x, top + neck + y, ribbon[Number(row[x]) - 1]!)
    })
  }
  // The outline: every empty pixel beside a painted one.
  const edge: number[] = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (get(x, y) === null && (get(x - 1, y) ?? get(x + 1, y) ?? get(x, y - 1) ?? get(x, y + 1)) !== null) edge.push(y * w + x)
  for (const i of edge) g.px[i] = wrap.outline
  return g
}

const toCanvas = (g: Grid) => {
  const canvas = createCanvas(g.w, g.h)
  const ctx = context2d(canvas)
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const c = g.px[y * g.w + x]
      if (!c) continue
      ctx.fillStyle = c
      ctx.fillRect(x, y, 1, 1)
    }
  }
  return canvas
}

const sprites = canvasCache<string, HTMLCanvasElement>()

const sprite = (key: string, wrap: Wrap, torn: boolean) => {
  let s = sprites.get(key)
  if (!s) sprites.set(key, (s = toCanvas(paint(wrap, torn))))
  return s
}

/** A box's sprite at world size: wrapped, or (`torn`) ripped open and empty. Its feet are its bottom middle. */
export const presentSprite = (box: ChaletBoxId, torn = false) => sprite(`${box}:${torn}`, WRAPS[box], torn)

/** The Ditto's box (wrapped: it's never opened). */
export const dittoBoxSprite = () => sprite('ditto', DITTO_WRAP, false)

/** A box's paper and ribbon colors, for the scraps that fly when it's torn open. */
export const presentColors = (box: ChaletBoxId): readonly string[] => [...WRAPS[box].paper, ...WRAPS[box].ribbon.slice(0, 2), ...(WRAPS[box].accent ? [WRAPS[box].accent] : [])]

/** The tag that hangs on the golden present until its day: a white card on a string with the day painted on it. */
export const goldenTag = (() => {
  let tag: HTMLCanvasElement | null = null
  return () => {
    if (tag) return tag
    tag = createCanvas(13, 11)
    const ctx = context2d(tag)
    ctx.fillStyle = '#482808'
    ctx.fillRect(1, 2, 12, 9)
    ctx.fillRect(0, 4, 1, 5)
    ctx.fillStyle = '#fff6dc'
    ctx.fillRect(2, 3, 10, 7)
    ctx.fillRect(1, 5, 1, 3)
    // "25", in three-pixel-wide digits.
    ctx.fillStyle = '#c02830'
    const digits = ['111.111', '..1.1..', '111.111', '1.....1', '111.111']
    digits.forEach((row, y) => [...row].forEach((c, x) => c === '1' && ctx.fillRect(3 + x, 4 + y, 1, 1)))
    ctx.fillStyle = '#c08018'
    ctx.fillRect(6, 0, 1, 3)
    return tag
  }
})()

/** Whether `box` is the golden one (it's drawn on its stand, with its tag and its glints). */
export const isGolden = (box: ChaletBoxId) => box === GOLDEN_BOX
