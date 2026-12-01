import { describe, expect, it } from 'vitest'
import { spawnEnemy } from './enemies'
import { chooseOffer, step } from './game'
import { NO_RANKS } from './meta'
import { maxMoveLevel, moveStats } from './moves'
import { startGame, TICK } from './replay'
import type { Attack } from './types'

/**
 * How long each Stone Axe splinter stayed out after landing (s), over `seconds`
 * of casting at Lv `level` at a foe that never falls, the player's stats
 * pushed by `boost` (more per cast, quicker casts: what used to crumble the oldest),
 * and the duration its card shows.
 */
const splinters = (level: number, seconds: number, boost: { amount: number; cooldown: number }) => {
  const g = startGame({ seed: 3, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } })
  chooseOffer(g, g.player.offers[0]!)
  g.player.moves = [{ id: 'stoneAxe', level, cooldown: 0, path: 0 }]
  const foe = spawnEnemy(g, 'onix', 40, 0)
  const born = new Map<Attack, number>()
  const lived: number[] = []
  let duration = 0
  for (let t = 0; t < seconds; t += TICK) {
    g.player.stats.amount = boost.amount
    g.player.stats.cooldown = boost.cooldown
    duration = moveStats('stoneAxe', level, g.player.stats).duration
    foe.hp = foe.maxHp
    g.player.hp = g.player.stats.maxHp
    g.player.iframes = 1
    step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
    const out = new Set(g.attacks.filter((a) => a.visual === 'axeSplinter' && a.age >= 0))
    for (const a of out) if (!born.has(a)) born.set(a, g.now)
    for (const [a, at] of born) {
      if (out.has(a)) continue
      lived.push(g.now - at)
      born.delete(a)
    }
  }
  return { lived, duration }
}

describe('Stone Axe', () => {
  it('keeps every splinter out for the duration its card shows, at every level, however many it casts', () => {
    for (const boost of [{ amount: 0, cooldown: 1 }, { amount: 3, cooldown: 0.6 }]) {
      for (let level = 1; level <= maxMoveLevel('stoneAxe'); level++) {
        const { lived, duration } = splinters(level, 10, boost)
        expect(lived.length).toBeGreaterThan(5)
        for (const s of lived) expect(Math.abs(s - duration)).toBeLessThanOrEqual(2 * TICK)
      }
    }
  }, 60_000)
})
