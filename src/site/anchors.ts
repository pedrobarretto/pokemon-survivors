import type { GuideSection } from '../i18n/site/guideSections'

/** A name as it goes in a URL: no accents, no capitals, words joined by hyphens. Empty for a name with no Latin letters. */
export const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace('♀', '-f')
    .replace('♂', '-m')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** A guide section's anchor: its name in the page's language, or its own id where that leaves nothing (Chinese). The game's links use the same. */
export const guideAnchor = (id: GuideSection, name: string) => slugOf(name) || id
