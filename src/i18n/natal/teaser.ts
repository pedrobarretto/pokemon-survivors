import { natalWords } from './words'

/**
 * The countdown's words (`ui/natal.ts`): the lobby's card, the present's tag
 * on the meadow and the preview sheet. No spoilers: snow, Delibird, its
 * chalet, presents and the day, nothing of what the event brings. Dates come
 * in already written for the language (`formatDay`).
 */
const pt = {
  /** The card's title. */
  name: 'Natal',
  /** The card's line while it counts down. */
  countdown: (days: number) => (days === 1 ? 'Falta 1 dia' : `Faltam ${days} dias`),
  /** The whole sentence: the card's label for screen readers and the sheet's line. */
  countdownFull: (days: number) => (days === 1 ? 'Falta 1 dia para o Natal' : `Faltam ${days} dias para o Natal`),
  /** The card's line from the opening day on. */
  open: 'Evento aberto',
  /** The tag on the present beside the lobby's Pokémon. */
  tag: (date: string) => `Abrir em ${date}`,
  present: 'Presente do Delibird',
  sheet: {
    title: 'O Natal vem aí',
    lead: (date: string) => `Delibird já está de sacola cheia. A festa começa em ${date}.`,
    snow: 'A primeira neve já está caindo',
    chalet: 'O Chalé do Delibird está em obras na praça do Poké Realm',
    presents: 'Presentes para abrir',
    openTitle: 'O Natal chegou!',
    openLead: (from: string, to: string) => `O evento vai de ${from} a ${to}.`,
    close: 'Fechar',
  },
  /** The event's video (`ui/natalVideo.ts`): its cover's label in the countdown and once the event is open, and its player. */
  video: {
    teaser: 'Assistir ao teaser',
    trailer: 'Assistir ao trailer',
    channel: 'Canal no YouTube',
    onYoutube: 'Ver no YouTube',
    failed: 'O vídeo não carregou.',
    retry: 'Tentar de novo',
    /** The video's Hoje card, on the open event. */
    cards: { teaser: 'Teaser', trailer: 'Trailer' },
    /** A video that isn't public yet. */
    soon: 'Em breve',
    soonLead: 'O vídeo estreia daqui a pouco. Volte já!',
    close: 'Fechar o vídeo',
  },
}

export const teaserWords = natalWords(pt, {
  en: {
    name: 'Christmas',
    countdown: (days) => (days === 1 ? '1 day to go' : `${days} days to go`),
    countdownFull: (days) => (days === 1 ? '1 day until Christmas' : `${days} days until Christmas`),
    open: 'Event open',
    tag: (date) => `Open on ${date}`,
    present: "Delibird's present",
    sheet: {
      title: 'Christmas is coming',
      lead: (date) => `Delibird's sack is already full. The party starts on ${date}.`,
      snow: 'The first snow is already falling',
      chalet: "Delibird's Chalet is going up on the Poké Realm's plaza",
      presents: 'Presents to open',
      openTitle: 'Christmas is here!',
      openLead: (from, to) => `The event runs from ${from} to ${to}.`,
      close: 'Close',
    },
    video: {
      teaser: 'Watch the teaser',
      trailer: 'Watch the trailer',
      channel: 'YouTube channel',
      onYoutube: 'Watch on YouTube',
      failed: "The video didn't load.",
      retry: 'Try again',
      cards: { teaser: 'Teaser', trailer: 'Trailer' },
      soon: 'Coming soon',
      soonLead: 'The video premieres any moment now. Check back soon!',
      close: 'Close the video',
    },
  },
  es: {
    name: 'Navidad',
    countdown: (days) => (days === 1 ? 'Falta 1 día' : `Faltan ${days} días`),
    countdownFull: (days) => (days === 1 ? 'Falta 1 día para la Navidad' : `Faltan ${days} días para la Navidad`),
    open: 'Evento abierto',
    tag: (date) => `Abrir el ${date}`,
    present: 'Regalo de Delibird',
    sheet: {
      title: 'Se acerca la Navidad',
      lead: (date) => `Delibird ya tiene el saco lleno. La fiesta empieza el ${date}.`,
      snow: 'Ya cae la primera nieve',
      chalet: 'El Chalet de Delibird está en obras en la plaza del Poké Realm',
      presents: 'Regalos para abrir',
      openTitle: '¡Llegó la Navidad!',
      openLead: (from, to) => `El evento va del ${from} al ${to}.`,
      close: 'Cerrar',
    },
    video: {
      teaser: 'Ver el teaser',
      trailer: 'Ver el tráiler',
      channel: 'Canal de YouTube',
      onYoutube: 'Ver en YouTube',
      failed: 'El video no cargó.',
      retry: 'Reintentar',
      cards: { teaser: 'Teaser', trailer: 'Tráiler' },
      soon: 'Muy pronto',
      soonLead: 'El video se estrena en un momento. ¡Vuelve pronto!',
      close: 'Cerrar el video',
    },
  },
  fr: {
    name: 'Noël',
    countdown: (days) => (days === 1 ? 'Plus qu’1 jour' : `Plus que ${days} jours`),
    countdownFull: (days) => (days === 1 ? 'Plus qu’1 jour avant Noël' : `Plus que ${days} jours avant Noël`),
    open: 'Événement ouvert',
    tag: (date) => `À ouvrir le ${date}`,
    present: 'Cadeau de Delibird',
    sheet: {
      title: 'Noël approche',
      lead: (date) => `Le sac de Delibird est déjà plein. La fête commence le ${date}.`,
      snow: 'La première neige tombe déjà',
      chalet: 'Le Chalet de Delibird est en chantier sur la place du Poké Realm',
      presents: 'Des cadeaux à ouvrir',
      openTitle: 'Noël est là !',
      openLead: (from, to) => `L’événement dure du ${from} au ${to}.`,
      close: 'Fermer',
    },
    video: {
      teaser: 'Voir le teaser',
      trailer: 'Voir la bande-annonce',
      channel: 'Chaîne YouTube',
      onYoutube: 'Voir sur YouTube',
      failed: 'La vidéo n’a pas chargé.',
      retry: 'Réessayer',
      cards: { teaser: 'Teaser', trailer: 'Bande-annonce' },
      soon: 'Bientôt',
      soonLead: 'La vidéo arrive d’un instant à l’autre. Reviens vite !',
      close: 'Fermer la vidéo',
    },
  },
  zh: {
    name: '聖誕節',
    countdown: (days) => `還有 ${days} 天`,
    countdownFull: (days) => `距離聖誕節還有 ${days} 天`,
    open: '活動進行中',
    tag: (date) => `${date} 開啟`,
    present: 'Delibird 的禮物',
    sheet: {
      title: '聖誕節快到了',
      lead: (date) => `Delibird 的袋子已經裝滿了。慶典將在 ${date} 開始。`,
      snow: '初雪已經飄下',
      chalet: 'Delibird 的小木屋正在 Poké Realm 廣場施工',
      presents: '等你拆開的禮物',
      openTitle: '聖誕節來了！',
      openLead: (from, to) => `活動期間：${from} 至 ${to}。`,
      close: '關閉',
    },
    video: {
      teaser: '觀看前導影片',
      trailer: '觀看宣傳影片',
      channel: 'YouTube 頻道',
      onYoutube: '在 YouTube 觀看',
      failed: '影片無法載入。',
      retry: '再試一次',
      cards: { teaser: '前導影片', trailer: '宣傳影片' },
      soon: '敬請期待',
      soonLead: '影片即將首播，請稍後再來！',
      close: '關閉影片',
    },
  },
})
