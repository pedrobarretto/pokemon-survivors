import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { CHALET_BOXES, CHALET_PRIZES, GOLDEN_BOX } from '../../src/data/chaletGifts'
import { chaletStore } from './christmasGifts'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * Natal 2026's Chalé do Delibird against a real Postgres: the same throwaway
 * database as `arena.db.test.ts` (`ARENA_TEST_DATABASE_URL`, wiped). Skipped
 * without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

/** Noon in Brasília on a day. */
const noon = (day: string) => new Date(`${day}T15:00:00Z`)

describe.skipIf(!url)("Natal 2026's chalet (Postgres)", () => {
  let sql: Sql
  let clock = noon('2026-12-12')
  const deeds: string[] = []
  let chalet: ReturnType<typeof chaletStore>

  const user = (id: string) => sql`insert into users (id, handle, name) values (${id}, ${id}, ${id})`
  const gifts = (id: string) => sql<{ kind: string; payload: unknown; reason: unknown; key: string }[]>`select kind, payload, reason, key from gifts where user_id = ${id} order by key`

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'natal_chalet'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    chalet = chaletStore(sql, { now: () => clock, deed: async (_tx, userId, deed) => void deeds.push(`${userId}:${deed}`) })
  })

  beforeEach(async () => {
    await sql`truncate christmas_gifts, gem_ledger, gifts, users cascade`
    deeds.length = 0
    clock = noon('2026-12-12')
  })

  afterAll(async () => {
    await sql?.end()
  })

  it("opens the box picked and sends what's inside as a gift that lands once", async () => {
    await user('ash')
    const got = await chalet.open('ash', 'b02')
    if (!got.ok) throw new Error(got.error)
    expect(got.state).toMatchObject({ day: '2026-12-12', opened: [{ box: 'b02', day: '2026-12-12' }] })
    expect(got.gift?.content).toEqual(CHALET_PRIZES.b02.prize.kind === 'gift' ? CHALET_PRIZES.b02.prize.content : null)
    expect(got.gift?.reason).toEqual({ kind: 'chalet' })
    expect(got.gems).toBeNull()
    expect(await gifts('ash')).toEqual([{ kind: 'bag', payload: got.gift?.content, reason: { kind: 'chalet' }, key: 'chalet:b02' }])
    expect(deeds).toEqual(['ash:natal:gift'])
    expect((await chalet.state('ash')).opened).toEqual([{ box: 'b02', day: '2026-12-12' }])
  })

  it('refuses a second box on the same day, the same box again, and opens another the next day', async () => {
    await user('ash')
    expect((await chalet.open('ash', 'b01')).ok).toBe(true)
    expect(await chalet.open('ash', 'b03')).toEqual({ ok: false, error: 'today' })
    clock = noon('2026-12-13')
    expect(await chalet.open('ash', 'b01')).toEqual({ ok: false, error: 'opened' })
    expect((await chalet.open('ash', 'b03')).ok).toBe(true)
    expect((await gifts('ash')).map((g) => g.key)).toEqual(['chalet:b01', 'chalet:b03'])
  })

  it("goes by Brasília's day on its own clock: the day turns at 03:00 UTC", async () => {
    await user('ash')
    clock = new Date('2026-12-13T02:59:00Z')
    expect((await chalet.open('ash', 'b01')).ok).toBe(true)
    expect((await chalet.state('ash')).day).toBe('2026-12-12')
    clock = new Date('2026-12-13T03:01:00Z')
    expect((await chalet.open('ash', 'b02')).ok).toBe(true)
    expect((await chalet.state('ash')).opened.map((o) => o.day)).toEqual(['2026-12-12', '2026-12-13'])
  })

  it('opens nothing before the opening day nor after the grace', async () => {
    await user('ash')
    clock = noon('2026-12-11')
    expect(await chalet.open('ash', 'b01')).toEqual({ ok: false, error: 'closed' })
    clock = noon('2027-01-05')
    expect(await chalet.open('ash', 'b01')).toEqual({ ok: false, error: 'closed' })
    expect(await gifts('ash')).toEqual([])
    expect(deeds).toEqual([])
  })

  it('keeps the golden present for Christmas Day, free of the daily turn', async () => {
    await user('ash')
    clock = noon('2026-12-24')
    expect(await chalet.open('ash', GOLDEN_BOX)).toEqual({ ok: false, error: 'locked' })
    clock = noon('2026-12-25')
    expect((await chalet.open('ash', 'b05')).ok).toBe(true)
    expect((await chalet.open('ash', GOLDEN_BOX)).ok).toBe(true)
    expect(await chalet.open('ash', GOLDEN_BOX)).toEqual({ ok: false, error: 'opened' })
    expect(deeds).toEqual(['ash:natal:gift', 'ash:natal:golden'])
  })

  it('opens the boxes left over one a day through the grace', async () => {
    await user('ash')
    clock = noon('2026-12-30')
    expect((await chalet.open('ash', 'b01')).ok).toBe(true)
    expect(await chalet.open('ash', 'b02')).toEqual({ ok: false, error: 'today' })
    clock = noon('2027-01-04')
    expect((await chalet.open('ash', 'b02')).ok).toBe(true)
  })

  it('credits the gems of the box that holds them to the ledger, once', async () => {
    await user('ash')
    const box = CHALET_BOXES.find((b) => CHALET_PRIZES[b].prize.kind === 'gems')!
    const prize = CHALET_PRIZES[box].prize
    const got = await chalet.open('ash', box)
    if (!got.ok || prize.kind !== 'gems') throw new Error('no gems')
    expect(got.gift).toBeNull()
    expect(got.gems).toEqual({ earned: prize.amount, balance: prize.amount })
    const [u] = await sql<{ gems: number }[]>`select gems from users where id = 'ash'`
    expect(u?.gems).toBe(prize.amount)
    expect(await sql`select reason, amount from gem_ledger where user_id = 'ash'`).toEqual([{ reason: 'grant', amount: prize.amount }])
  })

  it('takes two calls at once in turn: one box a day, whatever the race', async () => {
    await user('ash')
    const got = await Promise.all([chalet.open('ash', 'b01'), chalet.open('ash', 'b02'), chalet.open('ash', 'b03')])
    expect(got.filter((g) => g.ok)).toHaveLength(1)
    expect(await gifts('ash')).toHaveLength(1)
  })

  it("opens a brand-new account's first present before anything else made its row", async () => {
    expect((await chalet.open('newcomer', 'b04')).ok).toBe(true)
    expect((await gifts('newcomer')).map((g) => g.key)).toEqual(['chalet:b04'])
  })

  it('keeps every account to its own boxes', async () => {
    await user('ash')
    await user('misty')
    expect((await chalet.open('ash', 'b01')).ok).toBe(true)
    expect((await chalet.open('misty', 'b01')).ok).toBe(true)
    expect((await chalet.state('misty')).opened).toHaveLength(1)
  })
})
