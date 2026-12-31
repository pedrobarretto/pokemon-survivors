import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { BAG_ITEMS } from '../data/shop'
import type { StatueFinish } from '../data/statues'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import type { BagItem } from '../game/bag'
import { MASTERY, MASTERY_MILESTONES, MASTERY_TOP, masteryProgress, type MasteryPaid, type MasteryPrize } from '../game/mastery'
import { formatNumber, formatPokeDollars, t } from '../i18n'
import { bagIcon, coinIcon, medalIcon } from '../render/art'
import { quickIcon } from '../render/chaletIcons'
import { loadSpecies } from '../render/sprites'
import { statueArt } from '../render/statue'
import { statueForm } from '../realm/statues'
import { h, later, rich } from './dom'
import { printedKeys } from './inputLabels'
import { portraitOf, prizeIcon, prizeText } from './masteryNote'
import { loadSave } from './save'
import { hint, menu, type Screen } from './screens'
import './mastery.css'

/**
 * The Pokémon's mastery on screen (`game/mastery.ts`): the partner select's
 * row (runs, the bar to the next prize) and its details tab with every
 * milestone, and the lobby's notice of what the runs from before it brought
 * (`src/masteryNews.ts`).
 */

/** The statue itself, in once its sprite lands. */
const statueFigure = (id: PlayableId, finish: StatueFinish) => {
  const el = h('span', { class: 'mastery-statue' })
  const draw = () => {
    const art = statueArt(id, finish)
    if (!art) return
    const c = document.createElement('canvas')
    c.width = art.width
    c.height = art.height
    c.getContext('2d')?.drawImage(art, 0, 0)
    el.replaceChildren(c)
  }
  draw()
  if (!el.firstChild) void loadSpecies(statueForm(id, finish).dex).then(draw, () => {})
  return el
}

const bar = (runs: number, at: number) => h('span', { class: 'mastery-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, Math.round((runs / at) * 100))}%` }))

/** The partner select's row: runs against the next milestone, its bar and its prize. It opens the details on the mastery's tab (`open`; M does too). */
export const masteryRow = (id: PlayableId, open: () => void): HTMLButtonElement => {
  const m = t().mastery
  const { runs, next } = masteryProgress(loadSave().mastery, id)
  const label = m.open(PLAYABLE[id].name)
  return h(
    'button',
    { class: next ? 'mastery-row' : 'mastery-row done', type: 'button', title: label, 'aria-label': `${label} (${next ? `${runs}/${next.at}` : runs})`, onclick: open },
    h('span', { class: 'mastery-name' }, m.name),
    h('b', { class: 'mastery-count' }, next ? `${formatNumber(runs)}/${next.at}` : formatNumber(runs)),
    bar(runs, next?.at ?? MASTERY_TOP),
    h('span', { class: 'mastery-next' }, h('img', { src: next ? prizeIcon(next.prize) : medalIcon('gold'), alt: '' }), h('span', { class: 'mastery-long' }, next ? m.next(prizeText(next.prize)) : m.done), h('span', { class: 'mastery-short' }, next ? prizeText(next.prize) : m.done)),
    h('span', { class: 'key-hint' }, printedKeys('M')),
  )
}

/** The details sheet's mastery tab: the runs so far, each milestone with its prize, and what counts. */
export const masteryTab = (id: PlayableId): HTMLElement[] => {
  const m = t().mastery
  const { runs, next } = masteryProgress(loadSave().mastery, id)
  return [
    h('div', { class: 'mastery-head' }, h('b', {}, m.runs(formatNumber(runs), runs === 1)), bar(runs, next?.at ?? MASTERY_TOP), h('span', {}, next ? `${formatNumber(runs)}/${next.at}` : m.done)),
    h(
      'ol',
      { class: 'mastery-list' },
      ...MASTERY_MILESTONES.map(({ at, prize }) => {
        const got = runs >= at
        return h(
          'li',
          { class: `mastery-step${got ? ' got' : at === next?.at ? ' next' : ''}` },
          h('b', { class: 'mastery-at' }, String(at)),
          prize.kind === 'statue' ? statueFigure(id, prize.finish) : h('span', { class: 'mastery-prize-icon' }, h('img', { src: prizeIcon(prize), alt: '' })),
          h('span', { class: 'mastery-prize' }, prizeText(prize)),
          h('span', { class: 'mastery-state' }, got ? m.got : m.left(at - runs)),
        )
      }),
    ),
    h('p', { class: 'mastery-note' }, m.counts(MASTERY.minTime / 60)),
    h('p', { class: 'mastery-note' }, m.family),
    h('p', { class: 'mastery-note' }, m.statueNote),
    h('p', { class: 'mastery-note' }, rich(m.titleNote(MASTERY_TOP, m.title))),
  ]
}

/** How many Pokémon the notice shows by portrait. */
const NEWS_SHOWN = 10

/** The lobby's notice of the prizes a sync paid (`takeMasteryNews`): whose they are and what they add up to. */
export const masteryNewsScreen = (root: HTMLElement, input: Input, news: readonly MasteryPaid[], onClose: () => void): Screen => {
  const m = t().mastery
  const w = m.late
  const ids = [...new Set(news.map((p) => p.id))]
  const sums = { coins: 0, quick: 0, statues: 0, bag: new Map<BagItem, number>() }
  for (const { milestone } of news) {
    const prize: MasteryPrize = milestone.prize
    if (prize.kind === 'coins') sums.coins += prize.amount
    else if (prize.kind === 'quick') sums.quick += prize.count
    else if (prize.kind === 'statue') sums.statues++
    else sums.bag.set(prize.item, (sums.bag.get(prize.item) ?? 0) + prize.count)
  }
  const line = (src: string, text: string) => h('li', {}, h('img', { src, alt: '' }), h('b', {}, text))
  const ok = h('button', { class: 'btn confirm' }, w.ok)
  const el = h(
    'div',
    { class: 'screen dim' },
    h(
      'div',
      { class: 'dialog box pop account mastery-news' },
      h('div', { class: 'dialog-title' }, w.title),
      h('p', { class: 'account-line' }, w.text),
      h('div', { class: 'mastery-news-who' }, ...ids.slice(0, NEWS_SHOWN).map((id) => h('img', { src: portraitOf(id), alt: PLAYABLE[id].name, title: PLAYABLE[id].name })), ids.length > NEWS_SHOWN && h('span', {}, w.more(ids.length - NEWS_SHOWN))),
      h(
        'ul',
        { class: 'mastery-news-list' },
        sums.coins > 0 && line(coinIcon(2), formatPokeDollars(sums.coins)),
        ...[...sums.bag].map(([item, n]) => line(bagIcon(item), m.bag(n, BAG_ITEMS[item].name))),
        sums.quick > 0 && line(quickIcon(), m.bag(sums.quick, 'Quick Incubator')),
        sums.statues > 0 && line(medalIcon('gold'), m.statues(sums.statues)),
      ),
      sums.statues > 0 && h('p', { class: 'account-line' }, m.statueNote),
      h('p', { class: 'account-line' }, w.where),
      h('div', { class: 'buttons account-buttons' }, ok),
      hint(t().account.hintKeys, t().account.hintTouch),
    ),
  )
  let closed = false
  const close = () => {
    if (closed) return
    playSfx('select')
    dispose()
    later(onClose)
  }
  const nav = menu(input, [ok], close)
  const offKeys = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && close())
  function dispose() {
    closed = true
    nav.off()
    offKeys()
    el.remove()
  }
  root.append(el)
  playSfx('levelUp')
  return { el, dispose }
}
