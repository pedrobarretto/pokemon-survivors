import { WINTER_BOSSES } from '../data/christmas'
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies'
import { isSurpriseBoss, isWinterBoss, WINTER_BOSS } from '../data/winterBosses'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { BLIZZARD_REWARDS, blizzardGiftId, blizzardGifts, blizzardHuntDone, blizzardHuntOpen, recordBlizzardHunt } from '../game/blizzardHunt'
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
 */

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
      const before = loadSave().christmas
      if (before.hunted.includes(e.enemy)) return true
      const after = recordBlizzardHunt(before, g.christmas?.blizzard.beaten ?? [e.enemy])
      aside(toast(presentIconUrl(), m.hunted(def.name, WINTER_BOSS.hunt.presents, after.hunted.length, WINTER_BOSSES.length)), 3600, 'winterBoss')
      if (blizzardHuntDone(after)) {
        playSfx('shiny')
        news(toast(presentIconUrl(), m.huntComplete), 4600, 'blizzardHunt')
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

/** A reward's short name, for its tile: the title's or the frame's. */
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
const rewardKind = (content: GiftContent) => (content.kind === 'style' ? bossWords().frame : bossWords().title)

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

/** A winter boss on the checklist: its portrait and name once beaten, a shadow in the snow until then. */
const bossTile = (id: EnemyId, hunted: readonly EnemyId[]) => {
  const m = bossWords()
  const def: EnemyDef = ENEMIES[id]
  const got = hunted.includes(id)
  return h(
    'li',
    { class: `blizzard-boss${got ? ' hunted' : ''}`, title: got ? def.name : m.unknown },
    h('span', { class: 'blizzard-boss-face' }, h('img', { src: portraitUrl(def.dex), alt: '' })),
    h('b', {}, got ? def.name : m.unknown),
    got ? h('i', { class: 'blizzard-boss-tick', 'aria-label': m.beaten }, '✓') : null,
  )
}

/** A pool of the checklist under its heading (when its slot comes). */
const poolBox = (label: string, pool: readonly EnemyId[], hunted: readonly EnemyId[]) =>
  h('section', { class: 'blizzard-pool' }, h('small', { class: 'blizzard-section' }, label), h('ul', { class: 'blizzard-bosses' }, ...pool.map((id) => bossTile(id, hunted))))

/**
 * The Caça da Nevasca as it stands in the save, for whatever shows it (its
 * own sheet, and the Presentes de Natal sheet's tab, `ui/natalEconomy.ts`):
 * the ten winter bosses in their two pools, each a shadow until beaten in a
 * Christmas run, how many fell, the player's presents, what each first defeat
 * pays and the rewards for beating them all.
 */
export const blizzardHuntBody = (): HTMLElement => {
  const m = bossWords()
  const save = loadSave()
  const hunted = save.christmas.hunted
  const total = WINTER_BOSSES.length
  const waiting = blizzardGifts(save).map((g) => g.id)
  const done = blizzardHuntDone(save.christmas)
  const count = m.count(hunted.length, total)
  const lead = done ? m.done : blizzardHuntOpen(brasiliaDay(today())) ? m.blurb(WINTER_BOSS.hunt.presents) : m.ended
  return h(
    'div',
    { class: 'blizzard-body' },
    h(
      'div',
      { class: 'blizzard-side' },
      h('div', { class: 'blizzard-head' }, h('div', { class: 'dialog-title blizzard-title' }, m.hunt), h('b', { class: 'blizzard-count', 'aria-label': m.ahead(hunted.length, total) }, count)),
      h('span', { class: 'blizzard-bar', 'aria-hidden': 'true' }, h('span', { style: `width:${Math.round((hunted.length / total) * 100)}%` })),
      h('p', { class: 'blizzard-lead' }, rich(lead)),
      h('p', { class: 'blizzard-balance' }, h('img', { src: presentIconUrl(), alt: '' }), h('span', {}, m.balance), h('b', {}, formatNumber(presentsLeft(save.christmas)))),
      h('small', { class: 'blizzard-section' }, m.rewards),
      h('ul', { class: 'blizzard-rewards' }, ...BLIZZARD_REWARDS.map((content, i) => rewardTile(content, blizzardGiftId(i), m.ahead(hunted.length, total), waiting, save.gifts))),
    ),
    h(
      'div',
      { class: 'blizzard-list' },
      poolBox(m.early, WINTER_BOSS.pools.onix, hunted),
      poolBox(m.late, WINTER_BOSS.pools.snorlax, hunted),
      h('p', { class: 'blizzard-tip' }, h('img', { src: kindGiftIcon(), alt: '' }), m.tip),
    ),
  )
}

/** How far the Caça da Nevasca is in the save: winter bosses beaten, out of how many. */
export const blizzardHuntCount = () => ({ hunted: loadSave().christmas.hunted.length, total: WINTER_BOSSES.length })

/**
 * The Caça da Nevasca's sheet (`blizzardHuntBody` on its own). Its doors: the
 * chalet's strip (`ui/chaletRoom.ts`) opens it, and the lobby reaches the same
 * hunt as a tab of the Presentes de Natal sheet; both ask `blizzardHuntShows`
 * first, so nothing of the hunt shows before the event opens.
 */
export const openBlizzardHunt = (root: HTMLElement, input: Input, close: () => void): Screen => {
  const m = bossWords()
  const ok = h('button', { class: 'btn confirm', type: 'button' }, m.close)
  const x = h('button', { class: 'natal-close blizzard-close', type: 'button', 'aria-label': m.close, title: m.close }, '×')
  const el = h(
    'div',
    { class: 'screen dim' },
    h('div', { class: 'dialog box pop blizzard-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': m.hunt }, x, blizzardHuntBody(), h('div', { class: 'buttons' }, ok), hint(t().account.hintKeys, t().account.hintTouch)),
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
  const offKeys = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && leave())
  function dispose() {
    closed = true
    nav.off()
    offKeys()
    el.remove()
  }
  root.append(el)
  return { el, dispose }
}
