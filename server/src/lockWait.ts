import { createHash } from 'node:crypto'
import postgres from 'postgres'
import type { TransactionSql } from 'postgres'
import type { Sql } from './db'

/**
 * How long the writes of a run wait on a row lock, and what the API does
 * while they wait (WAV-316). A transaction left open elsewhere held a run's
 * row for half an hour; each of its chunks' retries then waited on it up to
 * the 2-minute `statement_timeout`, the pool's 10 connections with them, and
 * `/health`, which asked through that pool, stopped answering. Now:
 *
 * - every transaction that writes a run (`lockedTx`) waits on a lock at most
 *   `LOCK_WAIT.timeout` (`set local`, so the transaction pooler's next client
 *   never inherits it): past it Postgres answers 55P03 (`isLockTimeout`), the
 *   transaction rolls back whole and the route answers a temporary refusal,
 *   which the game sends again;
 * - while one has waited `LOCK_WAIT.watchMs`, the blockers are read once on a
 *   connection of their own (`blockerWatch`), so the log says who held it,
 *   without any player's data;
 * - `/health` asks on a connection of its own too (`sideLink`, `healthPing`), which throws away a connection whose query outlived its deadline instead of cancelling it.
 */
export const LOCK_WAIT = {
  /** Postgres's `lock_timeout` inside a run's write. */
  timeout: '4s',
  /** How long a run's write waits before its blockers are read. */
  watchMs: 1500,
  /** One blockers' line per this many ms at most; the others are counted in the next. */
  logEveryMs: 60_000,
  /** How long the read of the blockers may take. */
  readMs: 1500,
} as const

/** Postgres's `lock_not_available`: a lock wait ran past `lock_timeout`. */
export const isLockTimeout = (err: unknown) => typeof err === 'object' && err !== null && 'code' in err && err.code === '55P03'

/** Starts watching the transaction of backend `pid` while it runs; the function returned stops it. */
export type Watch = (pid: number, what: string) => () => void

/**
 * `sql.begin` whose lock waits end after `LOCK_WAIT.timeout` (`set_config(…, true)`
 * is `set local`: it ends with the transaction). The same statement reads the
 * backend's pid, for `watch` (`blockerWatch`) to find who it waits on. `what`
 * names the write in the log: a fixed label, never an id.
 */
export const lockedTx = <T>(sql: Sql, what: string, fn: (tx: TransactionSql) => Promise<T>, watch?: Watch): Promise<T> =>
  sql.begin(async (tx) => {
    const [me] = await tx<{ pid: number }[]>`select set_config('lock_timeout', ${LOCK_WAIT.timeout}, true), pg_backend_pid() as pid`
    const stop = watch && me ? watch(me.pid, what) : () => {}
    try {
      return await fn(tx)
    } finally {
      stop()
    }
  }) as Promise<T>

/**
 * A connection of its own beside the pool (`max: 1`), for what must never
 * wait for the pool: `/health` and the blockers' read, through `sideLink`. It
 * skips postgres.js's array types lookup (`fetch_types`), whose failure on a
 * fresh connection nobody could catch (`openPool`): these queries send no
 * lists. `idle` closes it after that many idle seconds (0: kept open).
 */
export const sideConnection = (url: string, idle = 0) =>
  postgres(url, { max: 1, prepare: false, fetch_types: false, connect_timeout: 2, idle_timeout: idle, onnotice: () => {} })

/** How many thrown-away side connections may still be closing before a `sideLink` waits for one to close. */
export const SIDE_DROPPING = 2

export type SideLink = {
  /** Settles with `fallback` once `ms` passed, or with what the query gave (`fallback` if it failed). Never rejects. */
  ask: <T>(query: (sql: Sql) => postgres.PendingQuery<postgres.Row[]>, ms: number, then: (rows: postgres.Row[]) => T, fallback: T) => Promise<T>
  end: () => Promise<void>
}

/**
 * A side connection (`open`, `sideConnection`) that a query left unanswered
 * never wedges: past its deadline the connection is thrown away (ended at
 * once, its query rejected into the void) and the next ask opens a fresh one.
 * It never cancels: postgres.js's `cancel()` opens a connection of its own
 * whose failure (the database gone) nobody can catch, and the process would
 * end on it. While `most` thrown-away connections are still closing, an ask
 * waits for one to close (within its own deadline, else `fallback`), so a
 * database that never answers can't pile up connections.
 */
export const sideLink = (open: () => Sql, most = SIDE_DROPPING): SideLink => {
  let live: Sql | null = null
  const closing = new Set<Promise<void>>()
  const drop = (sql: Sql) => {
    if (live === sql) live = null
    const closed: Promise<void> = sql
      .end({ timeout: 0 })
      .catch(() => {})
      .then(() => void closing.delete(closed))
    closing.add(closed)
  }
  /** The live connection, opening one once fewer than `most` are closing; null if none could open by `until`. */
  const take = async (until: number): Promise<Sql | null> => {
    while (live === null && closing.size >= most) {
      const left = until - Date.now()
      if (left <= 0) return null
      let timer: ReturnType<typeof setTimeout> | undefined
      await Promise.race([...closing, new Promise<void>((resolve) => (timer = setTimeout(resolve, left)))])
      clearTimeout(timer)
    }
    return (live ??= open())
  }
  return {
    ask: (query, ms, then, fallback) =>
      new Promise((resolve) => {
        let sql: Sql | null = null
        let settled = false
        const timer = setTimeout(() => {
          settled = true
          resolve(fallback)
          if (sql) drop(sql)
        }, ms)
        const done = (value: typeof fallback) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(value)
        }
        take(Date.now() + ms)
          .then((taken) => {
            if (settled) return
            if (taken === null) return done(fallback)
            sql = taken
            query(taken).then(
              (rows) => {
                try {
                  done(then(rows))
                } catch {
                  done(fallback)
                }
              },
              () => done(fallback),
            )
          })
          .catch(() => done(fallback))
      }),
    end: async () => {
      const sql = live
      live = null
      await Promise.all([sql?.end({ timeout: 1 }).catch(() => {}), ...closing])
    },
  }
}

/** How long `/health` waits for the database's answer: well under the image's HEALTHCHECK timeout (5 s). */
export const HEALTH_MS = 2000

/**
 * Whether the database answers `select 1` on `side` within `ms`: what `/health`
 * says. Asks made while one is on its way share its answer, so health checks
 * never stack queries.
 */
export const healthPing = (side: SideLink, ms = HEALTH_MS) => {
  let flight: Promise<boolean> | null = null
  return () => (flight ??= side.ask((sql) => sql`select 1`, ms, () => true, false).finally(() => { flight = null }))
}

/**
 * A label for a query's text safe to log: its verb, the first table it names
 * and a hash of the text with every literal taken out. No value of the query
 * (literals, numbers, comments) is in it, so no player's id or name either;
 * the hash tells the same statement apart when it comes back.
 */
export const queryLabel = (text: string | null): string | null => {
  if (text === null || text.trim() === '') return null
  if (text.startsWith('<')) return 'hidden'
  const bare = text
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\$([a-z_]*)\$[\s\S]*?\$\1\$/gi, '?')
    .replace(/'(?:[^']|'')*'?/g, '?')
    .replace(/"(?:[^"]|"")*"?/g, (q) => (/^"[a-z_][a-z0-9_]*"$/i.test(q) ? q.slice(1, -1) : '?'))
    .replace(/\b\d+(\.\d+)?\b/g, '?')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
  const verb = bare.match(/^[a-z]+/)?.[0] ?? 'other'
  const table = bare.match(/\b(?:from|into|update|table)\s+([a-z_][a-z0-9_.]*)/)?.[1]
  const hash = createHash('sha256').update(bare).digest('hex').slice(0, 10)
  return `${verb}${table ? ` ${table}` : ''} #${hash}`
}

type BlockerRow = {
  pid: number
  state: string | null
  xact_age: number | null
  state_age: number | null
  application_name: string | null
  wait_event_type: string | null
  wait_event: string | null
  backend_type: string | null
  query: string | null
  waiting_on: string | null
}

/** A blocker as logged: no query text, only its `queryLabel`. Ages in seconds. */
export const blockerLine = (r: BlockerRow) => ({
  pid: r.pid,
  state: r.state,
  xactAge: r.xact_age === null ? null : Math.round(r.xact_age),
  stateAge: r.state_age === null ? null : Math.round(r.state_age),
  app: r.application_name,
  wait: r.wait_event_type ? `${r.wait_event_type}:${r.wait_event ?? ''}` : null,
  backend: r.backend_type,
  query: queryLabel(r.query),
})

/**
 * Watches a run's write (`Watch`, for `lockedTx`): once it has waited
 * `LOCK_WAIT.watchMs`, reads on `side` (never the pool) who blocks its backend
 * (`pg_blocking_pids`) and logs one line, at most once per
 * `LOCK_WAIT.logEveryMs` (the lines skipped are counted in the next) and one
 * read at a time. It reads while the wait is still on: after 55P03 there is
 * nothing left to see. Whatever goes wrong here is only logged; the write
 * never waits on it.
 */
export const blockerWatch = (side: SideLink, log: (line: string) => void = console.warn, now = () => Date.now()): Watch => {
  let lastLog = -Infinity
  let skipped = 0
  let reading = false
  const read = async (pid: number, what: string, since: number) => {
    if (reading || now() - lastLog < LOCK_WAIT.logEveryMs) return void skipped++
    reading = true
    try {
      const rows = await side.ask(
        (sql) => sql`
          select b.pid, b.state, extract(epoch from now() - b.xact_start)::float8 as xact_age, extract(epoch from now() - b.state_change)::float8 as state_age,
            b.application_name, b.wait_event_type, b.wait_event, b.backend_type, b.query,
            (select w.wait_event from pg_stat_activity w where w.pid = ${pid}::int) as waiting_on
          from pg_stat_activity b where b.pid = any(pg_blocking_pids(${pid}::int))`,
        LOCK_WAIT.readMs,
        (r) => r as unknown as BlockerRow[],
        null,
      )
      if (rows === null) return log(`lock wait: ${what} waited ${now() - since} ms; its blockers couldn't be read`)
      if (rows.length === 0) return
      lastLog = now()
      log(`lock wait: ${JSON.stringify({ what, waitedMs: now() - since, lock: rows[0]?.waiting_on ?? null, blockers: rows.map(blockerLine), skipped })}`)
      skipped = 0
    } catch (err) {
      log(`lock wait: reading the blockers failed (${err instanceof Error ? err.message : 'unknown'})`)
    } finally {
      reading = false
    }
  }
  return (pid, what) => {
    const since = now()
    const timer = setTimeout(() => void read(pid, what, since), LOCK_WAIT.watchMs)
    timer.unref?.()
    return () => clearTimeout(timer)
  }
}

/**
 * Who may write a run now, in this process (WAV-316): one request per run at
 * a time (`key`: the account and the token, so another account's request
 * never takes a run's turn: it has a key of its own), and at most `most`
 * requests writing runs at once, so runs waiting on a lock never take the
 * pool from every other route. A request that finds its run's turn taken, or
 * every turn taken, is refused at once (`enter` false) without touching the
 * pool. `leave` gives the turn back (a `finally`: success, error, or a client
 * that went away, once the server's own work on it ended).
 */
export const runTurns = (most: number) => {
  const held = new Set<string>()
  let writing = 0
  return {
    enter: (key: string | null): boolean => {
      if (writing >= most || (key !== null && held.has(key))) return false
      writing++
      if (key !== null) held.add(key)
      return true
    },
    leave: (key: string | null) => {
      writing--
      if (key !== null) held.delete(key)
    },
    writing: () => writing,
  }
}

export type RunTurns = ReturnType<typeof runTurns>
