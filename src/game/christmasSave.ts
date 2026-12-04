import { WINTER_BOSSES } from '../data/christmas'
import type { EnemyId } from '../data/enemies'
import { isRecord, wholeNumber } from './parse'

/**
 * The save's side of Natal 2026 (`Save.christmas`), in `HalloweenSave`'s
 * mold: every present earned (what the event's rewards count, so spending
 * never takes one back), the presents spent and the winter bosses hunted, in
 * `WINTER_BOSSES` order. Pure; shared with the API, which parses and merges
 * every push with this code: an API build from before a change here drops
 * what it doesn't know.
 */
export type ChristmasSave = { presents: number; spent: number; hunted: readonly EnemyId[] }

export const NO_CHRISTMAS: ChristmasSave = { presents: 0, spent: 0, hunted: [] }

/** The winter bosses of a list, once each, in `WINTER_BOSSES` order (unknown ids dropped). */
const huntOf = (ids: readonly unknown[]) => WINTER_BOSSES.filter((id) => ids.includes(id))

/** Untrusted data into the save's side; spending never passes what was earned. */
export const parseChristmas = (raw: unknown): ChristmasSave => {
  const r = isRecord(raw) ? raw : {}
  const presents = wholeNumber(r.presents)
  return { presents, spent: wholeNumber(r.spent, presents), hunted: Array.isArray(r.hunted) ? huntOf(r.hunted) : [] }
}

/**
 * Two devices' sides: the larger count of presents earned and the larger
 * spending (presents earned or spent on both sides apart aren't added up,
 * like the candy jar's) and every winter boss either hunted.
 */
export const mergeChristmas = (a: ChristmasSave, b: ChristmasSave): ChristmasSave => ({
  presents: Math.max(a.presents, b.presents),
  spent: Math.max(a.spent, b.spent),
  hunted: huntOf([...a.hunted, ...b.hunted]),
})

/** The presents the save may still spend: what it earned, less what it spent. */
export const presentsLeft = (c: ChristmasSave) => Math.max(0, c.presents - c.spent)

/** Banks `n` presents a run collected into what the save earned (`presents`); the count never goes down, so spending takes none back. */
export const addPresents = <S extends { christmas: ChristmasSave }>(save: S, n: number): S => (n > 0 ? { ...save, christmas: { ...save.christmas, presents: save.christmas.presents + Math.floor(n) } } : save)
