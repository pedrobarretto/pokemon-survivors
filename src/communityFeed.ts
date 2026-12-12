import { API_URL } from './account'
import { timeoutSignal } from './net/timeout'

/**
 * A community goal on the device (`game/communityGoal.ts`): asks the API for
 * where it stands in the background, never blocking play (guests too, it's
 * public), keeps the last answer on the device so it shows at once and
 * offline, and tells whoever listens. Each event's goal makes its own feed
 * (`src/candyGoal.ts`, `src/presentGoal.ts`) from its route, its storage key
 * and its parser.
 */

/** Asking again sooner than this (ms) reuses the last answer (the API caches its sum 2 min). */
const REFRESH_MS = 120_000

const TIMEOUT_MS = 12_000

type FeedOptions<G> = {
  /** The API's route (`/candy-goal`). */
  path: string
  /** Where the last answer is kept on the device. */
  storage: string
  /** The route's answer (and the kept one) into the goal, or null when it isn't one. */
  parse: (v: unknown) => G | null
  /** Whether there's anything to ask now, given the answer kept (an API is checked here already). */
  worth: (kept: G | null) => boolean
  /** What the game shows for the answer kept: a dev fake in its place, say. The answer itself when left out. */
  shown?: (kept: G | null) => G | null
  /** Called with what's shown on every change, before the listeners. */
  changed?: (shown: G | null) => void
}

export const createGoalFeed = <G>({ path, storage, parse, worth, shown = (kept) => kept, changed }: FeedOptions<G>) => {
  let kept: G | null = null
  let lastAsk = -Infinity
  let asking: Promise<G | null> | null = null
  const listeners = new Set<(goal: G | null) => void>()

  const stored = (): G | null => {
    try {
      return parse(JSON.parse(localStorage.getItem(storage) ?? 'null'))
    } catch {
      return null
    }
  }

  /** The goal as it stands (`shown`), or null before any answer. */
  const get = () => shown(kept)

  /** Tells everyone the goal changed (an answer, a dev fake set or dropped). */
  const notify = () => {
    const now = get()
    changed?.(now)
    listeners.forEach((fn) => fn(now))
  }

  /** Asks the API for the goal, at most once per `REFRESH_MS` unless `force`. Never throws. */
  const load = (force = false): Promise<G | null> => {
    if (!API_URL || !worth(kept)) return Promise.resolve(get())
    if (asking) return asking
    if (!force && performance.now() - lastAsk < REFRESH_MS) return Promise.resolve(get())
    lastAsk = performance.now()
    asking = (async () => {
      try {
        const res = await fetch(`${API_URL}${path}`, { signal: timeoutSignal(TIMEOUT_MS) })
        const next = res.ok ? parse(await res.json()) : null
        if (next) {
          kept = next
          try {
            localStorage.setItem(storage, JSON.stringify(next))
          } catch {
            // Nothing to do: the answer still stands until a reload.
          }
          notify()
        }
      } catch (err) {
        console.warn(`${path} failed`, err)
      } finally {
        asking = null
      }
      return get()
    })()
    return asking
  }

  return {
    get,
    load,
    notify,
    /** Calls `fn` whenever the goal's state changes. Returns the unsubscribe. */
    on: (fn: (goal: G | null) => void) => {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    /** Boot: the last answer kept on the device stands at once; the first ask goes out once the game has loaded, and coming back to the game asks again. */
    start: () => {
      kept = stored()
      changed?.(get())
      setTimeout(() => void load(), 5000)
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void load())
    },
    /** Forgets the answer kept on the device (the dev console). */
    forget: () => {
      try {
        localStorage.removeItem(storage)
      } catch {
        // Nothing to do.
      }
      kept = null
      notify()
    },
  }
}
