import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dailyChallenge } from './game/challenge'
import type { RunResult } from './game/ranking'
import type { Recorder, Replay } from './game/replay'

vi.mock('./account', () => ({
  API_URL: 'https://api.test',
  accountUserId: () => 'u',
  accountHandle: () => 'ash',
  sessionToken: async () => 'session',
  storedRef: () => null,
  storeRef: () => {},
}))
vi.mock('./analytics', () => ({ track: () => {} }))

const DAY = '2026-12-04'
const C = dailyChallenge(DAY)

const result: RunResult = { starter: C.starter, stage: 0, branch: null, difficulty: C.difficulty, time: 2100, outcome: 'death', level: 60, kills: 3000, version: 'test' }

/** The queue as the game leaves it: the challenge run's result, waiting for the API since `ago` ms. */
const queued = (ago: number | null) => [{ userId: 'u', token: 'T1', result, replay: { rules: 1, start: {}, moves: [], events: [] }, day: DAY, streamed: true, ...(ago === null ? {} : { at: Date.now() - ago }) }]

const storage = (items: Record<string, string>) => ({
  getItem: (k: string) => items[k] ?? null,
  setItem: (k: string, v: string) => void (items[k] = v),
  removeItem: (k: string) => void delete items[k],
})

/** The API: the run's report times out (a slow upload) and a new ticket is dealt to whoever asks. */
const laggy = () =>
  vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/runs/T1') && init?.method === 'PUT') throw new DOMException('signal timed out', 'TimeoutError')
    if (url.endsWith('/runs') && init?.method === 'POST') return new Response(JSON.stringify({ token: 'T2', seed: C.seed }), { status: 201 })
    return new Response('{}', { status: 404 })
  })

const asked = (fetch: ReturnType<typeof laggy>) => fetch.mock.calls.filter(([url, init]) => url.endsWith('/runs') && init?.method === 'POST').length

describe('a challenge result still on its way (WAV-268)', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('holds up the next challenge ticket, whose token would replace the run\'s on the API', async () => {
    const fetch = laggy()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('localStorage', storage({ 'ps:runs': JSON.stringify(queued(30_000)) }))
    const { prefetchRanked } = await import('./ranking')
    expect(await prefetchRanked(DAY)).toBeNull()
    // It tried the report first, and it stays queued for the next try.
    expect(fetch.mock.calls.some(([url, init]) => url.endsWith('/runs/T1') && init?.method === 'PUT')).toBe(true)
    expect(localStorage.getItem('ps:runs')).toContain('"T1"')
    expect(asked(fetch)).toBe(0)
  })

  it('lets the ticket come once the result got through', async () => {
    const fetch = vi.fn(async (url: string, init?: RequestInit) =>
      url.endsWith('/runs/T1') ? new Response(JSON.stringify({ ranks: { day: 1, week: 1, all: 1 }, challenge: null, listed: true }), { status: 200 }) : laggy()(url, init),
    )
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('localStorage', storage({ 'ps:runs': JSON.stringify(queued(30_000)) }))
    const { prefetchRanked } = await import('./ranking')
    expect(await prefetchRanked(DAY)).toMatchObject({ seed: C.seed })
  })

  it('stops holding it after a while, or for an entry an older build queued, so a result the API never takes can\'t leave every run unranked', async () => {
    for (const ago of [11 * 60_000, null]) {
      vi.resetModules()
      const fetch = laggy()
      vi.stubGlobal('fetch', fetch)
      vi.stubGlobal('localStorage', storage({ 'ps:runs': JSON.stringify(queued(ago)) }))
      const { prefetchRanked } = await import('./ranking')
      expect(await prefetchRanked(DAY)).toMatchObject({ seed: C.seed })
    }
  })

  it('gives a long run\'s report time to upload', async () => {
    const { reportTimeout } = await import('./ranking')
    expect(reportTimeout(1_000)).toBe(10_000 + 123)
    // A 35-minute replay (~260 KB) on a phone's weak upload.
    expect(reportTimeout(260_000)).toBeGreaterThan(40_000)
    expect(reportTimeout(50_000_000)).toBe(120_000)
  })
})

/** A ranked run's chunks while the API answers busy (WAV-316), on the page's clock faked. */
describe('a run\'s chunks while the API is busy', () => {
  const recorder = (ticks: number): Recorder => ({ replay: { rules: 1, start: {} as Replay['start'], moves: Array.from({ length: ticks / 900 }, (_, k) => [k % 5, 900]).flat(), events: [] }, tick: ticks, view: { w: 480, h: 270 } })

  /** The API: a ticket for whoever asks, the run's start, and its chunks answered by `chunk` (by call), each sent logged with its time. */
  const api = (chunk: (n: number, seq: number) => Response | 'lost') => {
    const sent: { at: number; seq: number; body: string; url: string }[] = []
    const stored = new Map<number, string>()
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/runs') && init?.method === 'POST') return new Response(JSON.stringify({ token: 'T', seed: 7 }), { status: 201 })
      if (url.endsWith('/runs/T/start')) return new Response(null, { status: 204 })
      const m = url.match(/\/runs\/T\/chunks\/(\d+)/)
      if (m && init?.method === 'PUT') {
        const seq = Number(m[1])
        sent.push({ at: Date.now(), seq, body: String(init.body), url })
        const answer = chunk(sent.length, seq)
        // The API takes it either way; only its answer may be lost.
        if (answer === 'lost' || answer.status === 200) {
          if (stored.has(seq) && stored.get(seq) !== init.body) throw new Error('a different chunk under a seq already taken')
          stored.set(seq, String(init.body))
        }
        if (answer === 'lost') throw new DOMException('signal timed out', 'TimeoutError')
        return answer
      }
      return new Response('{}', { status: 404 })
    })
    return { fetch, sent, stored }
  }

  const busy = () => new Response(JSON.stringify({ error: 'busy' }), { status: 503, headers: { 'Retry-After': '2' } })
  const took = () => new Response(JSON.stringify({ lag: 0 }), { status: 200 })

  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: 0 })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const playing = async (fetch: ReturnType<typeof api>['fetch']) => {
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('localStorage', storage({}))
    const { prefetchRanked, startRanked } = await import('./ranking')
    await prefetchRanked(null)
    const start = await startRanked(null)
    return start!.ranked
  }

  it('sends a chunk again after a busy answer, waiting longer each time up to a cap, drawn at random, never below Retry-After', async () => {
    const draws = [0, 0.99, 0.5, 0, 0.99, 0.5, 0, 0.99]
    vi.spyOn(Math, 'random').mockImplementation(() => draws.shift() ?? 0.5)
    const { fetch, sent } = api((n) => (n <= 8 ? busy() : took()))
    const ranked = await playing(fetch)
    ranked.stream(recorder(900))
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    const waits = sent.slice(1).map((s, i) => s.at - sent[i]!.at)
    // 2 s, 4 s, 8 s, 16 s, 30 s (the cap), 30 s…, each between half and all of it, never under the 2 s Retry-After.
    expect(waits).toEqual([2000, 3980, 6000, 8000, 29_850, 22_500, 15_000, 29_850])
    expect(sent.every((s) => s.seq === 0 && s.url.endsWith('?busy=503'))).toBe(true)
  })

  it('sends a queued result again on its own after a busy answer, backing off, until the API takes it', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const at: number[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (!url.endsWith('/runs/T1') || init?.method !== 'PUT') return new Response('{}', { status: 404 })
        at.push(Date.now())
        return at.length <= 3 ? busy() : new Response(JSON.stringify({ ranks: { day: 1, week: 1, all: 1 }, challenge: null, listed: true }), { status: 200 })
      }),
    )
    vi.stubGlobal('localStorage', storage({ 'ps:runs': JSON.stringify(queued(0)) }))
    const { flushRuns } = await import('./ranking')
    await flushRuns()
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    // 4 s, 8 s, 16 s, each three quarters of it here.
    expect(at.slice(1).map((t, i) => t - at[i]!)).toEqual([3000, 6000, 12_000])
    // Taken: off the queue.
    expect(localStorage.getItem('ps:runs')).toBeNull()
  })

  it('loses no chunk, sends none out of order and has none taken twice, an answer lost after the API took it included', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    // Busy three times, then chunk 1's answer is lost on its way back, then all goes through.
    const { fetch, sent, stored } = api((n) => (n <= 3 ? busy() : n === 5 ? 'lost' : took()))
    const ranked = await playing(fetch)
    for (let k = 1; k <= 4; k++) {
      ranked.stream(recorder(900 * k))
      await vi.advanceTimersByTimeAsync(15_000)
    }
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(sent.map((s) => s.seq)).toEqual([0, 0, 0, 0, 1, 1, 2, 3])
    expect([...stored.keys()]).toEqual([0, 1, 2, 3])
    expect([...stored.values()].map((b) => (JSON.parse(b) as { from: number; moves: number[] }).moves)).toEqual([[0, 900], [1, 900], [2, 900], [3, 900]])
  })
})

describe('a fastest win board (WAV-274)', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal('localStorage', storage({}))
  })

  afterEach(() => vi.unstubAllGlobals())

  const filter = { by: 'win', mode: 'legend', difficulty: 'hard', period: 'week', starter: null, friends: false } as const
  const answering = (body: object) => vi.fn(async (_url: string) => new Response(JSON.stringify(body)))

  it('asks for the win board and takes one that says so', async () => {
    const fetch = answering({ entries: [], me: null, total: 0, by: 'win' })
    vi.stubGlobal('fetch', fetch)
    const { fetchBoard } = await import('./ranking')
    expect(await fetchBoard(filter)).toEqual({ entries: [], me: null, total: 0, by: 'win' })
    expect(fetch.mock.calls[0]![0]).toBe('https://api.test/boards/hard?period=week&by=win&mode=legend')
  })

  it('never shows an older API’s survival board in its place', async () => {
    vi.stubGlobal('fetch', answering({ entries: [], me: null, total: 0 }))
    const { fetchBoard } = await import('./ranking')
    expect(await fetchBoard(filter)).toBeNull()
    expect(await fetchBoard({ ...filter, by: 'survival' })).not.toBeNull()
  })
})
