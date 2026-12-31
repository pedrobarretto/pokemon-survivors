import { readdir, readFile } from 'node:fs/promises'
import postgres from 'postgres'
import { mergeClears, wonClears } from '../../src/game/clears'
import { keepGiven, parseGiftContent } from '../../src/game/gifts'
import { gameGiftsApplied } from '../../src/game/gameGifts'
import { giftedLooks } from '../../src/game/gems'
import { isFestivalGift } from '../../src/game/festival'
import { isGoalGift } from '../../src/game/christmasGoal'
import { isCaptured } from '../../src/game/capture'
import { MASTERY, raiseMastery } from '../../src/game/mastery'
import { parseSaveData } from '../../src/game/meta'
import { LEGEND_IDS, type LegendId } from '../../src/data/legends'
import { applyPush, type Push, type Stored } from '../../src/game/sync'
import { presentGoalKept } from './communityGoals'
import { festivalTotals } from './festival'

/**
 * Production goes through Supabase's transaction pooler, which hands each
 * transaction to any server connection, so named prepared statements are off.
 * Everything that needs one connection stays inside `sql.begin` (locks are `_xact_`).
 * `max` caps the pool's connections (the verifier needs few).
 */
export const connect = (url: string, max = 10) => postgres(url, { max, prepare: false, onnotice: () => {} })

export type Sql = ReturnType<typeof connect>

/** postgres.js's own lookup of the array types (`fetch_types`), told apart by its text. */
const isTypeLookup = (err: unknown) => err instanceof Error && 'query' in err && typeof err.query === 'string' && err.query.includes('b.typarray')

/**
 * A pool (`connect`) that has looked up the database's array types once and
 * won't look them up again on the connections it opens later (WAV-316).
 * postgres.js 3.4.9 runs that lookup as each connection opens, from a callback
 * that drops its promise: when the lookup fails, its rejection reaches no
 * one, and Node (with posthog-node's handler) ends the process. Through the
 * transaction pooler it fails often enough: a backend a dead client left in
 * the middle of a statement hands that statement's timeout to whoever it
 * serves next, so a fresh process died within a second of booting, and so
 * could a running one each time its pool opened a connection. The types are
 * the database's, kept on the pool's shared options, so after one lookup the
 * connections opened later need none.
 *
 * The first query of a fresh pool runs the lookup. If it fails, that query
 * fails too, and the lookup's own rejection, which no one can catch, is let go
 * here; the pool is closed, since the connection it opened stays without the
 * types (it sends a list as plain text: "malformed array literal"), and the
 * error goes to the caller (`retrying`, for a fresh pool). Any other rejection
 * nobody handled still ends the process as before.
 */
export const openPool = async (url: string, max = 10): Promise<Sql> => {
  const sql = connect(url, max)
  const letGo = (err: unknown) => {
    if (!isTypeLookup(err)) throw err
    console.error('database types: the lookup failed', err)
  }
  process.on('unhandledRejection', letGo)
  try {
    await sql`select 1`
  } catch (err) {
    await sql.end({ timeout: 1 }).catch(() => {})
    throw err
  } finally {
    // Node reports an unhandled rejection once the tick that made it ends: wait that out before letting go.
    await new Promise((resolve) => setImmediate(resolve))
    process.off('unhandledRejection', letGo)
  }
  sql.options.fetch_types = false
  return sql
}

/**
 * Runs the `.sql` files in `dir` that haven't run yet, in name order, all in
 * one transaction. An advisory lock keeps two booting instances from racing.
 * The role's `transaction_timeout` (WAV-316: it ends a transaction left open
 * for good) is lifted for this one, which may rightly take longer; Postgres
 * before 17 has no such setting, so it's only set from 17 on.
 */
export const migrate = async (sql: Sql, dir: URL) => {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()
  await sql.begin(async (tx) => {
    const [pg] = await tx<{ v: number }[]>`select current_setting('server_version_num')::int as v`
    if ((pg?.v ?? 0) >= 170000) await tx`set local transaction_timeout = 0`
    await tx`select pg_advisory_xact_lock(7428)`
    await tx`create table if not exists migrations (name text primary key, ran_at timestamptz not null default now())`
    const done = new Set((await tx<{ name: string }[]>`select name from migrations`).map((r) => r.name))
    for (const file of files.filter((f) => !done.has(f))) {
      await tx.unsafe(await readFile(new URL(file, dir), 'utf8'))
      await tx`insert into migrations (name) values (${file})`
      console.log(`migrated ${file}`)
    }
  })
}

// `build` is a bigint, which the driver hands over as a string.
type SaveRow = { data: unknown; revision: number; build: string | number | null }

/** Stored rows go through `parseSaveData` too, so an older schema comes back current. */
const toStored = (row: SaveRow | undefined): Stored | null => (row ? { save: parseSaveData(row.data), revision: row.revision, build: row.build === null ? null : Number(row.build) } : null)

/** An account's runs by Pokémon, summed over the rows of both histories (solo by difficulty, co-op). */
const runsByStarter = (rows: readonly { starter: string; runs: number }[]) => {
  const sums = new Map<string, number>()
  for (const r of rows) sums.set(r.starter, (sums.get(r.starter) ?? 0) + r.runs)
  return Object.fromEntries(sums)
}

/** Saves of players, by Clerk user id. `now` is the clock a push's day reads (Natal's last community prize waits for its day). */
export const saveStore = (sql: Sql, now: () => Date = () => new Date()) => ({
  read: async (userId: string) => toStored((await sql<SaveRow[]>`select data, revision, build from saves where user_id = ${userId}`)[0]),

  /**
   * Each account's captured legends in its stored save (`isCaptured`, the
   * solo rules: events, paths and Ultra Beasts included), by user id, for a
   * co-op room's Legend mode (`POST /looks`). Reads only the save's version
   * and `legends`, through `parseSaveData` like any stored save; an account
   * without a save is left out.
   */
  capturedLegends: async (userIds: readonly string[]): Promise<Map<string, LegendId[]>> => {
    if (userIds.length === 0) return new Map()
    const rows = await sql<{ user_id: string; version: unknown; legends: unknown }[]>`
      select user_id, data->'version' as version, data->'legends' as legends from saves where user_id = any(${[...userIds]}::text[])`
    return new Map(
      rows.map((r) => {
        const { legends } = parseSaveData({ version: r.version, legends: r.legends })
        return [r.user_id, LEGEND_IDS.filter((id) => isCaptured(legends, id))] as const
      }),
    )
  },

  /**
   * Applies a push (`applyPush`) and returns what was stored. Locking the
   * player's row makes pushes from two devices take turns. The player's ranked
   * wins (not failed by their check) add their clears, so wins from before
   * clears were tracked, or from a device that lost its save, still count.
   * Its finished runs of `MASTERY.minTime` or more, solo and co-op, raise the mastery's
   * counts the same way (`raiseMastery`): never lowered, never added to what the
   * device counted. The milestones they bring are paid by the device that takes
   * the answer (`settleMastery`), never here.
   * Gift-only rewards stay only if the player's gifts brought them (`keepGiven`):
   * an edited save can't give itself the Supporter title or a ribbon. The
   * game's own gifts it applied and earned (`gameGiftsApplied`: the candy jar's, the
   * loyalty card's, the Tycoon's) count as given, and a Festival da Praça's
   * only as far as the pot this API sums reached them (`festivalTotals`), as Natal 2026's Meta da comunidade's
   * only as far as the presents it keeps counted (`presentGoalKept`). A gem shop look an opened gift brings
   * (`giftedLooks`) is owned by the account from this push on. After a
   * reset (`users.save_reset_revision`), devices that haven't seen it get the reset save back.
   */
  push: (userId: string, push: Push) =>
    sql.begin(async (tx) => {
      const [user] = await tx<{ reset: number | null }[]>`
        insert into users (id) values (${userId}) on conflict (id) do update set seen_at = now() returning save_reset_revision as reset`
      const stored = toStored((await tx<SaveRow[]>`select data, revision, build from saves where user_id = ${userId} for update`)[0])
      const applied = applyPush(stored, push, user?.reset ?? null)
      const solo = await tx<{ starter: string; difficulty: string; won: boolean; runs: number }[]>`
        select starter, difficulty, bool_or(outcome = 'victory') as won, (count(*) filter (where survived >= ${MASTERY.minTime}))::int as runs from runs
        where user_id = ${userId} and starter is not null and difficulty is not null and outcome is not null and verified is not false
        group by starter, difficulty`
      const team = await tx<{ starter: string; runs: number }[]>`
        select m.starter, count(*)::int as runs from coop_run_members m join coop_runs r on r.id = m.run_id
        where m.user_id = ${userId} and not m."left" and r.survived >= ${MASTERY.minTime}
        group by m.starter`
      const raised = { ...applied.save, clears: mergeClears(applied.save.clears, wonClears(solo.filter((r) => r.won))), mastery: raiseMastery(applied.save.mastery, runsByStarter([...solo, ...team])) }
      const gifts = await tx<{ id: string; payload: unknown }[]>`select id, payload from gifts where user_id = ${userId}`
      const given = gifts.flatMap((g) => {
        const content = parseGiftContent(g.payload)
        return content ? [{ id: g.id, content }] : []
      })
      // Only a save that opened a festival gift pays for the sums.
      const festival = applied.save.gifts.some(isFestivalGift) ? await festivalTotals(tx, userId) : undefined
      // Natal 2026's Meta da comunidade: its gifts stay only as far as the sum this API keeps reached them, the last one by this clock.
      const christmasGoal = applied.save.gifts.some(isGoalGift) ? await presentGoalKept(tx, now()) : null
      const vouched = [...given, ...gameGiftsApplied(raised, festival, christmasGoal)]
      const next = { ...applied, save: keepGiven(raised, vouched) }
      // The looks its opened gifts bring join the account's wardrobe (the gem shop's, not the save's).
      const looks = giftedLooks(next.save.gifts, vouched)
      if (looks.length > 0) await tx`
        insert into cosmetics_owned (user_id, cosmetic, source) select ${userId}, c, 'gift' from unnest(${looks}::text[]) as c
        on conflict do nothing`
      await tx`
        insert into saves (user_id, version, revision, data, build)
        values (${userId}, ${next.save.version}, ${next.revision}, ${tx.json(next.save)}, ${next.build})
        on conflict (user_id) do update
        set version = excluded.version, revision = excluded.revision, data = excluded.data, build = excluded.build, updated_at = now()`
      return next
    }),
})

export type SaveStore = ReturnType<typeof saveStore>
