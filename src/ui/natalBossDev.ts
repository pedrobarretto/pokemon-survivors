import { WINTER_BOSSES } from '../data/christmas'
import { WINTER_BOSS } from '../data/winterBosses'
import { blizzardGifts } from '../game/blizzardHunt'
import { drawWinterBosses, surprisesOf } from '../game/winterBossCast'
import type { Game } from '../game/types'
import { loadSave, updateSave } from './save'

/**
 * Dev helpers of Natal 2026's Chefes da Nevasca and Caça da Nevasca (`ps.*`,
 * dev builds only):
 *
 * - `ps.blizzardHunt(n)` ticks the first `n` winter bosses off the Caça da
 *   Nevasca (one short of all by default, so beating the last one in a
 *   second-week Christmas run completes it and its title and frame land in the
 *   gift box; `ps.blizzardHunt(10)` completes it now, 0 clears it and takes
 *   its gifts back); `ps.blizzardHunt('open')` opens its sheet over the lobby;
 *   `ps.blizzardHunt()` with no run prints the checklist.
 * - `ps.blizzard()` prints the running run's side: its winter bosses, the
 *   surprise bosses still to come and the ones beaten. `ps.blizzard('santa')`
 *   or `('bundle')` makes that surprise due in 3 s (a Christmas run of the
 *   second week: `ps.natal('2026-12-24')` then `ps.startRun()`).
 * - The bosses themselves come with `ps.boss('bearticBoss')` (`froslassBoss`,
 *   `jynxBoss`, `glalieBoss`, `cetitanBoss`, `abomasnowBoss`, `mamoswineBoss`,
 *   `avaluggBoss`, `walreinBoss`, `baxcaliburBoss`, `delibirdNoel`,
 *   `ironBundleBoss`); `ps.bossHp(0.4)` unlocks the enrage.
 */
export const natalBossDevTools = (tools: { game: () => Game | undefined; open: () => void; refresh: () => void }) => ({
  blizzardHunt: (n: number | 'open' = WINTER_BOSSES.length - 1) => {
    if (n === 'open') {
      tools.open()
      return loadSave().christmas.hunted
    }
    const hunted = WINTER_BOSSES.slice(0, Math.max(0, n))
    // Cleared or cut back, its gifts go back too, so the hunt can be completed again for a look.
    updateSave((s) => ({ ...s, christmas: { ...s.christmas, hunted }, gifts: hunted.length < WINTER_BOSSES.length ? s.gifts.filter((id) => !id.startsWith('natal2026:blizzard')) : s.gifts }))
    if (!tools.game()) tools.refresh()
    return { hunted, waiting: blizzardGifts(loadSave()).map((g) => g.id) }
  },
  blizzard: (due?: 'santa' | 'bundle') => {
    const g = tools.game()
    if (!g) return 'ps: start a run first'
    const c = g.christmas
    if (c === null || c.blizzard === undefined) return "ps.blizzard: a Christmas run of the second week (ps.natal('2026-12-24'), then ps.startRun())"
    if (due) {
      const s = WINTER_BOSS[due]
      c.blizzard.surprises = [{ enemy: s.enemy, at: g.time + 3, until: g.time + 120, wait: 0, wave: s.wave }, ...c.blizzard.surprises.filter((x) => x.enemy !== s.enemy)]
    }
    return { slots: drawWinterBosses(c.seed).filter((id) => id !== null), drawn: surprisesOf(c.seed, c.night), toCome: c.blizzard.surprises, beaten: c.blizzard.beaten }
  },
})
