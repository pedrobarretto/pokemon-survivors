import { SAFARI_HABITAT_IDS, WINTER_VISITORS, poolAt, winterStay } from '../../data/safari'
import { decorSnow } from '../../data/natalDecor'
import { weekStart, type DayKey } from '../../game/day'
import { shareOf } from './safari.rules'

/**
 * Dev (`ps.safari('natal', day)`): where Natal's winter families stand on a
 * Brasília day, how deep the Zone's snow lies and each one's share of an
 * encounter in every habitat by day (no partner), as the board would show it.
 */
export const winterReport = (day: DayKey) => ({
  day,
  stay: winterStay(day),
  snow: decorSnow(day),
  shares: Object.fromEntries(
    SAFARI_HABITAT_IDS.map((habitat) => [
      habitat,
      Object.fromEntries(
        shareOf(poolAt(habitat, 'day', weekStart(day), day), [])
          .filter((e) => (WINTER_VISITORS as readonly string[]).includes(e.family))
          .map((e) => [e.family, `${(e.share * 100).toFixed(1)}% (${e.rarity})`]),
      ),
    ]),
  ),
})
