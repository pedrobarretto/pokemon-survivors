import { art, toIconUrl } from './art'

type Ctx = CanvasRenderingContext2D

/**
 * Natal 2026's thank-you to the supporters (`game/christmasSupport.ts`): the
 * snowflake seal worn by a name, and the snow sparkles their Snom leaves
 * behind (`render/companion.ts`). Code-drawn, like the Noite das Bruxas'.
 */

/** The seal: a six-pointed flake as pixels allow it. 1 the diagonals, 2 the arms and their barbs, 3 its heart. */
const SNOW_SEAL = ['....2....', '.1.222.1.', '..1.2.1..', '.2.121.2.', '222232222', '.2.121.2.', '..1.2.1..', '.1.222.1.', '....2....']

/** The supporters' snowflake seal, beside the heart (`snowSeal` in `ui/natalSupport.ts`). 11 px with its outline, shown like the OG plate. */
export const snowSealIcon = () => toIconUrl('natal:snowSeal', () => art(SNOW_SEAL, { 1: '#8cd4ff', 2: '#e4f6ff', 3: '#ffffff' }, '#17407c'))

/** Snow resting on a ledge, a tile of uneven drifts that repeats sideways: 1 the snow, 2 its shaded underside. */
const SNOW_CAP = ['...............1111.............', '...1111.......1111111.......1...', '.11111111...11111111111..111111.', '11111111111111111111111111111111', '11111111111111111111111111111111', '22222222222222222222222222222222']

/** The snow on top of a sealed supporter's ranking line during the event (`.rank-snowcap`), as a CSS image. */
export const snowCapUrl = () => toIconUrl('natal:snowCap', () => art(SNOW_CAP, { 1: '#ffffff', 2: '#b4dcf8' }))

/** How long a snow sparkle lasts, in seconds. */
export const SNOW_SPARK_LIFE = 0.9

/** A sparkle's arms and the dot it melts into, by its index: blue enough to read on the event's white ground too. */
const SNOW_TINTS = [
  ['#9cdcff', '#58b4f4'],
  ['#c4ecff', '#74c4f8'],
  ['#84ccfc', '#4c9ce0'],
] as const

/**
 * A snow sparkle a companion left behind, `age` seconds old: a flake that
 * opens wide for a moment, shrinks to a tiny one (a plus or a cross, by
 * `color`) with a white heart, then a dot that sways as it falls and melts.
 */
export const drawSnowSpark = (ctx: Ctx, x: number, y: number, age: number, color: number) => {
  const [arms, dot] = SNOW_TINTS[color % SNOW_TINTS.length]!
  const k = age / SNOW_SPARK_LIFE
  const px = Math.round(x + Math.sin(age * 7 + color * 2.1))
  const py = Math.round(y + k * 5)
  if (k >= 0.45) {
    ctx.fillStyle = k < 0.75 ? '#ffffff' : dot
    ctx.fillRect(px, py, 1, 1)
    return
  }
  const plus = color % 2 === 0
  ctx.fillStyle = arms
  if (k < 0.2) {
    // Wide open: the arms two pixels long, the other four points between them.
    ctx.fillRect(px - 2, py, 5, 1)
    ctx.fillRect(px, py - 2, 1, 5)
    ctx.fillStyle = dot
  }
  if (plus && k >= 0.2) {
    ctx.fillRect(px - 1, py, 3, 1)
    ctx.fillRect(px, py - 1, 1, 3)
  } else {
    ctx.fillRect(px - 1, py - 1, 1, 1)
    ctx.fillRect(px + 1, py - 1, 1, 1)
    ctx.fillRect(px - 1, py + 1, 1, 1)
    ctx.fillRect(px + 1, py + 1, 1, 1)
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(px, py, 1, 1)
}
