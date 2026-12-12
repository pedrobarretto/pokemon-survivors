import { art, toIconUrl } from './art'

/**
 * Natal 2026's economy's small art, code-authored: the Meia de Natal the
 * Kecleon Shop sells on the event's days (`ui/natalShop.ts`). Pure presentation.
 */

/** A Christmas stocking: 2 the red wool, 5 its light, 3 the fluffy cuff, 4 the cuff in shade, 6 the green heel and toe. */
const STOCKING = [
  '..3333333....',
  '.333333333...',
  '.344444443...',
  '..2222222....',
  '..2522222....',
  '..2522222....',
  '..2522222....',
  '..2222222....',
  '..22222222...',
  '..2222222222.',
  '.662222222266',
  '.662222222666',
  '..66222222266',
  '...22222222..',
]

export const stockingIcon = () => toIconUrl('natal:stocking', () => art(STOCKING, { 2: '#d83a3a', 5: '#f27a6a', 3: '#ffffff', 4: '#c4d6ee', 6: '#2f9a50' }, '#3a1418'))
