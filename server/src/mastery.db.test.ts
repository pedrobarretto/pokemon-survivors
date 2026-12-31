import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { applyGift } from '../../src/game/gifts'
import { MASTERY_GIFT, settleMastery } from '../../src/game/mastery'
import { EMPTY_SAVE, type Save } from '../../src/game/meta'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * The mastery through the saves' store against a real Postgres (the throwaway
 * database of `ARENA_TEST_DATABASE_URL`, skipped without it): the older runs
 * the account's history proves, and one delivery whoever pushes when.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const goods = (s: Save) => ({ wallet: s.wallet, lures: s.bag.lure.got, quick: s.incubator.quick.got })

describe.skipIf(!url)('the mastery (Postgres)', () => {
  let sql: Sql

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'mastery'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
  })

  beforeEach(async () => {
    await sql`truncate runs, coop_runs, coop_run_members, gifts, users cascade`
    await sql`insert into users (id) values ('u_a'), ('u_b')`
  })

  afterAll(async () => {
    await sql?.end()
  })

  const store = async () => (await import('./db')).saveStore(sql)

  const solo = (n: number, over: Partial<{ user_id: string; starter: string; survived: number; verified: boolean | null; outcome: string | null }> = {}) =>
    sql`insert into runs ${sql(
      Array.from({ length: n }, () => {
        const row = { user_id: 'u_a', starter: 'gastly', survived: 600, verified: null, outcome: 'death', ...over }
        return { ...row, difficulty: 'normal', finished_at: row.outcome === null ? null : new Date() }
      }),
    )}`

  const team = async (left: boolean, survived = 600) => {
    const [r] = await sql<{ id: string }[]>`
      insert into coop_runs (room, run, region, size, difficulty, survived, outcome, kills, votes, team, ended_at, result)
      values (${`R${Math.random()}`}, 1, 'sa', 2, 'normal', ${survived}, 'wipe', 0, 2, 'x', now(), '{}') returning id`
    await sql`insert into coop_run_members (run_id, slot, user_id, starter, stage, level, kills, "left") values (${r!.id}, 0, 'u_a', 'gastly', 0, 1, 0, ${left})`
  }

  it('counts the finished runs of five minutes or more, solo and co-op, and nothing else', async () => {
    await solo(7)
    await solo(2, { verified: true, outcome: 'victory' })
    await solo(3, { verified: false })
    await solo(4, { survived: 299 })
    await solo(5, { outcome: null })
    await solo(6, { user_id: 'u_b' })
    await solo(1, { starter: 'squirtle' })
    await team(false)
    await team(true)
    await team(false, 120)
    const { save } = await (await store()).push('u_a', { save: EMPTY_SAVE, base: null, build: null })
    expect(save.mastery.runs).toEqual({ gastly: 10, squirtle: 1 })
    expect(save.mastery.paid).toEqual({})
    expect(save.clears).toMatchObject({ gastly: expect.anything() as unknown })
  })

  it('never adds the history to what the device counted', async () => {
    await solo(6)
    const { save } = await (await store()).push('u_a', { save: { ...EMPTY_SAVE, mastery: { runs: { gastly: 9 }, paid: { gastly: 5 } } }, base: null, build: null })
    expect(save.mastery).toEqual({ runs: { gastly: 9 }, paid: { gastly: 5 } })
  })

  it('pays the older runs once with two devices pushing at the same time, and the title stays', async () => {
    await solo(50)
    const saves = await store()
    const start = await saves.push('u_a', { save: EMPTY_SAVE, base: null, build: null })
    expect(start.save.mastery.runs).toEqual({ gastly: 50 })
    const settled = settleMastery(start.save).save
    const opened = applyGift(settled, MASTERY_GIFT)
    if (opened.status !== 'applied') throw new Error(opened.status)
    const push = { save: opened.save, base: start.revision, build: null }
    await Promise.all([saves.push('u_a', push), saves.push('u_a', push), saves.push('u_a', { ...push, save: settled })])
    // A tab open since before the mastery, then the first device again.
    await saves.push('u_a', { save: EMPTY_SAVE, base: 0, build: 1 })
    const { save } = await saves.push('u_a', push)
    expect(goods(save)).toEqual({ wallet: 3_000, lures: 3, quick: 2 })
    expect(save.titles).toEqual(['truePartner'])
    expect(settleMastery(save).paid).toEqual([])
  })

  it('drops a title nobody earned', async () => {
    const { save } = await (await store()).push('u_a', { save: { ...EMPTY_SAVE, titles: ['truePartner'], gifts: [MASTERY_GIFT.id] }, base: null, build: null })
    expect(save.titles).toEqual([])
  })
})
