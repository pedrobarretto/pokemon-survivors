import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { EMPTY_SAVE } from '../../src/game/meta'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * The gem shop looks that come as gifts (`cosmetic`, `giftedLooks`) against a
 * real Postgres: a push grants the account the looks of the gifts its save
 * opened, and nothing else. The throwaway database of
 * `ARENA_TEST_DATABASE_URL`, like the boards'. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

describe.skipIf(!url)('looks from gifts (Postgres)', () => {
  let sql: Sql

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'giftlooks'), 2)
    await migrate(sql, new URL('../migrations/', import.meta.url))
  })

  beforeEach(async () => {
    await sql`truncate cosmetics_owned, gifts, saves, users cascade`
  })

  afterAll(async () => {
    await sql?.end()
  })

  const owned = () => sql<{ cosmetic: string; source: string }[]>`select cosmetic, source from cosmetics_owned where user_id = 'u' order by cosmetic`

  const send = async (content: { kind: string; id?: string }) => {
    const [row] = await sql<{ id: string }[]>`insert into gifts (user_id, kind, payload) values ('u', ${content.kind}, ${sql.json(content)}) returning id`
    return row!.id
  }

  it('owns a look once its gift is opened, however often the save goes up', async () => {
    const { saveStore } = await import('./db')
    const store = saveStore(sql)
    await sql`insert into users (id) values ('u')`
    const hat = await send({ kind: 'cosmetic', id: 'elfHat' })
    const title = await send({ kind: 'cosmetic', id: 'helperTitle' })
    // Sent but not opened: nothing yet.
    const first = await store.push('u', { save: EMPTY_SAVE, base: null, build: null })
    expect(await owned()).toEqual([])
    // The hat's present opened; the title's still in the box.
    const second = await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat] }, base: first.revision, build: null })
    expect(await owned()).toEqual([{ cosmetic: 'elfHat', source: 'gift' }])
    await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat, title] }, base: second.revision, build: null })
    await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat, title] }, base: null, build: null })
    expect(await owned()).toEqual([
      { cosmetic: 'elfHat', source: 'gift' },
      { cosmetic: 'helperTitle', source: 'gift' },
    ])
  })

  it("grants nothing for an id no gift of the account's carries, or a look the catalog lacks", async () => {
    const { saveStore } = await import('./db')
    await sql`insert into users (id) values ('u'), ('other')`
    const unknown = await send({ kind: 'cosmetic', id: 'notInTheCatalog' })
    const [theirs] = await sql<{ id: string }[]>`insert into gifts (user_id, kind, payload) values ('other', 'cosmetic', ${sql.json({ kind: 'cosmetic', id: 'elfHat' })}) returning id`
    await saveStore(sql).push('u', { save: { ...EMPTY_SAVE, gifts: [unknown, theirs!.id, 'forged'] }, base: null, build: null })
    expect(await owned()).toEqual([])
  })

  it('keeps a look bought before its gift as bought', async () => {
    const { saveStore } = await import('./db')
    await sql`insert into users (id) values ('u')`
    await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('u', 'santaHat', 'buy')`
    const hat = await send({ kind: 'cosmetic', id: 'santaHat' })
    await saveStore(sql).push('u', { save: { ...EMPTY_SAVE, gifts: [hat] }, base: null, build: null })
    expect(await owned()).toEqual([{ cosmetic: 'santaHat', source: 'buy' }])
  })
})
