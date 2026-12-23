import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Sql } from './db'
import { creditPlay, creditRun, grantCosmetic, vouchedLooks } from './gems'
import { textArray } from './pgArray'
import { ownTestDatabase } from './testDatabase'

/**
 * The gems' lists of accounts (`any(…::text[])`) on a connection that never
 * learned the array types: postgres.js fetches them as each connection opens
 * (`fetch_types`), and when that fetch fails the connection carries on without
 * them, sending a JS array as plain text (`['u_a']` goes out as `u_a`), which
 * Postgres refuses as a "malformed array literal". A pool with `fetch_types`
 * off stands in for it. Same throwaway server as `gems.db.test.ts`
 * (`GEMS_TEST_DATABASE_URL`); skipped without it.
 */
const url = process.env.GEMS_TEST_DATABASE_URL

describe.skipIf(!url)('gem lists without the array types (Postgres)', () => {
  let sql: Sql
  let untyped: Sql

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    const { default: postgres } = await import('postgres')
    const db = await ownTestDatabase(url!, 'gems_arrays')
    sql = connect(db, 2)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    untyped = postgres(db, { max: 1, prepare: false, fetch_types: false, onnotice: () => {} })
    await sql`insert into users (id) values ('u_a'), ('u_b')`
    await grantCosmetic(sql, 'u_a', 'crown')
    await sql`update users set arena_look = ${sql.json({ head: 'crown' })} where id = 'u_a'`
  })

  afterAll(async () => {
    await untyped?.end()
    await sql?.end()
  })

  it('reads the vouched looks of one account and of several', async () => {
    expect(Object.fromEntries(await vouchedLooks(untyped, ['u_a']))).toEqual({ u_a: { head: 'crown' } })
    expect(Object.fromEntries(await vouchedLooks(untyped, ['u_a', 'u_b']))).toEqual({ u_a: { head: 'crown' }, u_b: {} })
  })

  it('credits the run and play gems', async () => {
    const run = await untyped.begin((tx) => creditRun(tx, ['u_a'], '2026-12-19'))
    expect(run.get('u_a')?.earned).toBeGreaterThan(0)
    await untyped.begin((tx) => creditPlay(tx, [{ userId: 'u_a', won: true }, { userId: 'u_b', won: false }], 'ARR1', 1, '2026-12-19'))
    const played = await sql<{ user_id: string }[]>`select user_id from gem_ledger where reason = 'play' order by user_id`
    expect(played.map((r) => r.user_id)).toEqual(['u_a', 'u_b'])
  })

  it('reads back any text as it went in, typed or not', async () => {
    const odd = ['plain', 'with,comma', 'with "quotes"', 'back\\slash', '{braces}', ' spaced ', 'NULL', '']
    for (const q of [sql, untyped]) {
      const rows = await q<{ x: string }[]>`select unnest(${textArray(odd)}::text[]) as x`
      expect(rows.map((r) => r.x)).toEqual(odd)
      expect(await q`select 1 where 'x' = any(${textArray([])}::text[])`).toHaveLength(0)
    }
  })
})
