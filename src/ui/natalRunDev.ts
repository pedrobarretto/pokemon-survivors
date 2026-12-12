import { CHRISTMAS } from '../data/christmas'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import { PROPS } from '../data/consumables'
import { isChristmasDay } from '../game/christmas'
import { createChristmasRun, flurryAt } from '../game/christmasRun'
import { lakeFreezes, withWinter } from '../game/christmasCast'
import { isDayKey } from '../game/day'
import { teamLegend } from '../game/legend'
import { featuresNear } from '../game/terrain'
import type { Game } from '../game/types'
import { refreshInbox } from '../account'
import { nextRung } from '../game/christmasSack'
import { presentsLeft } from '../game/christmasSave'
import { loadSave, updateSave } from './save'

/**
 * Dev console for the Christmas runs (Natal 2026, `game/christmasRun.ts`).
 * A run started on an event day of the missions' clock is a Christmas run, so
 * `ps.natal('2026-12-14')` then `ps.startRun('squirtle')` plays one
 * (`ps.natal('2026-12-22')` the Christmas Night's first day: double presents, the
 * aurora). On top of that:
 *
 * - `ps.natalRun('2026-12-20')` turns the running run into that day's
 *   Christmas run on the spot, snow, winter cast and all (`ps.natalRun()` the
 *   opening day's, `ps.natalRun(false)` back to a plain run): for a quick look
 *   only, a replay of it wouldn't re-simulate.
 * - `ps.presents(500)` sets the run's sack (`ps.presents()` prints the run's
 *   and the save's, what's left to spend and the Saco do Delibird's next
 *   prize; `ps.presents(500, 'save')` sets what the save earned, whose prizes
 *   land in the gift box, and `ps.presents(200, 'spent')` what it spent).
 * - `ps.snowman()` puts a snowman 40 px to the right of the player.
 * - `ps.frozenLake()` walks you to the nearest lake the run froze over, 46 px
 *   south of it (a number sets the distance).
 * - `ps.flurry()` starts the Nevasca de presentes now (`ps.flurry('times')`
 *   prints when the run's come).
 */
export const natalRunDevTools = (game: () => Game | undefined) => ({
  natalRun: (day: string | false = CHRISTMAS.from) => {
    const g = game()
    if (!g) return 'ps: start a run first'
    if (day === false) {
      g.christmas = null
      return 'a plain run again'
    }
    if (!isDayKey(day) || !isChristmasDay(day)) return `ps.natalRun: an event day, ${CHRISTMAS.from} to ${CHRISTMAS.to}`
    g.christmas = createChristmasRun(g.terrain.seed, day)
    g.roster = withWinter(g.roster, day, g.terrain.seed, teamLegend(g) !== null)
    // The breakables in view are re-read, so the snowmen stand at once.
    g.props.length = 0
    return g.christmas
  },
  presents: (n?: number, where: 'run' | 'save' | 'spent' = 'run') => {
    const g = game()
    const count = n === undefined ? 0 : Math.max(0, Math.floor(n))
    if (n !== undefined && where === 'save') updateSave((save) => ({ ...save, christmas: { ...save.christmas, presents: count, spent: Math.min(save.christmas.spent, count) } }))
    else if (n !== undefined && where === 'spent') updateSave((save) => ({ ...save, christmas: { ...save.christmas, spent: Math.min(save.christmas.presents, count) } }))
    else if (n !== undefined) {
      if (!g?.christmas) return 'ps.presents: not in a Christmas run (ps.natal("2026-12-14") then ps.startRun(), or ps.natalRun())'
      g.christmas.presents = count
    }
    // The Saco do Delibird's prizes follow what the save earned: the gift box hears of it at once.
    if (n !== undefined && where !== 'run') refreshInbox()
    const c = loadSave().christmas
    return { run: g?.christmas?.presents ?? null, save: c, left: presentsLeft(c), nextPrize: nextRung(c.presents)?.presents ?? null }
  },
  snowman: (dx = 40, dy = 0) => {
    const g = game()
    if (!g) return 'ps: start a run first'
    const prop = { id: g.nextId++, cell: -g.nextId, kind: 'snowman' as const, x: Math.round(g.player.x + dx), y: Math.round(g.player.y + dy), hp: PROPS.snowman.hp, hitCooldown: 0, shake: 0 }
    g.props.push(prop)
    return prop
  },
  frozenLake: (distance = 46) => {
    const g = game()
    if (!g?.christmas) return 'ps.frozenLake: not in a Christmas run'
    const p = g.player
    // The nearest lake the run froze over, widening the search until one turns up.
    for (const reach of [1500, 4000, 9000]) {
      const lakes = featuresNear(g, p.x, p.y, reach).flatMap((f) => (f.lake && f.biome !== 'snow' && lakeFreezes(f.lake) ? [f.lake] : []))
      if (lakes.length === 0) continue
      const lake = lakes.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) <= Math.hypot(b.x - p.x, b.y - p.y) ? a : b))
      const south = Math.max(...lake.foot.map((e) => e.y + e.ry))
      Object.assign(p, { x: Math.round(lake.foot[0]!.x), y: Math.round(south + distance) })
      return lake
    }
    return 'ps.frozenLake: no frozen lake nearby'
  },
  flurry: (what?: 'times') => {
    const g = game()
    if (!g?.christmas) return 'ps.flurry: not in a Christmas run'
    const c = g.christmas
    if (what === 'times') return Array.from({ length: 6 }, (_, i) => flurryAt(c.seed, c.flurry.next + i))
    c.flurry = { ...c.flurry, warned: true, until: g.time + CHRISTMAS_RUN.flurry.lasts, fall: 0 }
    g.events.push({ kind: 'presentFlurry', moment: 'start' })
    return c.flurry
  },
})
