import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { GEM_PLAY } from '../../src/data/gems'
import { RUN_LENGTH } from '../../src/data/waves'
import { challengeStart, dailyChallenge } from '../../src/game/challenge'
import type { DayKey } from '../../src/game/day'
import type { RunResult } from '../../src/game/ranking'
import { RULES_VERSION, type Replay } from '../../src/game/replay'
import type { Sql } from './db'
import { rankingStore } from './ranking'
import { ownTestDatabase } from './testDatabase'

/**
 * A run's end whose places on the boards take long to read (WAV-349): the
 * player's next run must open meanwhile, and the run, its gems and its places
 * stay right whatever happens in between. Against a real Postgres: the
 * throwaway server of `ARENA_TEST_DATABASE_URL`. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const DAY = '2026-12-04'
const C = dailyChallenge(DAY)

/** How long the next run may take to open before it counts as waiting on the boards. */
const WAIT_MS = 1500

/** What the first read of a run's places finds: it waits for `gate`, whose failure is its own. */
type Hold = { reached: () => void; gate: Promise<void> }

/** `sql`, whose queries placing a finished run go through `hold` first, in a transaction or out of it. */
const heldBoards = (sql: Sql, hold: () => Hold | null): Sql =>
  new Proxy(sql, {
    apply: (target, self, args: [TemplateStringsArray, ...unknown[]]) => {
      const held = Array.isArray(args[0]) && args[0].join('').includes('ahead as materialized') ? hold() : null
      if (!held) return Reflect.apply(target, self, args)
      held.reached()
      return held.gate.then(() => Reflect.apply(target, self, args))
    },
    get: (target, key) => (key === 'begin' ? (fn: (tx: Sql) => unknown) => target.begin((tx) => fn(heldBoards(tx as unknown as Sql, hold))) : Reflect.get(target, key)),
  })

describe.skipIf(!url)("a run's end while the boards are read (Postgres)", () => {
  let sql: Sql
  let ranking: ReturnType<typeof rankingStore>
  let held: Hold | null = null

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'finish_run'), 8)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    ranking = rankingStore(heldBoards(sql, () => {
      const now = held
      held = null
      return now
    }))
    // Every migration on a fresh database: slow beside the rest of the suite.
  }, 60_000)

  beforeEach(async () => {
    held = null
    await sql`truncate run_chunks, runs, follows, users cascade`
    await sql`insert into users (id, handle, name) values ('ash', 'ash', 'Ash'), ('misty', 'misty', 'Misty')`
  })

  afterAll(async () => {
    await sql?.end()
  })

  /** Holds the next read of a run's places until `release` (or makes it `fail`); `reached` once a run's end got there. */
  const holdBoards = () => {
    let reached = () => {}
    let release = () => {}
    let fail = (_: Error) => {}
    const there = new Promise<void>((resolve) => (reached = resolve))
    const gate = new Promise<void>((resolve, reject) => ((release = resolve), (fail = reject)))
    held = { reached, gate }
    return { reached: there, release, fail }
  }

  /** A run of `user` dealt an hour ago (`challenge`'s, or a regular one), its first 15 s streamed unless told otherwise. */
  const playing = async (user: string, challenge: DayKey | null = null, streamed = true) => {
    const { token, seed } = (await ranking.startRun(user, challenge))!
    await sql`update runs set started_at = now() - interval '1 hour', issued_at = now() - interval '1 hour' where id = ${token}`
    if (streamed) expect(await ranking.putChunk(user, token, 0, { from: 0, to: 900, moves: [0, 900], events: [] })).toMatchObject({ ok: true })
    return { user, token, seed, challenge }
  }

  /** Reports the end of a run at `time` s. */
  const finish = (run: Awaited<ReturnType<typeof playing>>, time: number, outcome: RunResult['outcome']) => {
    const day = challengeStart(C, { w: 480, h: 270 }, false)
    const start: Replay['start'] = run.challenge ? day : { ...day, seed: run.seed }
    const result: RunResult = { starter: start.starter, stage: 0, branch: null, difficulty: start.difficulty, time, outcome, level: 3, kills: 4, version: 'test' }
    return ranking.finishRun(run.user, run.token, result, { rules: RULES_VERSION, start, moves: [0, Math.round(time * 60)], events: [] })
  }

  const gemsOf = async (user: string) => {
    const [row] = await sql<{ gems: number; lines: number }[]>`select gems, (select count(*)::int from gem_ledger where user_id = ${user}) as lines from users where id = ${user}`
    return row!
  }
  const ONCE = { gems: GEM_PLAY.run.gems, lines: 1 }

  const stored = async (token: string) =>
    (await sql<{ survived: number | null; outcome: string | null; official: boolean | null; verified: boolean | null; rank: number | null; kept: boolean }[]>`
      select survived, outcome, official, verified, check_rank as rank, replay is not null as kept from runs where id = ${token}`)[0]!

  const ENDS = [
    { what: 'a victory', time: RUN_LENGTH + 5, outcome: 'victory', challenge: null, streamed: true },
    { what: 'a defeat', time: 400, outcome: 'death', challenge: null, streamed: true },
    { what: 'a run given up', time: 400, outcome: 'quit', challenge: null, streamed: true },
    { what: 'a run too short to stream or bring gems', time: 10, outcome: 'death', challenge: null, streamed: false },
    { what: 'a Desafio do dia', time: 400, outcome: 'death', challenge: DAY, streamed: true },
  ] as const

  for (const end of ENDS) {
    for (const next of [null, DAY] as const) {
      it(`opens the next ${next ? 'Desafio do dia' : 'run'} while the boards place ${end.what}`, async () => {
        const run = await playing('ash', end.challenge, end.streamed)
        const boards = holdBoards()
        const ending = finish(run, end.time, end.outcome)
        await boards.reached
        const at = performance.now()
        const opening = ranking.startRun('ash', next)
        const ms = await Promise.race([opening.then(() => performance.now() - at), new Promise<null>((resolve) => setTimeout(() => resolve(null), WAIT_MS))])
        boards.release()
        // Whatever it found, both end before the next test.
        expect(await opening).toMatchObject({ token: expect.any(String) })
        expect(await ending).toMatchObject({ ok: true, ranks: { all: 1 }, official: end.challenge ? true : null, gems: end.time >= GEM_PLAY.run.seconds ? { earned: GEM_PLAY.run.gems } : null })
        expect(ms, 'ms the next run took to open (null: it waited for the boards)').not.toBeNull()
        expect(await stored(run.token)).toMatchObject({ outcome: end.outcome, kept: true })
      })
    }
  }

  it('places the run that just ended among the others', async () => {
    await finish(await playing('misty'), 500, 'death')
    expect(await finish(await playing('ash'), 400, 'death')).toMatchObject({ ranks: { all: 2 } })
    expect(await finish(await playing('ash'), 600, 'death')).toMatchObject({ ranks: { all: 1 } })
  })

  it('takes a repeated report and two at once as one run, its gems credited once', async () => {
    const run = await playing('ash', DAY)
    const both = await Promise.all([finish(run, 400, 'death'), finish(run, 400, 'death')])
    for (const answer of both) expect(answer).toMatchObject({ ok: true, official: true, ranks: { all: 1 } })
    expect(both.filter((a) => a.ok && a.gems !== null)).toHaveLength(1)
    expect(await finish(run, 400, 'death')).toMatchObject({ ok: true, official: true, ranks: { all: 1 }, gems: null })
    expect(await gemsOf('ash')).toEqual(ONCE)
    expect(await stored(run.token)).toMatchObject({ rank: 0, kept: true, official: true })
  })

  it('makes one official attempt of two runs of the day ending at once, their gems credited once', async () => {
    const [a, b] = [await playing('ash', DAY), await playing('ash', DAY)]
    // As if neither had replaced the other, so both may report.
    await sql`update runs set replaced_at = null`
    const both = await Promise.all([finish(a, 400, 'death'), finish(b, 420, 'death')])
    expect(both.map((x) => x.ok && x.official).sort()).toEqual([false, true])
    expect(both.filter((x) => x.ok && x.gems !== null)).toHaveLength(1)
    expect(await gemsOf('ash')).toEqual(ONCE)
  })

  it('keeps the win and its gems when the boards fail, and places the run when the game sends it again', async () => {
    const run = await playing('ash')
    const boards = holdBoards()
    const ending = finish(run, RUN_LENGTH + 5, 'victory')
    await boards.reached
    boards.fail(new Error('the boards failed'))
    await expect(ending).rejects.toThrow('the boards failed')
    // Waiting for its check with no place yet: the verifier takes it even if the game never comes back.
    expect(await stored(run.token)).toMatchObject({ outcome: 'victory', rank: null, kept: true })
    expect(await gemsOf('ash')).toEqual(ONCE)
    expect(await finish(run, RUN_LENGTH + 5, 'victory')).toMatchObject({ ok: true, ranks: { all: 1 } })
    expect(await stored(run.token)).toMatchObject({ outcome: 'victory', rank: 1, kept: true })
    expect(await gemsOf('ash')).toEqual(ONCE)
  })

  it('leaves alone a run that grew, or was checked, while its places were read', async () => {
    const run = await playing('ash')
    const first = holdBoards()
    const early = finish(run, RUN_LENGTH + 5, 'victory')
    await first.reached
    expect(await finish(run, RUN_LENGTH + 300, 'victory')).toMatchObject({ ok: true })
    await sql`update runs set check_rank = 42 where id = ${run.token}`
    first.release()
    expect(await early).toMatchObject({ ok: true })
    expect(await stored(run.token)).toMatchObject({ rank: 42, kept: true })

    const second = holdBoards()
    const late = finish(run, RUN_LENGTH + 600, 'victory')
    await second.reached
    expect(await ranking.claimCheck(60)).toMatchObject({ id: run.token, time: RUN_LENGTH + 600 })
    await ranking.setVerified(run.token, RUN_LENGTH + 600, { ok: true, branch: null, won: RUN_LENGTH + 5 }, 10)
    second.release()
    expect(await late).toMatchObject({ ok: true })
    expect(await stored(run.token)).toMatchObject({ verified: true, kept: false })
  })
})
