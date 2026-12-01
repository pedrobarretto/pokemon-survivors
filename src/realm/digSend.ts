import type { DigHitAnswer } from '../net/realmApi'
import type { DigTool } from './games/dig.rules'

/**
 * How the Escavação sends its hits (`realm/games/dig.ts` draws each one at
 * once and queues it here). Pure and import-light so its rules are tested
 * without the network: the screen hands it `send`, `wait` and the clock.
 */

export const DIG_NET = {
  /** How long one try of a hit waits for the API (ms) before it's sent again. */
  timeoutMs: 3_000,
  /** How long a hit may wait for its answer (ms) before the screen says it's reconnecting. */
  slowMs: 2_000,
  /** The pauses (ms) between tries of the same hit while the API is out of reach; past the last, the wall is reloaded. */
  backoff: [400, 800, 1_500, 2_500, 4_000, 4_000, 4_000, 4_000, 4_000],
} as const

export type QueuedHit = { seq: number; tool: DigTool; cell: number }

/** What `send` answers: the API's answer, or why it didn't take the hit (status 0: out of reach). */
export type HitFailure = { status: number; error: string }

export type DrainDeps = {
  send: (hit: QueuedHit) => Promise<DigHitAnswer | HitFailure>
  wait: (ms: number) => Promise<void>
  now: () => number
  /** False once the game is closed: the drain stops where it is. */
  alive: () => boolean
  /** Takes an answer in (the screen draws what it uncovered); true when it ended the wall. */
  took: (answer: DigHitAnswer) => boolean
  /** Since when the hit at the head of the queue waits for an answer (`now()`), or null once answered. */
  waiting: (since: number | null) => void
}

export type Drained =
  | { kind: 'idle' }
  | { kind: 'ended' }
  | { kind: 'closed' }
  /** The API refused a hit (or never came back): the queue is emptied, `dropped` hits with it, and the wall must be reloaded. */
  | { kind: 'refused'; failure: HitFailure; dropped: number }

const failed = (v: DigHitAnswer | HitFailure): v is HitFailure => 'error' in v

/** A failure worth sending the same hit again for: out of reach, rate-limited or a server hiccup (the API answers a repeated number with the answer it stored). */
export const retryable = (f: HitFailure) => f.status === 0 || f.status === 429 || f.status >= 500

/** Whether the screen should say it's reconnecting: a hit has waited `DIG_NET.slowMs` for its answer. */
export const reconnecting = (since: number | null, now: number) => since !== null && now - since >= DIG_NET.slowMs

/**
 * Sends the queued hits one at a time, in order, each under its own number.
 * A hit that fails to arrive is sent again with the same number, after the
 * pauses in `DIG_NET.backoff`; a refused one (a 409: the API's wall isn't the
 * one drawn) empties the queue, since every later hit was aimed at a wall that
 * wasn't there, and hands the failure back for a reload.
 */
export const drainHits = async (queue: QueuedHit[], deps: DrainDeps): Promise<Drained> => {
  let tries = 0
  let since: number | null = null
  while (queue.length > 0) {
    if (!deps.alive()) return { kind: 'closed' }
    if (since === null) {
      since = deps.now()
      deps.waiting(since)
    }
    const got = await deps.send(queue[0]!)
    if (!deps.alive()) return { kind: 'closed' }
    if (failed(got)) {
      const pause = retryable(got) ? DIG_NET.backoff[tries] : undefined
      if (pause !== undefined) {
        tries++
        await deps.wait(pause)
        continue
      }
      const dropped = queue.length
      queue.length = 0
      deps.waiting(null)
      return { kind: 'refused', failure: got, dropped }
    }
    tries = 0
    since = null
    deps.waiting(null)
    queue.shift()
    if (deps.took(got)) return { kind: 'ended' }
  }
  return { kind: 'idle' }
}
