/**
 * The duo pair picker's words (`ui/duoPair.ts`): which of the player's moves
 * a duo fusion spends when more than one pair can make it. A table per
 * language (`pt` is the reference); move names stay in English and come in as
 * arguments.
 */
type Words = {
  title: string
  /** Over the rows: the duo being made. */
  prompt: (duo: string) => string
  /** The first row: the pair the game would have spent on its own (the weakest of each type). */
  usual: string
  /** Under a row: the moves of the recipe's types it leaves in the build. */
  keeps: (moves: string) => string
  /** Under a row: the duo this pair makes will heal this share of its damage (`fusedHeal`). */
  heals: (pct: number) => string
  /** Under a row: the duo this pair makes won't heal. */
  noHeal: string
  /** The fusion's rule, under the rows. */
  note: string
  back: string
  hintKeys: string
  hintTouch: string
}

export const DUO_PAIR_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    title: 'Combinar golpes',
    prompt: (duo) => `Quais golpes viram ${duo}?`,
    usual: 'PADRÃO',
    keeps: (moves) => `fica ${moves}`,
    heals: (pct) => `cura ${pct}% do dano`,
    noHeal: 'sem cura',
    note: 'Os dois golpes somem: o duo entra no lugar do primeiro e o outro espaço fica livre.',
    back: 'Voltar',
    hintKeys: '↑↓ escolher · Enter combinar · Esc voltar',
    hintTouch: 'Toque na combinação que quer',
  },
  en: {
    title: 'Combine moves',
    prompt: (duo) => `Which moves become ${duo}?`,
    usual: 'DEFAULT',
    keeps: (moves) => `keeps ${moves}`,
    heals: (pct) => `heals ${pct}% of damage`,
    noHeal: 'no heal',
    note: 'Both moves go: the duo takes the first one’s slot and the other slot frees up.',
    back: 'Back',
    hintKeys: '↑↓ choose · Enter combine · Esc back',
    hintTouch: 'Tap the combination you want',
  },
  es: {
    title: 'Combinar movimientos',
    prompt: (duo) => `¿Qué movimientos se vuelven ${duo}?`,
    usual: 'PREDETERMINADO',
    keeps: (moves) => `se queda ${moves}`,
    heals: (pct) => `cura ${pct}% del daño`,
    noHeal: 'sin curación',
    note: 'Los dos movimientos se van: el dúo toma el lugar del primero y el otro espacio queda libre.',
    back: 'Volver',
    hintKeys: '↑↓ elegir · Enter combinar · Esc volver',
    hintTouch: 'Toca la combinación que quieras',
  },
  fr: {
    title: 'Combiner des capacités',
    prompt: (duo) => `Quelles capacités deviennent ${duo} ?`,
    usual: 'PAR DÉFAUT',
    keeps: (moves) => `garde ${moves}`,
    heals: (pct) => `soigne ${pct} % des dégâts`,
    noHeal: 'aucun soin',
    note: 'Les deux capacités partent : le duo prend la place de la première et l’autre emplacement se libère.',
    back: 'Retour',
    hintKeys: '↑↓ choisir · Entrée combiner · Échap retour',
    hintTouch: 'Touchez la combinaison voulue',
  },
  zh: {
    title: '組合招式',
    prompt: (duo) => `要用哪兩招合成 ${duo}？`,
    usual: '預設',
    keeps: (moves) => `保留 ${moves}`,
    heals: (pct) => `回復傷害的 ${pct}%`,
    noHeal: '無回復',
    note: '兩招都會消失：合體招式佔用第一招的位置，另一個欄位空出來。',
    back: '返回',
    hintKeys: '↑↓ 選擇 · Enter 組合 · Esc 返回',
    hintTouch: '點選想要的組合',
  },
}
