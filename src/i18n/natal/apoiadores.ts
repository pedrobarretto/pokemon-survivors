import { natalWords } from './words'

/**
 * The supporters' Christmas thank-you (`game/christmasSupport.ts`): Snom's
 * gift, the snowflake seal, and the lines that tell who doesn't support yet
 * how it's earned (Patreon only). `until` comes already written for the
 * language (`formatDay`); `seal` is false once the event ended and only Snom
 * still goes out.
 */
const pt = {
  /** Why Snom came (the gift box). */
  gift: 'Por apoiar o jogo neste Natal ♥',
  /** The seal's name, by a supporter's name. */
  seal: 'Floco de neve: apoiou o jogo no Natal de 2026',
  /** The Hall's perk tile, for who doesn't support yet. */
  perk: 'Snom de Natal',
  perkTitle: (seal: boolean, until: string) =>
    seal
      ? `Só pelo Patreon: quem apoia até ${until} ganha no Natal o Snom, um companheiro que deixa neve por onde passa (shiny no Gold), e o selo de floco de neve, para sempre.`
      : `Só pelo Patreon: quem apoia até ${until} ganha o Snom, um companheiro que deixa neve por onde passa (shiny no Gold).`,
  /** One line on the Patreon card and the lobby's ask. */
  line: (seal: boolean, until: string) =>
    seal ? `Natal: apoie pelo Patreon até ${until} e ganhe o companheiro Snom e o selo de floco de neve.` : `Natal: apoie pelo Patreon até ${until} e ganhe o companheiro Snom.`,
}

export const supportWords = natalWords(pt, {
  en: {
    gift: 'For supporting the game this Christmas ♥',
    seal: 'Snowflake: supported the game at Christmas 2026',
    perk: 'Christmas Snom',
    perkTitle: (seal, until) =>
      seal
        ? `Patreon only: support by ${until} and Christmas brings you Snom, a companion that leaves snow wherever it walks (shiny at Gold), and the snowflake seal, for good.`
        : `Patreon only: support by ${until} and you get Snom, a companion that leaves snow wherever it walks (shiny at Gold).`,
    line: (seal, until) =>
      seal ? `Christmas: support on Patreon by ${until} and get Snom as a companion and the snowflake seal.` : `Christmas: support on Patreon by ${until} and get Snom as a companion.`,
  },
  es: {
    gift: 'Por apoyar el juego esta Navidad ♥',
    seal: 'Copo de nieve: apoyó el juego en la Navidad de 2026',
    perk: 'Snom de Navidad',
    perkTitle: (seal, until) =>
      seal
        ? `Solo por Patreon: quien apoya hasta el ${until} recibe en Navidad a Snom, un compañero que deja nieve por donde pasa (shiny en Gold), y el sello de copo de nieve, para siempre.`
        : `Solo por Patreon: quien apoya hasta el ${until} recibe a Snom, un compañero que deja nieve por donde pasa (shiny en Gold).`,
    line: (seal, until) =>
      seal ? `Navidad: apoya por Patreon hasta el ${until} y recibe al compañero Snom y el sello de copo de nieve.` : `Navidad: apoya por Patreon hasta el ${until} y recibe al compañero Snom.`,
  },
  fr: {
    gift: 'Pour ton soutien au jeu ce Noël ♥',
    seal: 'Flocon de neige : a soutenu le jeu à Noël 2026',
    perk: 'Snom de Noël',
    perkTitle: (seal, until) =>
      seal
        ? `Sur Patreon uniquement : soutiens le jeu avant le ${until} et Noël t'apporte Snom, un compagnon qui laisse de la neige sur son passage (shiny en Gold), et le sceau flocon de neige, pour toujours.`
        : `Sur Patreon uniquement : soutiens le jeu avant le ${until} et reçois Snom, un compagnon qui laisse de la neige sur son passage (shiny en Gold).`,
    line: (seal, until) =>
      seal ? `Noël : soutiens le jeu sur Patreon avant le ${until} et reçois le compagnon Snom et le sceau flocon de neige.` : `Noël : soutiens le jeu sur Patreon avant le ${until} et reçois le compagnon Snom.`,
  },
  zh: {
    gift: '感謝你在這個聖誕節贊助遊戲 ♥',
    seal: '雪花：在 2026 聖誕節贊助了遊戲',
    perk: '聖誕 Snom',
    perkTitle: (seal, until) =>
      seal
        ? `僅限 Patreon：在 ${until} 前贊助，聖誕節就會收到同伴 Snom，牠走過的地方會留下雪花（Gold 可帶異色），還有永久的雪花徽章。`
        : `僅限 Patreon：在 ${until} 前贊助，就會收到同伴 Snom，牠走過的地方會留下雪花（Gold 可帶異色）。`,
    line: (seal, until) => (seal ? `聖誕節：在 ${until} 前透過 Patreon 贊助，即可獲得同伴 Snom 和雪花徽章。` : `聖誕節：在 ${until} 前透過 Patreon 贊助，即可獲得同伴 Snom。`),
  },
})
