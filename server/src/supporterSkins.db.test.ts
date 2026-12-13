import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { EXTRA_SKIN, KNIT_GEMS, KNIT_GIFT, SNOM_GIFT } from '../../src/game/christmasSupport'
import { bundlePrice, onSale } from '../../src/game/gems'
import { EMPTY_SAVE } from '../../src/game/meta'
import type { Sql } from './db'
import { dueKnits, planExtra, sendExtra, sendKnits } from './supporterSkins'
import { ownTestDatabase } from './testDatabase'

/**
 * Natal 2026's skins for the supporters against a real Postgres: the
 * throwaway database of `ARENA_TEST_DATABASE_URL`, like the Snom job's
 * (`christmasSupport.db.test.ts`). Skipped without it. Every account here is made up.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

/** An event day and a day after the grace (noon in Brasília). */
const EVENT = new Date('2026-12-20T15:00:00Z')
const OVER = new Date('2027-01-06T15:00:00Z')

describe.skipIf(!url)("Natal 2026's skins for the supporters (Postgres)", () => {
  let sql: Sql

  const user = (id: string, over: { og?: string; patreon?: string } = {}) =>
    sql`insert into users (id, handle, name, og_tier, patreon_tier) values (${id}, ${id}, ${id}, ${over.og ?? null}, ${over.patreon ?? null})`

  const donation = (id: string, paid: string) =>
    sql`insert into donations (provider, ref, user_id, amount, currency, points, paid_at, credited_at) values ('stripe', ${`stripe:${id}:${paid}`}, ${id}, 1000, 'brl', 1000, ${paid}, ${paid})`

  const gift = (id: string, content: object, key: string | null = null) =>
    sql`insert into gifts (user_id, kind, payload, key) values (${id}, ${(content as { kind: string }).kind}, ${sql.json(content as never)}, ${key})`

  /** Who holds the knit's gift, and who its gems, by user id. */
  const knits = async () => (await sql<{ user_id: string }[]>`select user_id from gifts where key = ${KNIT_GIFT.key} order by user_id`).map((r) => r.user_id)
  const knitGems = async () => (await sql<{ user_id: string; amount: number }[]>`select user_id, amount from gem_ledger where ref like 'natal2026:knit:%' order by user_id`).map((r) => [r.user_id, r.amount])
  const gems = async (id: string) => (await sql<{ gems: number }[]>`select gems from users where id = ${id}`)[0]?.gems
  /** Every row the sends could write, to tell that listing wrote none. */
  const footprint = async () => (await sql<{ n: number }[]>`select (select count(*) from gifts) + (select count(*) from gem_ledger) + (select count(*) from cosmetics_owned) + (select coalesce(sum(gems), 0) from users) as n`)[0]?.n

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'supporter_skins'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    // Migrating a fresh database beside every other DB test file can take a while.
  }, 60_000)

  beforeEach(async () => {
    await sql`truncate gifts, gem_ledger, cosmetics_owned, saves, donations, runs, follows, users cascade`
  })

  afterAll(async () => {
    await sql?.end()
  })

  it("lists Snom's public and what each would get, writing nothing", async () => {
    await user('patron', { patreon: 'gold' })
    await user('og', { og: 'supporter' })
    await user('early')
    await donation('early', '2026-11-20T12:00:00Z')
    await user('buyer', { patreon: 'supporter' })
    await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('buyer', 'charmanderKnit', 'buy')`
    await user('late')
    await donation('late', '2026-12-15T12:00:00Z')
    await user('nobody')
    const before = await footprint()
    const plan = await dueKnits(sql, EVENT)
    expect(plan.map((p) => [p.userId, p.gives])).toEqual([
      ['buyer', 'gems'],
      ['early', 'skin'],
      ['og', 'skin'],
      ['patron', 'skin'],
    ])
    expect(await footprint()).toBe(before)
  })

  it('sends the skin once, or 400 gems once to who holds it, and never both, however often it runs', async () => {
    await user('patron', { patreon: 'gold' })
    await user('buyer', { patreon: 'supporter' })
    await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('buyer', 'charmanderKnit', 'buy')`
    await user('boxed', { og: 'gold' })
    // A present with the skin still unopened counts as holding it.
    await gift('boxed', { kind: 'cosmetic', id: 'charmanderKnit' })
    await user('nobody')
    const sent = await sendKnits(sql, EVENT)
    expect(sent.map((p) => [p.userId, p.gives])).toEqual([
      ['boxed', 'gems'],
      ['buyer', 'gems'],
      ['patron', 'skin'],
    ])
    expect(await knits()).toEqual(['patron'])
    expect(await knitGems()).toEqual([
      ['boxed', KNIT_GEMS.gems],
      ['buyer', KNIT_GEMS.gems],
    ])
    expect(await gems('buyer')).toBe(400)
    const [card] = await sql<{ payload: unknown; reason: unknown }[]>`select payload, reason from gifts where key = ${KNIT_GIFT.key}`
    expect(card).toEqual({ payload: KNIT_GIFT.content, reason: KNIT_GIFT.reason })
    // Again: nothing. Then the patron buys the skin before opening its present, and the gem holder's present is opened: still nothing.
    expect(await sendKnits(sql, EVENT)).toEqual([])
    await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('patron', 'charmanderKnit', 'buy')`
    await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('boxed', 'charmanderKnit', 'gift')`
    expect(await dueKnits(sql, EVENT)).toEqual([])
    expect(await sendKnits(sql, EVENT)).toEqual([])
    expect(await knits()).toEqual(['patron'])
    expect(await knitGems()).toHaveLength(2)
    expect(await gems('patron')).toBe(0)
    expect(await gems('nobody')).toBe(0)
  })

  it('reaches whoever has Snom, even with their support gone or after the grace, and nobody else after it', async () => {
    await user('former')
    await gift('former', SNOM_GIFT.content, SNOM_GIFT.key)
    await user('patron', { patreon: 'gold' })
    // After the grace, Snom no longer goes out: only its holders get the skin.
    expect((await dueKnits(sql, OVER)).map((p) => p.userId)).toEqual(['former'])
    expect((await dueKnits(sql, EVENT)).map((p) => p.userId)).toEqual(['former', 'patron'])
  })

  it('a new supporter between the list and the send is sent too, and a run after that reaches only them', async () => {
    await user('patron', { patreon: 'gold' })
    expect((await dueKnits(sql, EVENT)).map((p) => p.userId)).toEqual(['patron'])
    await user('newcomer', { patreon: 'supporter' })
    expect((await sendKnits(sql, EVENT)).map((p) => p.userId)).toEqual(['newcomer', 'patron'])
    await user('later', { patreon: 'supporter' })
    expect((await sendKnits(sql, EVENT)).map((p) => p.userId)).toEqual(['later'])
  })

  it('two sends at once reach each account once, with the skin or the gems', async () => {
    for (let i = 0; i < 12; i++) await user(`p${String(i).padStart(2, '0')}`, { patreon: 'supporter' })
    for (const id of ['p00', 'p05', 'p10']) await sql`insert into cosmetics_owned (user_id, cosmetic, source) values (${id}, 'charmanderKnit', 'buy')`
    const [a, b] = await Promise.all([sendKnits(sql, EVENT), sendKnits(sql, EVENT)])
    expect(a.length + b.length).toBe(12)
    expect(await knits()).toHaveLength(9)
    expect(await knitGems()).toEqual([
      ['p00', 400],
      ['p05', 400],
      ['p10', 400],
    ])
    const [both] = await sql<{ n: number }[]>`
      select count(*)::int as n from gifts g join gem_ledger l on l.user_id = g.user_id and l.ref like 'natal2026:knit:%' where g.key = ${KNIT_GIFT.key}`
    expect(both?.n).toBe(0)
  })

  it("the skin is the account's once its present is opened and the save goes up, and the Coleção Completa costs it less", async () => {
    const { saveStore } = await import('./db')
    const { gemStore } = await import('./gems')
    await user('patron', { patreon: 'gold' })
    await sendKnits(sql, EVENT)
    const [g] = await sql<{ id: string }[]>`select id from gifts where key = ${KNIT_GIFT.key}`
    await saveStore(sql).push('patron', { save: { ...EMPTY_SAVE, gifts: [g!.id] }, base: null, build: null })
    expect(await sql`select cosmetic, source from cosmetics_owned where user_id = 'patron'`).toEqual([{ cosmetic: 'charmanderKnit', source: 'gift' }])
    // The bundle charges only for what it lacks: the same as for an account that bought the skin.
    await user('rich')
    await sql`update users set gems = 100000 where id in ('patron', 'rich')`
    const store = gemStore(sql)
    const full = await store.buyBundle('rich', 'christmasCollection')
    const less = await store.buyBundle('patron', 'christmasCollection')
    expect(full.ok && less.ok).toBe(true)
    expect(100000 - ((await gems('rich')) ?? 0)).toBe(bundlePrice('christmasCollection', new Set()))
    expect(100000 - ((await gems('patron')) ?? 0)).toBe(bundlePrice('christmasCollection', new Set(['charmanderKnit'])))
    expect(bundlePrice('christmasCollection', new Set(['charmanderKnit']))).toBeLessThan(bundlePrice('christmasCollection', new Set())!)
  })

  describe('the extra skin', () => {
    it('checks without writing, sends once per account, and refuses the rest', async () => {
      await user('fan', { patreon: 'diamond' })
      await user('collector', { patreon: 'gold' })
      await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('collector', 'pikachuXmas', 'buy')`
      const before = await footprint()
      expect(await planExtra(sql, '@fan', 'gengarElf')).toEqual({ ok: true, userId: 'fan', handle: 'fan', skin: 'gengarElf' })
      expect(await footprint()).toBe(before)
      expect(await planExtra(sql, 'fan', 'noSuchSkin')).toEqual({ ok: false, error: 'skin' })
      // A hat is a look, not a skin.
      expect(await planExtra(sql, 'fan', 'santaHat')).toEqual({ ok: false, error: 'skin' })
      expect(await planExtra(sql, 'fan', 'dragoniteCourier')).toEqual({ ok: false, error: 'gift' })
      expect(await planExtra(sql, '@ghost', 'gengarElf')).toEqual({ ok: false, error: 'account' })
      expect(await planExtra(sql, 'collector', 'pikachuXmas')).toEqual({ ok: false, error: 'owned' })
      // One from outside Christmas goes too.
      expect(await sendExtra(sql, 'collector', 'charmanderSuit')).toMatchObject({ ok: true, userId: 'collector', skin: 'charmanderSuit' })
      expect(await sendExtra(sql, 'fan', 'gengarElf')).toMatchObject({ ok: true, skin: 'gengarElf' })
      // Again, or with another skin: the account's extra went out already.
      expect(await sendExtra(sql, 'fan', 'gengarElf')).toEqual({ ok: false, error: 'sent' })
      expect(await sendExtra(sql, '@fan', 'mudkipScarf')).toEqual({ ok: false, error: 'sent' })
      const rows = await sql<{ user_id: string; payload: unknown; reason: unknown }[]>`select user_id, payload, reason from gifts where key = ${EXTRA_SKIN.key} order by user_id`
      expect(rows).toEqual([
        { user_id: 'collector', payload: { kind: 'cosmetic', id: 'charmanderSuit' }, reason: EXTRA_SKIN.reason },
        { user_id: 'fan', payload: { kind: 'cosmetic', id: 'gengarElf' }, reason: EXTRA_SKIN.reason },
      ])
    })

    it("refuses the Charmander de Tricô to who got it in the supporters' send, opened or not", async () => {
      await user('patron', { patreon: 'gold' })
      await sendKnits(sql, EVENT)
      expect(await planExtra(sql, 'patron', 'charmanderKnit')).toEqual({ ok: false, error: 'owned' })
      // And an extra Charmander de Tricô sent first turns the supporters' send into the 400 gems.
      await user('chosen', { patreon: 'gold' })
      expect(await sendExtra(sql, 'chosen', 'charmanderKnit')).toMatchObject({ ok: true })
      expect((await sendKnits(sql, EVENT)).map((p) => [p.userId, p.gives])).toEqual([['chosen', 'gems']])
    })

    it("sends a seasonal skin, or a Christmas one past its sale, whatever the day: opened, it's the account's and can be worn", async () => {
      const { saveStore } = await import('./db')
      const { gemStore } = await import('./gems')
      // Seasonal skins have no last day; the Christmas ones leave the shop after the grace. The extra skin reads no clock either way.
      expect(onSale('turtwigAutumn', '2027-03-01')).toBe(true)
      expect(onSale('piplupMantle', '2027-01-10')).toBe(false)
      for (const [id, skin] of [['leaf', 'turtwigAutumn'], ['bell', 'piplupMantle'], ['bloom', 'rowletSakura']] as const) {
        await user(id, { patreon: 'supporter' })
        expect(await sendExtra(sql, id, skin)).toMatchObject({ ok: true, skin })
        const [g] = await sql<{ id: string }[]>`select id from gifts where user_id = ${id} and key = ${EXTRA_SKIN.key}`
        // In the box, the account doesn't own it yet; opened and pushed, it does, and the look keeps it.
        expect((await gemStore(sql).status(id)).owned).not.toContain(skin)
        await saveStore(sql).push(id, { save: { ...EMPTY_SAVE, gifts: [g!.id] }, base: null, build: null })
        expect((await gemStore(sql).status(id)).owned).toContain(skin)
        expect((await gemStore(sql).setLook(id, { skins: [skin] })).skins).toEqual([skin])
        expect((await gemStore(sql).status(id)).look.skins).toEqual([skin])
        // A second device's save without the gift id keeps it: the account owns it, not the save.
        await saveStore(sql).push(id, { save: EMPTY_SAVE, base: null, build: null })
        expect((await gemStore(sql).status(id)).owned).toContain(skin)
      }
    })

    it('an account that owns the Charmander de Tricô gets the 400 gems and an extra skin, once each', async () => {
      await user('owner', { patreon: 'gold' })
      await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('owner', 'charmanderKnit', 'buy')`
      expect((await sendKnits(sql, EVENT)).map((p) => [p.userId, p.gives])).toEqual([['owner', 'gems']])
      expect(await sendExtra(sql, 'owner', 'squirtleGift')).toMatchObject({ ok: true, skin: 'squirtleGift' })
      expect(await sendKnits(sql, EVENT)).toEqual([])
      expect(await sendExtra(sql, 'owner', 'squirtleGift')).toEqual({ ok: false, error: 'sent' })
      expect(await sendExtra(sql, 'owner', 'gengarElf')).toEqual({ ok: false, error: 'sent' })
      expect(await knitGems()).toEqual([['owner', 400]])
      expect(await gems('owner')).toBe(400)
      expect(await sql`select payload from gifts where user_id = 'owner' order by created_at`).toEqual([{ payload: { kind: 'cosmetic', id: 'squirtleGift' } }])
    })

    it('two sends at once for the same account send one', async () => {
      await user('fan', { patreon: 'gold' })
      const out = await Promise.all([sendExtra(sql, 'fan', 'gengarElf'), sendExtra(sql, 'fan', 'mudkipScarf'), sendExtra(sql, '@fan', 'gengarElf')])
      expect(out.filter((o) => o.ok)).toHaveLength(1)
      expect(await sql`select 1 from gifts where key = ${EXTRA_SKIN.key}`).toHaveLength(1)
    })
  })
})
