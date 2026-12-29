/**
 * The co-op's public queue on the wire ("Encontrar parceiro"), shared by the
 * game (`coop/queue.ts`) and the relay's matchmaker
 * (`relay/src/coopQueueObject.ts`). Like `protocol.ts`, this file imports
 * nothing: the relay bundles it alone.
 *
 * The flow: a signed-in client opens a WebSocket to `/coop/queue` on the
 * relay and sends `queue`; the matchmaker pairs tickets of the same build and
 * compatible modes, reserves an ordinary co-op room set as the pair asked and
 * tells both `matched`. From there it's co-op as ever: they join the room by
 * its code (a host, the kick, the link, the move to the relay best for both).
 * Nobody waiting is ever told who or how many the others are.
 */

/** Who queues: the same shape as the rooms' `Auth` (`protocol.ts`), spelled out since this file imports nothing. */
export type CoopQueueAuth = { kind: 'clerk'; token: string } | { kind: 'guest'; id: string }

/**
 * What a client sends. `difficulty`: the one it asked for, or with `any` the
 * one to play if the partner takes any too; `legend`: the Modo Lendário (only
 * paired with others on it); `avoid`: rooms this queue made whose other player
 * the sender never wants again (a kick, either way). `any`: takes any
 * difficulty from now on. `hb`: still here, answering a `queued`.
 */
export type CoopQueueClientMessage =
  | { t: 'queue'; difficulty: string; any: boolean; legend: boolean; avoid: string[]; build: string; auth: CoopQueueAuth }
  | { t: 'any' }
  | { t: 'hb' }
  | { t: 'cancel' }

/** Why the queue turned a ticket away. `replaced`: the same account queued again elsewhere (its newest ticket stands); `timeout`: it waited `maxWait`. */
export const COOP_QUEUE_REFUSALS = ['auth', 'replaced', 'build', 'closed', 'timeout'] as const
export type CoopQueueRefusal = (typeof COOP_QUEUE_REFUSALS)[number]

/** What the matchmaker sends. `queued` comes every second. `far`: the two are on different sides of the world, so the run may lag. */
export type CoopQueueServerMessage = { t: 'queued'; waited: number } | { t: 'matched'; room: string; far: boolean } | { t: 'refused'; why: CoopQueueRefusal }

/** The queue's waits, in ms. */
export const COOP_QUEUE = {
  /** Players near each other pair at once; far ones once either waited this long. */
  farAfter: 15_000,
  /** Two who were paired less than `parted` ago pair again only once both waited `partedAfter`: someone else first. */
  parted: 10 * 60_000,
  partedAfter: 30_000,
  /** The client answers a `queued` with `hb` at most this often. */
  heartbeat: 5000,
  /** A ticket not heard from for this long is dropped: its phone went to sleep, its network went away. */
  silent: 20_000,
  /** The longest a ticket waits: a forgotten tab must not become somebody's partner. */
  maxWait: 15 * 60_000,
} as const

/** Rooms a ticket may ask to avoid, at most (the newest). */
export const COOP_QUEUE_AVOID = 16
