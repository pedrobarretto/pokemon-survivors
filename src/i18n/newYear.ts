import { natalWords } from './natal/words'

/** New Year 2027's words (`ui/newYear.ts`, and its present's note, `ui/gifts.ts`), a table in the five written languages read at render time. */
const pt = {
  /** The greeting with its year: at midnight, for the rest of the day over the lobby, and a run's one line. */
  greet: 'Feliz Ano Novo 2027!',
  /** Under the "2027" the fireworks draw. */
  wish: 'Feliz Ano Novo!',
  /** The note on the present (`game/newYearGift.ts`), in the gift box. */
  gift: 'Feliz 2027! Obrigado por jogar com a gente. Que o ano novo venha cheio de shinies!',
}

type NewYearWords = typeof pt

const en: NewYearWords = {
  greet: 'Happy New Year 2027!',
  wish: 'Happy New Year!',
  gift: 'Happy 2027! Thank you for playing with us. May the new year be full of shinies!',
}
const es: NewYearWords = {
  greet: '¡Feliz Año Nuevo 2027!',
  wish: '¡Feliz Año Nuevo!',
  gift: '¡Feliz 2027! Gracias por jugar con nosotros. ¡Que el año nuevo venga lleno de shinies!',
}
const fr: NewYearWords = {
  greet: 'Bonne année 2027 !',
  wish: 'Bonne année !',
  gift: 'Bonne année 2027 ! Merci de jouer avec nous. Que la nouvelle année soit pleine de shinies !',
}
const zh: NewYearWords = {
  greet: '2027 新年快樂！',
  wish: '新年快樂！',
  gift: '2027 新年快樂！謝謝你和我們一起玩。願新的一年滿滿都是異色寶可夢！',
}

export const newYearWords = natalWords(pt, { en, es, fr, zh })
