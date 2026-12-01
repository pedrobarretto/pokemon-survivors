import { playCry, playSfx } from '../engine/audio'
import { isLegend, isRoamer, isRuinsRegi, isSword, isUltraLegend, LEGEND_IDS, LEGENDS, SWORDS, type LegendId } from '../data/legends'
import { swordShinies } from '../game/questGifts'
import { ULTRA_BEASTS } from '../data/ultraBeasts'
import { ULTRA_SHINY, ultraCaptured, ultraShinies } from '../game/ultraGifts'
import { recordLegendWin, stillMissing, winsNeeded, type CaptureResult, type LegendWin } from '../game/capture'
import { cryUrl, portraitUrl } from '../render/sprites'
import { t } from '../i18n'
import { h, rich } from './dom'
import { loadSave, updateSave, writeSave } from './save'
import { toast } from './toasts'

/**
 * The shell's side of capturing legends (`game/capture.ts`): banks each
 * legendary boss's defeat into the save the moment it falls (so the capture
 * scene and a closed tab both see it) and, once the scene's ball settles, says
 * how it went: escaped with its "2/3", captured, or its shiny unlocked.
 */

const legendName = (id: LegendId) => LEGENDS[id].line[0].name

/** The toast of a banked win; false (and silent) for a legend already captured, unless its shiny just came with it or it's back for its shiny (a roamer, a Sword, a Regi of the Ruins: a short line). */
const captureToast = (root: HTMLElement, r: CaptureResult): boolean => {
  const m = t().legend
  const name = legendName(r.legend)
  const dex = LEGENDS[r.legend].line[0].dex
  const say = (text: string, hint: string | null, shiny = false) => {
    toast(root, h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(dex, shiny), alt: '' }), h('span', {}, rich(text), hint && h('small', {}, rich(hint)))), 4600, `capture-${r.legend}`, shiny ? 'shiny' : null)
    return true
  }
  if (r.outcome === 'escaped') {
    playSfx('pokeballOpen')
    return say(m.escaped(name, r.wins, r.need), r.counted ? m.escapedHint(r.need - r.wins) : m.arceusHint(stillMissing(loadSave().legends, r.legend).map(legendName)))
  }
  // A roamer caught again while its shiny is still to come: nothing new, said in one short line.
  if (r.outcome === 'owned' && !r.shiny && (isRoamer(r.legend) || isSword(r.legend) || isRuinsRegi(r.legend))) {
    const line = isRoamer(r.legend) ? t().quests.roam.owned(name) : t().quests.hunt.again(name)
    toast(root, h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(dex), alt: '' }), h('span', {}, rich(line))), 3200, `capture-${r.legend}`)
    return true
  }
  if (r.outcome === 'owned' && !r.shiny) return false
  playSfx('unlock')
  playCry(cryUrl(dex), 0.6)
  if (isUltraLegend(r.legend)) {
    // The last of the Ultra Wormholes' beasts brings Poipole, and their shinies count toward Poipole's (`game/ultraGifts.ts`): the gift box holds what came.
    const save = loadSave()
    const shinies = ultraShinies(save)
    const due = ultraCaptured(save) === ULTRA_BEASTS.length
    const hint =
      r.shiny && shinies <= ULTRA_SHINY.need
        ? shinies === ULTRA_SHINY.need && due
          ? t().ultra.shiny.done
          : t().ultra.shiny.step(shinies, ULTRA_SHINY.need)
        : r.outcome === 'caught' && due
          ? t().ultra.allCaught
          : m.caughtHint
    if (r.outcome === 'owned') return say(m.shinyUnlocked(name), hint, true)
    return say(r.shiny ? m.caughtShiny(name) : t().ultra.caught(name), hint, r.shiny)
  }
  // The third Sword's shiny brings Keldeo's (`game/questGifts.ts`), once Keldeo's own is due.
  const hint = isSword(r.legend) && r.shiny && swordShinies(loadSave()) === SWORDS.length ? t().quests.hunt.shinyGift(legendName('keldeo')) : m.caughtHint
  if (r.outcome === 'owned') return say(m.shinyUnlocked(name), hint, true)
  return say(r.shiny ? m.caughtShiny(name) : m.caught(name), hint, r.shiny)
}

/** Wins banked as their legendary fell, whose toasts wait for the capture scene's ball to settle (`showCapture`). */
const waiting = new Map<LegendId, CaptureResult>()

const bank = (legend: LegendId, shiny: boolean, endless: boolean) => {
  const { save, result } = recordLegendWin(loadSave(), { legend, shiny, endless } satisfies LegendWin)
  writeSave(save)
  return result
}

/** Banks a `legendBeaten` event (`endless`: the run was in endless mode then); its toast waits for the capture scene. Species that aren't legends are skipped. */
export const bankCapture = (legend: string, shiny: boolean, endless: boolean) => {
  if (isLegend(legend)) waiting.set(legend, bank(legend, shiny, endless))
}

/**
 * A capture scene's ball settled (`riftCapture`, `bossCapture`): shows the toast
 * of the win banked as `legend` fell. False when it has nothing to say (none
 * waits, or the legend was already captured), so the scene's own toast shows.
 */
export const showCapture = (root: HTMLElement, legend: string) => {
  const r = isLegend(legend) ? waiting.get(legend) : undefined
  if (!r) return false
  waiting.delete(r.legend)
  return captureToast(root, r)
}

/**
 * Dev console: `ps.capture('kyogre')` banks one win as if it fell, toast
 * included (`ps.capture('kyogre', 'shiny')` a shiny one), `ps.capture('kyogre', n)`
 * sets its count, `ps.captureAll()` captures them all, the event's Darkrai too (`true`: their shinies too).
 */
export const captureDevTools = (root: HTMLElement, endless: () => boolean) => ({
  capture: (id?: string, n?: number | 'shiny') => {
    if (!isLegend(id)) return `Legends: ${LEGEND_IDS.join(', ')}`
    if (typeof n !== 'number') return captureToast(root, bank(id, n === 'shiny', endless()))
    updateSave((s) => ({ ...s, legends: { ...s.legends, [id]: Math.max(0, Math.floor(n)) } }))
    return `${id}: ${n}/${winsNeeded(id)}`
  },
  captureAll: (shiny = false) =>
    updateSave((s) => ({
      ...s,
      legends: Object.fromEntries(LEGEND_IDS.map((id) => [id, Math.max(s.legends[id] ?? 0, winsNeeded(id))])),
      shinyStarters: shiny ? { ...s.shinyStarters, ...Object.fromEntries(LEGEND_IDS.map((id) => [id, s.shinyStarters[id] ?? true])) } : s.shinyStarters,
    })),
})
