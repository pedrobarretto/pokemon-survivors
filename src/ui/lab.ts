import artists from '../data/spriteArtists.generated.json'
import type { GuideSection } from '../i18n/site/guideSections'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { formatNumber } from '../i18n'
import { labWords } from '../i18n/lab'
import { bookIcon, flaskIcon, helpIcon, newsIcon, paletteIcon, pokeballIcon, rankingIcon } from '../render/art'
import { LAB_KEEPER } from '../render/lab'
import { portraitUrl, type Dex } from '../render/sprites'
import { SPRITE_LICENSE } from '../site/routes'
import { dialogue, type Speaker } from './dialogue'
import { h, later } from './dom'
import { LAB_SECTIONS, labLinks, LIBRARY_SECTIONS, sectionName, sectionUrl } from './labLinks'
import './lab.css'
import { openPage } from './openPage'
import { confirmDialog, hint, type Screen } from './screens'
import { nearestInDirection, type Direction } from './spatial'

/**
 * The Laboratório Pokémon (`openLab`): the lobby's one place for looking
 * things up, over the meadow at its building (`render/lab.ts`), laid out as
 * the Kecleon shop's sheet with Smeargle's box beside it. Three rooms, a tab
 * each: the lab (the Pokédex and how things work), the library (the guide, the
 * updates and the rules) and the art studio (the PMD SpriteCollab artists by
 * name), with the artists' credit at the foot of every one. It holds no text
 * of the pages it leads to: they open on the site, in the player's language and
 * in a new tab (`openPage`); a browser that refuses the tab asks before leaving.
 * Q E switch rooms, the arrows move, Enter opens, Esc goes back.
 */

export const LAB_ROOMS = ['lab', 'library', 'studio'] as const
export type LabRoom = (typeof LAB_ROOMS)[number]

/** Smeargle as a dialogue speaker (one portrait for every mood). */
const keeperSpeaker = (): Speaker => ({
  name: LAB_KEEPER.name,
  color: '#a8682c',
  portrait: () => h('img', { src: portraitUrl(LAB_KEEPER.dex), alt: '', width: 40, height: 40 }),
})

/** Some of the artists' portraits, over their names. */
const GALLERY: readonly Dex[] = [25, 133, 6, 94, 448, 282, 197]

const ROOM_ICONS: Readonly<Record<LabRoom, () => string>> = { lab: flaskIcon, library: bookIcon, studio: paletteIcon }

const DIRECTIONS: Readonly<Record<string, Direction>> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }

export type LabOpts = {
  /** Back where it opened from. */
  close: () => void
  /** Opens the in-game Pokédex, which comes back here. */
  pokedex: () => void
  /** The room to open on. */
  room?: LabRoom
}

export const openLab = (root: HTMLElement, input: Input, opts: LabOpts): Screen => {
  const w = labWords()
  const links = labLinks()
  let room: LabRoom = opts.room ?? 'lab'
  let focused: HTMLElement | null = null
  let asking: Screen | null = null
  /** A press under way: Enter also presses what holds the page's focus, and one press opens one tab. */
  let pressing = false
  let closed = false

  const el = h('div', { class: 'shop-layer lab-layer' })
  root.append(el)
  const say = (r: LabRoom) => [{ text: w.says[r] }] as const
  const talk = dialogue(root, input, { speaker: keeperSpeaker(), lines: say(room), onDone: () => {}, className: 'shop-talk lab-talk', passive: true })

  const press = (run: () => void) => (e: Event) => {
    // A link keeps its address (a long press or the middle button reads it); a plain press goes through `openPage`.
    e.preventDefault()
    if (pressing || asking || closed) return
    pressing = true
    playSfx('select')
    run()
    later(() => (pressing = false))
  }

  const visit = (url: string) => {
    if (openPage(url)) return
    // Once this press is over, so the same Enter doesn't answer the question.
    later(() => {
      if (closed || asking) return
      asking = confirmDialog(
        root,
        input,
        w.blocked,
        (yes) =>
          later(() => {
            asking?.dispose()
            asking = null
            if (yes) location.assign(url)
          }),
        { note: w.blockedNote, class: 'shop-confirm' },
      )
    })
  }

  const icon = (src: string, cls = '') => h('img', { src, alt: '', class: cls, draggable: 'false' })
  /** A link out of the game, with whatever it shows. */
  const link = (cls: string, url: string, label: string, ...inside: Parameters<typeof h>[2][]) =>
    h('a', { class: cls, href: url, target: '_blank', rel: 'noopener', 'aria-label': `${label} (${w.newTab})`, onclick: press(() => visit(url)) }, ...inside)

  const rowText = (name: string, line: string) => h('span', { class: 'lab-row-text' }, h('b', {}, name), h('small', {}, line))
  const row = (src: string, name: string, line: string, url: string) => link('lab-row', url, `${name}: ${line}`, icon(src, 'lab-row-icon'), rowText(name, line), h('span', { class: 'lab-row-go' }, '↗'))
  const chips = (title: string, ids: readonly GuideSection[]) => [
    h('h3', { class: 'lab-heading' }, title),
    h('div', { class: 'lab-chips' }, ...ids.map((id) => link('lab-chip', sectionUrl(id), sectionName(id), sectionName(id)))),
  ]

  /* ---------- The rooms ---------- */

  const rooms: Record<LabRoom, HTMLElement> = {
    lab: h(
      'div',
      { class: 'lab-room' },
      h('button', { class: 'lab-row', type: 'button', onclick: press(() => later(opts.pokedex)) }, icon(pokeballIcon(), 'lab-row-icon'), rowText(w.pokedex, w.pokedexLine), h('span', { class: 'lab-row-go' }, '▶')),
      row(pokeballIcon(), w.sitePokedex, w.sitePokedexLine, links.sitePokedex),
      row(rankingIcon(), w.tierList, w.tierListLine, links.tierList),
      ...chips(w.mechanics, LAB_SECTIONS),
    ),
    library: h(
      'div',
      { class: 'lab-room' },
      row(bookIcon(), w.guide, w.guideLine, links.guide),
      row(newsIcon(), w.news, w.newsLine, links.news),
      row(helpIcon(), w.legal, w.legalLine, links.legal),
      ...chips(w.chapters, LIBRARY_SECTIONS),
    ),
    studio: h(
      'div',
      { class: 'lab-room' },
      h(
        'section',
        { class: 'lab-hero' },
        h('div', { class: 'lab-gallery' }, ...GALLERY.map((dex) => icon(portraitUrl(dex)))),
        h('p', { class: 'lab-hero-by' }, w.artBy, h('b', {}, 'PMD SpriteCollab')),
        h('p', { class: 'lab-hero-thanks' }, w.thanks),
        h('div', { class: 'lab-hero-links' }, link('btn confirm', links.spriteCollab, w.visit, w.visit), link('btn', links.credits, w.fullCredits, w.fullCredits)),
        h('p', { class: 'lab-hero-license' }, `${w.license} `, link('lab-license', links.license, SPRITE_LICENSE.name, SPRITE_LICENSE.name)),
      ),
      h('h3', { class: 'lab-heading' }, w.artists(formatNumber(artists.length))),
      h('div', { class: 'lab-chips artists' }, ...artists.map((a) => ('url' in a && a.url ? link('lab-chip', a.url, a.name, a.name) : h('span', { class: 'lab-chip plain' }, a.name)))),
    ),
  }

  const tabs = LAB_ROOMS.map((r) => h('button', { class: 'shop-tab lab-tab', type: 'button', role: 'tab', onclick: () => !asking && show(r) }, icon(ROOM_ICONS[r]()), w.tabs[r]))
  const back = h('button', { class: 'btn shop-back', type: 'button', 'aria-label': w.back, onclick: () => leave() }, '◀', h('span', { class: 'shop-back-label' }, ` ${w.back}`))
  const body = h('div', { class: 'lab-body', role: 'tabpanel' }, ...LAB_ROOMS.map((r) => rooms[r]))
  // The credit in sight on every room but the studio, which it leads to.
  const credit = h('button', { class: 'lab-credit', type: 'button', onclick: () => !asking && show('studio') }, icon(paletteIcon()), h('span', {}, `${w.artBy} `, h('b', {}, 'PMD SpriteCollab')), h('span', { class: 'lab-row-go' }, '▶'))
  el.append(
    h(
      'section',
      { class: 'shop-sheet box lab-sheet', 'aria-label': w.name },
      h('header', { class: 'shop-head' }, back, h('h2', { class: 'shop-title' }, w.name)),
      h('nav', { class: 'shop-tabs lab-tabs', role: 'tablist', 'aria-label': w.name }, ...tabs),
      body,
      credit,
      h('footer', { class: 'shop-foot' }, hint(w.hintKeys, w.hintTouch)),
    ),
  )

  /* ---------- Moving about ---------- */

  const navs = () => [back, ...tabs, ...rooms[room].querySelectorAll<HTMLElement>('a, button'), ...(credit.hidden ? [] : [credit])]

  const focus = (node: HTMLElement, sound = true) => {
    if (node === focused) return
    focused?.classList.remove('selected')
    focused = node
    node.classList.add('selected')
    if (!sound) return
    playSfx('move')
    // At the first line the room shows from its top; anywhere else the pick comes into view.
    if (body.contains(node)) node.scrollIntoView({ block: 'nearest' })
  }

  const move = (dir: Direction) => {
    const list = navs()
    const next = list[nearestInDirection(list.map((n) => n.getBoundingClientRect()), Math.max(0, list.findIndex((n) => n === focused)), dir)]
    if (next) focus(next)
  }

  const paint = () => {
    LAB_ROOMS.forEach((r, i) => {
      rooms[r].hidden = r !== room
      tabs[i]!.classList.toggle('on', r === room)
      tabs[i]!.setAttribute('aria-selected', String(r === room))
    })
    credit.hidden = room === 'studio'
  }

  const show = (next: LabRoom) => {
    if (next === room || closed) return
    room = next
    playSfx('move')
    paint()
    body.scrollTop = 0
    const tab = tabs[LAB_ROOMS.indexOf(next)]!
    focus(tab, false)
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    talk.say(say(next))
  }

  const beside = (step: 1 | -1) => show(LAB_ROOMS[(LAB_ROOMS.indexOf(room) + step + LAB_ROOMS.length) % LAB_ROOMS.length]!)

  const leave = () => {
    if (closed || asking) return
    closed = true
    playSfx('select')
    later(opts.close)
  }

  el.addEventListener('pointerover', (e) => {
    const node = e.pointerType === 'mouse' && e.target instanceof Element ? e.target.closest<HTMLElement>('a, button') : null
    if (node) focus(node, false)
  })
  // Tab moves the page's own focus: the pick goes with it, so Enter opens what's framed.
  el.addEventListener('focusin', (e) => {
    const node = e.target instanceof Element ? e.target.closest<HTMLElement>('a, button') : null
    if (node && el.contains(node)) focus(node, false)
  })
  const offKeys = input.onKey((key) => {
    if (asking || closed) return
    const dir = DIRECTIONS[key]
    if (dir) move(dir)
    else if (key === 'KeyQ' || key === 'PageUp') beside(-1)
    else if (key === 'KeyE' || key === 'PageDown') beside(1)
    else if (key === 'Enter' || key === 'Space') focused?.click()
    else if (key === 'Escape' || key === 'Backspace') leave()
  })

  paint()
  // The first thing in the room is one press away.
  focus(rooms[room].querySelector<HTMLElement>('a, button') ?? tabs[0]!, false)

  return {
    el,
    tick: (time) => talk.tick?.(time),
    dispose: () => {
      closed = true
      offKeys()
      asking?.dispose()
      talk.dispose()
      el.remove()
    },
  }
}
