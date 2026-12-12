import { natalWords } from './words'

/**
 * Natal 2026's apology (`game/christmasLate.ts`): the note on the Ovo de Natal
 * every player gets because the event reached the game hours after its day
 * opened. Shown as the gift's reason in the gift box (`ui/gifts.ts`).
 */
const pt = {
  /** Why the egg came (the gift box). */
  gift: 'O Natal chegou algumas horas atrasado, e a culpa foi nossa. Desculpa pela espera! O Delibird deixou um Ovo de Natal para você. Boas festas!',
}

export const lateWords = natalWords(pt, {
  en: {
    gift: 'Christmas showed up a few hours late, and that was our fault. Sorry for the wait! Delibird left you a Christmas Egg. Happy holidays!',
  },
  es: {
    gift: 'La Navidad llegó unas horas tarde, y fue culpa nuestra. ¡Perdón por la espera! Delibird te dejó un Huevo de Navidad. ¡Felices fiestas!',
  },
  fr: {
    gift: 'Noël est arrivé avec quelques heures de retard, et c’est de notre faute. Désolés pour l’attente ! Delibird t’a laissé un Œuf de Noël. Joyeuses fêtes !',
  },
  zh: {
    gift: '聖誕節晚了幾個小時才到，這是我們的錯。抱歉讓你久等了！Delibird為你留下了一顆聖誕蛋。佳節愉快！',
  },
})
