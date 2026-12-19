import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * `openPool` (WAV-316) against a real Postgres: the same throwaway server as
 * `arena.db.test.ts` (`ARENA_TEST_DATABASE_URL`), a database of its own whose
 * statements time out at `TIMEOUT_MS`. postgres.js's type lookup is made to
 * fail by holding a lock on `pg_type` (this database's own catalog), as a
 * cancel handed over by the pooler does in production. The lock is let go on
 * events, never on a clock: only once the sessions under test were seen past
 * their startup and waiting on it (a session whose startup has to rebuild the
 * catalog cache waits there instead, beyond `statement_timeout`'s reach, and
 * would only run its lookup once the lock is gone), and once what they ran has
 * settled. vitest's own listeners for unhandled rejections are set aside
 * meanwhile, as the API has none (posthog-node adds none in Node's default
 * mode): one that reaches no listener becomes an uncaught exception, which ends
 * the process there and fails the run here. Skipped without the server.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const TIMEOUT_MS = 300
/** How long any wait here may take before the test gives up on it. */
const LIMIT_MS = 10_000

describe.skipIf(!url)('openPool (Postgres)', () => {
  let db: string
  let admin: Sql
  /** A session on the server's own database, which the lock never reaches. */
  let watcher: Sql
  let pools: Sql[] = []
  let lost: unknown[] = []
  let theirs: NodeJS.UnhandledRejectionListener[] = []
  const count = (err: unknown) => void lost.push(err)

  /** Polls `check` until it holds, failing the test after `LIMIT_MS`. */
  const until = async (what: string, check: () => Promise<boolean>) => {
    const end = Date.now() + LIMIT_MS
    while (!(await check())) {
      if (Date.now() > end) throw new Error(`gave up waiting: ${what}`)
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
  }

  /**
   * Starts a session in the test database and ends it, so the catalog cache it
   * rebuilds if missing is there before the lock (a startup that must rebuild
   * it would wait on the lock).
   */
  const warm = async () => {
    const { connect } = await import('./db')
    const once = connect(db, 1)
    await once`select 1`
    await once.end()
  }

  /** The test database's sessions other than `but`, past their startup, with what they wait on and run. */
  const sessions = (but: number) =>
    watcher<{ pid: number; waiting: boolean; query: string }[]>`
      select pid, wait_event_type = 'Lock' as waiting, query from pg_stat_activity
      where datname = ${new URL(db).pathname.slice(1)} and pid <> ${but} and state is not null and state <> 'starting'`

  /**
   * Locks `pg_type` until `release` is called (or `LIMIT_MS` passes): every
   * lookup and statement parse in the database waits on it, and times out.
   * Resolves once it's held, with the locking session's pid.
   */
  const lockTypes = () =>
    new Promise<{ pid: number; release: () => Promise<unknown> }>((locked, failed) => {
      let letGo = () => {}
      const free = new Promise<void>((resolve) => {
        letGo = resolve
        setTimeout(resolve, LIMIT_MS)
      })
      const released = admin.begin(async (tx) => {
        await tx`set local statement_timeout = 0`
        await tx`lock table pg_catalog.pg_type in access exclusive mode`
        const [me] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        locked({ pid: me?.pid ?? 0, release: () => (letGo(), released) })
        await free
      })
      released.catch(failed)
    })

  const open = async (max: number) => {
    const { openPool } = await import('./db')
    const sql = await openPool(db, max)
    pools.push(sql)
    return sql
  }

  /** A list each way: sent as a parameter, read back as a column. */
  const lists = (sql: Sql) => sql<{ a: number[]; b: string[] }[]>`select ${[1, 2]}::int[] as a, ${['x', 'y']}::text[] as b`.then((r) => r[0])

  beforeAll(async () => {
    const { connect } = await import('./db')
    db = await ownTestDatabase(url!, 'open_pool')
    admin = connect(db, 1)
    await admin.unsafe(`alter database "${new URL(db).pathname.slice(1)}" set statement_timeout = '${TIMEOUT_MS}ms'`)
    await admin.end()
    admin = connect(db, 1)
    watcher = connect(url!, 1)
  })

  beforeEach(() => {
    lost = []
    theirs = process.listeners('unhandledRejection')
    process.removeAllListeners('unhandledRejection')
  })

  afterEach(async () => {
    process.off('unhandledRejection', count)
    for (const l of theirs) process.on('unhandledRejection', l)
    await Promise.all(pools.map((p) => p.end({ timeout: 1 })))
    pools = []
  })

  afterAll(async () => {
    await admin?.end({ timeout: 1 })
    await watcher?.end({ timeout: 1 })
  })

  it('opens connections later without looking the types up again, so a failure there loses nothing', async () => {
    const sql = await open(3)
    process.on('unhandledRejection', count)
    await warm()
    const { pid, release } = await lockTypes()
    const before = (await sessions(pid)).length
    // Three transactions at once each hold a connection: the pool opens the other two now, under the lock.
    const settled = Promise.allSettled([1, 2, 3].map((n) => sql.begin((tx) => tx`select ${n}`)))
    await until('two new connections past their startup under the lock', async () => (await sessions(pid)).length >= before + 2)
    await settled
    await release()
    await new Promise((resolve) => setImmediate(resolve))
    expect(lost).toEqual([])
  })

  it('lets a failed lookup at boot go instead of ending the process, and the next try sends and reads lists', async () => {
    const { openPool } = await import('./db')
    await warm()
    const { pid, release } = await lockTypes()
    const opening = openPool(db, 2)
    opening.catch(() => {})
    await until('the type lookup waiting on the lock', async () => (await sessions(pid)).some((s) => s.waiting && s.query.includes('b.typarray')))
    await expect(opening).rejects.toThrow(/statement timeout/)
    await release()
    const sql = await open(2)
    expect(sql.options.fetch_types).toBe(false)
    expect(await lists(sql)).toEqual({ a: [1, 2], b: ['x', 'y'] })
  })

  it('sends and reads lists on every connection opened after the lookup', async () => {
    const sql = await open(4)
    // Four transactions at once: each holds a connection of its own.
    const rows = await Promise.all(
      Array.from({ length: 4 }, () => sql.begin((tx) => tx<{ a: number[]; b: string[] }[]>`select ${[1, 2]}::int[] as a, ${['x', 'y']}::text[] as b`.then((r) => r[0]))),
    )
    expect(rows).toEqual(Array.from({ length: 4 }, () => ({ a: [1, 2], b: ['x', 'y'] })))
  })
})
