import { COOP_QUEUE, COOP_QUEUE_AVOID, type CoopQueueClientMessage } from '../../src/net/coopQueue'
import { LIMITS, parseAuth, parseRoomCode, type Settings } from '../../src/net/protocol'

/**
 * The co-op's public queue as pure rules (`coopQueueObject.ts` is its Durable
 * Object): who can play together and, every second, which tickets pair up. No
 * sockets, clock or I/O: the caller passes `now`.
 */

/** A player waiting for a partner. */
export type CoopTicket = {
  /** Its socket. */
  conn: string
  /** Its identity (`u:<clerk id>`, or `g:<guest id>` on a dev relay): one ticket each. */
  user: string
  /** The simulation's build, rules version included: a room runs one build only. */
  build: string
  difficulty: string
  /** Takes any difficulty. */
  any: boolean
  legend: boolean
  /** Rooms this queue made whose other player it doesn't want back. */
  avoid: readonly string[]
  /** When it queued, and when it was last heard from (ms). */
  since: number
  heard: number
  /** The Durable Object location hint nearest the player (`hintFor`), or null. */
  hint: string | null
}

/** A pair this queue made: the room and who was sent there. */
export type CoopMatch = { room: string; users: readonly [string, string]; at: number }

/** Two tickets to play together: the older first, the room's settings and where it should run. */
export type CoopPair = { tickets: readonly [CoopTicket, CoopTicket]; settings: Settings; hint: string | null; far: boolean }

/** Matches remembered: long enough for a kick to hold through an evening, few enough to stay one small value. */
const REMEMBER = { ms: 6 * 3_600_000, max: 400 } as const

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A queue message from an untrusted string, or null. */
export const parseCoopQueueMessage = (raw: string): CoopQueueClientMessage | null => {
  if (raw.length > LIMITS.message) return null
  let m: unknown
  try {
    m = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(m)) return null
  if (m.t === 'any' || m.t === 'hb' || m.t === 'cancel') return { t: m.t }
  if (m.t !== 'queue') return null
  const auth = parseAuth(m.auth)
  const build = typeof m.build === 'string' && /^[\w.-]{1,40}$/.test(m.build) ? m.build : null
  const difficulty = typeof m.difficulty === 'string' && /^[a-z]{1,16}$/.test(m.difficulty) ? m.difficulty : null
  if (!auth || !build || !difficulty || typeof m.any !== 'boolean' || typeof m.legend !== 'boolean') return null
  const avoid = Array.isArray(m.avoid) ? m.avoid.slice(-COOP_QUEUE_AVOID).flatMap((c) => parseRoomCode(c) ?? []) : []
  return { t: 'queue', difficulty, any: m.any, legend: m.legend, avoid, build, auth }
}

/** The matches still worth remembering, the newest last. */
export const remembered = (matches: readonly CoopMatch[], now: number) => matches.filter((m) => now - m.at < REMEMBER.ms).slice(-REMEMBER.max)

/** Stored matches as read back, keeping only well-formed ones. */
export const parseMatches = (v: unknown): CoopMatch[] =>
  Array.isArray(v)
    ? v.flatMap((m): CoopMatch[] => {
        if (!isRecord(m) || typeof m.room !== 'string' || typeof m.at !== 'number' || !Array.isArray(m.users)) return []
        const [a, b]: unknown[] = m.users
        return typeof a === 'string' && typeof b === 'string' ? [{ room: m.room, users: [a, b], at: m.at }] : []
      })
    : []

/** Whether two tickets can share a room at all: two accounts on one build, one mode, and a difficulty both take. */
export const playsWith = (a: CoopTicket, b: CoopTicket) =>
  a.user !== b.user && a.build === b.build && a.legend === b.legend && (a.any || b.any || a.difficulty === b.difficulty)

/** The room's settings for a pair (`older` queued first): the difficulty the pickier one asked for, else the older one's. */
export const settingsFor = (older: CoopTicket, newer: CoopTicket): Settings => ({
  difficulty: older.any && !newer.any ? newer.difficulty : older.difficulty,
  ...(older.legend && { legend: true }),
})

/** North America's two coasts count as one place, as do Asia and Oceania (South America is already the east coast's, `hintFor`). */
const PLACE: Readonly<Record<string, string>> = { wnam: 'america', enam: 'america', sam: 'america', apac: 'asia', oc: 'asia' }
const placeOf = (hint: string | null) => (hint === null ? null : (PLACE[hint] ?? hint))

/** Whether two players are on different sides of the world, as far as the relay can tell (a place it doesn't know is never far). */
export const isFar = (a: Pick<CoopTicket, 'hint'>, b: Pick<CoopTicket, 'hint'>) => a.hint !== null && b.hint !== null && placeOf(a.hint) !== placeOf(b.hint)

/**
 * One second of the queue. The oldest ticket picks first: the oldest partner
 * near it that it can play with, or a far one once either of them waited
 * `farAfter`. Two who were just paired and parted wait `partedAfter` each for
 * somebody new; two of whom one asked to avoid the other never meet. A ticket
 * is in one pair at most, so nobody is promised the same partner.
 */
export const formPairs = (tickets: readonly CoopTicket[], matches: readonly CoopMatch[], now: number): CoopPair[] => {
  const line = [...tickets].sort((a, b) => a.since - b.since || (a.conn < b.conn ? -1 : 1))
  const taken = new Set<CoopTicket>()
  const pairs: CoopPair[] = []
  const between = (a: CoopTicket, b: CoopTicket) => matches.filter((m) => m.users.includes(a.user) && m.users.includes(b.user))
  const meets = (a: CoopTicket, b: CoopTicket) => {
    if (!playsWith(a, b)) return false
    const met = between(a, b)
    if (met.some((m) => a.avoid.includes(m.room) || b.avoid.includes(m.room))) return false
    if (met.some((m) => now - m.at < COOP_QUEUE.parted) && now - Math.max(a.since, b.since) < COOP_QUEUE.partedAfter) return false
    return !isFar(a, b) || now - Math.min(a.since, b.since) >= COOP_QUEUE.farAfter
  }
  for (const [i, older] of line.entries()) {
    if (taken.has(older)) continue
    const able = line.slice(i + 1).filter((t) => !taken.has(t) && meets(older, t))
    const newer = able.find((t) => !isFar(older, t)) ?? able[0]
    if (!newer) continue
    taken.add(older)
    taken.add(newer)
    pairs.push({ tickets: [older, newer], settings: settingsFor(older, newer), hint: older.hint ?? newer.hint, far: isFar(older, newer) })
  }
  return pairs
}

/** The tickets that go this second without a partner: gone quiet, or past the longest wait. */
export const spent = (tickets: readonly CoopTicket[], now: number) => ({
  silent: tickets.filter((t) => now - t.heard >= COOP_QUEUE.silent),
  tired: tickets.filter((t) => now - t.heard < COOP_QUEUE.silent && now - t.since >= COOP_QUEUE.maxWait),
})
