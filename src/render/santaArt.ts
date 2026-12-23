import { context2d, createCanvas, fromStrings, lazy, type Palette, type PixelSprite } from '../engine/pixelart'

/**
 * Santa, drawn in code for the lobby's Christmas advertisement
 * (`ui/xmasPromo.ts`): a character of the ad's own, no Pokémon and no part of
 * the game's cast. He faces the player with a wrapped present in his mittens:
 * walking he waddles (four steps), standing he breathes, lifts the present and
 * blinks. `drawSantaRoom` is the picture he stands in, a living room at night.
 * Every frame is a function of the time handed in, so a still one is just one
 * time (`SANTA_STILL`).
 */

const INK: Palette = {
  K: '#2b1428',
  R: '#d8343c',
  r: '#a31f36',
  L: '#f2635a',
  W: '#fffaf0',
  w: '#cfd6ea',
  S: '#f8c594',
  s: '#dd9a6c',
  P: '#f08f80',
  B: '#3c3350',
  b: '#282238',
  G: '#ffd257',
  g: '#c98a2c',
  M: '#2f8a58',
  m: '#1f6244',
  T: '#3f7fe0',
  t: '#2a57ad',
  Y: '#ffd257',
  y: '#d99a34',
}

/** Head, beard and coat down to the hem: the legs go under it, the present over it. */
const BODY = [
  '..........KKKKK...........',
  '........KKRRRRRKK.........',
  '.......KRLLRRRRRRK........',
  '......KRLLRRRRRRRRK.......',
  '.....KRLLRRRRRRRRRrK......',
  '.....KRLRRRRRRRRRRrrK.....',
  '....KKRRRRRRRRRRRrrKrK....',
  '...KWWWWWWWWWWWWWWWKKrK...',
  '..KWWWWWWWWWWWWWWWWWKKWWK.',
  '..KWWwWWWWwWWWWwWWwwKWWWwK',
  '..KwwwwwwwwwwwwwwwwwKWWwwK',
  '...KKSSSSSSSSSSSSSKK.KKKK.',
  '...KWSSWWWSSSSWWWSWK......',
  '...KWSSSKSSSSSSKSSWK......',
  '..KWWSSSKSSSSSSKSSWWK.....',
  '..KWWPPSSSSssSSSPPWWK.....',
  '..KWWWPWWWWssWWWWPWWK.....',
  '..KWWWWWWWWWWWWWWWWWK.....',
  '..KWWWWWwKKKKKKwWWWWK.....',
  '..KwWWWWWwPPPPwWWWWwK.....',
  '...KWWWWWWWWWWWWWWWK......',
  '..KKwWWWWWWWWWWWWWwKK.....',
  '.KRRKwwWWWWWWWWWwwKRRK....',
  'KRLRRKKwwWWWWWwwKKRRRrK...',
  'KRLRRRRKKwwwwwKKRRRRRrK...',
  'KRLRRRRRRKKKKKRRRRRRrrK...',
  'KRLRRRRRRRWWwRRRRRRRrrK...',
  'KRRRKRRRRRWWwRRRRRKRrrK...',
  'KRRRKRRRRRWWwRRRRRKrrrK...',
  '.KKKKBBBBGGGGGBBBBKKKK....',
  '....KbbbbGbbbGbbbbK.......',
  '....KRRRRGGGGGRRRrK.......',
  '...KWWWWWWWWWWWWWWwK......',
  '...KwwwwwwwwwwwwwwwK......',
  '....KKKKKKKKKKKKKKK.......',
] as const

/** A leg: trousers and a boot. */
const LEG = ['KrrrrrK', 'KrrrrrK', 'KBBBBBK', 'KBBBBbK', 'KKKKKKK'] as const

/** The present, bow and all, with a mitten holding each side. */
const PRESENT = [
  '.....KKK..KKK.....',
  '....KYYyKKYYyK....',
  '....KYKYYYYKyK....',
  '.....KKKYyKKK.....',
  '..KKKKKKKKKKKKKK..',
  '..KTTTTTYYyTTTtK..',
  '..KTTTTTYYyTTTtK..',
  '..KKKKKKYYyKKKKK..',
  'KKKTTTTTYYyTTtKKK.',
  'KWWKTTTTYYyTTKWWK.',
  'KMMMKTTTYYyTKMMMK.',
  'KMMMKTTTYYyTKMMmK.',
  'KKmmKtttyyytKmmKK.',
  '..KKKKKKKKKKKKKK..',
] as const

/** His closed eyes, over the open ones: a lid of skin, a lash line under it. */
const BLINK = ['s......s', 'K......K'] as const

const parts = lazy(() => ({ body: fromStrings(BODY, INK), leg: fromStrings(LEG, INK), present: fromStrings(PRESENT, INK), blink: fromStrings(BLINK, INK) }))

/** His size (art px), from the pom-pom to the boots. */
export const SANTA = { w: 26, h: 40, mid: 11 } as const

/** The moment a still picture shows: standing, eyes open, the present held low. */
export const SANTA_STILL = 0

/** Draws him with his feet at (x, y), his middle on x. `walking` waddles, else he stands. */
export const drawSanta = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number, walking = false) => {
  const { body, leg, present, blink } = parts()
  const step = walking ? Math.floor(time * 7) % 4 : 0
  // Steps 1 and 3 lift a foot, and the weight goes over the other.
  const lifted = step === 1 ? 'left' : step === 3 ? 'right' : null
  const sway = lifted === 'left' ? 1 : lifted === 'right' ? -1 : 0
  const breath = !walking && time % 1.6 >= 0.8 ? 1 : 0
  const left = Math.round(x) - SANTA.mid
  const top = Math.round(y) - SANTA.h
  ctx.drawImage(leg, left + 4, top + 34 - (lifted === 'left' ? 2 : 0))
  ctx.drawImage(leg, left + 12, top + 34 - (lifted === 'right' ? 2 : 0))
  const bodyTop = top + (lifted ? -1 : 0) + breath
  ctx.drawImage(body, left + sway, bodyTop)
  if (!walking && time % 3.7 > 3.55) ctx.drawImage(blink, left + 8, bodyTop + 13)
  // The present goes up as he breathes in: he shows it.
  ctx.drawImage(present, left + sway + 2, top + 19 + (lifted ? -1 : breath ? -1 : 0))
}

/* ---------------- The living room ---------------- */

/** The picture's size (art px). */
export const SANTA_ROOM = { w: 64, h: 58 } as const

/** Where he comes to stand, and how long he takes to get there (s). */
const STAND = { x: 24, y: 55, from: -14, walk: 1.9 } as const

const LIGHTS = ['#ff5a4a', '#ffd84a', '#5ab4ff', '#ff9ae0'] as const
/** The tree's bulbs (art px in the picture). */
const BULBS = [
  [51, 17], [48, 23], [54, 25], [46, 31], [52, 33], [57, 31], [44, 40], [50, 41], [56, 40], [60, 42],
] as const

/** The room with nobody in it: papered wall, a window on the night, the tree and its presents, boards and a rug. */
const buildRoom = (): PixelSprite => {
  const { w, h } = SANTA_ROOM
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const fill = (color: string, x: number, y: number, fw: number, fh: number) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, fw, fh)
  }
  fill('#4b3a6e', 0, 0, w, 44)
  for (let x = 3; x < w; x += 8) fill('#554279', x, 0, 3, 44)
  fill('#33264f', 0, 42, w, 2)
  fill('#7a4f3a', 0, 44, w, 14)
  for (const y of [47, 51, 55]) fill('#633e31', 0, y, w, 1)
  for (const [x, y] of [[8, 44], [36, 44], [20, 48], [50, 48], [6, 52], [34, 52], [58, 52]] as const) fill('#633e31', x, y, 1, 3)
  // The rug under him.
  fill('#a8344a', 6, 51, 37, 6)
  fill('#ffd257', 7, 52, 35, 1)
  fill('#c94a58', 7, 53, 35, 3)
  // The window: the night, its cross and a sill of snow.
  fill('#2b1428', 3, 5, 18, 21)
  fill('#c98a5a', 4, 6, 16, 19)
  fill('#1c2c5e', 5, 7, 14, 17)
  fill('#c98a5a', 11, 7, 2, 17)
  fill('#c98a5a', 5, 15, 14, 2)
  fill('#fff2b8', 14, 9, 3, 3)
  fill('#ffffff', 5, 22, 6, 2)
  fill('#ffffff', 13, 21, 6, 3)
  // The tree, three skirts and a pot, and a star.
  const skirt = (top: number, rows: number, half: number) => {
    for (let i = 0; i < rows; i++) {
      const reach = Math.round(2 + ((half - 2) * i) / (rows - 1))
      fill('#12362c', 52 - reach - 1, top + i, reach * 2 + 2, 1)
      fill('#23774c', 52 - reach, top + i, reach * 2, 1)
      fill('#349a5c', 52 - reach, top + i, Math.max(1, Math.round(reach * 0.7)), 1)
    }
    fill('#12362c', 52 - half, top + rows, half * 2, 1)
  }
  fill('#5a3a2c', 50, 44, 4, 5)
  skirt(12, 9, 6)
  skirt(20, 11, 9)
  skirt(30, 13, 11)
  fill('#a8344a', 47, 47, 10, 4)
  fill('#2b1428', 47, 51, 10, 1)
  fill('#ffd257', 51, 6, 2, 6)
  fill('#ffd257', 49, 8, 6, 2)
  fill('#fff2b8', 51, 8, 2, 2)
  // A present already left under it.
  fill('#2b1428', 55, 48, 9, 8)
  fill('#e85a8a', 56, 49, 8, 6)
  fill('#fffaf0', 59, 49, 2, 6)
  return canvas
}

const room = lazy(buildRoom)

/** The snow past the window's panes: each flake's column and its way through the fall. */
const FLAKES = [[6, 0], [9, 0.55], [14, 0.3], [17, 0.8], [8, 0.8], [16, 0.1]] as const

/**
 * The picture at `time` seconds since the sheet opened: he walks in from the
 * left with the present, stops on the rug and stands there. `still` is the
 * same picture with everything at rest.
 */
export const drawSantaRoom = (ctx: CanvasRenderingContext2D, time: number, still = false) => {
  ctx.drawImage(room(), 0, 0)
  FLAKES.forEach(([x, at]) => {
    const y = 7 + Math.floor(((still ? at : (at + time * 0.22) % 1)) * 14)
    if (y === 15 || y === 16) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x, y, 1, 1)
  })
  BULBS.forEach(([x, y], i) => {
    const lit = still || (Math.floor(time * 1.5) + i) % 3 !== 0
    ctx.fillStyle = lit ? LIGHTS[i % LIGHTS.length]! : '#7d6a86'
    ctx.fillRect(x, y, 2, 2)
  })
  const k = still ? 1 : Math.min(1, time / STAND.walk)
  const x = STAND.from + (STAND.x - STAND.from) * k
  ctx.drawImage(shadow(), Math.round(x) - 10, STAND.y - 2)
  drawSanta(ctx, x, STAND.y, still ? SANTA_STILL : k < 1 ? time : time - STAND.walk, k < 1)
}

/** What he stands on, in the picture and on the lobby's snow. */
export const santaShadow = () => shadow()

const shadow = lazy(() => {
  const canvas = createCanvas(20, 4)
  const ctx = context2d(canvas)
  ctx.fillStyle = 'rgba(20,12,36,0.35)'
  ctx.fillRect(2, 0, 16, 4)
  ctx.fillRect(0, 1, 20, 2)
  return canvas
})
