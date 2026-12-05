import { addGameGifts, refreshInbox } from './account'
import { createGoalFeed } from './communityFeed'
import { GOAL_STAGES, XMAS_ECONOMY } from './data/christmasEconomy'
import { isWinterDay } from './game/christmas'
import { finalPrizeOut, goalGifts, parsePresentGoal, presentStanding, type PresentGoal } from './game/christmasGoal'
import { countedFor } from './game/communityGoal'
import { brasiliaDay } from './game/day'
import { loadSave, today } from './ui/save'

/**
 * Natal 2026's Meta da comunidade on the device (`game/christmasGoal.ts`):
 * asks the API for the presents counted (`GET /present-goal`) in the
 * background (`createGoalFeed`), from the opening day through the grace,
 * until every stage is reached and the last prize is out. Each stage reached
 * turns into a Mystery Gift in the lobby's gift box (`goalGifts`), guests
 * too; the last answer stays on the device (`ps:presentGoal`), so the tree
 * and the gifts stand offline. Dev builds can fake the count
 * (`ps.presentGoal`).
 */

/** Dev override of the presents counted. */
let fake: number | null = null

/** The Brasília day on the missions' clock (the dev console moves it, `ps.natal`). */
const deviceDay = () => brasiliaDay(today())

const feed = createGoalFeed<PresentGoal>({
  path: '/present-goal',
  storage: 'ps:presentGoal',
  parse: parsePresentGoal,
  // Anything to ask: the winter is on, and a stage or the last prize's day is still to come.
  worth: (kept) => isWinterDay(deviceDay()) && !(kept !== null && presentStanding(kept.presents).reached && finalPrizeOut(kept.day)),
  // Faking, the day is the device's (so `ps.natal('2026-12-25')` brings the last prize out).
  shown: (kept) => (fake !== null ? { presents: fake, day: deviceDay(), reached: kept?.reached ?? [] } : kept),
  changed: () => refreshInbox(),
})

/** The goal as the API last answered (the dev count replacing it), or null before any answer. */
export const presentGoal = feed.get

/** Calls `fn` whenever the goal's state changes. Returns the unsubscribe. */
export const onPresentGoal = feed.on

/** Asks the API for the goal (`GET /present-goal`), at most once per 2 min unless `force`. Never throws. */
export const loadPresentGoal = feed.load

/** Boot: the kept answer stands at once, the goal's gifts join the gift box, and the first ask goes out once the game has loaded. */
export const startPresentGoal = () => {
  feed.start()
  addGameGifts(() => goalGifts(loadSave(), presentGoal()))
}

/**
 * The goal's numbers, for whoever shows them (the lobby's tree and card, the
 * goal's sheet, the Realm tree's): the `presents` counted (null before the
 * API's first answer), the `stage` reached out of `stages`, the count the
 * `next` stage takes and how many presents are `left` to it (null once all
 * are reached), how far along that stage it is (`fill`, 0..1), whether the
 * last stage fell (`reached`) and its prize is out (`finalOut`), and this
 * save's own share: the presents it `earned` and how many of them count
 * (`counted`, up to `cap`).
 */
export type PresentGoalNumbers = {
  presents: number | null
  stage: number
  stages: number
  next: number | null
  left: number | null
  fill: number
  reached: boolean
  finalOut: boolean
  earned: number
  counted: number
  cap: number
}

export const presentGoalNumbers = (): PresentGoalNumbers => {
  const goal = presentGoal()
  const s = presentStanding(goal?.presents ?? 0)
  const earned = loadSave().christmas.presents
  return {
    presents: goal?.presents ?? null,
    stage: s.stage,
    stages: GOAL_STAGES,
    next: s.next,
    left: s.next === null ? null : s.next - s.count,
    fill: s.fill,
    reached: s.reached,
    finalOut: goal !== null && s.reached && finalPrizeOut(goal.day),
    earned,
    counted: countedFor(XMAS_ECONOMY.goal, earned),
    cap: XMAS_ECONOMY.goal.cap,
  }
}

/** The stage the trees stand at (the lobby's, the Realm's): the goal's, 0 to `GOAL_STAGES`; null while the winter isn't on or the API hasn't answered. */
export const presentGoalStage = (): number | null => {
  const goal = presentGoal()
  return goal !== null && isWinterDay(deviceDay()) ? presentStanding(goal.presents).stage : null
}

/**
 * Dev: `ps.presentGoal()` prints the goal's numbers, `ps.presentGoal(9_900_000)`
 * fakes the presents counted (each stage it reaches lands in the gift box; the
 * last one's only from 25/12 on, `ps.natal('2026-12-25')`), `ps.presentGoal(null)`
 * drops the fake, `('fetch')` asks the API now and `('reset')` forgets the
 * answer kept on the device.
 */
export const devPresentGoal = (arg?: number | null | 'fetch' | 'reset') => {
  if (arg === 'fetch') return loadPresentGoal(true).then(presentGoalNumbers)
  if (arg === 'reset') feed.forget()
  else if (arg !== undefined) {
    fake = arg === null ? null : Math.max(0, Math.floor(arg))
    feed.notify()
  }
  return presentGoalNumbers()
}
