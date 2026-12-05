import { hash2 } from '../engine/rng'

/**
 * Natal 2026's weather over the Poké Realm's town: what falls from the sky
 * while the winter is up, a pure function of the clock (so of the Brasília
 * day and hour), the same for everyone in a city whatever their device says.
 * Time runs in spells of `WEATHER.spell` minutes, each with its sky drawn from
 * a hash of its number; a spell eases in from the one before over
 * `WEATHER.ease` seconds, so the snow thickens and the wind turns instead of
 * snapping. Looks only (`render/realmNatalSky.ts` draws it): nothing here pays,
 * and the Hora do Realm's Nevasca still blows over whatever sky is up.
 */

/** A spell's sky: nothing falling, a fine snow, or a heavy one driven by the wind. */
export type WinterSky = 'clear' | 'fine' | 'heavy'

export const WEATHER = {
  /** How long a spell lasts (min). */
  spell: 20,
  /** How long a spell takes to ease in from the one before (s). */
  ease: 90,
  /** Each sky's share of the spells. */
  odds: { fine: 0.5, heavy: 0.22, clear: 0.28 },
  /** How thick each sky's snow falls (1: the town's usual snow) and how hard its wind can blow (0 to 1). */
  fall: { clear: 0, fine: 1, heavy: 2.4 },
  wind: { clear: 0.15, fine: 0.4, heavy: 1 },
} as const

const SEED = 2512
const SPELL_MS = WEATHER.spell * 60_000

/** The spell `at` (ms since the epoch) falls in. */
export const spellOf = (at: number) => Math.floor(at / SPELL_MS)

/** A spell's sky. Two heavy spells never follow each other: the second one falls fine. */
export const skyOf = (spell: number): WinterSky => {
  const draw = (n: number): WinterSky => {
    const r = hash2(n, 1, SEED)
    return r < WEATHER.odds.heavy ? 'heavy' : r < WEATHER.odds.heavy + WEATHER.odds.clear ? 'clear' : 'fine'
  }
  const sky = draw(spell)
  return sky === 'heavy' && draw(spell - 1) === 'heavy' ? 'fine' : sky
}

/** A spell's wind: which way it blows (negative west) and how hard, 0 to 1 either way. */
const windOf = (spell: number) => {
  const sky = skyOf(spell)
  const way = hash2(spell, 2, SEED) < 0.5 ? -1 : 1
  return way * WEATHER.wind[sky] * (0.6 + 0.4 * hash2(spell, 3, SEED))
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/** The weather at an instant: the spell's sky, how thick the snow falls now and the wind now (both eased in from the spell before). */
export type Weather = { sky: WinterSky; fall: number; wind: number }

/** The weather `at` (ms since the epoch). */
export const weatherAt = (at: number): Weather => {
  const spell = spellOf(at)
  const sky = skyOf(spell)
  const k = smooth(Math.min(1, (at - spell * SPELL_MS) / (WEATHER.ease * 1000)))
  const mix = (now: number, was: number) => was + (now - was) * k
  return { sky, fall: mix(WEATHER.fall[sky], WEATHER.fall[skyOf(spell - 1)]), wind: mix(windOf(spell), windOf(spell - 1)) }
}

/** When the sky next changes after `at` (ms since the epoch), and to what: the dev console's forecast. */
export const nextSky = (at: number): { at: number; sky: WinterSky } => {
  const now = skyOf(spellOf(at))
  for (let n = spellOf(at) + 1; n < spellOf(at) + 200; n++) if (skyOf(n) !== now) return { at: n * SPELL_MS, sky: skyOf(n) }
  return { at, sky: now }
}
