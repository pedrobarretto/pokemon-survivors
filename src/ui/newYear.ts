import { NEW_YEAR } from '../data/newYear'
import { playSfx } from '../engine/audio'
import { createShow, isNewYearDay, stepShow, type ShowFrame } from '../newYear'
import { newYearWords } from '../i18n/newYear'
import { drawSky, goesUp, stepSky } from '../render/newYearArt'
import { digitAt, DIGIT_COLORS, RISE, SHOW_SHELLS, skyFloor, stageFor, underYear, type Party, type Stage } from '../render/newYearShow'
import { h } from './dom'
import { afterMapSign } from './mapSign'
import { today } from './save'
import { runToast } from './toasts'
import './newYear.css'

/**
 * New Year's shell (`data/newYear.ts` has its hours and the rules): the
 * lobby's and the Poké Realm's one clock of the show (`stepNewYear`, once a
 * menu frame by whichever draws the world), its sky over that world
 * (`drawNewYear`), its quiet sounds, the words over it (`newYearLayer`), the
 * party the Pokémon throw (`newYearParty`) and the one line a run gets
 * (`newYearInRun`). It all follows the device's own midnight, so a game left
 * open starts, plays and ends it by itself; outside its hours every call here
 * is a comparison and nothing draws.
 */

const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
/** Motion reduced: the year and the shells stand still, coming and going slowly, and nobody hops. */
const still = () => reduced?.matches ?? false

/* ---------------- What this device already saw ---------------- */

const KEY = 'ps:newYear'
/** `show`: the show was seen on this device; `run`: a run said its line. */
type Seen = { show?: boolean; run?: boolean }
let seen: Seen | null = null

const seenHere = (): Seen => {
  if (seen) return seen
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    const kept = typeof raw === 'object' && raw !== null ? raw : {}
    seen = { show: 'show' in kept && kept.show === true, run: 'run' in kept && kept.run === true }
  } catch {
    seen = {}
  }
  return seen
}

const mark = (what: keyof Seen) => {
  seen = { ...seenHere(), [what]: true }
  try {
    localStorage.setItem(KEY, JSON.stringify(seen))
  } catch {
    // A device that keeps nothing sees the show again.
  }
}

/* ---------------- The frame ---------------- */

const show = createShow()
const OFF: ShowFrame = { phase: 'off', t: 0, dusk: 0 }
let frame: ShowFrame = OFF
/** The last frame's moment, for the sounds between the two. */
let before: ShowFrame = OFF
/** Whether the sky still has something to draw (the night lifting after the last frame of the day). */
let dark = false
let stage: Stage | null = null
/** What the stage was laid out between. */
let stageKey = ''

/** Whether the clock crossed `at` s of the show this frame. */
const crossed = (at: number) => frame.t >= at && before.t < at && frame.t - before.t < 0.5

/** The show's sounds, low under the music: a tick a second, the bell at midnight, a rocket's whistle, each shell's soft thump. The light hours are silent. */
const sound = () => {
  const running = (f: ShowFrame) => f.phase === 'countdown' || f.phase === 'show'
  if (!running(frame) || !running(before)) return
  if (frame.phase === 'countdown') {
    if (Math.floor(frame.t) !== Math.floor(before.t)) playSfx('countTick')
  }
  if (crossed(0)) playSfx('midnight')
  if (still()) return
  for (const [i, s] of SHOW_SHELLS.entries()) {
    if (!goesUp(i)) continue
    if (crossed(s.at - RISE)) playSfx('rocketRise', 500)
    if (crossed(s.at)) playSfx(s.kind === 'crackle' || s.kind === 'willow' ? 'fireworkCrackle' : 'fireworkBurst', 120)
  }
  for (const d of DIGIT_COLORS.keys()) if (crossed(digitAt(d))) playSfx('fireworkBurst', 120)
}

/**
 * Steps the show to now, once a frame of the lobby, a menu or the Realm:
 * `ready` while nothing stands over the sky (a first visit's show waits for
 * it, and only a show watched so far counts as seen).
 */
export const stepNewYear = (dt: number, ready: boolean) => {
  before = frame
  frame = stepShow(show, today().getTime(), seenHere().show === true, ready)
  if (frame.phase === 'off' && !dark) return frame
  dark = stepSky(frame, before.phase === 'off' && frame.phase !== 'countdown' ? 0 : dt, still())
  if (ready) sound()
  if (ready && frame.phase === 'show' && frame.t >= NEW_YEAR.show.seen && !seenHere().show) mark('show')
  return frame
}

/**
 * Draws the night and the fireworks over the world just drawn (after
 * `stepNewYear`): `top` is what the screen keeps at its top and `floor` where
 * what stands under the year begins (view px; null: nothing does), `deep` how
 * dark the sky itself is.
 */
export const drawNewYear = (ctx: CanvasRenderingContext2D, w: number, h: number, time: number, top = 0, floor: number | null = null, deep = 1) => {
  if (frame.phase === 'off' && !dark) return
  // Once the year's rockets are up it stays where it is, whatever the lobby puts under it.
  const settled = frame.phase === 'show' && frame.t > NEW_YEAR.show.digits - RISE && !stageKey.endsWith('null')
  const laid = `${top},${floor}`
  if (!stage || stage.w !== w || stage.h !== h || (!settled && laid !== stageKey)) {
    stage = stageFor(w, h, top, floor)
    stageKey = laid
  }
  drawSky(ctx, stage, frame, time, still(), deep)
}

/** The countdown or the show is on: the lobby's cards stand back and its Pokémon gather. */
export const newYearShowing = () => frame.phase === 'countdown' || (frame.phase === 'show' && frame.t < NEW_YEAR.show.length - 2)

/** Whether it's the day's light hours: the greeting stays over the lobby. */
export const newYearLight = () => frame.phase === 'light'

/** The bottom of the show's sky with its words (view px): the lobby's Pokémon gather under it. Null while there's no show. */
export const showFloor = () => (stage && newYearShowing() ? skyFloor(stage) : null)

const party: Party = { t: 0, lively: false }
/** How the Pokémon celebrate now: null outside the day, in the countdown and with motion reduced. */
export const newYearParty = (): Party | null => {
  if (still() || (frame.phase !== 'show' && frame.phase !== 'light')) return null
  party.t = frame.t
  party.lively = frame.phase === 'show'
  return party
}

/* ---------------- The words ---------------- */

/**
 * The show's words, HTML over the canvas that never takes a tap: the
 * countdown's numbers, the greeting at midnight and the wish right under the
 * year. `update` lays them out each frame (`scale`: CSS px a world px takes,
 * after the interface's own zoom); `shown` false hides them (a trip, a sheet).
 * `greets`: past the show, it greets whoever comes in for a moment too (the
 * Realm; the lobby keeps its own greeting up, `newYearGreeting`).
 */
export const newYearLayer = (greets = false) => {
  const count = h('b', { class: 'ny-count arc-outline', 'aria-hidden': 'true' })
  const line = h('p', { class: 'ny-line arc-outline', role: 'status' })
  const el = h('div', { class: 'ny-layer' }, count, line)
  let countText = ''
  let lineText = ''
  let at = ''
  /** The second of the day this screen came into its light hours. */
  let cameAt: number | null = null
  const setCount = (text: string) => {
    if (text === countText) return
    countText = text
    count.textContent = text
    count.classList.toggle('last', text !== '' && Number(text) <= 3)
    // Each number pops in anew.
    count.classList.remove('pop')
    void count.offsetWidth
    if (text) count.classList.add('pop')
  }
  const setLine = (text: string) => {
    if (text === lineText) return
    lineText = text
    // The words fade out as they are: only new ones are written.
    if (text) line.textContent = text
    line.classList.toggle('on', text !== '')
    el.classList.toggle('speaks', text !== '')
  }
  const update = (scale: number, shown: boolean) => {
    if (greets && frame.phase === 'light' && shown) cameAt ??= frame.t
    const greeting = cameAt !== null && frame.phase === 'light' && frame.t - cameAt < NEW_YEAR.show.hello[1]
    const on = shown && stage !== null && (frame.phase === 'countdown' || frame.phase === 'show' || greeting)
    setCount(on && frame.phase === 'countdown' ? String(Math.min(NEW_YEAR.countdown, Math.ceil(-frame.t))) : '')
    const { hello, wish } = NEW_YEAR.show
    const within = ([from, to]: readonly [number, number]) => frame.t >= from && frame.t < to
    // Motion reduced, the year stands from the start: so does its wish.
    const words = on && greeting ? newYearWords().greet : on && frame.phase === 'show' ? (within(hello) ? newYearWords().greet : within(wish) || (still() && frame.t < wish[1]) ? newYearWords().wish : '') : ''
    setLine(words)
    if (!on || !stage) return
    const key = `${Math.round((stage.yearTop + stage.cell * 5) * scale)},${Math.round(underYear(stage) * scale)},${Math.round(stage.cell * 10 * scale)}`
    if (key === at) return
    at = key
    const [middle, under, tall] = key.split(',')
    el.style.setProperty('--ny-middle', `${middle}px`)
    el.style.setProperty('--ny-under', `${under}px`)
    el.style.setProperty('--ny-tall', `${tall}px`)
  }
  return { el, update }
}

/** The light hours' greeting over the lobby's cast, hidden outside them: `room` is what it takes at the top of the cast's slot (CSS px). */
export const newYearGreeting = () => {
  const el = h('p', { class: 'ny-greet arc-outline', hidden: true })
  const tick = () => {
    const on = newYearLight()
    if (el.hidden !== on) return
    el.hidden = !on
    if (on) el.textContent = newYearWords().greet
  }
  return { el, tick, room: () => (el.hidden ? 0 : el.offsetHeight + 4) }
}

/* ---------------- A run's line ---------------- */

/** A run on January 1 (or running as it comes) says it once on this device, a toast like any other and nothing else: no fireworks over a fight. */
export const newYearInRun = (root: HTMLElement) => {
  if (seen?.run || !isNewYearDay(today().getTime()) || seenHere().run) return
  mark('run')
  afterMapSign(root, () => runToast(root, 'minor', newYearWords().greet, 4200, 'newYear'))
}

/** What a dev build may do to it (`ps.newYear`, `ui/newYearDev.ts`). */
export const newYearState = () => ({ frame, stage, seen: seenHere(), show })
export const forgetNewYear = (seenShow = false) => {
  show.start = null
  show.last = -Infinity
  seen = { show: seenShow }
  try {
    localStorage.setItem(KEY, JSON.stringify(seen))
  } catch {
    // Nothing kept.
  }
}
