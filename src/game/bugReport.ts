import { isRecord, wholeNumber } from './parse'

/**
 * A bug report (Ajustes → Sobre, the pause menu, or the prompt after the game
 * closed mid-run): what the player wrote and, unless they turned it off, the
 * technical info the game gathered (`src/bugReport.ts`). The API posts it to
 * the community Discord's #bug-reports (`server/src/bugReports.ts`). Pure;
 * shared with the API, which trusts nothing the parser doesn't rebuild.
 */

/** Lengths in characters (code points), how many errors and gamepad ids ride along, and how many reports an IP or an account sends per hour. */
export const BUG_REPORT = { text: { min: 5, max: 1000 }, errors: 5, message: 300, stack: 1200, field: 200, pads: 4, perHour: 5 } as const

/** An uncaught error or unhandled rejection the game caught (`window` `error` / `unhandledrejection`). */
export type BugError = {
  kind: 'error' | 'rejection'
  message: string
  /** `file:line:col`, when the browser said. */
  source: string
  stack: string
  /** ISO time it happened. */
  at: string
}

/** The run on screen, as plain numbers and ids: never the save. */
export type BugRun = {
  partner: string
  /** The stage (or Mega) it's in now. */
  form: string
  difficulty: string
  /** Seconds survived, on the run's clock. It stops inside a rift, so every rift's crash reads as the minute its portal was entered. */
  time: number
  /** Seconds really played, rifts included; 0 from a build before the field. */
  played: number
  level: number
  phase: string
  biome: string
  /** Wild Pokémon on the field, a hint for crashes under load. */
  enemies: number
  /** Attacks and hazards in flight (the player's and the world's). */
  projectiles: number
  /** The last wave event that started (`swarm`, `boss`…) and the boss on the field (its species), if any. */
  wave: string
  boss: string
  /** The rift (`rift:kyogre`) or place (`cave`) the player is in, if any. */
  place: string
  /** The rift's act (`crossing`, `encounter`, `battle`, `capture`), if in one. */
  act: string
}

/** Graphics memory and frame pace on the device: what tells a phone killing the tab under load apart from a bug. */
export type BugPerf = {
  /** Canvases the game made that are still alive (`createCanvas`), and their pixels in MB (w×h×4). */
  canvases: number
  canvasMb: number
  /** The most of each since the run started. */
  peakCanvases: number
  peakCanvasMb: number
  /** Average time between frames (ms) over the last couple of seconds. */
  frameMs: number | null
  /** Times this session the browser wiped every canvas unannounced, refused a canvas its context, and read a viewport the game wouldn't fit or left the canvas the wrong size (`canvasLosses`). */
  wiped: number
  refused: number
  badViewport: number
}

/** How the page that found a crash came to be: `reload`, `back_forward`, `navigate` (an address, a link, a new tab), or '' where the browser doesn't say. */
export const PAGE_ENTRIES = ['reload', 'back_forward', 'navigate', ''] as const
export type PageEntry = (typeof PAGE_ENTRIES)[number]

/**
 * What tells one kind of closing from another: what the page held outside the canvases and did last
 * (the breadcrumb, `src/crumb.ts`), and how the next page found it. Nothing about the player.
 */
export type BugTrail = {
  /** Seconds the page had been open. */
  up: number
  /** The run's last key moment (`boss`, `rift`, `pick`…) and its second, and how far its launch had got. */
  moment: string
  momentAt: number | null
  launch: string
  /** The sprite sheets' decoded pixels (MB), with the run's peak, and how many. */
  sheetMb: number
  peakSheetMb: number
  sheets: number
  quality: string
  /** The safe mode's level the run played at. */
  safeLevel: number
  /** Seconds from the watch's last write to the next page: a few when the page came right back. */
  gap: number | null
  entry: PageEntry
  /** The same tab came back (a page that died and was reloaded), not a new one. */
  sameTab: boolean
  /** The browser says it threw the tab away itself to free memory (`document.wasDiscarded`, Chromium). */
  discarded: boolean
}

/** The run the game was in when the page died last time, as the crash watch last saw it. */
export type BugCrash = {
  /** When the watch last wrote it (ISO). */
  at: string
  version: string
  run: BugRun | null
  /** JS heap in MB then (Chrome only). */
  heapMb: number | null
  perf: BugPerf | null
  /** The last error of that session, if any. */
  error: BugError | null
  /** Null from clients older than the field. */
  trail: BugTrail | null
}

/** What the player plays with, as `engine/input.ts` names it. */
export const INPUT_KINDS = ['keyboard', 'mouse', 'touch', 'gamepad'] as const
export type InputKind = (typeof INPUT_KINDS)[number]

/** How the player was playing: a drifting stick walks the Pokémon on its own, so the pads plugged in matter even when the keys were used last. */
export type BugInput = {
  /** The kind used last in a run (or anywhere, before the first run), null before any input. */
  last: InputKind | null
  /** `Gamepad.id` of each pad connected, at most `BUG_REPORT.pads`. */
  pads: string[]
}

/** Everything a report carries besides the player's words. */
export type BugTech = {
  /** The build (`__GAME_VERSION__`, a commit). */
  version: string
  locale: string
  userAgent: string
  /** `412x915` (CSS px). */
  screen: string
  viewport: string
  dpr: number
  /** `navigator.deviceMemory` (GB) and `hardwareConcurrency`, where the browser says. */
  memory: number | null
  cores: number | null
  heapMb: number | null
  /** Installed as an app (PWA). */
  standalone: boolean
  touch: boolean
  /** Null from clients older than the field. */
  input: BugInput | null
  /** Seconds since the page loaded. */
  uptime: number
  perf: BugPerf | null
  /** The screen on top (`settings-screen`, `pause`…). */
  view: string
  run: BugRun | null
  /** Newest last. */
  errors: BugError[]
  crash: BugCrash | null
}

export type BugReport = { text: string; tech: BugTech | null }

const length = (s: string) => [...s].length

/** The first `max` characters (code points), so a cut never splits an emoji. */
export const clip = (s: string, max: number) => (length(s) > max ? [...s].slice(0, max - 1).join('') + '…' : s)

// Control and invisible formatting characters (zero-width, bidi overrides). Whitespace ones are handled apart.
const INVISIBLE = /(?!\s)[\p{Cc}\p{Cf}]/gu

/** A line of technical text: no control characters, clipped. Anything not a string reads as empty. */
const line = (v: unknown, max: number = BUG_REPORT.field) => (typeof v === 'string' ? clip(v.replace(INVISIBLE, '').replace(/\s+/g, ' ').trim(), max) : '')

/** A stack: its lines kept, clipped. */
const block = (v: unknown, max: number) => (typeof v === 'string' ? clip(v.replace(INVISIBLE, '').replace(/\r\n?/g, '\n').trim(), max) : '')

/** A finite number in `min..max`, rounded to 2 decimals, else null. */
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.round(v * 100) / 100 : null)

const parseError = (v: unknown): BugError | null => {
  if (!isRecord(v)) return null
  const message = line(v.message, BUG_REPORT.message)
  if (!message) return null
  return { kind: v.kind === 'rejection' ? 'rejection' : 'error', message, source: line(v.source), stack: block(v.stack, BUG_REPORT.stack), at: line(v.at, 40) }
}

const parseRun = (v: unknown): BugRun | null =>
  isRecord(v)
    ? {
        partner: line(v.partner, 40),
        form: line(v.form, 40),
        difficulty: line(v.difficulty, 20),
        time: wholeNumber(v.time, 24 * 3600),
        played: wholeNumber(v.played, 24 * 3600),
        level: wholeNumber(v.level, 999),
        phase: line(v.phase, 20),
        biome: line(v.biome, 20),
        enemies: wholeNumber(v.enemies, 100_000),
        projectiles: wholeNumber(v.projectiles, 100_000),
        wave: line(v.wave, 20),
        boss: line(v.boss, 40),
        place: line(v.place, 40),
        act: line(v.act, 20),
      }
    : null

const parsePerf = (v: unknown): BugPerf | null =>
  isRecord(v)
    ? {
        canvases: wholeNumber(v.canvases, 1e6),
        canvasMb: num(v.canvasMb, 0, 1e6) ?? 0,
        peakCanvases: wholeNumber(v.peakCanvases, 1e6),
        peakCanvasMb: num(v.peakCanvasMb, 0, 1e6) ?? 0,
        frameMs: num(v.frameMs, 0, 1e4),
        wiped: wholeNumber(v.wiped, 1e6),
        refused: wholeNumber(v.refused, 1e6),
        badViewport: wholeNumber(v.badViewport, 1e6),
      }
    : null

const parseInput = (v: unknown): BugInput | null =>
  isRecord(v)
    ? {
        last: INPUT_KINDS.find((k) => k === v.last) ?? null,
        pads: (Array.isArray(v.pads) ? v.pads : []).map((id) => line(id, 100)).filter(Boolean).slice(0, BUG_REPORT.pads),
      }
    : null

const parseTrail = (v: unknown): BugTrail | null =>
  isRecord(v)
    ? {
        up: wholeNumber(v.up, 1e9),
        moment: line(v.moment, 20),
        momentAt: num(v.momentAt, 0, 24 * 3600),
        launch: line(v.launch, 20),
        sheetMb: num(v.sheetMb, 0, 1e6) ?? 0,
        peakSheetMb: num(v.peakSheetMb, 0, 1e6) ?? 0,
        sheets: wholeNumber(v.sheets, 1e6),
        quality: line(v.quality, 10),
        safeLevel: wholeNumber(v.safeLevel, 9),
        gap: num(v.gap, 0, 1e9),
        entry: PAGE_ENTRIES.find((e) => e === v.entry) ?? '',
        sameTab: v.sameTab === true,
        discarded: v.discarded === true,
      }
    : null

/** The crashed run, from the API's body or the crash watch in localStorage. */
export const parseBugCrash = (v: unknown): BugCrash | null =>
  isRecord(v)
    ? { at: line(v.at, 40), version: line(v.version, 40), run: parseRun(v.run), heapMb: num(v.heapMb, 0, 1e6), perf: parsePerf(v.perf), error: parseError(v.error), trail: parseTrail(v.trail) }
    : null

/** The technical info, rebuilt field by field: unknown fields are dropped, strings clipped, odd numbers null. */
export const parseBugTech = (v: unknown): BugTech | null => {
  if (!isRecord(v)) return null
  return {
    version: line(v.version, 40),
    locale: line(v.locale, 10),
    userAgent: line(v.userAgent, 400),
    screen: line(v.screen, 20),
    viewport: line(v.viewport, 20),
    dpr: num(v.dpr, 0, 16) ?? 1,
    memory: num(v.memory, 0, 1024),
    cores: num(v.cores, 0, 1024),
    heapMb: num(v.heapMb, 0, 1e6),
    standalone: v.standalone === true,
    touch: v.touch === true,
    input: parseInput(v.input),
    uptime: wholeNumber(v.uptime, 1e9),
    perf: parsePerf(v.perf),
    view: line(v.view, 60),
    run: parseRun(v.run),
    errors: (Array.isArray(v.errors) ? v.errors : []).slice(-BUG_REPORT.errors).map(parseError).filter((e): e is BugError => e !== null),
    crash: parseBugCrash(v.crash),
  }
}

/** What the player wrote: whitespace tidied, at most one blank line in a row, no invisible characters. */
export const cleanBugText = (v: string) =>
  v
    .replace(INVISIBLE, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

/** A report from the game: `{ text, tech? }`. Null when the text is too short or too long; a `tech` that isn't an object is dropped. */
export const parseBugReport = (v: unknown): BugReport | null => {
  if (!isRecord(v) || typeof v.text !== 'string') return null
  const text = cleanBugText(v.text)
  if (length(text) < BUG_REPORT.text.min || length(text) > BUG_REPORT.text.max) return null
  return { text, tech: parseBugTech(v.tech) }
}
