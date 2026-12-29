import { track } from './analytics'
import { accountHandle, accountUserId, API_URL, sessionToken, storedRef, storeRef } from './account'
import type { EnemyId } from './data/enemies'
import type { PlayableId } from './data/hatchlings'
import type { Difficulty } from './game/difficulty'
import { parseRunGems, type RunGems } from './game/gems'
import { isRecord } from './game/parse'
import { isDayKey, type DayKey } from './game/day'
import { isOutbreakSpecies } from './game/outbreak'
import { isUltraBeast, type UltraBeast } from './data/ultraBeasts'
import { isPlayable, parseChallengePlace, parseRefusal, parseRunResult, rankable, runRefusal, type Board, type BoardMetric, type BoardPeriod, type ChallengeBoard, type ChallengePlace, type ProfileRun, type PublicProfile, type RunMode, type RunRanks, type RunRefusal, type RunResult } from './game/ranking'
import { parseCreatorLinks } from './net/creatorTag'
import { firstTouch, landingRef, parseInvites, REF_PARAM } from './game/referral'
import { RULES_VERSION, type Recorder, type Replay } from './game/replay'
import { cutReplay, STREAM, STREAM_START, type ReplayChunk } from './game/replayStream'
import { ROUTES, SITE_URL } from './site/routes'
import { locale } from './i18n'
import { timeoutSignal } from './net/timeout'
import { backoff, BUSY, chunkWaits } from './net/busy'
import { TEAM_SIZE_KEYS, type CoopBoard, type CoopBoardEntry, type CoopChallengeBoard, type TeamSize } from './game/coopBoard'
import { fakeCoopBoard, fakeCoopChallengeBoard } from './coopBoardFakes'
import { fakeEra1Board, fakeEra1CoopBoard } from './era1Fakes'
import { fakeSnowBoard } from './natalSupportFakes'
import { fakeWinBoard } from './winBoardFakes'

/**
 * Ranked runs and the public side of accounts (boards, profiles, follows),
 * through the API (`server/`). Like `account.ts`, nothing here may block the
 * game: a signed-in player's next run gets its start token and seed ahead, on
 * the menus (a run that starts without one plays unranked), its result
 * waits in a queue in `localStorage` until the API takes it, and every read
 * fails soft (null), so the screens just say the ranking is out of reach.
 */

/** The boards and profiles read from the API; ranked runs also need an account. */
export const rankingEnabled = Boolean(API_URL)

const TIMEOUT_MS = 10_000

/**
 * How long a run's report may take to upload: its replay grows ~450 KB an hour, which a phone on a weak
 * connection can't send in `TIMEOUT_MS`, and a report that times out on every try waits in the queue
 * for good (WAV-268). It gets a second per `REPORT_BYTES_PER_S` bytes on top, up to `REPORT_MAX_MS`.
 */
const REPORT_BYTES_PER_S = 8 * 1024
const REPORT_MAX_MS = 120_000

export const reportTimeout = (bytes: number) => Math.min(REPORT_MAX_MS, TIMEOUT_MS + Math.ceil((bytes / REPORT_BYTES_PER_S) * 1000))

/** The API, with the player's token when there is one. Rejects offline, and past `ms`. */
const call = (path: string, token: string | null, init: RequestInit = {}, ms = TIMEOUT_MS) =>
  fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    signal: timeoutSignal(ms),
  })

/** A JSON body, or null when the call failed or answered an error; for an error, the API's `{ error }` when it said one. */
const read = async (path: string, token: string | null, init?: RequestInit, ms?: number): Promise<{ status: number; body: unknown; error: string | null }> => {
  try {
    const res = await call(path, token, init, ms)
    if (res.ok) return { status: res.status, body: await res.json(), error: null }
    const said: unknown = await res.json().catch(() => null)
    return { status: res.status, body: null, error: isRecord(said) && typeof said.error === 'string' ? said.error : null }
  } catch {
    return { status: 0, body: null, error: null }
  }
}

/** Called when the API plays newer rules than this build (`RULES_VERSION`): its runs would be refused as `outdated`. */
let rulesBehind = () => {}

/** Sets what to do when this build's rules fall behind the API's (`main.ts` loads the newer build). */
export const onRulesBehind = (then: () => void) => {
  rulesBehind = then
}

/* ---------------- Ranked runs ---------------- */

const QUEUE_KEY = 'ps:runs'

/** Results kept for the API at most (a replay records up to ~450 KB an hour); older ones give way. */
const MAX_PENDING = 10

/**
 * A run result waiting for the API, under the start token of the player who
 * played it, with its replay for the server to re-simulate (checked there).
 * `day` is the Desafio do dia it played (null: a regular run) and `streamed`
 * whether the API took a chunk of its stream; an entry an older build queued
 * says neither (`replaceable` then assumes the worst). `at`: when it was
 * queued (`Date.now()`; missing from an older build).
 */
type Pending = { userId: string; token: string; result: RunResult; replay: unknown; day?: DayKey | null; streamed?: boolean; at?: number }

const readQueue = (): Pending[] => {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]')
    if (!Array.isArray(data)) return []
    return data.flatMap((p: unknown): Pending[] => {
      const result = isRecord(p) ? parseRunResult(p.result) : null
      if (!isRecord(p) || !result || typeof p.userId !== 'string' || typeof p.token !== 'string') return []
      const day = p.day === null || isDayKey(p.day) ? p.day : undefined
      return [{ userId: p.userId, token: p.token, result, replay: p.replay, day, streamed: p.streamed === true, ...(typeof p.at === 'number' ? { at: p.at } : {}) }]
    })
  } catch {
    return []
  }
}

/**
 * Whether a new ticket for `day` would replace the token of the queued result
 * `p` on the API (`startRun` there), so its result could no longer report:
 * every unfinished challenge token is, a regular one only while none of its
 * stream reached the API.
 */
const replaceable = (p: Pending, day: DayKey | null) => (p.day === undefined ? true : day ? p.day !== null : p.day === null && !p.streamed)

/**
 * How long a queued result that a new ticket would replace holds that ticket up while it can't get
 * through (no connection, an upload that times out): a new token would replace its own on the API and
 * the run would be refused (WAV-268). Past this the ticket comes anyway, so a result the API will never
 * take can't keep every next run unranked.
 */
const HOLD_MS = 10 * 60_000

/** Whether a result of `userId` waiting in the queue holds up their next ticket of `day`'s kind (`replaceable`, `HOLD_MS`). */
const holdsTicket = (userId: string, day: DayKey | null, now = Date.now()) =>
  readQueue().some((p) => p.userId === userId && replaceable(p, day) && p.at !== undefined && now - p.at < HOLD_MS)

/** Stores the newest results: when storage is full (long endless replays), the oldest give way until the rest fit. False when none fit (storage left as it was). */
const storeQueue = (queue: Pending[]) => {
  for (let kept = queue.slice(-MAX_PENDING); kept.length > 0; kept = kept.slice(1)) {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(kept))
      return true
    } catch {
      // Full: try again without the oldest.
    }
  }
  return false
}

/** Keeps the newest results (`storeQueue`), or none when not even the newest fits. */
const writeQueue = (queue: Pending[]) => {
  if (storeQueue(queue)) return
  try {
    localStorage.removeItem(QUEUE_KEY)
  } catch {
    // Storage blocked: nothing waits for the API.
  }
}

/**
 * What became of a ranked run's result: on the boards (`ranked`, with the
 * player's position, and the challenge board's for a Desafio do dia run),
 * waiting for a connection (`queued`), refused by the server (`rejected`;
 * `outdated` when it played by older rules than the API's: the game was
 * updated while it played), never ranked because its start got no token (`unranked`), or taken but
 * kept off the boards because its replay didn't reach the API in time while
 * it played (`unlisted`: the connection dropped; only with the API's `STREAM_ENFORCE`).
 * A run the API took (`ranked`, `unlisted`) carries the run gems its report
 * brought (`gems`, null for none: the results' gem line).
 */
export type RankOutcome =
  | { kind: 'ranked'; ranks: RunRanks; challenge: ChallengePlace | null; gems: RunGems | null }
  | { kind: 'unlisted'; gems: RunGems | null }
  | { kind: 'rejected'; reason: RunRefusal }
  | { kind: 'queued' | 'outdated' | 'unranked' }

/** The run gems an outcome brought, or null. */
export const outcomeGems = (o: RankOutcome): RunGems | null => ('gems' in o ? o.gems : null)

const parseRanks = (body: unknown): RunRanks | null => {
  const ranks = isRecord(body) && isRecord(body.ranks) ? body.ranks : null
  const at = (v: unknown) => (typeof v === 'number' ? v : null)
  return ranks ? { day: at(ranks.day), week: at(ranks.week), all: at(ranks.all) } : null
}

/* ---------------- Replay streaming ---------------- */

/** The first wait before sending a chunk again, doubled on each failure up to `RETRY_MAX_MS`, drawn between half and all of it (`backoff`). */
const RETRY_MS = 2000
const RETRY_MAX_MS = 30_000

/**
 * A ranked run's replay on its way to the API while it plays
 * (`game/replayStream.ts`): once `STREAM.ticks` ticks were recorded since the
 * last chunk, they become the next one, sent in order and sent again while
 * the network is down or the API is busy (`chunkWaits`, WAV-316), one at a
 * time and in order: a chunk leaves the queue only once the API answered it
 * for good, and the same chunk sent twice (an answer lost after the API took
 * it) is taken as once. Any other failure ends the stream (the result still
 * reports, and the API decides what it's worth).
 */
type Stream = {
  token: string
  /** Called on every frame that stepped the run: cuts a chunk when one is due (an integer compare otherwise). */
  cut: (rec: Recorder) => void
  /** Sends the chunks cut so far. Whether none is left waiting (false: no connection, they wait). */
  flush: () => Promise<boolean>
  /** Whether the API took a chunk: a new ticket no longer replaces the run's token (`replaceable`). */
  streamed: () => boolean
}

const createStream = (token: string, live: Promise<boolean>): Stream => {
  let at = STREAM_START
  let seq = 0
  const waiting: { seq: number; chunk: ReplayChunk }[] = []
  let stopped = false
  let sending: Promise<boolean> = Promise.resolve(true)
  let retry: ReturnType<typeof setTimeout> | null = null
  let failures = 0
  let taken = false

  const stop = () => {
    stopped = true
    waiting.length = 0
  }

  const sendWaiting = async () => {
    if (!(await live)) stop()
    while (waiting.length > 0) {
      const session = await sessionToken()
      if (!session) return false
      const { seq: n, chunk } = waiting[0]!
      const { status } = await read(`/runs/${token}/chunks/${n}?${BUSY.query}`, session, { method: 'PUT', body: JSON.stringify(chunk) })
      // Only what stops the result too (no connection, an expired session, a busy API) keeps a chunk waiting: a result never waits on a broken chunk route.
      if (chunkWaits(status)) return false
      waiting.shift()
      if (status >= 300) stop()
      else taken = true
    }
    failures = 0
    return true
  }

  /** Tries again later, while this is the latest run's stream; once they're through, a result that waited behind them goes too. */
  const later = () => {
    if (retry !== null || streaming?.token !== token) return
    failures++
    retry = setTimeout(() => {
      retry = null
      void flush().then((ok) => ok && void flushRuns())
    }, backoff(failures, RETRY_MS, RETRY_MAX_MS, Math.random(), BUSY.retryAfterS * 1000))
  }

  const flush = (): Promise<boolean> =>
    (sending = sending.then(sendWaiting, sendWaiting).then((ok) => {
      if (!ok) later()
      return ok
    }))

  return {
    token,
    cut: (rec) => {
      if (stopped || rec.tick - at.tick < STREAM.ticks) return
      const { segment, next } = cutReplay(rec.replay, at, rec.tick)
      waiting.push({ seq: seq++, chunk: { from: at.tick, to: next.tick, ...segment } })
      at = next
      void flush()
    },
    flush,
    streamed: () => taken,
  }
}

/** The stream of the ranked run playing now, or of the last one (its result may still be on its way). */
let streaming: Stream | null = null

/** The first wait before sending a queued result again (`resendRuns`), doubled up to `RESEND_MAX_MS`, for at most `RESEND_TRIES` tries in a row. */
const RESEND_MS = 4000
const RESEND_MAX_MS = 120_000
const RESEND_TRIES = 10

const resend: { timer: ReturnType<typeof setTimeout> | null; failures: number } = { timer: null, failures: 0 }

/**
 * Sends the queued results again later, backing off (`backoff`), after a try the API refused for now (busy,
 * a deploy, no connection: WAV-316). Past `RESEND_TRIES` in a row it waits for the next boot or run, as before.
 */
const resendRuns = () => {
  if (resend.timer !== null || resend.failures >= RESEND_TRIES) return
  resend.failures++
  resend.timer = setTimeout(() => {
    resend.timer = null
    void flushRuns()
  }, backoff(resend.failures, RESEND_MS, RESEND_MAX_MS, Math.random(), BUSY.retryAfterS * 1000))
}

/** Sends a pending resend now: the tab came back (a sleeping tab's timers lag). */
const resendNow = () => {
  if (resend.timer === null) return
  clearTimeout(resend.timer)
  resend.timer = null
  void flushRuns()
}

/**
 * Sends the queued results of the signed-in player, oldest first. An answer
 * takes a result off the queue, whatever it says (a banned account's 403
 * too: it's `rejected`, never sent again); no connection, an expired
 * session, the rate limit or a busy API keep it (and the rest) for the next
 * try (`resendRuns`), as do chunks of its stream still waiting, which go
 * first. Returns what the API said, by token.
 */
const flushOnce = async () => {
  const done = new Map<string, RankOutcome>()
  const userId = accountUserId()
  const token = userId ? await sessionToken() : null
  if (!token) return done
  for (const p of readQueue().filter((q) => q.userId === userId)) {
    // The replay's chunks before its result: what they committed must be in by then.
    if (streaming?.token === p.token && !(await streaming.flush())) break
    const sent = JSON.stringify({ ...p.result, replay: p.replay })
    const { status, body, error } = await read(`/runs/${p.token}`, token, { method: 'PUT', body: sent }, reportTimeout(sent.length))
    if (status === 0 || status === 401 || status === 429 || status >= 500) {
      resendRuns()
      break
    }
    resend.failures = 0
    const ranks = parseRanks(body)
    const listed = !isRecord(body) || body.listed !== false
    const outdated = status === 400 && error === 'outdated'
    if (outdated) rulesBehind()
    const gems = isRecord(body) ? parseRunGems(body.gems) : null
    done.set(p.token, outdated ? { kind: 'outdated' } : !ranks ? { kind: 'rejected', reason: runRefusal(error) } : listed ? { kind: 'ranked', ranks, challenge: isRecord(body) ? parseChallengePlace(body.challenge) : null, gems } : { kind: 'unlisted', gems })
    // A newer result of the same run (endless mode) may have queued meanwhile: only this one is done.
    writeQueue(readQueue().filter((q) => q.token !== p.token || q.result.time > p.result.time))
  }
  return done
}

let flushing: Promise<Map<string, RankOutcome>> = Promise.resolve(new Map())

/** Sends what's queued (boot, end of a run). Calls take turns. Never throws. */
export const flushRuns = () => (flushing = flushing.then(flushOnce, flushOnce).catch(() => new Map<string, RankOutcome>()))

/**
 * A start token the API dealt ahead of its run, for the player `userId`, with
 * the seed the run must play (null from an API older than server seeds,
 * which takes any), the day's outbreak and whether the day is haunted (Noite
 * das Bruxas) by the API's clock (null from an older API), when it came
 * (`dealt`: the wall clock and the page's monotonic one) and the Desafio do
 * dia day it's for (null: a regular run).
 */
type Ticket = TicketPlan & { userId: string; day: DayKey | null; token: string; dealt: { wall: number; mono: number } }

/**
 * How long a ticket's day holds (its outbreak and haunting). The API accepts
 * the outbreak of the day a run starts or the day before (`outbreakFits`),
 * and a haunted run on an event day or the day after (`halloweenFits`), so a
 * day dealt less than a day before the run fits whatever the device's clock
 * says; past this, the run plays the device's day instead.
 */
const DAY_HOLD_MS = 20 * 3600 * 1000

/** How long a ticket has been held, by both clocks (sleep can stall the monotonic one, a clock fix jumps the wall one). */
const heldFor = (t: Ticket) => Math.max(Date.now() - t.dealt.wall, performance.now() - t.dealt.mono)

/** What a ticket tells its run: its seed, plus its day (outbreak, haunting and the Ultra Beast of the week) while it holds. */
const planOf = (t: Ticket): TicketPlan =>
  heldFor(t) < DAY_HOLD_MS
    ? { seed: t.seed, outbreak: t.outbreak, halloween: t.halloween, ultra: t.ultra, christmas: t.christmas }
    : { seed: t.seed, outbreak: null, halloween: null, ultra: null, christmas: null }

/**
 * A ticket held longer than this is asked for again when the menus prefetch:
 * the API times a run's first chunk from when its seed was dealt (a seed
 * known long before the run could be searched offline), so the seed in hand
 * should be fresh when Play is pressed.
 */
const FRESH_MS = 2 * 60 * 1000

/**
 * What a ticket in hand tells the next run: its seed, outbreak, haunting and Ultra Beast of the week (null: the game's own),
 * and Natal's Christmas run by the API's clock: its day, false outside the event, null from an API that doesn't say.
 */
export type TicketPlan = { seed: number | null; outbreak: EnemyId | null; halloween: boolean | null; ultra: UltraBeast | null; christmas: DayKey | false | null }

type TicketKind = 'regular' | 'challenge'

const kindOf = (day: DayKey | null): TicketKind => (day ? 'challenge' : 'regular')

/** The tickets in hand, one per kind: the API keeps only the newest of each kind live (besides runs already streaming). */
const held: Record<TicketKind, Ticket | null> = { regular: null, challenge: null }

/** Asks in flight, one per kind. */
const asking: Record<TicketKind, Promise<Ticket | null> | null> = { regular: null, challenge: null }

/**
 * Per kind, settles once every result reported so far that a new ticket of the
 * kind could replace (`replaceable`) reached the API or the queue: a challenge
 * run, or a regular one the API took no chunk of. Others don't hold tickets up.
 */
const reporting: Record<TicketKind, Promise<unknown>> = { regular: Promise.resolve(), challenge: Promise.resolve() }

/** Called whenever a ticket comes or an ask ends, for the Play that waits on one (`settled`). */
const changed = new Set<() => void>()

/** Whether `t` can start a run of `day` for the player signed in now. */
const fits = (t: Ticket | null, day: DayKey | null): t is Ticket => t !== null && t.userId === accountUserId() && t.day === day

/** A start token, its seed and the day (outbreak, haunting) from the API, or null (guest, offline, rate limited, a challenge that closed). */
const requestTicket = async (userId: string, day: DayKey | null): Promise<Ticket | null> => {
  const session = await sessionToken()
  if (!session) return null
  const { body } = await read('/runs', session, { method: 'POST', ...(day ? { body: JSON.stringify({ challenge: day }) } : {}) })
  if (!isRecord(body) || typeof body.token !== 'string') return null
  const seed = typeof body.seed === 'number' && Number.isSafeInteger(body.seed) ? body.seed : null
  const outbreak = isOutbreakSpecies(body.outbreak) ? body.outbreak : null
  const halloween = typeof body.halloween === 'boolean' ? body.halloween : null
  const ultra = isUltraBeast(body.ultra) ? body.ultra : null
  const christmas = isDayKey(body.christmas) ? body.christmas : body.christmas === false ? false : null
  // An API older than this answers no `rules`.
  if (typeof body.rules === 'number' && body.rules > RULES_VERSION) rulesBehind()
  return { userId, day, token: body.token, seed, outbreak, halloween, ultra, christmas, dealt: { wall: Date.now(), mono: performance.now() } }
}

/** The first wait before asking again for a ticket that didn't come, doubled on each miss up to `ASK_RETRY_MAX_MS`. */
const ASK_RETRY_MS = 2000
const ASK_RETRY_MAX_MS = 60_000

/**
 * The tickets the menus want (the day each is for) and the retry pending for
 * each: an ask that brings none (Clerk slow to load, a dropped connection)
 * is tried again until one is in hand, so Play finds it. A run's start stops
 * them all (`stopAsking`): a regular token dealt in its first seconds,
 * before its stream reaches the API, would replace the run's.
 */
const wanted: Record<TicketKind, { day: DayKey | null; wait: number; retry: ReturnType<typeof setTimeout> | null } | null> = { regular: null, challenge: null }

const stopAsking = () => {
  for (const kind of ['regular', 'challenge'] as const) {
    const want = wanted[kind]
    if (want?.retry) clearTimeout(want.retry)
    wanted[kind] = null
  }
}

/**
 * Asks the API for a ticket of `day`'s kind, or joins the ask in flight. The
 * ticket in hand stays until a new one comes, so a failed ask still leaves
 * Play one to start on. Queued results the new token would replace
 * (`replaceable`) go first, and one that still can't go holds the ask
 * (`holdsTicket`); the rest don't hold it up. A miss is tried again
 * later while the menus still want the kind (`wanted`).
 */
const ask = (userId: string, day: DayKey | null): Promise<Ticket | null> => {
  const kind = kindOf(day)
  asking[kind] ??= reporting[kind]
    .then(() => (readQueue().some((p) => p.userId === userId && replaceable(p, day)) ? flushRuns() : null))
    // A result the new token would replace that still couldn't go holds it up (`holdsTicket`): asked again later.
    .then(() => (holdsTicket(userId, day) ? null : requestTicket(userId, day)))
    .then((t) => (t && accountUserId() === userId ? (held[kind] = t) : null))
    .finally(() => {
      asking[kind] = null
      if (!fits(held[kind], day)) askLater(day)
      for (const fn of changed) fn()
    })
  return asking[kind]
}

/** Schedules the next try for a ticket the menus still want, backing off. */
const askLater = (day: DayKey | null) => {
  const want = wanted[kindOf(day)]
  if (!want || want.day !== day || want.retry) return
  want.retry = setTimeout(() => {
    want.retry = null
    const userId = accountUserId()
    if (wanted[kindOf(day)] === want && userId) void ask(userId, day)
  }, want.wait)
  want.wait = Math.min(want.wait * 2, ASK_RETRY_MAX_MS)
}

/** Asks again at once for each wanted ticket not in hand: the connection came back, or the tab did (a sleeping tab's retries lag). */
const askNow = () => {
  const userId = accountUserId()
  if (!userId) return
  for (const want of Object.values(wanted)) {
    if (!want || fits(held[kindOf(want.day)], want.day)) continue
    if (want.retry) clearTimeout(want.retry)
    want.retry = null
    want.wait = ASK_RETRY_MS
    void ask(userId, want.day)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', askNow)
  window.addEventListener('online', resendNow)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && (askNow(), resendNow()))
}

/**
 * Gets a ticket for the player's next run of this kind (`day`: a Desafio do
 * dia's) in the background, unless a fresh one is in hand, so pressing Play
 * never waits on the network; until one comes it keeps asking (`wanted`).
 * Call it only between runs (menus, results), never while a ranked run plays
 * its first seconds. Resolves to what the ticket tells its run
 * (`TicketPlan`), null without one.
 */
export const prefetchRanked = async (day: DayKey | null = null): Promise<TicketPlan | null> => {
  const userId = accountUserId()
  const kind = kindOf(day)
  if (!rankingEnabled || !userId) return null
  if (wanted[kind]?.day !== day) {
    if (wanted[kind]?.retry) clearTimeout(wanted[kind].retry)
    wanted[kind] = { day, wait: ASK_RETRY_MS, retry: null }
  }
  const have = held[kind]
  if (fits(have, day) && heldFor(have) < FRESH_MS) return planOf(have)
  const got = await ask(userId, day)
  return fits(got, day) ? planOf(got) : null
}

/**
 * A run played signed in. `stream` goes on every frame that stepped it, and
 * sends the replay to the API in chunks as it's recorded (see `Stream`).
 * `submit` reports its result with the replay so far
 * and resolves once the API took it (or the queue did); reporting again only
 * sends a longer run (a victory that went on into endless mode), else it
 * answers what it did last.
 */
export type RankedRun = {
  stream: (rec: Recorder) => void
  submit: (result: RunResult, replay: Replay) => Promise<RankOutcome>
  checkpoint: (time: number, result: () => RunResult, replay: Replay) => void
}

/** A run that starts signed in: the seed, outbreak and haunting it must play (null: the game's own) and its ranking. */
export type RankedStart = TicketPlan & { ranked: RankedRun }

const unranked: RankedRun = { stream: () => {}, submit: () => Promise.resolve({ kind: 'unranked' }), checkpoint: () => {} }

/**
 * Whether the API could take `result` at all (`parseRunResult`'s bounds, such
 * as `RANKED.maxTime`). The queue keeps nothing the API would refuse, which
 * `readQueue` drops anyway: a result past the bounds must never push out the
 * run's last one that fits.
 */
const reportable = (result: RunResult) => parseRunResult(result) !== null

/** Seconds of play between two checkpoints of a run going on past its report (endless mode). */
const CHECKPOINT_S = 60

/** Whether a run at `time` is due a checkpoint: it reported at `sent` (-1: not yet) and was last kept at `kept`. */
const checkpointDue = (time: number, sent: number, kept: number) => sent >= 0 && time >= Math.max(sent, kept) + CHECKPOINT_S

/**
 * How long Play waits on the loading screen, unseen, for a ticket not in hand
 * yet (or for the ask in flight, whose token replaces the one in hand): right
 * after the page loads, the ask waits for Clerk. Past it the screen says so
 * and offers to play without the ranking (`slow`), up to `TICKET_MAX_MS`.
 */
const TICKET_WAIT_MS = 4000
const TICKET_MAX_MS = 20_000

/** Whether a run of `day` can start on the ticket in hand now: one fits, and no ask in flight is about to replace its token. */
const ready = (day: DayKey | null) => fits(held[kindOf(day)], day) && asking[kindOf(day)] === null

/** Resolves once a run of `day` is `ready`, `ms` went by or `skip` settled, whichever is first. */
const settled = (day: DayKey | null, ms: number, skip: Promise<void> = new Promise(() => {})) =>
  new Promise<void>((done) => {
    const finish = () => {
      clearTimeout(timer)
      changed.delete(check)
      done()
    }
    const check = () => ready(day) && finish()
    const timer = setTimeout(finish, ms)
    changed.add(check)
    void skip.then(finish)
    check()
  })

/**
 * Takes the ticket for a run that begins now (`challenge`: the day of the
 * Desafio do dia it plays) and restarts its clock on the API. Without one
 * ready it asks (or joins the ask in flight) and waits `TICKET_WAIT_MS`, then
 * calls `slow` with a way to skip the wait and keeps waiting up to
 * `TICKET_MAX_MS` (not at all offline). Still without one, the run is
 * unranked and plays a seed and day of the game's own. Null for guests.
 */
export const startRanked = async (challenge: DayKey | null = null, slow: (skip: () => void) => void = () => {}): Promise<RankedStart | null> => {
  const userId = accountUserId()
  if (!rankingEnabled || !userId) return null
  const kind = kindOf(challenge)
  if (!ready(challenge)) {
    void prefetchRanked(challenge)
    await settled(challenge, TICKET_WAIT_MS)
    if (!ready(challenge) && navigator.onLine) {
      let skip = () => {}
      const skipped = new Promise<void>((done) => (skip = done))
      slow(skip)
      await settled(challenge, TICKET_MAX_MS - TICKET_WAIT_MS, skipped)
    }
  }
  stopAsking()
  const ticket = held[kind]
  if (!fits(ticket, challenge)) return { seed: null, outbreak: null, halloween: null, ultra: null, christmas: null, ranked: unranked }
  held[kind] = null
  const { token } = ticket
  // 409: another tab or device got a newer token since, so this one can't report.
  const live = sessionToken().then(async (session) => (session ? (await read(`/runs/${token}/start`, session, { method: 'POST' })).status !== 409 : true))
  let alive = true
  void live.then((ok) => (alive = ok))
  const stream = createStream(token, live)
  streaming = stream
  let sent = -1
  let kept = -1
  let last: Promise<RankOutcome> = Promise.resolve({ kind: 'unranked' })
  return {
    ...planOf(ticket),
    ranked: {
      stream: stream.cut,
      submit: (result, replay) => {
        if (result.time <= sent) return last
        sent = result.time
        // A copy now: the recorder keeps writing if the run goes on.
        const recorded: unknown = JSON.parse(JSON.stringify(replay))
        last = live.then(async (ok): Promise<RankOutcome> => {
          if (!ok) return { kind: 'unranked' }
          // Past the bounds (an endless run longer than `RANKED.maxTime`), the run's last checkpoint that fits reports instead.
          const fits = reportable(result)
          if (fits) writeQueue([...readQueue().filter((q) => q.token !== token), { userId, token, result, replay: recorded, day: challenge, streamed: stream.streamed(), at: Date.now() }])
          return (await flushRuns()).get(token) ?? (fits ? { kind: 'queued' } : { kind: 'rejected', reason: 'other' })
        })
        // A run the API took no chunk of yet holds up the next ticket of its kind until its result is in.
        if (challenge || !stream.streamed()) reporting[kind] = Promise.all([reporting[kind], last])
        return last
      },
      // Past its report (endless mode), the run's latest result waits in the queue unsent: if the page dies
      // (a crash, a closed tab), the next boot sends it, and the end's own report replaces it otherwise.
      checkpoint: (time, report, replay) => {
        if (!alive || !checkpointDue(time, sent, kept)) return
        const result = report()
        if (!rankable(result) || !reportable(result)) return
        kept = result.time
        // Storage too full even for this one leaves the queue as it was (its last checkpoint).
        storeQueue([...readQueue().filter((q) => q.token !== token), { userId, token, result, replay, day: challenge, streamed: stream.streamed(), at: Date.now() }])
      },
    },
  }
}

/* ---------------- Boards, profiles, follows ---------------- */

/** Which board to show (see `BoardQuery` on the server): the regular runs' or the Legend mode's (`mode`), by difficulty; `by` what it ranks (a win board takes no Pokémon, friends nor Era 1). */
export type BoardFilter = { by: BoardMetric; mode: RunMode; difficulty: Difficulty; period: BoardPeriod; starter: PlayableId | null; friends: boolean }

/**
 * Whether this build knows a run's Pokémon. The API may already rank one a
 * newer build added (a tab left open across a deploy), and the screens draw
 * every run from `PLAYABLE`: such runs are left out until the page reloads.
 */
const knownRun = (run: { starter: unknown }) => isPlayable(run.starter)

/** A board (or the challenge's) without the runs this build can't draw (`knownRun`). */
const knownBoard = <B extends Board>(board: B): B => ({ ...board, entries: board.entries.filter(knownRun), me: board.me && knownRun(board.me) ? board.me : null })

const knownRecords = (records: Partial<Record<Difficulty, ProfileRun>>): Partial<Record<Difficulty, ProfileRun>> =>
  Object.fromEntries(Object.entries(records).filter(([, run]) => run !== undefined && knownRun(run)))

/** A profile without the runs this build can't draw (`knownRun`). */
const knownProfile = (p: PublicProfile): PublicProfile => ({
  ...p,
  creator: parseCreatorLinks(p.creator),
  records: knownRecords(p.records ?? {}),
  ...(p.legendRecords ? { legendRecords: knownRecords(p.legendRecords) } : {}),
  recent: p.recent.filter(knownRun),
})

/** A board, or null when the API can't be reached. Friends boards need an account. */
export const fetchBoard = async (f: BoardFilter): Promise<Board | null> => {
  if (f.by === 'win' && winsFaked) return fakeWinBoard(f.mode, f.period)
  if (era1Faked !== null && f.period === 'era1') return fakeEra1Board(f.mode, era1Faked)
  if (snowFaked && f.period !== 'era1') return fakeSnowBoard(f.mode)
  const params = new URLSearchParams({ period: f.period, ...(f.by === 'win' ? { by: f.by } : {}), ...(f.mode === 'legend' ? { mode: f.mode } : {}), ...(f.starter ? { starter: f.starter } : {}), ...(f.friends ? { friends: '1' } : {}) })
  const { body } = await read(`/boards/${f.difficulty}?${params}`, await sessionToken())
  // An API from before the win boards ignores `by` and answers the survival one: out of reach, rather than the wrong times.
  if (f.by === 'win' && !(isRecord(body) && body.by === 'win')) return null
  // Our own API: a quick look at the shape is enough, past the Pokémon the screens draw.
  return isRecord(body) && Array.isArray(body.entries) ? knownBoard(body as Board) : null
}

/** A day's challenge board (friends only: who the player follows), or null when the API can't be reached. */
export const fetchChallengeBoard = async (day: DayKey, friends = false): Promise<ChallengeBoard | null> => {
  const { body } = await read(`/challenge/${day}${friends ? '?friends=1' : ''}`, await sessionToken())
  return isRecord(body) && Array.isArray(body.entries) && typeof body.total === 'number' ? { ...knownBoard(body as ChallengeBoard), refused: parseRefusal(body.refused) } : null
}

/** Dev: the Era 1 boards answer made-up ones of this many players (`era1Fakes.ts`, `ps.era1('fake')`); null asks the API. */
let era1Faked: number | null = null

export const fakeEra1Boards = (field: number | null) => {
  era1Faked = field
}

/** Dev: the fastest win boards answer made-up ones (`winBoardFakes.ts`, `ps.winBoard('open')`). */
let winsFaked = false

export const fakeWinBoards = (on: boolean) => {
  winsFaked = on
}

/** Dev: the live boards answer a made-up one whose supporters wear Natal 2026's snowflake seal (`natalSupportFakes.ts`, `ps.snow('board')`). */
let snowFaked = false

export const fakeSnowBoards = (on: boolean) => {
  snowFaked = on
}

/* ---------------- Co-op boards ---------------- */

/**
 * A co-op board's filter: the team size (Duplas, Trios, Squads), difficulty, period, friends (teams with someone the
 * player follows) and side (`mode`: `legend` for the co-op Legend runs' Lendário boards; the regular ones when left out).
 */
export type CoopBoardFilter = { size: TeamSize; difficulty: Difficulty; period: BoardPeriod; friends: boolean; mode?: RunMode }

/** Dev: the co-op reads answer made-up boards (`coopBoardFakes.ts`, `ps.coopBoard('fake')`). */
let coopFaked = false

export const fakeCoopBoards = (on: boolean) => {
  coopFaked = on
}

export const coopBoardsFaked = () => coopFaked

/** A team this build can draw: a record with two to four members, every Pokémon known (`knownRun`). */
const knownTeam = (e: unknown): e is CoopBoardEntry =>
  isRecord(e) && typeof e.rank === 'number' && typeof e.time === 'number' && Array.isArray(e.members) && e.members.length >= 2 && e.members.length <= 4 && e.members.every((m: unknown) => isRecord(m) && typeof m.handle === 'string' && typeof m.name === 'string' && isPlayable(m.starter))

/** A co-op board from an untrusted body, without the teams this build can't draw; null when it isn't one. */
const knownCoopBoard = <B extends CoopBoard | CoopChallengeBoard>(body: unknown): B | null => {
  if (!isRecord(body) || !Array.isArray(body.entries)) return null
  const board = body as B
  return { ...board, entries: board.entries.filter(knownTeam), me: knownTeam(board.me) ? board.me : null }
}

/**
 * A co-op board (`GET /coop/boards/:difficulty`), or null when the API can't be reached. Guests read the public ones; friends
 * needs an account. The Lendário side (`mode: 'legend'`) has no Era 1: co-op Legend runs came after it.
 */
export const fetchCoopBoard = async (f: CoopBoardFilter): Promise<CoopBoard | null> => {
  const mode = f.mode ?? 'standard'
  if (era1Faked !== null && f.period === 'era1' && mode === 'standard') return fakeEra1CoopBoard(f.size, f.difficulty, era1Faked)
  if (coopFaked) return fakeCoopBoard(f.size, f.difficulty, f.period, mode)
  const params = new URLSearchParams({ size: TEAM_SIZE_KEYS[f.size], period: f.period, ...(f.friends ? { friends: '1' } : {}), ...(mode === 'legend' ? { mode } : {}) })
  const { body } = await read(`/coop/boards/${f.difficulty}?${params}`, await sessionToken())
  const board = knownCoopBoard<CoopBoard>(body)
  // An API from before the Lendário side answers a legend ask with the regular board (no `mode`): an empty one then.
  const served = isRecord(body) && body.mode === 'legend' ? 'legend' : 'standard'
  return board && (served === mode ? { ...board, mode } : { ...board, mode, entries: [], me: null, total: 0 })
}

/** A day's Desafio co-op board for one team size (`GET /coop/challenge/:day`), or null when the API can't be reached. */
export const fetchCoopChallengeBoard = async (day: DayKey, size: TeamSize, friends = false): Promise<CoopChallengeBoard | null> => {
  if (coopFaked) return fakeCoopChallengeBoard(day, size)
  const params = new URLSearchParams({ size: TEAM_SIZE_KEYS[size], ...(friends ? { friends: '1' } : {}) })
  const { body } = await read(`/coop/challenge/${day}?${params}`, await sessionToken())
  const board = knownCoopBoard<CoopChallengeBoard>(body)
  return board && typeof board.total === 'number' ? board : null
}

/** A public profile, `missing` when nobody has that handle, null when the API can't be reached. */
export const fetchProfile = async (handle: string): Promise<PublicProfile | 'missing' | null> => {
  const { status, body } = await read(`/profiles/${encodeURIComponent(handle)}`, await sessionToken())
  if (status === 404 || status === 400) return 'missing'
  return isRecord(body) && typeof body.handle === 'string' && Array.isArray(body.recent) ? knownProfile(body as PublicProfile) : null
}

/** Follows or unfollows `handle`. Their follower count after it, or null when it didn't go through. */
export const setFollow = async (handle: string, follow: boolean) => {
  const token = await sessionToken()
  if (!token) return null
  const { body } = await read(`/follows/${encodeURIComponent(handle)}`, token, { method: follow ? 'PUT' : 'DELETE' })
  return isRecord(body) && typeof body.followers === 'number' ? { followed: body.followed === true, followers: body.followers } : null
}

/* ---------------- Links ---------------- */

/** Query parameter of a shared profile link (`/?u=handle`). */
export const PROFILE_PARAM = 'u'

/** The shareable link to a profile: the game opens straight on it, crediting whoever shares it when that's someone else (`?ref=`). */
export const profileUrl = (handle: string) => {
  const own = accountHandle()
  const ref = own && own !== handle ? `&${REF_PARAM}=${encodeURIComponent(own)}` : ''
  return `${location.origin}${ROUTES.play[locale()]}?${PROFILE_PARAM}=${encodeURIComponent(handle)}${ref}`
}

/**
 * The game's link for a share card or its text, crediting `handle` (`?ref=`)
 * when the player has one. Always the public site, so a card shared from a
 * preview build still sends people to the game.
 */
export const gameUrl = (handle: string | null) => `${SITE_URL}${ROUTES.play[locale()]}${handle ? `?${REF_PARAM}=${encodeURIComponent(handle)}` : ''}`

/* ---------------- Invites ---------------- */

/** The friends who signed up with the player's link (`InvitedFriend[]`), or null offline or signed out. */
export const fetchInvites = async () => {
  const token = await sessionToken()
  if (!token) return null
  return parseInvites((await read('/invites', token)).body)
}

const inviters = new Map<string, Promise<string | null>>()

/**
 * The display name of the device's inviter (`storedRef`), for the title's
 * invite banner: asked once per page, null offline or when nobody has that handle.
 */
export const inviterName = (): Promise<string | null> => {
  const ref = storedRef()
  if (!ref || !rankingEnabled) return Promise.resolve(null)
  let name = inviters.get(ref)
  if (!name) inviters.set(ref, (name = fetchProfile(ref).then((p) => (p && p !== 'missing' ? p.name : null))))
  return name
}

/** Dev: lands as if invited by `handle` (shown as `name`), without asking the API. */
export const stageInvite = (handle: string, name: string = handle) => {
  storeRef(handle)
  inviters.set(handle, Promise.resolve(name))
}

/**
 * On boot: a link with `?ref=` (or a profile's `?u=`) keeps its handle as the
 * device's inviter, first touch only and never the player's own, and counts
 * the landing when it's news to this device. `?ref=` stays in the address bar:
 * a friend who opened the link inside an app (X, Instagram) and moves to the
 * browser to sign in with Google still brings it along.
 */
export const captureRef = () => {
  const params = new URLSearchParams(location.search)
  const landed = landingRef(params, PROFILE_PARAM)
  if (!landed) return
  const own = accountHandle()
  const stored = storedRef()
  const keep = firstTouch(stored, landed, own)
  if (keep !== stored && keep !== null) storeRef(keep)
  if (landed !== own && landed !== stored) track('ref_land', { ref: landed, via: params.has(REF_PARAM) ? 'ref' : 'profile', first: stored === null ? 1 : 0 })
}
