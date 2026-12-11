import { natalWords } from './words'

/**
 * Natal 2026's test drive (WAV-272, `ui/testDrive.ts`): on the event's days
 * the Desafio do dia plays one of the event's families, whether the player
 * has it or not. `*…*` marks the bold (`rich`). Where a family comes from is
 * the partner select's locked card's own line (`lockedWhere`), never
 * repeated here.
 */
const pt = {
  /** The challenge screen's banner. */
  title: 'TEST DRIVE DE NATAL',
  /** For who lacks the family, and for who has it. */
  try: (name: string) => `Jogue com *${name}* hoje, mesmo sem tê-lo.`,
  have: (name: string) => `Hoje todo mundo joga com *${name}*. Você já tem o seu!`,
  /** The lobby's Desafio do dia card, in the place of the gold ribbon's line. */
  card: (name: string) => `Test drive: ${name}`,
  /** The results' card for who lacks the family, and its button by where the family comes from. */
  liked: (name: string) => `Gostou de jogar com ${name}?`,
  go: { sack: 'Ver o Saco do Delibird', egg: 'Ir à barraca do Delibird', safari: 'Ir à Zona Safári' },
}

export const testDriveWords = natalWords(pt, {
  en: {
    title: 'CHRISTMAS TEST DRIVE',
    try: (name) => `Play as *${name}* today, even if you don’t have it.`,
    have: (name) => `Everyone plays as *${name}* today. You already have yours!`,
    card: (name) => `Test drive: ${name}`,
    liked: (name) => `Liked playing as ${name}?`,
    go: { sack: 'See Delibird’s Sack', egg: 'Go to Delibird’s stall', safari: 'Go to the Safari Zone' },
  },
  es: {
    title: 'TEST DRIVE DE NAVIDAD',
    try: (name) => `Juega con *${name}* hoy, aunque no lo tengas.`,
    have: (name) => `Hoy todos juegan con *${name}*. ¡Tú ya tienes el tuyo!`,
    card: (name) => `Test drive: ${name}`,
    liked: (name) => `¿Te gustó jugar con ${name}?`,
    go: { sack: 'Ver el Saco de Delibird', egg: 'Ir al puesto de Delibird', safari: 'Ir a la Zona Safari' },
  },
  fr: {
    title: 'ESSAI DE NOËL',
    try: (name) => `Joue avec *${name}* aujourd’hui, même sans l’avoir.`,
    have: (name) => `Aujourd’hui, tout le monde joue avec *${name}*. Tu as déjà le tien !`,
    card: (name) => `Essai : ${name}`,
    liked: (name) => `Tu as aimé jouer avec ${name} ?`,
    go: { sack: 'Voir le Sac de Delibird', egg: 'Aller au stand de Delibird', safari: 'Aller au Parc Safari' },
  },
  zh: {
    title: '聖誕試玩',
    try: (name) => `今天用*${name}*來玩，就算還沒有牠也可以。`,
    have: (name) => `今天大家都用*${name}*來玩。你已經有自己的了！`,
    card: (name) => `試玩：${name}`,
    liked: (name) => `喜歡用${name}來玩嗎？`,
    go: { sack: '查看Delibird的禮物袋', egg: '前往Delibird的攤位', safari: '前往狩獵地帶' },
  },
})
