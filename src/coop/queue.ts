import { COOP_QUEUE, COOP_QUEUE_REFUSALS, type CoopQueueAuth, type CoopQueueClientMessage, type CoopQueueServerMessage } from '../net/coopQueue'
import { parseRoomCode, type RoomView } from '../net/protocol'
import { isDifficulty, type Difficulty } from '../game/difficulty'
import { isRecord } from '../game/parse'
import type { SocketHandlers, SocketLike } from './client'

/**
 * The co-op's public queue from the client's side: one ticket at a time on a
 * WebSocket to the matchmaker (`/coop/queue` on the co-op relay's origin,
 * `net/coopQueue.ts`). A connection that drops while waiting is opened again
 * on its own and the ticket queued anew; it gives up after a few in a row
 * (`RETRY`). Ends once, by a match, a refusal, giving up or `cancel`. DOM-free: the
 * shell passes the socket and who's queuing.
 */

/** What a player looks for: a difficulty (with `any`, the one to play if the partner takes any too) and the mode. */
export type CoopSearch = { difficulty: Difficulty; any: boolean; legend: boolean }

export type CoopQueueEvent =
  /** In line (said each time it gets there: the first, and after a drop). */
  | { t: 'searching' }
  /** The connection dropped: queuing again. */
  | { t: 'reconnecting' }
  | Extract<CoopQueueServerMessage, { t: 'matched' | 'refused' }>
  /** Gave up: `lost` after having been in line, `unavailable` when the relay never answered (down, or from before the queue). */
  | { t: 'gone'; why: 'lost' | 'unavailable' }

export type CoopQueueDeps = {
  /** The co-op relay's base URL (`https://…`): the queue is Cloudflare's only. */
  relay: string
  /** The simulation's build id (`__SIM_BUILD__`): only the same build plays together. */
  build: string
  auth: () => Promise<CoopQueueAuth>
  socket: (url: string, on: SocketHandlers) => SocketLike
}

/**
 * Dropped connections: the wait before each new try (ms), how many in a row
 * before giving up (fewer for one that never got in line: the relay may not
 * have a queue at all) and how long a silent one is given.
 */
export const RETRY = { waits: [500, 1000, 2000, 4000, 8000], tries: { in: 5, never: 3 }, silent: 8000 } as const

export const coopQueueUrl = (relay: string) => `${relay.replace(/^http/, 'ws').replace(/\/+$/, '')}/coop/queue`

/** A matchmaker message from the wire (a JSON string); null when it isn't one. */
export const parseCoopQueueMessage = (data: unknown): CoopQueueServerMessage | null => {
  let m: unknown
  try {
    m = typeof data === 'string' ? JSON.parse(data) : null
  } catch {
    return null
  }
  if (!isRecord(m)) return null
  if (m.t === 'queued') return { t: 'queued', waited: typeof m.waited === 'number' ? m.waited : 0 }
  if (m.t === 'matched') {
    const room = parseRoomCode(m.room)
    return room ? { t: 'matched', room, far: m.far === true } : null
  }
  if (m.t === 'refused') {
    const why = COOP_QUEUE_REFUSALS.find((w) => w === m.why)
    return why ? { t: 'refused', why } : null
  }
  return null
}

/** Looks for a partner; `on` hears every event. `avoid`: rooms whose other player never comes back (`CoopQueueClientMessage`). */
export const joinCoopQueue = (deps: CoopQueueDeps, search: CoopSearch, avoid: readonly string[], on: (e: CoopQueueEvent) => void) => {
  let ws: SocketLike | null = null
  let over = false
  /** Any difficulty, once the player opened up: a new ticket after a drop says it too. */
  let any = search.any
  let failures = 0
  let wasIn = false
  let inLine = false
  let beatAt = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let watch: ReturnType<typeof setTimeout> | undefined

  const send = (m: CoopQueueClientMessage) => {
    if (ws?.isOpen()) ws.send(JSON.stringify(m))
  }
  const letGo = () => {
    clearTimeout(retry)
    clearTimeout(watch)
    const old = ws
    ws = null
    old?.close()
  }
  const end = () => {
    over = true
    letGo()
  }

  const dropped = () => {
    if (over) return
    letGo()
    inLine = false
    failures++
    if (failures > RETRY.tries[wasIn ? 'in' : 'never']) {
      over = true
      return on({ t: 'gone', why: wasIn ? 'lost' : 'unavailable' })
    }
    retry = setTimeout(() => void open(), RETRY.waits[Math.min(failures, RETRY.waits.length) - 1])
    on({ t: 'reconnecting' })
  }
  /** A socket nothing is heard from (the matchmaker speaks every second) is a dead one. */
  const listen = () => {
    clearTimeout(watch)
    watch = setTimeout(dropped, RETRY.silent)
  }

  const open = async () => {
    const auth = await deps.auth().catch(() => null)
    if (over) return
    if (!auth) return dropped()
    /** This try's socket: a replaced one's late events are nobody's. */
    let mine: SocketLike | null = null
    const live = () => !over && mine !== null && ws === mine
    listen()
    mine = ws = deps.socket(coopQueueUrl(deps.relay), {
      open: () => live() && send({ t: 'queue', difficulty: search.difficulty, any, legend: search.legend, avoid: [...avoid], build: deps.build, auth }),
      message: (data) => {
        const m = live() ? parseCoopQueueMessage(data) : null
        if (!m) return
        if (m.t !== 'queued') {
          end()
          return on(m)
        }
        failures = 0
        wasIn = true
        listen()
        // Answered as it's heard, not on a timer: a tab in the background keeps its place in line.
        const now = Date.now()
        if (now - beatAt >= COOP_QUEUE.heartbeat) {
          beatAt = now
          send({ t: 'hb' })
        }
        if (inLine) return
        inLine = true
        on({ t: 'searching' })
      },
      close: () => live() && dropped(),
    })
  }
  void open()

  return {
    /** Takes any difficulty from now on. */
    takeAny: () => {
      any = true
      send({ t: 'any' })
    },
    /** Leaves the queue: nothing more is heard. */
    cancel: () => {
      if (over) return
      send({ t: 'cancel' })
      end()
    },
  }
}

export type CoopQueueHandle = ReturnType<typeof joinCoopQueue>

/* ---------------- In the room the queue made ---------------- */

/** How long the partner has to show up in the room, and how long a dropped one has to come back, before the room says they're gone (ms). */
export const PARTNER_WAIT = { join: 20_000, back: 10_000 } as const

/** A room the queue made, as this device follows it: when it got in, whether somebody else was ever there, and since when nobody is. */
export type QueueRoom = { code: string; far: boolean; seen: boolean; aloneSince: number }

/** `q` after the room changed (the same object while nothing did). */
export const followQueueRoom = (q: QueueRoom, room: RoomView, seat: number | null, now: number): QueueRoom => {
  const company = room.members.some((m) => m.seat !== seat && m.online)
  // While someone's here `aloneSince` keeps moving: the wait starts as they go.
  return company ? { ...q, seen: true, aloneSince: now } : q
}

export type PartnerState = 'here' | 'coming' | 'back' | 'missing' | 'left'

/** What became of the partner: here, still on the way in (`coming`) or back (`back`), or not coming (`missing`: never showed up; `left`: was here). */
export const partnerState = (q: QueueRoom, room: RoomView, seat: number | null, now: number): PartnerState => {
  const others = room.members.filter((m) => m.seat !== seat)
  if (others.some((m) => m.online)) return 'here'
  if (!q.seen) return now - q.aloneSince < PARTNER_WAIT.join ? 'coming' : 'missing'
  // Gone from the room for good (they left, or were removed), or only disconnected.
  return others.length > 0 && now - q.aloneSince < PARTNER_WAIT.back ? 'back' : 'left'
}

/* ---------------- What this device looked for last ---------------- */

const SEARCH_KEY = 'ps:coopSearch'

/** The last search on this device (`raw`), over the save's difficulty; any difficulty the first time: a small queue pairs sooner. */
export const parseSearch = (raw: string | null, difficulty: Difficulty): CoopSearch => {
  let v: unknown = null
  try {
    v = raw ? JSON.parse(raw) : null
  } catch {
    // Unreadable: the first time's.
  }
  if (!isRecord(v)) return { difficulty, any: true, legend: false }
  return { difficulty: isDifficulty(v.difficulty) ? v.difficulty : difficulty, any: v.any !== false, legend: v.legend === true }
}

export const loadSearch = (difficulty: Difficulty): CoopSearch => {
  try {
    return parseSearch(localStorage.getItem(SEARCH_KEY), difficulty)
  } catch {
    return parseSearch(null, difficulty)
  }
}

export const saveSearch = (s: CoopSearch) => {
  try {
    localStorage.setItem(SEARCH_KEY, JSON.stringify(s))
  } catch {
    // Storage blocked: asked again next time.
  }
}
