import { blitCentered, blitEllipse } from '../engine/pixelart'
import type { HazardVisual } from '../data/bosses'
import type { Hazard } from '../game/types'
import { art, hostile, lazy, toIconUrl } from './art'

/**
 * The look of Natal 2026's Chefes da Nevasca (`game/winterBosses.ts`),
 * code-authored: Delibird Noel's presents. A bomb present is a dark box under
 * a red bow with a lit fuse in it (never taken for the red presents lying on
 * the ground, the event's coin), a kind one a green box under a white bow with
 * a heart on its lid. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

/** A bomb present: 1 the box's edge, 2 the dark paper, 3 its light, 4 the red ribbon, 5 the fuse's spark, 6 the paper in shade, 7 the fuse. */
const BOMB = [
  '.....5...',
  '....575..',
  '.44..7.4.',
  '4..4744.4',
  '.4444444.',
  '111141111',
  '133341331',
  '111141111',
  '.1224221.',
  '.1444441.',
  '.1264261.',
  '.1111111.',
]
const BOMB_COLORS = { 1: '#14141e', 2: '#3a3a50', 3: '#6c6c8a', 4: '#e83838', 5: '#fff6a8', 6: '#26263a', 7: '#8a5a2a' } as const
/** The fuse's spark, a frame later: it flickers. */
const BOMB_LIT = BOMB.map((row, i) => (i === 0 ? '....5.5..' : i === 1 ? '.....7...' : row))

/** A kind present: 1 the box's edge, 2 the paper, 3 its light, 4 the ribbon, 5 the heart, 6 the paper in shade. */
const KIND = [
  '.44...44.',
  '4..4.4..4',
  '.4444444.',
  '111141111',
  '133341331',
  '111141111',
  '.1254521.',
  '.1255521.',
  '.1265261.',
  '.1111111.',
]
const KIND_COLORS = { 1: '#0c4a24', 2: '#38b858', 3: '#8ce89a', 4: '#ffffff', 5: '#f85878', 6: '#1c8038' } as const

/** A heart over the spot a kind present will land on: 1 its edge, 2 the heart, 3 its shine. */
const HEART = ['.11.11.', '1231221', '1222221', '.12221.', '..121..', '...1...']
const HEART_COLORS = { 1: '#7a1430', 2: '#f85878', 3: '#ffd0d8' } as const

const GIFT_FX = {
  bomb: lazy(() => [art(BOMB, BOMB_COLORS), art(BOMB_LIT, BOMB_COLORS)] as const),
  kind: lazy(() => art(KIND, KIND_COLORS, '#062812')),
  heart: lazy(() => art(HEART, HEART_COLORS)),
}

/** Whether a hazard is one of Delibird Noel's presents (`gift`, `giftKind`). */
export const isGiftHazard = (visual: HazardVisual) => visual === 'gift' || visual === 'giftKind'

/** How long (s) before it lands a thrown present shows in the air, and from how high (px) it comes down. */
const FALL = { time: 0.45, height: 110 } as const

/**
 * A present of Delibird Noel's in the air (`drawHazard`'s layer): a shot is a
 * bomb present flying with its fuse lit, in the red rim every enemy shot
 * wears; a strike is the present coming down onto its circle, over its growing
 * shadow, a bomb or a kind one, and a heart bobs over a kind one's spot until
 * it does.
 */
export const drawGiftHazard = (ctx: Ctx, h: Hazard) => {
  const kind = h.visual === 'giftKind'
  const flicker = Math.floor((h.age + h.id * 0.37) * 10) % 2
  if (h.kind === 'shot') return blitCentered(ctx, hostile(GIFT_FX.bomb()[flicker]!), h.x, h.y - 6 + (Math.floor(h.age * 8) % 2))
  if (h.kind !== 'strike' || h.age >= h.armAt) return
  const left = h.armAt - h.age
  if (left > FALL.time) {
    if (kind) blitCentered(ctx, GIFT_FX.heart(), h.x, h.y - 5 - (Math.floor(h.age * 4) % 2))
    return
  }
  const k = 1 - left / FALL.time
  blitEllipse(ctx, Math.max(1, Math.round(4 * k)), Math.max(1, Math.round(2 * k)), 'rgba(24,16,32,0.4)', h.x, h.y)
  const y = h.y - 4 - (1 - k) * (1 - k) * FALL.height
  blitCentered(ctx, kind ? GIFT_FX.kind() : hostile(GIFT_FX.bomb()[flicker]!), h.x, y)
}

/** The kind present as an icon (the run's toast, the hunt's sheet). */
export const kindGiftIcon = () => toIconUrl('kindGift', GIFT_FX.kind)

/** The bomb present as an icon. */
export const bombGiftIcon = () => toIconUrl('bombGift', () => GIFT_FX.bomb()[0])
