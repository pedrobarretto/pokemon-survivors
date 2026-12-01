import type { Failure } from './api'

/**
 * How the Zona Safári rides out a flaky network (WAV-171). Pure and
 * import-light so its rule is tested without the network: the screen hands
 * `withRetries` the call and the wait.
 */

/** The pauses (ms) before each repeat of a call that never got its answer; past the last, the screen says the Zone didn't answer. */
export const SAFARI_RETRY = [600, 1_500] as const

/**
 * A failure that may be only the answer lost on the way back: out of reach
 * (`status` 0) or a server hiccup with no word of its own (`offline`). A
 * refusal the API spelled out (`stale`, `illegal`, `missing`, `cap`, `funds`,
 * `profile`, `closed`) or a 429 is real and is never repeated.
 */
export const lostOnTheWay = (f: Failure) => f.status !== 429 && (f.status === 0 || f.error === 'offline')

/**
 * Runs `call`, and again after each pause in `SAFARI_RETRY` while it fails
 * with an answer lost on the way (`lostOnTheWay`). Stops early once the game
 * is closed (`alive`). Hands back the last answer, failure or not.
 */
export const withRetries = async <T>(call: () => Promise<T | Failure>, isFailed: (v: T | Failure) => v is Failure, wait: (ms: number) => Promise<void>, alive: () => boolean): Promise<T | Failure> => {
  let got = await call()
  for (const pause of SAFARI_RETRY) {
    if (!isFailed(got) || !lostOnTheWay(got) || !alive()) return got
    await wait(pause)
    if (!alive()) return got
    got = await call()
  }
  return got
}
