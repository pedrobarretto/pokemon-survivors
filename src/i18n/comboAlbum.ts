/**
 * The combo album's words (`ui/comboAlbum.ts`): every duo move the player
 * fused in runs, the missing ones hidden. A table per language (`pt` is the
 * reference); move names stay in English and come from the data.
 */
type Words = {
  title: string
  /** The Pokédex's button. */
  open: string
  /** The counter beside the title: "Feitas 3/8". */
  made: string
  /** A hidden page, for screen readers and its detail. */
  missing: string
  /** How to fill a hidden page, without saying which moves. */
  missingTip: string
  /** Over the pairs of moves a duo was fused from. */
  fusedFrom: string
  /** Every page filled. */
  complete: string
  /** The tag on a fusion's toast the first time that duo is made. */
  fresh: (made: number, total: number) => string
  back: string
  hintKeys: string
  /** The same while a page's list of moves is longer than its panel: Enter scrolls it. */
  hintScroll: string
  hintTouch: string
}

export const COMBO_ALBUM_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    title: 'Álbum de combinações',
    open: 'Combinações',
    made: 'Feitas',
    missing: 'Ainda não descoberta',
    missingTip: 'Numa partida, leve dois golpes ao nível máximo (ou evolua-os): se os tipos combinarem, uma carta dourada une os dois. A pausa mostra as combinações que o seu Pokémon pode fazer.',
    fusedFrom: 'Golpes que você uniu',
    complete: 'Álbum completo!',
    fresh: (made, total) => `Nova no álbum · ${made}/${total}`,
    back: 'Voltar',
    hintKeys: '← → ↑ ↓ navegar · ESC voltar',
    hintScroll: '← → ↑ ↓ navegar · ENTER mais golpes · ESC voltar',
    hintTouch: 'Toque numa combinação para ver os golpes',
  },
  en: {
    title: 'Combo album',
    open: 'Combos',
    made: 'Made',
    missing: 'Not discovered yet',
    missingTip: 'In a run, take two moves to max level (or evolve them): if their types match, a golden card fuses them. The pause screen shows the combos your Pokémon can make.',
    fusedFrom: 'Moves you fused',
    complete: 'Album complete!',
    fresh: (made, total) => `New in the album · ${made}/${total}`,
    back: 'Back',
    hintKeys: '← → ↑ ↓ browse · ESC back',
    hintScroll: '← → ↑ ↓ browse · ENTER more moves · ESC back',
    hintTouch: 'Tap a combo to see its moves',
  },
  es: {
    title: 'Álbum de combinaciones',
    open: 'Combinaciones',
    made: 'Hechas',
    missing: 'Aún sin descubrir',
    missingTip: 'En una partida, lleva dos ataques al nivel máximo (o evoluciónalos): si sus tipos combinan, una carta dorada los une. La pausa muestra las combinaciones que puede hacer tu Pokémon.',
    fusedFrom: 'Ataques que uniste',
    complete: '¡Álbum completo!',
    fresh: (made, total) => `Nueva en el álbum · ${made}/${total}`,
    back: 'Volver',
    hintKeys: '← → ↑ ↓ navegar · ESC volver',
    hintScroll: '← → ↑ ↓ navegar · ENTER más ataques · ESC volver',
    hintTouch: 'Toca una combinación para ver sus ataques',
  },
  fr: {
    title: 'Album des combinaisons',
    open: 'Combinaisons',
    made: 'Réussies',
    missing: 'Pas encore découverte',
    missingTip: 'En partie, monte deux capacités au niveau max (ou fais-les évoluer) : si leurs types s’accordent, une carte dorée les fusionne. La pause montre les combinaisons possibles pour ton Pokémon.',
    fusedFrom: 'Capacités fusionnées',
    complete: 'Album complet !',
    fresh: (made, total) => `Nouvelle dans l’album · ${made}/${total}`,
    back: 'Retour',
    hintKeys: '← → ↑ ↓ naviguer · ESC retour',
    hintScroll: '← → ↑ ↓ naviguer · ENTER autres capacités · ESC retour',
    hintTouch: 'Touche une combinaison pour voir ses capacités',
  },
  zh: {
    title: '合體招式圖鑑',
    open: '合體圖鑑',
    made: '已完成',
    missing: '尚未發現',
    missingTip: '在對局中把兩個招式升到滿級（或讓它們進化）：如果屬性相配，就會出現金色卡片把它們融合。暫停畫面會顯示你的寶可夢能做出的組合。',
    fusedFrom: '你融合過的招式',
    complete: '圖鑑完成！',
    fresh: (made, total) => `圖鑑新增 · ${made}/${total}`,
    back: '返回',
    hintKeys: '← → ↑ ↓ 瀏覽 · ESC 返回',
    hintScroll: '← → ↑ ↓ 瀏覽 · ENTER 更多招式 · ESC 返回',
    hintTouch: '點選一個組合查看招式',
  },
}
