import { CHRISTMAS_RUN } from '../data/christmasRun'
import { BUFFS } from '../data/consumables'
import { ENEMIES } from '../data/enemies'
import { playCry, playSfx } from '../engine/audio'
import { addPresents } from '../game/christmasSave'
import { teamLegend } from '../game/legend'
import type { DayKey } from '../game/day'
import { isChristmasNight } from '../game/christmas'
import { FIELD, type FieldMissionKind } from '../game/fieldMissionRules'
import type { LandmarkId } from '../data/landmarks'
import type { LandmarkMoment } from '../game/landmarks'
import type { MapEventNotice } from '../game/mapEvents'
import type { Game, GameEvent } from '../game/types'
import { formatNumber, formatPokeDollars } from '../i18n'
import { runWords } from '../i18n/natal/runs'
import { presentIconUrl } from '../natalIcons'
import { snowmanIcon } from '../render/christmasRunArt'
import { chimneyIcon, sledIcon } from '../render/christmasMissions'
import { consumableIcon } from '../render/props'
import { cryUrl, portraitUrl } from '../render/sprites'
import { h, rich } from './dom'
import { updateSave } from './save'
import { winterBossExtras } from './natalBosses'
import './natalRun.css'

/**
 * The shell's side of a Christmas run (Natal 2026, `game/christmasRun.ts`):
 * the sack's counter on the HUD, the results' chip, the run's toasts and
 * sounds, and banking the presents into the save. Nothing here shows in a run
 * that isn't a Christmas run.
 */

/** The run's toasts, as `main.ts` gives them: `news` for what asks for attention, `aside` for the rest. */
export type RunSay = (content: HTMLElement | string, ms?: number, key?: string | null) => void

/* ---------------- HUD and results ---------------- */

/** The sack's counter beside the ₽ (hidden outside a Christmas run): `update` each frame with the run on screen. */
export const presentCounter = () => {
  const count = h('span')
  const el = h('div', { class: 'kills presents hidden' }, h('img', { src: presentIconUrl(), alt: runWords().presents }), count)
  let shown = -1
  return {
    el,
    update: (g: Game) => {
      const c = g.christmas
      el.classList.toggle('hidden', c === null)
      if (c === null || c.presents === shown) return
      shown = c.presents
      count.textContent = String(shown)
    },
  }
}

/** The results' chip with the presents the run brought (`presents`: this player's, their share in co-op); nothing outside a Christmas run. */
export const presentsChip = (g: Game, presents = g.christmas?.presents ?? 0) =>
  g.christmas !== null && h('span', { class: 'news-chip present-chip' }, h('img', { src: presentIconUrl(), alt: runWords().presents }), `+${formatNumber(presents)}`)

/* ---------------- Toasts and sounds ---------------- */

const toast = (icon: string, text: string, hint?: string) =>
  h('span', { class: 'item-toast natal-toast' }, h('img', { src: icon, alt: '' }), hint ? h('span', {}, rich(text), h('small', {}, hint)) : rich(text))

/** A Christmas run started (`day`: the event day it was dealt for): what's different today (the Christmas Night says its own). Nothing for any other run. */
export const natalRunStarted = (day: DayKey | null | undefined, aside: RunSay) => {
  if (!day) return
  const m = runWords()
  const night = isChristmasNight(day)
  aside(toast(presentIconUrl(), night ? m.night : m.started, night ? m.nightHint : m.startedHint), 4600, 'natalRun')
}

/** A Christmas run's event on screen and in the speakers; false when the event isn't one of its own. */
export const natalRunEvent = (e: GameEvent, news: RunSay, aside: RunSay): boolean => {
  const m = runWords()
  switch (e.kind) {
    case 'present':
      playSfx('giftPickup', 50)
      return true
    case 'snowman': {
      if (!e.prank) {
        playSfx('giftOpen')
        aside(toast(snowmanIcon(), m.gift), 2200, 'snowman')
        return true
      }
      const def = ENEMIES[e.prank]
      playSfx('trick')
      playCry(cryUrl(def.dex), 0.5)
      news(toast(portraitUrl(def.dex), m.prank(def.name)), 2600, 'snowman')
      return true
    }
    case 'presentFlurry':
      if (e.moment === 'warn') aside(toast(presentIconUrl(), m.flurryWarn), 2600, 'presentFlurry')
      if (e.moment === 'start') {
        playSfx('levelUp')
        news(toast(presentIconUrl(), m.flurry), 3600, 'presentFlurry')
      }
      return true
    case 'natalMap': {
      const n = e.notice
      const delibird = ENEMIES.delibird.dex
      if (n.kind === 'pineLit') {
        playSfx('treeBell')
        news(toast(consumableIcon(n.buff), m.pineLit(BUFFS[n.buff].name, n.presents)), 3400, 'lightPine')
      } else if (n.kind === 'courier') {
        playCry(cryUrl(delibird), 0.4)
        news(toast(portraitUrl(delibird), m.courier(n.cost)), 4000, 'courier')
      } else if (n.kind === 'courierTrade') {
        playSfx('payDay')
        aside(toast(presentIconUrl(), m.courierTrade(n.cost)), 3000, 'courier')
      } else if (n.kind === 'courierShort') aside(toast(presentIconUrl(), m.courierShort(n.cost - n.have)), 2600, 'courier')
      else {
        playSfx('escaped')
        aside(toast(portraitUrl(delibird), m.courierLeft), 2000, 'courier')
      }
      return true
    }
    default:
      return false
  }
}

/**
 * A field mission's notice as a Christmas run words it: Chaminés (the collect
 * mission) and Trenó atolado (the escort). False for anything else, which the
 * game's own feedback takes (`mapEventFeedback`): the defense, and every
 * other map event.
 */
export const natalMissionFeedback = (notice: MapEventNotice, news: RunSay, aside: RunSay): boolean => {
  const m = runWords()
  const stantler = ENEMIES.stantler.dex
  const natal = (mission: FieldMissionKind) => mission === 'collect' || mission === 'escort'
  const icon = (mission: FieldMissionKind) => (mission === 'collect' ? chimneyIcon() : sledIcon())
  switch (notice.kind) {
    case 'mission':
      if (!natal(notice.mission)) return false
      playSfx('altar')
      if (notice.mission === 'escort') playCry(cryUrl(stantler), 0.4)
      news(toast(icon(notice.mission), notice.mission === 'collect' ? m.chimneys(notice.balls) : m.sled), 4000, 'mission')
      return true
    case 'ballFound':
      playSfx('pickup')
      aside(toast(chimneyIcon(), m.chimneyDone(notice.got, notice.of)), 1400, 'ballFound')
      return true
    case 'togepiJoin':
      playCry(cryUrl(stantler), 0.4)
      aside(toast(sledIcon(), m.sledFree), 3000, 'togepiJoin')
      return true
    case 'missionDone':
      if (!natal(notice.mission)) return false
      playSfx('payDay')
      aside(toast(presentIconUrl(), m.missionDone(formatPokeDollars(notice.coins))), 3600, 'missionDone')
      return true
    case 'missionFailed':
      if (!natal(notice.mission)) return false
      playSfx('escaped')
      aside(toast(icon(notice.mission), notice.mission === 'collect' ? m.chimneysFailed : m.sledFailed), 2600, 'missionFailed')
      return true
    default:
      return false
  }
}

/**
 * A landmark's moment in a Christmas run, after the game's own feedback
 * (`landmarkFeedback`): the cottage is the Oficina do Delibird, so the sign
 * that just slid in takes its name and the crate's toast its words.
 */
export const natalLandmark = (root: HTMLElement, g: Game, id: LandmarkId, moment: LandmarkMoment, aside: RunSay) => {
  if (g.christmas === null || id !== 'cottage') return
  const m = runWords()
  if (moment === 'spot') {
    const sign = root.querySelector<HTMLElement>(':scope > .landmark-sign')
    const name = sign?.querySelector('b')
    const hint = sign?.querySelector('small')
    if (name) name.textContent = m.workshop
    // Co-op keeps the landmarks' treasures shut (`COOP_LOCKS`): no crate to promise there.
    if (hint) hint.textContent = g.coop === null ? m.workshopHint : m.workshopBusy
  } else if (moment === 'loot') {
    playSfx('giftOpen')
    aside(toast(presentIconUrl(), m.workshopLoot), 3000, 'landmark')
  }
}

/* ---------------- Banking ---------------- */

/** Presents of each solo run already in the save (a run banks more than once: at its victory, then at its end). */
const banked = new WeakMap<Game, number>()

/** Banks a solo run's presents into the save (`Save.christmas.presents`): what it collected since it last banked. Co-op banks its share with the ₽ (`bankCoopRun`). */
export const bankPresents = (g: Game) => {
  if (g.christmas === null || g.coop !== null) return
  const paid = banked.get(g) ?? 0
  const got = g.christmas.presents
  if (got <= paid) return
  banked.set(g, got)
  updateSave((save) => addPresents(save, got - paid))
}

/** A co-op result card's presents beside its ₽ (`CoopPayout.presents`, the player's share of the team's sack); nothing when the run brought none. */
export const coopPresents = (presents: number): HTMLElement[] =>
  presents > 0 ? [h('img', { class: 'team-pay-present', src: presentIconUrl(), alt: runWords().presents }), h('b', {}, `+${formatNumber(presents)}`)] : []

/* ---------------- Sprites ---------------- */

/**
 * Species a Christmas run may need outside its drawn cast, with when they can
 * first show up (`castNeeds`' extras): the snowmen's pranksters, the
 * Delibird viajante, the stuck sled's Stantler and the surprise bosses still
 * to come (`winterBossExtras`). None for any other run.
 */
export const natalRunExtras = (g: Game): { dex: number; at: number }[] => {
  if (g.christmas === null) return []
  const s = CHRISTMAS_RUN.snowman
  // Stantler's sheet for the stuck sled (the escort mission), a little before the first mission can start.
  const others = [
    // Delibird from the start: it's in its workshop (the map's cottage) before it ever comes by.
    { dex: ENEMIES.delibird.dex, at: 0 },
    { dex: ENEMIES.stantler.dex, at: Math.max(0, FIELD.first - 30) },
  ]
  others.push(...winterBossExtras(g))
  return teamLegend(g) !== null
    ? [{ dex: ENEMIES[s.prankster.legend].dex, at: 0 }, ...others]
    : [
        { dex: ENEMIES[s.prankster.early].dex, at: 0 },
        { dex: ENEMIES[s.prankster.late].dex, at: Math.max(0, s.snomUntil - 60) },
        ...others,
      ]
}
