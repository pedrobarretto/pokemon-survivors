import { afterEach, describe, expect, it, vi } from 'vitest'

/** The site as a build on `day` (noon in Brasília) would render it: its modules read the clock as they load. */
const siteOn = async (day: string) => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${day}T15:00:00Z`))
  vi.resetModules()
  return (await import('.')).SITE_PAGES
}

describe("the site keeps Natal's legend a secret until its reveal", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.resetModules()
  })

  it('names Kyurem on no page built before the second week', async () => {
    const pages = await siteOn('2026-12-18')
    expect(pages.some((p) => p.path.includes('kyurem'))).toBe(false)
    for (const page of pages) {
      const doc = page.render()
      // Its name, and its own move's.
      for (const tell of ['Kyurem', 'Ice Burn']) expect(doc.includes(tell), `${page.path}: ${tell}`).toBe(false)
    }
  }, 60_000)

  it('gives it its page, with the event\'s own copy, from the first build of the second week', async () => {
    const pages = await siteOn('2026-12-19')
    const own = pages.filter((p) => p.path.includes('kyurem'))
    expect(own.length).toBeGreaterThan(0)
    const en = own.find((p) => p.path.startsWith('/en/'))?.render() ?? ''
    expect(en).toContain('Christmas 2026 event legend')
    expect(en).toContain('Ice Cathedral')
    expect(en).not.toContain('Halloween')
  }, 60_000)
})
