import { CF_PROBES, PROTOCOL, parseRoomCode, type CreateResponse, type Region } from '../../src/net/protocol'
import { parseCreate } from './codes'
import type { Env } from './env'
import { allowedOrigin } from './origins'
import { HINT_HEADER, log, noSuchRoom, shardStub } from './shell'
import { SHARD_INDEXES, SHARD_REGIONS, shardName, shardOf, type Shard } from './shards'
import { EDGE_HEADER, edgeOf } from './telemetry'

export { CoopMatchmaker } from './coopQueueObject'
export { Matchmaker } from './matchmakerObject'
export { ShardObject } from './shardObject'
export { Vault } from './vault'

/**
 * The relay's Worker: creates rooms in shards (`shards.ts`: many rooms per
 * Durable Object), routes each room's sockets to the shard its code names, and
 * serves `/health` and the admin dumps.
 *
 * - `POST /rooms` `{ v, build, region? }` → `{ code, region, claim }`
 * - `GET /rooms/<code>/ws` → WebSocket (first message: `hello`)
 * - `GET /arena/queue` → WebSocket to the Arena's matchmaker (`matchmakerObject.ts`; first message: `queue`)
 * - `GET /coop/queue` → WebSocket to the co-op's public queue (`coopQueueObject.ts`; first message: `queue`)
 * - `GET /health`
 * - `GET /probe/<region>/health` → `{ ok }` from the region's first shard (`CF_PROBES`): a lobby's round trip to
 *   Cloudflare in that region, so a group spread over continents can move its room there
 * - `GET /admin/dumps`, `GET /admin/dumps/<id>` (gzipped JSON), `GET /admin/shards/<region>:<index>` (its rooms and
 *   frame timer lateness), `Authorization: Bearer <ADMIN_TOKEN>`
 */

type Hint = Exclude<Region, 'auto'>

/**
 * The location hint nearest a request (its continent, and longitude in North
 * America). No Durable Object runs in South America (`sam` lands anywhere from
 * Miami to Chicago): from São Paulo the US east coast answers first (EWR
 * 116 ms, MIA 131 ms). Africa gets western Europe's: a room without a hint
 * shares the `auto` shards, which live wherever their first room was made.
 */
export const hintFor = (cf: { continent?: string; longitude?: string } | undefined): Hint | null => {
  switch (cf?.continent) {
    case 'SA':
      return 'enam'
    case 'NA':
      return Number(cf.longitude) < -100 ? 'wnam' : 'enam'
    case 'EU':
    case 'AF':
      return 'weur'
    case 'AS':
      return 'apac'
    case 'OC':
      return 'oc'
    default:
      return null
  }
}

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })

const cors = (origin: string | null): Record<string, string> =>
  origin ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : {}

const ipOf = (request: Request) => request.headers.get('CF-Connecting-IP') ?? 'unknown'

const createRoom = async (request: Request<unknown, IncomingRequestCfProperties>, env: Env, headers: Record<string, string>): Promise<Response> => {
  const reply = (body: CreateResponse, status = 200) => json(body, status, headers)
  if (!(await env.CREATE_LIMIT.limit({ key: ipOf(request) })).success) return reply({ error: 'rate' }, 429)
  const body = parseCreate(await request.text())
  if ('error' in body) return reply({ error: body.error }, body.status)
  const { build, region: asked } = body
  const hint = asked === 'auto' ? hintFor(request.cf) : asked
  const region: Region = hint ?? 'auto'
  // The region's shards fill in order (packing only pays when rooms share an object): a full one says no, the next is asked.
  for (let index = 0; index < SHARD_INDEXES; index++) {
    const shard: Shard = { region, index }
    const made = await shardStub(env, shard)
      .create({ shard, build })
      .catch((err: unknown) => {
        log({ ev: 'shard.createFailed', shard: shardName(shard), error: String(err) })
        return null
      })
    if (made) return reply({ code: made.code, region, claim: made.claim })
  }
  return reply({ error: 'busy' }, 503)
}

/** Constant-time check of the admin bearer token. */
const isAdmin = async (request: Request, env: Env) => {
  const token = env.ADMIN_TOKEN
  const given = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
  if (!token || !given) return false
  const digest = async (s: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return crypto.subtle.timingSafeEqual(await digest(token), await digest(given))
}

const admin = async (request: Request, env: Env, path: string): Promise<Response> => {
  if (!(await isAdmin(request, env))) return new Response('Not found', { status: 404 })
  const shard = /^\/admin\/shards\/(\w+):(\d{1,2})$/.exec(path)
  if (shard) {
    const region = SHARD_REGIONS.find((r) => r === shard[1])
    const index = Number(shard[2])
    if (!region || index >= SHARD_INDEXES) return new Response('Not found', { status: 404 })
    return json(await shardStub(env, { region, index }).stats())
  }
  const vault = env.VAULT.getByName('dumps')
  if (path === '/admin/dumps') return json(await vault.list(100))
  const id = decodeURIComponent(path.slice('/admin/dumps/'.length))
  const bytes = /^[\w-]{1,80}$/.test(id) ? await vault.get(id) : null
  if (!bytes) return new Response('Not found', { status: 404 })
  return new Response(bytes, { headers: { 'Content-Type': 'application/gzip', 'Content-Disposition': `attachment; filename="${id}.json.gz"` } })
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const origin = request.headers.get('Origin')
    // Browsers always say where the page came from; other clients (bots, tests) send no Origin.
    if (origin !== null && !allowedOrigin(env, origin)) return new Response('Forbidden', { status: 403 })
    const headers = cors(origin)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    // The Worker answering is the check: no Durable Object is touched, so a flood of these costs nothing past the edge.
    if (path === '/health' && request.method === 'GET') return json({ ok: true, protocol: PROTOCOL }, 200, headers)
    if (path === '/rooms' && request.method === 'POST') return createRoom(request, env, headers)
    const probe = path.match(/^\/probe\/(\w+)\/health$/)
    if (probe && request.method === 'GET') {
      const region = CF_PROBES.find((r) => r === probe[1])
      if (!region) return new Response('Not found', { status: 404, headers })
      if (!(await env.CONNECT_LIMIT.limit({ key: ipOf(request) })).success) return new Response('Too many requests', { status: 429, headers })
      // Through the shard a room there is made in first, so the measure holds the same hop a room's socket takes.
      return json(await shardStub(env, { region, index: 0 }).probe(), 200, headers)
    }
    const ws = path.match(/^\/rooms\/([^/]+)\/ws$/)
    if (ws && request.method === 'GET') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 })
      if (!(await env.CONNECT_LIMIT.limit({ key: ipOf(request) })).success) return new Response('Too many connections', { status: 429 })
      const code = parseRoomCode(ws[1])
      if (!code) return new Response('Bad room code', { status: 400 })
      // Where this socket meets Cloudflare, for the room's telemetry (set here, so a client can't say it).
      const headers = new Headers(request.headers)
      headers.set(EDGE_HEADER, JSON.stringify(edgeOf(request.cf)))
      const shard = shardOf(code)
      // A code naming no shard (a VPS relay's, or none of ours) has no room here.
      return shard ? shardStub(env, shard).fetch(new Request(request, { headers })) : noSuchRoom()
    }
    if ((path === '/arena/queue' || path === '/coop/queue') && request.method === 'GET') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 })
      if (!(await env.CONNECT_LIMIT.limit({ key: ipOf(request) })).success) return new Response('Too many connections', { status: 429 })
      const headers = new Headers(request.headers)
      headers.set(HINT_HEADER, hintFor(request.cf) ?? '')
      const queued = new Request(request, { headers })
      // One matchmaker each for everyone (a small pool split by region would match nobody), on the US east coast like South America's rooms.
      if (path === '/coop/queue') return env.COOP_MATCHMAKER.getByName('coop', { locationHint: 'enam' }).fetch(queued)
      return env.MATCHMAKER.getByName('arena', { locationHint: 'enam' }).fetch(queued)
    }
    if ((path.startsWith('/admin/dumps') || path.startsWith('/admin/shards/')) && request.method === 'GET') return admin(request, env, path)
    return new Response('Not found', { status: 404, headers })
  },
} satisfies ExportedHandler<Env>
