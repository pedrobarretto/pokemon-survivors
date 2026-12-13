import type { Flashes } from '../render/flashes'

/**
 * The Flashes hint (WAV-241): the first screen flash a player sees with Flashes
 * at `normal` queues one short toast saying Clarões Reduzidos is in Settings →
 * Game; a tap on it opens Settings on that row. Once per device (`ps:flashHint`),
 * and once per session even when storage fails. It waits for a calm moment of a
 * run (no boss, Alpha or rift fight on: the shell decides, `calm`) and never
 * shows to a player who already reduced the flashes. Shell only: the
 * simulation never reads it, and replays never draw it.
 */

const KEY = 'ps:flashHint'

/** Seconds after the flash before the hint may show, so it never lands on the flash itself. */
export const HINT_DELAY = 1.5

/** How long the hint stays up (ms). */
export const HINT_MS = 9000

/** A run's screen flash this strong or more (`Game.flash`, 0..1) counts as a flash the player saw. */
export const HINT_FLASH = 0.3

export type FlashHint = {
  /** Shown on this device before (storage), or this session. */
  seen: boolean
  /** When (seconds, the shell's clock) the first unhinted flash came; null: none waiting. */
  flashedAt: number | null
}

/** Whether the hint shows now: a flash came at least `HINT_DELAY` ago, the moment is calm, and the player hasn't reduced the flashes or seen it. */
export const hintDue = (s: FlashHint, flashes: Flashes, calm: boolean, now: number) =>
  !s.seen && flashes === 'normal' && calm && s.flashedAt !== null && now - s.flashedAt >= HINT_DELAY

/** A flash was seen at `now`: the first one starts the wait (later ones don't push it back). */
export const noteFlash = (s: FlashHint, flashes: Flashes, now: number) => {
  if (s.seen || flashes !== 'normal' || s.flashedAt !== null) return
  s.flashedAt = now
}

const readSeen = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** The device's hint: read once, kept in memory, so a storage that fails never brings it back in the same session. */
export const flashHint: FlashHint = { seen: readSeen(), flashedAt: null }

/** Marks the hint shown, in memory first and then on the device if it can. */
export const markHintShown = (s: FlashHint = flashHint) => {
  s.seen = true
  s.flashedAt = null
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Private mode or full storage: this session still remembers it.
  }
}

/** The hint's tap asked for Settings on the Flashes row: the next Settings screen opens there (`takeFlashRow`). */
let flashRowWanted = false
export const wantFlashRow = () => {
  flashRowWanted = true
}
export const takeFlashRow = () => {
  const wanted = flashRowWanted
  flashRowWanted = false
  return wanted
}
