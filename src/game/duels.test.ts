import { describe, expect, it } from 'vitest'
import { DUEL } from '../data/quests'
import type { SwordId } from '../data/legends'
import { holdsCarry } from './attacks'
import { createDuel } from './duels'
import { spawnEnemy } from './enemies'
import { createGame, step } from './game'
import { TICK } from './replay'
import type { MoveId } from './moves'

/** A run with `sword` waiting where the player stands, a crowd 70 px off for the lunges to go for. */
const waiting = (sword: SwordId, move: MoveId) => {
  const g = createGame('charmander', { w: 480, h: 270 }, 1234)
  g.phase = 'playing'
  const p = g.player
  p.moves = [{ id: move, level: 1, cooldown: 0 }]
  g.quests.duel = { ...createDuel(sword), stage: 'waiting', x: Math.round(p.x), y: Math.round(p.y), left: DUEL.wait }
  for (let i = 0; i < 6; i++) spawnEnemy(g, 'rattata', p.x + 70 + (i % 3) * 6, p.y + (i - 3) * 6)
  return g
}

describe('a Sword waiting for its duel', () => {
  it('holds a lunge in its circle while it waits, not before it shows nor once the duel is on (holdsCarry)', () => {
    const g = waiting('cobalion', 'quickAttack')
    const d = g.quests.duel!
    const at = (dx: number) => ({ x: d.x + dx, y: d.y, radius: g.player.radius })
    expect(holdsCarry(g, at(DUEL.circle - 2))).toBe(true)
    expect(holdsCarry(g, at(DUEL.circle + 2))).toBe(false)
    for (const stage of ['hidden', 'dueling', 'done'] as const) {
      d.stage = stage
      expect(holdsCarry(g, at(0))).toBe(false)
    }
  })

  it('starts for a player standing in its circle with Flame Charge, Aqua Step or Quick Attack', () => {
    const cases = [
      ['cobalion', 'flameCharge'],
      ['terrakion', 'aquaStep'],
      ['virizion', 'quickAttack'],
    ] as const
    for (const [sword, move] of cases) {
      const g = waiting(sword, move)
      let lunged = false
      for (let t = 0; t < DUEL.stand + 1 && g.quests.duel!.stage === 'waiting'; t += TICK) {
        // Quick Attack waits for the lunge button: the player keeps pressing it.
        step(g, { move: { x: 0, y: 0 }, special: false, lunge: move === 'quickAttack' }, TICK)
        lunged ||= g.attacks.some((a) => a.move === move && a.motion.kind === 'lunge')
      }
      // The move did try to carry the player off: the circle held them.
      expect(lunged, `${move} lunged`).toBe(true)
      expect(g.quests.duel!.stage, `${sword} with ${move}`).toBe('dueling')
    }
  })
})
