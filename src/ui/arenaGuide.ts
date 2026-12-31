import { ARENA_FORMAT_IDS, type ArenaFormat } from '../data/arenaFormats'
import { ENEMIES } from '../data/enemies'
import { ITEM_IDS, ITEMS, type ItemId } from '../data/items'
import { VERSUS_FORMATS } from '../data/versus'
import { MAPS } from '../data/versusMaps'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { GUIDE_COMMON, GUIDE_PAGES, guideFacts, type GuideFacts, type GuidePage } from '../game/arenaGuide'
import { familyOf } from '../game/itemKitRules'
import { t } from '../i18n'
import { arenaIcon, itemArt } from '../render/art'
import { arenaIconUrl } from '../render/arenaArt'
import { portraitUrl } from '../render/sprites'
import { ROLE_COLORS, ROLE_IDS, roleIcon, teamColor } from './arenaBits'
import { h, later } from './dom'
import { boundKey } from './inputLabels'
import { hint, type Screen } from './screens'
import './arenaGuide.css'

/**
 * Como jogar a Arena: short pages, each a picture and two to four lines
 * (`GUIDE_PAGES`: the goal, scoring, the goals, Drednaw and Zapdos, the final
 * stretch, the roles, the controls, the items, and 4v4 against 3v3). A switch
 * on top shows the numbers of either format (every number from the Arena's
 * rules, `game/arenaGuide.ts`); the last page sets both side by side. Opened
 * from the Arena screen's Como jogar, the hub's Regras and Settings' "Rever
 * tutorial" in a match, and by itself before the first match (`first`: a
 * line on top, Pular, and Jogar! on the last page). ← → turn the pages (a
 * swipe too), ↑ ↓ switch the format, Enter goes on, Esc skips or closes.
 * `done` runs once, however it closes.
 */
export type ArenaGuideOptions = { format: ArenaFormat; first?: boolean; done: () => void }

/** Held items an Arena level-up can bring, shown one by one (never a family's, `offerPool`); the type items (Charcoal…) are a few icons and a count. */
const PLAIN_ITEMS = ITEM_IDS.filter((id) => !('boosts' in ITEMS[id]) && familyOf(id) === null)
const TYPE_ITEMS = ITEM_IDS.filter((id) => 'boosts' in ITEMS[id])
const TYPE_SHOWN = 4

/** A Pokémon's portrait as the guide's pictures use it. */
const face = (dex: number, cls = '') => h('img', { class: `arena-guide-face ${cls}`, src: portraitUrl(dex), alt: '' })

/** The format's first map, small: both teams' goals (points in each, the base's ring dashed) and Drednaw in the center. */
const goalMap = (f: GuideFacts) => {
  const m = t().arenaGuide.pages.goals
  const map = MAPS[VERSUS_FORMATS[f.format].maps[0]]
  const x0 = Math.min(...map.rects.map((r) => r.x0))
  const x1 = Math.max(...map.rects.map((r) => r.x1))
  const y0 = Math.min(...map.rects.map((r) => r.y0))
  const y1 = Math.max(...map.rects.map((r) => r.y1))
  // Kept off the edges, so the labels under the goals fit.
  const at = (x: number, y: number) => `left:${(8 + ((x - x0) / (x1 - x0)) * 84).toFixed(1)}%;top:${(10 + ((y - y0) / (y1 - y0)) * 76).toFixed(1)}%`
  return h(
    'div',
    { class: 'arena-guide-map', style: `aspect-ratio:${((x1 - x0) / (y1 - y0)).toFixed(3)}`, role: 'img', 'aria-label': m.title(f) },
    h('i', { class: 'arena-guide-map-mid' }),
    h('span', { class: 'arena-guide-center', style: at(map.center.x, map.center.y) }, face(ENEMIES.drednaw.dex)),
    ...map.goals.map((g) =>
      h(
        'span',
        { class: `arena-guide-goal${g.base ? ' base' : ''}`, style: `${at(g.x, g.y)};--team:${teamColor(g.team)}` },
        h('b', {}, String(g.points)),
        h('small', {}, g.base ? m.base : m.lane),
      ),
    ),
  )
}

/** The Como marcar picture: a goal ring filling around the Energy, round and round. */
const channelArt = () =>
  h('div', { class: 'arena-guide-channel' }, h('i', { class: 'arena-guide-ring' }), h('img', { src: arenaIconUrl('energy'), alt: '' }))

/** The controls as four tiles: what each does and its key (on touch, its button). */
const controlTiles = () => {
  const m = t().arenaGuide.pages.controls
  const tile = (name: string, key: string, note: string | null, cls: string) =>
    h(
      'span',
      { class: `arena-guide-key ${cls}` },
      ...(cls === 'basic' ? [h('b', {}, key)] : [h('b', { class: 'keys-only' }, key), h('b', { class: 'touch-only' }, m.button)]),
      h('span', {}, name),
      note ? h('small', {}, note) : null,
    )
  return h(
    'div',
    { class: 'arena-guide-keys' },
    tile(m.basic, m.auto, null, 'basic'),
    tile(m.move1, boundKey('move1'), null, 'move1'),
    tile(m.move2, boundKey('move2'), m.at(GUIDE_COMMON.secondMove), 'move2'),
    tile(m.unite, boundKey('unite'), null, 'unite'),
  )
}

/** The roles, each with its icon, name and what it does. */
const roleList = () =>
  h(
    'ul',
    { class: 'arena-guide-roles' },
    ...ROLE_IDS.map((r) => h('li', { style: `--role:${ROLE_COLORS[r]}` }, roleIcon(r), h('b', {}, t().versus.roles[r]), h('small', {}, t().versus.lobby.roleInfo[r]))),
  )

/** The held items a level-up can bring: tap one to read it (`note`). */
const itemGrid = (note: HTMLElement) => {
  const m = t().arenaGuide.pages.items
  const button = (id: ItemId) =>
    h(
      'button',
      {
        class: 'arena-guide-item',
        type: 'button',
        title: ITEMS[id].name,
        'aria-label': ITEMS[id].name,
        onclick: (e: Event) => {
          playSfx('move')
          for (const b of (e.currentTarget as HTMLElement).parentElement?.querySelectorAll('.on') ?? []) b.classList.remove('on')
          ;(e.currentTarget as HTMLElement).classList.add('on')
          note.replaceChildren(h('b', {}, ITEMS[id].name), ' ', t().items[id])
        },
      },
      h('img', { src: itemArt(id), alt: '' }),
    )
  note.replaceChildren(m.tap)
  return h(
    'div',
    { class: 'arena-guide-items' },
    ...PLAIN_ITEMS.map(button),
    ...TYPE_ITEMS.slice(0, TYPE_SHOWN).map(button),
    h('span', { class: 'arena-guide-more' }, m.types(TYPE_ITEMS.length - TYPE_SHOWN)),
  )
}

/** 4v4 against 3v3: a row per difference, the format on show lit. */
const formatTable = (shown: ArenaFormat) => {
  const m = t().arenaGuide.pages.formats
  const facts = ARENA_FORMAT_IDS.map(guideFacts)
  const maps = (f: GuideFacts) => VERSUS_FORMATS[f.format].maps.map((id) => t().versus.maps[id]).join(' · ')
  const rows: [string, (f: GuideFacts) => string][] = [
    [m.rows.size, (f) => t().versus.formats[f.format].size],
    [m.rows.maps, maps],
    [m.rows.length, (f) => f.length],
    [m.rows.goals, m.goals],
    [m.rows.points, m.points],
    [m.rows.drednaw, (f) => f.drednawAt],
    [m.rows.stretch, (f) => f.stretch],
    [m.rows.evolve, m.evolve],
    [m.rows.xp, (f) => `×${f.xp}`],
    [m.rows.ranked, (f) => (f.ranked ? m.yes : m.no)],
  ]
  const on = (f: GuideFacts) => (f.format === shown ? 'on' : '')
  return h(
    'table',
    { class: 'arena-guide-table' },
    h('thead', {}, h('tr', {}, h('th', {}), ...facts.map((f) => h('th', { class: on(f) }, `${t().versus.formats[f.format].size} ${t().versus.formats[f.format].name}`)))),
    h('tbody', {}, ...rows.map(([label, cell]) => h('tr', {}, h('th', { scope: 'row' }, label), ...facts.map((f) => h('td', { class: on(f) }, cell(f)))))),
  )
}

/** A page's picture, from the format on show. */
const pictureOf = (page: GuidePage, f: GuideFacts, note: HTMLElement): HTMLElement => {
  switch (page) {
    case 'goal':
      return h(
        'div',
        { class: 'arena-guide-flow' },
        face(ENEMIES.bunnelby.dex),
        h('span', { class: 'arena-guide-arrow' }, '›'),
        h('img', { class: 'arena-guide-icon', src: arenaIconUrl('energy'), alt: '' }),
        h('span', { class: 'arena-guide-arrow' }, '›'),
        h('img', { class: 'arena-guide-icon', src: arenaIcon(), alt: '' }),
      )
    case 'score':
      return channelArt()
    case 'goals':
      return goalMap(f)
    case 'objectives':
      return h('div', { class: 'arena-guide-duo' }, face(ENEMIES.drednaw.dex), face(ENEMIES.zapdos.dex, 'zapdos'))
    case 'stretch':
      return h('div', { class: 'arena-guide-double' }, h('b', {}, '×2'), h('small', {}, f.stretch), face(ENEMIES.zapdos.dex, 'zapdos'))
    case 'roles':
      return roleList()
    case 'controls':
      return controlTiles()
    case 'items':
      return itemGrid(note)
    case 'formats':
      return formatTable(f.format)
  }
}

export const arenaGuide = (root: HTMLElement, input: Input, opts: ArenaGuideOptions): Screen => {
  const m = t().arenaGuide
  let page = 0
  let format = opts.format
  let closed = false

  const counter = h('span', { class: 'arena-guide-count' })
  const body = h('div', { class: 'arena-guide-page', 'aria-live': 'polite' })
  const dots = GUIDE_PAGES.map((_, i) => h('button', { class: 'arena-guide-dot', type: 'button', 'aria-label': `${i + 1}/${GUIDE_PAGES.length}`, onclick: () => go(i) }))
  const formatButtons = ARENA_FORMAT_IDS.map((id) =>
    h('button', { class: 'arena-guide-format', type: 'button', 'aria-pressed': 'false', onclick: () => setFormat(id) }, h('b', {}, t().versus.formats[id].size), ` ${t().versus.formats[id].name}`),
  )
  const prev = h('button', { class: 'btn small arena-guide-prev', type: 'button', onclick: () => go(page - 1) }, `◀ ${m.prev}`)
  const next = h('button', { class: 'btn small confirm arena-guide-next', type: 'button', onclick: () => forward() })
  const leave = h('button', { class: 'btn small arena-guide-leave', type: 'button', onclick: () => close() }, opts.first ? m.skip : m.close)

  const paint = () => {
    const id = GUIDE_PAGES[page]!
    const f = guideFacts(format)
    const words = m.pages[id]
    const title = typeof words.title === 'function' ? words.title(f) : words.title
    const note = h('p', { class: 'arena-guide-note' })
    const picture = pictureOf(id, f, note)
    body.dataset.page = id
    body.replaceChildren(
      h('div', { class: 'arena-guide-art' }, picture),
      h(
        'div',
        { class: 'arena-guide-text' },
        h('h3', {}, title),
        h('ul', {}, ...words.lines(f, GUIDE_COMMON).map((line) => h('li', {}, line))),
        id === 'items' ? note : null,
      ),
    )
    counter.textContent = `${page + 1}/${GUIDE_PAGES.length}`
    dots.forEach((d, i) => d.classList.toggle('on', i === page))
    formatButtons.forEach((b, i) => {
      const on = ARENA_FORMAT_IDS[i] === format
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
    })
    prev.disabled = page === 0
    const last = page === GUIDE_PAGES.length - 1
    next.textContent = last ? (opts.first ? m.play : m.done) : `${m.next} ▶`
    // The page pops in on every turn.
    body.classList.remove('turn')
    void body.offsetWidth
    body.classList.add('turn')
  }

  const go = (i: number) => {
    const to = Math.max(0, Math.min(GUIDE_PAGES.length - 1, i))
    if (to === page) return
    playSfx('move')
    page = to
    paint()
    body.scrollTop = 0
  }
  const forward = () => (page === GUIDE_PAGES.length - 1 ? close() : go(page + 1))
  const setFormat = (id: ArenaFormat) => {
    if (id === format) return
    playSfx('move')
    format = id
    paint()
  }
  const close = () => {
    if (closed) return
    closed = true
    playSfx('select')
    later(opts.done)
  }

  // A swipe across the page turns it (a tap on an item or a table stays a tap).
  let downX: number | null = null
  let downY = 0
  body.addEventListener('pointerdown', (e) => ((downX = e.clientX), (downY = e.clientY)))
  body.addEventListener('pointerup', (e) => {
    if (downX === null) return
    const dx = e.clientX - downX
    const dy = e.clientY - downY
    downX = null
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1))
  })

  const el = h(
    'div',
    { class: 'screen dim arena-guide-screen' },
    h(
      'div',
      { class: 'dialog box pop arena-guide', role: 'dialog', 'aria-label': m.title },
      h('div', { class: 'dialog-title arena-guide-title' }, h('img', { src: arenaIcon(), alt: '' }), h('span', {}, m.title), counter),
      opts.first ? h('p', { class: 'arena-guide-first' }, m.first) : null,
      h('div', { class: 'arena-guide-formats', role: 'radiogroup', 'aria-label': m.format }, ...formatButtons),
      body,
      h('div', { class: 'arena-guide-dots' }, ...dots),
      h('div', { class: 'arena-guide-foot' }, leave, h('span', { class: 'arena-guide-gap' }), prev, next),
      hint(m.hintKeys, m.hintTouch),
    ),
  )

  const off = input.onKey((key) => {
    if (closed) return
    if (key === 'ArrowLeft') go(page - 1)
    else if (key === 'ArrowRight') go(page + 1)
    else if (key === 'ArrowUp' || key === 'ArrowDown') {
      const at = ARENA_FORMAT_IDS.indexOf(format)
      setFormat(ARENA_FORMAT_IDS[(at + (key === 'ArrowUp' ? -1 : 1) + ARENA_FORMAT_IDS.length) % ARENA_FORMAT_IDS.length]!)
    } else if (key === 'Enter') forward()
    else if (key === 'Escape' || key === 'Backspace') close()
  })

  root.append(el)
  paint()
  return { el, dim: 0.55, dispose: () => (off(), el.remove()) }
}
