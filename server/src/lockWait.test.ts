import { describe, expect, it, vi } from 'vitest'
import type { Sql } from './db'
import { queryLabel, runTurns, SIDE_DROPPING, sideLink } from './lockWait'

describe('the label of a blocker\'s query (WAV-316)', () => {
  it('keeps its verb and table, and none of its values', () => {
    const label = queryLabel(`select id from runs where user_id = 'user_2abc' and seed = 12345 /* who */ -- note\n for update`)
    expect(label).toMatch(/^select runs #[0-9a-f]{10}$/)
    expect(label).not.toMatch(/user_2abc|12345|who|note/)
    expect(queryLabel('update "runs" set stream_seq = $1 where id = $2')).toMatch(/^update runs #/)
    expect(queryLabel('insert into run_chunks (run_id) values ($1)')).toMatch(/^insert run_chunks #/)
    expect(queryLabel('COMMIT')).toMatch(/^commit #/)
  })

  it('tells the same statement apart from its values alone', () => {
    expect(queryLabel(`select 1 from users where id = 'a'`)).toBe(queryLabel(`select 1 from users where id = 'someone else'`))
    expect(queryLabel(`select 1 from users where id = 'a'`)).not.toBe(queryLabel(`select 1 from saves where id = 'a'`))
  })

  it('says nothing of a query it can\'t see', () => {
    expect(queryLabel(null)).toBeNull()
    expect(queryLabel('')).toBeNull()
    expect(queryLabel('<insufficient privilege>')).toBe('hidden')
  })
})

describe('a run\'s turns', () => {
  it('lets one request per run in at a time, and another account\'s request has a turn of its own', () => {
    const turns = runTurns(5)
    expect(turns.enter('a\nT')).toBe(true)
    expect(turns.enter('a\nT')).toBe(false)
    expect(turns.enter('b\nT')).toBe(true)
    turns.leave('a\nT')
    expect(turns.enter('a\nT')).toBe(true)
  })

  it('lets at most so many writes in at once, and a turn given back makes room', () => {
    const turns = runTurns(2)
    expect([turns.enter(null), turns.enter('a\nT'), turns.enter('b\nU'), turns.enter(null)]).toEqual([true, true, false, false])
    turns.leave(null)
    expect(turns.enter('b\nU')).toBe(true)
    expect(turns.writing()).toBe(2)
  })
})

describe('a side connection that never answers', () => {
  /** A connection whose queries never settle and whose end never finishes: a network path gone dead. */
  const deadPath = () => {
    const ends = { count: 0 }
    const sql = Object.assign(() => new Promise(() => {}), { end: () => (ends.count++, new Promise(() => {})) })
    return { sql: sql as unknown as Sql, ends }
  }

  it('throws each one away past its deadline, and stops opening new ones while so many are still closing', async () => {
    vi.useFakeTimers()
    try {
      const opened: ReturnType<typeof deadPath>[] = []
      const link = sideLink(() => {
        const path = deadPath()
        opened.push(path)
        return path.sql
      })
      const ask = () => link.ask((sql) => sql`select 1`, 500, () => true, false)
      for (let i = 0; i < SIDE_DROPPING + 3; i++) {
        const answer = ask()
        await vi.advanceTimersByTimeAsync(500)
        await expect(answer).resolves.toBe(false)
      }
      expect(opened).toHaveLength(SIDE_DROPPING)
      expect(opened.every((path) => path.ends.count === 1)).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})
