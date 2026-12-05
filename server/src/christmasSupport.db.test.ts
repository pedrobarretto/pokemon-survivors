import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { SNOM_GIFT } from '../../src/game/christmasSupport'
import { createChristmasSupport } from './christmasSupport'
import type { Sql } from './db'
import { rankingStore } from './ranking'
import { supporterStore } from './supporters'
import { ownTestDatabase } from './testDatabase'

/**
 * Natal 2026's thank-you to the supporters against a real Postgres: the same
 * throwaway database as `arena.db.test.ts` (`ARENA_TEST_DATABASE_URL`,
 * wiped). Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

/** Before the opening, an event day, a day of the grace, and after it (noon in Brasília). */
const TEASER = new Date('2026-12-10T15:00:00Z')
const EVENT = new Date('2026-12-20T15:00:00Z')
const GRACE = new Date('2027-01-02T15:00:00Z')
const OVER = new Date('2027-01-06T15:00:00Z')

describe.skipIf(!url)("Natal 2026's supporters (Postgres)", () => {
  let sql: Sql
  let job: ReturnType<typeof createChristmasSupport>

  const user = (id: string, over: { og?: string; patreon?: string } = {}) =>
    sql`insert into users (id, handle, name, og_tier, patreon_tier) values (${id}, ${id}, ${id}, ${over.og ?? null}, ${over.patreon ?? null})`

  /** A donation of `id` confirmed at `paid` (a one-time one, or a Patreon charge). */
  const donation = (id: string, paid: string, provider = 'stripe') =>
    sql`insert into donations (provider, ref, user_id, amount, currency, points, paid_at, credited_at) values (${provider}, ${`${provider}:${id}:${paid}`}, ${id}, 1000, 'brl', 1000, ${paid}, ${paid})`

  const snoms = async () => (await sql<{ user_id: string }[]>`select user_id from gifts where key = ${SNOM_GIFT.key} order by user_id`).map((r) => r.user_id)

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'natal_support'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    job = createChristmasSupport(sql)
  })

  beforeEach(async () => {
    await sql`truncate gifts, donations, runs, follows, users cascade`
  })

  afterAll(async () => {
    await sql?.end()
  })

  it('sends Snom to patrons, OGs and whoever paid by the cutoff, never to a new one-time donor', async () => {
    await user('patron', { patreon: 'gold' })
    await user('og', { og: 'supporter' })
    await user('early')
    await donation('early', '2026-11-20T12:00:00Z')
    await user('expatron')
    await donation('expatron', '2026-10-05T12:00:00Z', 'patreon')
    await user('late')
    await donation('late', '2026-12-15T12:00:00Z')
    await user('nobody')
    expect(await job.settle(EVENT)).toBe(4)
    expect(await snoms()).toEqual(['early', 'expatron', 'og', 'patron'])
    // Again, and on another instance: nothing twice.
    expect(await job.settle(EVENT)).toBe(0)
    const [gift] = await sql<{ kind: string; payload: unknown; reason: unknown }[]>`select kind, payload, reason from gifts where user_id = 'patron'`
    expect(gift).toEqual({ kind: 'companion', payload: SNOM_GIFT.content, reason: SNOM_GIFT.reason })
  })

  it('sends nothing before the opening nor after the grace', async () => {
    await user('patron', { patreon: 'supporter' })
    expect(await job.settle(TEASER)).toBe(0)
    expect(await job.settle(OVER)).toBe(0)
    expect(await snoms()).toEqual([])
    expect(await job.settle(GRACE)).toBe(1)
  })

  it('reaches a new one-time donor once they pledge, at once through the tier change', async () => {
    await user('late')
    await donation('late', '2026-12-15T12:00:00Z')
    await job.settle(EVENT)
    expect(await snoms()).toEqual([])
    await sql`update users set patreon_tier = 'supporter' where id = 'late'`
    await user('other', { patreon: 'gold' })
    // Only the account it's told about.
    expect(await job.settle(EVENT, 'late')).toBe(1)
    expect(await snoms()).toEqual(['late'])
  })

  it('gives the seal only with a Snom sent by the last day of the event, on the boards, the profile and the own standing', async () => {
    await user('sealed', { patreon: 'gold' })
    await user('graced', { patreon: 'gold' })
    await user('hidden', { patreon: 'gold' })
    await sql`update users set supporter_public = false where id = 'hidden'`
    await job.settle(EVENT)
    await sql`update gifts set created_at = '2026-12-20T15:00:00Z' where user_id in ('sealed', 'hidden')`
    await sql`update gifts set created_at = '2027-01-02T15:00:00Z' where user_id = 'graced'`
    for (const id of ['sealed', 'graced', 'hidden'])
      await sql`insert into runs (user_id, started_at, finished_at, survived, outcome, difficulty, starter, stage, mode) values (${id}, now(), now(), 600, 'death', 'normal', 'charmander', 2, 'standard')`
    const ranking = rankingStore(sql)
    const board = await ranking.board({ mode: 'standard', difficulty: 'normal', period: 'all', starter: null, friends: false, viewer: null })
    expect(Object.fromEntries(board.entries.map((e) => [e.handle, e.snow]))).toEqual({ sealed: true, graced: false, hidden: false })
    expect((await ranking.profile('sealed', null))?.snow).toBe(true)
    expect((await ranking.profile('graced', null))?.snow).toBe(false)
    // Hidden from others, never from oneself.
    expect((await ranking.profile('hidden', null))?.snow).toBe(false)
    expect((await ranking.profile('hidden', 'hidden'))?.snow).toBe(true)
    const supporters = supporterStore(sql)
    expect((await supporters.mine('sealed')).snow).toBe(true)
    expect((await supporters.mine('graced')).snow).toBe(false)
    // A pledge that ends keeps the seal.
    await sql`update users set patreon_tier = null where id = 'sealed'`
    expect((await supporters.mine('sealed')).snow).toBe(true)
  })
})
