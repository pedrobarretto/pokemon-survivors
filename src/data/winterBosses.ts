import type { EnemyId } from './enemies'

/**
 * Natal 2026's Chefes da Nevasca (`game/winterBosses.ts`): the numbers of the
 * event's bosses, apart from the calendar (`CHRISTMAS` in `data/christmas.ts`).
 * From the day the event opens, a Christmas run's regular wave boss slots
 * take winter bosses and now and then Delibird Noel drops by with its sack;
 * on the Christmas Night an uninvited guest from the future crashes the party.
 */
export const WINTER_BOSS = {
  /**
   * The winter bosses: each regular wave boss slot (named by the boss it
   * stands in for, Onix's at 2:30 and Snorlax's at 5:00) takes one of its
   * pool instead, drawn from the run's seed (`drawWinterBosses`), so every
   * run meets another pair. Each pool's bosses wear their slot's stats
   * (`ENEMIES`), so no draw is easier than another; each brings its own
   * patterns (`WINTER_BOSS_PATTERNS`). The legendaries keep their slots.
   */
  pools: {
    onix: ['bearticBoss', 'froslassBoss', 'jynxBoss', 'glalieBoss', 'cetitanBoss'],
    snorlax: ['abomasnowBoss', 'mamoswineBoss', 'avaluggBoss', 'walreinBoss', 'baxcaliburBoss'],
  } as const satisfies Partial<Record<EnemyId, readonly EnemyId[]>>,
  /**
   * Caça da Nevasca: presents each winter boss's first defeat pays into the save (`recordBlizzardHunt`); beating them all pays `BLIZZARD_REWARDS`.
   * Its second lap (`nightmare`) asks for the same ten in a run of that `difficulty`: each one's first defeat there pays `presents` more,
   * on top of the first lap's when the win ticks both, and all ten pay `NIGHTMARE_REWARDS`.
   */
  hunt: { presents: 30, nightmare: { difficulty: 'nightmare', presents: 50 } },
  /**
   * Delibird Noel, the rare surprise: `chance` of a Christmas run (from its
   * seed, never its rng) brings it `at` ± `jitter` seconds in, between Onix's
   * slot and Snorlax's. It waits `wait` s for a wave boss still standing, and
   * gives up at `until` (a rift's omen kept it away). `wave` is the wave it
   * counts as (`bossWaveAt`): the next slot's boss chases it off. Some of the
   * presents it throws are kind: standing where one lands heals `heal` of max
   * HP. Beaten, it leaves `presents` more than any boss.
   */
  santa: { enemy: 'delibirdNoel', chance: 0.15, at: 195, jitter: 12, wait: 40, until: 270, wave: 200, heal: 0.1, presents: 40 },
  /**
   * The Christmas Night's secret guest (24 and 25/12, `ChristmasRun.night`):
   * every run of the night meets it, between Snorlax's slot and the first
   * legendary's, timed like Delibird Noel. Beaten, it leaves `presents` more
   * (each counting double on the night, like every present).
   */
  bundle: { enemy: 'ironBundleBoss', at: 365, jitter: 12, wait: 40, until: 405, wave: 330, presents: 20 },
} as const

/** Every winter boss (`WINTER_BOSS.pools`), in pool order: the Caça da Nevasca checklist. Delibird Noel and the night's guest aren't on it. */
export const WINTER_BOSS_IDS: readonly EnemyId[] = Object.values(WINTER_BOSS.pools).flat()

/** Whether `id` is one of the winter bosses on the hunt's checklist. */
export const isWinterBoss = (id: unknown): id is EnemyId => WINTER_BOSS_IDS.some((b) => b === id)

/** The bosses a Christmas run brings off the schedule (`surprisesOf`): Delibird Noel and the night's guest. */
export const SURPRISE_BOSSES: readonly EnemyId[] = [WINTER_BOSS.santa.enemy, WINTER_BOSS.bundle.enemy]

/** Whether `id` is one of the surprise bosses. */
export const isSurpriseBoss = (id: unknown): id is EnemyId => SURPRISE_BOSSES.some((b) => b === id)

/** The wave a surprise boss counts as (`bossWaveAt`), or null for anyone else. */
export const surpriseWave = (id: EnemyId): number | null =>
  id === WINTER_BOSS.santa.enemy ? WINTER_BOSS.santa.wave : id === WINTER_BOSS.bundle.enemy ? WINTER_BOSS.bundle.wave : null

/**
 * Enemies that stay out of every list a player can read (the Pokédex, in game
 * and on the site, and what the save may hold, `GAME_SPECIES`): the Christmas
 * Night's guest is a secret until it shows up, and its species joins the
 * Pokédex with its playable family, on its own day.
 */
export const SECRET_ENEMIES: readonly EnemyId[] = [WINTER_BOSS.bundle.enemy]
