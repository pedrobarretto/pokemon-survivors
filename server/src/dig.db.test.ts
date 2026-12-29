import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DIG_FOSSIL_FAMILIES } from '../../src/data/digTreasures'
import { brasiliaDay, weekStart } from '../../src/game/day'
import { DIG_LEGENDS } from '../../src/realm/games/digLegends'
import { DIG, shapeCells, type DigWall } from '../../src/realm/games/dig.rules'
import { digStore } from './dig'
import type { Sql } from './db'
import { applyDeeds } from './realmDeeds'
import { ownTestDatabase } from './testDatabase'

/**
 * The Escavação's store against a real Postgres: set `REALM_TEST_DATABASE_URL`
 * to a throwaway database (it's wiped). Skipped without it, like the claw's.
 */
const url = process.env.REALM_TEST_DATABASE_URL

describe.skipIf(!url)('escavação (Postgres)', () => {
  let sql: Sql
  let dig: ReturnType<typeof digStore>
  const now = () => new Date('2026-11-10T15:00:00Z')
  /** The store under test on fixed dice: the same wall every run, and no legend's treasure by chance (a roll of 1 never falls under one). */
  const storeOn = (dice: { roll?: number; seed?: number } = {}) =>
    digStore(sql, { closed: async () => false, earn: (userId, deeds) => sql.begin((tx) => applyDeeds(tx, userId, deeds, brasiliaDay(now()))).then(() => undefined), now, roll: () => dice.roll ?? 1, seed: () => dice.seed ?? 7 })

  const started = async (base: number | null = null, partner: string | null = null) => {
    const got = await dig.start('u_ash', base, partner)
    if (!got.ok) throw new Error(got.error)
    return got
  }

  /** Reads what the client must never see, straight from the store. */
  const hidden = async (id: string) => (await sql<{ built: { wall: DigWall } }[]>`select built from dig_walls where id = ${id}::uuid`)[0]!.built.wall

  /** Digs the treasure at `index` out fully with picks, from where the wall stands. */
  const digOut = async (id: string, t: number, start: number): Promise<number> => {
    let seq = start
    const wall = await hidden(id)
    const treasure = wall.treasures[t]!
    for (const { col, row } of shapeCells(treasure.id)) {
      const i = (treasure.y + row) * DIG.cols + treasure.x + col
      const left = wall.depths[i] ?? 1
      for (let k = 0; k < left; k++) {
        seq++
        const got = await dig.hit('u_ash', id, seq, 'pick', i)
        if (!got.ok) throw new Error(got.error)
      }
    }
    return seq
  }

  /** What reached the Estampas: the deed counts and the stamps. */
  const book = async () => ({
    deeds: Object.fromEntries((await sql<{ deed: string; count: number }[]>`select deed, count from realm_deeds where user_id = 'u_ash'`).map((r) => [r.deed, r.count])),
    stamps: (await sql<{ stamp: string }[]>`select stamp from realm_stamps where user_id = 'u_ash' order by stamp`).map((r) => r.stamp),
  })

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'dig'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
    // Every migration on a database of its own: well past vitest's 10 s on a busy machine.
  }, 120_000)

  beforeEach(async () => {
    await sql`truncate dig_walls, dig_hits, dig_progress, furniture_owned, gifts, saves, users cascade`
    dig = storeOn()
    await sql`insert into users (id, handle, name) values ('u_ash', 'ash', 'Ash')`
    await sql`insert into users (id) values ('u_nohandle')`
    await sql`insert into saves (user_id, version, revision, data) values ('u_ash', 1, 3, ${sql.json({ version: 1, partner: 'squirtle', wallet: 3000, spent: 0 })})`
  })

  afterAll(async () => {
    await sql?.end()
  })

  it('needs a handle', async () => {
    expect(await dig.start('u_nohandle', null, null)).toEqual({ ok: false, error: 'profile' })
    expect(await dig.state('u_nohandle')).toBeNull()
  })

  it('charges the free wall once, an open wall comes back uncharged, then ₽ from the stored save', async () => {
    const first = await started()
    expect(first.used).toBe(1)
    expect((await started()).wall.id).toBe(first.wall.id)
    expect(await dig.stop('u_ash', first.wall.id)).toMatchObject({ ok: true })
    expect(await dig.start('u_ash', null, null)).toEqual({ ok: false, error: 'stale' })
    expect(await dig.start('u_ash', 2, null)).toEqual({ ok: false, error: 'stale' })
    const paid = await started(3)
    expect(paid.paid?.revision).toBe(4)
    expect(paid.paid?.save.wallet).toBe(1000)
    expect(paid.paid?.save.spent).toBe(DIG.price)
    await dig.stop('u_ash', paid.wall.id)
    expect(await dig.start('u_ash', 4, null)).toEqual({ ok: false, error: 'funds' })
  })

  it('stops at the daily cap', async () => {
    await sql`insert into dig_walls (user_id, day, week, seed, built, left_layers, ended_at) select 'u_ash', ${brasiliaDay(now())}::date, ${weekStart(brasiliaDay(now()))}::date, 1, '{}'::jsonb, '[]'::jsonb, now() from generate_series(1, ${DIG.dailyCap})`
    expect(await dig.start('u_ash', 3, null)).toEqual({ ok: false, error: 'cap' })
  })

  it('keeps the layout off the client: a view holds no treasures and shows only opened cells', async () => {
    const { wall } = await started()
    expect(JSON.stringify(wall)).not.toContain('treasures')
    const state = await dig.state('u_ash')
    expect(JSON.stringify(state)).not.toContain('"treasures"')
    expect(state?.open?.id).toBe(wall.id)
  })

  it('answers a repeated hit from the store, and refuses a hit out of order', async () => {
    const { wall } = await started()
    const a = await dig.hit('u_ash', wall.id, 1, 'pick', 0)
    if (!a.ok) throw new Error(a.error)
    expect(a.answer.cells.length).toBe(1)
    expect(await dig.hit('u_ash', wall.id, 3, 'pick', 1)).toEqual({ ok: false, error: 'seq' })
    expect(await dig.hit('u_ash', wall.id, 1, 'pick', 50)).toEqual({ ok: true, answer: JSON.parse(JSON.stringify(a.answer)) })
    const row = (await sql<{ seq: number; crack: number }[]>`select seq, crack from dig_walls where id = ${wall.id}::uuid`)[0]!
    expect(row.seq).toBe(1)
    expect(row.crack).toBe(DIG.pick)
  })

  it('pays out in one go when the wall collapses, and answers a stop after that the same', async () => {
    const { wall } = await started()
    await sql`update dig_walls set crack = ${(await hidden(wall.id)).cap - 1} where id = ${wall.id}::uuid`
    const last = await dig.hit('u_ash', wall.id, 1, 'hammer', 0)
    if (!last.ok) throw new Error(last.error)
    expect(last.answer.end?.outcome).toBe('collapse')
    const repeat = await dig.stop('u_ash', wall.id)
    expect(repeat).toEqual({ ok: true, end: JSON.parse(JSON.stringify(last.answer.end)) })
    expect((await dig.hit('u_ash', wall.id, 2, 'pick', 1))).toEqual({ ok: false, error: 'over' })
  })

  it('rolls a dug-up legend shiny, and keeps burying it for an account with the legend but not its shiny (dice forced)', async () => {
    const store = (roll: number) => storeOn({ roll })
    const soft = new Array<number>(DIG.cols * DIG.rows).fill(1)
    const powers = { bigHammer: false, hold: 0, reveal: false, deepPick: false }
    /** A fresh day's free wall from `by`: the legend treasure it holds (or `force`d in), dug out alone, and the wall stopped with `by`'s dice. */
    const dugUp = async (by: ReturnType<typeof store>, force?: 'mysteryBox' | 'pinkDiamond') => {
      await sql`delete from dig_walls`
      const got = await by.start('u_ash', null, null)
      if (!got.ok) throw new Error(got.error)
      const wall = await hidden(got.wall.id)
      const held = wall.treasures.find((t) => t.id === 'mysteryBox' || t.id === 'pinkDiamond')
      const id = force ?? held?.id
      if (id === undefined) return { held: null, end: null }
      await sql`update dig_walls set built = ${sql.json({ wall: { ...wall, treasures: [{ id, x: 0, y: 0 }], depths: soft, cap: 500 }, powers, lacking: [] })}, left_layers = ${sql.json(soft)} where id = ${got.wall.id}::uuid`
      await digOut(got.wall.id, 0, 0)
      const end = await by.stop('u_ash', got.wall.id)
      if (!end.ok) throw new Error(end.error)
      return { held: held?.id ?? null, end: end.end }
    }
    const lucky = store(0)
    // Neither legend yet: Diancie's diamond takes the wall, and it comes shiny.
    const first = await dugUp(lucky)
    expect(first.held).toBe('pinkDiamond')
    expect(first.end?.kept).toEqual([{ id: 'pinkDiamond', prize: { kind: 'legend', legend: 'diancie' }, repeat: false, coins: 0, shiny: true }])
    expect(first.end?.gifts.map((g) => g.content)).toEqual([{ kind: 'legend', legend: 'diancie', shiny: true }])
    // A shiny Diancie on its way: the next wall goes to Meltan's box, shiny too (Melmetal is its form).
    const second = await dugUp(lucky)
    expect(second.held).toBe('mysteryBox')
    expect(second.end?.gifts.map((g) => g.content)).toEqual([{ kind: 'legend', legend: 'meltan', shiny: true }])
    // Both shinies on their way: nothing left to bury.
    expect((await dugUp(lucky)).held).toBeNull()

    // An account that caught Meltan and Diancie long ago, with Diancie's shiny only: the box comes back for the shiny.
    await sql`delete from gifts`
    await sql`update saves set data = ${sql.json({ version: 1, partner: 'squirtle', wallet: 3000, spent: 0, legends: { meltan: 1, diancie: 1 }, shinyStarters: { diancie: true } })} where user_id = 'u_ash'`
    const hunt = await dugUp(lucky)
    expect(hunt.held).toBe('mysteryBox')
    expect(hunt.end?.kept).toEqual([{ id: 'mysteryBox', prize: { kind: 'legend', legend: 'meltan' }, repeat: false, coins: 0, shiny: true }])
    expect(hunt.end?.gifts.map((g) => [g.content, g.reason])).toEqual([[{ kind: 'legend', legend: 'meltan', shiny: true }, { kind: 'path', path: 'meltan' }]])
    // A miss on the hunt pays the box's ₽, and the hunt goes on.
    await sql`delete from gifts`
    const miss = await dugUp(store(1), 'mysteryBox')
    expect(miss.end?.kept).toEqual([{ id: 'mysteryBox', prize: { kind: 'legend', legend: 'meltan' }, repeat: true, coins: DIG_LEGENDS.meltan.coins }])
    expect(miss.end?.gifts.map((g) => g.content)).toEqual([{ kind: 'coins', amount: DIG_LEGENDS.meltan.coins }])
    expect((await dugUp(lucky)).held).toBe('mysteryBox')
  })

  it('sends a treasure dug out as a keyed gift, and a lacked fossil as its family', async () => {
    // A wall that is one fossil only, dug out by the numbers the store holds.
    const { wall } = await started()
    const built = { wall: { ...(await hidden(wall.id)), treasures: [{ id: 'skullFossil' as const, x: 0, y: 0 }], depths: new Array<number>(DIG.cols * DIG.rows).fill(1), cap: 500 }, powers: { bigHammer: false, hold: 0, reveal: false, deepPick: false }, lacking: ['cranidos', 'shieldon', 'archen', 'tyrunt', 'amaura'] }
    await sql`update dig_walls set built = ${sql.json(built)}, left_layers = ${sql.json(new Array<number>(DIG.cols * DIG.rows).fill(1))} where id = ${wall.id}::uuid`
    const seq = await digOut(wall.id, 0, 0)
    const end = await dig.stop('u_ash', wall.id)
    if (!end.ok) throw new Error(end.error)
    expect(seq).toBeGreaterThan(0)
    expect(end.end.outcome).toBe('stopped')
    expect(end.end.kept).toEqual([{ id: 'skullFossil', prize: { kind: 'fossil', family: 'cranidos' }, repeat: false, coins: 0 }])
    expect(end.end.gifts.map((g) => g.content)).toEqual([{ kind: 'family', family: 'cranidos' }])
    expect((await sql<{ n: number }[]>`select count(*)::int as n from gifts where user_id = 'u_ash' and key like ${`dig:${wall.id}:%`}`)[0]!.n).toBe(1)
    expect((await sql<{ dry: number }[]>`select dry from dig_progress where user_id = 'u_ash'`)[0]!.dry).toBe(0)
  })

  it('counts a wall for the Estampas once, by what was dug out whole, and nothing for a wall left empty', async () => {
    const empty = await started()
    await dig.stop('u_ash', empty.wall.id)
    expect(await book()).toEqual({ deeds: {}, stamps: [] })
    await sql`delete from dig_walls where user_id = 'u_ash'`
    const { wall } = await started()
    const built = {
      wall: { ...(await hidden(wall.id)), golden: true, treasures: [{ id: 'skullFossil' as const, x: 0, y: 0 }, { id: 'nugget' as const, x: 8, y: 5 }], depths: new Array<number>(DIG.cols * DIG.rows).fill(1), cap: 500 },
      powers: { bigHammer: false, hold: 0, reveal: false, deepPick: false },
      lacking: [],
    }
    await sql`update dig_walls set built = ${sql.json(built)}, left_layers = ${sql.json(new Array<number>(DIG.cols * DIG.rows).fill(1))} where id = ${wall.id}::uuid`
    await digOut(wall.id, 1, await digOut(wall.id, 0, 0))
    const [a, b] = await Promise.all([dig.stop('u_ash', wall.id), dig.stop('u_ash', wall.id)])
    expect(a).toEqual(b)
    expect(a.ok && a.end.kept.length).toBe(2)
    expect(await book()).toEqual({ deeds: { 'dig:find': 2, 'dig:fossil': 1, 'dig:golden': 1 }, stamps: ['firstFind', 'fossilHunter', 'goldenVein'] })
  })

  it('pays a repeat fossil in ₽ instead of a family', async () => {
    await sql`update saves set data = ${sql.json({ version: 1, partner: 'squirtle', wallet: 0, spent: 0, hatched: { cranidos: { shiny: false } } })} where user_id = 'u_ash'`
    const { wall } = await started()
    const built = { wall: { ...(await hidden(wall.id)), treasures: [{ id: 'skullFossil' as const, x: 0, y: 0 }], depths: new Array<number>(DIG.cols * DIG.rows).fill(1), cap: 500 }, powers: { bigHammer: false, hold: 0, reveal: false, deepPick: false }, lacking: [] }
    await sql`update dig_walls set built = ${sql.json(built)}, left_layers = ${sql.json(new Array<number>(DIG.cols * DIG.rows).fill(1))} where id = ${wall.id}::uuid`
    await digOut(wall.id, 0, 0)
    const end = await dig.stop('u_ash', wall.id)
    if (!end.ok) throw new Error(end.error)
    expect(end.end.kept[0]).toMatchObject({ repeat: true, coins: 800 })
    expect(end.end.gifts.map((g) => g.content)).toEqual([{ kind: 'coins', amount: 800 }])
  })

  it('adds a dry wall to the streak and resets nothing when a guaranteed fossil gets buried', async () => {
    await sql`insert into dig_progress (user_id, dry) values ('u_ash', ${DIG.fossilGuarantee})`
    const { wall } = await started()
    const held = await hidden(wall.id)
    expect(held.guaranteed).toBe(true)
    await dig.stop('u_ash', wall.id)
    expect((await sql<{ dry: number }[]>`select dry from dig_progress where user_id = 'u_ash'`)[0]!.dry).toBe(DIG.fossilGuarantee)
  })

  it("buries the guaranteed fossil beside Meltan's box and Diancie's diamond, and pays both", async () => {
    // On these seeds the fossil found no room beside the legend's treasure, and the guarantee slipped a wall.
    const cases = [
      { seed: 3, box: 'mysteryBox', legends: { diancie: 1 }, shinyStarters: { diancie: true } },
      { seed: 11, box: 'mysteryBox', legends: { diancie: 1 }, shinyStarters: { diancie: true } },
      { seed: 3, box: 'pinkDiamond', legends: { meltan: 1 }, shinyStarters: { meltan: true } },
      { seed: 4, box: 'pinkDiamond', legends: { meltan: 1 }, shinyStarters: { meltan: true } },
    ] as const
    // Every fossil family hatched but Cranidos, so the wall owes its fossil.
    const hatched = Object.fromEntries(DIG_FOSSIL_FAMILIES.filter((f) => f !== 'cranidos').map((f) => [f, { shiny: false }]))
    const soft = new Array<number>(DIG.cols * DIG.rows).fill(1)
    for (const { seed, box, legends, shinyStarters } of cases) {
      await sql`delete from gifts`
      await sql`delete from dig_walls`
      await sql`insert into dig_progress (user_id, dry) values ('u_ash', ${DIG.fossilGuarantee}) on conflict (user_id) do update set dry = ${DIG.fossilGuarantee}`
      await sql`update saves set data = ${sql.json({ version: 1, partner: 'squirtle', wallet: 0, spent: 0, hatched, legends, shinyStarters })} where user_id = 'u_ash'`
      dig = storeOn({ roll: 0, seed })
      const { wall } = await started()
      const built = await hidden(wall.id)
      const at = (id: string) => built.treasures.findIndex((t) => t.id === id)
      expect(built.guaranteed).toBe(true)
      expect(at(box)).toBeGreaterThanOrEqual(0)
      expect(at('skullFossil')).toBeGreaterThanOrEqual(0)
      await sql`update dig_walls set built = jsonb_set(jsonb_set(built, '{wall,depths}', ${sql.json(soft)}), '{wall,cap}', '500'), left_layers = ${sql.json(soft)} where id = ${wall.id}::uuid`
      await digOut(wall.id, at('skullFossil'), await digOut(wall.id, at(box), 0))
      const end = await dig.stop('u_ash', wall.id)
      if (!end.ok) throw new Error(end.error)
      expect(end.end.kept.map((k) => k.id)).toEqual(expect.arrayContaining([box, 'skullFossil']))
      expect(end.end.gifts.map((g) => g.content)).toContainEqual({ kind: 'family', family: 'cranidos' })
      expect(end.end.dry).toBe(0)
    }
  })

  it('reads a Rock partner off the stored save, not the client', async () => {
    await sql`update saves set data = ${sql.json({ version: 1, partner: 'squirtle', wallet: 0, spent: 0, hatched: { aron: { shiny: false } } })} where user_id = 'u_ash'`
    const asked = await started(null, 'aron')
    expect(asked.wall.powers.hold).toBeGreaterThan(0)
    await dig.stop('u_ash', asked.wall.id)
    await sql`delete from dig_walls where user_id = 'u_ash'`
    await sql`update saves set data = ${sql.json({ version: 1, partner: 'squirtle', wallet: 0, spent: 0 })} where user_id = 'u_ash'`
    const cheat = await started(null, 'aron')
    expect(cheat.wall.powers.hold).toBe(0)
  })
})
