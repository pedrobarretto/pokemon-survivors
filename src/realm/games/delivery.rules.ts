/**
 * Entrega Expressa's rules (`MINIGAMES.delivery`, Natal 2026): Delibird flies
 * over the rooftops for a minute and each tap drops a present, which falls
 * as the houses go by under it; one down a chimney scores, more for its
 * middle and for a golden chimney, times a combo that a present on the roof
 * or a chimney left without one breaks. The flight speeds up as it goes.
 * Pure numbers and functions (the street's dice are handed in); the screen
 * is `delivery.ts`. Distances are game px, times seconds.
 */

export const DELIVERY = {
  /** The round's length. */
  round: 60,
  /** Delibird takes this long to pull the next present out of its sack. */
  reload: 0.4,
  /** A present leaves downwards at `toss` px/s and gains `gravity` px/s². */
  toss: 110,
  gravity: 640,
  /** The flight's speed at the start and at the end of the round. */
  speed: { from: 58, to: 118 },
  /** A chimney's mouth, half as wide as `half`, and what a present down it is worth. */
  chimneys: { brick: { half: 9, points: 10 }, gold: { half: 6, points: 30 } },
  /** A present within this share of the mouth's half from its middle is a perfect one, worth `perfectMult` times. */
  perfect: 0.4,
  perfectMult: 1.5,
  /** Every `step` deliveries in a row the multiplier grows by one, up to `max`. */
  combo: { step: 5, max: 5 },
  /** How far below the present's start a chimney's mouth can be. */
  fall: { min: 44, max: 92 },
  /** A golden chimney comes every `from` to `from + more` chimneys. */
  gold: { from: 5, more: 3 },
  /** How much road two chimneys keep between them beyond what the reload needs, at the start and at the end. */
  spread: { from: 64, to: 26 },
  /**
   * How much street every screen shows ahead of Delibird: what a phone held
   * upright has room for, so turning it or playing on a wide screen neither
   * brings a chimney closer nor shows it any sooner.
   */
  ahead: 150,
  /** How far below the top of the canvas's play band the present starts. */
  hold: 34,
} as const

export type ChimneyKind = keyof typeof DELIVERY.chimneys

/** The round's feats (`MINIGAMES.delivery.feats`). */
export const DELIVERY_FEATS = { combo25: 'combo25', golden5: 'golden5' } as const

/** How far into the round `t` is, from 0 to 1. */
const into = (t: number) => Math.min(1, Math.max(0, t / DELIVERY.round))

/** The flight's speed `t` s into the round: it grows a little faster early on. */
export const deliverySpeed = (t: number): number => DELIVERY.speed.from + (DELIVERY.speed.to - DELIVERY.speed.from) * into(t) ** 0.85

/** The multiplier `combo` deliveries in a row play at. */
export const comboMult = (combo: number): number => Math.min(DELIVERY.combo.max, 1 + Math.floor(Math.max(0, combo) / DELIVERY.combo.step))

/** How far a present has fallen `t` s after it left. */
export const fallen = (t: number): number => DELIVERY.toss * t + (DELIVERY.gravity * t * t) / 2

/** How long a present takes to fall `dy`. */
export const fallTime = (dy: number): number => (Math.sqrt(DELIVERY.toss ** 2 + 2 * DELIVERY.gravity * Math.max(0, dy)) - DELIVERY.toss) / DELIVERY.gravity

/** How far ahead of Delibird a chimney `dy` below has to be, `t` s into the round, for a present dropped now to go down its middle. */
export const lead = (t: number, dy: number): number => deliverySpeed(t) * fallTime(dy)

/** The least road between two chimneys `t` s in: what the flight covers while Delibird reloads and the player looks up, so every chimney can be served. */
export const minGap = (t: number): number => Math.ceil(deliverySpeed(t) * (DELIVERY.reload + 0.22)) + 16

/** A chimney to come: how much road after the last one, how far below the present's start its mouth is, and its kind. */
export type NextChimney = { gap: number; dy: number; kind: ChimneyKind }

/**
 * The next chimney of the street, `t` s into the round: `sinceGold` chimneys
 * went by since the last golden one and `goldAt` is the count the next comes
 * at (`goldEvery`); `rnd` hands in two numbers in [0, 1).
 */
export const nextChimney = (t: number, sinceGold: number, goldAt: number, rnd: () => number): NextChimney => {
  const spread = DELIVERY.spread.from + (DELIVERY.spread.to - DELIVERY.spread.from) * into(t)
  return {
    gap: minGap(t) + Math.floor(rnd() * spread),
    dy: DELIVERY.fall.min + Math.floor(rnd() * (DELIVERY.fall.max - DELIVERY.fall.min + 1)),
    kind: sinceGold + 1 >= goldAt ? 'gold' : 'brick',
  }
}

/** How many chimneys until the next golden one, from a number in [0, 1). */
export const goldEvery = (r: number): number => DELIVERY.gold.from + Math.floor(r * (DELIVERY.gold.more + 1))

/** How a present `dx` from the middle of a chimney's mouth lands as it reaches it: down its middle, down it, or beside it. */
export const landing = (dx: number, kind: ChimneyKind): 'perfect' | 'in' | 'miss' => {
  const half = DELIVERY.chimneys[kind].half
  const off = Math.abs(dx)
  return off <= half * DELIVERY.perfect ? 'perfect' : off <= half ? 'in' : 'miss'
}

/** What a delivery scores: the chimney's points, half as much again down its middle, times the multiplier of the `combo` deliveries before it. */
export const deliveryPoints = (kind: ChimneyKind, perfect: boolean, combo: number): number =>
  Math.round(DELIVERY.chimneys[kind].points * (perfect ? DELIVERY.perfectMult : 1)) * comboMult(combo)

/** The feats a round hit: 25 deliveries in a row, five golden chimneys served. */
export const deliveryFeats = (round: { bestCombo: number; golden: number }): string[] => [
  ...(round.bestCombo >= 25 ? [DELIVERY_FEATS.combo25] : []),
  ...(round.golden >= 5 ? [DELIVERY_FEATS.golden5] : []),
]

/** Where the play band stands on a canvas `w` × `hgt`: Delibird's x, always `ahead` from the right edge, and the row its present starts on. */
export const bandOf = (w: number, hgt: number) => {
  const need = DELIVERY.hold + DELIVERY.fall.max + 30
  // Upright, the band sits low under a tall sky; sideways it takes the whole height.
  const top = Math.max(2, Math.floor((hgt - need) * 0.5))
  return { bird: w - DELIVERY.ahead, hold: top + DELIVERY.hold }
}
