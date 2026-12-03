import { hash2 } from '../engine/rng'
import { art, lazy, toIconUrl } from './art'
import { detail } from './quality'

/**
 * Natal 2026's small art, code-authored (`game/christmas.ts` says when it
 * shows): the wrapped present, the falling snow and the preview sheet's
 * icons. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- The wrapped present ---------------- */

/** A wrapped box under its bow: 1 the box's edge, 2 the paper, 3 the lid's light, 4 the ribbon, 5 its shine, 6 the paper in shade. */
const PRESENT = [
  '....44...44....',
  '...4554.4554...',
  '...455444554...',
  '....4444444....',
  '111111454111111',
  '133333454333331',
  '122222454222221',
  '111111454111111',
  '.1222245422261.',
  '.1222245422261.',
  '.1444445444441.',
  '.1222245422261.',
  '.1222245422261.',
  '.1666645466661.',
  '.1111111111111.',
]

/** The wrapping papers: Delibird's red under a golden bow, pine green under red, night blue under white. */
const WRAPS = {
  red: { 1: '#6a1420', 2: '#d83a3a', 3: '#f27a6a', 4: '#f2b824', 5: '#ffe98a', 6: '#a82430' },
  green: { 1: '#123c22', 2: '#2f9a50', 3: '#74cc7e', 4: '#d83a3a', 5: '#ff9a8a', 6: '#1f7038' },
  blue: { 1: '#16244e', 2: '#3a66c8', 3: '#7fa6ee', 4: '#e8f0fa', 5: '#ffffff', 6: '#284a98' },
} as const

export type Wrap = keyof typeof WRAPS

const presents = lazy(() => ({ red: art(PRESENT, WRAPS.red), green: art(PRESENT, WRAPS.green), blue: art(PRESENT, WRAPS.blue) }))

/** A wrapped present in one of the papers, its feet on its last row. */
export const presentSprite = (wrap: Wrap = 'red') => presents()[wrap]

export const presentIcon = () => toIconUrl('natal:present', () => art(PRESENT, WRAPS.red))

/* ---------------- The sheet's icons ---------------- */

/** A snowflake: 1 its arms, 2 its heart. */
const FLAKE = ['....1....', '.1..1..1.', '..1.1.1..', '...121...', '111222111', '...121...', '..1.1.1..', '.1..1..1.', '....1....']

/** A chalet under snow: 1 the snow, 2 the roof's edge, 3 the logs, 4 the logs in shade, 5 the door, 6 the lit window. */
const CHALET = [
  '.....111.....',
  '....11111....',
  '...1112111...',
  '..111222111..',
  '.11122222111.',
  '1112233322111',
  '..333333333..',
  '..366335533..',
  '..366335533..',
  '..444445544..',
]

export const flakeIcon = () => toIconUrl('natal:flake', () => art(FLAKE, { 1: '#3f8fe0', 2: '#8fc4f4' }))

export const chaletIcon = () => toIconUrl('natal:chalet', () => art(CHALET, { 1: '#ffffff', 2: '#b83a30', 3: '#b07a44', 4: '#8a5a2e', 5: '#5a3418', 6: '#ffd86a' }, '#3a2414'))

/* ---------------- Snow ---------------- */

/** One flake per this many px² of view: a first, thin snow. */
const FLAKE_AREA = 1500

/**
 * Snow falling over a `w` × `h` view (view px, drawn last): each flake a
 * pure function of the clock, so nothing is kept between frames; whole
 * pixels. `share` thins or thickens it; a lean frame (`render/quality.ts`)
 * draws half the flakes.
 */
export const drawSnow = (ctx: Ctx, w: number, h: number, time: number, share = 1) => {
  const count = Math.round(((w * h) / FLAKE_AREA) * share * (detail.lean ? 0.5 : 1))
  const span = h + 8
  for (const big of [false, true]) {
    ctx.fillStyle = big ? '#ffffff' : '#e4f0fb'
    for (let i = 0; i < count; i++) {
      if (hash2(i, 2, 1225) < 0.4 !== big) continue
      const speed = (big ? 14 : 8) + hash2(i, 1, 1225) * 10
      const y = Math.round(((hash2(i, 3, 1225) * span + time * speed) % span) - 4)
      const x = Math.round(hash2(i, 4, 1225) * (w + 12) - 6 + Math.sin(time * (0.5 + hash2(i, 5, 1225)) + i) * 4)
      if (big) ctx.fillRect(x, y, 2, 2)
      else ctx.fillRect(x, y, 1, 1)
    }
  }
}
