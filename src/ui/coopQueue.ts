import { playSfx } from '../engine/audio'
import { formatTime } from '../engine/math'
import type { Input } from '../engine/input'
import { PLAYABLE } from '../data/hatchlings'
import type { CoopQueueEvent, CoopQueueHandle, CoopSearch } from '../coop/queue'
import type { CoopPick } from '../coop/start'
import { DIFFICULTY_IDS } from '../game/difficulty'
import { inLanguage, t } from '../i18n'
import { COOP_QUEUE_WORDS } from '../i18n/coopQueue'
import { pokeballIcon } from '../render/art'
import { portraitUrl } from '../render/sprites'
import { coopTitle, keyNav, navButton } from './coopRoom'
import { h, later } from './dom'
import { difficultyTag, hint, type Screen } from './screens'
import './coopQueue.css'

/**
 * Encontrar parceiro: the co-op's public queue on screen. What to look for
 * (mode, difficulty), then the search, which says only what's known: that
 * it's looking and for how long, never how many wait nor how long it takes.
 * After `SLOW` with nobody it offers the ways out (any difficulty, a link, a
 * solo run) and goes on searching. The ticket lives and dies with this
 * screen: leaving it, however it happens, leaves the queue.
 */

/** With nobody found for this long (ms), the ways out show. */
const SLOW = 30_000

/** A matched room that couldn't be joined: how many times in a row the search goes on by itself. */
const ROOM_RETRIES = 2

type Problem = Extract<CoopQueueEvent, { t: 'refused' }>['why'] | Extract<CoopQueueEvent, { t: 'gone' }>['why'] | 'room'

type Phase =
  | { at: 'setup' }
  | { at: 'search'; line: 'connecting' | 'in' | 'reconnecting' }
  | { at: 'found'; far: boolean }
  | { at: 'problem'; why: Problem }

/** Whether joining a found partner's room worked; `retry` when somebody else may still do, `stop` when this player can't join any (their version, their account). */
export type MatchJoin = 'in' | 'retry' | 'stop'

export type CoopQueueActions = {
  /** Queues (`joinCoopQueue`); null without a relay. */
  queue: (search: CoopSearch, on: (e: CoopQueueEvent) => void) => CoopQueueHandle | null
  /** Joins the room the queue made and shows it (`in`: this screen is gone by then). */
  matched: (room: string, far: boolean) => Promise<MatchJoin>
  /** Cancelled with the room of a match on its way: it's left. */
  unmatch: () => void
  /** The search as it was last set. */
  keep: (search: CoopSearch) => void
  /** This player's Pokémon for the mode. */
  pick: (legend: boolean) => CoopPick
  /** Whether this player has a legend captured (the Modo Lendário needs one). */
  hasLegend: boolean
  /** Makes an ordinary room on what was searched, to share its link: null when it went through (the shell shows the room), else what went wrong. */
  invite: (search: CoopSearch) => Promise<string | null>
  solo: () => void
  reload: () => void
  back: () => void
}

export type CoopQueueScreen = Screen & {
  /** Out of the queue, back to choosing (this player is going into another room). */
  stop: () => void
}

/** `go`: searches at once (Procurar outro parceiro). */
export const coopQueueScreen = (root: HTMLElement, input: Input, start: CoopSearch, actions: CoopQueueActions, go = false): CoopQueueScreen => {
  const m = inLanguage(COOP_QUEUE_WORDS)
  let search: CoopSearch = { ...start, legend: start.legend && actions.hasLegend }
  let phase: Phase = { at: 'setup' }
  let ticket: CoopQueueHandle | null = null
  /** When the player pressed Procurar (performance clock): a dropped connection doesn't start the wait over. */
  let since = 0
  /** Said under the title for the current search: back in line after a room that failed. */
  let note: string | null = null
  let slow = false
  let failedRooms = 0
  /** An invite room on its way. */
  let making = false
  let error: string | null = null
  let gone = false
  const pageTitle = document.title

  const clock = h('b', { class: 'coopq-clock' })
  const el = h('div', { class: 'screen dim profile-screen coop-screen' })
  const box = h('div', { class: 'dialog box pop profile coop-queue' })
  el.append(box)

  const paintClock = () => (clock.textContent = formatTime(Math.floor((performance.now() - since) / 1000)))
  const timer = setInterval(() => {
    if (phase.at !== 'search') return
    paintClock()
    if (slow || performance.now() - since < SLOW) return
    slow = true
    render()
  }, 250)

  const drop = () => {
    ticket?.cancel()
    ticket = null
  }
  const to = (next: Phase) => {
    phase = next
    render()
  }
  const stop = () => {
    drop()
    if (phase.at === 'found') actions.unmatch()
    note = null
    error = null
    to({ at: 'setup' })
  }

  /** Into the line; `fresh`: a new search (its clock starts over). */
  const enter = (fresh: boolean) => {
    drop()
    if (fresh) {
      since = performance.now()
      slow = false
      failedRooms = 0
      note = null
    }
    error = null
    phase = { at: 'search', line: 'connecting' }
    const mine = actions.queue(search, (e) => {
      if (ticket !== mine || gone) return
      if (e.t === 'searching') return to({ at: 'search', line: 'in' })
      if (e.t === 'reconnecting') return to({ at: 'search', line: 'reconnecting' })
      ticket = null
      if (e.t !== 'matched') {
        playSfx('denied')
        return to({ at: 'problem', why: e.why })
      }
      void meet(e.room, e.far)
    })
    ticket = mine
    if (!mine) phase = { at: 'problem', why: 'unavailable' }
    render()
  }

  const meet = async (room: string, far: boolean) => {
    const found: Phase = { at: 'found', far }
    to(found)
    playSfx('levelUp')
    // In another tab, the title is what the player sees.
    if (document.hidden) document.title = `${m.found} · ${pageTitle}`
    const joined = await actions.matched(room, far)
    if (gone || phase !== found || joined === 'in') return
    if (joined === 'retry' && failedRooms < ROOM_RETRIES) {
      failedRooms++
      note = m.retry
      return enter(false)
    }
    playSfx('denied')
    to({ at: 'problem', why: 'room' })
  }

  const setSearch = (next: Partial<CoopSearch>) => {
    search = { ...search, ...next }
    actions.keep(search)
    playSfx('move')
    render()
  }

  const invite = async () => {
    if (making) return
    making = true
    const made = actions.invite(search)
    // Out of the queue while the room is made: nobody is matched with a player on the way elsewhere.
    drop()
    render()
    const failed = await made
    making = false
    if (gone || !failed) return
    playSfx('denied')
    error = failed
    to({ at: 'setup' })
  }

  const option = (key: string, on: boolean, label: string, pick: () => void, cls = '', disabled = false) =>
    h('button', { class: `shell-seg-option${on ? ' on' : ''}${cls ? ` ${cls}` : ''}`, type: 'button', 'data-nav': key, 'aria-pressed': String(on), disabled, onclick: () => !on && pick() }, label)

  const setup = () => [
    h('p', { class: 'invite-tip coopq-line' }, m.intro),
    h(
      'div',
      { class: 'coop-settings' },
      h('span', { class: 'field-label' }, m.mode),
      h(
        'div',
        { class: 'shell-seg coop-legend', role: 'group', 'aria-label': m.mode },
        option('mode:normal', !search.legend, m.modes.normal, () => setSearch({ legend: false })),
        option('mode:legend', search.legend, m.modes.legend, () => setSearch({ legend: true }), '', !actions.hasLegend),
      ),
    ),
    !actions.hasLegend && h('p', { class: 'invite-tip coopq-line' }, m.legendLocked),
    h(
      'div',
      { class: 'coop-settings' },
      h('span', { class: 'field-label' }, t().coop.lobby.difficulty),
      h(
        'div',
        { class: 'shell-seg coop-difficulty coopq-difficulty', role: 'group', 'aria-label': t().coop.lobby.difficulty },
        option('diff:any', search.any, m.any, () => setSearch({ any: true })),
        ...DIFFICULTY_IDS.map((d) => option(`diff:${d}`, !search.any && search.difficulty === d, t().difficulty.names[d], () => setSearch({ any: false, difficulty: d }), d)),
      ),
    ),
    h('p', { class: 'invite-tip coopq-line' }, search.any ? m.anyNote : m.oneNote),
  ]

  /** The two seats: this player's Pokémon, and whoever comes. */
  const seats = (found: boolean) => {
    const pick = actions.pick(search.legend)
    return h(
      'div',
      { class: `coopq-seats${found ? ' found' : ''}`, 'aria-hidden': 'true' },
      h('img', { class: 'coopq-face', src: portraitUrl(PLAYABLE[pick.starter].line[0].dex, pick.shiny), alt: '' }),
      h('span', { class: 'coopq-dots' }, h('i'), h('i'), h('i')),
      h('span', { class: 'coopq-face unknown' }, h('img', { src: pokeballIcon(), alt: '' })),
    )
  }

  const chips = () =>
    h(
      'div',
      { class: 'coopq-chips' },
      h('span', { class: 'coopq-chip' }, `${m.mode}: ${m.modes[search.legend ? 'legend' : 'normal']}`),
      search.any ? h('span', { class: 'coopq-chip' }, `${t().coop.lobby.difficulty}: ${m.any}`) : difficultyTag(search.difficulty),
    )

  const waysOut = (strict: boolean) => [
    strict &&
      navButton('any', m.takeAny, () => {
        search = { ...search, any: true }
        actions.keep(search)
        ticket?.takeAny()
        note = m.takingAny
        render()
      }),
    navButton('invite', making ? t().coop.hub.creating : m.invite, () => void invite()),
    navButton('solo', m.solo, actions.solo),
  ]

  const searching = (line: Extract<Phase, { at: 'search' }>['line']) => {
    paintClock()
    return [
      seats(false),
      h('p', { class: 'coopq-status', role: 'status' }, line === 'in' ? m.searching : m[line]),
      h('p', { class: 'coopq-elapsed' }, h('span', {}, m.elapsed), clock),
      chips(),
      note && h('p', { class: 'coop-wait', role: 'status' }, note),
      slow
        ? h('div', { class: 'coopq-slow', role: 'status' }, h('p', {}, h('b', {}, m.slow), ' ', m.slowTip), h('div', { class: 'coopq-ways' }, ...waysOut(!search.any)))
        : h('p', { class: 'invite-tip coopq-line center' }, m.keepOpen),
    ]
  }

  const body = () => {
    if (phase.at === 'setup') return setup()
    if (phase.at === 'search') return searching(phase.line)
    if (phase.at === 'found') return [seats(true), h('p', { class: 'coopq-status found', role: 'status' }, m.found), h('p', { class: 'invite-tip coopq-line center' }, m.joining), phase.far && h('p', { class: 'coopq-far' }, m.far)]
    return [h('p', { class: 'coop-wait error', role: 'status' }, m.problem[phase.why]), h('div', { class: 'coopq-ways' }, ...waysOut(false))]
  }

  const buttons = () => {
    if (phase.at === 'setup') return [navButton('back', m.back, actions.back), navButton('go', m.search, () => enter(true), 'btn confirm')]
    if (phase.at === 'search' || phase.at === 'found') return [navButton('cancel', m.cancel, stop)]
    // Searching a closed queue again would only be told the same.
    const main = phase.why === 'build' ? navButton('update', m.update, actions.reload, 'btn confirm') : phase.why === 'closed' ? null : navButton('go', m.again, () => enter(true), 'btn confirm')
    return [navButton('back', m.back, actions.back), main]
  }

  let shown: Phase['at'] | null = null
  const render = () => {
    if (gone) return
    box.replaceChildren(
      coopTitle(m.title),
      ...[h('div', { class: 'invite-body coop-body' }, ...body(), error && h('p', { class: 'coop-wait error', role: 'status' }, error)), h('div', { class: 'buttons coop-buttons' }, ...buttons()), hint(m.hintKeys, m.hintTouch)],
    )
    box.classList.toggle('busy', making)
    // The highlight starts on what each step is for, and stays put while the step only updates.
    if (shown !== phase.at) nav.focus(phase.at === 'setup' ? 'go' : phase.at === 'problem' ? (phase.why === 'build' ? 'update' : phase.why === 'closed' ? 'back' : 'go') : 'cancel')
    else nav.paint()
    shown = phase.at
  }

  /** Esc: out of the queue first, then out of the screen. */
  const escape = () => {
    playSfx('select')
    if (!making && (phase.at === 'search' || phase.at === 'found')) later(stop)
    else later(actions.back)
  }
  const nav = keyNav(input, el, escape)

  const seen = () => {
    if (!document.hidden) document.title = pageTitle
  }
  document.addEventListener('visibilitychange', seen)

  root.append(el)
  if (go) enter(true)
  else render()
  return {
    el,
    dim: 0.5,
    stop,
    dispose: () => {
      gone = true
      drop()
      clearInterval(timer)
      nav.off()
      el.remove()
      // Matched in another tab: the title says so until the player comes back.
      document.removeEventListener('visibilitychange', seen)
      if (document.hidden) document.addEventListener('visibilitychange', () => (document.title = pageTitle), { once: true })
      else document.title = pageTitle
    },
  }
}
