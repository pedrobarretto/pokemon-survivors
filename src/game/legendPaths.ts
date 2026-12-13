import { hash2 } from '../engine/rng'
import { isLegend, RUINS_LEGENDS, type LegendId, type RuinsRegi } from '../data/legends'
import { RUINS } from '../data/forces'
import { COSMOG, FLOORS, KUBFU, MELTAN, PATH_FORM_IDS, PATH_FORMS, REGIGIGAS, TOWER_FORM, TOWERS, TRIALS, ZYGARDE, type CosmogStep, type PathFormId, type PathId, type Tower, type TrialId } from '../data/legendPaths'
import type { Gift } from './gifts'
import { isRecord, wholeNumber } from './parse'

/**
 * The legend paths' save side (`data/legendPaths.ts`), pure and shared with
 * the API: what the save keeps of each path, how two saves merge, the forms a
 * run starts with open, and the game-made gifts each path earns (worked out
 * from the save, so guests get them too; the API vouches for them the same
 * way, `gameGiftsApplied`). Meltan's comes from the API (the Escavação's
 * Mystery Box) and Regigigas is caught by beating it, like any legend.
 */

/** The legends Cosmog grows into. */
export type CosmogLegend = Extract<LegendId, 'solgaleo' | 'lunala'>

/**
 * Cosmog: the research steps done (any order), then, once they're all done,
 * the runs counted since this Cosmog came and how many ended by day (`sun`)
 * or by night (`moon`); `raised`, the legends Cosmogs grew into so far, and
 * `shiny`, the ones a Cosmog grew into shiny (`COSMOG.shiny`), and `evolved`,
 * how many Cosmogs grew into a legend on this save (one that brought nothing
 * new too), so a new Cosmog starting over is told from an older copy of the
 * last one (`cosmogAhead`; WAV-269).
 */
export type CosmogSave = { research: readonly CosmogStep[]; runs: number; sun: number; moon: number; raised: readonly CosmogLegend[]; shiny: readonly CosmogLegend[]; evolved: number }

/**
 * Every path's progress: the Zygarde Cube's Cells and Cores (and whether a
 * shiny Core was ever taken, `shinyCore`), Cosmog's, the Torre's trials
 * cleared (the towers among them once climbed), the tower whose style Urshifu
 * wears (`style`, null: the only one climbed, or none yet), whether the last
 * floor cleared again brought Kubfu's shiny (`kubfuShiny`) and Meltan's Hex
 * Nuts. Counters only grow.
 */
export type PathsSave = { cells: number; cores: number; shinyCore: boolean; cosmog: CosmogSave; trials: readonly TrialId[]; style: Tower | null; kubfuShiny: boolean; nuts: number }

export const NO_COSMOG: CosmogSave = { research: [], runs: 0, sun: 0, moon: 0, raised: [], shiny: [], evolved: 0 }

export const NO_PATHS: PathsSave = { cells: 0, cores: 0, shinyCore: false, cosmog: NO_COSMOG, trials: [], style: null, kubfuShiny: false, nuts: 0 }

const COSMOG_LEGENDS = ['solgaleo', 'lunala'] as const satisfies readonly CosmogLegend[]
const TRIAL_IDS = Object.keys(TRIALS) as TrialId[]

/* ---------------- Save field ---------------- */

const oneOf = <T extends string>(list: readonly T[], raw: unknown): T[] => (Array.isArray(raw) ? list.filter((id) => raw.includes(id)) : [])

const parseStyle = (raw: unknown): Tower | null => TOWERS.find((t) => t === raw) ?? null

const parseCosmog = (raw: unknown): CosmogSave => {
  if (!isRecord(raw)) return NO_COSMOG
  const raised = oneOf(COSMOG_LEGENDS, raw.raised)
  const shiny = oneOf(raised, raw.shiny)
  // A save from before `evolved` reads the fewest Cosmogs it took: one a legend raised, one more a shiny.
  return { research: oneOf(COSMOG.research, raw.research), runs: wholeNumber(raw.runs), sun: wholeNumber(raw.sun), moon: wholeNumber(raw.moon), raised, shiny, evolved: Math.max(wholeNumber(raw.evolved), raised.length + shiny.length) }
}

/** How many Cosmogs grew on this save, never fewer than its legends and shinies raised took. */
const evolvedOf = (c: CosmogSave) => Math.max(c.evolved, c.raised.length + c.shiny.length)

/**
 * Whether Cosmog `a` is further along than `b`: more Cosmogs grown (a new one
 * starting over is ahead of an older copy of the last one, even at fewer
 * runs), then more runs counted.
 */
export const cosmogAhead = (a: CosmogSave, b: CosmogSave) => (evolvedOf(a) !== evolvedOf(b) ? evolvedOf(a) > evolvedOf(b) : a.runs > b.runs)

export const parsePaths = (raw: unknown): PathsSave => {
  if (!isRecord(raw)) return NO_PATHS
  return {
    cells: wholeNumber(raw.cells),
    cores: wholeNumber(raw.cores),
    shinyCore: raw.shinyCore === true,
    cosmog: parseCosmog(raw.cosmog),
    trials: oneOf(TRIAL_IDS, raw.trials),
    style: parseStyle(raw.style),
    kubfuShiny: raw.kubfuShiny === true,
    nuts: wholeNumber(raw.nuts),
  }
}

/**
 * Both saves' paths in one, every counter at the larger side (a shiny Core taken, or Kubfu's shiny, on either side counts); Cosmog's
 * research, the legends raised and the shinies raised are unions, and its run counts come with the
 * side further along (more Cosmogs grown, then more runs: `cosmogAhead`), so the two devices' Cosmogs
 * don't add up into one that was never raised, and a Cosmog grown into a legend already raised
 * starts over instead of going back to the old count (WAV-269). The trials are a union; the style
 * is `b`'s when it chose one (the incoming side, the latest pick).
 */
export const mergePaths = (a: PathsSave, b: PathsSave): PathsSave => {
  const ahead = cosmogAhead(b.cosmog, a.cosmog) ? b.cosmog : a.cosmog
  return {
    cells: Math.max(a.cells, b.cells),
    cores: Math.max(a.cores, b.cores),
    shinyCore: a.shinyCore || b.shinyCore,
    cosmog: {
      research: COSMOG.research.filter((s) => a.cosmog.research.includes(s) || b.cosmog.research.includes(s)),
      runs: ahead.runs,
      sun: ahead.sun,
      moon: ahead.moon,
      raised: COSMOG_LEGENDS.filter((l) => a.cosmog.raised.includes(l) || b.cosmog.raised.includes(l)),
      shiny: COSMOG_LEGENDS.filter((l) => a.cosmog.shiny.includes(l) || b.cosmog.shiny.includes(l)),
      evolved: Math.max(evolvedOf(a.cosmog), evolvedOf(b.cosmog)),
    },
    trials: TRIAL_IDS.filter((id) => a.trials.includes(id) || b.trials.includes(id)),
    style: b.style ?? a.style,
    kubfuShiny: a.kubfuShiny || b.kubfuShiny,
    nuts: Math.max(a.nuts, b.nuts),
  }
}

/* ---------------- Zygarde ---------------- */

/** The Cube's pieces: Cells up to `ZYGARDE.cells`, Cores up to `ZYGARDE.cores` (so 100% needs every Core). */
export const cubePieces = (p: Pick<PathsSave, 'cells' | 'cores'>) => Math.min(p.cells, ZYGARDE.cells) + Math.min(p.cores, ZYGARDE.cores)

/**
 * The Cube after taking a piece: a Cell adds a Cell; a Core adds a Core while
 * the Cube lacks some, and once it holds all `ZYGARDE.cores`, turns into
 * `ZYGARDE.extraCore` Cells instead (`converted`, 0 otherwise).
 */
export const takePiece = <P extends Pick<PathsSave, 'cells' | 'cores'>>(p: P, core: boolean): { paths: P; converted: number } => {
  if (!core) return { paths: { ...p, cells: p.cells + 1 }, converted: 0 }
  if (p.cores < ZYGARDE.cores) return { paths: { ...p, cores: p.cores + 1 }, converted: 0 }
  return { paths: { ...p, cells: p.cells + ZYGARDE.extraCore }, converted: ZYGARDE.extraCore }
}

/**
 * How many Cells a run of `seed` brings (`ZYGARDE.perRun`), whether a Core
 * comes with them and whether that Core is shiny (`ZYGARDE.shinyCore`): drawn
 * apart from the run's rng. The shiny is the shell's to show and bank, never
 * the simulation's, so no run plays any differently for it.
 */
export const runPieces = (seed: number) => {
  const roll = hash2(seed, 1, 7187)
  let acc = 0
  const cells = ZYGARDE.perRun.findIndex((p) => (acc += p) > roll)
  const core = hash2(seed, 2, 7187) < ZYGARDE.core
  return { cells: cells < 0 ? ZYGARDE.perRun.length - 1 : cells, core, shiny: core && hash2(seed, 3, 7187) < ZYGARDE.shinyCore }
}

/** The Cube after taking a Core that shone: it counts as any Core (`takePiece`), and Zygarde's shiny is due (`pathGiftList`). */
export const takeShinyCore = <P extends Pick<PathsSave, 'cells' | 'cores' | 'shinyCore'>>(p: P): { paths: P; converted: number } => {
  const took = takePiece(p, true)
  return { paths: { ...took.paths, shinyCore: true }, converted: took.converted }
}

/* ---------------- Cosmog ---------------- */

/** Whether `hour` (0–23 on the device's clock) is the Sun's. */
export const sunHour = (hour: number) => hour >= COSMOG.day[0] && hour < COSMOG.day[1]

/** Whether Cosmog's research is done. */
const researched = (c: CosmogSave) => COSMOG.research.every((s) => c.research.includes(s))

/** The legends a Cosmog still grows for: one never raised, or, once raised, its shiny still to come (`COSMOG.shiny`). */
const cosmogWants = (c: CosmogSave) => COSMOG_LEGENDS.filter((l) => !c.raised.includes(l) || !c.shiny.includes(l))

/** Cosmog's research is done: it's in the lobby, growing, until both legends and both their shinies are raised. */
export const cosmogHere = (c: CosmogSave) => researched(c) && cosmogWants(c).length > 0

/** What Cosmog is now: Cosmog, Cosmoem, or null while there's none (its research to do, or both legends raised). */
export const cosmogStage = (c: CosmogSave): 'cosmog' | 'cosmoem' | null => (!cosmogHere(c) ? null : c.runs >= COSMOG.cosmoem ? 'cosmoem' : 'cosmog')

/**
 * The one legend a Cosmog surely grows into, or null when the hours decide:
 * the one never raised when the other was (the second Cosmog), or, with both
 * raised, the one whose shiny is still to come when the other's came.
 */
export const cosmogSure = (c: CosmogSave): CosmogLegend | null => {
  const missing = COSMOG_LEGENDS.filter((l) => !c.raised.includes(l))
  if (missing.length > 0) return missing.length === 1 ? missing[0]! : null
  const wants = cosmogWants(c)
  return wants.length === 1 ? wants[0]! : null
}

/**
 * The legend this Cosmog leans toward: the one it surely grows into
 * (`cosmogSure`), else the hours its runs ended at (the Sun's, Solgaleo; the
 * Moon's, Lunala; a tie goes to the run that tips it, `sunNow`).
 */
export const cosmogLean = (c: CosmogSave, sunNow: boolean): CosmogLegend => {
  const sure = cosmogSure(c)
  if (sure) return sure
  if (c.sun !== c.moon) return c.sun > c.moon ? 'solgaleo' : 'lunala'
  return sunNow ? 'solgaleo' : 'lunala'
}

/** What a run reads for Cosmog: how long it lasted, whether it won, whether it beat a rift's legendary. */
export type CosmogRun = { time: number; victory: boolean; rift: boolean }

/**
 * Cosmog after a run that ended at `hour` (the device's clock): a win by
 * night, a win by day and a rift's legendary beaten each tick a research step
 * off (one a run); once they're done, every run of `COSMOG.minRun` seconds or
 * more counts toward growing, and at `COSMOG.evolve` it becomes its legend
 * (`raised`) and a new Cosmog starts over. A Cosmog grown into a legend
 * already raised is back for its shiny: `roll` (0..1, the shell's) under
 * `COSMOG.shiny` raises it shiny (`shiny`), else it brings nothing new.
 * `first`: the run's first record (a run recorded again, at endless or the
 * way out, counts once).
 */
export const recordCosmog = (c: CosmogSave, run: CosmogRun, hour: number, first: boolean, roll = 1): CosmogSave => {
  if (!first) return c
  const sun = sunHour(hour)
  if (!cosmogHere(c)) {
    if (researched(c)) return c
    const step = COSMOG.research.find((s) => !c.research.includes(s) && (s === 'rift' ? run.rift : run.victory && (s === 'day') === sun))
    return step ? { ...c, research: COSMOG.research.filter((s) => s === step || c.research.includes(s)) } : c
  }
  if (run.time < COSMOG.minRun) return c
  const grown = { ...c, runs: c.runs + 1, sun: c.sun + (sun ? 1 : 0), moon: c.moon + (sun ? 0 : 1) }
  if (grown.runs < COSMOG.evolve) return grown
  const legend = cosmogLean(grown, sun)
  const shiny = c.raised.includes(legend) && roll < COSMOG.shiny
  return {
    ...c,
    runs: 0,
    sun: 0,
    moon: 0,
    raised: COSMOG_LEGENDS.filter((l) => l === legend || c.raised.includes(l)),
    shiny: COSMOG_LEGENDS.filter((l) => (shiny && l === legend) || c.shiny.includes(l)),
    evolved: evolvedOf(c) + 1,
  }
}

/**
 * What a run's record did to Cosmog (`recordCosmog`, `before` to `after`, the
 * run ended at `hour`): raised a legend for the first time, raised its shiny,
 * or raised one already owned (nothing new); null while it grows.
 */
export const cosmogGrew = (before: CosmogSave, after: CosmogSave, hour: number): { legend: CosmogLegend; outcome: 'new' | 'shiny' | 'again' } | null => {
  const fresh = COSMOG_LEGENDS.find((l) => after.raised.includes(l) && !before.raised.includes(l))
  if (fresh) return { legend: fresh, outcome: 'new' }
  const shiny = COSMOG_LEGENDS.find((l) => after.shiny.includes(l) && !before.shiny.includes(l))
  if (shiny) return { legend: shiny, outcome: 'shiny' }
  if (!cosmogHere(before) || before.runs + 1 < COSMOG.evolve || after.runs !== 0) return null
  // Grown into a legend already raised, its shiny not with it: the one it leaned toward as the run ended.
  const sun = sunHour(hour)
  return { legend: cosmogLean({ ...before, sun: before.sun + (sun ? 1 : 0), moon: before.moon + (sun ? 0 : 1) }, sun), outcome: 'again' }
}

/**
 * What a run's record (`recordCosmog`, `before` to `after`, `first` the run's
 * first record, `time` its seconds) tells of a Cosmog still growing, for the
 * run's end: too short to count (`short`), or counted (`cosmoem`: the one that
 * turned it into Cosmoem), with its stage, its runs counted and the Sun's and
 * the Moon's runs so far. Null when there's no Cosmog growing, the run was
 * recorded already, or it grew into its legend (`cosmogGrew` tells that).
 */
export type CosmogNews = { kind: 'short' | 'counted' | 'cosmoem'; stage: 'cosmog' | 'cosmoem'; runs: number; sun: number; moon: number }

export const cosmogNews = (before: CosmogSave, after: CosmogSave, time: number, first: boolean): CosmogNews | null => {
  const stage = cosmogStage(after)
  if (!first || !stage || !cosmogHere(before) || evolvedOf(after) > evolvedOf(before)) return null
  const kind = time < COSMOG.minRun ? 'short' : cosmogStage(before) === stage ? 'counted' : 'cosmoem'
  return { kind, stage, runs: after.runs, sun: after.sun, moon: after.moon }
}

/* ---------------- Kubfu ---------------- */

/** The towers climbed. */
export const towersOf = (trials: readonly TrialId[]): Tower[] => TOWERS.filter((t) => trials.includes(t))

/** The style Urshifu wears: the chosen tower when it's climbed, else the first one climbed, else null (none yet). */
export const styleOf = (paths: Pick<PathsSave, 'trials' | 'style'>): Tower | null => {
  const climbed = towersOf(paths.trials)
  return paths.style !== null && climbed.includes(paths.style) ? paths.style : (climbed[0] ?? null)
}

/** Whether the trial can be taken now: each floor after the one before it, either tower after every floor. */
export const trialOpen = (trials: readonly TrialId[], id: TrialId) => {
  const floor = FLOORS.findIndex((f) => f === id)
  return floor >= 0 ? FLOORS.slice(0, floor).every((f) => trials.includes(f)) : kubfuJoined(trials)
}

/** Kubfu joined: every floor cleared. */
export const kubfuJoined = (trials: readonly TrialId[]) => FLOORS.every((f) => trials.includes(f))

/** The trials after clearing `id` (a trial not open yet changes nothing). */
export const clearTrial = (trials: readonly TrialId[], id: TrialId): TrialId[] =>
  trialOpen(trials, id) && !trials.includes(id) ? TRIAL_IDS.filter((t) => t === id || trials.includes(t)) : [...trials]

/** The floor whose clear brings Kubfu, and, once it has joined, its shiny (`KUBFU.shiny`). */
export const KUBFU_FLOOR = FLOORS[FLOORS.length - 1]!

/** Whether the last floor is open again for Kubfu's shiny: Kubfu joined, its shiny not owned (`owned`: the save's shiny, or a gift on its way). */
export const kubfuHunt = (paths: Pick<PathsSave, 'trials' | 'kubfuShiny'>, owned: boolean) => kubfuJoined(paths.trials) && !paths.kubfuShiny && !owned

/**
 * The paths after `id` is cleared while Kubfu is already with the player
 * (`kubfuHunt`): the last floor cleared again brings its shiny when `roll`
 * (0..1, the shell's) is under `KUBFU.shiny` (`shiny`), else nothing new
 * (`again`); any other trial, or no hunt, changes nothing here (null).
 */
export const retakeFloor = <P extends Pick<PathsSave, 'trials' | 'kubfuShiny'>>(paths: P, id: TrialId, owned: boolean, roll: number): { paths: P; outcome: 'shiny' | 'again' } | null => {
  if (id !== KUBFU_FLOOR || !kubfuHunt(paths, owned)) return null
  return roll < KUBFU.shiny ? { paths: { ...paths, kubfuShiny: true }, outcome: 'shiny' } : { paths, outcome: 'again' }
}

/* ---------------- Regigigas ---------------- */

/** Whether every waker is captured (`REGIGIGAS.wakers`): `captured` says whether a legend is. */
export const giantAwake = (captured: (id: LegendId) => boolean) => REGIGIGAS.wakers.every((id) => captured(id))

/**
 * The Regis the run of `seed` brings the Ruínas da Decisão for, once
 * Regigigas is captured: the ones still free (`RUINS.odds`); none when the
 * run brings no Ruins. Drawn first, so a run brings the Ruins or the temple.
 * `wanted`: whether a Regi still sleeps there, by default until it's
 * captured; the shell keeps one captured there until its shiny is owned too
 * (`legendWantIn`), as a wave legendary it comes shiny one time in 8.
 */
export const ruinsRun = (seed: number, captured: (id: LegendId) => boolean, wanted: (id: RuinsRegi) => boolean = (id) => !captured(id)): RuinsRegi[] => {
  const free = RUINS_LEGENDS.filter(wanted)
  return captured('regigigas') && free.length > 0 && hash2(seed, 5, 7187) < RUINS.odds ? free : []
}

/** Whether the run of `seed` brings the temple: only once the trio is captured; often until Regigigas is, now and then after. */
export const templeRun = (seed: number, awake: boolean, caught: boolean) => awake && hash2(seed, 3, 7187) < (caught ? REGIGIGAS.rematch : REGIGIGAS.temple)

/* ---------------- Forms ---------------- */

/**
 * The path forms a run with `legend` starts with open, from the save: Zygarde's
 * by the Cube's pieces, Urshifu's by the style worn (`styleOf`), Melmetal by the Hex Nuts.
 */
export const openForms = (paths: PathsSave, legend: string): PathFormId[] => {
  if (!isLegend(legend)) return []
  const pieces = cubePieces(paths)
  const tower = styleOf(paths)
  const open: Record<PathFormId, boolean> = {
    zygarde10: pieces >= ZYGARDE.formes.ten,
    zygarde50: pieces >= ZYGARDE.formes.fifty,
    zygardeComplete: pieces >= ZYGARDE.formes.complete,
    urshifuSingle: tower !== null && TOWER_FORM[tower] === 'urshifuSingle',
    urshifuRapid: tower !== null && TOWER_FORM[tower] === 'urshifuRapid',
    melmetal: paths.nuts >= MELTAN.nuts,
  }
  return PATH_FORM_IDS.filter((id) => PATH_FORMS[id].legend === legend && open[id])
}

/* ---------------- Gifts ---------------- */

const PREFIX = 'path:'

export const isPathGift = (id: string) => id.startsWith(PREFIX)

const legendGift = (legend: LegendId, path: PathId): Gift => ({ id: `${PREFIX}${legend}`, content: { kind: 'legend', legend }, reason: { kind: 'path', path } })

/** Zygarde's shiny, for a shiny Core taken (`takeShinyCore`): it comes beside Zygarde's own gift, never before it, and leaves the Normal one as it was. */
export const ZYGARDE_SHINY_GIFT_ID = `${PREFIX}zygardeShiny`

/** A path legend's shiny, beside its own gift (never before it), leaving the Normal one as it was. */
const shinyGift = (legend: LegendId, path: PathId): Gift => ({ id: `${PREFIX}${legend}Shiny`, content: { kind: 'legend', legend, shiny: true }, reason: { kind: 'path', path } })

/**
 * Every legend the paths brought on this save, applied or not: Zygarde at 10%
 * (and its shiny with a shiny Core taken), Kubfu when it joins (and its shiny
 * once the last floor cleared again brought it), the legends Cosmog grew into
 * (and the ones it grew into shiny).
 */
export const pathGiftList = (save: { paths: PathsSave }): Gift[] => [
  ...(cubePieces(save.paths) >= ZYGARDE.formes.ten ? [legendGift('zygarde', 'zygarde')] : []),
  ...(cubePieces(save.paths) >= ZYGARDE.formes.ten && save.paths.shinyCore ? [shinyGift('zygarde', 'zygarde')] : []),
  ...(kubfuJoined(save.paths.trials) ? [legendGift('kubfu', 'kubfu')] : []),
  ...(kubfuJoined(save.paths.trials) && save.paths.kubfuShiny ? [shinyGift('kubfu', 'kubfu')] : []),
  ...COSMOG_LEGENDS.filter((l) => save.paths.cosmog.raised.includes(l)).map((l) => legendGift(l, 'cosmog')),
  ...COSMOG_LEGENDS.filter((l) => save.paths.cosmog.raised.includes(l) && save.paths.cosmog.shiny.includes(l)).map((l) => shinyGift(l, 'cosmog')),
]

/** The gifts waiting to be opened. */
export const pathGifts = (save: { paths: PathsSave; gifts: readonly string[] }): Gift[] => pathGiftList(save).filter((g) => !save.gifts.includes(g.id))
