import { SEASON_ONE } from '../../src/data/seasons'
import { createHash, randomInt } from 'node:crypto'
import { challengeProblem, dailyChallenge } from '../../src/game/challenge'
import { brasiliaDay, type DayKey } from '../../src/game/day'
import { approvedLinks } from './creators'
import { dexCounts } from '../../src/game/dex'
import { parseSaveData } from '../../src/game/meta'
import { DIFFICULTY_IDS, type Difficulty } from '../../src/game/difficulty'
import { ERA1, type Era1Standing } from '../../src/game/era1'
import {
  LIVE_PERIODS,
  RUN_MODES,
  BOARD_SIZE,
  BOARD_TIME_ZONE,
  clockAllows,
  runMode,
  freeHandle,
  RANKED,
  reportProblem,
  type Board,
  type BoardEntry,
  type ChallengeBoard,
  type ChallengePlace,
  type ChallengeRefusal,
  type BoardMetric,
  type BoardPeriod,
  type ProfileName,
  type ProfileRun,
  type PublicProfile,
  type RunResult,
  type RunMode,
  type RunRanks,
} from '../../src/game/ranking'
import type { BranchId } from '../../src/data/branches'
import type { PlayableId } from '../../src/data/hatchlings'
import { RIBBON_TIERS, type RibbonTier } from '../../src/game/ribbons'
import { badgesOf } from '../../src/game/supporters'
import { RULES_VERSION, TICK, type Replay } from '../../src/game/replay'
import { parseBagItems } from '../../src/game/bag'
import type { LoadoutField } from '../../src/game/loadoutBacking'
import { boardListed, commitLag, sameSegment, settleReport, STREAM, streamedInTime, type ReplayChunk } from '../../src/game/replayStream'
import type { TransactionSql } from 'postgres'
import { CHECKED, checkRank, rankOnShow, type BoardLine } from './checkRank'
import type { Sql } from './db'
import { snowSeal } from './christmasSupport'
import { standingOf, type StandingRow } from './supporters'
import { creditRun } from './gems'
import { runEarnsGems, type RunGems } from '../../src/game/gems'
import type { TokenRules } from './rulesGrace'
import { boardFrom, frozenBoards } from './era1Board'
import { lockedTx, type Watch } from './lockWait'

/**
 * Which board: a mode (regular or Legend), a difficulty and a period, optionally one Pokémon or only the friends of `viewer`.
 * `by`: what it ranks (`BoardMetric`), the time survived when left out. A win board takes a live period, whole.
 */
export type BoardQuery = { by?: BoardMetric; mode: RunMode; difficulty: Difficulty; period: BoardPeriod; starter: PlayableId | null; friends: boolean; viewer: string | null }

/**
 * Why a run's end was refused. `challenge`: a challenge run whose replay isn't its day's challenge (or came without one).
 * `seed`: a replay of another seed than the one dealt with the token. `replaced`: a newer start token took its place.
 * `rewrite`: a replay that changes inputs its stream already committed (`settleReport`).
 */
export type FinishError = 'unknown' | 'replaced' | 'mismatch' | 'seed' | 'clock' | 'challenge' | 'rewrite'

/**
 * A run's end that went in, with its challenge day and whether it's the official attempt (null for any other run).
 * `listed`: whether it's on the public boards (with `STREAM_ENFORCE` on, only runs streamed in time are).
 * `ranks`: where the player stands on the day, week and total boards of its mode and difficulty (null off them,
 * and before they pick a handle).
 */
/** `gems`: the run gems this report brought (`creditRun`), null when none. */
export type Finished = { ok: true; challenge: DayKey | null; official: boolean | null; listed: boolean; ranks: RunRanks; gems: RunGems | null }

/** A board that still takes runs. */
type LivePeriod = (typeof LIVE_PERIODS)[number]

/** A query of the pool, or of a transaction. */
type Q = Sql | TransactionSql

/** A run's `Standing` (`checkRank.ts`), each line with its board's period, and whether its player has a handle (`named`: only then are they listed). */
type Placed = { official: boolean; lines: readonly (BoardLine & { period: LivePeriod })[]; named: boolean }

/**
 * Why a chunk was refused. `unknown`: no such run of the player's still playing (a finished one only takes
 * chunks after a victory, as endless mode goes on). `replaced`: a newer token took its place. `committed`:
 * another chunk already holds that `seq`. `gap`: it doesn't start where the stream is. `clock`: more play
 * than the wall clock since the start allows.
 */
export type ChunkError = 'unknown' | 'replaced' | 'committed' | 'gap' | 'clock'

type ChunkRow = { from_tick: number; to_tick: number; moves: number[]; events: ReplayChunk['events'] }

const toChunk = (r: ChunkRow): ReplayChunk => ({ from: r.from_tick, to: r.to_tick, moves: r.moves, events: r.events })

const sha256 = (key: string) => createHash('sha256').update(key).digest('hex')

/** Chunks of a run that never reported (a closed tab, a replaced token) are swept after this many hours. */
const CHUNK_HOURS = 24

/** `bag`: the Bag items the run took (`ReplayStart.bag`), empty for runs from before the column. */
type RunRow = { starter: PlayableId; stage: number; branch: BranchId | null; difficulty: Difficulty; survived: number; outcome: ProfileRun['outcome']; started_at: Date; bag: string[] | null }

/** A profile record: a run row and the mode of the boards it's on. */
type RecordRow = RunRow & { mode: RunMode }

/** A profile's records of one mode, by difficulty. */
const recordsOf = (rows: readonly RecordRow[], mode: RunMode) => Object.fromEntries(rows.filter((r) => r.mode === mode).map((r) => [r.difficulty, toRun(r)]))

const toRun = (r: RunRow): ProfileRun => ({
  starter: r.starter,
  stage: r.stage,
  branch: r.branch,
  difficulty: r.difficulty,
  time: r.survived,
  outcome: r.outcome,
  at: r.started_at.toISOString(),
  bag: parseBagItems(r.bag),
})

export type SupporterRow = StandingRow & { supporter_public: boolean; supporter_since: Date | null }

/** A row that also says whether the account earned Natal 2026's snowflake seal (`snowSeal`). */
export type SealRow = { snow: boolean }

/** Whether the seal shows by the name: like the badge, only while they show it (`self` always sees their own). */
export const sealOf = (r: SupporterRow & SealRow, self = false) => r.snow && (self || r.supporter_public)

/** A player's supporter badges (`badgesOf`: their tier and the OG plate), if they have them and show them. `self` always sees their own. */
export const badgeOf = (r: SupporterRow, self = false) => badgesOf(standingOf(r), self || r.supporter_public)

type EntryRow = RunRow & SupporterRow & SealRow & { id: string; user_id: string; handle: string; name: string; rank: number }

const toEntry = (r: EntryRow): BoardEntry => {
  const { supporter, og } = badgeOf(r)
  return { ...toRun(r), rank: r.rank, handle: r.handle, name: r.name, supporter, supporterSince: supporter ? (r.supporter_since?.toISOString() ?? null) : null, og, snow: sealOf(r), run: r.id }
}

/**
 * How far apart two run times can be and still be the same report. Through
 * Supabase's transaction pooler the connection reads float8 with
 * `extra_float_digits = 0`, so `survived` comes back with 15 digits
 * (231.2333333334095 reads as 231.233333333409). A tick is 1/60 s, so this
 * still tells a run that grew apart.
 */
export const TIME_EPSILON = 1e-6

/** A replay's time and a stored one are the same report (`TIME_EPSILON`). */
export const sameTime = (a: number, b: number) => Math.abs(a - b) < TIME_EPSILON

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Postgres' unique violation. */
const isUniqueViolation = (err: unknown) => typeof err === 'object' && err !== null && 'code' in err && err.code === '23505'

/**
 * Ranked runs, boards, profiles and follows. Boards rank each player once, by
 * their best run (ties go to who started it first), and only list players with a
 * handle and never a banned one. The fastest win boards (`by: 'win'`) rank by the
 * shortest time to Mewtwo instead, and only by the one a re-simulation read (`runs.won`):
 * a win still waiting for its check isn't on them yet. On the others a run counts as soon as it's reported: only one whose re-simulation
 * failed (`checks.ts`), or that an admin took off (`moderation.ts`), counts nowhere, and one kept off for its
 * stream (`unlisted`, with `streamEnforce`) only counts for its player. Day and week start at midnight and on Monday in `BOARD_TIME_ZONE`,
 * and a run counts for the period it started in. Every write of a run waits on a lock at most
 * `LOCK_WAIT.timeout` (`lockedTx`), then rolls back whole with 55P03 (`isLockTimeout`); `watch` (`blockerWatch`)
 * reads who blocks one that waits.
 */
export const rankingStore = (sql: Sql, { streamEnforce = false, watch }: { streamEnforce?: boolean; watch?: Watch } = {}) => {
  /** A transaction writing a run (`lockedTx`), watched. */
  const runTx = <T>(what: string, fn: (tx: TransactionSql) => Promise<T>) => lockedTx(sql, what, fn, watch)
  const touchUser = (userId: string, q: Q = sql) => q`insert into users (id) values (${userId}) on conflict (id) do update set seen_at = now()`

  /** The moment a live board's runs start from, as a fragment. */
  const since = (period: LivePeriod, q: Q) =>
    period === 'all' ? q`${SEASON_ONE.start}::timestamptz` : q`(date_trunc(${period}, now() at time zone ${BOARD_TIME_ZONE}) at time zone ${BOARD_TIME_ZONE})`

  /**
   * The runs `r` that count on the boards of a mode and difficulty, as a
   * fragment. It repeats the predicate of the index `runs_board`
   * (`051_board_index.sql`), so a board that reads only its columns never
   * touches the table: keep the two in step.
   */
  const counts = ({ mode, difficulty }: Pick<BoardQuery, 'mode' | 'difficulty'>, q: Q) =>
    q`r.finished_at is not null and r.verified is not false and not r.unlisted and r.mode = ${mode} and r.difficulty = ${difficulty}`

  /**
   * Every player's best run on a board (`id`), ranked, with how many players it
   * holds (`total`), as a fragment to select from. Only ids and places: what a
   * line shows is read for the lines asked (`boardLines`), not for the whole board.
   * A win board takes only the runs with a checked win (the index `runs_wins`, `052_fastest_wins.sql`), the shortest first.
   * The ids only need grouping, so they sort by bytes (`collate "C"`), several times faster than by a language's rules.
   */
  const ranked = ({ by, mode, difficulty, period, starter, friends, viewer }: BoardQuery) => sql`
    with best as (
      select distinct on (r.user_id collate "C") r.id, r.user_id, ${by === 'win' ? sql`-r.won` : sql`r.survived`} as score, r.started_at
      from runs r
      where ${counts({ mode, difficulty }, sql)}
        ${by === 'win' ? sql`and r.won is not null` : sql``}
        ${period === 'era1' ? sql`and r.started_at < ${SEASON_ONE.start}::timestamptz` : sql`and r.started_at >= ${since(period, sql)}`}
        ${starter ? sql`and r.starter = ${starter}` : sql``}
        ${friends && viewer ? sql`and (r.user_id = ${viewer} or r.user_id in (select followee_id from follows where follower_id = ${viewer}))` : sql``}
      order by r.user_id collate "C", score desc, r.started_at, r.id
    )
    select b.id, b.user_id, (row_number() over (order by b.score desc, b.started_at, b.id))::int as rank, (count(*) over ())::int as total
    from best b join users u on u.id = b.user_id
    where u.handle is not null and u.banned_at is null`

  /** A board's lines in order, with what they show: every one, or only the top `BOARD_SIZE` and the viewer's own. */
  const boardLines = (query: BoardQuery, whole = false) => sql<(EntryRow & { total: number })[]>`
    select b.rank, b.total, r.id, r.user_id, r.starter, r.stage, r.branch, r.difficulty, ${query.by === 'win' ? sql`r.won` : sql`r.survived`} as survived, r.outcome, r.started_at, r.bag,
      u.handle, u.name, u.supporter_points, u.og_tier, u.patreon_tier, u.patreon_best, u.supporter_public, u.supporter_since, ${snowSeal(sql)} as snow
    from (${ranked(query)}) b join runs r on r.id = b.id join users u on u.id = b.user_id
    ${whole ? sql`` : sql`where b.rank <= ${BOARD_SIZE} or b.user_id = ${query.viewer ?? ''}`}
    order by b.rank`

  /**
   * A day's challenge board as a fragment: every player's official attempt
   * (their first challenge run to finish), ranked like the other boards, with
   * how many are on it.
   */
  const challengeRanked = (day: DayKey, friends: boolean, viewer: string | null) => sql`
    select r.id, r.user_id, r.starter, r.stage, r.branch, r.difficulty, r.survived, r.outcome, r.started_at, r.bag, u.handle, u.name, u.supporter_points, u.og_tier, u.patreon_tier, u.patreon_best, u.supporter_public, u.supporter_since, ${snowSeal(sql)} as snow,
      (row_number() over (order by r.survived desc, r.started_at))::int as rank,
      (count(*) over ())::int as total
    from runs r join users u on u.id = r.user_id
    where r.challenge = ${day}::date and r.official and r.finished_at is not null and r.verified is not false and not r.unlisted and u.handle is not null and u.banned_at is null
      ${friends && viewer ? sql`and (r.user_id = ${viewer} or r.user_id in (select followee_id from follows where follower_id = ${viewer}))` : sql``}`

  /**
   * The player's line on each fastest win board the run is up for (its mode and difficulty's, by period), ranked by the
   * checked wins and, for those still waiting for their check, by what the game said (`won_said`, while the replay is kept).
   * None for a run whose win is timed already, or that brought none: it needs no check for these boards.
   */
  const winLines = async (q: Q, id: string, run: { user_id: string; mode: RunMode; difficulty: Difficulty }): Promise<Placed['lines']> => {
    const time = q`coalesce(r.won, case when r.replay is not null then r.won_said end)`
    const up = q`${counts(run, q)} and (r.won is not null or r.won_said is not null)`
    const rows = await q<{ period: LivePeriod; id: string; rank: number }[]>`
      with boards (period, since) as (
        values ${LIVE_PERIODS.map((period, i) => q`${i > 0 ? q`,` : q``} (${period}, ${since(period, q)})`)}
      ), own as materialized (
        select r.id, ${time} as won, r.started_at from runs r where r.user_id = ${run.user_id} and ${up} and r.started_at >= (select min(since) from boards)
      ), mine as materialized (
        select distinct on (b.period) b.*, o.id, o.won, o.started_at
        from boards b join own o on o.started_at >= b.since and o.won is not null
        order by b.period, o.won, o.started_at, o.id
      ), ahead as materialized (
        select r.id, r.user_id, ${time} as won, r.started_at
        from runs r join users u on u.id = r.user_id
        where ${up} and r.started_at >= (select min(since) from mine) and ${time} <= (select max(won) from mine)
          and r.user_id <> ${run.user_id} and u.handle is not null and u.banned_at is null
      )
      select m.period, m.id, 1 + (
        select count(distinct a.user_id collate "C")::int from ahead a
        where a.started_at >= m.since and (a.won < m.won or (a.won = m.won and (a.started_at, a.id) < (m.started_at, m.id)))
      ) as rank
      from mine m
      where exists (select 1 from users where id = ${run.user_id} and banned_at is null)`
    return rows.map((r) => ({ period: r.period, board: 'win' as const, rank: r.rank, mine: r.id === id }))
  }

  /**
   * Where the finished run `id` stands (`Standing`): whether it's a challenge's
   * official attempt, and the player's line on each board it's on (its mode
   * and difficulty's, its Pokémon's, and the fastest win one while its win waits for a check (`winLines`), for each period), ranked as if they
   * had a handle. `named`: whether they have one. Null for no such run.
   */
  const standingOf = async (q: Q, id: string): Promise<Placed | null> => {
    const [run] = await q<{ user_id: string; mode: RunMode; starter: PlayableId; difficulty: Difficulty; official: boolean; named: boolean; untimed: boolean }[]>`
      select r.user_id, r.mode, r.starter, r.difficulty, r.official is true as official, u.handle is not null as named, r.won is null and r.won_said is not null as untimed
      from runs r join users u on u.id = r.user_id where r.id = ${id} and r.finished_at is not null`
    if (!run) return null
    // One pass over the runs that could be ahead of the player on any of the boards, then a count per board.
    const rows = await q<{ period: LivePeriod; board: BoardLine['board']; id: string; rank: number }[]>`
      with boards (period, board, since) as (
        select p.period, s.board, p.since
        from (values ${LIVE_PERIODS.map((period, i) => q`${i > 0 ? q`,` : q``} (${period}, ${since(period, q)})`)}) p (period, since), (values ('global'), ('starter')) s (board)
      ), own as materialized (
        select r.id, r.starter, r.survived, r.started_at from runs r where r.user_id = ${run.user_id} and ${counts(run, q)} and r.started_at >= (select min(since) from boards)
      ), mine as materialized (
        select distinct on (b.period, b.board) b.*, o.id, o.survived, o.started_at
        from boards b join own o on o.started_at >= b.since and (b.board = 'global' or o.starter = ${run.starter})
        order by b.period, b.board, o.survived desc, o.started_at, o.id
      ), ahead as materialized (
        select r.id, r.user_id, r.starter, r.survived, r.started_at
        from runs r join users u on u.id = r.user_id
        where ${counts(run, q)} and r.started_at >= (select min(since) from mine) and r.survived >= (select min(survived) from mine)
          and r.user_id <> ${run.user_id} and u.handle is not null and u.banned_at is null
      )
      select m.period, m.board, m.id, 1 + (
        select count(distinct a.user_id collate "C")::int from ahead a
        where a.started_at >= m.since and (m.board = 'global' or a.starter = ${run.starter})
          and (a.survived > m.survived or (a.survived = m.survived and (a.started_at, a.id) < (m.started_at, m.id)))
      ) as rank
      from mine m
      where exists (select 1 from users where id = ${run.user_id} and banned_at is null)`
    const lines = LIVE_PERIODS.flatMap((period) =>
      (['global', 'starter'] as const).map((board) => {
        const line = rows.find((r) => r.period === period && r.board === board)
        return { period, board, rank: line?.rank ?? null, mine: line?.id === id }
      }),
    )
    return { official: run.official, lines: run.untimed ? [...lines, ...(await winLines(q, id, run))] : lines, named: run.named }
  }

  /**
   * Whether the determinism sample is due: no other run was kept for it in the
   * last `CHECKED.sampleEvery` seconds. Kept in the database, so it holds
   * across restarts and instances (two reports at once may both take one).
   */
  const sampleDue = async (q: Q, id: string) => {
    const [row] = await q<{ due: boolean }[]>`
      select coalesce(max(finished_at) < now() - make_interval(secs => ${CHECKED.sampleEvery}), true) as due
      from runs where check_rank = ${CHECKED.sampleRank} and id <> ${id}`
    return row?.due ?? true
  }

  /**
   * The second half of a run's end (`finishRun`), once its report is in and nothing is locked (WAV-349):
   * reads where the run `token` stands, decides whether its replay is kept for a check, and returns the
   * player's places. The decision is stored only while the run is still the report of `time` s it was made
   * for: one that grew meanwhile makes its own, and one the verifier got to first needs none.
   */
  const placeRun = async (token: string, time: number): Promise<RunRanks> => {
    const standing = await standingOf(sql, token)
    // Gone meanwhile: the account was deleted.
    if (!standing) return { day: null, week: null, all: null }
    const rank = checkRank(standing, rankOnShow(standing) === null && (await sampleDue(sql, token)))
    await runTx('placeRun', (tx) => tx`
      update runs set check_rank = ${rank}${rank === null ? tx`, replay = null, won_said = null` : tx``}
      where id = ${token} and abs(survived - ${time}) < ${TIME_EPSILON} and verified is null and replay is not null`)
    if (rank !== null) console.log(`run ${token}: replay kept for its check (rank ${rank})`)
    // The result screen's places, on the boards as they list players (with a handle).
    const placeOn = (period: LivePeriod) => (standing.named ? (standing.lines.find((l) => l.board === 'global' && l.period === period)?.rank ?? null) : null)
    return { day: placeOn('day'), week: placeOn('week'), all: placeOn('all') }
  }

  /**
   * Whether a challenge token the player was dealt after `token` is being played: it streamed a chunk or
   * reported. Until one is, a replaced challenge token still takes its run's chunks and report (`liveToken`).
   */
  const newerAttempt = async (q: Q, userId: string, token: string) => {
    const [row] = await q<{ newer: boolean }[]>`
      select exists (
        select 1 from runs n join runs r on r.id = ${token}
        where n.user_id = ${userId} and n.challenge is not null and n.id <> r.id and n.issued_at > r.issued_at
          and (n.stream_seq > 0 or n.finished_at is not null)
      ) as newer`
    return row?.newer ?? true
  }

  /**
   * Whether a replaced token's run may still stream and report. A regular one never: holding two seeds to
   * pick from is what replacing stops. A challenge one (always replaced as the next challenge ticket is
   * dealt, its seed the day's anyway) may, until a newer attempt is being played (`newerAttempt`): the
   * menus ask for the next ticket ahead, and a run whose report was still on its way (a slow upload, a
   * dropped connection) mustn't be lost to it (WAV-268). Two attempts are still never played at once.
   */
  const liveToken = async (q: Q, userId: string, token: string, run: { replaced: boolean; challenge: boolean }) =>
    !run.replaced || (run.challenge && !(await newerAttempt(q, userId, token)))

  /**
   * Why the player's official attempt of `day` is off its board, though it finished: its re-simulation
   * failed (`check`) or it was kept off the public boards for its stream (`unlisted`); null otherwise.
   */
  const refusedAttempt = async (userId: string | null, day: DayKey): Promise<ChallengeRefusal | null> => {
    if (!userId) return null
    const [row] = await sql<{ verified: boolean | null; unlisted: boolean }[]>`
      select verified, unlisted from runs where user_id = ${userId} and challenge = ${day}::date and official and finished_at is not null`
    return !row ? null : row.verified === false ? 'check' : row.unlisted ? 'unlisted' : null
  }

  /** The handles taken that start with `base`, for `freeHandle`. */
  const takenLike = async (base: string) =>
    new Set((await sql<{ handle: string }[]>`select handle from users where left(handle, ${base.length}) = ${base}`).map((r) => r.handle))

  /**
   * Era 1's whole boards (`era1Board.ts`), by mode, difficulty and Pokémon: they rank every run from
   * before Temporada 1 (~90k on Normal), too slow to read on each visit, and they no longer change
   * but for moderation. The friends boards are cut from them.
   */
  const era1Board = frozenBoards(
    ({ mode, difficulty, starter }: Pick<BoardQuery, 'mode' | 'difficulty' | 'starter'>) => `${mode}:${difficulty}:${starter ?? ''}`,
    async ({ mode, difficulty, starter }) => {
      const rows = await boardLines({ mode, difficulty, period: 'era1', starter, friends: false, viewer: null }, true)
      return { entries: rows.map(toEntry), users: rows.map((r) => r.user_id) }
    },
  )

  return {
    /** The player's handle and name, or null before they pick one. */
    profileName: async (userId: string): Promise<ProfileName | null> => {
      const [row] = await sql<{ handle: string | null; name: string | null }[]>`select handle, name from users where id = ${userId}`
      return row?.handle ? { handle: row.handle, name: row.name ?? row.handle } : null
    },

    /** Sets the player's handle and name. A handle someone else has comes back with a free one to suggest. */
    setProfileName: async (userId: string, profile: ProfileName): Promise<{ ok: true } | { ok: false; suggestion: string | null }> => {
      try {
        await sql`
          insert into users (id, handle, name) values (${userId}, ${profile.handle}, ${profile.name})
          on conflict (id) do update set handle = excluded.handle, name = excluded.name, seen_at = now()`
        return { ok: true }
      } catch (err) {
        if (!isUniqueViolation(err)) throw err
        return { ok: false, suggestion: freeHandle(profile.handle, await takenLike(profile.handle)) }
      }
    },

    /**
     * A start token (the id of a new run row) and the seed its run must play:
     * the day's challenge seed for a Desafio do dia run, else a random one.
     * Null when the player started too many runs lately. The player's other
     * unfinished tokens of the same kind (regular or challenge) are replaced,
     * so nobody holds two seeds to pick from; replaced rows still count for the
     * rate limit. A regular token whose run already streamed chunks is being
     * played and stays: its seed is spent, and another tab or device asking
     * ahead (its lobby prefetching) must not kill a run in play. Challenge
     * tokens are always replaced (one attempt at a time: the first to finish is
     * the official one), though a replaced one still reports until the new
     * ticket is played (`liveToken`). Old tokens that never finished are dropped on the way.
     * The token is pinned to this API's `RULES_VERSION` (`runs.rules`), so the
     * next API can take its run on these rules if it straddles a deploy (`rulesGrace.ts`).
     */
    startRun: async (userId: string, challenge: DayKey | null = null) => {
      await runTx('touchUser', (tx) => touchUser(userId, tx))
      return runTx('startRun', async (tx) => {
        // Two starts at once take turns, so neither misses the other's token (nor the rate limit).
        await tx`select pg_advisory_xact_lock(hashtextextended(${`runs:${userId}`}, 0))`
        const [recent] = await tx<{ n: number }[]>`
          select count(*)::int as n from runs where user_id = ${userId} and started_at > now() - make_interval(secs => ${RANKED.window})`
        if ((recent?.n ?? 0) >= RANKED.startsPerWindow) return null
        await tx`delete from runs where user_id = ${userId} and finished_at is null and started_at < now() - make_interval(days => ${RANKED.tokenDays})`
        await tx`
          update runs set replaced_at = now()
          where user_id = ${userId} and finished_at is null and replaced_at is null and (challenge is not null or stream_seq = 0) and (challenge is null) = ${challenge === null}`
        const seed = challenge ? dailyChallenge(challenge).seed : randomInt(0, RANKED.seedSpan)
        const [row] = await tx<{ id: string }[]>`
          insert into runs (user_id, challenge, seed, rules) values (${userId}, ${challenge}::date, ${seed}, ${RULES_VERSION}) returning id`
        return { token: row!.id, seed }
      })
    },

    /** The rules the API pinned on the player's token as it dealt it, and the token's age in seconds; null for no such token. */
    tokenRules: async (userId: string, token: string): Promise<TokenRules | null> => {
      if (!UUID.test(token)) return null
      const [row] = await sql<TokenRules[]>`
        select rules, extract(epoch from now() - issued_at)::float8 as age from runs where id = ${token} and user_id = ${userId}`
      return row ?? null
    },

    /**
     * Moves the clock of `token`'s run to now, as it really starts (the game
     * asks for its token ahead, on the menus). It only ever shortens the time
     * the run may last, so the game needn't be trusted with it. `replaced` when
     * a newer token took its place: that run can't report.
     */
    stampRun: async (userId: string, token: string): Promise<'ok' | 'unknown' | 'replaced'> => {
      if (!UUID.test(token)) return 'unknown'
      const [row] = await runTx('stampRun', (tx) => tx<{ replaced: boolean }[]>`
        update runs set started_at = case when replaced_at is null then now() else started_at end
        where id = ${token} and user_id = ${userId} and finished_at is null
        returning replaced_at is not null as replaced`)
      return !row ? 'unknown' : row.replaced ? 'replaced' : 'ok'
    },

    /**
     * Takes chunk `seq` of the stream of `token`'s run (`src/game/replayStream.ts`): it must start where
     * the stream is and fit the wall clock since the run started (`clockAllows`). The same chunk again
     * (a retry whose answer got lost) is fine. Returns how late it came (`commitLag`), from the last
     * commitment, or from when the seed was dealt for the first; the run keeps its worst, and counts
     * those past `STREAM.lagTolerance` (`stream_late`).
     */
    putChunk: (userId: string, token: string, seq: number, chunk: ReplayChunk): Promise<{ ok: true; lag: number | null } | { ok: false; error: ChunkError }> =>
      runTx('putChunk', async (tx) => {
        if (!UUID.test(token)) return { ok: false, error: 'unknown' } as const
        const [run] = await tx<
          { finished: boolean; replaced: boolean; challenge: boolean; outcome: RunResult['outcome'] | null; seq: number; ticks: number; base: number; elapsed: number; arrived: number; last: number | null }[]
        >`
          select finished_at is not null as finished, replaced_at is not null as replaced, challenge is not null as challenge, outcome, stream_seq as seq, stream_ticks as ticks, stream_base as base,
            extract(epoch from now() - started_at)::float8 as elapsed, extract(epoch from now() - issued_at)::float8 as arrived,
            extract(epoch from stream_at - issued_at)::float8 as last
          from runs where id = ${token} and user_id = ${userId} for update`
        // A finished run only goes on after a victory (endless mode).
        if (!run || (run.finished && run.outcome !== 'victory')) return { ok: false, error: 'unknown' } as const
        if (!(await liveToken(tx, userId, token, run))) return { ok: false, error: 'replaced' } as const
        if (seq < run.seq) {
          const [had] = await tx<ChunkRow[]>`select from_tick, to_tick, moves, events from run_chunks where run_id = ${token} and seq = ${seq}`
          const same = had !== undefined && had.from_tick === chunk.from && had.to_tick === chunk.to && sameSegment(toChunk(had), chunk)
          return same ? ({ ok: true, lag: null } as const) : ({ ok: false, error: 'committed' } as const)
        }
        if (seq !== run.seq || chunk.from !== run.ticks) return { ok: false, error: 'gap' } as const
        if (!clockAllows(run.elapsed, chunk.to * TICK)) return { ok: false, error: 'clock' } as const
        const lag = commitLag(chunk, run.base, run.arrived, run.last ?? 0)
        await tx`
          insert into run_chunks (run_id, seq, from_tick, to_tick, moves, events)
          values (${token}, ${seq}, ${chunk.from}, ${chunk.to}, ${tx.json(chunk.moves)}, ${tx.json(chunk.events.map((e) => [...e]))})`
        const late = lag > STREAM.lagTolerance
        await tx`
          update runs set stream_seq = ${seq + 1}, stream_ticks = ${chunk.to}, stream_at = now(), stream_lag = greatest(stream_lag, ${lag}),
            stream_late = stream_late + ${late ? 1 : 0}
          where id = ${token}`
        if (late) console.log(`stream ${token}: chunk ${seq} came ${lag.toFixed(1)} s late`)
        return { ok: true, lag } as const
      }),

    /** Forgets the chunks of runs that never reported (a closed tab, a replaced token): a day after they came, no run waits for them. */
    sweepChunks: async () => {
      const swept = await sql`delete from run_chunks where received_at < now() - make_interval(hours => ${CHUNK_HOURS})`
      if (swept.count > 0) console.log(`swept ${swept.count} stale replay chunks`)
    },

    /**
     * Records how the run of `token` ended, if the wall clock since the token
     * allows that much play (`clockAllows`). A victory that goes on into endless
     * mode ends again later: the same run may only grow, on the same Pokémon and level.
     * The replay must play the seed dealt with the token (`reportProblem`), and a replaced token can't report (but a challenge one, `liveToken`).
     * A challenge run must bring its day's challenge as its replay (`challengeProblem`);
     * the first one of the player's day to finish is their official attempt.
     * The replay must keep every input its stream committed (`settleReport`, else `rewrite`); it then
     * pins all of its ticks and the chunks it covers are deleted. A victory's report is timed like a chunk
     * (endless mode may go on from it, and a late one counts in `stream_late`); a faint's or a quit's isn't,
     * its tail being capped. Whether the run was streamed in time is stored and logged; with `streamEnforce`
     * a run that wasn't stays off the public boards for good (`unlisted`), and still counts for the player.
     * All of that, the run's gems included, is one short transaction. The boards are read only after it (`placeRun`),
     * with nothing locked: they can take seconds, and the player's next run (`startRun`) waits on this run's row and
     * on theirs (WAV-349). If they fail the run and its gems stay, the game sends the report again (it credits
     * nothing twice) and gets its places then; until a decision lands the replay waits for its check, last in the queue.
     * So, on every report, the run's replay is kept for its check only when it's on show or drawn for the
     * sample (`checkRank`, stored in `check_rank`, where the verifier finds it: `claimCheck`), and dropped
     * otherwise: off the boards now, it can't climb on later in the same period. The replay is still written
     * first, since `settleReport` pinned its ticks. A new report frees any claim on the run and its count of
     * attempts, so the verifier takes the grown run again. A run of 5 minutes or more brings the day's
     * run gems (`creditRun`).
     * A victory whose win no check timed yet keeps what the game said of it (`won_said`: this report's, else
     * an earlier one's, else its end), which only places it for a check. A time already read (`won`) stays as
     * the run grows: the ticks it was read from are pinned.
     */
    finishRun: (userId: string, token: string, result: RunResult, replay: Replay): Promise<Finished | { ok: false; error: FinishError }> =>
      runTx('finishRun', async (tx) => {
        if (!UUID.test(token)) return { ok: false, error: 'unknown' } as const
        const [run] = await tx<
          {
            elapsed: number
            finished: boolean
            replaced: boolean
            seed: number | null
            starter: PlayableId
            difficulty: Difficulty
            survived: number
            outcome: RunResult['outcome']
            won: number | null
            said: number | null
            challenge: DayKey | null
            official: boolean | null
            streamed: number
            base: number
            digest: string | null
            lag: number | null
            arrived: number
            last: number | null
            unlisted: boolean
          }[]
        >`
          select extract(epoch from now() - started_at)::float8 as elapsed, finished_at is not null as finished, replaced_at is not null as replaced,
            seed::float8 as seed, starter, difficulty, survived, outcome, won, won_said as said, challenge::text as challenge, official,
            stream_ticks as streamed, stream_base as base, stream_digest as digest, stream_lag as lag, unlisted,
            extract(epoch from now() - issued_at)::float8 as arrived, extract(epoch from stream_at - issued_at)::float8 as last
          from runs where id = ${token} and user_id = ${userId} for update`
        if (!run) return { ok: false, error: 'unknown' } as const
        if (!(await liveToken(tx, userId, token, { replaced: run.replaced, challenge: run.challenge !== null }))) return { ok: false, error: 'replaced' } as const
        // An unfinished row has no report yet (those columns are null).
        const reported = run.finished ? { starter: run.starter, difficulty: run.difficulty, time: run.survived, outcome: run.outcome } : null
        const problem = reportProblem({ seed: run.seed, reported }, result, replay.start.seed)
        if (problem) return { ok: false, error: problem } as const
        if (!clockAllows(run.elapsed, result.time)) return { ok: false, error: 'clock' } as const
        if (run.challenge && challengeProblem(replay.start, run.challenge)) return { ok: false, error: 'challenge' } as const
        const chunks = (await tx<ChunkRow[]>`select from_tick, to_tick, moves, events from run_chunks where run_id = ${token} order by seq`).map(toChunk)
        const settled = settleReport(replay, { pinned: { ticks: run.base, digest: run.digest }, chunks, streamed: run.streamed }, sha256)
        if (!settled.ok) return { ok: false, error: 'rewrite' } as const
        const committed = Math.max(run.base, run.streamed)
        const fresh = settled.total > committed
        const lag = fresh && result.outcome === 'victory' ? commitLag({ from: committed, to: settled.total }, run.base, run.arrived, run.last ?? 0) : null
        const stream = { tail: settled.tail, lag: lag === null ? run.lag : Math.max(lag, run.lag ?? lag) }
        const inTime = streamedInTime(stream)
        const listed = !run.unlisted && boardListed(stream, streamEnforce)
        let official = run.official
        if (run.challenge && !run.finished) {
          // The player's row makes two challenge runs finishing at once take turns.
          await tx`select id from users where id = ${userId} for update`
          const [taken] = await tx<{ taken: boolean }[]>`
            select exists (select 1 from runs where user_id = ${userId} and challenge = ${run.challenge}::date and official) as taken`
          official = !taken?.taken
        }
        const said = result.outcome === 'victory' && run.won === null ? (result.won ?? run.said ?? result.time) : null
        await tx`
          update runs set finished_at = now(), won_said = ${said}, starter = ${result.starter}, stage = ${result.stage}, branch = ${result.branch}, difficulty = ${result.difficulty},
            survived = ${result.time}, outcome = ${result.outcome}, level = ${result.level}, kills = ${result.kills}, version = ${result.version},
            replay = ${tx.json(replay)}, verified = null, checked_at = null, check_ms = null, check_claimed_at = null, check_attempts = 0, official = ${official}, bag = ${tx.array([...replay.start.bag])}::text[],
            stream_base = ${settled.pin.ticks}, stream_digest = ${settled.pin.digest}, stream_lag = ${stream.lag}, stream_ok = ${inTime}, unlisted = ${!listed},
            stream_late = stream_late + ${lag !== null && lag > STREAM.lagTolerance ? 1 : 0},
            mode = ${runMode(result.starter)}
            ${fresh ? tx`, stream_at = now()` : tx``}
          where id = ${token}`
        await tx`delete from run_chunks where run_id = ${token} and to_tick <= ${settled.total}`
        // The day's run gems, for a run the clock allowed this long (endless mode's later reports land on the same ref).
        const gems = runEarnsGems(result.time) ? ((await creditRun(tx, [userId], brasiliaDay(new Date()))).get(userId) ?? null) : null
        const late = stream.lag === null ? '-' : `${stream.lag.toFixed(1)} s`
        console.log(`stream ${token}: ${chunks.length} chunks, tail ${settled.tail} ticks, worst lag ${late}${inTime ? '' : streamEnforce ? ', unlisted' : ', not in time (observing)'}`)
        return { ok: true, challenge: run.challenge, official, listed, gems } as const
      }).then(async (taken) => (taken.ok ? { ...taken, ranks: await placeRun(token, result.time) } : taken)),

    /**
     * Claims the next finished run waiting for its re-simulation, in check order (`check_rank`: official
     * attempts, then the best places, then the samples, then runs from before it, oldest first), for
     * `leaseSeconds`: another verifier skips it until then (`for update skip locked` keeps two from taking
     * the same one), and a claim whose verifier died runs out. Each claim counts an attempt (`check_attempts`).
     * Returns whose it is, what it reported, when it started, how many seconds ago it last reported (`age`),
     * whether it's a Desafio do dia's, its replay, whether it's a determinism sample and which attempt this is;
     * null when nothing waits. It never waits on a run's lock (`skip locked`), so it needs no `lockedTx`.
     */
    claimCheck: async (leaseSeconds: number) => {
      const [row] = await sql<
        {
          id: string
          user_id: string
          survived: number
          kills: number
          level: number
          started_at: Date
          age: number
          challenge: boolean
          replay: unknown
          check_rank: number | null
          check_attempts: number
        }[]
      >`
        update runs set check_claimed_at = now(), check_attempts = check_attempts + 1
        where id = (
          select id from runs
          where verified is null and replay is not null and finished_at is not null
            and (check_claimed_at is null or check_claimed_at < now() - make_interval(secs => ${leaseSeconds}))
          order by check_rank, finished_at
          limit 1 for update skip locked
        )
        returning id, user_id, survived, kills, level, started_at, extract(epoch from now() - finished_at)::float8 as age, challenge is not null as challenge,
          replay, check_rank, check_attempts`
      return row
        ? {
            id: row.id,
            userId: row.user_id,
            time: row.survived,
            kills: row.kills,
            level: row.level,
            startedAt: row.started_at,
            age: row.age,
            challenge: row.challenge,
            replay: row.replay,
            sample: row.check_rank === CHECKED.sampleRank,
            attempt: row.check_attempts,
          }
        : null
    },

    /** Whether the run with `id` is on show now (`rankOnShow`): an official attempt, or a line within the top (with its margin) of a board it's on. */
    shown: async (id: string) => {
      const standing = await standingOf(sql, id)
      return standing !== null && rankOnShow(standing) !== null
    },

    /**
     * Stores a check's verdict, unless the run grew since (endless mode sent it
     * again: that newer report gets its own check). A verified run's replay
     * isn't needed anymore; a failed one keeps it, to look into. A verified
     * run takes the branch its replay took over the one the game reported, and
     * the time its replay beat Mewtwo at (`won`, null when it never did).
     */
    setVerified: async (id: string, time: number, verdict: { ok: true; branch: BranchId | null; won: number | null } | { ok: false }, ms: number | null) => {
      await runTx('setVerified', (tx) => tx`
        update runs set verified = ${verdict.ok}, checked_at = now(), check_ms = ${ms}, won_said = null${verdict.ok ? tx`, replay = null, branch = ${verdict.branch}, won = ${verdict.won}` : tx``}
        where id = ${id} and abs(survived - ${time}) < ${TIME_EPSILON} and verified is null`)
    },

    /**
     * Takes a run off the public boards for good (`unlisted`, as a late stream does: it still counts for its
     * player) because its stored save doesn't back its loadout (`unbackedLoadout`), noting which `fields`,
     * unless the run grew since (endless mode sent it again: that report gets its own check).
     */
    setUnbacked: async (id: string, time: number, fields: readonly LoadoutField[]) => {
      await runTx('setUnbacked', (tx) => tx`
        update runs set unlisted = true, unbacked = ${tx.array([...fields])}::text[]
        where id = ${id} and abs(survived - ${time}) < ${TIME_EPSILON} and verified is null`)
    },

    /** Takes back the attempt a claim counted (`claimCheck`), for a check that couldn't start through no fault of the run's (a replay of newer rules than the verifier's). */
    giveBackAttempt: async (id: string) => {
      await runTx('giveBackAttempt', (tx) => tx`update runs set check_attempts = greatest(check_attempts - 1, 0) where id = ${id}`)
    },

    /** Forgets the replay of a run that won't be checked (not on show, or recorded under older rules): it stays unverified, like a run sent without one. */
    dropReplay: async (id: string) => {
      await runTx('dropReplay', (tx) => tx`update runs set replay = null, won_said = null where id = ${id} and verified is null`)
    },

    /**
     * Where the player stands on `day`'s challenge board after a challenge
     * run: `official` says whether that run was their attempt; `rank` is their
     * attempt's place (null when it's not on the board).
     */
    challengePlace: async (userId: string, day: DayKey, official: boolean): Promise<ChallengePlace> => {
      const board = challengeRanked(day, false, null)
      const [[row], refused] = await Promise.all([
        sql<{ rank: number | null; total: number }[]>`
          select (select rank from (${board}) b where user_id = ${userId}) as rank, (select count(*) from (${board}) b)::int as total`,
        refusedAttempt(userId, day),
      ])
      return { day, official, rank: row?.rank ?? null, total: row?.total ?? 0, refused }
    },

    /** A day's challenge board: the top, the viewer's own line, how many took part and whether the viewer has made their attempt. */
    challengeBoard: async (day: DayKey, friends: boolean, viewer: string | null): Promise<ChallengeBoard> => {
      const [rows, [mine], refused] = await Promise.all([
        sql<(EntryRow & { total: number })[]>`
          select * from (${challengeRanked(day, friends, viewer)}) board
          where rank <= ${BOARD_SIZE} or user_id = ${viewer ?? ''}
          order by rank`,
        sql<{ attempted: boolean }[]>`select exists (select 1 from runs where user_id = ${viewer ?? ''} and challenge = ${day}::date and official) as attempted`,
        refusedAttempt(viewer, day),
      ])
      const me = rows.find((r) => r.user_id === viewer)
      return {
        day,
        entries: rows.filter((r) => r.rank <= BOARD_SIZE).map(toEntry),
        me: me ? toEntry(me) : null,
        total: rows[0]?.total ?? 0,
        attempted: viewer ? (mine?.attempted ?? false) : null,
        refused,
      }
    },

    /**
     * Places for `day`'s ribbons: each official attempt on the board (by a
     * player with a handle, not banned, not failed), with a competition rank (ties share
     * the better place) and how many there are.
     */
    ribbonPlaces: (day: DayKey) =>
      sql<{ user_id: string; rank: number; total: number }[]>`
        select r.user_id, (rank() over (order by r.survived desc))::int as rank, (count(*) over ())::int as total
        from runs r join users u on u.id = r.user_id
        where r.challenge = ${day}::date and r.official and r.verified is not false and not r.unlisted and r.finished_at is not null and u.handle is not null and u.banned_at is null`,

    /** A day's top `n` official attempts like `ribbonPlaces` ranks them (ties share a place), for the Discord podium, and how many took part. */
    podium: async (day: DayKey, n = 3) => {
      const rows = await sql<{ rank: number; total: number; handle: string; name: string | null; survived: number }[]>`
        select * from (
          select (rank() over (order by r.survived desc))::int as rank, (count(*) over ())::int as total, u.handle, u.name, r.survived, r.started_at
          from runs r join users u on u.id = r.user_id
          where r.challenge = ${day}::date and r.official and r.verified is not false and not r.unlisted and r.finished_at is not null and u.handle is not null and u.banned_at is null
        ) p
        where rank <= ${n} order by rank, started_at limit ${n}`
      return { places: rows.map((r) => ({ rank: r.rank, handle: r.handle, name: r.name ?? r.handle, survived: r.survived })), total: rows[0]?.total ?? 0 }
    },

    /**
     * The top of a board, the viewer's own line wherever they are, and how many players it holds.
     * On a win board their line shows only within the places checked (`CHECKED.top.win`): past them
     * the board misses wins nobody checked, so a place there would be too good.
     */
    board: async (query: BoardQuery): Promise<Board> => {
      if (query.period === 'era1') {
        const [whole, follows] = await Promise.all([
          era1Board(query),
          query.friends && query.viewer
            ? sql<{ followee_id: string }[]>`select followee_id from follows where follower_id = ${query.viewer}`.then((rows) => new Set(rows.map((r) => r.followee_id)))
            : null,
        ])
        return boardFrom(whole, query.viewer, follows)
      }
      const rows = await boardLines(query)
      const mine = rows.find((r) => r.user_id === query.viewer)
      const board = { entries: rows.filter((r) => r.rank <= BOARD_SIZE).map(toEntry), me: mine ? toEntry(mine) : null, total: rows[0]?.total ?? 0 }
      return query.by === 'win' ? { ...board, me: mine && mine.rank <= CHECKED.top.win ? board.me : null, by: 'win' } : board
    },

    /**
     * Each solo Era 1 board (every mode and difficulty, all Pokémon, `ranked` as the boards list it:
     * players with a handle, never banned, no failed or unlisted run) as `era1Awards` reads it: its
     * players near the top with their place, and how many it holds.
     */
    era1Standings: (): Promise<Era1Standing[]> =>
      Promise.all(
        RUN_MODES.flatMap((mode) =>
          DIFFICULTY_IDS.map(async (difficulty): Promise<Era1Standing> => {
            const rows = await sql<{ user_id: string; rank: number; total: number }[]>`
              select user_id, rank, total from (${ranked({ mode, difficulty, period: 'era1', starter: null, friends: false, viewer: null })}) board
              where rank <= ${ERA1.top} order by rank`
            return { board: { side: mode, difficulty }, field: rows[0]?.total ?? 0, places: rows.map((r) => ({ userId: r.user_id, rank: r.rank })) }
          }),
        ),
      ),

    /**
     * A public profile by handle, as `viewer` sees it, or null (also for a
     * banned player). The title and the Pokédex come from the player's synced save.
     */
    profile: async (handle: string, viewer: string | null): Promise<PublicProfile | null> => {
      const [user] = await sql<(SupporterRow & SealRow & { id: string; handle: string; name: string | null })[]>`
        select id, handle, name, supporter_points, og_tier, patreon_tier, patreon_best, supporter_public, supporter_since, ${snowSeal(sql, 'users')} as snow from users where handle = ${handle} and banned_at is null`
      if (!user) return null
      const self = viewer === user.id
      // One's own badge shows even when hidden from others, so the profile says what they see.
      const { supporter, og } = badgeOf(user, self)
      const [records, recent, [counts], [save], ribbons, creators] = await Promise.all([
        sql<RecordRow[]>`
          select distinct on (mode, difficulty) mode, starter, stage, branch, difficulty, survived, outcome, started_at, bag
          from runs where user_id = ${user.id} and finished_at is not null and verified is not false
          order by mode, difficulty, survived desc, started_at`,
        sql<RunRow[]>`
          select starter, stage, branch, difficulty, survived, outcome, started_at, bag
          from runs where user_id = ${user.id} and finished_at is not null and verified is not false
          order by started_at desc limit 10`,
        sql<{ followers: number; following: number; followed: boolean; brought: number }[]>`
          select
            (select count(*)::int from follows where followee_id = ${user.id}) as followers,
            (select count(*)::int from follows where follower_id = ${user.id}) as following,
            (select count(*)::int from users where referred_by = ${user.id} and referral_credited_at is not null) as brought,
            exists (select 1 from follows where follower_id = ${viewer ?? ''} and followee_id = ${user.id}) as followed`,
        sql<{ data: unknown }[]>`select data from saves where user_id = ${user.id}`,
        // Ribbons as the server sent them: they show before the game claims them.
        sql<{ tier: string; n: number }[]>`
          select payload->'ribbon'->>'tier' as tier, count(*)::int as n from gifts where user_id = ${user.id} and kind = 'ribbon' group by 1`,
        approvedLinks(sql, [user.id]),
      ])
      const data = parseSaveData(save?.data)
      const dex = dexCounts(data.dex)
      return {
        handle: user.handle,
        name: user.name ?? user.handle,
        title: data.title,
        dex: { seen: dex.seen, caught: dex.caught },
        records: recordsOf(records, 'standard'),
        legendRecords: recordsOf(records, 'legend'),
        recent: recent.map(toRun),
        followers: counts?.followers ?? 0,
        following: counts?.following ?? 0,
        followed: counts?.followed ?? false,
        brought: counts?.brought ?? 0,
        ribbons: Object.fromEntries(RIBBON_TIERS.map((tier) => [tier, ribbons.find((r) => r.tier === tier)?.n ?? 0])) as Record<RibbonTier, number>,
        supporter,
        supporterSince: supporter ? (user.supporter_since?.toISOString() ?? null) : null,
        og,
        snow: sealOf(user, self),
        creator: creators.get(user.id) ?? null,
        self,
      }
    },

    /**
     * Follows (or stops following) the player with `handle`. Returns whether
     * `userId` follows them now and their follower count, or null when there's
     * no such player or it's `userId` themselves.
     */
    follow: async (userId: string, handle: string, follow: boolean) => {
      const [target] = await sql<{ id: string }[]>`select id from users where handle = ${handle}`
      if (!target || target.id === userId) return null
      await touchUser(userId)
      if (follow) await sql`insert into follows (follower_id, followee_id) values (${userId}, ${target.id}) on conflict do nothing`
      else await sql`delete from follows where follower_id = ${userId} and followee_id = ${target.id}`
      const [row] = await sql<{ followers: number }[]>`select count(*)::int as followers from follows where followee_id = ${target.id}`
      return { followed: follow, followers: row?.followers ?? 0 }
    },
  }
}

export type RankingStore = ReturnType<typeof rankingStore>
