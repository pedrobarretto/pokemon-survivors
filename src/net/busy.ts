/**
 * The API's temporary refusal of a run's write (WAV-316): the run's turn is
 * taken by another request of it, too many runs are being written at once, or
 * its transaction waited on a lock too long and rolled back. It answers
 * `{ error: 'busy' }` with `Retry-After`, and the game sends the same request
 * again later (`backoff`), so nothing is lost, doubled or reordered: a chunk
 * is only dropped from the queue once the API answered it for good, and the
 * API takes the same chunk twice as once.
 *
 * Shared by the API and the game, import-free.
 */
export const BUSY = {
  /** The `Retry-After` the API sends, in seconds. */
  retryAfterS: 2,
  /** The query a chunk's `PUT` carries to say the game sends it again on a 503. */
  query: 'busy=503',
} as const

/**
 * The status of a busy answer. A game from before this drops a chunk on any
 * refusal but no connection or 401 (which it keeps and sends again), so a
 * chunk that doesn't carry `BUSY.query` is told busy with a 401; every other
 * request (and a game that knows) gets 503, which every build sends again.
 */
export const busyStatus = (chunk: boolean, knows: boolean): 401 | 503 => (chunk && !knows ? 401 : 503)

/** Whether the game keeps a chunk and sends it again on this status: no connection (0), an expired session, or a temporary refusal. */
export const chunkWaits = (status: number) => status === 0 || status === 401 || status === 429 || status === 502 || status === 503 || status === 504

/**
 * The wait before the next try after `failures` failures in a row: `base`
 * doubled each time up to `cap`, then drawn between half of it and all of it
 * (`random` in [0, 1)), so clients that failed together don't come back
 * together. Never below `floor` (a `Retry-After`).
 */
export const backoff = (failures: number, base: number, cap: number, random: number, floor = 0) => {
  let top = base
  for (let i = 1; i < failures && top < cap; i++) top *= 2
  top = Math.min(cap, top)
  return Math.max(floor, Math.round(top / 2 + (top / 2) * random))
}
