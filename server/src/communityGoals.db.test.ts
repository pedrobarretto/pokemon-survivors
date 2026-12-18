import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { XMAS_ECONOMY } from '../../src/data/christmasEconomy'
import { HALLOWEEN } from '../../src/data/halloween'
import { goalGiftId } from '../../src/game/christmasGoal'
import { sackGiftId } from '../../src/game/christmasSack'
import { NO_CHRISTMAS } from '../../src/game/christmasSave'
import { EMPTY_SAVE, type Save } from '../../src/game/meta'
import { candyGoalStore } from './candyGoal'
import { presentGoalKept, presentGoalStore } from './communityGoals'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * Natal 2026's Meta da comunidade and Delibird's stall against a real
 * Postgres: the same throwaway database as `arena.db.test.ts`
 * (`ARENA_TEST_DATABASE_URL`, wiped). Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const { stages, cap } = XMAS_ECONOMY.goal

/** Noon in Brasília on a day. */
const noon = (day: string) => new Date(`${day}T15:00:00Z`)
const TEASER = noon('2026-12-10')
const OPEN = noon('2026-12-14')
const NIGHT = noon('2026-12-25')
const OVER = noon('2027-01-06')

describe.skipIf(!url)("Natal 2026's community goal (Postgres)", () => {
  let sql: Sql
  let dbUrl: string

  /** An account whose stored save earned `presents` (any JSON value: a save may be malformed). */
  const account = async (id: string, presents: unknown, banned = false) => {
    await sql`insert into users (id, handle, name, banned_at) values (${id}, ${id}, ${id}, ${banned ? new Date() : null})`
    await sql`insert into saves (user_id, version, revision, data) values (${id}, ${EMPTY_SAVE.version}, 1, ${sql.json({ ...EMPTY_SAVE, christmas: { ...NO_CHRISTMAS, presents } } as never)})`
  }

  const frame = (save: Save) => save.style.owned.frame.includes('christmas')
  const withFrame = (gifts: string[], presents = 0): Save => ({
    ...EMPTY_SAVE,
    gifts,
    christmas: { ...NO_CHRISTMAS, presents },
    style: { ...EMPTY_SAVE.style, owned: { ...EMPTY_SAVE.style.owned, frame: [...EMPTY_SAVE.style.owned.frame, 'christmas'] } },
  })

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    dbUrl = await ownTestDatabase(url!, 'natal_goal')
    sql = connect(dbUrl, 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
  })

  beforeEach(async () => {
    await sql`truncate community_goals, community_goal_stages, furniture_owned, furniture_buys, cosmetics_owned, gifts, saves, users cascade`
  })

  afterAll(async () => {
    await sql?.end()
  })

  it('sums every account up to the cap, leaves banned players out and never reads a malformed count', async () => {
    await account('a', 1_200)
    await account('whale', cap * 3)
    await account('cheat', 999_999, true)
    await account('odd', 'lots')
    const goal = await presentGoalStore(sql, () => OPEN).status()
    expect(goal).toEqual({ presents: 1_200 + cap, day: '2026-12-14', reached: [null, null, null, null, null] })
  })

  it('keeps the highest sum and the day each stage fell, so a stage never falls back', async () => {
    let now = OPEN
    await account('a', cap)
    // Enough capped accounts to pass the first stage.
    const crowd = Math.ceil(stages[0]! / cap)
    for (let i = 0; i < crowd; i++) await account(`p${i}`, cap)
    const first = await presentGoalStore(sql, () => now).status()
    expect(first.presents).toBe((crowd + 1) * cap)
    expect(first.reached).toEqual(['2026-12-14', null, null, null, null])
    // A wave of bans lowers the live sum: the stored one stands, with its day.
    await sql`update users set banned_at = now() where id like 'p%'`
    now = noon('2026-12-16')
    const later = await presentGoalStore(sql, () => now).status()
    expect(later.presents).toBe(first.presents)
    expect(later.reached).toEqual(['2026-12-14', null, null, null, null])
    expect(await presentGoalKept(sql, now)).toEqual({ presents: first.presents, day: '2026-12-16' })
  })

  it('counts nothing before the opening day, and answers the stored sum after the grace', async () => {
    await account('early', 5_000)
    expect((await presentGoalStore(sql, () => TEASER).status()).presents).toBe(0)
    expect(await sql`select 1 from community_goals`).toHaveLength(0)
    expect((await presentGoalStore(sql, () => OPEN).status()).presents).toBe(5_000)
    await sql`update saves set data = jsonb_set(data, '{christmas,presents}', '90000') where user_id = 'early'`
    expect(await presentGoalStore(sql, () => OVER).status()).toMatchObject({ presents: 5_000, day: '2027-01-06' })
  })

  it('sums each goal once for 50 asks at once (WAV-316)', async () => {
    await account('a', 1_200)
    let sums = 0
    // The API's pool (`connect`), seeing every query it sends.
    // Imported here, like `./db` above: the root's install (CI's check) has no `postgres`, and this file is skipped there.
    const { default: postgres } = await import('postgres')
    const pool = postgres(dbUrl, { max: 10, prepare: false, onnotice: () => {}, debug: (_c, query) => void (query.includes('sum(least(') && sums++) })
    try {
      const presents = presentGoalStore(pool, () => OPEN)
      const goals = await Promise.all(Array.from({ length: 50 }, () => presents.status()))
      expect(goals.every((g) => g.presents === 1_200)).toBe(true)
      expect(sums).toBe(1)
      sums = 0
      const candies = candyGoalStore(pool)
      await Promise.all(Array.from({ length: 50 }, () => candies.status()))
      expect(sums).toBe(1)
    } finally {
      await pool.end()
    }
  })

  it('leaves the Noite das Bruxas’ sum as it was', async () => {
    await sql`insert into users (id) values ('h1'), ('h2')`
    for (const [id, candies] of [['h1', 300], ['h2', HALLOWEEN.community.cap + 50]] as const)
      await sql`insert into saves (user_id, version, revision, data) values (${id}, ${EMPTY_SAVE.version}, 1, ${sql.json({ ...EMPTY_SAVE, halloween: { candies, spent: 0, hunted: [] } } as never)})`
    expect(await candyGoalStore(sql).status()).toEqual({ candies: 300 + HALLOWEEN.community.cap, goal: HALLOWEEN.community.goal, reached: false })
  })

  it('keeps a stage’s gift on a push only as far as the stored sum reached it, the last one by the API’s day', async () => {
    const { saveStore } = await import('./db')
    await sql`insert into users (id) values ('u')`
    const pushed = (gifts: string[], now: Date) => saveStore(sql, () => now).push('u', { save: withFrame(gifts), base: null, build: null })
    // Nothing stored yet: a save that gave itself the frame loses it.
    expect(frame((await pushed([goalGiftId(1)], OPEN)).save)).toBe(false)
    await sql`insert into community_goals (goal, total) values ('natal2026', ${stages[1]! - 1})`
    expect(frame((await pushed([goalGiftId(1)], OPEN)).save)).toBe(false)
    await sql`update community_goals set total = ${stages[1]!}`
    expect(frame((await pushed([goalGiftId(1)], OPEN)).save)).toBe(true)
    // Opened on two devices: the id is one, so it lands once and both pushes keep it.
    const again = await pushed([goalGiftId(1)], OPEN)
    expect(again.save.gifts.filter((id) => id === goalGiftId(1))).toHaveLength(1)
    expect(frame(again.save)).toBe(true)
  })

  it('owns the sack’s looks once the stored presents earned them and the gift was opened', async () => {
    const { saveStore } = await import('./db')
    await sql`insert into users (id) values ('u')`
    const store = saveStore(sql, () => OPEN)
    const owned = () => sql<{ cosmetic: string }[]>`select cosmetic from cosmetics_owned where user_id = 'u' order by cosmetic`
    const hat = sackGiftId(0, 0)
    const title = sackGiftId(2, 0)
    // Opened without the presents (an edited save): nothing.
    await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat, title], christmas: { ...NO_CHRISTMAS, presents: 10 } }, base: null, build: null })
    expect(await owned()).toEqual([])
    // 60 presents earn the hat, not yet the title; a second device pushing the same gift changes nothing.
    await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat, title], christmas: { ...NO_CHRISTMAS, presents: 60 } }, base: null, build: null })
    await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat], christmas: { ...NO_CHRISTMAS, presents: 60 } }, base: null, build: null })
    expect(await owned()).toEqual([{ cosmetic: 'elfHat' }])
    await store.push('u', { save: { ...EMPTY_SAVE, gifts: [hat, title], christmas: { ...NO_CHRISTMAS, presents: 400 } }, base: null, build: null })
    expect(await owned()).toEqual([{ cosmetic: 'elfHat' }, { cosmetic: 'helperTitle' }])
  })

  it('never vouches for the last stage’s gift before its day', async () => {
    await sql`insert into community_goals (goal, total) values ('natal2026', ${stages[4]!})`
    const { gameGiftsApplied } = await import('../../src/game/gameGifts')
    const save = withFrame([goalGiftId(4)])
    expect(gameGiftsApplied(save, undefined, await presentGoalKept(sql, OPEN)).map((g) => g.id)).toEqual([])
    expect(gameGiftsApplied(save, undefined, await presentGoalKept(sql, NIGHT)).map((g) => g.id)).toEqual([goalGiftId(4)])
  })

  it('sells the stall’s furniture for presents out of the stored save, once per ask', async () => {
    await account('buyer', 1_000)
    await account('guest', 1_000)
    await sql`update users set handle = null where id = 'guest'`
    const store = presentGoalStore(sql, () => OPEN)
    const piece = 'woodChair'
    expect(await store.buyFurniture('guest', piece, 300, 1)).toEqual({ ok: false, error: 'profile' })
    expect(await store.buyFurniture('nobody', piece, 300, 1)).toEqual({ ok: false, error: 'profile' })
    expect(await store.buyFurniture('buyer', piece, 300, 7)).toEqual({ ok: false, error: 'stale' })
    expect(await store.buyFurniture('buyer', piece, 1_001, 1)).toEqual({ ok: false, error: 'funds' })
    const bought = await store.buyFurniture('buyer', piece, 300, 1)
    if (!bought.ok) throw new Error(bought.error)
    expect([bought.revision, bought.count, bought.save.christmas.presents, bought.save.christmas.spent]).toEqual([2, 1, 1_000, 300])
    // The same ask again (a retry on the old revision) takes nothing more.
    expect(await store.buyFurniture('buyer', piece, 300, 1)).toEqual({ ok: false, error: 'stale' })
    const [row] = await sql<{ spent: number; revision: number }[]>`select (data->'christmas'->>'spent')::int as spent, revision from saves where user_id = 'buyer'`
    expect(row).toEqual({ spent: 300, revision: 2 })
    expect(await sql`select furniture, pay, price from furniture_buys where user_id = 'buyer'`).toEqual([{ furniture: piece, pay: 'presents', price: 300 }])
    // The stall is gone after the grace.
    expect(await presentGoalStore(sql, () => OVER).buyFurniture('buyer', piece, 300, 2)).toEqual({ ok: false, error: 'closed' })
  })
})
