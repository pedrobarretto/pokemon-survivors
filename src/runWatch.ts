import type { BugError } from './game/bugReport'
import { isRecord } from './game/parse'

/**
 * How the crash watch (`bugReport.ts`) outlives the page, and how the next boot
 * tells a run whose page died from one that is fine:
 * - a mirror of the last write in IndexedDB. Browsers save localStorage to disk late (Chrome
 *   was seen 18 s behind), so a browser killed right after its tab was closed or
 *   hidden used to bring back an old "playing" watch: a crash that never was;
 * - a Web Lock held while the page has a run. The browser lets go of it when the page dies,
 *   so a second tab opened beside a run can see that run is alive.
 * Both are best effort: without them the watch is localStorage's alone.
 */

/* ---------------- Rules (pure) ---------------- */

/** An error this close (ms) to the page going away counts as what broke the game, whatever the run did after it. */
const ERROR_FRESH_MS = 5000
/** Seconds the run plays on after an error that say it didn't freeze the game. */
const PLAYED_ON = 2

/**
 * Whether the session's last error explains the page going away at `at`: a player reloading a frozen
 * game counts as a crash, one leaving a game that went on playing doesn't. `since` is what the run
 * had played when the error came, `played` when the watch last wrote (`BugRun.played`, which goes on
 * inside a rift). A new run in between makes it smaller, which is playing on too. A frame that throws over and over keeps its error fresh.
 */
export const errorBrokeIt = (error: BugError | null, at: string, since: number | null, played: number) => {
  if (!error) return false
  // A watch from a build before `since`, or a date that doesn't read: as it always counted.
  const gap = Date.parse(at) - Date.parse(error.at)
  if (since === null || !Number.isFinite(gap)) return true
  return gap < ERROR_FRESH_MS || Math.abs(played - since) < PLAYED_ON
}

const writtenAt = (v: unknown) => {
  const at = isRecord(v) && typeof v.at === 'string' ? Date.parse(v.at) : NaN
  return Number.isFinite(at) ? at : -Infinity
}

/** The later of the two stores' records (localStorage's on a tie), null when that one says the run ended (`gone`) or there's none. */
export const latestWatch = (stored: unknown, mirrored: unknown): unknown => {
  const last = writtenAt(mirrored) > writtenAt(stored) ? mirrored : stored
  return isRecord(last) && last.gone !== true ? last : null
}

/* ---------------- The mirror ---------------- */

const STORE = 'watch'
const KEY = 'last'

let opening: Promise<IDBDatabase | null> | null = null
let db: IDBDatabase | null = null

/** The mirror's database, opened once and again after iOS drops it in the background; null where there is none. */
const openMirror = () =>
  (opening ??= new Promise<IDBDatabase | null>((done) => {
    try {
      const ask = indexedDB.open('ps:runWatch', 1)
      ask.onupgradeneeded = () => ask.result.createObjectStore(STORE)
      ask.onsuccess = () => {
        db = ask.result
        db.onclose = db.onversionchange = () => {
          db?.close()
          db = opening = null
        }
        done(db)
      }
      ask.onerror = ask.onblocked = () => done(null)
    } catch {
      done(null)
    }
  }))

const put = (to: IDBDatabase, record: object) => {
  try {
    const tx = to.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(record, KEY)
    // At once: a page going away gets no later task to commit in.
    tx.commit?.()
  } catch {
    // The connection died: the next write opens another.
    db = opening = null
  }
}

/** Mirrors the watch's last write (`{ at, … }`, or `{ at, gone: true }` once the run is over). */
export const mirrorWatch = (record: object) => {
  if (db) return put(db, record)
  void openMirror().then((to) => to && put(to, record))
}

/** How long the boot waits for the browser's answers before going by localStorage alone. */
const ANSWER_MS = 2000

const within = <T>(answer: Promise<T>, otherwise: T) =>
  Promise.race([answer.catch(() => otherwise), new Promise<T>((done) => setTimeout(() => done(otherwise), ANSWER_MS))])

/** The mirror's last record, or null. */
export const readMirror = () =>
  within<unknown>(
    openMirror().then(
      (from) =>
        new Promise<unknown>((done) => {
          if (!from) return done(null)
          const ask = from.transaction(STORE).objectStore(STORE).get(KEY)
          ask.onsuccess = () => done(ask.result ?? null)
          ask.onerror = () => done(null)
        }),
    ),
    null,
  )

/* ---------------- The lock ---------------- */

const lockName = (id: string) => `ps:run:${id}`

/** Lets go of the lock held, or gives up the one asked for. */
let letGo: (() => void) | null = null

/** Holds the lock that says page `id` is alive with a run. */
export const holdRunLock = (id: string) => {
  if (letGo || !navigator.locks) return
  const held = new Promise<void>((done) => (letGo = done))
  navigator.locks.request(lockName(id), () => held).catch(() => {})
}

/** No run anymore, or the page is going away (a held lock would keep it out of the back/forward cache). */
export const dropRunLock = () => {
  letGo?.()
  letGo = null
}

/** Whether the page that wrote watch `id` is still open somewhere with its run. */
export const runAlive = (id: string) =>
  id && navigator.locks ? within(navigator.locks.query().then((s) => (s.held ?? []).some((l) => l.name === lockName(id))), false) : Promise.resolve(false)
