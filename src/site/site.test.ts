import { describe, expect, it } from 'vitest'
import { CHANGELOG, updatesBy } from './changelog'
import { changelogPage } from './pages/changelog'
import { SITE_ASSETS, SITE_PAGES, sitemap } from '.'
import { LOCALE_IDS } from '../i18n'
import { absolute, HREFLANG, ROUTE_IDS, ROUTES } from './routes'
import { dexPages, siteLegends, slugOf } from './pokedex'
import { HATCHLING_IDS, PLAYABLE } from '../data/hatchlings'
import { brasiliaDay, previousDay } from '../game/day'
import { familySecret } from '../game/eventFamilies'
import { legendFestival } from '../data/legends'

describe('site pages', () => {
  it('render with their own canonical and hreflang links to every language', () => {
    for (const page of SITE_PAGES) {
      const doc = page.render()
      // All static pages use exactly the one entry Vite builds, and have extensionless routes.
      expect(doc.split(SITE_ASSETS.__html)).toHaveLength(2)
      expect(page.path.slice(0, -1)).not.toMatch(/\.[a-z0-9]+$/i)
      expect(doc).toContain(`<link rel="canonical" href="${absolute(page.path)}" />`)
      for (const l of LOCALE_IDS) expect(doc).toContain(`hreflang="${HREFLANG[l]}" href="${absolute(page.paths[l])}"`)
      expect(doc.match(/<h1>/g)).toHaveLength(1)
    }
    // Renders every page of the site: over a second alone, past 5 s on a busy CI runner.
  }, 30_000)

  it('are all in the sitemap, along with the game pages', () => {
    const xml = sitemap()
    for (const id of ROUTE_IDS) for (const path of Object.values(ROUTES[id])) expect(xml).toContain(`<loc>${absolute(path)}</loc>`)
    for (const page of SITE_PAGES) expect(xml).toContain(`<loc>${absolute(page.path)}</loc>`)
  })

  it('date the changelog in the sitemap with its newest update out by the day of the build', () => {
    const [newest, before] = CHANGELOG
    const dated = (date: string | undefined) => `<loc>${absolute(ROUTES.changelog.en)}</loc>\n    <lastmod>${date}</lastmod>`
    expect(sitemap(newest!.date)).toContain(dated(newest!.date))
    expect(sitemap(previousDay(newest!.date))).toContain(dated(before!.date))
  })

  it('name no secret family before the day it comes out: no page, no list, no sitemap entry, not even its sprites', () => {
    // By the clock, like the build: past the day there is nothing left to hide, and nothing to check.
    const today = brasiliaDay(new Date())
    const secret = HATCHLING_IDS.filter((id) => familySecret(id, today))
    const tells = secret.flatMap((id) => {
      const line = PLAYABLE[id].line
      return [...line.map((stage) => stage.name), ...line.map((stage) => `/${slugOf(stage.name)}/`), ...line.map((stage) => `pokemon/${stage.dex}/`)]
    })
    const xml = sitemap()
    for (const tell of tells) expect(xml).not.toContain(tell)
    for (const page of secret.length > 0 ? SITE_PAGES : []) {
      const doc = page.render()
      for (const tell of tells) expect(doc.includes(tell), `${page.path}: ${tell}`).toBe(false)
    }
  }, 30_000)

  it('give every playable family and every legend a page of its own (the festival ones once revealed), under its own path', () => {
    const pages = dexPages()
    // A secret event legend (Kyurem) has no page before its reveal: the legends the site names today (`siteLegends`).
    expect(pages.filter((p) => p.kind === 'legend')).toHaveLength(siteLegends().filter((id) => !legendFestival(id)).length)
    expect(new Set(pages.map((p) => p.slug)).size).toBe(pages.length)
    for (const p of pages) expect(p.entries.length, p.slug).toBeGreaterThan(0)
  })
})

describe('changelog', () => {
  it('holds an update dated ahead back until its day: the list, the page and its anchor', () => {
    const updates = [{ date: '2026-12-12' }, { date: '2026-12-03' }, { date: '2026-12-01' }].map((u) => ({ ...CHANGELOG[0]!, ...u }))
    expect(updatesBy('2026-12-11', updates).map((u) => u.date)).toEqual(['2026-12-03', '2026-12-01'])
    expect(updatesBy('2026-12-12', updates).map((u) => u.date)).toEqual(['2026-12-12', '2026-12-03', '2026-12-01'])
    expect(updatesBy('2026-11-30', updates)).toEqual([])
    // The page as a build on each day renders it: the newest update's card is there from its own day on.
    const newest = CHANGELOG[0]!
    expect(changelogPage('en', newest.date)).toContain(`id="${newest.date}"`)
    const before = changelogPage('en', previousDay(newest.date))
    expect(before).not.toContain(`id="${newest.date}"`)
    expect(before).not.toContain(newest.title.en)
    expect(before).toContain(`id="${CHANGELOG[1]!.date}"`)
  })

  it('is one update per day, newest first, with ISO dates', () => {
    const dates = CHANGELOG.map((u) => u.date)
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect([...new Set(dates)].sort().reverse()).toEqual(dates)
  })

  it('gives every update 3 to 6 highlights and at least one change', () => {
    for (const u of CHANGELOG) {
      expect(u.highlights.length, u.date).toBeGreaterThanOrEqual(3)
      expect(u.highlights.length, u.date).toBeLessThanOrEqual(6)
      expect(u.changes.length, u.date).toBeGreaterThan(0)
    }
  })
})
