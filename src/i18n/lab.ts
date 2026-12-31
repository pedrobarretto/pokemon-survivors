import { inLanguage, type Written } from '.'

/**
 * The Laboratório's words (`ui/lab.ts`): the lobby's place for the Pokédex,
 * the guide and the sprite artists' credits. A table per written language
 * (`pt` is the reference; Simplified Chinese is made from the Traditional).
 * The guide's sections keep the site's own names (`i18n/site/guideSections.ts`).
 */
type Words = {
  /** The place's name, on its sheet and in the lobby. */
  name: string
  /** Its name on the lobby's narrow card, short enough to show whole. */
  short: string
  /** Under its name in the lobby. */
  line: string
  back: string
  tabs: { lab: string; library: string; studio: string }
  /** What Smeargle says on each tab. */
  says: { lab: string; library: string; studio: string }
  pokedex: string
  pokedexLine: string
  sitePokedex: string
  sitePokedexLine: string
  tierList: string
  tierListLine: string
  /** Over the guide's sections on how things work. */
  mechanics: string
  guide: string
  guideLine: string
  news: string
  newsLine: string
  legal: string
  legalLine: string
  /** Over the guide's other sections. */
  chapters: string
  /** The credit always in sight, on every tab: a line over PMD SpriteCollab's name. */
  artBy: string
  thanks: string
  /** What the artists made and under which license (its name follows). */
  license: string
  visit: string
  fullCredits: string
  /** Over the artists' names. */
  artists: (n: string) => string
  /** Said by screen readers after a link's name. */
  newTab: string
  /** The browser refused the new tab: asks to open the page in this one. */
  blocked: string
  blockedNote: string
  /** The same out of the lobby (Ajustes, maybe over a paused run), where leaving isn't offered: the address, to type. */
  blockedAt: (url: string) => string
  hintKeys: string
  hintTouch: string
}

const WORDS: Readonly<Record<Written, Words>> = {
  pt: {
    name: 'Laboratório Pokémon',
    short: 'Laboratório',
    line: 'Pokédex, guia e artistas',
    back: 'Voltar',
    tabs: { lab: 'Laboratório', library: 'Biblioteca', studio: 'Ateliê' },
    says: {
      lab: 'Oi! Aqui você consulta a Pokédex e descobre como cada coisa do jogo funciona.',
      library: 'Shhh… na biblioteca ficam o guia completo, as novidades e as regras do jogo.',
      studio: 'Este é o meu canto favorito! Cada Pokémon do jogo foi desenhado por estes artistas.',
    },
    pokedex: 'Pokédex',
    pokedexLine: 'Os Pokémon que você já viu e capturou',
    sitePokedex: 'Pokédex do site',
    sitePokedexLine: 'Tipos, golpes, evoluções e onde encontrar',
    tierList: 'Tier list',
    tierListLine: 'Os melhores Pokémon, pelas partidas dos jogadores',
    mechanics: 'Como funciona',
    guide: 'Guia completo',
    guideLine: 'Tudo sobre uma partida, do começo ao fim',
    news: 'Novidades',
    newsLine: 'O que mudou em cada atualização',
    legal: 'Regras e privacidade',
    legalLine: 'Gemas, licenças, seus dados e contato',
    chapters: 'Capítulos do guia',
    artBy: 'Sprites e retratos feitos pelos artistas do',
    thanks: 'O PMD SpriteCollab é uma comunidade de fãs que desenha, quadro a quadro, os Pokémon no estilo Mystery Dungeon. Sem esses artistas, este jogo não existiria. Obrigado!',
    license: 'Usados com crédito e sem fins comerciais, sob a licença',
    visit: 'Visitar o PMD SpriteCollab',
    fullCredits: 'Quem fez cada Pokémon',
    artists: (n) => `${n} artistas`,
    newTab: 'abre em outra aba',
    blocked: 'O navegador bloqueou a nova aba. Abrir a página aqui?',
    blockedNote: 'Você sai do lobby. Para voltar ao jogo, use o Voltar do navegador.',
    blockedAt: (url) => `O navegador bloqueou a nova aba. O endereço é ${url}`,
    hintKeys: 'Q E trocar de sala · ← → ↑ ↓ navegar · ENTER abrir · ESC voltar',
    hintTouch: 'Toque para abrir',
  },
  en: {
    name: 'Pokémon Lab',
    short: 'Pokémon Lab',
    line: 'Pokédex, guide and artists',
    back: 'Back',
    tabs: { lab: 'Lab', library: 'Library', studio: 'Art studio' },
    says: {
      lab: 'Hi! Look things up in the Pokédex here, and find out how everything in the game works.',
      library: 'Shhh… the library keeps the full guide, the latest changes and the rules of the game.',
      studio: 'My favorite corner! Every Pokémon in the game was drawn by these artists.',
    },
    pokedex: 'Pokédex',
    pokedexLine: 'The Pokémon you have seen and caught',
    sitePokedex: 'Pokédex on the site',
    sitePokedexLine: 'Types, moves, evolutions and where to find them',
    tierList: 'Tier list',
    tierListLine: 'The best Pokémon, from players’ runs',
    mechanics: 'How it works',
    guide: 'Full guide',
    guideLine: 'Everything about a run, start to finish',
    news: 'What’s new',
    newsLine: 'What changed in each update',
    legal: 'Rules and privacy',
    legalLine: 'Gems, licenses, your data and contact',
    chapters: 'Guide chapters',
    artBy: 'Sprites and portraits by the artists of',
    thanks: 'PMD SpriteCollab is a fan community that draws Pokémon in the Mystery Dungeon style, frame by frame. This game wouldn’t exist without these artists. Thank you!',
    license: 'Used with credit and non-commercially, under the license',
    visit: 'Visit PMD SpriteCollab',
    fullCredits: 'Who made each Pokémon',
    artists: (n) => `${n} artists`,
    newTab: 'opens in a new tab',
    blocked: 'Your browser blocked the new tab. Open the page here?',
    blockedNote: 'You’ll leave the lobby. Use your browser’s Back to return to the game.',
    blockedAt: (url) => `Your browser blocked the new tab. The address is ${url}`,
    hintKeys: 'Q E change room · ← → ↑ ↓ browse · ENTER open · ESC back',
    hintTouch: 'Tap to open',
  },
  es: {
    name: 'Laboratorio Pokémon',
    short: 'Laboratorio',
    line: 'Pokédex, guía y artistas',
    back: 'Volver',
    tabs: { lab: 'Laboratorio', library: 'Biblioteca', studio: 'Taller' },
    says: {
      lab: '¡Hola! Aquí consultas la Pokédex y descubres cómo funciona cada cosa del juego.',
      library: 'Shhh… en la biblioteca están la guía completa, las novedades y las reglas del juego.',
      studio: '¡Mi rincón favorito! Cada Pokémon del juego lo dibujaron estos artistas.',
    },
    pokedex: 'Pokédex',
    pokedexLine: 'Los Pokémon que ya viste y capturaste',
    sitePokedex: 'Pokédex del sitio',
    sitePokedexLine: 'Tipos, movimientos, evoluciones y dónde encontrarlos',
    tierList: 'Tier list',
    tierListLine: 'Los mejores Pokémon, según las partidas de los jugadores',
    mechanics: 'Cómo funciona',
    guide: 'Guía completa',
    guideLine: 'Todo sobre una partida, de principio a fin',
    news: 'Novedades',
    newsLine: 'Qué cambió en cada actualización',
    legal: 'Reglas y privacidad',
    legalLine: 'Gemas, licencias, tus datos y contacto',
    chapters: 'Capítulos de la guía',
    artBy: 'Sprites y retratos hechos por los artistas de',
    thanks: 'PMD SpriteCollab es una comunidad de fans que dibuja, cuadro por cuadro, a los Pokémon con el estilo de Mystery Dungeon. Sin estos artistas, este juego no existiría. ¡Gracias!',
    license: 'Usados con crédito y sin fines comerciales, bajo la licencia',
    visit: 'Visitar PMD SpriteCollab',
    fullCredits: 'Quién hizo cada Pokémon',
    artists: (n) => `${n} artistas`,
    newTab: 'se abre en otra pestaña',
    blocked: 'El navegador bloqueó la pestaña nueva. ¿Abrir la página aquí?',
    blockedNote: 'Saldrás del lobby. Para volver al juego, usa el Atrás del navegador.',
    blockedAt: (url) => `El navegador bloqueó la pestaña nueva. La dirección es ${url}`,
    hintKeys: 'Q E cambiar de sala · ← → ↑ ↓ navegar · ENTER abrir · ESC volver',
    hintTouch: 'Toca para abrir',
  },
  fr: {
    name: 'Labo Pokémon',
    short: 'Labo Pokémon',
    line: 'Pokédex, guide et artistes',
    back: 'Retour',
    tabs: { lab: 'Labo', library: 'Bibliothèque', studio: 'Atelier' },
    says: {
      lab: 'Salut ! Ici, tu consultes le Pokédex et tu découvres comment tout fonctionne dans le jeu.',
      library: 'Chut… la bibliothèque garde le guide complet, les nouveautés et les règles du jeu.',
      studio: 'Mon coin préféré ! Chaque Pokémon du jeu a été dessiné par ces artistes.',
    },
    pokedex: 'Pokédex',
    pokedexLine: 'Les Pokémon que tu as vus et capturés',
    sitePokedex: 'Pokédex du site',
    sitePokedexLine: 'Types, capacités, évolutions et où les trouver',
    tierList: 'Tier list',
    tierListLine: 'Les meilleurs Pokémon, d’après les parties des joueurs',
    mechanics: 'Comment ça marche',
    guide: 'Guide complet',
    guideLine: 'Tout sur une partie, du début à la fin',
    news: 'Nouveautés',
    newsLine: 'Ce qui a changé à chaque mise à jour',
    legal: 'Règles et vie privée',
    legalLine: 'Gemmes, licences, tes données et contact',
    chapters: 'Chapitres du guide',
    artBy: 'Sprites et portraits réalisés par les artistes de',
    thanks: 'PMD SpriteCollab est une communauté de fans qui dessine, image par image, les Pokémon dans le style de Donjon Mystère. Sans ces artistes, ce jeu n’existerait pas. Merci !',
    license: 'Utilisés avec crédit et sans but commercial, sous la licence',
    visit: 'Visiter PMD SpriteCollab',
    fullCredits: 'Qui a fait chaque Pokémon',
    artists: (n) => `${n} artistes`,
    newTab: 's’ouvre dans un nouvel onglet',
    blocked: 'Le navigateur a bloqué le nouvel onglet. Ouvrir la page ici ?',
    blockedNote: 'Tu quitteras le lobby. Pour revenir au jeu, utilise le Retour du navigateur.',
    blockedAt: (url) => `Le navigateur a bloqué le nouvel onglet. L’adresse est ${url}`,
    hintKeys: 'Q E changer de salle · ← → ↑ ↓ naviguer · ENTER ouvrir · ESC retour',
    hintTouch: 'Touche pour ouvrir',
  },
  zh: {
    name: '寶可夢研究所',
    short: '寶可夢研究所',
    line: '圖鑑、攻略與畫師',
    back: '返回',
    tabs: { lab: '研究室', library: '圖書館', studio: '畫室' },
    says: {
      lab: '你好！在這裡可以查寶可夢圖鑑，也能了解遊戲裡的各種機制。',
      library: '噓……圖書館裡有完整攻略、更新紀錄和遊戲規則。',
      studio: '這是我最喜歡的角落！遊戲裡的每隻寶可夢都是這些畫師畫的。',
    },
    pokedex: '寶可夢圖鑑',
    pokedexLine: '你見過和捕捉過的寶可夢',
    sitePokedex: '網站圖鑑',
    sitePokedexLine: '屬性、招式、進化與出沒地點',
    tierList: '強度排行',
    tierListLine: '依玩家對局統計的最強寶可夢',
    mechanics: '遊戲機制',
    guide: '完整攻略',
    guideLine: '從頭到尾了解一場對局',
    news: '更新紀錄',
    newsLine: '每次更新改了什麼',
    legal: '規則與隱私',
    legalLine: '寶石、授權、你的資料與聯絡方式',
    chapters: '攻略章節',
    artBy: '寶可夢圖像與頭像的創作者來自',
    thanks: 'PMD SpriteCollab 是一個粉絲社群，一格一格畫出《不可思議的迷宮》風格的寶可夢。沒有這些畫師，就沒有這款遊戲。謝謝你們！',
    license: '以標示創作者、非商業的方式使用，授權條款：',
    visit: '前往 PMD SpriteCollab',
    fullCredits: '每隻寶可夢的創作者',
    artists: (n) => `${n} 位畫師`,
    newTab: '在新分頁開啟',
    blocked: '瀏覽器阻擋了新分頁。要在這裡開啟頁面嗎？',
    blockedNote: '你會離開大廳。想回到遊戲，請按瀏覽器的上一頁。',
    blockedAt: (url) => `瀏覽器阻擋了新分頁。網址是 ${url}`,
    hintKeys: 'Q E 切換房間 · ← → ↑ ↓ 瀏覽 · ENTER 開啟 · ESC 返回',
    hintTouch: '點一下開啟',
  },
}

/** The words in the language on show; read at render time. */
export const labWords = () => inLanguage(WORDS)
