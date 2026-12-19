import { HALLOWEEN } from '../../src/data/halloween'
import { candyGoalAt } from '../../src/game/communityGoal'
import { GOAL_CACHE_MS, sumCapped } from './communityGoals'
import { sharedRead } from './sharedRead'
import type { Sql } from './db'

/**
 * The Noite das Bruxas' Meta da comunidade (`game/communityGoal.ts`): every
 * account's candy jar summed, each counting up to `HALLOWEEN.community.cap`,
 * banned players' left out (`sumCapped`). A jar only grows (`mergeSaves`
 * keeps the fuller one), so the sum does too, and once it reaches the goal it
 * stays reached.
 */
export const candyGoalStore = (sql: Sql, now = () => Date.now()) => ({
  /** `GET /candy-goal`: the candies counted, the goal and whether they reached it. One sum at a time, the last answer served while the next runs (`sharedRead`). */
  status: sharedRead(async () => candyGoalAt(await sumCapped(sql, 'halloween', 'candies', HALLOWEEN.community.cap)), GOAL_CACHE_MS, now, 'candy goal'),
})

export type CandyGoalStore = ReturnType<typeof candyGoalStore>
