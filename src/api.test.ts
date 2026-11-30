import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiCall, TIMEOUT_MS } from './api'
import { timeoutSignal } from './net/timeout'

vi.mock('./account', () => ({ API_URL: 'https://api.test', sessionToken: async () => 'token' }))
vi.mock('./net/timeout', () => ({ timeoutSignal: vi.fn(() => new AbortController().signal) }))


afterEach(() => {
  vi.unstubAllGlobals()
  vi.mocked(timeoutSignal).mockClear()
})

describe('apiCall', () => {
  it('waits the default time unless the call asks for its own', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))
    await apiCall('/a')
    await apiCall('/b', { method: 'POST', body: { x: 1 }, auth: true, timeoutMs: 3_000 })
    expect(vi.mocked(timeoutSignal).mock.calls).toEqual([[TIMEOUT_MS], [3_000]])
  })

  it('answers status 0 when the wait runs out', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new DOMException('signal timed out', 'TimeoutError'))))
    expect(await apiCall('/slow', { timeoutMs: 1 })).toEqual({ status: 0, body: null })
  })
})
