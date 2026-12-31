import { NEW_YEAR } from '../data/newYear'
import { skyLight, skyStats } from '../render/newYearArt'
import { forgetNewYear, newYearState } from './newYear'
import { setToday, today } from './save'

/**
 * `ps.newYear` (dev builds): moves the game's clock around the device's own
 * midnight of January 1, 2027. `('countdown', 12)` that many seconds before
 * it, `('show')` a first visit later that day, `('at', 28)` the live show at
 * that second (30 forms the year), `('light')` the day once the show was
 * seen, `('end', 10)` that many seconds before the day ends, `('forget')`
 * what this device saw, `('off')` back to now; no argument prints the frame
 * and what it drew. `rebuild` shows the lobby again; a third `true` stays
 * where the game is (the Poké Realm, a run).
 */
export const newYearDev =
  (rebuild: () => void) =>
  (what?: 'countdown' | 'show' | 'at' | 'light' | 'end' | 'forget' | 'off', seconds?: number, stay = false) => {
    const midnight = new Date(NEW_YEAR.year, 0, 1).getTime()
    const state = newYearState()
    if (what && what !== 'light' && what !== 'end') forgetNewYear()
    if (what === 'countdown') setToday(new Date(midnight - (seconds ?? 12) * 1000))
    if (what === 'show') setToday(new Date(NEW_YEAR.year, 0, 1, 12))
    if (what === 'at') {
      const at = midnight + (seconds ?? 28) * 1000
      setToday(new Date(at))
      Object.assign(state.show, { start: midnight, last: at })
    }
    if (what === 'light' || what === 'end') {
      forgetNewYear(true)
      setToday(what === 'light' ? new Date(NEW_YEAR.year, 0, 1, 12) : new Date(new Date(NEW_YEAR.year, 0, 2).getTime() - (seconds ?? 10) * 1000))
    }
    if (what === 'off') setToday(null)
    if (what && what !== 'forget' && !stay) rebuild()
    const { frame, stage, seen } = newYearState()
    return { now: today().toString(), ...frame, stage, seen, drawn: { ...skyStats }, light: { ...skyLight } }
  }
