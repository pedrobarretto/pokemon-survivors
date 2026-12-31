import { DurableObject } from 'cloudflare:workers'
import type { CoopQueueRefusal, CoopQueueServerMessage } from '../../src/net/coopQueue'
import { LIMITS } from '../../src/net/protocol'
import { formPairs, parseCoopQueueMessage, parseMatches, remembered, spent, type CoopMatch, type CoopPair, type CoopTicket } from './coopQueue'
import type { Env } from './env'
import { HINT_HEADER, identify, isRecord, log, shardStub } from './shell'
import { SHARD_INDEXES, SHARD_REGIONS, shardName, type Shard } from './shards'
import { siteBuildReader } from './siteBuild'

/**
 * The co-op's public queue (`GET /coop/queue`): one Durable Object, its
 * tickets in memory (a restart drops the sockets, and the clients queue
 * again), shaped like the Arena's (`matchmakerObject.ts`). A socket's first
 * message is `queue` with its auth, checked like a room's `hello`. Every
 * second the rules (`coopQueue.ts`) pair whoever can play together; a pair's
 * room is reserved in a shard near the one who waited longest, an ordinary
 * co-op room on the settings they asked for, and both are told `matched`.
 *
 * Nobody is sent to a room alone: if one of the two went away while the room
 * was made, the other keeps its place in line, and the room, never announced,
 * expires empty. The pairs made are the only thing stored (`MATCHES`), so two
 * players who parted aren't handed to each other again.
 */

/** A socket's attachment: survives hibernation (an idle queue sleeps; a ticket keeps it awake). */
type Attachment = { id: string; hint: string | null }

/** How often the queue pairs and tells its tickets. */
const TICK_MS = 1000

/** A socket that hasn't queued within this long is closed. */
const QUEUE_TIMEOUT_MS = 10_000

/** Messages a socket may send per `RATE.window` ms before it is closed. */
const RATE = { max: 40, window: 10_000 } as const

/** The close codes: after `matched` (the client goes to its room), after a refusal (`CLOSE_CODES.refused`), and for a ticket gone quiet (the client, if it's still there, queues again). */
const CLOSE = { matched: 1000, refused: 4004, silent: 1001 } as const

/** Where the pairs made are stored. */
const MATCHES = 'matches'

const isAttachment = (v: unknown): v is Attachment => isRecord(v) && typeof v.id === 'string' && (v.hint === null || typeof v.hint === 'string')

const regionOf = (hint: string | null) => SHARD_REGIONS.find((r) => r === hint) ?? 'auto'

/** The co-op's matchmaker. A class only because the Durable Object runtime asks for one: a thin shell around the pure rules. */
export class CoopMatchmaker extends DurableObject<Env> {
  private readonly sockets = new Map<string, WebSocket>()
  private readonly tickets = new Map<string, CoopTicket>()
  /** Tickets whose room is being made: out of the pairing until it is (or fails, and they wait again). */
  private readonly placing = new Set<string>()
  private readonly authing = new Set<string>()
  private readonly rates = new Map<string, { since: number; n: number }>()
  private readonly site: ReturnType<typeof siteBuildReader>
  private matches: CoopMatch[] = []
  private timer: ReturnType<typeof setTimeout> | null = null

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.site = siteBuildReader(env.SIM_BUILD_URL)
    for (const ws of ctx.getWebSockets()) {
      const a: unknown = ws.deserializeAttachment()
      if (isAttachment(a)) this.sockets.set(a.id, ws)
    }
    void ctx.blockConcurrencyWhile(async () => {
      this.matches = remembered(parseMatches(await ctx.storage.get(MATCHES)), Date.now())
    })
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 })
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket]
    const id = crypto.randomUUID()
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ id, hint: request.headers.get(HINT_HEADER) || null } satisfies Attachment)
    this.sockets.set(id, server)
    setTimeout(() => {
      if (this.sockets.has(id) && !this.tickets.has(id) && !this.authing.has(id)) this.close(id, CLOSE.refused, 'refused')
    }, QUEUE_TIMEOUT_MS)
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const a: unknown = ws.deserializeAttachment()
    if (!isAttachment(a)) return
    this.sockets.set(a.id, ws)
    if (!this.admit(a.id)) return this.close(a.id, 4008, 'abuse')
    const msg = typeof raw === 'string' && raw.length <= LIMITS.message ? parseCoopQueueMessage(raw) : null
    if (!msg) return
    const mine = this.tickets.get(a.id)
    if (mine) mine.heard = Date.now()
    if (msg.t === 'hb') return
    if (msg.t === 'cancel') return this.close(a.id, CLOSE.matched, 'cancelled')
    if (msg.t === 'any') {
      if (mine) mine.any = true
      return
    }
    if (mine || this.authing.has(a.id)) return
    if (this.env.COOP_QUEUE === 'off') return this.refuse(a.id, 'closed')
    if (msg.auth.kind === 'guest' && this.env.ALLOW_GUESTS !== 'on') return this.refuse(a.id, 'auth')
    this.authing.add(a.id)
    const [identity, site] = await Promise.all([identify(this.env, msg.auth).catch(() => null), this.site.ask(msg.build)])
    this.authing.delete(a.id)
    if (!this.sockets.has(a.id)) return
    if (!identity) return this.refuse(a.id, 'auth')
    if (site !== null && msg.build !== site) return this.refuse(a.id, 'build')
    // One ticket per account, the newest: another tab, or this one back from a dropped connection whose old socket hasn't closed yet.
    for (const t of [...this.tickets.values()]) if (t.user === identity.id) this.refuse(t.conn, 'replaced')
    const now = Date.now()
    this.tickets.set(a.id, { conn: a.id, user: identity.id, build: msg.build, difficulty: msg.difficulty, any: msg.any, legend: msg.legend, avoid: msg.avoid, since: now, heard: now, hint: a.hint })
    log({ ev: 'coopQueue.joined', difficulty: msg.difficulty, any: msg.any, legend: msg.legend, account: identity.account, tickets: this.tickets.size })
    this.send(a.id, { t: 'queued', waited: 0 })
    this.schedule()
  }

  async webSocketClose(ws: WebSocket) {
    this.dropSocket(ws)
  }

  async webSocketError(ws: WebSocket) {
    this.dropSocket(ws)
  }

  private dropSocket(ws: WebSocket) {
    const a: unknown = ws.deserializeAttachment()
    if (!isAttachment(a)) return
    this.sockets.delete(a.id)
    this.rates.delete(a.id)
    this.forget(a.id)
  }

  /** A message's share of the socket's budget: false once it sent too many. */
  private admit(id: string) {
    const now = Date.now()
    const r = this.rates.get(id)
    if (!r || now - r.since >= RATE.window) {
      this.rates.set(id, { since: now, n: 1 })
      return true
    }
    r.n++
    return r.n <= RATE.max
  }

  private forget(id: string) {
    this.tickets.delete(id)
    this.placing.delete(id)
  }

  private send(id: string, msg: CoopQueueServerMessage) {
    try {
      this.sockets.get(id)?.send(JSON.stringify(msg))
    } catch {
      // Closing; its close event cleans up.
    }
  }

  private close(id: string, code: number, reason: string) {
    const ws = this.sockets.get(id)
    this.sockets.delete(id)
    this.rates.delete(id)
    this.forget(id)
    try {
      ws?.close(code, reason)
    } catch {
      // Already closed.
    }
  }

  private refuse(id: string, why: CoopQueueRefusal) {
    this.send(id, { t: 'refused', why })
    this.close(id, CLOSE.refused, 'refused')
  }

  /** The second's timer, while anyone waits. */
  private schedule() {
    if (this.timer !== null || this.tickets.size === 0) return
    this.timer = setTimeout(() => {
      this.timer = null
      this.step()
      this.schedule()
    }, TICK_MS)
  }

  /** One second of the queue: who went quiet, waited too long or is on an old build goes; the rest pair up or are told they still wait. */
  private step() {
    const now = Date.now()
    const { silent, tired } = spent([...this.tickets.values()], now)
    for (const t of silent) this.close(t.conn, CLOSE.silent, 'silent')
    for (const t of tired) this.refuse(t.conn, 'timeout')
    if (silent.length + tired.length > 0) log({ ev: 'coopQueue.dropped', silent: silent.length, timeout: tired.length })
    void this.site.ask()
    const site = this.site.known()
    if (site !== null) for (const t of [...this.tickets.values()]) if (t.build !== site) this.refuse(t.conn, 'build')
    const open = [...this.tickets.values()].filter((t) => !this.placing.has(t.conn))
    for (const p of formPairs(open, this.matches, now)) {
      for (const t of p.tickets) this.placing.add(t.conn)
      this.ctx.waitUntil(this.place(p))
    }
    for (const t of this.tickets.values()) this.send(t.conn, { t: 'queued', waited: Math.floor((now - t.since) / 1000) })
  }

  /** Reserves a pair's room (its region's shards in order) and tells both, if both are still there. */
  private async place(pair: CoopPair) {
    const region = regionOf(pair.hint)
    let code: string | null = null
    for (let index = 0; index < SHARD_INDEXES && code === null; index++) {
      const shard: Shard = { region, index }
      const made = await shardStub(this.env, shard)
        .create({ shard, build: pair.tickets[0].build, settings: pair.settings })
        .catch((err: unknown) => {
          log({ ev: 'shard.createFailed', shard: shardName(shard), error: String(err), coopQueue: true })
          return null
        })
      code = made?.code ?? null
    }
    const here = pair.tickets.filter((t) => this.tickets.get(t.conn) === t)
    for (const t of pair.tickets) this.placing.delete(t.conn)
    if (code === null) return log({ ev: 'coopQueue.placeFailed', region })
    if (here.length < 2) return log({ ev: 'coopQueue.partnerGone', code, left: here.length })
    const now = Date.now()
    const [a, b] = pair.tickets
    this.matches = remembered([...this.matches, { room: code, users: [a.user, b.user], at: now }], now)
    void this.ctx.storage.put(MATCHES, this.matches)
    log({ ev: 'coopQueue.matched', code, region, far: pair.far, legend: a.legend, waited: Math.round((now - a.since) / 1000), waitedNewer: Math.round((now - b.since) / 1000) })
    for (const t of pair.tickets) {
      this.send(t.conn, { t: 'matched', room: code, far: pair.far })
      this.close(t.conn, CLOSE.matched, 'matched')
    }
  }
}
