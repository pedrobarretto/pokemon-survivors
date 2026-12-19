import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { challengeStart, dailyChallenge } from '../../src/game/challenge'
import { DIFFICULTY_IDS } from '../../src/game/difficulty'
import type { RunResult } from '../../src/game/ranking'
import { RULES_VERSION, type Replay } from '../../src/game/replay'
import type { ReplayChunk } from '../../src/game/replayStream'
import { createApp, type AppDeps } from './app'
import type { Sql } from './db'
import { blockerWatch, healthPing, sideConnection, sideLink, type SideLink } from './lockWait'
import { moderationStore } from './moderation'
import { rankingStore } from './ranking'
import { ownTestDatabase } from './testDatabase'

/**
 * A run's writes while another transaction holds its row (WAV-316), through
 * the routes, against a real Postgres: the throwaway server of
 * `ARENA_TEST_DATABASE_URL`, a database of its own, a pool of 10 as in
 * production. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const C = dailyChallenge('2026-12-04')
const PLAYERS = 13
/** What a refusal at the door may take, and a write that waited out `LOCK_WAIT.timeout`. */
const AT_ONCE_MS = 500
const WAITED_MS = 4000 + 2000

/** Chunk `k` of a run: 15 s of one input each, a different one per chunk, so a chunk out of place shows. */
const chunkOf = (k: number): ReplayChunk => ({ from: 900 * k, to: 900 * (k + 1), moves: [k % 5, 900], events: [] })

/** The replay of the first `n` chunks, on `seed`. */
const replayOf = (seed: number, n: number): Replay => ({
  rules: RULES_VERSION,
  start: { ...challengeStart(C, { w: 480, h: 270 }, false), seed },
  moves: Array.from({ length: n }, (_, k) => chunkOf(k).moves).flat(),
  events: [],
})

const resultOf = (replay: Replay): RunResult => ({
  starter: replay.start.starter,
  stage: 0,
  branch: null,
  difficulty: replay.start.difficulty,
  time: (replay.moves.length / 2) * 15,
  outcome: 'death',
  level: 3,
  kills: 4,
  version: 'test',
})

/** The stores these routes never reach. */
const UNUSED = ['friends', 'supporters', 'gems', 'festival', 'candyGoal', 'presentGoal', 'suggestions', 'bugReports', 'discord', 'admin', 'creators', 'arena', 'coop', 'realm', 'claw', 'safari', 'dig', 'corner', 'chalet'] as const
const nothing = new Proxy({}, { get: () => () => Promise.resolve(null) })

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe.skipIf(!url)('a run\'s writes while its row is held (Postgres)', () => {
  let db: string
  let sql: Sql
  let health: SideLink
  let side: SideLink
  let stuck: Sql
  let logs: string[] = []
  let app: ReturnType<typeof createApp>
  const players = Array.from({ length: PLAYERS }, (_, i) => `player-${String.fromCharCode(97 + i)}`)
  let runs: { userId: string; token: string; seed: number }[] = []

  const call = async (path: string, init: { method?: string; as?: string; body?: unknown } = {}) => {
    const at = Date.now()
    const res = await app.request(path, {
      method: init.method ?? 'GET',
      headers: { ...(init.as ? { Authorization: `Bearer ${init.as}` } : {}), 'Content-Type': 'application/json' },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    })
    const body: unknown = await res.json().catch(() => null)
    return { status: res.status, body, ms: Date.now() - at, retryAfter: res.headers.get('Retry-After') }
  }

  const putChunk = (run: (typeof runs)[number], k: number, chunk = chunkOf(k), knows = true) =>
    call(`/runs/${run.token}/chunks/${k}${knows ? '?busy=503' : ''}`, { method: 'PUT', as: run.userId, body: chunk })

  /** Holds the rows of `tokens` (and, with a literal in its text, its player's) in an open transaction until `release`. */
  const hold = (tokens: string[]) =>
    new Promise<{ pid: number; release: () => Promise<unknown> }>((held) => {
      let letGo = () => {}
      const free = new Promise<void>((resolve) => (letGo = resolve))
      const done = stuck.begin(async (tx) => {
        // Its last statement is the one the log labels (pg_stat_activity shows an idle session's last).
        const [me] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        await tx.unsafe(`select id from runs where user_id <> 'player-zzz-secret' and id = any($1::uuid[]) for update`, [tokens])
        held({ pid: me!.pid, release: () => (letGo(), done) })
        await free
      })
    })

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    db = await ownTestDatabase(url!, 'runlocks')
    sql = connect(db, 10)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    health = sideLink(() => sideConnection(db))
    side = sideLink(() => sideConnection(db, 30))
    const { default: postgres } = await import('postgres')
    stuck = postgres(db, { max: 1, onnotice: () => {}, connection: { application_name: 'stuck-test' } })
  }, 60_000)

  beforeEach(async () => {
    logs = []
    const ranking = rankingStore(sql, { watch: blockerWatch(side, (line) => logs.push(line)) })
    app = createApp({
      // What these routes never reach: a store whose every method answers nothing.
      ...(Object.fromEntries(UNUSED.map((k) => [k, nothing])) as unknown as AppDeps),
      donate: null,
      gemCheckout: null,
      patreon: null,
      store: { read: async () => null } as unknown as AppDeps['store'],
      ranking,
      moderation: moderationStore(sql),
      gifts: { credit: async () => {} } as unknown as AppDeps['gifts'],
      verify: async (token) => token,
      allowedOrigin: () => true,
      ping: healthPing(health),
      report: () => {},
      webhooks: { stripePaymentLink: null, patreonCurrency: 'USD' },
    })
    await sql`truncate run_chunks, runs, users cascade`
    runs = []
    for (const userId of players) {
      const { token, seed } = (await ranking.startRun(userId, null))!
      await ranking.stampRun(userId, token)
      // Ten minutes into the run: the clock fits every chunk sent here.
      await sql`update runs set started_at = now() - interval '10 minutes', issued_at = now() - interval '10 minutes' where id = ${token}`
      runs.push({ userId, token, seed })
      expect((await putChunk({ userId, token, seed }, 0)).status).toBe(200)
    }
  }, 30_000)

  afterAll(async () => {
    await Promise.all([sql?.end(), health?.end(), side?.end(), stuck?.end()])
  })

  it('answers every resend fast while the rows are held, keeps /health and other routes fast, and logs who held them', async () => {
    const { pid, release } = await hold(runs.map((r) => r.token))
    const [first] = runs
    let polling = true
    const pings: { status: number; ms: number }[] = []
    const poll = (async () => {
      while (polling) {
        pings.push(await call('/health'))
        await sleep(100)
      }
    })()
    // 12 resends of one run's chunk 1 at once, and one of each other run's, as a crowd of retries would come.
    const resends = [...Array.from({ length: 12 }, () => putChunk(first!, 1)), ...runs.slice(1).map((r) => putChunk(r, 1))]
    await sleep(200)
    const others = await Promise.all([call(`/boards/${DIFFICULTY_IDS[0]}?period=all`), call('/save', { as: first!.userId })])
    const answers = await Promise.all(resends)
    polling = false
    await poll
    await release()

    expect(answers.every((a) => a.status === 503 && a.body !== null && (a.body as { error: string }).error === 'busy' && a.retryAfter === '2')).toBe(true)
    expect(Math.max(...answers.map((a) => a.ms))).toBeLessThan(WAITED_MS)
    // Only one request per run waits on its lock; the rest are refused at the door.
    expect(answers.filter((a) => a.ms >= AT_ONCE_MS).length).toBeLessThanOrEqual(5)
    expect(others.map((o) => o.status)).toEqual([200, 404])
    expect(Math.max(...others.map((o) => o.ms))).toBeLessThan(1000)
    expect(pings.length).toBeGreaterThan(10)
    expect(pings.every((p) => p.status === 200 && p.ms < AT_ONCE_MS)).toBe(true)

    // The log names the transaction that held them, and nothing of the players.
    const line = logs.find((l) => l.startsWith('lock wait: {'))
    expect(line).toBeDefined()
    const logged = JSON.parse(line!.slice('lock wait: '.length)) as { what: string; blockers: { pid: number; app: string; state: string; xactAge: number; query: string }[] }
    expect(logged.what).toBe('putChunk')
    expect(logged.blockers).toEqual([expect.objectContaining({ pid, app: 'stuck-test', state: 'idle in transaction', query: expect.stringMatching(/^select runs #[0-9a-f]{10}$/) })])
    for (const secret of ['player-', 'zzz', ...runs.map((r) => r.token)]) expect(logs.join('\n')).not.toContain(secret)
    // One line, however many waited.
    expect(logs.filter((l) => l.startsWith('lock wait: {'))).toHaveLength(1)
  }, 30_000)

  it('takes every chunk once and in order once the lock goes, an answer lost after the commit included', async () => {
    const [run] = runs
    const { release } = await hold([run!.token])
    // The resend that waited out the lock rolled back: nothing of it stayed.
    expect((await putChunk(run!, 1)).status).toBe(503)
    expect(await sql`select seq from run_chunks where run_id = ${run!.token} order by seq`).toEqual([{ seq: 0 }])
    await release()
    // The game's queue: each chunk until the API answers it for good, in order.
    for (let k = 1; k < 6; k++) {
      let answer = await putChunk(run!, k)
      while (answer.status === 503) answer = await putChunk(run!, k)
      expect(answer.status).toBe(200)
      // The answer of chunk 3 is lost on its way back: the game sends it again, and it's taken as once.
      if (k === 3) expect(await putChunk(run!, k)).toMatchObject({ status: 200, body: { lag: null } })
    }
    // Another chunk under a seq already taken is refused, never stored over it.
    expect((await putChunk(run!, 3, chunkOf(4))).status).toBe(409)
    const stored = await sql<{ seq: number; from_tick: number; to_tick: number; moves: number[] }[]>`
      select seq, from_tick, to_tick, moves from run_chunks where run_id = ${run!.token} order by seq`
    expect(stored).toEqual(Array.from({ length: 6 }, (_, k) => ({ seq: k, from_tick: chunkOf(k).from, to_tick: chunkOf(k).to, moves: chunkOf(k).moves })))
    const replay = replayOf(run!.seed, 6)
    const finished = await call(`/runs/${run!.token}`, { method: 'PUT', as: run!.userId, body: { ...resultOf(replay), replay } })
    expect(finished.status).toBe(200)
    expect(await sql`select stream_seq, stream_ticks, finished_at is not null as finished from runs where id = ${run!.token}`).toEqual([{ stream_seq: 6, stream_ticks: 5400, finished: true }])
  }, 30_000)

  it('rolls a report that waited out the lock back whole, and takes it once the lock goes', async () => {
    const [run] = runs
    const replay = replayOf(run!.seed, 1)
    const report = () => call(`/runs/${run!.token}`, { method: 'PUT', as: run!.userId, body: { ...resultOf(replay), replay } })
    const { release } = await hold([run!.token])
    expect(await report()).toMatchObject({ status: 503, body: { error: 'busy' } })
    expect(await sql`select finished_at, replay from runs where id = ${run!.token}`).toEqual([{ finished_at: null, replay: null }])
    expect(await sql`select seq from run_chunks where run_id = ${run!.token}`).toEqual([{ seq: 0 }])
    await release()
    expect((await report()).status).toBe(200)
    // The same report again (its answer lost) changes nothing.
    expect((await report()).status).toBe(200)
  }, 30_000)

  it('refuses a second request of the same run while the first waits, but never another account\'s', async () => {
    const [a, b] = runs
    const { release } = await hold([a!.token])
    const waiting = putChunk(a!, 1)
    await sleep(100)
    // Someone else sending a's token has a turn of their own (and the API knows the run isn't theirs).
    const [again, intruder, other] = await Promise.all([putChunk(a!, 1), putChunk({ ...a!, userId: b!.userId }, 1), putChunk(b!, 1)])
    expect(again).toMatchObject({ status: 503 })
    expect(again.ms).toBeLessThan(AT_ONCE_MS)
    expect(intruder.status).toBe(404)
    expect(other.status).toBe(200)
    expect((await waiting).status).toBe(503)
    await release()
    expect((await putChunk(a!, 1)).status).toBe(200)
  }, 30_000)

  it('tells a game from before this busy with a 401, the one refusal it sends a chunk again on', async () => {
    const [run] = runs
    const { release } = await hold([run!.token])
    // Its turn taken: refused at once. Its own wait run out: refused once the lock wait ends. Both 401.
    const waiting = putChunk(run!, 1, chunkOf(1), false)
    await sleep(100)
    const refused = await putChunk(run!, 1, chunkOf(1), false)
    expect(refused).toMatchObject({ status: 401, body: { error: 'busy' } })
    expect(refused.ms).toBeLessThan(AT_ONCE_MS)
    expect(await waiting).toMatchObject({ status: 401, body: { error: 'busy' } })
    await release()
    expect((await putChunk(run!, 1, chunkOf(1), false)).status).toBe(200)
  }, 30_000)
})
