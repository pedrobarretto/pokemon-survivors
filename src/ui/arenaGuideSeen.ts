import { syncSave } from '../account'
import { guideDue } from '../game/arenaGuideSeen'
import { loadSave, updateSave } from './save'

/**
 * Whether Como jogar a Arena (`ui/arenaGuide.ts`) was shown to this player:
 * in the save (`Save.arenaGuide`, which goes up to the account) and on the
 * device (`ps:arenaGuide`, so a sign out never shows it again).
 */

const DEVICE_KEY = 'ps:arenaGuide'

/** Shown on this page: with storage blocked, still once per page load. */
let shownHere = false

const readDevice = () => {
  try {
    return localStorage.getItem(DEVICE_KEY) === '1'
  } catch {
    return false
  }
}

/** Whether the guide opens by itself before this Arena match. */
export const arenaGuideDue = () => guideDue(loadSave().arenaGuide, readDevice(), shownHere)

/** Marks the guide seen (read through or skipped): on the page, the device and the save. */
export const markArenaGuideSeen = () => {
  shownHere = true
  try {
    localStorage.setItem(DEVICE_KEY, '1')
  } catch {
    // Storage blocked: the page and the save still know.
  }
  if (loadSave().arenaGuide) return
  updateSave((s) => ({ ...s, arenaGuide: true }))
  void syncSave()
}

/** Dev (`ps.arenaGuide('reset')`): forgets it was shown, on the page, the device and the save. */
export const forgetArenaGuide = () => {
  shownHere = false
  try {
    localStorage.removeItem(DEVICE_KEY)
  } catch {}
  updateSave((s) => ({ ...s, arenaGuide: false }))
}
