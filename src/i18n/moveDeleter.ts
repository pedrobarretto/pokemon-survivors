/**
 * The Move Deleter's words (Apagador de golpes, `game/moveDeleter.ts`, the
 * level-up screen's button and confirmation), a table per language (`pt` is
 * the reference). Move names stay in English and come in as arguments.
 */
type Words = {
  /** The level-up screen's button, with the Esquecer charges left. */
  button: (charges: number) => string
  /** Why the button is off: no Esquecer charge left. */
  noCharge: string
  cancel: string
  hintKeys: string
  hintTouch: string
  /** Why a held move can't go: the species' own move, or the only one left. */
  fixed: string
  last: string
  confirm: (move: string) => string
  /** Under the question: what it costs and what follows. */
  note: (move: string, charges: number) => string
  yes: string
  no: string
  /** The toast once it's gone. */
  erased: (move: string) => string
}

export const MOVE_DELETER_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    button: (n) => `Apagar golpe (${n})`,
    noCharge: 'Sem carga de Esquecer',
    cancel: 'Cancelar',
    hintKeys: 'Escolha um dos seus golpes para apagar · ESC cancela',
    hintTouch: 'Toque num dos seus golpes para apagar',
    fixed: 'Golpe da espécie: não pode ser apagado',
    last: 'Seu único golpe: não pode ser apagado',
    confirm: (move) => `Apagar ${move}?`,
    note: (move, n) => `Custa 1 carga de Esquecer (você tem ${n}). ${move} não volta mais às ofertas desta partida e o espaço fica livre para um golpe novo.`,
    yes: 'Apagar',
    no: 'Cancelar',
    erased: (move) => `*${move}* apagado: o espaço está livre.`,
  },
  en: {
    button: (n) => `Delete move (${n})`,
    noCharge: 'No Forget charge left',
    cancel: 'Cancel',
    hintKeys: 'Choose one of your moves to delete · ESC cancels',
    hintTouch: 'Tap one of your moves to delete it',
    fixed: 'Your species’ own move: it can’t be deleted',
    last: 'Your only move: it can’t be deleted',
    confirm: (move) => `Delete ${move}?`,
    note: (move, n) => `Costs 1 Forget charge (you have ${n}). ${move} won’t be offered again this run, and its slot is free for a new move.`,
    yes: 'Delete',
    no: 'Cancel',
    erased: (move) => `*${move}* deleted: the slot is free.`,
  },
  es: {
    button: (n) => `Borrar movimiento (${n})`,
    noCharge: 'Sin carga de Olvidar',
    cancel: 'Cancelar',
    hintKeys: 'Elige uno de tus movimientos para borrar · ESC cancela',
    hintTouch: 'Toca uno de tus movimientos para borrarlo',
    fixed: 'Movimiento propio de la especie: no se puede borrar',
    last: 'Tu único movimiento: no se puede borrar',
    confirm: (move) => `¿Borrar ${move}?`,
    note: (move, n) => `Cuesta 1 carga de Olvidar (tienes ${n}). ${move} no vuelve a las ofertas de esta partida y el espacio queda libre para un movimiento nuevo.`,
    yes: 'Borrar',
    no: 'Cancelar',
    erased: (move) => `*${move}* borrado: el espacio está libre.`,
  },
  fr: {
    button: (n) => `Effacer une capacité (${n})`,
    noCharge: 'Plus de charge d’Oublier',
    cancel: 'Annuler',
    hintKeys: 'Choisis une de tes capacités à effacer · ÉCHAP annule',
    hintTouch: 'Touche une de tes capacités pour l’effacer',
    fixed: 'Capacité propre à l’espèce : impossible de l’effacer',
    last: 'Ta seule capacité : impossible de l’effacer',
    confirm: (move) => `Effacer ${move} ?`,
    note: (move, n) => `Coûte 1 charge d’Oublier (tu en as ${n}). ${move} ne sera plus proposée de la partie, et sa place est libre pour une nouvelle capacité.`,
    yes: 'Effacer',
    no: 'Annuler',
    erased: (move) => `*${move}* effacée : la place est libre.`,
  },
  zh: {
    button: (n) => `刪除招式（${n}）`,
    noCharge: '沒有遺忘次數了',
    cancel: '取消',
    hintKeys: '選擇要刪除的招式 · ESC 取消',
    hintTouch: '點擊要刪除的招式',
    fixed: '這是寶可夢自己的招式，不能刪除',
    last: '這是你唯一的招式，不能刪除',
    confirm: (move) => `刪除 ${move}？`,
    note: (move, n) => `消耗 1 次遺忘（剩餘 ${n} 次）。${move} 本局不會再出現在選項中，空出的欄位可以學新招式。`,
    yes: '刪除',
    no: '取消',
    erased: (move) => `已刪除 *${move}*：欄位空出來了。`,
  },
}
