import { natalWords } from './words'

/**
 * The decoration's words (`ui/natalLobby.ts`): the lobby's Natal card once
 * the event is open, the present at the door and Delibird at the sleigh
 * stop. Nothing here names what the second week or the Christmas Night
 * bring: they stay hidden until their day.
 */
const pt = {
  card: {
    /** The card's line with nothing else to say: the days left, today included. */
    daysLeft: (days: number) => (days === 1 ? 'Último dia do evento' : `Faltam ${days} dias`),
    /** The card's line while today's present waits at the chalet. */
    gift: 'Tem presente!',
    /** The card's line on the Christmas Night (22 to 25/12: the Festa de Natal, its name to players). */
    night: 'Festa de Natal!',
    /** The card's line in the days after the event. */
    grace: 'Últimos dias do chalé',
    /** The community goal under the card's line: the tree's stage out of its stages. */
    goal: (stage: number, of: number) => `Árvore da comunidade: etapa ${stage} de ${of}`,
    /** The dot on the card and on the present, for screen readers. */
    waiting: 'presente para abrir',
  },
  present: {
    /** The tag on the present at the door: who it's for. */
    to: (name: string) => `Para ${name}`,
    /** The tag for a guest, who has no name yet. */
    you: 'Para você',
    label: 'Presente do Delibird: ir ao Chalé do Delibird',
  },
  sleigh: {
    place: 'Parada do trenó',
    /** Delibird's lines the first time the partner gets to the stop. */
    first: ['Deli-deli! Esta é a Parada do trenó!', 'O meu chalé fica no Poké Realm. É só subir que eu levo você até lá.', 'Segure firme: os Stantler correm!'],
    /** One of these on every later visit. */
    hello: ['Deli! Próxima parada: o Chalé do Delibird!', 'Todos a bordo! O chalé está esperando.', 'Deli-deli! Vamos ao chalé?'],
  },
}

export const decorWords = natalWords(pt, {
  en: {
    card: {
      daysLeft: (days) => (days === 1 ? 'Last day of the event' : `${days} days left`),
      gift: 'A present to open!',
      night: 'Christmas Party!',
      grace: "The chalet's last days",
      goal: (stage, of) => `Community tree: stage ${stage} of ${of}`,
      waiting: 'present to open',
    },
    present: {
      to: (name) => `For ${name}`,
      you: 'For you',
      label: "Delibird's present: go to Delibird's Chalet",
    },
    sleigh: {
      place: 'Sleigh Stop',
      first: ['Deli-deli! This is the Sleigh Stop!', "My chalet is in the Poké Realm. Hop on and I'll take you there.", 'Hold on tight: the Stantler run fast!'],
      hello: ["Deli! Next stop: Delibird's Chalet!", 'All aboard! The chalet is waiting.', 'Deli-deli! Off to the chalet?'],
    },
  },
  es: {
    card: {
      daysLeft: (days) => (days === 1 ? 'Último día del evento' : `Faltan ${days} días`),
      gift: '¡Hay un regalo!',
      night: '¡Fiesta de Navidad!',
      grace: 'Últimos días del chalet',
      goal: (stage, of) => `Árbol de la comunidad: etapa ${stage} de ${of}`,
      waiting: 'regalo para abrir',
    },
    present: {
      to: (name) => `Para ${name}`,
      you: 'Para ti',
      label: 'Regalo de Delibird: ir al Chalet de Delibird',
    },
    sleigh: {
      place: 'Parada del trineo',
      first: ['¡Deli-deli! ¡Esta es la Parada del trineo!', 'Mi chalet está en el Poké Realm. Sube y te llevo hasta allá.', '¡Agárrate fuerte: los Stantler corren!'],
      hello: ['¡Deli! Próxima parada: ¡el Chalet de Delibird!', '¡Todos a bordo! El chalet está esperando.', '¡Deli-deli! ¿Vamos al chalet?'],
    },
  },
  fr: {
    card: {
      daysLeft: (days) => (days === 1 ? "Dernier jour de l'événement" : `Encore ${days} jours`),
      gift: 'Cadeau du jour !',
      night: 'Fête de Noël !',
      grace: 'Derniers jours du chalet',
      goal: (stage, of) => `Sapin de la communauté : étape ${stage} sur ${of}`,
      waiting: 'cadeau à ouvrir',
    },
    present: {
      to: (name) => `Pour ${name}`,
      you: 'Pour vous',
      label: 'Cadeau de Delibird : aller au Chalet de Delibird',
    },
    sleigh: {
      place: 'Arrêt du traîneau',
      first: ["Deli-deli ! Voici l'Arrêt du traîneau !", 'Mon chalet est dans le Poké Realm. Montez, je vous y emmène.', 'Accrochez-vous : les Stantler filent !'],
      hello: ['Deli ! Prochain arrêt : le Chalet de Delibird !', 'En voiture ! Le chalet vous attend.', 'Deli-deli ! On va au chalet ?'],
    },
  },
  zh: {
    card: {
      daysLeft: (days) => (days === 1 ? '活動最後一天' : `還有 ${days} 天`),
      gift: '有禮物等你拆！',
      night: '聖誕派對！',
      grace: '小木屋的最後幾天',
      goal: (stage, of) => `社群聖誕樹：第 ${stage} / ${of} 階段`,
      waiting: '有禮物可拆',
    },
    present: {
      to: (name) => `給 ${name}`,
      you: '給你的',
      label: 'Delibird 的禮物：前往 Delibird 的小木屋',
    },
    sleigh: {
      place: '雪橇站',
      first: ['Deli-deli！這裡是雪橇站！', '我的小木屋在 Poké Realm。上來吧，我載你過去。', '抓緊囉：Stantler 跑得很快！'],
      hello: ['Deli！下一站：Delibird 的小木屋！', '請上車！小木屋在等你。', 'Deli-deli！要去小木屋嗎？'],
    },
  },
})
