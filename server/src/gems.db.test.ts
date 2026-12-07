import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { GEM_PACKS, GEM_PATREON, GEM_PLAY, packGems, packGemsOn, packPrice } from '../../src/data/gems'
import { seasonById, type ArenaResult } from '../../src/game/arenaRank'
import { arenaStore, parseArenaReport } from './arena'
import type { Sql } from './db'
import { creditRun, gemStore, grantCosmetic, moveGems } from './gems'
import { dueTopUps, payTopUps, topUpRef } from './patreonTopUp'
import { supporterStore } from './supporters'
import { ownTestDatabase } from './testDatabase'
import { stripeGems } from './webhooks'

/**
 * The gem ledger against a real Postgres: set `GEMS_TEST_DATABASE_URL` to a
 * throwaway database (it's wiped). Skipped without it, like `arena.db.test.ts`.
 */
const url = process.env.GEMS_TEST_DATABASE_URL

const REF = '8f14e45f-ceea-467f-a0e6-1b7a2c1c9a01'

const seat = (slot: number, team: 0 | 1) => ({ slot, team, starter: 'charmander', form: 'Charmander', bot: false, kos: 2, deaths: 1, scored: 10, damage: 500, assists: 1, dealt: 300, taken: 250, healed: 0, interrupts: 0, afk: 0 }) as const

/** Blue (slot 0) beats Red (slot 2), in a casual match. */
const result: ArenaResult = { v: 1, score: [40, 20], winner: 0, seconds: 420, objective: null, surrender: null, seats: [seat(0, 0), seat(1, 0), seat(2, 1), seat(3, 1)] }

const report = (run: number, over: Record<string, unknown> = {}) =>
  parseArenaReport({
    v: 1,
    room: 'GEMS1',
    run,
    kind: 'casual',
    region: 'sa',
    endedAt: seasonById(1).startMs + run * 600_000,
    seats: [
      { slot: 0, userId: 'u_a', handle: null, left: false },
      { slot: 2, userId: 'u_b', handle: null, left: false },
    ],
    result,
    ...over,
  })!

describe.skipIf(!url)('gem ledger (Postgres)', () => {
  let sql: Sql
  let gems: ReturnType<typeof gemStore>

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'gems'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    gems = gemStore(sql)
  })

  beforeEach(async () => {
    await sql`truncate gem_ledger, gem_purchases, cosmetics_owned, donations, arena_lines, arena_matches, arena_conduct, arena_fair_play, gifts, users cascade`
  })

  afterAll(async () => {
    await sql?.end()
  })

  const balance = async (user: string) => (await sql<{ gems: number }[]>`select gems from users where id = ${user}`)[0]?.gems
  const ledgerSum = async (user: string) => (await sql<{ n: number }[]>`select coalesce(sum(amount), 0)::int as n from gem_ledger where user_id = ${user}`)[0]?.n

  const paid = { kind: 'paid', provider: 'stripe', ref: REF, session: 'cs_test_1', payment: 'pi_test_1', amount: 2490, currency: 'brl' } as const

  const opened = () => gems.open({ ref: REF, userId: 'u_a', pack: 'bag', gems: packGems('bag'), provider: 'stripe', market: 'br', amount: 2490 })

  const bought = async () => {
    await opened()
    await gems.event(paid)
  }

  it('credits a paid pack once, however often the webhook comes', async () => {
    await opened()
    expect(await gems.purchase('u_a', REF)).toEqual({ status: 'pending', gems: packGems('bag'), balance: 0 })
    await gems.event(paid)
    await gems.event(paid)
    expect(await balance('u_a')).toBe(packGems('bag'))
    expect(await ledgerSum('u_a')).toBe(packGems('bag'))
    // Another provider can't pay it.
    await gems.event({ ...paid, provider: 'abacatepay', session: 'bill_1', payment: 'bill_1' })
    expect(await balance('u_a')).toBe(packGems('bag'))
    // Its buyer sees it land; nobody else sees it at all.
    expect(await gems.purchase('u_a', REF)).toEqual({ status: 'paid', gems: packGems('bag'), balance: packGems('bag') })
    expect(await gems.purchase('u_b', REF)).toBeNull()
    expect(await gems.purchase('u_a', 'not-a-uuid')).toBeNull()
  })

  it('holds a pack charged another amount or currency, uncredited, for support', async () => {
    await opened()
    await gems.event({ ...paid, amount: 99, currency: 'usd' })
    expect(await balance('u_a')).toBe(0)
    expect(await sql`select state, paid_amount, paid_currency from gem_purchases where ref = ${REF}::uuid`).toEqual([{ state: 'mismatch', paid_amount: 99, paid_currency: 'usd' }])
    expect((await gems.purchase('u_a', REF))?.status).toBe('pending')
    // A refund of it has nothing to take back.
    await gems.event({ kind: 'refund', provider: 'stripe', purchase: { payment: 'pi_test_1' }, share: { refunded: 99, amount: 99 }, key: 'refund:stripe:ch_1:99' })
    expect(await balance('u_a')).toBe(0)
    expect((await gems.purchase('u_a', REF))?.status).toBe('refunded')
  })

  /** A Stripe event about pack `ref`, as it reaches the webhook. */
  const stripePaid = (type: string, ref: string, amount: number, status: 'paid' | 'unpaid') =>
    stripeGems({ type, data: { object: { id: `cs_live_${ref.slice(-4)}`, payment_intent: `pi_late_${ref.slice(-4)}`, payment_status: status, amount_total: amount, currency: 'brl', metadata: { kind: 'gems', ref } } } })

  it('credits a checkout opened before a price or a promotion changed and paid after it, at what it showed', async () => {
    // Opened on 11/12 at the old price; its Pix (or a slower method) is paid once the table says another.
    const was = packPrice('hoard', 'br', '2026-12-11')
    expect(was).not.toBe(packPrice('hoard', 'br', '2026-12-12'))
    await gems.open({ ref: REF, userId: 'u_a', pack: 'hoard', gems: packGemsOn('hoard', '2026-12-11'), provider: 'stripe', market: 'br', amount: was })
    await sql`update gem_purchases set created_at = now() - interval '3 days'`
    // A Pix completes the session unpaid first.
    expect(stripePaid('checkout.session.completed', REF, was, 'unpaid')).toBeNull()
    await gems.event(stripePaid('checkout.session.async_payment_succeeded', REF, was, 'paid')!)
    expect(await balance('u_a')).toBe(2600)
    // Opened on the promotion's last day, paid after it: its gems.
    const promo = '8f14e45f-ceea-467f-a0e6-1b7a2c1c9a02'
    const price = packPrice('hoard', 'br', '2026-12-25')
    await gems.open({ ref: promo, userId: 'u_b', pack: 'hoard', gems: packGemsOn('hoard', '2026-12-25'), provider: 'stripe', market: 'br', amount: price })
    await gems.event(stripePaid('checkout.session.async_payment_succeeded', promo, price, 'paid')!)
    expect(await balance('u_b')).toBe(3640)
  })

  it("holds a payment of another day's price: only the row's own credits", async () => {
    await gems.open({ ref: REF, userId: 'u_a', pack: 'hoard', gems: 2600, provider: 'stripe', market: 'br', amount: packPrice('hoard', 'br', '2026-12-11') })
    await gems.event(stripePaid('checkout.session.completed', REF, packPrice('hoard', 'br', '2026-12-12'), 'paid')!)
    expect(await balance('u_a')).toBe(0)
    expect(await sql`select state from gem_purchases`).toEqual([{ state: 'mismatch' }])
  })

  it("keeps a deleted account's purchases and ledger", async () => {
    await bought()
    await sql`delete from users where id = 'u_a'`
    expect(await sql`select user_id, state from gem_purchases`).toEqual([{ user_id: null, state: 'paid' }])
    expect(await sql`select user_id, ref from gem_ledger`).toEqual([{ user_id: null, ref: `pack:${REF}` }])
    // Its webhooks still find the row, and move no gems.
    await gems.event({ kind: 'dispute', provider: 'stripe', purchase: { payment: 'pi_test_1' }, key: 'dispute:stripe:du_1' })
    expect(await sql`select state from gem_purchases`).toEqual([{ state: 'disputed' }])
  })

  it('takes refunds and disputes back without counting a gem twice', async () => {
    await bought()
    const full = packGems('bag')
    await gems.event({ kind: 'refund', provider: 'stripe', purchase: { payment: 'pi_test_1' }, share: { refunded: 1245, amount: 2490 }, key: 'refund:stripe:ch_1:1245' })
    await gems.event({ kind: 'refund', provider: 'stripe', purchase: { payment: 'pi_test_1' }, share: { refunded: 1245, amount: 2490 }, key: 'refund:stripe:ch_1:1245' })
    expect(await balance('u_a')).toBe(full - full / 2)
    await gems.event({ kind: 'dispute', provider: 'stripe', purchase: { payment: 'pi_test_1' }, key: 'dispute:stripe:du_1' })
    expect(await balance('u_a')).toBe(0)
    await gems.event({ kind: 'disputeWon', provider: 'stripe', purchase: { payment: 'pi_test_1' }, dispute: 'dispute:stripe:du_1', key: 'dispute-won:stripe:du_1' })
    expect(await balance('u_a')).toBe(full / 2)
    expect(await ledgerSum('u_a')).toBe(full / 2)
    expect((await gems.purchase('u_a', REF))?.status).toBe('paid')
    // A donation's refund finds no pack.
    await gems.event({ kind: 'refund', provider: 'stripe', purchase: { payment: 'pi_other' }, share: { refunded: 500, amount: 500 }, key: 'refund:stripe:ch_2:500' })
    expect(await ledgerSum('u_a')).toBe(full / 2)
  })

  it('buys once on a double click, refuses when short or already owned', async () => {
    expect(await gems.buy('u_a', 'strawHat', 150)).toEqual({ ok: false, error: 'gems' })
    await bought()
    const [one, two] = await Promise.all([gems.buy('u_a', 'strawHat', 150), gems.buy('u_a', 'strawHat', 150)])
    expect([one.ok, two.ok].sort()).toEqual([false, true])
    expect(await balance('u_a')).toBe(packGems('bag') - 150)
    expect((await gems.status('u_a')).owned).toEqual(['strawHat'])
  })

  it("sells a skin bundle once, at what it costs the account now, granting only the skins it lacks", async () => {
    await sql`insert into users (id) values ('u_a')`
    await sql.begin((tx) => moveGems(tx, 'u_a', 1500, 'grant', 'grant:test'))
    await gems.buy('u_a', 'bulbasaurSakura', 550)
    const [one, two] = await Promise.all([gems.buyBundle('u_a', 'bulbasaurSeasons'), gems.buyBundle('u_a', 'bulbasaurSeasons')])
    expect([one.ok, two.ok].sort()).toEqual([false, true])
    expect(await balance('u_a')).toBe(1500 - 550 - 800)
    expect((await gems.status('u_a')).owned).toEqual(['bulbasaurAutumn', 'bulbasaurSakura', 'bulbasaurWinter'])
    expect(await gems.buyBundle('u_a', 'bulbasaurSeasons')).toEqual({ ok: false, error: 'owned' })
    expect(await gems.buyBundle('u_a', 'phantumpSeasons')).toEqual({ ok: false, error: 'gems' })
    expect(await gems.setLook('u_a', { skins: ['bulbasaurWinter', 'charmanderSuit'] })).toEqual({ skins: ['bulbasaurWinter'] })
  })

  it('blocks buying once a refund of spent gems leaves the balance negative', async () => {
    await bought()
    await gems.buy('u_a', 'strawHat', 150)
    await gems.event({ kind: 'refund', provider: 'stripe', purchase: { payment: 'pi_test_1' }, share: 'all', key: 'refund:stripe:ch_1:2490' })
    expect(await balance('u_a')).toBe(-150)
    expect(await gems.buy('u_a', 'sparkTrail', 150)).toEqual({ ok: false, error: 'gems' })
  })

  it('locks what the taken-back gems bought until the balance is back to 0, and strips it from every look', async () => {
    await bought()
    await gems.buy('u_a', 'crown', 550)
    await gems.setLook('u_a', { head: 'crown' })
    await gems.event({ kind: 'refund', provider: 'stripe', purchase: { payment: 'pi_test_1' }, share: 'all', key: 'refund:stripe:ch_1:2490' })
    expect(await balance('u_a')).toBe(-550)
    const status = await gems.status('u_a')
    expect([status.owned, status.locked, status.look]).toEqual([['crown'], ['crown'], {}])
    expect((await arenaStore(sql).tickets(['u_a'])).ratings.u_a?.look).toEqual({})
    expect(Object.fromEntries(await gems.looks(['u_a']))).toEqual({ u_a: {} })
    // Equipping it now stores nothing; the look stored before comes back on its own once unlocked.
    expect(await gems.setLook('u_a', { head: 'crown' })).toEqual({})
    await sql`update users set arena_look = ${sql.json({ head: 'crown' })} where id = 'u_a'`
    await sql.begin((tx) => creditRun(tx, ['u_a'], '2026-11-04'))
    expect((await gems.status('u_a')).locked).toEqual(['crown'])
    // A staff grant brings the balance to 0: unlocked.
    await sql.begin((tx) => moveGems(tx, 'u_a', 550 - GEM_PLAY.run.gems, 'grant', 'grant:test'))
    expect(await balance('u_a')).toBe(0)
    expect(await gems.status('u_a')).toMatchObject({ locked: [], look: { head: 'crown' } })
    expect(Object.fromEntries(await gems.looks(['u_a']))).toEqual({ u_a: { head: 'crown' } })
  })

  it('never locks what was bought before the taken-back pack was paid, nor a gift', async () => {
    await sql`insert into users (id, gems) values ('u_a', 150)`
    await gems.buy('u_a', 'strawHat', 150)
    await sql`insert into cosmetics_owned (user_id, cosmetic, source) values ('u_a', 'sparkTrail', 'gift')`
    await sql`update cosmetics_owned set at = now() - interval '1 day'`
    await bought()
    await gems.buy('u_a', 'crown', 550)
    await gems.event({ kind: 'dispute', provider: 'stripe', purchase: { payment: 'pi_test_1' }, key: 'dispute:stripe:du_1' })
    expect(await balance('u_a')).toBe(-550)
    expect((await gems.status('u_a')).locked).toEqual(['crown'])
    expect(await gems.setLook('u_a', { head: 'strawHat', trail: 'sparkTrail' })).toEqual({ head: 'strawHat', trail: 'sparkTrail' })
    // The dispute won gives the gems back: nothing locked.
    await gems.event({ kind: 'disputeWon', provider: 'stripe', purchase: { payment: 'pi_test_1' }, dispute: 'dispute:stripe:du_1', key: 'dispute-won:stripe:du_1' })
    expect((await gems.status('u_a')).locked).toEqual([])
  })

  it('grants a gift skin once, owned and wearable though never sold', async () => {
    await sql`insert into users (id) values ('u_a')`
    expect(await grantCosmetic(sql, 'u_a', 'dragoniteCourier')).toBe(true)
    expect(await grantCosmetic(sql, 'u_a', 'dragoniteCourier')).toBe(false)
    expect((await gems.status('u_a')).owned).toContain('dragoniteCourier')
    expect(await gems.setLook('u_a', { skins: ['dragoniteCourier'] })).toEqual({ skins: ['dragoniteCourier'] })
  })

  it('keeps only owned cosmetics in the stored look', async () => {
    await bought()
    await gems.buy('u_a', 'strawHat', 150)
    expect(await gems.setLook('u_a', { head: 'strawHat', trail: 'sparkTrail' })).toEqual({ head: 'strawHat' })
    expect((await gems.status('u_a')).look).toEqual({ head: 'strawHat' })
    const tickets = await arenaStore(sql).tickets(['u_a', 'u_z'])
    expect(tickets.ratings.u_a?.look).toEqual({ head: 'strawHat' })
    expect(tickets.ratings.u_z?.look).toEqual({})
    // A friends' room asks the same, at its start.
    expect(Object.fromEntries(await gems.looks(['u_a', 'u_z']))).toEqual({ u_a: { head: 'strawHat' } })
  })

  it("credits play gems for confirmed public reports, up to the day's cap", async () => {
    const arena = arenaStore(sql)
    const { match, win, daily } = GEM_PLAY.arena
    // Same Brasília day for every run: endedAt 10 minutes apart from the season's start.
    for (let run = 1; run <= 4; run++) await arena.report(report(run))
    await arena.report(report(1))
    expect(await balance('u_a')).toBe(Math.min(daily, 4 * (match + win)))
    expect(await balance('u_b')).toBe(4 * match)
    // A private room gives nothing.
    await arena.report(report(5, { kind: 'room' }))
    expect(await balance('u_b')).toBe(4 * match)
    // Unconfirmed, nobody earns; a leaver never does.
    await sql`truncate gem_ledger`
    await sql`update users set gems = 0`
    await arena.report(report(7, { confirmed: false }))
    await arena.report(report(8, { seats: [{ slot: 0, userId: 'u_a', handle: null, left: true }, { slot: 2, userId: 'u_b', handle: null, left: false }] }))
    expect(await balance('u_a')).toBe(0)
    expect(await balance('u_b')).toBe(GEM_PLAY.arena.match)
  })

  it("credits the day's first long run once, and the week's once it holds five such days", async () => {
    await sql`insert into users (id) values ('u_a'), ('u_b')`
    const run = (users: string[], day: string) => sql.begin((tx) => creditRun(tx, users, day))
    // 2026-11-02 is a Monday: four days, then a second report of the fourth, bring no week.
    for (const day of ['2026-11-02', '2026-11-03', '2026-11-05', '2026-11-06', '2026-11-06']) await run(['u_a', 'u_a'], day)
    expect(await balance('u_a')).toBe(4 * GEM_PLAY.run.gems)
    // The fifth day (a Sunday) brings the week's; another run that day, nothing more.
    const fifth = await run(['u_a', 'u_b'], '2026-11-08')
    expect(Object.fromEntries(fifth)).toEqual({
      u_a: { earned: GEM_PLAY.run.gems + GEM_PLAY.week.gems, balance: 5 * GEM_PLAY.run.gems + GEM_PLAY.week.gems },
      u_b: { earned: GEM_PLAY.run.gems, balance: GEM_PLAY.run.gems },
    })
    expect((await run(['u_a'], '2026-11-08')).size).toBe(0)
    expect(await balance('u_a')).toBe(5 * GEM_PLAY.run.gems + GEM_PLAY.week.gems)
    expect(await balance('u_b')).toBe(GEM_PLAY.run.gems)
    // Days of the next week count for that week alone.
    for (const day of ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12']) await run(['u_a'], day)
    expect(await balance('u_a')).toBe(9 * GEM_PLAY.run.gems + GEM_PLAY.week.gems)
    expect((await sql<{ ref: string }[]>`select ref from gem_ledger where reason = 'week'`).map((r) => r.ref)).toEqual(['week:u_a:2026-11-02'])
  })

  it('sells the welcome pack once per account, a refunded one too; a checkout given up stops holding it', async () => {
    const welcome = (ref: string) => gems.open({ ref, userId: 'u_a', pack: 'welcome', gems: packGems('welcome'), provider: 'abacatepay', market: 'br', amount: 990 })
    expect(await welcome(REF)).toBeNull()
    expect((await gems.status('u_a')).taken).toEqual(['welcome'])
    // Pending, it holds the pack.
    expect(await welcome('8f14e45f-ceea-467f-a0e6-1b7a2c1c9a02')).toBe('once')
    // Given up past the hold, it doesn't.
    await sql`update gem_purchases set created_at = now() - interval '2 hours'`
    expect((await gems.status('u_a')).taken).toEqual([])
    expect(await welcome('8f14e45f-ceea-467f-a0e6-1b7a2c1c9a03')).toBeNull()
    await gems.event({ kind: 'paid', provider: 'abacatepay', ref: '8f14e45f-ceea-467f-a0e6-1b7a2c1c9a03', session: null, payment: 'bill_w', amount: 990, currency: 'brl' })
    await gems.event({ kind: 'refund', provider: 'abacatepay', purchase: { payment: 'bill_w' }, share: 'all', key: 'refund:abacatepay:bill_w' })
    await sql`update gem_purchases set created_at = now() - interval '2 hours'`
    expect(await welcome('8f14e45f-ceea-467f-a0e6-1b7a2c1c9a04')).toBe('once')
    // Other packs still sell.
    expect(await gems.open({ ref: '8f14e45f-ceea-467f-a0e6-1b7a2c1c9a05', userId: 'u_a', pack: 'pouch', gems: packGems('pouch'), provider: 'stripe', market: 'br', amount: 990 })).toBeNull()
  })

  it("stops checkouts past the day's limit, counting paid and pending packs but not refunded ones", async () => {
    const vault = (ref: string) => gems.open({ ref, userId: 'u_a', pack: 'vault', gems: packGems('vault'), provider: 'stripe', market: 'br', amount: packPrice('vault', 'br', '2026-12-11') })
    expect(await vault(REF)).toBeNull()
    // Pending: a second one is past R$ 300.
    expect(await vault('8f14e45f-ceea-467f-a0e6-1b7a2c1c9a02')).toBe('cap')
    // A pouch abroad still fits beside it: one limit in reais for both prices.
    expect(await gems.open({ ref: '8f14e45f-ceea-467f-a0e6-1b7a2c1c9a03', userId: 'u_a', pack: 'pouch', gems: packGems('pouch'), provider: 'stripe', market: 'intl', amount: GEM_PACKS.pouch.intl })).toBeNull()
    // Refunded, it no longer counts; yesterday's never did.
    await sql`update gem_purchases set state = 'refunded' where ref = ${REF}::uuid`
    expect(await vault('8f14e45f-ceea-467f-a0e6-1b7a2c1c9a04')).toBeNull()
    await sql`update gem_purchases set state = 'paid', created_at = now() - interval '1 day 1 hour'`
    expect(await vault('8f14e45f-ceea-467f-a0e6-1b7a2c1c9a05')).toBeNull()
  })

  it("credits a Patreon charge's gems once, waiting for the patron to link", async () => {
    const supporters = supporterStore(sql)
    const charge = { ref: 'patreon:m1:2026-11-01T12:00:00.000Z', member: 'm1', patron: '42', lifetime: 1000, entitled: 1000, currency: 'usd', tier: 'gold' as const }
    await supporters.patreonCharge(charge)
    await supporters.linkPatreon('u_a', '42')
    await supporters.patreonCharge(charge)
    expect(await balance('u_a')).toBe(GEM_PATREON.gold)
    await supporters.patreonCharge({ ...charge, ref: 'patreon:m1:2026-12-01T12:00:00.000Z', lifetime: 2000 })
    expect(await balance('u_a')).toBe(2 * GEM_PATREON.gold)
  })

  describe('the December top-up', () => {
    const at = (member: string, day: string) => ({ ref: `patreon:${member}:2026-12-${day}T12:00:00.000Z`, member, patron: `p-${member}`, lifetime: 1000, entitled: 1000, currency: 'usd' })

    /** A December charge as the API recorded it before `GEM_PATREON` went up: the old gems, no tier kept; credited when `user` linked the patron. */
    const oldCharge = async (member: string, got: number, user: string | null, day = '02') => {
      const c = at(member, day)
      await sql`
        insert into donations (provider, ref, patreon_id, user_id, amount, currency, points, paid_at, gems)
        values ('patreon', ${c.ref}, ${c.patron}, ${user}, 1000, 'usd', 0, now(), ${got})`
      if (!user) return
      await sql`insert into users (id, patreon_id) values (${user}, ${c.patron}) on conflict (id) do nothing`
      await sql.begin((tx) => moveGems(tx, user, got, 'patreon', `patreon-gems:${member}:2026-12`))
    }

    it('pays each old tier its difference once, however many times and at once it runs', async () => {
      await sql`insert into users (id) values ('u_s'), ('u_g'), ('u_d')`
      await oldCharge('s', 550, 'u_s')
      await oldCharge('g', 1200, 'u_g')
      await oldCharge('d', 2600, 'u_d')
      // Listing pays nothing.
      expect((await dueTopUps(sql)).map((t) => [t.userId, t.tier, t.gems])).toEqual([['u_d', 'diamond', 4400], ['u_g', 'gold', 1400], ['u_s', 'supporter', 650]])
      expect(await balance('u_s')).toBe(550)
      const runs = await Promise.all([payTopUps(sql), payTopUps(sql)])
      expect(runs.flat()).toHaveLength(3)
      expect(await payTopUps(sql)).toEqual([])
      expect([await balance('u_s'), await balance('u_g'), await balance('u_d')]).toEqual([GEM_PATREON.supporter, GEM_PATREON.gold, GEM_PATREON.diamond])
      expect(await ledgerSum('u_g')).toBe(GEM_PATREON.gold)
    })

    it('leaves out who was credited at the new amounts, a credit landing beside it included', async () => {
      const supporters = supporterStore(sql)
      await sql`insert into users (id, patreon_id) values ('u_new', 'p-n'), ('u_s', 'p-s')`
      await oldCharge('s', 550, 'u_s')
      // 1,200 is Supporter's now and was Gold's: the charge's kept tier tells them apart.
      await Promise.all([supporters.patreonCharge({ ...at('n', '13'), tier: 'supporter' }), payTopUps(sql)])
      await payTopUps(sql)
      expect(await balance('u_new')).toBe(1200)
      expect(await balance('u_s')).toBe(1200)
      // The old patron upgrades the same month: no second credit, no second top-up.
      await supporters.patreonCharge({ ...at('s', '20'), lifetime: 5000, tier: 'gold' })
      expect(await payTopUps(sql)).toEqual([])
      expect(await balance('u_s')).toBe(1200)
    })

    it("pays a patron who only linked after it, at the next run, and no other month's", async () => {
      const supporters = supporterStore(sql)
      await sql`insert into users (id) values ('u_late'), ('u_nov')`
      await oldCharge('l', 1200, null)
      await sql`insert into donations (provider, ref, patreon_id, user_id, amount, currency, points, paid_at, gems) values ('patreon', 'patreon:v:2026-11-28T12:00:00.000Z', 'p-v', 'u_nov', 500, 'usd', 0, now(), 550)`
      await sql.begin((tx) => moveGems(tx, 'u_nov', 550, 'patreon', 'patreon-gems:v:2026-11'))
      expect(await payTopUps(sql)).toEqual([])
      await supporters.linkPatreon('u_late', 'p-l')
      expect(await balance('u_late')).toBe(1200)
      expect((await payTopUps(sql)).map((t) => t.userId)).toEqual(['u_late'])
      expect(await balance('u_late')).toBe(2600)
      expect(await balance('u_nov')).toBe(550)
      expect(await sql`select reason from gem_ledger where ref = ${topUpRef('u_late')}`).toEqual([{ reason: 'patreon' }])
    })

    it('waits for a hand: a fresh boot (the migrations, the jobs a store starts) pays nobody', async () => {
      await sql`insert into users (id) values ('u_s')`
      await oldCharge('s', 550, 'u_s')
      const { migrate } = await import('./db')
      await migrate(sql, new URL('../migrations/', import.meta.url))
      await supporterStore(sql).ogGifts()
      expect(await balance('u_s')).toBe(550)
    })
  })

  it('sells the Coleção Completa at what the account lacks, once', async () => {
    await sql`insert into users (id) values ('u_a')`
    await sql.begin((tx) => moveGems(tx, 'u_a', 5000, 'grant', 'grant:test'))
    await gems.buyBundle('u_a', 'christmasPack')
    expect(await balance('u_a')).toBe(3800)
    const [one, two] = await Promise.all([gems.buyBundle('u_a', 'christmasCollection'), gems.buyBundle('u_a', 'christmasCollection')])
    expect([one.ok, two.ok].sort()).toEqual([false, true])
    expect(await balance('u_a')).toBe(3800 - 1790)
    expect((await gems.status('u_a')).owned).toHaveLength(16)
  })

  it('credits Patreon gems at most once a month, at its first charge’s tier', async () => {
    const supporters = supporterStore(sql)
    await supporters.linkPatreon('u_a', '42')
    const charge = { ref: 'patreon:m1:2026-11-03T12:00:00.000Z', member: 'm1', patron: '42', lifetime: 500, entitled: 500, currency: 'usd', tier: 'supporter' as const }
    await supporters.patreonCharge(charge)
    // Dropped to nothing and pledged again at Gold the same month: a new charge, no more gems.
    await supporters.patreonCharge({ ...charge, ref: 'patreon:m1:2026-11-20T12:00:00.000Z', lifetime: 2500, entitled: 2000, tier: 'gold' })
    expect(await balance('u_a')).toBe(GEM_PATREON.supporter)
    expect(await sql`select ref from gem_ledger`).toEqual([{ ref: 'patreon-gems:m1:2026-11' }])
    // Next month's charge brings the month's gems.
    await supporters.patreonCharge({ ...charge, ref: 'patreon:m1:2026-12-03T12:00:00.000Z', lifetime: 4500, entitled: 2000, tier: 'gold' })
    expect(await balance('u_a')).toBe(GEM_PATREON.supporter + GEM_PATREON.gold)
  })
})
