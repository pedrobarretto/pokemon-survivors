import { SPRITECOLLAB_URL } from '../data/nationalDex'
import { inLanguage, locale } from '../i18n'
import { GUIDE_SECTIONS, type GuideSection } from '../i18n/site/guideSections'
import { guideAnchor } from '../site/anchors'
import { CREDITS_URL, ROUTES, SPRITE_LICENSE } from '../site/routes'

/**
 * Where the Laboratório's shelves lead (`ui/lab.ts`): the site's pages in the
 * language on show, the guide's sections by their anchors, and the sprite
 * artists' home, license and full credits. Pages are only linked, never copied.
 */

/** The guide's sections on the lab's shelf: how things work. */
export const LAB_SECTIONS = ['levels', 'moveEvolutions', 'types', 'special', 'megas', 'eggs', 'shinies', 'world', 'items', 'traits'] as const satisfies readonly GuideSection[]

/** The guide's sections on the library's shelf: how to play, mode by mode and place by place. */
export const LIBRARY_SECTIONS = ['controls', 'run', 'horde', 'bosses', 'rifts', 'places', 'landmarks', 'mapEvents', 'legends', 'coop', 'realm', 'mart', 'missions', 'settings'] as const satisfies readonly GuideSection[]

/** A guide section's name, as the page itself writes it. */
export const sectionName = (id: GuideSection) => inLanguage(GUIDE_SECTIONS)[id]

/** The guide open on a section. */
export const sectionUrl = (id: GuideSection) => `${ROUTES.guide[locale()]}#${guideAnchor(id, sectionName(id))}`

/** The site's pages and the artists' links, for the language on show. */
export const labLinks = () => {
  const lang = locale()
  return {
    sitePokedex: ROUTES.pokedex[lang],
    tierList: ROUTES.tierList[lang],
    guide: ROUTES.guide[lang],
    news: ROUTES.changelog[lang],
    legal: ROUTES.legal[lang],
    spriteCollab: SPRITECOLLAB_URL,
    license: SPRITE_LICENSE.url,
    credits: CREDITS_URL,
  }
}
