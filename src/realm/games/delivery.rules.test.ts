import { describe, expect, it } from 'vitest'
import { MINIGAMES } from '../../data/minigames'
import { DELIVERY, comboMult, deliveryFeats, deliveryPoints, deliverySpeed, fallTime, fallen, goldEvery, landing, lead, minGap, nextChimney } from './delivery.rules'

/** A whole round on a street drawn from `rnd`, every chimney served as `aim` says (null: let it go by): the score. */
const round = (rnd: () => number, aim: (i: number) => 'perfect' | 'in' | null) => {
  let t = 0
  let score = 0
  let combo = 0
  let sinceGold = 0
  let goldAt = goldEvery(rnd())
  let served = 0
  for (let i = 0; ; i++) {
    const next = nextChimney(t, sinceGold, goldAt, rnd)
    // The flight reaches it `gap` px on, at the speed it has by then (a small step is close enough).
    for (let left = next.gap; left > 0; left -= deliverySpeed(t) * 0.01) t += 0.01
    if (t >= DELIVERY.round) return { score, served }
    if (next.kind === 'gold') {
      sinceGold = 0
      goldAt = goldEvery(rnd())
    } else sinceGold += 1
    const how = aim(i)
    if (how === null) {
      combo = 0
      continue
    }
    score += deliveryPoints(next.kind, how === 'perfect', combo)
    combo += 1
    served += 1
  }
}

/** A fixed stream of numbers in [0, 1). */
const stream = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0), seed / 4294967296)

describe('the flight', () => {
  it('speeds up from the first second to the last, and no further', () => {
    expect(deliverySpeed(0)).toBe(DELIVERY.speed.from)
    expect(deliverySpeed(DELIVERY.round)).toBe(DELIVERY.speed.to)
    expect(deliverySpeed(DELIVERY.round + 30)).toBe(DELIVERY.speed.to)
    for (let t = 1; t <= DELIVERY.round; t++) expect(deliverySpeed(t)).toBeGreaterThan(deliverySpeed(t - 1))
  })

  it('leaves time to reload between any two chimneys', () => {
    for (let t = 0; t <= DELIVERY.round; t += 0.5) expect(minGap(t) / deliverySpeed(t)).toBeGreaterThan(DELIVERY.reload + 0.2)
  })

  it('never draws two chimneys closer than that, nor one out of reach', () => {
    const rnd = stream(7)
    for (let t = 0; t <= DELIVERY.round; t += 0.25) {
      const c = nextChimney(t, 0, 99, rnd)
      expect(c.gap).toBeGreaterThanOrEqual(minGap(t))
      expect(c.dy).toBeGreaterThanOrEqual(DELIVERY.fall.min)
      expect(c.dy).toBeLessThanOrEqual(DELIVERY.fall.max)
      expect(c.kind).toBe('brick')
    }
    expect(nextChimney(10, 4, 5, rnd).kind).toBe('gold')
    expect([goldEvery(0), goldEvery(0.999)]).toEqual([DELIVERY.gold.from, DELIVERY.gold.from + DELIVERY.gold.more])
  })
})

describe('a present', () => {
  it('falls for as long as its fall says', () => {
    for (const dy of [DELIVERY.fall.min, 60, DELIVERY.fall.max]) expect(fallen(fallTime(dy))).toBeCloseTo(dy, 6)
  })

  it('needs more lead the faster the flight and the lower the chimney', () => {
    expect(lead(50, 60)).toBeGreaterThan(lead(5, 60))
    expect(lead(20, DELIVERY.fall.max)).toBeGreaterThan(lead(20, DELIVERY.fall.min))
    // Never so far ahead that the chimney is off a phone held upright (about 150 px of street ahead of Delibird).
    expect(lead(DELIVERY.round, DELIVERY.fall.max)).toBeLessThan(60)
  })

  it('lands down the middle, down the chimney, or beside it', () => {
    expect(landing(0, 'brick')).toBe('perfect')
    expect(landing(-3, 'brick')).toBe('perfect')
    expect(landing(8, 'brick')).toBe('in')
    expect(landing(-10, 'brick')).toBe('miss')
    // A golden chimney is narrower.
    expect(landing(8, 'gold')).toBe('miss')
  })
})

describe('the score', () => {
  it('grows a multiplier every five deliveries in a row, up to ×5', () => {
    expect([0, 4, 5, 10, 19, 20, 80].map(comboMult)).toEqual([1, 1, 2, 3, 4, 5, 5])
    expect(deliveryPoints('brick', false, 0)).toBe(10)
    expect(deliveryPoints('brick', true, 0)).toBe(15)
    expect(deliveryPoints('gold', true, 20)).toBe(225)
  })

  it("never passes the game's top score, even on the densest street played without a fault", () => {
    // Every chimney as close as the rules allow (`rnd` 0: no spread, a golden one as often as it comes), all down the middle.
    const best = round(() => 0, () => 'perfect')
    expect(best.score).toBeLessThanOrEqual(MINIGAMES.delivery.maxScore)
    expect(best.score).toBeGreaterThan(MINIGAMES.delivery.maxScore / 2)
  })

  it("puts the trophy within a very good round's reach and out of a careless one's", () => {
    const trophy = MINIGAMES.delivery.trophies[0].after.at
    // A flawless round on an ordinary street, half of it down the middle.
    const great = round(stream(3), (i) => (i % 2 ? 'perfect' : 'in'))
    // One chimney in four missed: the combo never gets far.
    const careless = round(stream(3), (i) => (i % 4 === 3 ? null : 'in'))
    expect(great.score).toBeGreaterThan(trophy)
    expect(careless.score).toBeLessThan(trophy)
  })

  it('tells the feats of a round', () => {
    expect(deliveryFeats({ bestCombo: 24, golden: 4 })).toEqual([])
    expect(deliveryFeats({ bestCombo: 25, golden: 5 })).toEqual(['combo25', 'golden5'])
  })
})
