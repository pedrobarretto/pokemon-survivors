import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import artists from '../data/spriteArtists.generated.json'
import { LOCALE_IDS, setLocale } from '../i18n'
import { labWords } from '../i18n/lab'
import { GUIDE_SECTIONS } from '../i18n/site/guideSections'
import { SITE_PAGES } from '../site'
import { guidePage } from '../site/pages/guide'
import { CREDITS_URL, SPRITE_LICENSE } from '../site/routes'
import { LAB_SECTIONS, labLinks, LIBRARY_SECTIONS, sectionName, sectionUrl } from './labLinks'
import { openPage } from './openPage'

beforeEach(() => {
  vi.stubGlobal('document', { documentElement: { lang: '' } })
})
afterEach(async () => {
  await setLocale('pt')
  vi.unstubAllGlobals()
})

const FILES: Record<string, string> = import.meta.glob('/CREDITS.md', { query: '?raw', import: 'default', eager: true })
const CREDITS_MD = FILES['/CREDITS.md']!

const ALL_SECTIONS = [...LAB_SECTIONS, ...LIBRARY_SECTIONS]

/** Every text a table of words holds, by where it is; a word that takes a value is asked with one. */
const texts = (words: object, at = ''): [string, string][] =>
  Object.entries(words).flatMap(([key, v]): [string, string][] => (typeof v === 'string' ? [[at + key, v]] : typeof v === 'function' ? [[at + key, v('7')]] : texts(v, `${at}${key}.`)))

describe('the Laboratório’s links', () => {
  it('lead to a page of the site in the language on show', async () => {
    for (const locale of LOCALE_IDS) {
      await setLocale(locale)
      const { sitePokedex, tierList, guide, news, legal } = labLinks()
      const pages = { pokedex: sitePokedex, tierList, guide, changelog: news, legal }
      for (const [id, path] of Object.entries(pages)) {
        const page = SITE_PAGES.find((p) => p.path === path)
        expect(page, `${locale} ${id}: ${path}`).toBeDefined()
        expect(page!.paths[locale], `${locale} ${id}`).toBe(path)
      }
    }
  })

  it('open the guide on a section it has, under the name it has there', async () => {
    for (const locale of LOCALE_IDS) {
      await setLocale(locale)
      const page = guidePage(locale)
      const anchors = ALL_SECTIONS.map((id) => sectionUrl(id).split('#')[1]!)
      expect(new Set(anchors).size, locale).toBe(ALL_SECTIONS.length)
      ALL_SECTIONS.forEach((id, i) => {
        expect(anchors[i], `${locale} ${id}`).not.toBe('')
        expect(page, `${locale} ${id}`).toContain(`<section class="box doc-section" id="${anchors[i]}"`)
        expect(page, `${locale} ${id}`).toContain(`<a href="#${anchors[i]}">${sectionName(id).replaceAll('&', '&amp;')}</a>`)
      })
    }
  }, 30_000)

  it('cover the whole guide, each section on one shelf', () => {
    expect([...ALL_SECTIONS].sort()).toEqual(Object.keys(GUIDE_SECTIONS.pt).sort())
  })

  it('credit the artists at the addresses the site already publishes', () => {
    const { spriteCollab, license, credits } = labLinks()
    const published = CREDITS_MD
    expect(published).toContain(new URL(spriteCollab).host)
    expect(published).toContain(SPRITE_LICENSE.name)
    expect(license).toBe(SPRITE_LICENSE.url)
    expect(credits).toBe(CREDITS_URL)
  })
})

describe('the Laboratório’s words', () => {
  it('are written in every language of the game, none left as the reference', async () => {
    await setLocale('pt')
    const pt = new Map(texts(labWords()))
    for (const locale of LOCALE_IDS) {
      await setLocale(locale)
      const words = texts(labWords())
      expect(words.map(([key]) => key), locale).toEqual([...pt.keys()])
      for (const [key, text] of words) expect(text.trim(), `${locale} ${key}`).not.toBe('')
      if (locale !== 'pt') for (const key of ['name', 'line', 'says.studio', 'artBy', 'thanks', 'license', 'fullCredits', 'blocked']) expect(new Map(words).get(key), `${locale} ${key}`).not.toBe(pt.get(key))
    }
  })
})

describe('the sprite artists’ names', () => {
  it('are the ones CREDITS.md publishes, with its links, each once', () => {
    const published = CREDITS_MD.replace(/\\(.)/g, '$1')
    expect(new Set(artists.map((a) => a.name)).size).toBe(artists.length)
    for (const a of artists) expect(published, a.name).toContain('url' in a && a.url ? `[${a.name}](${a.url})` : a.name)
  })

  it('leave out nobody CREDITS.md links in its table', () => {
    const names = new Set(artists.map((a) => a.name))
    const rows = CREDITS_MD.split('\n').filter((line) => /^\| \d/.test(line))
    const linked = rows.flatMap((row) => [...row.matchAll(/\[([^\]]+)\]\(https?:/g)].map((m) => m[1]!.replace(/\\(.)/g, '$1')))
    expect(rows.length).toBeGreaterThan(100)
    expect(linked.filter((name) => !names.has(name))).toEqual([])
  })
})

describe('openPage', () => {
  it('opens a new tab that can’t reach the game, never leaving the page', () => {
    const tab = { opener: {} as unknown }
    const open = vi.fn(() => tab)
    vi.stubGlobal('window', { open })
    expect(openPage('/guia/')).toBe(true)
    expect(open).toHaveBeenCalledWith('/guia/', '_blank')
    expect(tab.opener).toBeNull()
  })

  it('says so when the browser refuses the tab', () => {
    vi.stubGlobal('window', { open: () => null })
    expect(openPage('/guia/')).toBe(false)
    vi.stubGlobal('window', {
      open: () => {
        throw new Error('sandboxed')
      },
    })
    expect(openPage('/guia/')).toBe(false)
  })
})
