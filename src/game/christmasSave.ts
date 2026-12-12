import { WINTER_BOSSES } from '../data/christmas'
import type { EnemyId } from '../data/enemies'
import { isDayKey, type DayKey } from './day'
import { isRecord, wholeNumber } from './parse'

/**
 * The save's side of Natal 2026 (`Save.christmas`), in `HalloweenSave`'s
 * mold: every present earned (what the event's rewards count, so spending
 * never takes one back), the presents spent and the winter bosses hunted, in
 * `WINTER_BOSSES` order (`hunted`, and `huntedNightmare` for the hunt's
 * second lap: the ones beaten in a Nightmare run); what the save took on a day from the counters that
 * have a daily stock (`trade`: Delibird's stall and the Kecleon Shop's
 * Christmas cards) and the event's missions (`missions`,
 * `game/christmasMissions.ts`). Pure; shared with the API, which parses and
 * merges every push with this code: an API build from before a change here
 * drops what it doesn't know.
 */
export type ChristmasSave = { presents: number; spent: number; hunted: readonly EnemyId[]; huntedNightmare: readonly EnemyId[]; trade: ChristmasTrade; missions: ChristmasBoards }

/** What the save took on Brasília `day` ('' never) from the stocks that turn over each day, by key (an older day's counts start over). */
export type ChristmasTrade = { day: DayKey | ''; bought: Readonly<Record<string, number>> }

/** Progress per mission id for one period of the event's missions; `key` says which day or stretch it belongs to (`game/missions.ts`'s board). */
export type ChristmasBoard = { key: string; progress: Readonly<Record<string, number>> }

export type ChristmasBoards = { daily: ChristmasBoard; weekly: ChristmasBoard }

const NO_TRADE: ChristmasTrade = { day: '', bought: {} }
const NO_BOARD: ChristmasBoard = { key: '', progress: {} }

export const NO_CHRISTMAS: ChristmasSave = { presents: 0, spent: 0, hunted: [], huntedNightmare: [], trade: NO_TRADE, missions: { daily: NO_BOARD, weekly: NO_BOARD } }

/** The winter bosses of a list, once each, in `WINTER_BOSSES` order (unknown ids dropped). */
const huntOf = (ids: readonly unknown[]) => WINTER_BOSSES.filter((id) => ids.includes(id))

/** The most keys a counter record keeps, and what a key looks like: a save can't grow without bound from made-up ones. */
const MAX_KEYS = 24
const COUNTER_KEY = /^[A-Za-z0-9:]{1,48}$/

/** Whole counts by key from untrusted data: well-formed keys only, zeros dropped. */
const parseCounts = (raw: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries(isRecord(raw) ? raw : {})
      .flatMap(([key, v]): [string, number][] => (COUNTER_KEY.test(key) && wholeNumber(v) > 0 ? [[key, wholeNumber(v)]] : []))
      .slice(0, MAX_KEYS),
  )

/** Each key at the larger count of the two. */
const mergeCounts = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>) => {
  const out: Record<string, number> = { ...a }
  for (const [key, n] of Object.entries(b)) out[key] = Math.max(out[key] ?? 0, n)
  return out
}

const parseTrade = (raw: unknown): ChristmasTrade => (isRecord(raw) && isDayKey(raw.day) ? { day: raw.day, bought: parseCounts(raw.bought) } : NO_TRADE)

const parseBoard = (raw: unknown): ChristmasBoard => (isRecord(raw) && typeof raw.key === 'string' && raw.key.length <= 16 ? { key: raw.key, progress: parseCounts(raw.progress) } : NO_BOARD)

/** Untrusted data into the save's side; spending never passes what was earned. */
export const parseChristmas = (raw: unknown): ChristmasSave => {
  const r = isRecord(raw) ? raw : {}
  const presents = wholeNumber(r.presents)
  const missions = isRecord(r.missions) ? r.missions : {}
  return {
    presents,
    spent: wholeNumber(r.spent, presents),
    hunted: Array.isArray(r.hunted) ? huntOf(r.hunted) : [],
    // A save from before the second lap has none: it reads as empty.
    huntedNightmare: Array.isArray(r.huntedNightmare) ? huntOf(r.huntedNightmare) : [],
    trade: parseTrade(r.trade),
    missions: { daily: parseBoard(missions.daily), weekly: parseBoard(missions.weekly) },
  }
}

/** Two boards of a period: the most recent day (or stretch) wins; on the same one each mission keeps the most progress (it was paid where it was completed, so merging pays nothing). */
const mergeBoard = (a: ChristmasBoard, b: ChristmasBoard): ChristmasBoard => (a.key !== b.key ? (a.key > b.key ? a : b) : { key: a.key, progress: mergeCounts(a.progress, b.progress) })

/**
 * Two devices' sides: the larger count of presents earned and the larger
 * spending (presents earned or spent on both sides apart aren't added up,
 * like the candy jar's) and every winter boss either hunted, lap by lap; the day's
 * counters of the later day, each at its larger count on the same day; the
 * missions board by board (`mergeBoard`).
 */
export const mergeChristmas = (a: ChristmasSave, b: ChristmasSave): ChristmasSave => ({
  presents: Math.max(a.presents, b.presents),
  spent: Math.max(a.spent, b.spent),
  hunted: huntOf([...a.hunted, ...b.hunted]),
  huntedNightmare: huntOf([...a.huntedNightmare, ...b.huntedNightmare]),
  trade: a.trade.day !== b.trade.day ? (a.trade.day > b.trade.day ? a.trade : b.trade) : { day: a.trade.day, bought: mergeCounts(a.trade.bought, b.trade.bought) },
  missions: { daily: mergeBoard(a.missions.daily, b.missions.daily), weekly: mergeBoard(a.missions.weekly, b.missions.weekly) },
})

/** The presents the save may still spend: what it earned, less what it spent. */
export const presentsLeft = (c: ChristmasSave) => Math.max(0, c.presents - c.spent)

/** Banks `n` presents a run collected into what the save earned (`presents`); the count never goes down, so spending takes none back. */
export const addPresents = <S extends { christmas: ChristmasSave }>(save: S, n: number): S => (n > 0 ? { ...save, christmas: { ...save.christmas, presents: save.christmas.presents + Math.floor(n) } } : save)

/** Spends `n` presents (the caller checked `presentsLeft`); the count earned keeps every one for the event's rewards. */
export const spendPresents = <S extends { christmas: ChristmasSave }>(save: S, n: number): S => ({ ...save, christmas: { ...save.christmas, spent: save.christmas.spent + Math.max(0, Math.floor(n)) } })

/** How many of `key` the save took on `day` (`ChristmasTrade`): an older day's counts are gone. */
export const tradedOn = (c: ChristmasSave, key: string, day: DayKey) => (c.trade.day === day ? (c.trade.bought[key] ?? 0) : 0)

/** Counts one more of `key` taken on `day`, starting the day's counts over when it's a new one. */
export const countTrade = <S extends { christmas: ChristmasSave }>(save: S, key: string, day: DayKey): S => {
  const bought = save.christmas.trade.day === day ? save.christmas.trade.bought : {}
  return { ...save, christmas: { ...save.christmas, trade: { day, bought: { ...bought, [key]: (bought[key] ?? 0) + 1 } } } }
}
