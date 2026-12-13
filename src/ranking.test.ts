import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dailyChallenge } from './game/challenge'
import type { RunResult } from './game/ranking'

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
