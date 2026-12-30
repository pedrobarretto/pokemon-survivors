import { natalWords } from './natal/words'

/** New Year 2027's words (`ui/newYear.ts`), a table in the five written languages read at render time. */
const pt = {
  /** The greeting with its year: at midnight, for the rest of the day over the lobby, and a run's one line. */
  greet: 'Feliz Ano Novo 2027!',
  /** Under the "2027" the fireworks draw. */
  wish: 'Feliz Ano Novo!',
}

type NewYearWords = typeof pt

const en: NewYearWords = { greet: 'Happy New Year 2027!', wish: 'Happy New Year!' }
const es: NewYearWords = { greet: '¡Feliz Año Nuevo 2027!', wish: '¡Feliz Año Nuevo!' }
const fr: NewYearWords = { greet: 'Bonne année 2027 !', wish: 'Bonne année !' }
const zh: NewYearWords = { greet: '2027 新年快樂！', wish: '新年快樂！' }

export const newYearWords = natalWords(pt, { en, es, fr, zh })
