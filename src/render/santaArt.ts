import { context2d, createCanvas, fromStrings, lazy, type Palette } from '../engine/pixelart'

/**
 * Santa, drawn in code for the lobby's Christmas advertisement
 * (`ui/xmasPromo.ts`): a character of the ad's own, no Pokémon and no part of
 * the game's cast. He faces the player with a wrapped present in his mittens,
 * breathes, lifts the present and blinks. Every frame is a function of the
 * time handed in, so a still one is just one time (`SANTA_STILL`).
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

/** Draws him with his feet at (x, y), his middle on x. */
export const drawSanta = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
  const { body, leg, present, blink } = parts()
  const breath = time % 1.6 >= 0.8 ? 1 : 0
  const left = Math.round(x) - SANTA.mid
  const top = Math.round(y) - SANTA.h
  ctx.drawImage(leg, left + 4, top + 34)
  ctx.drawImage(leg, left + 12, top + 34)
  ctx.drawImage(body, left, top + breath)
  if (time % 3.7 > 3.55) ctx.drawImage(blink, left + 8, top + breath + 13)
  // The present goes up as he breathes in: he shows it.
  ctx.drawImage(present, left + 2, top + 19 - breath)
}

/** What he stands on. */
export const santaShadow = () => shadow()

const shadow = lazy(() => {
  const canvas = createCanvas(20, 4)
  const ctx = context2d(canvas)
  ctx.fillStyle = 'rgba(20,12,36,0.35)'
  ctx.fillRect(2, 0, 16, 4)
  ctx.fillRect(0, 1, 20, 2)
  return canvas
})
