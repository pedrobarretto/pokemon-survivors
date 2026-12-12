import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { challengeStart, dailyChallenge } from '../../src/game/challenge'
import type { RunResult } from '../../src/game/ranking'
import { RULES_VERSION, type Replay } from '../../src/game/replay'
import type { Sql } from './db'
import { rankingStore } from './ranking'
import { ownTestDatabase } from './testDatabase'

/**
 * A Desafio do dia run's way from its token to the boards (WAV-268), against a
 * real Postgres: the throwaway database of `ARENA_TEST_DATABASE_URL`, like the
 * boards'. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const DAY = '2026-12-04'
const C = dailyChallenge(DAY)

/** `ticks` of standing still, as a replay of `start`. */
const replayOf = (start: Replay['start'], ticks: number): Replay => ({ rules: RULES_VERSION, start, moves: [0, ticks], events: [] })

const challengeReplay = (ticks: number) => replayOf(challengeStart(C, { w: 480, h: 270 }, false), ticks)

const resultOf = (replay: Replay, outcome: RunResult['outcome'] = 'death'): RunResult => ({
  starter: replay.start.starter,
  stage: 0,
  branch: null,
  difficulty: replay.start.difficulty,
  time: replay.moves[1]! / 60,
  outcome,
  level: 3,
  kills: 4,
  version: 'test',
})

/** The first 15 s of a replay, as the game streams them. */
const firstChunk = { from: 0, to: 900, moves: [0, 900], events: [] }

describe.skipIf(!url)('Desafio do dia runs on the boards (Postgres)', () => {
  let sql: Sql
  let ranking: ReturnType<typeof rankingStore>

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'ranking'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    ranking = rankingStore(sql)
    // Every migration on a fresh database: slow beside the rest of the suite.
  }, 60_000)

  beforeEach(async () => {
    await sql`truncate run_chunks, runs, follows, users cascade`
    await sql`insert into users (id, handle, name) values ('u', 'ash', 'Ash')`
  })

  afterAll(async () => {
    await sql?.end()
  })

  const onChallengeBoard = async () => (await ranking.challengeBoard(DAY, false, 'u')).me
  const onNormalBoard = async () => (await ranking.board({ mode: 'standard', difficulty: C.difficulty, period: 'all', starter: null, friends: false, viewer: 'u' })).me

  /** A challenge token, started and streaming, as the game plays it. */
  const playing = async () => {
    const { token } = (await ranking.startRun('u', DAY))!
    await ranking.stampRun('u', token)
    expect(await ranking.putChunk('u', token, 0, firstChunk)).toMatchObject({ ok: true })
    return token
  }

  it('puts a challenge run on the challenge board, as the official attempt', async () => {
    const token = await playing()
    const replay = challengeReplay(1000)
    expect(await ranking.finishRun('u', token, resultOf(replay), replay)).toMatchObject({ ok: true, challenge: DAY, official: true })
    expect(await onChallengeBoard()).not.toBeNull()
    expect(await ranking.challengeBoard(DAY, false, 'u')).toMatchObject({ refused: null })
  })

  it('never takes a challenge replay on a regular token (its seed is the day\'s, not the token\'s)', async () => {
    const { token } = (await ranking.startRun('u', null))!
    const replay = challengeReplay(1000)
    expect(await ranking.finishRun('u', token, resultOf(replay), replay)).toEqual({ ok: false, error: 'seed' })
    expect(await onNormalBoard()).toBeNull()
  })

  it('refuses a replay that isn\'t the day\'s challenge on a challenge token, and it lands on no board', async () => {
    const { token } = (await ranking.startRun('u', DAY))!
    const replay = replayOf({ ...challengeStart(C, { w: 480, h: 270 }, false), outbreak: dailyChallenge('2026-12-05').outbreak }, 1000)
    expect(await ranking.finishRun('u', token, resultOf(replay), replay)).toEqual({ ok: false, error: 'challenge' })
    expect(await onNormalBoard()).toBeNull()
    expect(await onChallengeBoard()).toBeNull()
  })

  it('takes a failed re-simulation off every board, never into the normal one alone, and tells the player why', async () => {
    const token = await playing()
    const replay = challengeReplay(1000)
    await ranking.finishRun('u', token, resultOf(replay), replay)
    await ranking.setVerified(token, resultOf(replay).time, { ok: false }, 10)
    expect(await onChallengeBoard()).toBeNull()
    expect(await onNormalBoard()).toBeNull()
    expect(await ranking.challengeBoard(DAY, false, 'u')).toMatchObject({ attempted: true, refused: 'check' })
    // A practice run after it says so too.
    const again = await playing()
    await ranking.finishRun('u', again, resultOf(replay), replay)
    expect(await ranking.challengePlace('u', DAY, false)).toMatchObject({ official: false, rank: null, refused: 'check' })
  })

  it('keeps a run that finished past midnight on the board of the day it played', async () => {
    const token = await playing()
    // Started at 23:50 in Brasília on its day, reported 35 minutes later.
    await sql`update runs set started_at = '2026-12-04T23:50:00-03:00', issued_at = '2026-12-04T23:49:00-03:00' where id = ${token}`
    const replay = challengeReplay(1000)
    expect(await ranking.finishRun('u', token, resultOf(replay), replay)).toMatchObject({ ok: true, challenge: DAY, official: true })
    expect(await onChallengeBoard()).not.toBeNull()
    expect((await ranking.challengeBoard('2026-12-05', false, 'u')).me).toBeNull()
  })

  it('makes a later run practice once an earlier attempt finished', async () => {
    const first = await playing()
    const short = challengeReplay(1000)
    await ranking.finishRun('u', first, resultOf(short, 'quit'), short)
    const second = await playing()
    const long = challengeReplay(1200)
    expect(await ranking.finishRun('u', second, resultOf(long), long)).toMatchObject({ ok: true, official: false })
    expect((await onChallengeBoard())?.time).toBeCloseTo(1000 / 60)
  })

  /**
   * The lag path: the run's report didn't get through (a slow upload timing out), and meanwhile the
   * menus asked for the next challenge ticket, which replaces every unfinished challenge token. The
   * run must still count while that new ticket isn't being played.
   */
  it('still takes the chunks and the report of a challenge run whose token a ticket asked ahead replaced', async () => {
    const token = await playing()
    await ranking.startRun('u', DAY)
    expect(await ranking.putChunk('u', token, 1, { from: 900, to: 1000, moves: [0, 100], events: [] })).toMatchObject({ ok: true })
    const replay = challengeReplay(1000)
    expect(await ranking.finishRun('u', token, resultOf(replay), replay)).toMatchObject({ ok: true, challenge: DAY, official: true })
    expect(await onChallengeBoard()).not.toBeNull()
  })

  it('still refuses an old challenge token once a newer attempt is being played (one attempt at a time)', async () => {
    const old = await playing()
    const newer = await playing()
    expect(await ranking.putChunk('u', old, 1, { from: 900, to: 1000, moves: [0, 100], events: [] })).toEqual({ ok: false, error: 'replaced' })
    const replay = challengeReplay(1000)
    expect(await ranking.finishRun('u', old, resultOf(replay), replay)).toEqual({ ok: false, error: 'replaced' })
    expect(await ranking.finishRun('u', newer, resultOf(replay), replay)).toMatchObject({ ok: true, official: true })
  })

  it('still refuses a regular token another ticket replaced before it streamed', async () => {
    const { token, seed } = (await ranking.startRun('u', null))!
    await ranking.startRun('u', null)
    const replay = replayOf({ ...challengeStart(C, { w: 480, h: 270 }, false), seed }, 1000)
    expect(await ranking.finishRun('u', token, resultOf(replay), replay)).toEqual({ ok: false, error: 'replaced' })
  })
})
