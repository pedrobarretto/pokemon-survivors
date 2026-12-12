import { natalWords } from './words'

/**
 * Natal 2026's skating rink on the Poké Realm's pier (`ui/realmNatalPier.ts`):
 * what the lagoon's spot is called while it's a rink, and what it says.
 */

const pt = {
  /** The lagoon's spot, in the winter. */
  label: 'Pista de patinação',
  /** Its toast: how to skate, and the hut. */
  toast: 'Pise no gelo e patine! Os patins são por conta da Alcremie, e o chocolate quente também.',
}

const en: typeof pt = {
  label: 'Skating rink',
  toast: "Step onto the ice and skate! The skates are on Alcremie, and so is the hot chocolate.",
}

const es: typeof pt = {
  label: 'Pista de patinaje',
  toast: '¡Pisa el hielo y patina! Los patines van por cuenta de Alcremie, y el chocolate caliente también.',
}

const fr: typeof pt = {
  label: 'Patinoire',
  toast: 'Montez sur la glace et patinez ! Les patins sont offerts par Alcremie, le chocolat chaud aussi.',
}

const zh: typeof pt = {
  label: '溜冰場',
  toast: '踏上冰面就能溜冰！冰鞋由 Alcremie 免費出借，熱可可也是。',
}

export const rinkWords = natalWords(pt, { en, es, fr, zh })
