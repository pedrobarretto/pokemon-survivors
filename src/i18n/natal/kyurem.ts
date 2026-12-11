import { natalWords } from './words'

/**
 * What the shell says of Kyurem, Natal's event legend, outside the language
 * tables (those are `i18n/kyurem.ts`): its badge on the partner select and
 * its locked card, during the event's second week (`live`) and once it's over
 * (`gone`). Before the second week nothing reads this: `legendShown` keeps it
 * off the screen, so there's no line for "coming soon".
 */
const pt = {
  badge: 'Natal 2026',
  /** Where it's caught, on its locked card. */
  where: 'Só no _Natal_: vença-o na _Catedral de Gelo_, a fenda que a nevasca abre.',
  soon: (from: string, to: string) => `Chega com a segunda semana do _Natal_, de ${from} a ${to}.`,
  live: (to: string) => `Só até ${to}: depois o frio antigo volta a dormir.`,
  gone: 'Voltou a dormir sob o gelo com o fim do Natal. Quem o capturou segue jogando com ele.',
}

const en: typeof pt = {
  badge: 'Christmas 2026',
  where: 'Only at _Christmas_: beat it in the _Ice Cathedral_, the rift the blizzard opens.',
  soon: (from, to) => `Comes with the second week of _Christmas_, ${from} to ${to}.`,
  live: (to) => `Only until ${to}: then the old cold goes back to sleep.`,
  gone: 'It went back to sleep under the ice when Christmas ended. Whoever caught it keeps playing with it.',
}

const es: typeof pt = {
  badge: 'Navidad 2026',
  where: 'Solo en _Navidad_: véncelo en la _Catedral de Hielo_, la grieta que abre la ventisca.',
  soon: (from, to) => `Llega con la segunda semana de la _Navidad_, del ${from} al ${to}.`,
  live: (to) => `Solo hasta el ${to}: después el frío antiguo vuelve a dormir.`,
  gone: 'Volvió a dormir bajo el hielo cuando terminó la Navidad. Quien lo capturó sigue jugando con él.',
}

const fr: typeof pt = {
  badge: 'Noël 2026',
  where: 'Seulement à _Noël_ : bats-le dans la _Cathédrale de Glace_, la faille que le blizzard ouvre.',
  soon: (from, to) => `Arrive avec la deuxième semaine de _Noël_, du ${from} au ${to}.`,
  live: (to) => `Seulement jusqu’au ${to} : ensuite le froid ancien se rendort.`,
  gone: 'Il s’est rendormi sous la glace à la fin de Noël. Ceux qui l’ont capturé continuent de jouer avec lui.',
}

const zh: typeof pt = {
  badge: '2026 聖誕節',
  where: '只在_聖誕節_：在暴風雪開啟的裂縫_冰之大教堂_裡打敗它。',
  soon: (from, to) => `隨_聖誕節_第二週到來，${from} 至 ${to}。`,
  live: (to) => `只到 ${to}：之後遠古的嚴寒會再次沉睡。`,
  gone: '聖誕節結束後，它回到冰下沉睡了。已經捕獲它的人可以繼續使用它。',
}

export const kyuremWords = natalWords(pt, { en, es, fr, zh })
