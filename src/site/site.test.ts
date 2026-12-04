import { describe, expect, it } from 'vitest'
import { CHANGELOG } from './changelog'
import { SITE_PAGES, sitemap } from '.'
import { LOCALE_IDS } from '../i18n'
import { absolute, HREFLANG, ROUTE_IDS, ROUTES } from './routes'
import { dexPages, siteLegends } from './pokedex'
import { legendFestival } from '../data/legends'

describe('site pages', () => {
  it('render with their own canonical and hreflang links to every language', () => {
    for (const page of SITE_PAGES) {
      const doc = page.render()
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

  it('date the changelog in the sitemap with its newest update', () => {
    expect(sitemap()).toContain(`<loc>${absolute(ROUTES.changelog.en)}</loc>\n    <lastmod>${CHANGELOG[0]?.date}</lastmod>`)
  })

  it('give every playable family and every legend a page of its own (the festival ones once revealed), under its own path', () => {
    const pages = dexPages()
    // A secret event legend (Kyurem) has no page before its reveal: the legends the site names today (`siteLegends`).
    expect(pages.filter((p) => p.kind === 'legend')).toHaveLength(siteLegends().filter((id) => !legendFestival(id)).length)
    expect(new Set(pages.map((p) => p.slug)).size).toBe(pages.length)
    for (const p of pages) expect(p.entries.length, p.slug).toBeGreaterThan(0)
  })
})

describe('changelog', () => {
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
