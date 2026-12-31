import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { RUN_LENGTH } from '../../src/data/waves'
import { NO_RANKS } from '../../src/game/meta'
import type { BoardPeriod, RunMode, RunResult } from '../../src/game/ranking'
import type { Difficulty } from '../../src/game/difficulty'
import { RULES_VERSION, type Replay } from '../../src/game/replay'
import { CHECKED } from './checkRank'
import type { Sql } from './db'
import { rankingStore } from './ranking'
import { ownTestDatabase } from './testDatabase'

/**
 * The fastest win boards (Vitória mais rápida, WAV-274), against a real
 * Postgres: the throwaway database of `ARENA_TEST_DATABASE_URL`, like the
 * boards'. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const HOUR = 3600_000

type Row = { user: string; won: number | null; survived?: number; at?: Date; verified?: boolean | null; unlisted?: boolean; mode?: RunMode; difficulty?: Difficulty; outcome?: RunResult['outcome']; said?: number | null }

describe.skipIf(!url)('the fastest win boards (Postgres)', () => {
  let sql: Sql
  let ranking: ReturnType<typeof rankingStore>
  /** A moment every live period holds, whatever the hour the suite runs at. */
  let now: Date

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'win_boards'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    ranking = rankingStore(sql)
    // Every migration on a fresh database: slow beside the rest of the suite.
  }, 60_000)

  beforeEach(async () => {
    now = new Date()
    await sql`truncate run_chunks, runs, follows, users cascade`
    await sql`insert into users ${sql(['ash', 'misty', 'brock', 'gary'].map((id) => ({ id, handle: id, name: id, banned_at: null })))}`
    await sql`insert into users ${sql([{ id: 'nameless', handle: null, name: null, banned_at: null }, { id: 'banned', handle: 'banned', name: 'banned', banned_at: now }])}`
  })

  afterAll(async () => {
    await sql?.end()
  })

  /** Puts finished runs in the table as a check left them, returning their ids. */
  const put = async (...rows: Row[]) =>
    (
      await sql<{ id: string }[]>`insert into runs ${sql(
        rows.map((r) => ({
          user_id: r.user, started_at: r.at ?? now, finished_at: r.at ?? now, starter: r.mode === 'legend' ? 'kyogre' : 'squirtle', stage: 0, mode: r.mode ?? 'standard', difficulty: r.difficulty ?? 'normal',
          survived: r.survived ?? r.won ?? 300, outcome: r.outcome ?? (r.won === null ? 'death' : 'victory'), verified: r.verified === undefined ? true : r.verified, unlisted: r.unlisted ?? false, won: r.won, won_said: r.said ?? null,
        })),
      )} returning id`
    ).map((r) => r.id)

  const board = (o: { period?: BoardPeriod; mode?: RunMode; difficulty?: Difficulty; viewer?: string | null } = {}) =>
    ranking.board({ by: 'win', mode: o.mode ?? 'standard', difficulty: o.difficulty ?? 'normal', period: o.period ?? 'all', starter: null, friends: false, viewer: o.viewer ?? null })

  const lines = async (o: Parameters<typeof board>[0] = {}) => (await board(o)).entries.map((e) => [e.rank, e.handle, e.time])

  it('ranks each player once by their fastest win, the shortest first', async () => {
    await put({ user: 'ash', won: 960 }, { user: 'ash', won: 925 }, { user: 'misty', won: 910 }, { user: 'brock', won: 940 })
    expect(await lines()).toEqual([[1, 'misty', 910], [2, 'ash', 925], [3, 'brock', 940]])
    expect(await board({ viewer: 'brock' })).toMatchObject({ by: 'win', total: 3, me: { rank: 3, handle: 'brock', time: 940 } })
  })

  it('gives a tie to who started first', async () => {
    await put({ user: 'ash', won: 920, at: now }, { user: 'misty', won: 920, at: new Date(now.getTime() - 1000) }, { user: 'brock', won: 919.9, at: now })
    expect((await lines()).map(([, handle]) => handle)).toEqual(['brock', 'misty', 'ash'])
  })

  it('leaves out defeats, wins nobody checked, failed checks and players off the boards', async () => {
    await put(
      { user: 'ash', won: null },
      { user: 'misty', won: null, outcome: 'victory', survived: 905, verified: null, said: 905 },
      { user: 'brock', won: 905, verified: false },
      { user: 'gary', won: 905, unlisted: true },
      { user: 'nameless', won: 905 },
      { user: 'banned', won: 905 },
    )
    for (const viewer of [null, 'ash', 'misty', 'brock']) expect(await board({ viewer })).toEqual({ entries: [], me: null, total: 0, by: 'win' })
  })

  it('ranks a run that went on into endless mode by its win, and leaves the survival board as it was', async () => {
    await put({ user: 'ash', won: 915, survived: 4000 }, { user: 'misty', won: 930 }, { user: 'brock', won: null, survived: 850 })
    expect(await lines()).toEqual([[1, 'ash', 915], [2, 'misty', 930]])
    const survival = await ranking.board({ mode: 'standard', difficulty: 'normal', period: 'all', starter: null, friends: false, viewer: null })
    expect(survival.entries.map((e) => [e.handle, e.time])).toEqual([['ash', 4000], ['misty', 930], ['brock', 850]])
    expect(survival.by).toBeUndefined()
  })

  it('keeps the periods, the difficulties and the modes apart', async () => {
    await put(
      { user: 'ash', won: 930 },
      { user: 'misty', won: 905, at: new Date(now.getTime() - 24 * HOUR) },
      { user: 'brock', won: 904, at: new Date(now.getTime() - 8 * 24 * HOUR) },
      { user: 'gary', won: 903, at: new Date('2026-10-01T12:00:00Z') },
      { user: 'ash', won: 911, difficulty: 'hard' },
      { user: 'misty', won: 912, mode: 'legend' },
    )
    expect(await lines({ period: 'day' })).toEqual([[1, 'ash', 930]])
    // Yesterday is last week's on a Monday.
    expect((await lines({ period: 'week' })).filter(([, handle]) => handle !== 'misty')).toMatchObject([[expect.any(Number), 'ash', 930]])
    expect(await lines()).toEqual([[1, 'brock', 904], [2, 'misty', 905], [3, 'ash', 930]])
    expect(await lines({ difficulty: 'hard' })).toEqual([[1, 'ash', 911]])
    expect(await lines({ mode: 'legend' })).toEqual([[1, 'misty', 912]])
  })

  /** A run of `user` that ended at `end` s, reported as the game does. `said`: what the browser claims (nothing by default). */
  const play = async (user: string, end: number, o: { said?: number; token?: string; outcome?: RunResult['outcome'] } = {}) => {
    const ticket = o.token ? null : (await ranking.startRun(user))!
    const token = o.token ?? ticket!.token
    if (ticket) await sql`update runs set started_at = now() - interval '3 hours', issued_at = now() - interval '3 hours' where id = ${token}`
    const [run] = await sql<{ seed: number }[]>`select seed::float8 as seed from runs where id = ${token}`
    const start = { seed: run!.seed, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } } as const satisfies Replay['start']
    const result: RunResult = { starter: 'squirtle', stage: 0, branch: null, difficulty: 'normal', time: end, ...(o.said === undefined ? {} : { won: o.said }), outcome: o.outcome ?? 'victory', level: 30, kills: 40, version: 'test' }
    expect(await ranking.finishRun(user, token, result, { rules: RULES_VERSION, start, moves: [0, Math.round(end * 60)], events: [] })).toMatchObject({ ok: true })
    return token
  }

  const stored = async (token: string) => (await sql<{ won: number | null; said: number | null; rank: number | null; kept: boolean }[]>`select won, won_said as said, check_rank as rank, replay is not null as kept from runs where id = ${token}`)[0]!

  it('lists a win only once the check timed it, by the check’s time and never the browser’s', async () => {
    const token = await play('ash', RUN_LENGTH + 40, { said: RUN_LENGTH })
    expect(await stored(token)).toMatchObject({ won: null, said: RUN_LENGTH, kept: true })
    expect(await lines()).toEqual([])
    await ranking.setVerified(token, RUN_LENGTH + 40, { ok: true, branch: null, won: RUN_LENGTH + 32.5 }, 10)
    expect(await lines()).toEqual([[1, 'ash', RUN_LENGTH + 32.5]])
    expect(await stored(token)).toMatchObject({ said: null, kept: false })
  })

  it('never lists a victory whose replay shows no win, nor a failed check', async () => {
    const none = await play('ash', RUN_LENGTH + 5)
    await ranking.setVerified(none, RUN_LENGTH + 5, { ok: true, branch: null, won: null }, 10)
    const failed = await play('misty', RUN_LENGTH + 5)
    await ranking.setVerified(failed, RUN_LENGTH + 5, { ok: false }, 10)
    expect(await lines()).toEqual([])
  })

  it('keeps the win’s time as the run grows in endless mode', async () => {
    const token = await play('ash', RUN_LENGTH + 20)
    await ranking.setVerified(token, RUN_LENGTH + 20, { ok: true, branch: null, won: RUN_LENGTH + 20 }, 10)
    await play('ash', RUN_LENGTH + 900, { token, said: RUN_LENGTH + 1 })
    expect(await stored(token)).toMatchObject({ won: RUN_LENGTH + 20, said: null })
    expect(await lines()).toEqual([[1, 'ash', RUN_LENGTH + 20]])
    await ranking.setVerified(token, RUN_LENGTH + 900, { ok: true, branch: null, won: RUN_LENGTH + 20 }, 10)
    expect(await lines()).toEqual([[1, 'ash', RUN_LENGTH + 20]])
  })

  it('keeps the replay of a fast win far down the survival board, and lets a slow one go', async () => {
    // A full field that survived longer, in endless mode, whose wins came between 16:40 and 17:40.
    const field = Array.from({ length: CHECKED.top.win }, (_, i) => `rival${i}`)
    await sql`insert into users ${sql(field.map((id) => ({ id, handle: id, name: id })))}`
    await put(...field.map((user, i): Row => ({ user, won: 1000 + i, survived: 5000 })))
    // A sample just taken, so none is due.
    await sql`update runs set check_rank = ${CHECKED.sampleRank}, finished_at = now() where user_id = 'rival0'`
    const fast = await play('ash', 990)
    expect(await stored(fast)).toMatchObject({ rank: 1, kept: true, said: 990 })
    const slow = await play('misty', 1200)
    expect(await stored(slow)).toMatchObject({ rank: null, kept: false, said: null })
    const defeat = await play('brock', 950, { outcome: 'death' })
    expect(await stored(defeat)).toMatchObject({ rank: null, kept: false, said: null })
  })
})
