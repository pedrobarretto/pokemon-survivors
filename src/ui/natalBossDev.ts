import { WINTER_BOSSES } from '../data/christmas'
import { WINTER_BOSS } from '../data/winterBosses'
import { blizzardGiftLap, blizzardGifts, lapDone, type HuntLap } from '../game/blizzardHunt'
import { drawWinterBosses, surprisesOf } from '../game/winterBossCast'
import type { Game } from '../game/types'
import { loadSave, updateSave } from './save'

/**
 * Dev helpers of Natal 2026's Chefes da Nevasca and Caça da Nevasca (`ps.*`,
 * dev builds only):
 *
 * - `ps.blizzardHunt(n)` ticks the first `n` winter bosses off the Caça da
 *   Nevasca (one short of all by default, so beating the last one in a
 *   Christmas run completes it and its title and frame land in the
 *   gift box; `ps.blizzardHunt(10)` completes it now, 0 clears it and takes
 *   its gifts back, the second lap with it). `ps.blizzardHunt(n, 'nightmare')`
 *   does the same for the second lap (the ten in Nightmare runs), completing
 *   the first, which it needs to show: `(9, 'nightmare')` leaves one to beat
 *   in a Nightmare run, `(10, 'nightmare')` puts its title and sky in the gift
 *   box, `(0, 'nightmare')` leaves the first lap complete and the second empty.
 *   `ps.blizzardHunt('open')` opens its sheet over the lobby;
 *   `ps.blizzardHunt()` with no run prints the checklist.
 * - `ps.blizzard()` prints the running run's side: its winter bosses, the
 *   surprise bosses still to come and the ones beaten. `ps.blizzard('santa')`
 *   or `('bundle')` makes that surprise due in 3 s (a Christmas run:
 *   `ps.natal('2026-12-13')` then `ps.startRun()`; the night's guest only on 24 and 25/12).
 * - The bosses themselves come with `ps.boss('bearticBoss')` (`froslassBoss`,
 *   `jynxBoss`, `glalieBoss`, `cetitanBoss`, `abomasnowBoss`, `mamoswineBoss`,
 *   `avaluggBoss`, `walreinBoss`, `baxcaliburBoss`, `delibirdNoel`,
 *   `ironBundleBoss`); `ps.bossHp(0.4)` unlocks the enrage.
 */
export const natalBossDevTools = (tools: { game: () => Game | undefined; open: () => void; refresh: () => void }) => ({
  blizzardHunt: (n: number | 'open' = WINTER_BOSSES.length - 1, lap: HuntLap = 'first') => {
    if (n === 'open') {
      tools.open()
      return { hunted: loadSave().christmas.hunted, nightmare: loadSave().christmas.huntedNightmare }
    }
    const ticked = WINTER_BOSSES.slice(0, Math.max(0, n))
    // The second lap needs the first complete to show; cutting the first back cuts the second to what it still holds.
    const hunted = lap === 'nightmare' ? WINTER_BOSSES : ticked
    const huntedNightmare = lap === 'nightmare' ? ticked : loadSave().christmas.huntedNightmare.filter((id) => ticked.includes(id))
    // Cleared or cut back, a lap's gifts go back too, so the hunt can be completed again for a look.
    const after = { ...loadSave().christmas, hunted, huntedNightmare }
    const kept = (id: string) => {
      const of = blizzardGiftLap(id)
      return of === null || lapDone(after, of)
    }
    updateSave((s) => ({ ...s, christmas: { ...s.christmas, hunted, huntedNightmare }, gifts: s.gifts.filter(kept) }))
    if (!tools.game()) tools.refresh()
    return { hunted, nightmare: huntedNightmare, waiting: blizzardGifts(loadSave()).map((g) => g.id) }
  },
  blizzard: (due?: 'santa' | 'bundle') => {
    const g = tools.game()
    if (!g) return 'ps: start a run first'
    const c = g.christmas
    if (c === null) return "ps.blizzard: a Christmas run (ps.natal('2026-12-13'), then ps.startRun())"
    if (due) {
      const s = WINTER_BOSS[due]
      c.blizzard.surprises = [{ enemy: s.enemy, at: g.time + 3, until: g.time + 120, wait: 0, wave: s.wave }, ...c.blizzard.surprises.filter((x) => x.enemy !== s.enemy)]
    }
    return { slots: drawWinterBosses(c.seed).filter((id) => id !== null), drawn: surprisesOf(c.seed, c.night), toCome: c.blizzard.surprises, beaten: c.blizzard.beaten }
  },
})
