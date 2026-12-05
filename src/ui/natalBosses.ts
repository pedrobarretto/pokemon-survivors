import { WINTER_BOSSES } from '../data/christmas'
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies'
import { isSurpriseBoss, isWinterBoss, WINTER_BOSS } from '../data/winterBosses'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { blizzardGiftId, blizzardGifts, blizzardHuntOpen, currentLap, HUNT_LAPS, lapDone, lapFresh, lapHunted, lapPresents, lapRewards, lapShows, recordBlizzardHunt, type HuntLap } from '../game/blizzardHunt'
import { presentsLeft } from '../game/christmasSave'
import { brasiliaDay } from '../game/day'
import type { GiftContent } from '../game/gifts'
import type { Game, GameEvent } from '../game/types'
import { formatNumber, t } from '../i18n'
import { bossWords } from '../i18n/natal/bosses'
import { presentIconUrl } from '../natalIcons'
import { portraitUrl } from '../render/sprites'
import { kindGiftIcon } from '../render/winterBossFx'
import { h, later, rich } from './dom'
import { contentLine } from './gifts'
import type { RunSay } from './natalRun'
import { loadSave, today } from './save'
import { hint, menu, type Screen } from './screens'
import './natalBosses.css'

/**
 * The shell's side of Natal 2026's Chefes da Nevasca (`game/winterBosses.ts`)
 * and of the Caça da Nevasca (`game/blizzardHunt.ts`): the bosses' entrances
 * and defeats in a run, Delibird Noel's name on the boss bar, and the hunt's
 * sheet. Nothing here shows before the event opens: the bosses only
 * come in a run dealt for it, and the hunt's doors ask `blizzardHuntShows`.
 * The hunt's second lap (the ten in Nightmare runs) shows nowhere until the
 * first is complete (`lapShows`), but for what a Nightmare win pays.
 */

/** The name of the level the second lap asks for, in the game's own words. */
const nightmareName = () => t().difficulty.names[WINTER_BOSS.hunt.nightmare.difficulty]

const toast = (icon: string, text: string, hintLine?: string) =>
  h('span', { class: 'item-toast natal-toast' }, h('img', { src: icon, alt: '' }), hintLine ? h('span', {}, rich(text), h('small', {}, hintLine)) : rich(text))

/* ---------------- In a run ---------------- */

/** The name a boss wears on the boss bar when it isn't its species': Delibird Noel's. Null for everyone else. */
export const winterBossTitle = (enemy: EnemyId): string | null => (enemy === WINTER_BOSS.santa.enemy ? bossWords().santaName : null)

/**
 * A winter boss, Delibird Noel or the Christmas Night's guest comes in (the
 * run's `boss` event, after its cry): its entrance in the event's colors.
 * False for any other boss, which keeps the game's own.
 */
export const winterBossArrives = (enemy: EnemyId, news: RunSay): boolean => {
  if (!isWinterBoss(enemy) && !isSurpriseBoss(enemy)) return false
  const m = bossWords()
  const def: EnemyDef = ENEMIES[enemy]
  if (enemy === WINTER_BOSS.santa.enemy) {
    playSfx('treeBell')
    news(toast(portraitUrl(def.dex), m.santa, m.santaHint), 4600, 'winterBoss')
  } else if (enemy === WINTER_BOSS.bundle.enemy) {
    playSfx('legendary')
    news(toast(portraitUrl(def.dex), m.bundle(def.name), m.bundleHint), 4600, 'winterBoss')
  } else news(toast(portraitUrl(def.dex), m.arrives(def.name)), 3200, 'winterBoss')
  return true
}

/** The Chefes da Nevasca's events on screen and in the speakers; false when the event isn't one of theirs. */
export const winterBossEvent = (e: GameEvent, g: Game, news: RunSay, aside: RunSay): boolean => {
  const m = bossWords()
  switch (e.kind) {
    case 'kindGift':
      playSfx(e.caught ? 'heal' : 'giftOpen')
      return true
    case 'winterBoss': {
      const def: EnemyDef = ENEMIES[e.enemy]
      if (e.enemy === WINTER_BOSS.santa.enemy) {
        playSfx('giftOpen')
        news(toast(presentIconUrl(), m.santaDown(WINTER_BOSS.santa.presents)), 3600, 'winterBoss')
        return true
      }
      if (e.enemy === WINTER_BOSS.bundle.enemy) {
        playSfx('giftOpen')
        news(toast(portraitUrl(def.dex), m.bundleDown(def.name)), 4000, 'winterBoss')
        return true
      }
      // Its first defeat ticks the Caça da Nevasca off (from the run's results, `recordBlizzardHunt`): the toast says so now.
      // The save only hears at the run's end, so where the hunt stood before this boss counts the run's earlier ones too.
      const beaten = g.christmas?.blizzard.beaten ?? [e.enemy]
      const before = recordBlizzardHunt(loadSave().christmas, beaten.filter((id) => id !== e.enemy), g.difficulty)
      const first = lapFresh(before, 'first', [e.enemy], g.difficulty).length > 0
      const nightmare = lapFresh(before, 'nightmare', [e.enemy], g.difficulty).length > 0
      if (!first && !nightmare) return true
      const after = recordBlizzardHunt(before, [e.enemy], g.difficulty)
      const total = WINTER_BOSSES.length
      const level = nightmareName()
      const paid = (first ? lapPresents('first') : 0) + (nightmare ? lapPresents('nightmare') : 0)
      // One toast whatever the win ticked: the first lap's line with the Nightmare share under it, or the second lap's own
      // (its count only once that lap shows).
      const line = first
        ? toast(presentIconUrl(), m.hunted(def.name, paid, after.hunted.length, total), nightmare ? m.nightmareBonus(level, lapPresents('nightmare')) : undefined)
        : toast(presentIconUrl(), lapShows(before, 'nightmare') ? m.huntedNightmare(def.name, level, paid, after.huntedNightmare.length, total) : m.huntedNightmareEarly(def.name, level, paid))
      aside(line, 3600, 'winterBoss')
      const closed = (lap: HuntLap) => lapDone(after, lap) && !lapDone(before, lap)
      if (closed('first') || closed('nightmare')) {
        playSfx('shiny')
        news(toast(presentIconUrl(), closed('nightmare') ? m.nightmareComplete(level) : m.huntComplete), 4600, 'blizzardHunt')
      }
      return true
    }
    default:
      return false
  }
}

/**
 * Species the Chefes da Nevasca may bring outside the run's drawn cast, with
 * when they can first show up (`castNeeds`' extras): the surprise bosses still
 * to come. None in any other run.
 */
export const winterBossExtras = (g: Game): { dex: number; at: number }[] =>
  (g.christmas?.blizzard.surprises ?? []).map((s) => ({ dex: ENEMIES[s.enemy].dex, at: Math.max(0, s.at - 45) }))

/* ---------------- The Caça da Nevasca's sheet ---------------- */

/** A reward's short name, for its tile: the title's, the frame's or the sky's. */
const rewardName = (content: GiftContent) => {
  if (content.kind === 'style') {
    const names: Readonly<Record<string, string>> = t().mart.styles[content.style.slot]
    return names[content.style.id] ?? content.style.id
  }
  if (content.kind === 'cosmetic') {
    const names: Readonly<Record<string, string>> = t().arenaEffects
    return names[content.id] ?? content.id
  }
  return contentLine({ content }).text
}

/** What kind of reward a tile holds, over its name. */
const rewardKind = (content: GiftContent) => (content.kind !== 'style' ? bossWords().title : content.style.slot === 'background' ? bossWords().sky : bossWords().frame)

/** A reward as a tile: what it brings, and whether it came (✓), waits in the gift box or is still ahead (the checklist's count). */
const rewardTile = (content: GiftContent, id: string, ahead: string, waiting: readonly string[], applied: readonly string[]) => {
  const m = bossWords()
  const state = applied.includes(id) ? 'done' : waiting.includes(id) ? 'ready' : 'locked'
  return h(
    'li',
    { class: `blizzard-reward ${state}` },
    h('img', { class: 'blizzard-reward-icon', src: contentLine({ content }).src, alt: '' }),
    h('small', { class: 'blizzard-reward-kind' }, rewardKind(content)),
    h('b', { class: 'blizzard-reward-name' }, rewardName(content)),
    h('em', { class: 'blizzard-reward-at' }, state === 'done' ? `✓ ${m.received}` : state === 'ready' ? m.inGiftBox : ahead),
  )
}

/**
 * A winter boss on the checklist: its portrait and name once beaten, a shadow
 * in the snow until then. `known`: its face and name show beaten or not (the
 * second lap's page, whose ten the first lap already met).
 */
const bossTile = (id: EnemyId, hunted: readonly EnemyId[], known: boolean) => {
  const m = bossWords()
  const def: EnemyDef = ENEMIES[id]
  const got = hunted.includes(id)
  const named = got || known
  return h(
    'li',
    { class: `blizzard-boss${got ? ' hunted' : known ? ' known' : ''}`, title: named ? def.name : m.unknown },
    h('span', { class: 'blizzard-boss-face' }, h('img', { src: portraitUrl(def.dex), alt: '' })),
    h('b', {}, named ? def.name : m.unknown),
    got ? h('i', { class: 'blizzard-boss-tick', 'aria-label': m.beaten }, '✓') : null,
  )
}

/** A pool of the checklist under its heading (when its slot comes). */
const poolBox = (label: string, pool: readonly EnemyId[], hunted: readonly EnemyId[], known: boolean) =>
  h('section', { class: 'blizzard-pool' }, h('small', { class: 'blizzard-section' }, label), h('ul', { class: 'blizzard-bosses' }, ...pool.map((id) => bossTile(id, hunted, known))))

/** The hunt's body and the way to turn its page from the keys. */
export type HuntPages = {
  el: HTMLElement
  /** Turns to `to` (the other lap's page without one); false when there's nowhere to turn (the second lap doesn't show yet, or it's on it). */
  turn: (to?: HuntLap) => boolean
}

/**
 * The Caça da Nevasca as it stands in the save, for whatever shows it (its
 * own sheet, and the Presentes de Natal sheet's tab, `ui/natalEconomy.ts`):
 * the ten winter bosses in their two pools, each a shadow until beaten in a
 * Christmas run, how many fell, the player's presents, what each first defeat
 * pays and the rewards for beating them all. Once the first lap is complete
 * a switch on top turns to the second lap's page (`lapShows`), the same ten
 * as the Nightmare runs ticked them, in Nightmare's colors; it opens on it.
 */
export const blizzardHuntPages = (): HuntPages => {
  const m = bossWords()
  const save = loadSave()
  const c = save.christmas
  const total = WINTER_BOSSES.length
  const waiting = blizzardGifts(save).map((g) => g.id)
  const open = blizzardHuntOpen(brasiliaDay(today()))
  const level = nightmareName()
  const laps = HUNT_LAPS.filter((lap) => lapShows(c, lap))
  let lap = currentLap(c)
  const el = h('div', {})

  const tabs = laps.map((id) =>
    h(
      'button',
      { class: `blizzard-lap ${id}`, type: 'button', role: 'tab', onclick: () => turn(id) && playSfx('move') },
      h('span', {}, m.laps[id]),
      id === 'nightmare' ? h('small', { class: 'difficulty-tag nightmare' }, level) : null,
    ),
  )
  const switcher = laps.length > 1 ? h('div', { class: 'blizzard-laps', role: 'tablist', 'aria-label': m.lapsLabel }, ...tabs) : null

  const render = () => {
    const second = lap === 'nightmare'
    const hunted = lapHunted(c, lap)
    const done = lapDone(c, lap)
    const ahead = second ? m.nightmareAhead(hunted.length, total, level) : m.ahead(hunted.length, total)
    // The first lap, once complete, points at the second while that one is still to do.
    const lead = second
      ? done
        ? m.nightmareDone(level)
        : open
          ? m.nightmareBlurb(level, lapPresents(lap))
          : m.ended
      : done
        ? laps.length > 1 && !lapDone(c, 'nightmare') && open
          ? `${m.done} ${m.nightmareOpened(level)}`
          : m.done
        : open
          ? m.blurb(lapPresents(lap))
          : m.ended
    tabs.forEach((tab, i) => {
      tab.classList.toggle('on', laps[i] === lap)
      tab.setAttribute('aria-selected', String(laps[i] === lap))
    })
    el.className = `blizzard-body lap-${lap}${switcher ? ' laps' : ''}`
    el.replaceChildren(
      // The switch is the body's own child: over the words upright and on a wide screen, over the checklist on a phone lying down (the CSS places it).
      ...(switcher ? [switcher] : []),
      h(
        'div',
        { class: 'blizzard-side' },
        h('div', { class: 'blizzard-head' }, h('div', { class: 'dialog-title blizzard-title' }, m.hunt), h('b', { class: 'blizzard-count', 'aria-label': ahead }, m.count(hunted.length, total))),
        h('span', { class: 'blizzard-bar', 'aria-hidden': 'true' }, h('span', { style: `width:${Math.round((hunted.length / total) * 100)}%` })),
        h('p', { class: 'blizzard-lead' }, rich(lead)),
        h('p', { class: 'blizzard-balance' }, h('img', { src: presentIconUrl(), alt: '' }), h('span', {}, m.balance), h('b', {}, formatNumber(presentsLeft(c)))),
        h('small', { class: 'blizzard-section' }, second ? m.nightmareRewards(level) : m.rewards),
        h('ul', { class: 'blizzard-rewards' }, ...lapRewards(lap).map((content, i) => rewardTile(content, blizzardGiftId(i, lap), ahead, waiting, save.gifts))),
      ),
      h(
        'div',
        { class: 'blizzard-list' },
        poolBox(m.early, WINTER_BOSS.pools.onix, hunted, second),
        poolBox(m.late, WINTER_BOSS.pools.snorlax, hunted, second),
        h('p', { class: 'blizzard-tip' }, h('img', { src: kindGiftIcon(), alt: '' }), second ? m.nightmareTip(level) : m.tip),
      ),
    )
  }
  function turn(to: HuntLap = lap === 'first' ? 'nightmare' : 'first') {
    if (to === lap || !laps.includes(to)) return false
    lap = to
    render()
    return true
  }
  render()
  return { el, turn }
}

/** How far the Caça da Nevasca is in the save: the lap it stands on (the second once it shows) and the winter bosses beaten on it, out of how many. */
export const blizzardHuntCount = () => {
  const c = loadSave().christmas
  const lap = currentLap(c)
  return { lap, hunted: lapHunted(c, lap).length, total: WINTER_BOSSES.length, level: nightmareName() }
}

/**
 * The Caça da Nevasca's sheet (`blizzardHuntPages` on its own). Its doors: the
 * chalet's strip (`ui/chaletRoom.ts`) opens it, and the lobby reaches the same
 * hunt as a tab of the Presentes de Natal sheet; both ask `blizzardHuntShows`
 * first, so nothing of the hunt shows before the event opens. ← → (or 1 and 2)
 * turn between its laps' pages once the second shows.
 */
export const openBlizzardHunt = (root: HTMLElement, input: Input, close: () => void): Screen => {
  const m = bossWords()
  const ok = h('button', { class: 'btn confirm', type: 'button' }, m.close)
  const x = h('button', { class: 'natal-close blizzard-close', type: 'button', 'aria-label': m.close, title: m.close }, '×')
  const pages = blizzardHuntPages()
  const el = h(
    'div',
    { class: 'screen dim' },
    h('div', { class: 'dialog box pop blizzard-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': m.hunt }, x, pages.el, h('div', { class: 'buttons' }, ok), hint(t().account.hintKeys, t().account.hintTouch)),
  )
  let closed = false
  const leave = () => {
    if (closed) return
    playSfx('select')
    dispose()
    later(close)
  }
  x.addEventListener('click', leave)
  const nav = menu(input, [ok], leave)
  const offKeys = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace') leave()
    else if (huntPageKey(pages, key, true)) playSfx('move')
  })
  function dispose() {
    closed = true
    nav.off()
    offKeys()
    el.remove()
  }
  root.append(el)
  return { el, dispose }
}

/** Turns the hunt's page for a key: 1 and 2 pick a lap, and with `arrows` ← → (and A, D) turn to the other. True when the page turned. */
export const huntPageKey = (pages: HuntPages, key: string, arrows = false): boolean => {
  if (key === 'Digit1' || key === 'Digit2') return pages.turn(key === 'Digit1' ? 'first' : 'nightmare')
  return arrows && (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'KeyA' || key === 'KeyD') && pages.turn()
}
