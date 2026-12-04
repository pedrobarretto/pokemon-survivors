import { HALLOWEEN } from '../../src/data/halloween'
import { candyGoalAt, type CandyGoal } from '../../src/game/communityGoal'
import { GOAL_CACHE_MS, sumCapped } from './communityGoals'
import type { Sql } from './db'

/**
 * The Noite das Bruxas' Meta da comunidade (`game/communityGoal.ts`): every
 * account's candy jar summed, each counting up to `HALLOWEEN.community.cap`,
 * banned players' left out (`sumCapped`). A jar only grows (`mergeSaves`
 * keeps the fuller one), so the sum does too, and once it reaches the goal it
 * stays reached.
 */
export const candyGoalStore = (sql: Sql, now = () => Date.now()) => {
  let cached: { at: number; goal: CandyGoal } | null = null

  return {
    /** `GET /candy-goal`: the candies counted, the goal and whether they reached it. */
    status: async (): Promise<CandyGoal> => {
      const at = now()
      if (cached && at - cached.at < GOAL_CACHE_MS) return cached.goal
      const goal = candyGoalAt(await sumCapped(sql, 'halloween', 'candies', HALLOWEEN.community.cap))
      cached = { at, goal }
      return goal
    },
  }
}

export type CandyGoalStore = ReturnType<typeof candyGoalStore>
