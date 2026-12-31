import { describe, expect, it, vi } from 'vitest'
import { createApp, type AppDeps } from './app'
import type { BoardQuery } from './ranking'

/** What `GET /boards/:difficulty?by=win` takes (WAV-274). No database: the board answers empty. */
const nothing = new Proxy({}, { get: () => () => Promise.resolve(null) })
const UNUSED = ['store', 'gifts', 'friends', 'supporters', 'gems', 'festival', 'candyGoal', 'presentGoal', 'suggestions', 'bugReports', 'discord', 'admin', 'creators', 'arena', 'coop', 'realm', 'claw', 'safari', 'dig', 'corner', 'chalet'] as const

const board = vi.fn(async (_query: BoardQuery) => ({ entries: [], me: null, total: 0 }))

const app = createApp({
  ...(Object.fromEntries(UNUSED.map((k) => [k, nothing])) as unknown as AppDeps),
  donate: null,
  gemCheckout: null,
  patreon: null,
  ranking: { board } as unknown as AppDeps['ranking'],
  moderation: { banned: async () => false } as unknown as AppDeps['moderation'],
  verify: async (token) => token,
  allowedOrigin: () => true,
  ping: async () => true,
  report: () => {},
  webhooks: { stripePaymentLink: null, patreonCurrency: 'USD' },
})

const status = async (query: string) => (await app.request(`/boards/hard?${query}`, { headers: { Authorization: 'Bearer u' } })).status

describe('the fastest win boards’ route', () => {
  it('answers the live periods of both modes, and the survival boards as ever', async () => {
    for (const period of ['day', 'week', 'all']) for (const mode of ['standard', 'legend']) {
      expect(await status(`by=win&period=${period}&mode=${mode}`)).toBe(200)
      expect(board).toHaveBeenLastCalledWith({ by: 'win', mode, difficulty: 'hard', period, starter: null, friends: false, viewer: 'u' })
    }
    expect(await status('period=all&starter=squirtle&friends=1')).toBe(200)
    expect(board).toHaveBeenLastCalledWith({ by: 'survival', mode: 'standard', difficulty: 'hard', period: 'all', starter: 'squirtle', friends: true, viewer: 'u' })
  })

  it('refuses what those boards don’t have', async () => {
    for (const query of ['by=win&period=era1', 'by=win&period=all&starter=squirtle', 'by=win&period=all&friends=1', 'by=kills&period=all']) expect(await status(query), query).toBe(400)
  })
})
