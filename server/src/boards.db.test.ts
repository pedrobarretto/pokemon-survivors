import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { SEASON_ONE } from '../../src/data/seasons'
import { challengeStart, dailyChallenge } from '../../src/game/challenge'
import { brasiliaDay } from '../../src/game/day'
import { BOARD_PERIODS, BOARD_SIZE, LIVE_PERIODS, type BoardPeriod } from '../../src/game/ranking'
import { RULES_VERSION, type Replay } from '../../src/game/replay'
import { rankOnShow } from './checkRank'
import type { Sql } from './db'
import { rankingStore, type BoardQuery } from './ranking'
import { ownTestDatabase } from './testDatabase'

/**
 * The solo boards and a finished run's places against the same rules written
 * plainly here (`placesOn`), over a few hundred made-up runs, against a real
 * Postgres: the throwaway database of `ARENA_TEST_DATABASE_URL`, like the
 * challenge's. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

type Player = { id: string; handle: string | null; banned: boolean }
type Row = { id: string; user_id: string; starter: string; survived: number; at: Date; verified: boolean | null; unlisted: boolean; mode: string; difficulty: string }

const DAY_MS = 24 * 3600_000

/** The first moment of a period's runs and the one they end before. Brasília keeps UTC-3 all year. */
const span = (period: BoardPeriod): [number, number] => {
  const season = Date.parse(SEASON_ONE.start)
  const today = Date.parse(`${brasiliaDay(new Date())}T00:00:00-03:00`)
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS
  return { day: [today, Infinity], week: [monday, Infinity], all: [season, Infinity], era1: [-Infinity, season] }[period] as [number, number]
}

/** Which run goes first: the longer, then the one started first, then the lower id. */
const byPlace = (a: Row, b: Row) => b.survived - a.survived || a.at.getTime() - b.at.getTime() || (a.id < b.id ? -1 : 1)

/** The rules, plainly: each player's best run on the board, in order. `self` is ranked without a handle too. */
const placesOn = (rows: readonly Row[], players: ReadonlyMap<string, Player>, q: Pick<BoardQuery, 'mode' | 'difficulty' | 'period' | 'starter'>, only: ReadonlySet<string> | null = null, self: string | null = null) => {
  const [from, to] = span(q.period)
  const best = new Map<string, Row>()
  for (const r of [...rows].sort(byPlace)) {
    const p = players.get(r.user_id)!
    const plays = r.mode === q.mode && r.difficulty === q.difficulty && r.at.getTime() >= from && r.at.getTime() < to && (q.starter === null || r.starter === q.starter)
    if (!plays || r.verified === false || r.unlisted || p.banned || (p.handle === null && p.id !== self) || (only && !only.has(p.id)) || best.has(p.id)) continue
    best.set(p.id, r)
  }
  return [...best.values()]
}

/** A repeatable dice (mulberry32). */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

describe.skipIf(!url)('the solo boards (Postgres)', () => {
  let sql: Sql
  let ranking: ReturnType<typeof rankingStore>
  let players: Map<string, Player>

  const readRows = () => sql<Row[]>`
    select id, user_id, starter, survived, started_at as at, verified, unlisted, mode, difficulty from runs where finished_at is not null`

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'boards'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    ranking = rankingStore(sql)
    // More players with a handle than a board shows, some without one and some banned.
    const list = Array.from({ length: 90 }, (_, i): Player => ({ id: `u${i}`, handle: i % 10 === 3 ? null : `player${i}`, banned: i % 15 === 7 }))
    players = new Map(list.map((p) => [p.id, p]))
    await sql`insert into users ${sql(list.map((p) => ({ id: p.id, handle: p.handle, name: p.handle, banned_at: p.banned ? new Date() : null })))}`
    await sql`insert into follows ${sql(list.slice(1, 30).map((p) => ({ follower_id: 'u0', followee_id: p.id })))}`
    const roll = dice(7)
    const now = Date.now()
    // A third today or so, a third over the last days, the rest back into Era 1. Few different times, so many tie (some down to the start).
    const runs = Array.from({ length: 1200 }, (_, i) => {
      const at = new Date(now - Math.floor([0.8, 7, (now - Date.parse(SEASON_ONE.start)) / DAY_MS + 20][i % 3]! * roll() * 48) * (DAY_MS / 48))
      const legend = roll() < 0.1
      return {
        user_id: `u${Math.floor(90 * roll())}`, started_at: at, finished_at: roll() < 0.05 ? null : at, starter: legend ? 'kyogre' : roll() < 0.5 ? 'charmander' : 'squirtle', stage: 0,
        mode: legend ? 'legend' : 'standard', difficulty: roll() < 0.8 ? 'normal' : 'hard', survived: 60 + Math.floor(roll() * 40) / 60, outcome: 'death',
        verified: roll() < 0.05 ? false : roll() < 0.2 ? true : null, unlisted: roll() < 0.05,
      }
    })
    await sql`insert into runs ${sql(runs)}`
    // Every migration on a fresh database: slow beside the rest of the suite.
  }, 60_000)

  afterAll(async () => {
    await sql?.end()
  })

  it('ranks each player once by their best run, on every period, Pokémon and friends board', async () => {
    const rows = await readRows()
    const friends = new Set(Array.from({ length: 30 }, (_, i) => `u${i}`))
    for (const mode of ['standard', 'legend'] as const) for (const period of BOARD_PERIODS) for (const starter of [null, mode === 'legend' ? 'kyogre' : 'squirtle'] as const) for (const viewer of [null, 'u0', 'u3', 'u7', 'u50']) {
      for (const onlyFriends of viewer === 'u0' ? [false, true] : [false]) {
        const query: BoardQuery = { mode, difficulty: 'normal', period, starter, friends: onlyFriends, viewer }
        const places = placesOn(rows, players, query, onlyFriends ? friends : null)
        const lines = places.map((r, i) => ({ rank: i + 1, run: r.id, handle: players.get(r.user_id)!.handle, time: r.survived, at: r.at.toISOString(), starter: r.starter }))
        const board = await ranking.board(query)
        const label = JSON.stringify(query)
        const shown = [...board.entries, ...(board.me ? [board.me] : [])].map(({ rank, run, handle, time, at, starter }) => ({ rank, run, handle, time, at, starter }))
        const mine = places.findIndex((r) => r.user_id === viewer)
        expect(shown, label).toEqual([...lines.slice(0, BOARD_SIZE), ...(mine >= 0 ? [lines[mine]] : [])])
        expect(board.total, label).toBe(places.length)
      }
    }
  })

  it("places a run on its six boards as it's reported, and keeps its replay only when it's on show", async () => {
    // Named, without a handle and banned players; a time no one has, one many share, and one below everyone's.
    for (const [i, user] of ['u0', 'u13', 'u7', 'u50', 'u51', 'u23'].entries()) {
      const { token, seed } = (await ranking.startRun(user))!
      await sql`update runs set started_at = ${new Date(Date.now() - 600_000)}, issued_at = now() - interval '11 minutes' where id = ${token}`
      const start = { ...challengeStart(dailyChallenge('2026-12-04'), { w: 480, h: 270 }, false), starter: 'squirtle', difficulty: 'normal', seed } as const satisfies Replay['start']
      const ticks = [6000, 3610, 3610, 1200, 3620, 1200][i]!
      const done = await ranking.finishRun(user, token, { starter: 'squirtle', stage: 0, branch: null, difficulty: 'normal', time: ticks / 60, outcome: 'death', level: 3, kills: 4, version: 'test' }, { rules: RULES_VERSION, start, moves: [0, ticks], events: [] })
      const rows = await readRows()
      const lines = LIVE_PERIODS.flatMap((period) =>
        (['global', 'starter'] as const).map((board) => {
          const places = placesOn(rows, players, { mode: 'standard', difficulty: 'normal', period, starter: board === 'starter' ? 'squirtle' : null }, null, user)
          const at = places.findIndex((r) => r.user_id === user)
          return { period, board, rank: at < 0 ? null : at + 1, mine: places[at]?.id === token }
        }),
      )
      const placeOn = (period: BoardPeriod) => (players.get(user)!.handle ? lines.find((l) => l.board === 'global' && l.period === period)!.rank : null)
      expect(done, user).toMatchObject({ ok: true, ranks: { day: placeOn('day'), week: placeOn('week'), all: placeOn('all') } })
      const onShow = rankOnShow({ official: false, lines })
      const [kept] = await sql<{ rank: number | null; replay: boolean }[]>`select check_rank as rank, replay is not null as replay from runs where id = ${token}`
      // Off show, only the determinism sample may keep it.
      if (onShow !== null) expect(kept, user).toEqual({ rank: onShow, replay: true })
      expect(await ranking.shown(token), user).toBe(onShow !== null)
    }
  })
})
