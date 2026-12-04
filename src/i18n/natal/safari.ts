import { natalWords } from './words'

/**
 * The Safári de Natal's words (`realm/games/safari.ts`): the notice board's
 * section for the winter families visiting every habitat on Natal's days.
 * Habitat names come from the Safari's own words.
 */
const pt = {
  /** The board's heading over the winter visitors. */
  visitors: 'Visitantes de Natal',
  /** Under it: until when they're everywhere (`until`, a day and month) and where they stay after (`home`, the cove's name). */
  note: (until: string, home: string) => `Em todos os habitats até ${until}. Depois, só na ${home}.`,
}

export const safariNatalWords = natalWords(pt, {
  en: {
    visitors: 'Christmas visitors',
    note: (until, home) => `In every habitat until ${until}. After that, only in the ${home}.`,
  },
  es: {
    visitors: 'Visitantes de Navidad',
    note: (until, home) => `En todos los hábitats hasta el ${until}. Después, solo en la ${home}.`,
  },
  fr: {
    visitors: 'Visiteurs de Noël',
    note: (until, home) => `Dans tous les habitats jusqu’au ${until}. Ensuite, seulement dans la ${home}.`,
  },
  zh: {
    visitors: '聖誕訪客',
    note: (until, home) => `${until}前會出現在所有棲息地，之後只住在${home}。`,
  },
})
