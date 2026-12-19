import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { comboCount, comboIds, type ComboPair } from '../game/combos'
import type { DuoMoveId } from '../game/duoMoves'
import { recipeOf } from '../game/duoRules'
import { MOVES, type MoveId } from '../game/moves'
import { moveIcon } from '../render/art'
import { t } from '../i18n'
import { h, later } from './dom'
import { stepGrid, type Step } from './gridNav'
import { loadSave } from './save'
import { hint, typeBadge, type Screen } from './screens'
import './comboAlbum.css'

const STEPS: Partial<Record<string, Step>> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' }

/** The combo album's counter, "3/8" (the lobby's Coleção sheet shows it too). */
export const comboProgress = () => {
  const { made, total } = comboCount(loadSave().combos)
  return `${made}/${total}`
}

/** One pair a duo was fused from: both moves, icon and name. */
const pairRow = (pair: ComboPair) => {
  const chip = (id: MoveId) => h('span', { class: 'combo-move' }, h('img', { src: moveIcon(id), alt: '' }), MOVES[id].name)
  return h('li', { class: 'combo-pair' }, chip(pair[0]), h('span', { class: 'combo-plus' }, '+'), chip(pair[1]))
}

/**
 * The combo album (WAV-37): a page per duo move (`comboIds`). One the player
 * fused in a run shows its art, name, types, what it does and every pair of
 * moves it was fused from; the rest are a "?" that says how fusions work,
 * never which moves make it. Opened from the Pokédex and from the Coleção
 * sheet of a phone's lobby. Arrows (and the pad) move between the pages, ↓
 * from the last row reaches Back, Enter scrolls a list of moves longer than
 * its panel, Esc or B goes back. Touch: tap a page. It closes itself before
 * `onClose`, as it also opens over the Pokédex.
 */
export const comboAlbum = (root: HTMLElement, input: Input, onClose: () => void): Screen => {
  const m = t().comboAlbum
  const { combos } = loadSave()
  const ids = comboIds()
  const { made, total } = comboCount(combos)
  let closed = false
  /** The page on show: the first one made, to start. */
  let current = Math.max(0, ids.findIndex((id) => combos[id]))
  let onBack = false

  const cells = ids.map((id, i) => {
    const got = combos[id] !== undefined
    const cell = h(
      'button',
      { class: got ? 'combo-cell' : 'combo-cell unseen', type: 'button', 'aria-label': got ? MOVES[id].name : m.missing },
      got ? h('img', { src: moveIcon(id), alt: '' }) : h('span', { class: 'dex-unknown' }, '?'),
      h('span', { class: 'combo-cell-name' }, got ? MOVES[id].name : '???'),
    )
    cell.addEventListener('click', () => show(i))
    return cell
  })
  const grid = h('div', { class: 'combo-grid' }, ...cells)
  const detail = h('div', { class: 'combo-detail', 'aria-live': 'polite' })
  const back = h('button', { class: 'btn', type: 'button', onclick: () => close() }, m.back)
  const hints = h('div', { class: 'combo-hints' })

  const page = (id: DuoMoveId): Node[] => {
    const pairs = combos[id]
    const top = (art: Node, name: string, line: Node) => h('div', { class: 'combo-top' }, h('div', { class: pairs ? 'combo-art' : 'combo-art unseen' }, art), h('div', { class: 'combo-id' }, h('div', { class: 'combo-name' }, name), line))
    if (!pairs) return [top(h('span', { class: 'dex-unknown' }, '?'), '???', h('div', { class: 'combo-missing' }, m.missing)), h('p', { class: 'dex-tip' }, m.missingTip)]
    const [a, b] = recipeOf(id)!.types
    return [
      top(h('img', { src: moveIcon(id), alt: '' }), MOVES[id].name, h('div', { class: 'combo-types' }, typeBadge(a), '+', typeBadge(b))),
      h('p', { class: 'combo-text' }, t().moves[id].description),
      ...(pairs.length > 0 ? [h('h3', { class: 'combo-from' }, m.fusedFrom), h('ul', { class: 'combo-pairs' }, ...pairs.map(pairRow))] : []),
    ]
  }

  const overflows = () => detail.scrollHeight > detail.clientHeight + 1

  const sync = () => {
    cells.forEach((c, i) => {
      c.classList.toggle('selected', i === current)
      c.setAttribute('aria-pressed', String(i === current))
    })
    grid.classList.toggle('focused', !onBack)
    back.classList.toggle('selected', onBack)
  }

  const render = () => {
    detail.replaceChildren(...page(ids[current]!))
    detail.scrollTop = 0
    hints.replaceChildren(hint(overflows() ? m.hintScroll : m.hintKeys, m.hintTouch))
    sync()
    cells[current]!.scrollIntoView({ block: 'nearest' })
  }

  const show = (i: number) => {
    if (i !== current || onBack) playSfx('move')
    onBack = false
    if (i === current) return sync()
    current = i
    render()
  }

  const focusBack = (on: boolean) => {
    if (on === onBack) return
    onBack = on
    playSfx('move')
    sync()
  }

  /** Enter on a page: the next stretch of its list of moves, back to the top after the last. */
  const scroll = () => {
    if (!overflows()) return
    const end = detail.scrollTop + detail.clientHeight >= detail.scrollHeight - 1
    playSfx('move')
    detail.scrollTop = end ? 0 : detail.scrollTop + Math.max(40, detail.clientHeight - 40)
  }

  /** Columns of the grid as laid out right now (it reflows with the screen). */
  const columns = () => Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length)

  const offKeys = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace') return close()
    const step = STEPS[key]
    if (key === 'Enter' || key === 'Space') return onBack ? close() : scroll()
    if (!step) return
    if (onBack) return void (step === 'up' && focusBack(false))
    const next = stepGrid(current, step, columns(), ids.length)
    if (next === 'below') focusBack(true)
    else if (next !== 'above' && next !== current) show(next)
  })

  const el = h(
    'div',
    { class: 'screen dim dex-screen combo-screen' },
    h(
      'div',
      { class: 'dialog box pop combo', role: 'dialog', 'aria-label': m.title },
      h(
        'div',
        { class: 'dex-head' },
        h('div', { class: 'dialog-title' }, m.title),
        h('div', { class: 'dex-progress' }, h('span', {}, made === total ? m.complete : m.made, h('b', {}, `${made}/${total}`))),
      ),
      h('div', { class: 'combo-body' }, grid, detail),
      h('div', { class: 'buttons' }, back),
      hints,
    ),
  )
  root.append(el)
  render()

  function dispose() {
    closed = true
    offKeys()
    el.remove()
  }

  function close() {
    if (closed) return
    playSfx('select')
    dispose()
    later(onClose)
  }

  return { el, dim: 0.5, dispose }
}
