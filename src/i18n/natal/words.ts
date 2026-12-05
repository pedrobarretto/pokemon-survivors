import { inLanguage, type Written } from '..'

/**
 * Natal 2026's words, a file per front in this folder (`teaser.ts` is the
 * countdown's). A file holds its own table in the five written languages and
 * exports its reader:
 *
 *   export const chaletWords = natalWords(pt, { en, es, fr, zh })
 *
 * `pt` is the reference: its shape is the table's type, and the type checker
 * holds every other language to it key for key (a missing language or key
 * doesn't compile). Simplified Chinese is never written: the reader converts
 * the Traditional (`inLanguage`). Read at render time (`chaletWords().title`),
 * never at module load. No index lists the files and nothing is added to
 * `pt.ts` and its twins, so two fronts never edit the same file.
 */
export const natalWords = <T>(pt: T, others: Readonly<Record<Exclude<Written, 'pt'>, NoInfer<T>>>) => {
  const table = { pt, ...others }
  return () => inLanguage(table)
}
