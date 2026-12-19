import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * `openPool` (WAV-316) against a real Postgres: the same throwaway server as
 * `arena.db.test.ts` (`ARENA_TEST_DATABASE_URL`), a database of its own whose
 * statements time out at `TIMEOUT_MS`. postgres.js's type lookup is made to
 * fail by holding a lock on `pg_type` (this database's own catalog) for longer
 * than that, as a cancel handed over by the pooler does in production.
 * vitest's own listeners for unhandled rejections are set aside meanwhile, as
 * the API has none (posthog-node adds none in Node's default mode): one that
 * reaches no listener becomes an uncaught exception, which ends the process
 * there and fails the run here. Skipped without the server.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const TIMEOUT_MS = 300
const LOCK_MS = 900

describe.skipIf(!url)('openPool (Postgres)', () => {
  let db: string
  let admin: Sql
  let pools: Sql[] = []
  let lost: unknown[] = []
  let theirs: NodeJS.UnhandledRejectionListener[] = []
  const count = (err: unknown) => void lost.push(err)

  /**
   * Locks `pg_type` and holds it for `LOCK_MS`: every lookup and statement
   * parse in the database waits on it, and times out. Resolves once it's held,
   * with the transaction that releases it.
   */
  const lockTypes = () =>
    new Promise<{ released: Promise<unknown> }>((locked, failed) => {
      const released = admin.begin(async (tx) => {
        await tx`set local statement_timeout = 0`
        await tx`lock table pg_catalog.pg_type in access exclusive mode`
        locked({ released })
        await new Promise((resolve) => setTimeout(resolve, LOCK_MS))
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
  })

  it('opens connections later without looking the types up again, so a failure there loses nothing', async () => {
    const sql = await open(3)
    process.on('unhandledRejection', count)
    const { released } = await lockTypes()
    // Three transactions at once each hold a connection: the pool opens the other two now, while a lookup would time out.
    await Promise.allSettled([1, 2, 3].map((n) => sql.begin((tx) => tx`select ${n}`)))
    await released
    await new Promise((resolve) => setImmediate(resolve))
    expect(lost).toEqual([])
  })

  it('lets a failed lookup at boot go instead of ending the process, and the next try sends and reads lists', async () => {
    const { openPool } = await import('./db')
    const { released } = await lockTypes()
    await expect(openPool(db, 2)).rejects.toThrow(/statement timeout/)
    await released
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
