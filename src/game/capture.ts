import { isLegend, LEGEND_IDS, LEGENDS, REGULAR_LEGENDS, type LegendId, type LegendUnlock } from '../data/legends'
import { MYTHICALS, TRIO_IDS, TRIOS } from '../data/waves'
import type { PlayableId } from '../data/hatchlings'
import { dexStatus, type Pokedex } from './dex'
import { isUnlocked } from './eggs'
import type { Save } from './meta'
import { mythicalBeaten } from './mythicalHunt'
import { legendWant } from './legendHunt'
import { isRecord, wholeNumber } from './parse'
import { unlockShinyStarter, type ShinyStarters } from './shinyStarters'

/**
 * Capturing legends for the Legend mode: beating a legendary as a boss (any
 * mode) counts toward catching it, and once its `unlock.wins` are in, it's
 * playable. The legends with a road of their own fall once, their own way
 * (a roamer worn down across runs, a duel won, Hoopa's rush cleared), and
 * Keldeo comes as a gift once the three Swords are caught. Arceus only counts in endless mode, and only once the other 22
 * regular legends are captured (an event legend, like Darkrai, never holds it
 * back). A festival legend (Cresselia) is never fought: its festival's
 * milestone gift captures it (`captureByGift`), and so does a path legend's
 * path (`game/legendPaths.ts`), but for Regigigas, beaten once the Regi trio
 * is captured. A shiny one beaten on any win, before the capture or after,
 * unlocks its shiny once it's captured (kept in `shinyStarters`, like any
 * owned shiny; a shiny beaten in an earlier run is the Pokédex's shiny mark). Pure: the shell banks each
 * `legendBeaten` event through `recordLegendWin`.
 */

/** Wins banked toward capturing each legend (a legend at its `unlock.wins` is captured). */
export type Captures = Readonly<Partial<Record<LegendId, number>>>

export const NO_CAPTURES: Captures = {}

/**
 * Where a legend can be beaten: a rift, the trio's wave, the finale's rare guest, the finale itself, the endless mode's reaper, an
 * event's rift, an Ultra Wormhole, Regigigas's temple, the Ruínas da Decisão, the open map (a roamer, a Force of Nature, a duel, Zeraora's storm), Hoopa's rush, Ogerpon's own
 * raid; or the gift that brings it (a festival's, Poipole's, Keldeo's), its path, the Safári's egg (Manaphy), or the Escavação (Diancie).
 */
export type LegendSource = 'rift' | 'trio' | 'mythical' | 'finale' | 'endless' | 'event' | 'festival' | 'ultra' | 'ultraGift' | 'path' | 'temple' | 'roam' | 'duel' | 'swords' | 'rush' | 'egg' | 'dig' | 'storm' | 'mask' | 'ruins' | 'force'

const inList = (list: readonly string[], id: LegendId) => list.includes(id)

export const legendSource = (id: LegendId): LegendSource => {
  const unlock: LegendUnlock = LEGENDS[id].unlock
  if (unlock.festival) return 'festival'
  if (unlock.egg) return 'egg'
  if (unlock.ultra) return unlock.ultra === 'gift' ? 'ultraGift' : 'ultra'
  if (unlock.path) return 'path'
  if (unlock.ruins) return 'ruins'
  if (unlock.force) return 'force'
  if (unlock.after) return 'temple'
  if (unlock.swords) return 'swords'
  if (unlock.roam) return 'roam'
  if (unlock.duel) return 'duel'
  if (unlock.rush) return 'rush'
  if (unlock.dig) return 'dig'
  if (unlock.storm) return 'storm'
  if (unlock.mask) return 'mask'
  if (unlock.event) return 'event'
  if (unlock.endless) return 'endless'
  if (id === 'mewtwo') return 'finale'
  if (inList(MYTHICALS, id)) return 'mythical'
  if (TRIO_IDS.some((trio) => inList(TRIOS[trio], id))) return 'trio'
  return 'rift'
}

/** Wins a legend needs to be captured. */
export const winsNeeded = (id: LegendId) => LEGENDS[id].unlock.wins

export const isCaptured = (captures: Captures, id: LegendId) => (captures[id] ?? 0) >= winsNeeded(id)

/** What a legend's next appearance is still for in the save (`legendWant`): its capture, its shiny once captured, or nothing once both are owned. */
export const legendWantIn = (save: Pick<Save, 'legends' | 'shinyStarters'>, id: LegendId) => legendWant({ legend: isCaptured(save.legends, id), shiny: id in save.shinyStarters })

/** How many legends of `ids` are captured (every legend by default; `REGULAR_LEGENDS` for the ones Arceus waits for). */
export const capturedCount = (captures: Captures, ids: readonly LegendId[] = LEGEND_IDS) => ids.filter((id) => isCaptured(captures, id)).length

/** The regular legends but `id` still to capture (`unlock.last`: Arceus waits for the other 22, never for an event legend), in `REGULAR_LEGENDS` order. */
export const stillMissing = (captures: Captures, id: LegendId): LegendId[] => REGULAR_LEGENDS.filter((other) => other !== id && !isCaptured(captures, other))

const othersCaptured = (captures: Captures, id: LegendId) => stillMissing(captures, id).length === 0

/** Whether a win over `id` right now counts toward capturing it: Arceus' only in endless mode, after the other 22; Regigigas's once the Regi trio is captured; a gift legend's (a festival's, Poipole, Keldeo), a path's or a dug-up one's (Diancie) never. */
export const winCounts = (captures: Captures, id: LegendId, endless: boolean) => {
  const unlock: LegendUnlock = LEGENDS[id].unlock
  return (
    !unlock.festival &&
    !unlock.dig &&
    unlock.ultra !== 'gift' &&
    !unlock.path &&
    !unlock.swords &&
    !unlock.egg &&
    (!unlock.endless || endless) &&
    (!unlock.last || othersCaptured(captures, id)) &&
    (unlock.after ?? []).every((other) => isCaptured(captures, other))
  )
}

/** Whether a legend is caught its own way (a roamer worn down, a Force of Nature, a duel, the Swords' gift, Hoopa's rush, the mythicals' roads) rather than by counting wins. */
export const questSource = (id: LegendId) => {
  const source = legendSource(id)
  return source === 'roam' || source === 'force' || source === 'duel' || source === 'swords' || source === 'rush' || source === 'dig' || source === 'storm' || source === 'mask'
}

/** The captures with `id` captured, as a gift brings it (a festival legend's milestone gift). */
export const captureByGift = (captures: Captures, id: LegendId): Captures => ({ ...captures, [id]: Math.max(captures[id] ?? 0, winsNeeded(id)) })

/** One legendary boss beaten (`GameEvent` `legendBeaten`), and whether the run was in endless mode then. */
export type LegendWin = { legend: LegendId; shiny: boolean; endless: boolean }

/**
 * What a win did: `caught` on the capturing win, `escaped` before it (or when
 * it couldn't count yet, `counted: false`), `owned` once already captured.
 * `wins`/`need` for the "2/3" line; `shiny`: its shiny got unlocked by this win.
 */
export type CaptureResult = { legend: LegendId; outcome: 'caught' | 'escaped' | 'owned'; wins: number; need: number; counted: boolean; shiny: boolean }

/** Whether the Pokédex marks this legend shiny: a shiny one was beaten in an earlier run (`logDefeat`), or it was played shiny. */
const shinyInDex = (dex: Pokedex, id: LegendId) => dexStatus(dex, LEGENDS[id].line[0].dex).shiny

/**
 * The shinies owed to captured legends whose shiny was beaten before the
 * capturing win (saves from before that counted): `parseSaveData` fills them in.
 */
export const withBeatenLegendShinies = (owned: ShinyStarters, captures: Captures, dex: Pokedex): ShinyStarters =>
  LEGEND_IDS.reduce((acc, id) => (isCaptured(captures, id) && shinyInDex(dex, id) ? unlockShinyStarter(acc, id) : acc), owned)

/** Banks a win into the save: the capture count, and the shiny once it's captured if this win's or an earlier one's was shiny. */
export const recordLegendWin = (save: Save, win: LegendWin): { save: Save; result: CaptureResult } => {
  const { legend } = win
  const need = winsNeeded(legend)
  const before = save.legends[legend] ?? 0
  const owned = before >= need
  const counted = owned || winCounts(save.legends, legend, win.endless)
  const wins = counted ? before + 1 : before
  const caught = wins >= need
  const shiny = (win.shiny || shinyInDex(save.dex, legend)) && caught && !(legend in save.shinyStarters)
  const next: Save = {
    ...save,
    legends: counted ? { ...save.legends, [legend]: wins } : save.legends,
    mythicalPity: inList(MYTHICALS, legend) ? mythicalBeaten(save.mythicalPity) : save.mythicalPity,
    shinyStarters: shiny ? unlockShinyStarter(save.shinyStarters, legend) : save.shinyStarters,
  }
  return { save: next, result: { legend, outcome: owned ? 'owned' : caught ? 'caught' : 'escaped', wins: Math.min(wins, need), need, counted, shiny } }
}

/**
 * The capture scene's verdict on the ball (the rift's, `captureOutcome` hook
 * on the render side): `caught` when the save holds the legend captured. Ask
 * it after the shell banked the defeat (`legendBeaten` is handled the frame
 * the boss falls), so the capturing win already reads `caught`.
 */
export const captureOutcome = (save: Pick<Save, 'legends'>, legend: string): 'caught' | 'escaped' =>
  isLegend(legend) && isCaptured(save.legends, legend) ? 'caught' : 'escaped'

/** Both sides' counts in one: per legend, the larger (safe to merge again). */
export const mergeCaptures = (a: Captures, b: Captures): Captures =>
  Object.fromEntries(LEGEND_IDS.flatMap((id) => (a[id] !== undefined || b[id] !== undefined ? [[id, Math.max(a[id] ?? 0, b[id] ?? 0)]] : [])))

/** The save's `legends`: known legends with a whole count above zero. */
export const parseCaptures = (raw: unknown): Captures =>
  isRecord(raw) ? Object.fromEntries(LEGEND_IDS.flatMap((id) => (wholeNumber(raw[id]) > 0 ? [[id, wholeNumber(raw[id])]] : []))) : NO_CAPTURES

/** Whether the save can start a run with `id`: a starter, a hatched family, or a captured legend. */
export const canPlay = (save: Pick<Save, 'hatched' | 'legends'>, id: PlayableId) => (isLegend(id) ? isCaptured(save.legends, id) : isUnlocked(save.hatched, id))
