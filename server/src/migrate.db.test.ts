import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * `migrate` under a short `transaction_timeout` (WAV-316: the limit that ends
 * a transaction left open for good) against a real Postgres: the same
 * throwaway server as `arena.db.test.ts` (`ARENA_TEST_DATABASE_URL`), a
 * database of its own whose default is the short limit. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

/** The test database's default limit, and how long the slow migration and transaction take: past it. */
const LIMIT_MS = 1000
const SLOW_S = 2

describe.skipIf(!url)('migrate under a transaction_timeout (Postgres)', () => {
  let sql: Sql
  let db: string
  let dir: string
  let version = 0

  beforeAll(async () => {
    const { connect } = await import('./db')
    db = await ownTestDatabase(url!, 'migrate_limit')
    const admin = connect(db, 1)
    const [row] = await admin<{ v: number }[]>`select current_setting('server_version_num')::int as v`
    version = row?.v ?? 0
    if (version >= 170000) await admin.unsafe(`alter database "${new URL(db).pathname.slice(1)}" set transaction_timeout = '${LIMIT_MS}ms'`)
    await admin.end()
    // A session takes the database's default as it connects.
    sql = connect(db, 2)
    dir = await mkdtemp(join(tmpdir(), 'migrate-limit-'))
    await writeFile(join(dir, '001_slow.sql'), `select pg_sleep(${SLOW_S}); create table slow_done (id int);`)
  })

  afterAll(async () => {
    await sql?.end({ timeout: 1 })
    if (dir) await rm(dir, { recursive: true, force: true })
  })

  it('runs a migration longer than the limit to its end', async () => {
    await (await import('./db')).migrate(sql, pathToFileURL(`${dir}/`))
    const [ran] = await sql<{ n: number }[]>`select count(*)::int as n from migrations where name = '001_slow.sql'`
    expect(ran?.n).toBe(1)
    expect(await sql`select 1 from slow_done`).toHaveLength(0)
  })

  it('still ends any other transaction past the limit', async () => {
    if (version < 170000) return
    // A pool of its own, and the transaction in one simple query: the server ends this connection, and postgres.js 3.4.9
    // throws out of a timer when a transaction's own commands (`sql.begin`'s rollback) go to a closed one.
    const { connect } = await import('./db')
    const own = connect(db, 1)
    const slow = own.unsafe(`begin; select pg_sleep(${SLOW_S}); commit`)
    await expect(slow).rejects.toThrow(/transaction timeout|terminat|closed/i)
    await own.end({ timeout: 0 }).catch(() => {})
  })
})
