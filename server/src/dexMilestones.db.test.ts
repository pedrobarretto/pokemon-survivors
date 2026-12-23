import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GAME_SPECIES } from '../../src/data/species'
import { markCaught, markDefeated, type Pokedex } from '../../src/game/dex'
import { DEX_MILESTONES, milestoneGifts } from '../../src/game/dexMilestones'
import { applyGift } from '../../src/game/gifts'
import { EMPTY_SAVE, type Save } from '../../src/game/meta'
import type { Sql } from './db'
import { ownTestDatabase } from './testDatabase'

/**
 * The National Dex milestones' gifts through the saves' store against a real
 * Postgres: the throwaway database of `ARENA_TEST_DATABASE_URL`, like the
 * boards'. Skipped without it.
 */
const url = process.env.ARENA_TEST_DATABASE_URL

const full: Save = { ...EMPTY_SAVE, dex: [...GAME_SPECIES].reduce<Pokedex>((dex, n) => markCaught(markDefeated(dex, n), n), {}) }

const openAll = (save: Save): Save =>
  milestoneGifts(save).reduce((s, g) => {
    const out = applyGift(s, g)
    return out.status === 'applied' ? out.save : s
  }, save)

describe.skipIf(!url)('the National Dex milestones’ gifts (Postgres)', () => {
  let sql: Sql

  beforeAll(async () => {
    const { connect, migrate } = await import('./db')
    sql = connect(await ownTestDatabase(url!, 'dex_milestones'), 4)
    await migrate(sql, new URL('../migrations/', import.meta.url))
  })

  afterAll(async () => {
    await sql?.end()
  })

  it('pay an account once when two devices push at the same time, and keep the title', async () => {
    const { saveStore } = await import('./db')
    const store = saveStore(sql)
    const start = await store.push('milestones', { save: full, base: null, build: null })
    const push = { save: openAll(start.save), base: start.revision, build: null }
    await Promise.all([store.push('milestones', push), store.push('milestones', push), store.push('milestones', push)])
    const { save } = await store.push('milestones', push)
    expect(save.wallet).toBe(60_000)
    expect(save.bag.lure.got).toBe(3)
    expect(save.incubator.quick.got).toBe(3)
    expect(save.titles).toEqual(['dexMaster'])
    expect(save.gifts).toHaveLength(DEX_MILESTONES.length)
    expect(milestoneGifts(save)).toEqual([])
  })
})
