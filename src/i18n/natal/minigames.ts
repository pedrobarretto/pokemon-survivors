import { natalWords } from './words'

/**
 * Natal 2026's solo mini games at the winter stall on the Realm's trail:
 * Gelo Liso (`realm/games/iceSlide.ts`) and Entrega Expressa
 * (`realm/games/delivery.ts`). Their canvases draw only numbers and capitals;
 * every word is here, but what the mini games' own tables ask every game for
 * (its name, its feats, its trophy: `minigameNames.ts`).
 */

const pt = {
  /** The stall on the trail: its sign, and what its keeper says. */
  stall: { label: 'Barraca de Inverno', soon: 'Volte na segunda semana: vem jogo novo!' },
  /** What a finished game adds to the end sheet beside the ₽. */
  presents: (n: number) => `+${n} presentes de Natal`,
  ice: {
    kicker: 'Quebra-cabeça de hoje',
    /** The card's title beside the pond: what today's puzzle asks for. */
    goal: (n: number) => `Saia em ${n} movimentos`,
    hint: 'Deslize para escorregar até a saída.',
    hintMore: 'Só pedra e neve param o Pokémon.',
    /** While it plays: the day's minimum, which the star on the board counts down to. */
    par: (n: number) => `Mínimo de hoje: ${n} movimentos`,
    stuck: 'Daqui não dá para sair. Toque em ↺ e recomece!',
    reset: '↺ recomeça sem zerar o tempo.',
    keys: 'Setas ou WASD deslizam · R recomeça',
    /** The end sheet's headline, by medal. */
    medals: { gold: 'Ouro! No mínimo de movimentos', silver: 'Prata! Quase no mínimo', bronze: 'Bronze! Você achou a saída' },
    moves: (n: number, par: number) => `${n} movimentos (mínimo: ${par})`,
    time: (clock: string) => `Tempo: ${clock}`,
    tomorrow: 'Amanhã tem um quebra-cabeça novo.',
    /** A line of the Placar: at the minimum, or so many moves over it, and the time. */
    boardPar: (clock: string) => `Mínimo · ${clock}`,
    boardOver: (n: number, clock: string) => `+${n} mov. · ${clock}`,
  },
  delivery: {
    hint: 'Toque para soltar o presente.',
    hintMore: 'Solte um pouco antes da chaminé!',
    gold: 'Chaminé dourada vale o triplo.',
    streak: 'Não deixe casa sem presente: o combo cai.',
    keys: 'Espaço solta o presente',
    delivered: (n: number, of: number) => `Entregas: ${n} de ${of} chaminés`,
    perfect: (n: number) => `Bem no meio: ${n}`,
    combo: (n: number) => `Maior combo: ${n}`,
  },
}

const en: typeof pt = {
  stall: { label: 'Winter Stall', soon: 'Come back in week two: a new game is on its way!' },
  presents: (n) => `+${n} Christmas presents`,
  ice: {
    kicker: 'Today’s puzzle',
    goal: (n) => `Out in ${n} moves`,
    hint: 'Swipe to slide to the way out.',
    hintMore: 'Only rocks and snow stop your Pokémon.',
    par: (n) => `Today’s minimum: ${n} moves`,
    stuck: 'No way out from here. Tap ↺ and start over!',
    reset: '↺ starts over; the clock keeps running.',
    keys: 'Arrows or WASD slide · R starts over',
    medals: { gold: 'Gold! In the fewest moves', silver: 'Silver! Almost the fewest', bronze: 'Bronze! You found the way out' },
    moves: (n, par) => `${n} moves (minimum: ${par})`,
    time: (clock) => `Time: ${clock}`,
    tomorrow: 'A new puzzle comes tomorrow.',
    boardPar: (clock) => `Minimum · ${clock}`,
    boardOver: (n, clock) => `+${n} moves · ${clock}`,
  },
  delivery: {
    hint: 'Tap to drop a present.',
    hintMore: 'Let go a little before the chimney!',
    gold: 'A golden chimney is worth triple.',
    streak: 'Leave no house without a present: the combo drops.',
    keys: 'Space drops a present',
    delivered: (n, of) => `Deliveries: ${n} of ${of} chimneys`,
    perfect: (n) => `Dead center: ${n}`,
    combo: (n) => `Best combo: ${n}`,
  },
}

const es: typeof pt = {
  stall: { label: 'Puesto de Invierno', soon: 'Vuelve en la segunda semana: ¡llega un juego nuevo!' },
  presents: (n) => `+${n} regalos de Navidad`,
  ice: {
    kicker: 'Rompecabezas de hoy',
    goal: (n) => `Sal en ${n} movimientos`,
    hint: 'Desliza para resbalar hasta la salida.',
    hintMore: 'Solo las rocas y la nieve frenan al Pokémon.',
    par: (n) => `Mínimo de hoy: ${n} movimientos`,
    stuck: 'Desde aquí no hay salida. ¡Toca ↺ y vuelve a empezar!',
    reset: '↺ vuelve a empezar sin parar el tiempo.',
    keys: 'Flechas o WASD deslizan · R vuelve a empezar',
    medals: { gold: '¡Oro! En el mínimo de movimientos', silver: '¡Plata! Casi en el mínimo', bronze: '¡Bronce! Encontraste la salida' },
    moves: (n, par) => `${n} movimientos (mínimo: ${par})`,
    time: (clock) => `Tiempo: ${clock}`,
    tomorrow: 'Mañana hay un rompecabezas nuevo.',
    boardPar: (clock) => `Mínimo · ${clock}`,
    boardOver: (n, clock) => `+${n} mov. · ${clock}`,
  },
  delivery: {
    hint: 'Toca para soltar el regalo.',
    hintMore: '¡Suéltalo un poco antes de la chimenea!',
    gold: 'La chimenea dorada vale el triple.',
    streak: 'No dejes casa sin regalo: el combo se pierde.',
    keys: 'Espacio suelta el regalo',
    delivered: (n, of) => `Entregas: ${n} de ${of} chimeneas`,
    perfect: (n) => `Justo en el centro: ${n}`,
    combo: (n) => `Mayor combo: ${n}`,
  },
}

const fr: typeof pt = {
  stall: { label: 'Stand d’Hiver', soon: 'Reviens la deuxième semaine : un nouveau jeu arrive !' },
  presents: (n) => `+${n} cadeaux de Noël`,
  ice: {
    kicker: 'Casse-tête du jour',
    goal: (n) => `Sors en ${n} coups`,
    hint: 'Glisse le doigt pour filer jusqu’à la sortie.',
    hintMore: 'Seules les roches et la neige arrêtent le Pokémon.',
    par: (n) => `Minimum du jour : ${n} coups`,
    stuck: 'Aucune sortie d’ici. Touche ↺ et recommence !',
    reset: '↺ recommence, le chrono continue.',
    keys: 'Flèches ou ZQSD pour glisser · R recommence',
    medals: { gold: 'Or ! En un minimum de coups', silver: 'Argent ! Presque le minimum', bronze: 'Bronze ! Tu as trouvé la sortie' },
    moves: (n, par) => `${n} coups (minimum : ${par})`,
    time: (clock) => `Temps : ${clock}`,
    tomorrow: 'Un nouveau casse-tête arrive demain.',
    boardPar: (clock) => `Minimum · ${clock}`,
    boardOver: (n, clock) => `+${n} coups · ${clock}`,
  },
  delivery: {
    hint: 'Touche pour lâcher le cadeau.',
    hintMore: 'Lâche-le un peu avant la cheminée !',
    gold: 'Une cheminée dorée vaut le triple.',
    streak: 'Aucune maison sans cadeau : sinon le combo tombe.',
    keys: 'Espace lâche le cadeau',
    delivered: (n, of) => `Livraisons : ${n} sur ${of} cheminées`,
    perfect: (n) => `En plein milieu : ${n}`,
    combo: (n) => `Meilleur combo : ${n}`,
  },
}

const zh: typeof pt = {
  stall: { label: '冬季攤位', soon: '第二週再來：新遊戲就要到了！' },
  presents: (n) => `+${n} 個聖誕禮物`,
  ice: {
    kicker: '今日謎題',
    goal: (n) => `${n} 步滑到出口`,
    hint: '滑動手指，一路滑到出口。',
    hintMore: '只有岩石和雪地能讓寶可夢停下。',
    par: (n) => `今日最少步數：${n} 步`,
    stuck: '從這裡出不去了。點 ↺ 重新開始！',
    reset: '↺ 重新開始，計時不會歸零。',
    keys: '方向鍵或 WASD 滑動 · R 重新開始',
    medals: { gold: '金牌！步數最少', silver: '銀牌！只差一點', bronze: '銅牌！找到出口了' },
    moves: (n, par) => `${n} 步（最少：${par} 步）`,
    time: (clock) => `時間：${clock}`,
    tomorrow: '明天會有新的謎題。',
    boardPar: (clock) => `最少步數 · ${clock}`,
    boardOver: (n, clock) => `+${n} 步 · ${clock}`,
  },
  delivery: {
    hint: '點一下就投下禮物。',
    hintMore: '在煙囪前一點點放手！',
    gold: '金色煙囪值三倍分數。',
    streak: '別漏掉任何一家：連擊會中斷。',
    keys: '空白鍵投下禮物',
    delivered: (n, of) => `送達：${of} 個煙囪中的 ${n} 個`,
    perfect: (n) => `正中央：${n}`,
    combo: (n) => `最高連擊：${n}`,
  },
}

export const natalGamesWords = natalWords(pt, { en, es, fr, zh })

/** A time as the sheets say it: minutes and seconds (`0:34`). */
export const gameClock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`
