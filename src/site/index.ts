import { TIER_SNAPSHOT } from '../data/tierRuns'
import { DEX_REGIONS } from '../data/nationalDex'
import { LOCALE_IDS, type Locale } from '../i18n'
import { brasiliaDay } from '../game/day'
import { updatesBy } from './changelog'
import { alternativesPage } from './pages/alternatives'
import { changelogPage } from './pages/changelog'
import { comparePage } from './pages/compare'
import { creatorsPage } from './pages/creators'
import { dexPage } from './pages/dexPage'
import { guidePage } from './pages/guide'
import { legalPage } from './pages/legal'
import { notFoundPage } from './pages/notFound'
import { pokedexPage, regionPage } from './pages/pokedex'
import { supportPage } from './pages/support'
import { tierListPage } from './pages/tierList'
import { dexPages } from './pokedex'
import { hansGamePage } from './hansPage'
import { dexPaths, dexRegionPaths, PAGE_IDS, ROUTE_IDS, ROUTES, sitemap as routesSitemap, type PageId, type Paths, type RouteId } from './routes'

export { SITE_ASSETS } from './layout'

const RENDER: Record<PageId, (locale: Locale) => string> = {
  pokedex: pokedexPage,
  tierList: tierListPage,
  guide: guidePage,
  changelog: changelogPage,
  legal: legalPage,
  support: supportPage,
  creators: creatorsPage,
  compare: comparePage,
  alternatives: alternativesPage,
}

export type SitePage = {
  /** URL path, e.g. `/en/guide/`. */
  path: string
  /** The same page's path in every language (its hreflang alternates). */
  paths: Paths
  /** Output file relative to the project root, e.g. `en/guide/index.html`. */
  file: string
  render: () => string
}

const pagesOf = (paths: Paths, render: (locale: Locale) => string): SitePage[] =>
  LOCALE_IDS.map((locale) => ({ path: paths[locale], paths, file: `${paths[locale].slice(1)}index.html`, render: () => render(locale) }))

/**
 * Every static page in every language: the routes, the Pokédex's regions, then one page per playable
 * Pokémon (`dexPages`). `vite.config.ts` renders them at build time (and on
 * request in dev), so the HTML ships complete, without client JS.
 */
export const SITE_PAGES: readonly SitePage[] = [
  ...PAGE_IDS.flatMap((id) => pagesOf(ROUTES[id], RENDER[id])),
  ...DEX_REGIONS.flatMap((region) => pagesOf(dexRegionPaths(region), (locale) => regionPage(region, locale))),
  ...dexPages().flatMap((page) => pagesOf(dexPaths(page.slug), (locale) => dexPage(page, locale))),
]

/**
 * The Simplified Chinese game page (`/zh-cn/`): the Traditional one's HTML (`read`, `zh-tw/index.html`) converted
 * (`hansPage.ts`), so the two never drift. Not in `SITE_PAGES`: like the other game pages, `play` lists it.
 */
export const hansPlayPage = (read: () => string) => ({ path: ROUTES.play.zhHans, file: 'zh-cn/index.html', render: () => hansGamePage(read()) })

/**
 * The 404 page: `404.html` at the root, which the site's Worker serves (status 404) for any
 * path that doesn't exist. Not a route: no hreflang, not in the sitemap, never indexed.
 */
export const NOT_FOUND_PAGE = { path: '/404.html', file: '404.html', render: notFoundPage } as const

/**
 * `<lastmod>` of the routes whose last change we know: the game and the changelog
 * change with each update, the tier list with its snapshot. Every other page goes
 * without one, since a date that moves when the page didn't teaches Google to ignore them all.
 */
const lastmod = (day: string): Partial<Record<RouteId, string>> => {
  const newest = updatesBy(day)[0]?.date
  return { play: newest, changelog: newest, tierList: TIER_SNAPSHOT.date }
}

/** sitemap.xml: every route, every region's Pokédex and every Pokémon page, as of `day` (the build's: an update dated ahead dates nothing yet). */
export const sitemap = (day = brasiliaDay(new Date())) => {
  const dates = lastmod(day)
  return routesSitemap([
    ...ROUTE_IDS.map((id) => ({ paths: ROUTES[id], lastmod: dates[id] })),
    ...DEX_REGIONS.map((r) => ({ paths: dexRegionPaths(r) })),
    ...dexPages().map((p) => ({ paths: dexPaths(p.slug) })),
  ])
}
