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

/** How long a snow sparkle lasts, in seconds. */
export const SNOW_SPARK_LIFE = 0.9

/** A sparkle's arms and the dot it melts into, by its index: blue enough to read on the event's white ground too. */
const SNOW_TINTS = [
  ['#9cdcff', '#58b4f4'],
  ['#c4ecff', '#74c4f8'],
  ['#84ccfc', '#4c9ce0'],
] as const

/**
 * A snow sparkle a companion left behind, `age` seconds old: a tiny flake
 * (a plus or a cross, by `color`) with a white heart, then a dot that sways
 * as it falls and melts.
 */
export const drawSnowSpark = (ctx: Ctx, x: number, y: number, age: number, color: number) => {
  const [arms, dot] = SNOW_TINTS[color % SNOW_TINTS.length]!
  const k = age / SNOW_SPARK_LIFE
  const px = Math.round(x + Math.sin(age * 7 + color * 2.1))
  const py = Math.round(y + k * 5)
  if (k < 0.4) {
    ctx.fillStyle = arms
    if (color % 2 === 0) {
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
    return
  }
  ctx.fillStyle = k < 0.75 ? '#ffffff' : dot
  ctx.fillRect(px, py, 1, 1)
}
