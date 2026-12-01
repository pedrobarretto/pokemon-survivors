import { cjk } from '../i18n'

/**
 * The UI's faces, each with the text whose subsets it needs: Latin, and the ₽ (latin-ext) that Jersey's range
 * claims and VT323 draws. With `font-display: swap` a face only loads once text on screen asks for it, so every
 * screen's first text was drawn in the `monospace` fallback and swapped a beat later (a flash and a jump, worst on
 * Android, WAV-25), on every visit, the HTTP cache too. Chinese adds Cubic 11.
 */
const faces = () => [
  ['Jersey 10', 'Aa₽'],
  ['Jersey 15', 'Aa₽'],
  ['VT323', 'Aa₽↑↓'],
  ...(cjk() ? [['Cubic 11', '寶可夢']] : []),
] as const

/** The longest the UI waits for its faces (the block period browsers give `font-display: block`): past it, text shows in the fallback and swaps as before. */
export const FONT_WAIT_MS = 3000

/**
 * Loads the UI's faces now and keeps `#ui` hidden (`:root.fonts-wait`) until they're in, at most `FONT_WAIT_MS`, so
 * its text shows in its own font from the first frame. The game's canvas draws meanwhile; nothing waits on it.
 */
export const holdTextForFonts = () => {
  const fonts = document.fonts as FontFaceSet | undefined
  if (!fonts?.load) return
  const root = document.documentElement
  root.classList.add('fonts-wait')
  const show = () => root.classList.remove('fonts-wait')
  setTimeout(show, FONT_WAIT_MS)
  Promise.all(faces().map(([family, text]) => fonts.load(`16px "${family}"`, text))).then(show, show)
}
