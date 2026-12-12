import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { WINTER_BOSSES } from '../../src/data/christmas'
import { blizzardGiftId } from '../../src/game/blizzardHunt'
import { NO_CHRISTMAS } from '../../src/game/christmasSave'
import { EMPTY_SAVE, parseSaveData } from '../../src/game/meta'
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

  it("vouches for the blizzard hunt's second lap from the save: its title is owned and its sky kept only with the ten beaten in Nightmare runs", async () => {
    const { saveStore } = await import('./db')
    const store = saveStore(sql)
    await sql`insert into users (id) values ('u')`
    const ids = [blizzardGiftId(0, 'nightmare'), blizzardGiftId(1, 'nightmare')]
    const sky = { ...EMPTY_SAVE.style, owned: { ...EMPTY_SAVE.style.owned, background: [...EMPTY_SAVE.style.owned.background, 'blizzardNight' as const] } }
    const lapped = (nightmare: number) => ({ ...EMPTY_SAVE, christmas: { ...NO_CHRISTMAS, hunted: [...WINTER_BOSSES], huntedNightmare: WINTER_BOSSES.slice(0, nightmare) }, gifts: ids, style: sky })
    // One short of the lap: the gifts it claims bring nothing.
    const early = await store.push('u', { save: lapped(9), base: null, build: null })
    expect(early.save.style.owned.background).not.toContain('blizzardNight')
    expect(await owned()).toEqual([])
    // The ten: the sky stays and the title joins the wardrobe.
    const done = await store.push('u', { save: lapped(10), base: early.revision, build: 2 })
    expect(done.save.style.owned.background).toContain('blizzardNight')
    expect(await owned()).toEqual([{ cosmetic: 'blizzardTerrorTitle', source: 'gift' }])
    // A client from before the lap (an older build) pushes a save without the field, on top of the latest revision: its push merges
    // (`olderBuild`), so what the account holds stays.
    const { huntedNightmare: _dropped, ...before } = lapped(10).christmas
    const wire = parseSaveData(JSON.parse(JSON.stringify({ ...lapped(10), christmas: before })))
    expect(wire.christmas.huntedNightmare).toEqual([])
    const stale = await store.push('u', { save: wire, base: done.revision, build: 1 })
    expect(stale.save.christmas.huntedNightmare).toEqual(WINTER_BOSSES)
    expect(stale.save.style.owned.background).toContain('blizzardNight')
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
