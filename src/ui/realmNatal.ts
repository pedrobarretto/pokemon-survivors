import { CHRISTMAS } from '../data/christmas'
import { REALM_EVENTS, type RealmEventKind } from '../data/realmEvents'
import { REALM_ROOMS, type Point, type Shape, type Spot, type TownRoomId } from '../data/realmMap'
import { NATAL_TREE } from '../data/realmNatal'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d, createCanvas } from '../engine/pixelart'
import { decorSnow, isDecorDay, isLeftoverDay } from '../data/natalDecor'
import { isChristmasNight } from '../game/christmas'
import { brasiliaDay, dayNumber } from '../game/day'
import { formatNumber } from '../i18n'
import { linkWords } from '../i18n/natal/links'
import { realmNatalWords } from '../i18n/natal/realm'
import { presentIconUrl } from '../natalIcons'
import type { TreeStage } from '../render/natalMeadow'
import { dressRealm, flySleigh, restSolids, sleighFlying, treeLabelTop, winterSolids } from '../render/realmNatal'
import { realmWinter } from '../render/realmNatalArt'
import { REST_TREE_LABEL } from '../render/realmNatalRest'
import { drawTreeView, ORNAMENTS, ornamentsHungOn, ornamentsOn, ornamentUrl, TREE_VIEW } from '../render/realmNatalTree'
import { portraitUrl } from '../render/sprites'
import { h } from './dom'
import { presentStanding } from '../game/christmasGoal'
import { presentGoal } from '../presentGoal'
import { natalTreeStage, TREE_STAGES } from './natalLobby'
import { today } from './save'
import type { Screen } from './screens'
import './realmNatal.css'

/**
 * Natal 2026 on the Poké Realm's screen (`ui/realm.ts` calls here by a line
 * each): what today's town wears (`natalFrame`, from the Brasília day on the
 * missions' clock and the device's hour), the ground and the spot the
 * decoration adds to the plaza while the winter is up, and the community
 * tree's sheet. Outside the winter everything here answers as if it weren't
 * there. The drawing is `render/realmNatal.ts`'s.
 */

/* ---------------- The community goal ---------------- */

/**
 * The community goal as the tree's sheet shows it: its stage (the tree's, the
 * same the lobby's tree shows) and, when the goal says them, the presents
 * everyone gathered against the next stage's mark (`have` and `need`).
 */
export type TreeGoal = { stage: TreeStage; have: number | null; need: number | null }

/**
 * The community goal now: the stage is the lobby's (`natalTreeStage`, fed by
 * the Meta da comunidade, `src/presentGoal.ts`) and the numbers are the
 * presents the API last counted against the next stage's mark (none before
 * its first answer, or once every stage is reached).
 */
const goalFeed = (): TreeGoal => {
  const goal = presentGoal()
  return { stage: natalTreeStage(), have: goal?.presents ?? null, need: goal ? presentStanding(goal.presents).next : null }
}

/* ---------------- Today's dress ---------------- */

/** The device's night: from 18:00 to 5:59 the lights and the star are lit. */
const nightAt = (now: Date) => now.getHours() >= 18 || now.getHours() < 6

/** What the dev console holds whatever the day says (`ps.realmNatal`); null follows the day. */
const held: { winter: boolean | null; stage: TreeStage | null; night: boolean | null; eve: boolean | null; day: number | null; depth: number | null } = {
  winter: null,
  stage: null,
  night: null,
  eve: null,
  day: null,
  depth: null,
}

/** Today's dress, worked out once a minute (it's asked every frame). */
let dress = { minute: -1, winter: false, rest: false, depth: 0, eve: false, day: 0, night: false }

const dressNow = () => {
  const now = today()
  const minute = Math.floor(now.getTime() / 60_000)
  if (dress.minute !== minute) {
    const day = brasiliaDay(now)
    dress = { minute, winter: isDecorDay(day), rest: isLeftoverDay(day), depth: decorSnow(day), eve: isChristmasNight(day), day: dayNumber(day) - dayNumber(CHRISTMAS.from), night: nightAt(now) }
  }
  return dress
}

/** Whether the town wears its winter now: the opening day through the decoration's last (`data/natalDecor.ts`). */
export const realmWinterUp = () => held.winter ?? dressNow().winter

/** What of Natal stands in the town: the whole `winter`, the few pieces the grace keeps (`rest`), or nothing. */
export type NatalTown = 'winter' | 'rest' | null

export const natalTown = (): NatalTown => (realmWinterUp() ? 'winter' : dressNow().rest ? 'rest' : null)

let rang = false
/** The screen's clock at the last frame, for the dev console's flight. */
let lastClock = 0

/**
 * Dresses the town for this frame: `room` is the one on screen, `me` where
 * the player's own trainer stands, `hour` the Hora do Realm running (the
 * Nevasca blows in its room), `clock` the screen's own (s). The sleigh's
 * bells ring as it comes on the Christmas Night.
 */
export const natalFrame = (room: TownRoomId | null, me: Point | null, hour: RealmEventKind | null, clock: number) => {
  lastClock = clock
  const d = dressNow()
  const winter = held.winter ?? d.winter
  dressRealm({
    winter,
    rest: !winter && d.rest,
    depth: held.depth ?? (winter && !d.winter ? 0.6 : d.depth),
    night: held.night ?? d.night,
    eve: held.eve ?? d.eve,
    stage: held.stage ?? goalFeed().stage,
    day: held.day ?? d.day,
    blizzard: hour === 'blizzard' && room === REALM_EVENTS.blizzard.room,
    me,
  })
  if (!winter || room === null) return
  const flying = sleighFlying(clock)
  if (flying && !rang) playSfx('treeBell')
  rang = flying
}

/* ---------------- The ground and the spot ---------------- */

type Ground = { w: number; h: number; solid: readonly Shape[] }

const grounds = new Map<string, Ground>()

/** A town room's ground with what stands of Natal on it; null with none of it. */
export const natalGround = (room: TownRoomId, town: NatalTown): Ground | null => {
  if (town === null) return null
  const key = `${town}:${room}`
  let g = grounds.get(key)
  if (!g) grounds.set(key, (g = { w: REALM_ROOMS[room].w, h: REALM_ROOMS[room].h, solid: [...REALM_ROOMS[room].solid, ...(town === 'winter' ? winterSolids : restSolids)(room)] }))
  return g
}

/** The community tree's spot: each player's own, like the Game Corner's stairs (never in the room's `spots`, so their indices stay). */
export const TREE_SPOT = { kind: 'natalTree', at: NATAL_TREE.spot.at, reach: NATAL_TREE.spot.reach } as const satisfies Spot

/** The plaza's spots with the tree's. */
export const NATAL_PLAZA_SPOTS: readonly Spot[] = [...REALM_ROOMS.plaza.spots, TREE_SPOT]

/** Where a label over the plaza's spot at `at` floats (world px, its bottom middle), when it's the tree's; else null. */
export const treeLabelAt = (at: Point): Point | null =>
  at.x !== TREE_SPOT.at.x || at.y !== TREE_SPOT.at.y ? null : realmWinter.rest ? REST_TREE_LABEL : { x: at.x, y: treeLabelTop() }

/* ---------------- The tree's sheet ---------------- */

/** How many times the sheet's tree is drawn larger than its pixels. */
const VIEW_SCALE = 2

/**
 * The community tree's sheet (the plaza's tree spot): the tree as it stands
 * today, the goal's stage in pips (and the presents toward the next one, when
 * the goal tells them), the way on to the Meta da comunidade (`goal`, when
 * the screen has one) and the ornaments hung so far, today's first (one or
 * two a day until the tree is whole, then none: `ornamentsHungOn`).
 */
export const openNatalTree = (root: HTMLElement, input: Input, opts: { close: () => void; goal?: () => void }): Screen => {
  const w = realmNatalWords().tree
  const goal = opts.goal
  const feed = goalFeed()
  const stage = realmWinter.stage
  const day = realmWinter.day
  const hung = ornamentsOn(day)
  const canvas = createCanvas(TREE_VIEW.w, TREE_VIEW.h)
  canvas.className = 'ntree-view'
  canvas.style.width = `${TREE_VIEW.w * VIEW_SCALE}px`
  const ctx = context2d(canvas)
  const pips = h('div', { class: 'ntree-pips', role: 'img', 'aria-label': w.stage(stage, TREE_STAGES) }, ...Array.from({ length: TREE_STAGES }, (_, i) => h('i', { class: i < stage ? 'on' : '' })))
  const progress = stage >= TREE_STAGES ? w.full : feed.have !== null && feed.need !== null ? w.progress(formatNumber(feed.have), formatNumber(feed.need)) : null
  const todays = ornamentsHungOn(day)
  const names = todays.map((i) => w.ornaments[ORNAMENTS[i]!.id])
  const ornament = (i: number) => {
    const o = ORNAMENTS[i]!
    const on = i < hung
    const el = h('li', { class: `ntree-orn${on ? ' on' : ''}${todays.includes(i) ? ' today' : ''}`, title: on ? w.ornaments[o.id] : '' }, on ? h('img', { src: ornamentUrl(i), alt: w.ornaments[o.id] }) : h('span', { 'aria-hidden': 'true' }, `${i + 1}`))
    return el
  }
  const panel = h(
    'div',
    { class: 'ntree box', role: 'dialog', 'aria-label': w.title },
    h(
      'header',
      { class: 'ntree-head' },
      h('img', { class: 'ntree-face', src: portraitUrl(225), alt: '', width: 40, height: 40 }),
      h('div', { class: 'ntree-title' }, h('h2', {}, w.title), h('small', {}, w.guard)),
      h('button', { class: 'ntree-close', type: 'button', 'aria-label': w.close, onclick: () => opts.close() }, '×'),
    ),
    h(
      'div',
      { class: 'ntree-body' },
      h('div', { class: 'ntree-stage' }, canvas),
      h(
        'div',
        { class: 'ntree-text' },
        h('p', { class: 'ntree-intro' }, w.intro),
        h(
          'div',
          { class: 'ntree-goal' },
          h('b', {}, w.stage(stage, TREE_STAGES)),
          pips,
          h('p', {}, w.stages[stage] ?? ''),
          progress ? h('p', { class: 'ntree-progress' }, progress) : null,
          // On to the Meta da comunidade (the Presentes de Natal sheet): each stage's prize and what this player added.
          goal ? h('button', { class: 'ntree-more', type: 'button', onclick: () => (playSfx('select'), goal()) }, h('img', { src: presentIconUrl(), alt: '' }), linkWords().tree.goal, h('span', { 'aria-hidden': 'true' }, '›')) : null,
        ),
        h(
          'div',
          { class: 'ntree-day' },
          todays.length > 0
            ? h('p', { class: 'ntree-today' }, ...todays.map((i) => h('img', { src: ornamentUrl(i), alt: '' })), h('span', {}, h('small', {}, w.today(todays.length)), h('b', {}, names.length > 1 ? w.both(names[0]!, names[1]!) : names[0]!)))
            : null,
          h('p', { class: 'ntree-count' }, w.hung(hung, ORNAMENTS.length)),
          h('ul', { class: 'ntree-orns' }, ...ORNAMENTS.map((_, i) => ornament(i))),
          h('p', { class: 'ntree-note' }, stage < 2 && hung > 2 ? w.waiting : hung >= ORNAMENTS.length ? w.whole : w.daily),
          h('p', { class: 'ntree-note' }, w.night),
        ),
      ),
    ),
  )
  const el: HTMLElement = h(
    'div',
    {
      class: 'screen ntree-screen',
      onclick: (e: Event) => {
        if (e.target === el) opts.close()
      },
    },
    panel,
  )
  root.append(el)
  let clock = 0
  const off = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace' || key === 'Enter' || key === 'KeyE') opts.close()
  })
  return {
    el,
    // The sheet's tree is always lit, so the lights and the star show whatever the hour.
    tick: (dt) => void drawTreeView(ctx, stage, day, (clock += dt), true),
    dispose: () => (off(), el.remove()),
  }
}

/* ---------------- Dev ---------------- */

/**
 * `ps.realmNatal` (dev builds), with `ps.natal('2026-12-20')` setting the day
 * before the Realm opens (`ps.realm('local')`): `('stage', 4)` holds the
 * community tree at a stage, 0 to 5, `('day', 9)` the event day (0 the
 * opening day; 9 hangs fifteen ornaments, 10 the last two: `ornamentsOn`),
 * `('night', true)` the device's night (false the day), `('eve', true)` the
 * Christmas Night (22 to 25/12, the Festa de Natal), `('depth', 0.5)` the
 * snow's depth, `('fly')` sends the sleigh across now, `('winter', true)` puts
 * the winter up whatever the day (the ground and the tree's spot follow as
 * the Realm opens), `('reset')` lets go of what's held and no argument prints
 * the dress. The Nevasca is the Hora do Realm's: `ps.realm('hour', 'blizzard')`.
 */
export const realmNatalDev = (what?: 'stage' | 'day' | 'night' | 'eve' | 'depth' | 'fly' | 'winter' | 'reset', value?: number | boolean | null) => {
  const flag = typeof value === 'boolean' ? value : null
  if (what === 'stage') held.stage = typeof value === 'number' ? (Math.max(0, Math.min(TREE_STAGES, Math.round(value))) as TreeStage) : null
  if (what === 'day') held.day = typeof value === 'number' ? Math.max(0, Math.round(value)) : null
  if (what === 'depth') held.depth = typeof value === 'number' ? Math.max(0, Math.min(1, value)) : null
  if (what === 'night') held.night = flag
  if (what === 'eve') held.eve = flag
  if (what === 'winter') held.winter = flag
  if (what === 'reset') held.winter = held.stage = held.night = held.eve = held.day = held.depth = null
  if (what === 'fly') flySleigh(lastClock)
  return { held: { ...held }, shown: { ...realmWinter, me: undefined }, ornaments: ornamentsOn(realmWinter.day) }
}
