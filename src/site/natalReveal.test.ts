import { afterEach, describe, expect, it, vi } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { previousDay } from '../game/day'

/** The site as a build on `day` (noon in Brasília) would render it: its modules read the clock as they load. */
const siteOn = async (day: string) => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${day}T15:00:00Z`))
  vi.resetModules()
  return (await import('.')).SITE_PAGES
}

/** The secret family's name and its sprites (its move shares its name with a Mega's special the guide already lists, so that one tells nothing). */
const TELLS = ['Iron Bundle', 'pokemon/991/']

describe("the site keeps the Christmas Night's family a secret until its first day", () => {
  const night = CHRISTMAS.phases.night.from

  afterEach(() => {
    vi.useRealTimers()
    vi.resetModules()
  })

  it('opens on 12-22', () => {
    expect(night).toBe('2026-12-22')
  })

  it('names it on no page built the day before: no card, no list, no changelog entry', async () => {
    const pages = await siteOn(previousDay(night))
    expect(pages.some((p) => p.path.includes('iron-bundle'))).toBe(false)
    for (const page of pages) {
      const doc = page.render()
      for (const tell of TELLS) expect(doc.includes(tell), `${page.path}: ${tell}`).toBe(false)
    }
  }, 60_000)

  it('gives it its page and its changelog entry from the first build of that day', async () => {
    const pages = await siteOn(night)
    expect(pages.some((p) => p.path.includes('iron-bundle'))).toBe(true)
    const docs = pages.map((p) => p.render())
    for (const tell of TELLS) expect(docs.some((doc) => doc.includes(tell)), tell).toBe(true)
    expect(docs.some((doc) => doc.includes('Christmas Party'))).toBe(true)
  }, 60_000)
})
