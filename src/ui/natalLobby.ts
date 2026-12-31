import { accountHandle } from '../account'
import type { Input } from '../engine/input'
import { decorSnow, isDecorDay, isLeftoverDay } from '../data/natalDecor'
import { christmasDaysLeft, isChristmasNight, secondWeekOpen } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { decorWords } from '../i18n/natal/decor'
import { teaserWords } from '../i18n/natal/teaser'
import { BOW_SIZE, BULB_FRAME, LIGHTS_TILE, SNOW_CAP, bowUrl, bulbFrameUrl, lightsTileUrl, snowCapUrl } from '../render/natalDecorArt'
import { winterLook } from '../render/natalDress'
import { createWinter, tuneWinter, type TreeStage } from '../render/natalMeadow'
import { OVAL } from '../render/plaza'
import { loadSleighStop, SLEIGH_KEEPER } from '../render/sleighStop'
import { portraitUrl } from '../render/sprites'
import { onPresentGoal, presentGoalStage } from '../presentGoal'
import type { TitleScene } from '../render/titleScene'
import { emotionUrl, type Speaker } from './dialogue'
import { h } from './dom'
import { chaletGiftWaits, chaletStep } from '../chalet'
import { openChaletWay } from './chaletWay'
import { natalCard, natalScreen, presentButton } from './natal'
import { natalToday, today } from './save'
import type { Screen } from './screens'
import './natalLobby.css'

/**
 * Natal 2026's decoration of the lobby (`game/christmas.ts` says when): the
 * meadow under snow (`dressMeadow`), the title and the lobby's cards dressed
 * (`natalDress`), the event's Hoje card and the present at the door, and the
 * one way they all lead (`openNatal`). Switched on by the Brasília day alone,
 * on the missions' clock; outside the event nothing here shows.
 */

/* ---------------- What the other fronts feed ---------------- */

/** The community tree's stages: the goal's, which the lobby's tree grows through. */
export const TREE_STAGES = 5

/**
 * What the lobby's Natal card and the present at the door show: whether
 * today's present waits at the chalet (a dot on both), and the community
 * goal's stage (the card's pips, and the tree on the meadow), null while
 * there's no goal to show.
 */
export type NatalCardState = { gift: boolean; goal: { stage: TreeStage } | null }

/**
 * Whether a present waits to be opened at the chalet now (`src/chalet.ts`): a
 * guest's first one always does; an account's by what the API last said, kept
 * on the device, so this never waits on the network.
 */
const giftFeed = (): boolean => chaletGiftWaits()

/**
 * The community goal's stage, 0 to `TREE_STAGES`; null hides it: the Meta da
 * comunidade's, as the API last counted it (`src/presentGoal.ts`), null
 * before its first answer.
 */
const goalFeed = (): NatalCardState['goal'] => {
  const stage = presentGoalStage()
  return stage === null ? null : { stage: Math.max(0, Math.min(TREE_STAGES, stage)) as TreeStage }
}

/** What the dev console holds whatever the day and the feeds say (`ps.natalDecor`); null follows them. */
const held: { stage: TreeStage | null; night: boolean | null; gift: boolean | null; fly: boolean } = { stage: null, night: null, gift: null, fly: false }

export const natalCardState = (): NatalCardState => ({ gift: held.gift ?? giftFeed(), goal: held.stage !== null ? { stage: held.stage } : goalFeed() })

/** The stage the lobby's tree stands at: the community goal's, a pot waiting (0) while there's none. */
export const natalTreeStage = (): TreeStage => natalCardState().goal?.stage ?? 0

/* ---------------- The way to the chalet ---------------- */

/** Where a way into Natal started: the Hoje card, the present at the door, or the sleigh stop itself. */
export type NatalFrom = 'card' | 'present' | 'sleigh'

/**
 * Where the lobby's three ways into Natal lead (the Hoje card, the present at
 * the door and the Parada do trenó all call this, over the meadow once the
 * camera is at the stop; in the countdown, over the title): the countdown's
 * preview sheet while the lobby counts down, then the Chalé do Delibird
 * (`ui/chaletWay.ts`): straight inside for an account, through its window with
 * the invite for a guest.
 */
export const openNatal = (root: HTMLElement, input: Input, close: () => void, _from: NatalFrom): Screen =>
  natalToday() === 'teaser' ? natalScreen(root, input, close) : openChaletWay(root, input, close)

/** Whether the lobby's ways into Natal go by the sleigh stop: from the opening day through the grace (the countdown opens its sheet on the spot). */
export const natalBySleigh = () => {
  const standing = natalToday()
  return standing === 'open' || standing === 'grace'
}

/** Delibird as a dialogue speaker at the sleigh stop: its name in its red and its emotion portraits. */
export const sleighSpeaker = (): Speaker => ({
  name: SLEIGH_KEEPER.name,
  color: '#c83030',
  portrait: (emotion) => h('img', { src: emotionUrl(SLEIGH_KEEPER.dex, emotion), alt: '', width: 40, height: 40 }),
})

const SEEN = 'ps:sleighSeen'

/** Whether this device already heard Delibird's first words at the stop; `mark` remembers it. */
export const sleighSeen = () => {
  try {
    return localStorage.getItem(SEEN) !== null
  } catch {
    return true
  }
}

export const markSleighSeen = () => {
  try {
    localStorage.setItem(SEEN, '1')
  } catch {
    // Nothing to do.
  }
}

/* ---------------- The Hoje card and the present ---------------- */

/** Whether the lobby shows Natal's card today: counting down, open, or in the grace (the chalet's late presents). */
export const natalLobbyShows = () => {
  const standing = natalToday()
  return standing === 'teaser' || standing === 'open' || standing === 'grace'
}

const dot = () => h('em', { class: 'arc-badge natal-dot', 'aria-hidden': 'true' }, '!')

/**
 * The lobby's Natal card: the countdown's while it counts down (`natalCard`);
 * from the opening day on, the event's, under a bow: today's line (a present
 * waiting, the Christmas Night, the days left), a dot when a present waits
 * and the community tree's stage in pips beside its name.
 */
export const natalLobbyCard = () => {
  if (natalToday() === 'teaser') return natalCard()
  // The hook's funnel starts here: the lobby showed the way to the chalet (once per device).
  chaletStep('card')
  const el = fillNatalCard(h('button', { class: 'arc-card lobby-day natal natal-open', type: 'button' }))
  // The pips follow the goal as the API answers, in place (the lobby keeps the same button).
  const off = onPresentGoal(() => (el.isConnected ? fillNatalCard(el) : off()))
  return el
}

/** Lays the open event's card out from today's state, in place. */
const fillNatalCard = (el: HTMLButtonElement) => {
  const w = decorWords()
  const name = teaserWords().name
  const day = brasiliaDay(today())
  const state = natalCardState()
  const left = christmasDaysLeft(day)
  const line = state.gift ? w.card.gift : isChristmasNight(day) ? w.card.night : left !== null ? w.card.daysLeft(left) : w.card.grace
  const pips = state.goal && h('span', { class: 'natal-pips', 'aria-hidden': 'true' }, ...Array.from({ length: TREE_STAGES }, (_, i) => h('i', { class: i < state.goal!.stage ? 'on' : '' })))
  el.replaceChildren(
    h('span', { class: 'lobby-day-icon' }, h('img', { class: 'lobby-natal-face', src: portraitUrl(SLEIGH_KEEPER.dex), alt: '' })),
    h('span', { class: 'lobby-day-text' }, h('b', {}, h('span', { class: 'natal-name' }, name), pips), h('small', {}, line)),
    ...(state.gift ? [dot()] : []),
  )
  el.setAttribute('aria-label', [`${name}: ${line}`, ...(state.goal ? [w.card.goal(state.goal.stage, TREE_STAGES)] : [])].join('. '))
  return el
}

/**
 * The present beside the lobby's Pokémon (its art is drawn with the cast,
 * `castPainter`): the countdown's with its opening day, then the one left at
 * the door, tagged with who it's for (the account's @handle; a guest's says
 * "for you") and a dot when today's present waits. Null outside the event.
 */
export const natalPresent = () => {
  const standing = natalToday()
  if (standing === 'teaser') return presentButton()
  if (standing !== 'open' && standing !== 'grace') return null
  const w = decorWords()
  const handle = accountHandle()
  return h(
    'button',
    { class: 'lobby-present natal-door', type: 'button', hidden: true, 'aria-label': w.present.label },
    h('span', { class: 'lobby-present-tag' }, handle ? w.present.to(`@${handle}`) : w.present.you),
    natalCardState().gift ? dot() : null,
  )
}

/* ---------------- The title and the lobby dressed ---------------- */

let styled = false

/** Hands the CSS the decoration's pictures (drawn in code, `render/natalDecorArt.ts`), once. */
const style = () => {
  if (styled) return
  styled = true
  const root = document.documentElement.style
  root.setProperty('--natal-cap', `url(${snowCapUrl()})`)
  root.setProperty('--natal-lights', `url(${lightsTileUrl()})`)
  root.setProperty('--natal-frame-a', `url(${bulbFrameUrl(0)})`)
  root.setProperty('--natal-frame-b', `url(${bulbFrameUrl(1)})`)
  root.setProperty('--natal-bow', `url(${bowUrl()})`)
  root.setProperty('--natal-cap-end', `${SNOW_CAP.end}`)
  root.setProperty('--natal-cap-h', `${SNOW_CAP.h}`)
  root.setProperty('--natal-cap-lap', `${SNOW_CAP.lap}`)
  root.setProperty('--natal-lights-w', `${LIGHTS_TILE.w}`)
  root.setProperty('--natal-lights-h', `${LIGHTS_TILE.h}`)
  root.setProperty('--natal-frame-cell', `${BULB_FRAME.cell}`)
  root.setProperty('--natal-bow-w', `${BOW_SIZE.w}`)
  root.setProperty('--natal-bow-h', `${BOW_SIZE.h}`)
}

/**
 * Dresses the title's screen for today (`el` is the `.title-home`): while the
 * decoration is up (`data/natalDecor.ts`), snow on the lobby's cards, the string of
 * lights across the top and the bulbs round "press start" (`natalLobby.css`,
 * under `.natal-lobby`). The string is its own layer under the lobby's
 * blocks, so it never covers a button nor takes a tap. Nothing outside the
 * winter.
 */
export const natalDress = (el: HTMLElement) => {
  if (!isDecorDay(brasiliaDay(today()))) return
  style()
  el.classList.add('natal-lobby')
  el.prepend(h('div', { class: 'natal-lights', 'aria-hidden': 'true' }))
}

/** Which logo the title wears today: Natal's (a hat, snow and a garland) while the decoration is up. */
export const natalLogo = () => isDecorDay(brasiliaDay(today()))

/* ---------------- The meadow ---------------- */

type Box = { left: number; top: number; right: number; bottom: number }

/** The title's intro as the meadow hears of it (`Winter.title`): its logo's box and its prompt's (view px), `wait` until they're laid out, null off the intro. */
let intro: readonly Box[] | 'wait' | null = null
let introKey = ''
let introAge = 0

/**
 * Tells the meadow where the title's intro stands, so the winter's tree and
 * snowman keep clear of the logo and of "press start": called every frame by
 * the title with its screen while the intro shows (measured a few times a
 * second; `scale` is CSS px per view px) and with null once the lobby is up.
 */
export const natalIntroRoom = (screen: HTMLElement | null, scale: number) => {
  if (!screen || !winterLook.on) return void (intro = null)
  if (intro !== null && introAge++ % 20 !== 0) return
  const boxes: Box[] = []
  for (const part of screen.querySelectorAll('.title-logo.shown, .press-start')) {
    const r = part.getBoundingClientRect()
    // Read where it rests: the logo bobs (`bob` in style.css), and every bob placed the winter anew, fading its pieces in again (WAV-307).
    const lift = new DOMMatrixReadOnly(getComputedStyle(part).transform).m42
    if (r.width > 4 && r.height > 4) boxes.push({ left: r.left / scale, top: (r.top - lift) / scale, right: r.right / scale, bottom: (r.bottom - lift) / scale })
  }
  if (boxes.length < 2) return void (intro ??= 'wait')
  const key = boxes.map((b) => `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`).join(' ')
  if (key === introKey && intro !== 'wait' && intro !== null) return
  introKey = key
  intro = boxes
}

/** The meadow's dress for today, worked out once a minute (it's asked every menu frame). */
let dress: { minute: number; winter: boolean; rest: boolean; depth: number; night: boolean; omen: boolean } = { minute: -1, winter: false, rest: false, depth: 0, night: false, omen: false }

/** Dresses the meadow for today: the countdown's first flakes, then the winter (its snow as deep as the day says), only the sleigh stop through the grace, and nothing outside the event. */
export const dressMeadow = (scene: TitleScene) => {
  scene.snow = natalToday() === 'teaser'
  const now = today()
  const minute = Math.floor(now.getTime() / 60_000)
  if (dress.minute !== minute) {
    const day = brasiliaDay(now)
    dress = { minute, winter: isDecorDay(day), rest: isLeftoverDay(day), depth: decorSnow(day), night: isChristmasNight(day), omen: secondWeekOpen(day) }
  }
  const night = held.night ?? dress.night
  winterLook.on = dress.winter
  winterLook.depth = dress.depth
  if (dress.rest && !scene.sleighOut) loadSleighStop()
  scene.sleighOut = dress.winter || dress.rest
  if (!dress.winter) scene.winter = null
  else scene.winter = scene.winter ? tuneWinter(scene.winter, dress.depth, night, natalTreeStage(), dress.omen) : createWinter(scene.home, placesOf(scene), dress.depth, night, natalTreeStage(), dress.omen)
  if (held.fly && scene.winter) {
    held.fly = false
    scene.winter.flyAt = scene.time
  }
  if (scene.winter) scene.winter.title = intro
}

/** The meadow's places, which no pine or snowman stands in: the sleigh stop, the plaza and its shops, the Dojo and its yard, the Estádio and its forecourt, the Laboratório and its terrace (world px). */
const placesOf = ({ plaza, dojo, stadium, lab, sleigh }: TitleScene) => [
  { x: sleigh.x + 20, y: sleigh.y + 8, rx: 150, ry: 80 },
  { x: plaza.x + OVAL.x, y: plaza.y + OVAL.y - 50, rx: OVAL.rx + 60, ry: OVAL.ry + 130 },
  { x: dojo.x, y: dojo.y - 20, rx: 200, ry: 170 },
  { x: stadium.x, y: stadium.y - 30, rx: 170, ry: 150 },
  { x: lab.x, y: lab.y - 20, rx: 120, ry: 100 },
]

/* ---------------- Dev ---------------- */

/**
 * `ps.natalDecor` (dev builds), with `ps.natal('2026-12-12')` setting the
 * day: `('stage', 3)` holds the community tree at a stage, 0 to 5 (the tree
 * on the meadow and the card's pips), `('gift', true)` the dot of a present
 * waiting, `('night', true)` the Christmas Night (the aurora, the sleigh
 * crossing) on any winter day, `('fly')` sends the sleigh across now (on the
 * Christmas Night), `('sleigh')` goes to the Parada do trenó,
 * `('intro')` shows the title's intro again, `('reset')` lets go of what's
 * held, and no argument prints it. `rebuild` shows the lobby again.
 */
export const natalDecorDev =
  (rebuild: (opts?: { intro?: boolean; shop?: 'sleigh' }) => void) =>
  (what?: 'stage' | 'gift' | 'night' | 'fly' | 'sleigh' | 'intro' | 'reset', value?: number | boolean) => {
    if (what === 'stage') held.stage = typeof value === 'number' ? (Math.max(0, Math.min(TREE_STAGES, Math.round(value))) as TreeStage) : null
    if (what === 'gift') held.gift = typeof value === 'boolean' ? value : null
    if (what === 'night') held.night = typeof value === 'boolean' ? value : null
    if (what === 'reset') held.stage = held.night = held.gift = null
    if (what === 'fly') held.fly = true
    else if (what === 'sleigh') rebuild({ shop: 'sleigh' })
    else if (what === 'intro') rebuild({ intro: true })
    else if (what !== undefined) rebuild()
    return { stage: held.stage, night: held.night, gift: held.gift, shown: natalCardState() }
  }
