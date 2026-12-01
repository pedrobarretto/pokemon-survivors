import { describe, expect, it } from 'vitest'
import type { DigHitAnswer } from '../net/realmApi'
import { DIG_NET, drainHits, reconnecting, type DrainDeps, type HitFailure, type QueuedHit } from './digSend'

const answer = (seq: number, end = false): DigHitAnswer => ({ seq, cells: [], crack: seq, freed: [], end: end ? { outcome: 'collapse', kept: [], buried: [], treasures: [], gifts: [], dry: 0 } : null })
const offline: HitFailure = { status: 0, error: 'offline' }
const refused: HitFailure = { status: 409, error: 'seq' }

/** A drain whose API answers from `script` (one entry per try, in order), with a clock that only moves on `wait`. */
const run = async (queue: QueuedHit[], script: (DigHitAnswer | HitFailure | ((hit: QueuedHit) => DigHitAnswer))[]) => {
  let clock = 0
  const sent: number[] = []
  const took: number[] = []
  const waits: number[] = []
  const waiting: (number | null)[] = []
  const deps: DrainDeps = {
    send: async (hit) => {
      sent.push(hit.seq)
      const next = script.shift()
      if (!next) throw new Error('no answer scripted')
      return typeof next === 'function' ? next(hit) : next
    },
    wait: async (ms) => {
      waits.push(ms)
      clock += ms
    },
    now: () => clock,
    alive: () => true,
    took: (a) => (took.push(a.seq), a.end !== null),
    waiting: (since) => waiting.push(since),
  }
  const got = await drainHits(queue, deps)
  return { got, sent, took, waits, waiting, queue }
}

const hits = (...seqs: number[]): QueuedHit[] => seqs.map((seq) => ({ seq, tool: 'pick', cell: seq }))

describe('drainHits', () => {
  it('sends each hit once, in order, when the API answers', async () => {
    const r = await run(hits(1, 2, 3), [answer(1), answer(2), answer(3)])
    expect(r.got).toEqual({ kind: 'idle' })
    expect(r.sent).toEqual([1, 2, 3])
    expect(r.took).toEqual([1, 2, 3])
    expect(r.waits).toEqual([])
  })

  it('sends a hit that never arrived again under the same number, and loses none after it', async () => {
    const r = await run(hits(1, 2), [offline, offline, answer(1), answer(2)])
    expect(r.got).toEqual({ kind: 'idle' })
    expect(r.sent).toEqual([1, 1, 1, 2])
    expect(r.took).toEqual([1, 2])
    expect(r.waits).toEqual(DIG_NET.backoff.slice(0, 2))
    expect(r.queue).toEqual([])
  })

  it('retries a rate limit or a server hiccup too', async () => {
    const r = await run(hits(1), [{ status: 429, error: 'too many hits' }, { status: 503, error: 'offline' }, answer(1)])
    expect(r.got.kind).toBe('idle')
    expect(r.sent).toEqual([1, 1, 1])
  })

  it('says how long the head hit has waited, and clears it once answered', async () => {
    const r = await run(hits(1, 2), [offline, offline, answer(1), answer(2)])
    // Hit 1 waits from 0 through both retries; hit 2 starts its own clock after them.
    const since = DIG_NET.backoff[0] + DIG_NET.backoff[1]
    expect(r.waiting).toEqual([0, null, since, null])
  })

  it('gives up after the last pause and hands the failure back with the queue emptied', async () => {
    const tries = DIG_NET.backoff.length + 1
    const r = await run(hits(4, 5, 6), Array.from({ length: tries }, () => offline))
    expect(r.got).toEqual({ kind: 'refused', failure: offline, dropped: 3 })
    expect(r.sent).toEqual(Array.from({ length: tries }, () => 4))
    expect(r.queue).toEqual([])
    expect(r.waiting.at(-1)).toBeNull()
  })

  it('on a 409 drops the refused hit and every later one, and asks for a reload', async () => {
    const r = await run(hits(1, 2, 3, 4), [answer(1), refused])
    expect(r.got).toEqual({ kind: 'refused', failure: refused, dropped: 3 })
    expect(r.sent).toEqual([1, 2])
    expect(r.took).toEqual([1])
    expect(r.waits).toEqual([])
    expect(r.queue).toEqual([])
  })

  it('stops at the hit that ended the wall', async () => {
    const r = await run(hits(1, 2), [answer(1, true)])
    expect(r.got).toEqual({ kind: 'ended' })
    expect(r.took).toEqual([1])
  })

  it('stops where it is once the game closes', async () => {
    let open = true
    const queue = hits(1, 2)
    const got = await drainHits(queue, {
      send: async (hit) => ((open = false), answer(hit.seq)),
      wait: async () => {},
      now: () => 0,
      alive: () => open,
      took: () => false,
      waiting: () => {},
    })
    expect(got).toEqual({ kind: 'closed' })
    expect(queue).toHaveLength(2)
  })
})

describe('reconnecting', () => {
  it('shows only once a hit has waited past the threshold', () => {
    expect(reconnecting(null, 99_999)).toBe(false)
    expect(reconnecting(1_000, 1_000 + DIG_NET.slowMs - 1)).toBe(false)
    expect(reconnecting(1_000, 1_000 + DIG_NET.slowMs)).toBe(true)
  })

  it('waits less than one try of a hit, so a stalled hit shows before it is sent again', () => {
    expect(DIG_NET.slowMs).toBeLessThan(DIG_NET.timeoutMs)
  })
})
