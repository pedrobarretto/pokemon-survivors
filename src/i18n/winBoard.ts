import { inLanguage } from '.'

/**
 * The fastest win boards' words (Vitória mais rápida, `ui/ranking.ts`), a
 * table per language (`pt` is the reference).
 */
type Words = {
  /** What the ranking ranks, a tab each (`BoardMetric`). */
  metrics: { survival: string; win: string }
  /** The key that switches them, before the board's own hint. */
  key: string
  hintKeys: string
  /** Under the board: what it times and which wins are on it. */
  note: string
  empty: string
}

const WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    metrics: { survival: 'Tempo sobrevivido', win: 'Vitória mais rápida' },
    key: 'V quadro',
    hintKeys: '↑ ↓ jogador · ← → período · Q E dificuldade · M modo · ENTER perfil · ESC voltar',
    note: 'Vale o tempo em que o Mewtwo caiu, mesmo que você continue depois. Cada vitória entra quando o servidor a confere, o que pode demorar um pouco.',
    empty: 'Nenhuma vitória conferida neste quadro ainda. Vença o Mewtwo e seja o primeiro!',
  },
  en: {
    metrics: { survival: 'Time survived', win: 'Fastest win' },
    key: 'V board',
    hintKeys: '↑ ↓ player · ← → period · Q E difficulty · M mode · ENTER profile · ESC back',
    note: 'What counts is the time when Mewtwo fell, even if you play on. Each win shows up once the server has checked it, which can take a while.',
    empty: 'No checked win on this board yet. Beat Mewtwo and be the first!',
  },
  es: {
    metrics: { survival: 'Tiempo sobrevivido', win: 'Victoria más rápida' },
    key: 'V tabla',
    hintKeys: '↑ ↓ jugador · ← → período · Q E dificultad · M modo · ENTER perfil · ESC volver',
    note: 'Cuenta el tiempo en que cayó Mewtwo, aunque sigas jugando. Cada victoria entra cuando el servidor la verifica, y eso puede tardar un poco.',
    empty: 'Todavía no hay victorias verificadas en esta tabla. ¡Vence a Mewtwo y sé el primero!',
  },
  fr: {
    metrics: { survival: 'Temps de survie', win: 'Victoire la plus rapide' },
    key: 'V tableau',
    hintKeys: '↑ ↓ joueur · ← → période · Q E difficulté · M mode · ENTER profil · ESC retour',
    note: 'Le temps qui compte est celui où Mewtwo est tombé, même si tu continues. Chaque victoire arrive une fois vérifiée par le serveur, ce qui peut prendre un moment.',
    empty: 'Aucune victoire vérifiée dans ce classement pour l’instant. Bats Mewtwo et sois le premier !',
  },
  zh: {
    metrics: { survival: '存活時間', win: '最快勝利' },
    key: 'V 切換榜單',
    hintKeys: '↑ ↓ 玩家 · ← → 期間 · Q E 難度 · M 模式 · ENTER 檔案 · ESC 返回',
    note: '以 Mewtwo 倒下時的時間計算，之後繼續玩也不影響。每場勝利要等伺服器確認後才會出現，可能需要一點時間。',
    empty: '這個排行榜還沒有經過確認的勝利。打倒 Mewtwo，成為第一名吧！',
  },
}

export const winBoardWords = () => inLanguage(WORDS)
