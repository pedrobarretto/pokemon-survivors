import { timeoutSignal } from '../net/timeout'

/**
 * What YouTube's player says about its video, for the theater
 * (`ui/natalVideo.ts`) to show a player only once it has something to play.
 */

const record = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {})

/** Asks the player to talk back, and to tell of its errors: the first words of YouTube's IFrame API. */
export const HELLO = ['{"event":"listening","id":"natal","channel":"widget"}', '{"event":"command","func":"addEventListener","args":["onError"],"id":"natal","channel":"widget"}'] as const

/**
 * A message of the player's: the video `plays`, it `refuses` to play it (it's
 * private, removed, not for embedding…), or the player is only `up`, with no
 * word yet on the video. Null when it's none of these.
 */
export const playerSays = (data: unknown): 'plays' | 'refuses' | 'up' | null => {
  let message: Record<string, unknown>
  try {
    message = record(typeof data === 'string' ? JSON.parse(data) : data)
  } catch {
    return null
  }
  if (message.event === 'onError') return 'refuses'
  // Of every message's details, the one YouTube doesn't document: without it, `up` and no error is what's left to go by.
  const { isPlayable, errorCode } = record(record(message.info).videoData)
  if (isPlayable === true) return 'plays'
  if (isPlayable === false && typeof errorCode === 'string') return 'refuses'
  return message.event === 'onReady' ? 'up' : null
}

/** Whether YouTube's public answer about a video (its oEmbed's status) means it isn't public: private until its premiere, or gone. */
export const isUnpublished = (status: number) => status === 401 || status === 403 || status === 404

/** Asks YouTube whether the video isn't public yet. With no answer, false: what's wrong is something else. */
export const askUnpublished = async (id: string) => {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`
  try {
    return isUnpublished((await fetch(url, { credentials: 'omit', cache: 'no-store', signal: timeoutSignal(5000) })).status)
  } catch {
    return false
  }
}
