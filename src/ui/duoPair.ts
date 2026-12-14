import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { MOVES, maxMoveLevel, type MoveId } from '../game/moves'
import { recipeOf } from '../game/duoRules'
import { fusedHeal } from '../game/healInherit'
import { localPlayer } from '../game/players'
import type { Game } from '../game/types'
import { moveIcon } from '../render/art'
import { t } from '../i18n'
import { h } from './dom'
import { hint, menu, type Screen } from './screens'
import './duoPair.css'

/**
 * The duo pair picker (WAV-10): a duo card whose fusion more than one pair of
 * the player's moves can make asks which pair it spends (`duoPairs`), each row
 * the two moves going, the duo coming out, and what of the recipe's types
 * stays, and whether the duo it makes will heal on hit and how much
 * (`fusedHeal`, WAV-302). The first row is the pair the game spends on its own. The level-up
 * stays open behind it (the run waits as it does there); back reopens the
 * cards as they were. The shell records the pick with its pair.
 */

/** A move's chip: icon, name and level. */
const chip = (g: Game, id: MoveId) => {
  const level = localPlayer(g).moves.find((m) => m.id === id)?.level ?? 1
  return h(
    'span',
    { class: 'duo-pair-move' },
    h('img', { src: moveIcon(id), alt: '' }),
    h('span', {}, MOVES[id].name, h('span', { class: 'tag' }, level >= maxMoveLevel(id) ? t().max : t().level(level))),
  )
}

/** `onPick` gets the index of the pair in `pairs`, or null to go back to the cards. */
export const duoPair = (root: HTMLElement, input: Input, g: Game, to: MoveId, pairs: readonly (readonly [MoveId, MoveId])[], onPick: (pair: number | null) => void): Screen => {
  const m = t().duoPair
  const types = recipeOf(to)?.types ?? []
  const moves = localPlayer(g).moves
  const own = moves.map((o) => o.id).filter((id) => types.some((type) => MOVES[id].type === type))
  const rows = pairs.map(([a, b], i) => {
    const kept = own.filter((id) => id !== a && id !== b).map((id) => MOVES[id].name)
    const heal = Math.round(fusedHeal(moves, [a, b], to) * 100)
    return h(
      'button',
      { class: 'swap-row duo-pair-row', type: 'button' },
      h(
        'span',
        { class: 'duo-pair-from' },
        chip(g, a),
        h('span', { class: 'duo-pair-plus' }, '+'),
        chip(g, b),
      ),
      h('span', { class: 'duo-pair-arrow' }, '→'),
      h('span', { class: 'duo-pair-to' }, h('img', { src: moveIcon(to), alt: '' }), h('b', {}, MOVES[to].name)),
      h(
        'small',
        { class: 'duo-pair-meta' },
        i === 0 && h('span', { class: 'tag duo-pair-usual' }, m.usual),
        heal > 0 ? h('span', { class: 'duo-pair-heal' }, `+ ${m.heals(heal)}`) : h('span', { class: 'duo-pair-noheal' }, m.noHeal),
        kept.length > 0 && h('span', {}, `· ${m.keeps(kept.join(', '))}`),
      ),
    )
  })
  const back = h('button', { class: 'btn swap-back', type: 'button' }, m.back)
  let done = false
  const finish = (pair: number | null) => {
    if (done) return
    done = true
    playSfx('select')
    onPick(pair)
  }
  const nav = menu(input, [...rows, back], (i) => finish(i < rows.length ? i : null))
  const offEsc = input.onKey((k) => (k === 'Escape' || k === 'Backspace') && finish(null))
  const el = h(
    'div',
    { class: 'screen dim duo-pair' },
    h(
      'div',
      { class: 'dialog box pop duo-pair-box' },
      h('div', { class: 'dialog-title' }, m.title),
      h('div', { class: 'swap-incoming duo-pair-incoming' }, h('img', { class: 'swap-icon', src: moveIcon(to), alt: '' }), h('b', {}, MOVES[to].name), h('span', { class: 'tag tag-duo' }, t().duo.tag)),
      h('p', { class: 'swap-prompt' }, m.prompt(MOVES[to].name)),
      h('div', { class: 'duo-pair-list' }, ...rows),
      h('p', { class: 'swap-note' }, m.note),
      h('div', { class: 'buttons' }, back),
      hint(m.hintKeys, m.hintTouch),
    ),
  )
  root.append(el)
  return { el, dispose: () => (nav.off(), offEsc(), el.remove()) }
}
