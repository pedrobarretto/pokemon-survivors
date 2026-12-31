import type { InputKind } from '../game/bugReport'
import { isManual, MOVES, type MoveId } from '../game/moves'
import type { Player } from '../game/types'
import { inLanguage } from '../i18n'
import { MANUAL_TIP_WORDS } from '../i18n/manualTip'
import { moveHint } from '../onboarding'
import { moveIcon } from '../render/art'
import { h, rich } from './dom'
import { boundLabel } from './inputLabels'

/**
 * The manual move tip (WAV-41): the first time a device's player holds a move
 * that waits for their press, one toast says so and names what fires it (the
 * bound key, the pad's button or the round button on the screen). An opening
 * move never comes with a card to read, so Tepig's Flame Charge would sit
 * there unexplained. Once per device (`ps:manualTip`). Shell only.
 */

const KEY = 'ps:manualTip'

/** How long the tip stays up (ms). */
export const TIP_MS = 7000

const readSeen = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

let seen = readSeen()

/** The manual move whose tip is due now, marking it shown; null once it was, or while the player holds none. */
export const takeManualTip = (p: Player): MoveId | null => {
  if (seen) return null
  const id = p.moves.find((m) => isManual(m.id))?.id
  if (!id) return null
  seen = true
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Private mode or full storage: this session still remembers it.
  }
  return id
}

/** Whether the player fires it with a finger: the input they last used, else the device's. */
export const byTouch = (kind: InputKind | null) => moveHint(kind, matchMedia('(pointer: coarse)').matches) === 'touch'

/** The tip's toast for `id`. */
export const manualTip = (id: MoveId, kind: InputKind | null) => {
  const m = inLanguage(MANUAL_TIP_WORDS)
  return h(
    'span',
    { class: 'item-toast' },
    h('img', { src: moveIcon(id), alt: '' }),
    h('span', {}, rich(m.title(MOVES[id].name)), h('small', {}, byTouch(kind) ? m.touch : m.key(boundLabel('lunge')))),
  )
}
