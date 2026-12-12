import { describe, expect, it } from 'vitest'
import { nextSky, skyOf, spellOf, WEATHER, weatherAt } from './natalWeather'

const SPELL_MS = WEATHER.spell * 60_000
/** Natal 2026's opening, 12/12 at 00:00 in Brasília. */
const OPENING = Date.UTC(2026, 11, 12, 3)
const SPELLS = Array.from({ length: 24 * 3 * 30 }, (_, i) => spellOf(OPENING) + i)

describe("the town's winter weather", () => {
  it('is the same for everyone at the same instant', () => {
    const at = OPENING + 5 * 3_600_000 + 1234
    expect(weatherAt(at)).toEqual(weatherAt(at))
    expect(weatherAt(at).sky).toBe(skyOf(spellOf(at)))
  })

  it('brings every sky about as often as its odds say', () => {
    const count = (sky: string) => SPELLS.filter((n) => skyOf(n) === sky).length / SPELLS.length
    expect(count('clear')).toBeGreaterThan(0.2)
    expect(count('clear')).toBeLessThan(0.36)
    expect(count('heavy')).toBeGreaterThan(0.1)
    expect(count('heavy')).toBeLessThan(0.26)
    expect(count('fine')).toBeGreaterThan(0.45)
  })

  it('never keeps a heavy snow for two spells running', () => {
    for (const n of SPELLS) expect(skyOf(n) === 'heavy' && skyOf(n + 1) === 'heavy').toBe(false)
  })

  it('eases a spell in from the one before, with no jump at the change', () => {
    for (const n of SPELLS.slice(0, 400)) {
      const before = weatherAt(n * SPELL_MS - 1)
      const after = weatherAt(n * SPELL_MS)
      expect(Math.abs(after.fall - before.fall)).toBeLessThan(0.001)
      expect(Math.abs(after.wind - before.wind)).toBeLessThan(0.001)
      const settled = weatherAt(n * SPELL_MS + WEATHER.ease * 1000)
      expect(settled.fall).toBe(WEATHER.fall[skyOf(n)])
    }
  })

  it('snows nothing under a clear sky and never blows harder than a full wind', () => {
    for (const n of SPELLS.slice(0, 400)) {
      const w = weatherAt(n * SPELL_MS + SPELL_MS / 2)
      if (w.sky === 'clear') expect(w.fall).toBe(0)
      expect(Math.abs(w.wind)).toBeLessThanOrEqual(1)
    }
  })

  it('forecasts the next change of sky', () => {
    const next = nextSky(OPENING)
    expect(next.at).toBeGreaterThan(OPENING)
    expect(next.sky).not.toBe(skyOf(spellOf(OPENING)))
    expect(skyOf(spellOf(next.at))).toBe(next.sky)
    expect(skyOf(spellOf(next.at) - 1)).toBe(skyOf(spellOf(OPENING)))
  })
})
