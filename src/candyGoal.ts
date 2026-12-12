import { createGoalFeed } from './communityFeed'
import { HALLOWEEN } from './data/halloween'
import { candyGoalAt, parseCandyGoal, setCommunityOpen, type CandyGoal } from './game/communityGoal'
import { brasiliaDay } from './game/day'
import { today } from './ui/save'

/**
 * The Noite das Bruxas' Meta da comunidade on the device
 * (`game/communityGoal.ts`): asks the API for the candies counted
 * (`GET /candy-goal`) in the background (`createGoalFeed`), from the night's
 * first day until the goal is reached. Once it is, Mega Darkrai opens and
 * stays open on this device (`ps:candyGoal`), offline too. Dev builds can
 * fake the count (`ps.candyGoal`).
 */

/** Dev override of the candies counted. */
let fake: number | null = null

const feed = createGoalFeed<CandyGoal>({
  path: '/candy-goal',
  storage: 'ps:candyGoal',
  parse: parseCandyGoal,
  // Anything to ask: the night begun, and the goal not reached yet.
  worth: (kept) => brasiliaDay(today()) >= HALLOWEEN.from && kept?.reached !== true,
  shown: (kept) => (fake !== null ? candyGoalAt(fake) : kept),
  changed: (goal) => setCommunityOpen(goal?.reached === true),
})

/** The goal as it stands (the dev count replacing the API's), or null before any answer. */
export const candyGoal = feed.get

/** Calls `fn` whenever the goal's state changes. Returns the unsubscribe. */
export const onCandyGoal = feed.on

/** Asks the API for the goal (`GET /candy-goal`), at most once per 2 min unless `force`. Never throws. */
export const loadCandyGoal = feed.load

/** Boot: the last answer kept on the device opens Mega Darkrai at once; the first ask goes out once the game has loaded, and coming back to the game asks again. */
export const startCandyGoal = feed.start

/**
 * Dev: `ps.candyGoal()` prints the goal, `ps.candyGoal(14_990_000)` fakes the
 * candies counted (past the goal opens Mega Darkrai),
 * `ps.candyGoal(null)` drops the fake, `('fetch')` asks the API now and
 * `('reset')` forgets the kept answer (Mega Darkrai locked again until the next one).
 */
export const devCandyGoal = (arg?: number | null | 'fetch' | 'reset') => {
  if (arg === 'fetch') return loadCandyGoal(true)
  if (arg === 'reset') feed.forget()
  else if (arg !== undefined) {
    fake = arg
    feed.notify()
  }
  return candyGoal()
}
