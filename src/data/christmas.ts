import type { EnemyId } from './enemies'
import { WINTER_BOSS_IDS } from './winterBosses'

/**
 * Natal 2026: the event's calendar, the one place every front reads its days
 * from (`game/christmas.ts` has the helpers). Days are Brasília days as
 * `YYYY-MM-DD` keys, like `game/day.ts`'s, each included: the lobby counts
 * down from `teaser`, the event runs from `from` to `to`, and its late gifts,
 * Delibird's stall and the winter decoration stay through `grace`. Everything
 * the event shows or changes is switched on by the day alone, so outside these
 * days the game is what it was. A front adds its own numbers here, each under
 * a key of its own (as `HALLOWEEN` holds `candy`, `pumpkin`, `hunt`).
 */
export const CHRISTMAS = {
  /** The lobby counts down to the opening from this day. */
  teaser: '2026-12-08',
  from: '2026-12-12',
  to: '2026-12-28',
  /** The last day of the grace after the event. */
  grace: '2027-01-04',
  /**
   * What changes inside the event: the second week opens on `secondWeek`, the
   * Christmas Night is `night.from` to `night.to` (four days, which players
   * read as the Festa de Natal: the 24th alone finds most of them away with
   * their families).
   */
  phases: {
    secondWeek: '2026-12-19',
    night: { from: '2026-12-22', to: '2026-12-25' },
  },
  /**
   * The supporters' thank-you (`game/christmasSupport.ts`): a one-time
   * donation counts when it was paid by `donatedBy` (the day before the
   * teaser); a Patreon pledge counts whenever it's active.
   */
  support: { donatedBy: '2026-12-07' },
  /** The Chalé do Delibird (`data/chaletGifts.ts`): its golden present opens from `golden` on, through the grace. */
  chalet: { golden: '2026-12-25' },
} as const satisfies {
  teaser: string
  from: string
  to: string
  grace: string
  phases: { secondWeek: string; night: { from: string; to: string } }
  support: { donatedBy: string }
  chalet: { golden: string }
}

/**
 * The winter bosses the event's hunt ticks off (the Caça da Nevasca,
 * `game/blizzardHunt.ts`), in checklist order (the save keeps them in it,
 * `ChristmasSave.hunted`): the ten of `WINTER_BOSS.pools`. An id missing here
 * is dropped from every save that's parsed, the API's too.
 */
export const WINTER_BOSSES: readonly EnemyId[] = WINTER_BOSS_IDS
