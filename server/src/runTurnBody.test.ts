import { describe, expect, it } from 'vitest'
import { createApp, type AppDeps } from './app'

/**
 * A run's turn and a slow upload (WAV-316): the body arrives whole before the
 * turn is taken, so requests still sending theirs (a phone's 4 MB result over
 * a slow link) hold no turn and every other run's write goes through. No
 * database: the stores answer as if every write were taken.
 */
const nothing = new Proxy({}, { get: () => () => Promise.resolve(null) })
/** The stores these routes never reach. */
const UNUSED = ['store', 'gifts', 'friends', 'supporters', 'gems', 'festival', 'candyGoal', 'presentGoal', 'suggestions', 'bugReports', 'discord', 'admin', 'creators', 'arena', 'coop', 'realm', 'claw', 'safari', 'dig', 'corner', 'chalet'] as const

const ranking = new Proxy(
  {
    startRun: async () => ({ token: '00000000-0000-4000-8000-000000000000', seed: 1 }),
    putChunk: async () => ({ ok: true, lag: 0 }),
  },
  { get: (target, key) => (key in target ? target[key as keyof typeof target] : () => Promise.resolve(null)) },
)

const app = createApp({
  ...(Object.fromEntries(UNUSED.map((k) => [k, nothing])) as unknown as AppDeps),
  donate: null,
  gemCheckout: null,
  patreon: null,
  ranking: ranking as unknown as AppDeps['ranking'],
  moderation: { banned: async () => false } as unknown as AppDeps['moderation'],
  verify: async (token) => token,
  allowedOrigin: () => true,
  ping: async () => true,
  report: () => {},
  webhooks: { stripePaymentLink: null, patreonCurrency: 'USD' },
})

/** A request body that sends its first byte now and the rest once `finish` is called. */
const slowBody = (text: string) => {
  let finish = () => {}
  const body = new ReadableStream<Uint8Array>({
    start: (controller) => {
      controller.enqueue(new TextEncoder().encode(text.slice(0, 1)))
      finish = () => {
        controller.enqueue(new TextEncoder().encode(text.slice(1)))
        controller.close()
      }
    },
  })
  return { body, finish: () => finish() }
}

const send = (path: string, method: string, as: string, body: BodyInit) =>
  app.request(path, { method, headers: { Authorization: `Bearer ${as}`, 'Content-Type': 'application/json' }, body, duplex: 'half' } as RequestInit)

describe("a run's turn and a slow upload", () => {
  it('holds no turn while a body arrives: five slow uploads open, another run write goes through', async () => {
    // One account opening five run starts that send their bodies slowly: every turn there is, under the old order.
    const slow = Array.from({ length: 5 }, () => slowBody(JSON.stringify({ challenge: null })))
    const pending = slow.map(({ body }) => send('/runs', 'POST', 'slow-account', body))
    await new Promise((resolve) => setTimeout(resolve, 50))

    const chunk = { from: 0, to: 900, moves: [0, 900], events: [] }
    const other = await send('/runs/00000000-0000-4000-8000-000000000001/chunks/0?busy=503', 'PUT', 'someone-else', JSON.stringify(chunk))
    expect(other.status).toBe(200)
    const start = await send('/runs', 'POST', 'someone-else', JSON.stringify({}))
    expect(start.status).toBe(201)

    // The slow ones, once their bodies are in, go through too.
    for (const { finish } of slow) finish()
    expect((await Promise.all(pending)).map((res) => res.status)).toEqual([201, 201, 201, 201, 201])
  })
})
