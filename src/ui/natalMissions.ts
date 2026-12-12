import { playSfx } from '../engine/audio'
import { xmasDaysLeft, xmasMissionStatus, XMAS_PERIODS, type XmasMission, type XmasMissionStatus } from '../game/christmasMissions'
import { brasiliaDay } from '../game/day'
import { formatNumber } from '../i18n'
import { economyWords } from '../i18n/natal/economy'
import { runWords } from '../i18n/natal/runs'
import { presentIconUrl } from '../natalIcons'
import { h, rich } from './dom'
import { missionText } from './missions'
import { loadSave, today } from './save'
import { toast } from './toasts'
import './natalMissions.css'

/**
 * Natal 2026's missions on screen (`game/christmasMissions.ts`): their rows
 * on the Missões tab, over the game's own, the results' chip for what a run
 * completed and a toast away from the results. Nothing outside the event.
 */

/** A Christmas mission's line: the game's own words for its goals, the event's for its own. */
const goalText = (m: Pick<XmasMission, 'goal' | 'target'>) => (m.goal.kind === 'presents' ? economyWords().missions.collect(formatNumber(m.target)) : missionText(m.goal, m.target))

const progressBar = (value: number, target: number) => h('span', { class: 'progress' }, h('span', { style: `width:${Math.round((Math.min(value, target) / target) * 100)}%` }))

/** One mission: goal, the presents it pays (a check once done) and a progress bar, laid out as the game's rows. */
const row = (m: XmasMissionStatus) =>
  h(
    'div',
    { class: `mission-row natal-mission${m.done ? ' done' : ''}` },
    h('span', { class: 'mission-text' }, goalText(m)),
    h('span', { class: 'mission-reward' }, m.done ? '✓' : h('img', { src: presentIconUrl(), alt: runWords().presents }), m.done ? '' : formatNumber(m.reward)),
    h('span', { class: 'mission-progress' }, progressBar(m.progress, m.target), h('span', {}, `${formatNumber(m.progress)}/${formatNumber(m.target)}`)),
  )

/** The Missões tab's Christmas section: a heading per period with its rows; nothing outside the event. */
export const natalMissionRows = (): HTMLElement[] => {
  const w = economyWords().missions
  const day = brasiliaDay(today())
  const all = xmasMissionStatus(loadSave().christmas, day)
  if (all.length === 0) return []
  return XMAS_PERIODS.flatMap((period) => {
    const rows = all.filter((m) => m.period === period)
    if (rows.length === 0) return []
    const head = h('div', { class: 'missions-head natal-missions-head' }, h('b', {}, h('img', { src: presentIconUrl(), alt: '' }), `${w.head} · ${period === 'daily' ? w.daily : w.stretch}`), h('span', {}, period === 'daily' ? '' : w.daysLeft(xmasDaysLeft(period, day))))
    return [head, ...rows.map(row)]
  })
}

type Paid = { completed: readonly XmasMission[]; presents: number }

/** What each run's Christmas missions paid so far (a run records more than once: at its victory, then at its end). */
const paidBy = new WeakMap<object, { count: number; presents: number }>()

/** Notes what a recording of `run` paid (`RunRecord.xmas`), for its results' chip. */
export const noteNatalMissions = (run: object, xmas: Paid) => {
  if (xmas.completed.length === 0) return
  const was = paidBy.get(run) ?? { count: 0, presents: 0 }
  paidBy.set(run, { count: was.count + xmas.completed.length, presents: was.presents + xmas.presents })
}

/** The results' chip for the Christmas missions `run` completed: what they paid in presents. None when it completed none. */
export const natalMissionChips = (run: object): HTMLElement[] => {
  const paid = paidBy.get(run)
  const w = economyWords().missions
  return paid ? [h('span', { class: 'news-chip mission-chip fresh natal-mission-chip' }, h('img', { src: presentIconUrl(), alt: '' }), `${w.report} ${w.paid(formatNumber(paid.presents))}`)] : []
}

/** A toast for the Christmas missions completed away from the results screen (a run quit from the pause menu). */
export const natalMissionToast = (root: HTMLElement, xmas: Paid) => {
  if (xmas.completed.length === 0) return
  playSfx('giftOpen')
  toast(root, h('span', { class: 'item-toast' }, h('img', { src: presentIconUrl(), alt: '' }), rich(economyWords().missions.toast(xmas.completed.length, formatNumber(xmas.presents)))), 3600)
}
