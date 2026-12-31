/**
 * The words of the Pokémon's mastery (`game/mastery.ts`): the partner select's
 * row and tab, the results' chip, the notice of what older runs brought, and
 * the statues. A table per language (`pt` is the reference). Pokémon names
 * stay in English; `*…*` is light markup.
 */
type Words = {
  name: string
  /** The details sheet's tab. */
  tab: string
  /** Runs finished: "12 partidas". */
  runs: (n: string, one: boolean) => string
  /** A milestone's prize, as a list line and as the next prize. */
  bag: (n: number, item: string) => string
  statue: { stone: string; gold: string }
  statues: (n: number) => string
  /** The row's second half: what comes next, and once every milestone is in. */
  next: (prize: string) => string
  done: string
  /** The row's tooltip and spoken label. */
  open: (pokemon: string) => string
  /** The tab: what counts as a run (`min` minutes), what adds up, where the statues are, the title. */
  counts: (min: number) => string
  family: string
  statueNote: string
  titleNote: (at: number, title: string) => string
  got: string
  left: (n: number) => string
  /** The results' chip and a quit run's toast: the count against the next milestone, or the count alone past the last. */
  chip: (runs: string, at: string | null) => string
  /** A milestone just reached, with its prize. */
  reached: (at: number, prize: string) => string
  /** The lobby's notice of the milestones older runs reached. */
  late: { title: string; text: string; where: string; more: (n: number) => string; ok: string }
  /** The statues as furniture, and how they're earned. */
  piece: { stone: (pokemon: string) => string; gold: (pokemon: string) => string }
  earn: (n: number, pokemon: string) => string
  earnNote: string
  title: string
  titleHow: string
  reason: string
}

export const MASTERY_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    name: 'Maestria',
    tab: 'MAESTRIA',
    runs: (n, one) => (one ? '1 partida' : `${n} partidas`),
    bag: (n, item) => `${n}× ${item}`,
    statue: { stone: 'Estátua de pedra', gold: 'Estátua dourada' },
    statues: (n) => (n === 1 ? '1 estátua' : `${n} estátuas`),
    next: (prize) => `Próximo: ${prize}`,
    done: 'Todos os prêmios recebidos!',
    open: (pokemon) => `Maestria de ${pokemon}: ver os prêmios`,
    counts: (min) => `Toda partida de ${min} minutos ou mais conta, ganhando ou não: normal, Desafio do dia, Modo Lendário e co-op. Arena e Dojo não contam.`,
    family: 'As evoluções, a versão shiny e a Shadow do mesmo Pokémon somam juntas.',
    statueNote: 'As estátuas aparecem nos seus móveis da Base Secreta, no Poké Realm.',
    titleNote: (at, title) => `O seu primeiro Pokémon a chegar a ${at} partidas também traz o título *${title}*.`,
    got: 'Recebido',
    left: (n) => (n === 1 ? 'falta 1' : `faltam ${n}`),
    chip: (runs, at) => (at === null ? `Maestria: *${runs}*` : `Maestria: *${runs}*/${at}`),
    reached: (at, prize) => `Maestria ${at}: *${prize}*`,
    late: {
      title: 'Maestria: prêmios atrasados!',
      text: 'Contamos as partidas que você já tinha feito com cada Pokémon. Isto já está com você:',
      where: 'Veja o progresso de cada Pokémon na escolha do parceiro.',
      more: (n) => (n === 1 ? 'e mais 1 Pokémon' : `e mais ${n} Pokémon`),
      ok: 'Legal!',
    },
    piece: { stone: (pokemon) => `Estátua de ${pokemon}`, gold: (pokemon) => `Estátua Dourada de ${pokemon}` },
    earn: (n, pokemon) => `${n} partidas com ${pokemon}`,
    earnNote: 'Esta estátua chega pela maestria do Pokémon. Não está à venda!',
    title: 'Parceiro de Verdade',
    titleHow: 'Fez 50 partidas com o mesmo Pokémon',
    reason: 'Por chegar ao topo da maestria com um Pokémon!',
  },
  en: {
    name: 'Mastery',
    tab: 'MASTERY',
    runs: (n, one) => (one ? '1 run' : `${n} runs`),
    bag: (n, item) => `${n}× ${item}`,
    statue: { stone: 'Stone statue', gold: 'Golden statue' },
    statues: (n) => (n === 1 ? '1 statue' : `${n} statues`),
    next: (prize) => `Next: ${prize}`,
    done: 'Every prize received!',
    open: (pokemon) => `${pokemon}'s mastery: see the prizes`,
    counts: (min) => `Every run of ${min} minutes or more counts, won or lost: regular, Daily Challenge, Legend Mode and co-op. The Arena and the Dojo don't.`,
    family: "The same Pokémon's evolutions, shiny and Shadow all add up together.",
    statueNote: 'The statues show up among your Secret Base furniture, in the Poké Realm.',
    titleNote: (at, title) => `Your first Pokémon to reach ${at} runs also brings the *${title}* title.`,
    got: 'Received',
    left: (n) => `${n} to go`,
    chip: (runs, at) => (at === null ? `Mastery: *${runs}*` : `Mastery: *${runs}*/${at}`),
    reached: (at, prize) => `Mastery ${at}: *${prize}*`,
    late: {
      title: 'Mastery: prizes you had coming!',
      text: 'We counted the runs you had already played with each Pokémon. This is yours already:',
      where: "See each Pokémon's progress where you choose your partner.",
      more: (n) => `and ${n} more Pokémon`,
      ok: 'Nice!',
    },
    piece: { stone: (pokemon) => `${pokemon} Statue`, gold: (pokemon) => `Golden ${pokemon} Statue` },
    earn: (n, pokemon) => `${n} runs with ${pokemon}`,
    earnNote: "This statue comes with the Pokémon's mastery. It isn't for sale!",
    title: 'True Partner',
    titleHow: 'Played 50 runs with the same Pokémon',
    reason: 'For reaching the top of the mastery with a Pokémon!',
  },
  es: {
    name: 'Maestría',
    tab: 'MAESTRÍA',
    runs: (n, one) => (one ? '1 partida' : `${n} partidas`),
    bag: (n, item) => `${n}× ${item}`,
    statue: { stone: 'Estatua de piedra', gold: 'Estatua dorada' },
    statues: (n) => (n === 1 ? '1 estatua' : `${n} estatuas`),
    next: (prize) => `Siguiente: ${prize}`,
    done: '¡Todos los premios recibidos!',
    open: (pokemon) => `Maestría de ${pokemon}: ver los premios`,
    counts: (min) => `Cuenta toda partida de ${min} minutos o más, ganes o no: normal, Desafío del día, Modo Legendario y coop. La Arena y el Dojo no cuentan.`,
    family: 'Las evoluciones, la versión shiny y la Shadow del mismo Pokémon suman juntas.',
    statueNote: 'Las estatuas aparecen entre los muebles de tu base secreta, en el Poké Realm.',
    titleNote: (at, title) => `Tu primer Pokémon en llegar a ${at} partidas también trae el título *${title}*.`,
    got: 'Recibido',
    left: (n) => (n === 1 ? 'falta 1' : `faltan ${n}`),
    chip: (runs, at) => (at === null ? `Maestría: *${runs}*` : `Maestría: *${runs}*/${at}`),
    reached: (at, prize) => `Maestría ${at}: *${prize}*`,
    late: {
      title: '¡Maestría: premios atrasados!',
      text: 'Contamos las partidas que ya habías hecho con cada Pokémon. Esto ya es tuyo:',
      where: 'Mira el progreso de cada Pokémon al elegir compañero.',
      more: (n) => `y ${n} Pokémon más`,
      ok: '¡Genial!',
    },
    piece: { stone: (pokemon) => `Estatua de ${pokemon}`, gold: (pokemon) => `Estatua Dorada de ${pokemon}` },
    earn: (n, pokemon) => `${n} partidas con ${pokemon}`,
    earnNote: 'Esta estatua llega con la maestría del Pokémon. ¡No está a la venta!',
    title: 'Compañero de Verdad',
    titleHow: 'Jugó 50 partidas con el mismo Pokémon',
    reason: '¡Por llegar a la cima de la maestría con un Pokémon!',
  },
  fr: {
    name: 'Maîtrise',
    tab: 'MAÎTRISE',
    runs: (n, one) => (one ? '1 partie' : `${n} parties`),
    bag: (n, item) => `${n}× ${item}`,
    statue: { stone: 'Statue de pierre', gold: 'Statue dorée' },
    statues: (n) => (n === 1 ? '1 statue' : `${n} statues`),
    next: (prize) => `Prochain : ${prize}`,
    done: 'Toutes les récompenses reçues !',
    open: (pokemon) => `Maîtrise de ${pokemon} : voir les récompenses`,
    counts: (min) => `Toute partie de ${min} minutes ou plus compte, gagnée ou non : normale, Défi du jour, Mode Légendaire et coop. L'Arène et le Dojo ne comptent pas.`,
    family: "Les évolutions, la version shiny et la version Shadow d'un même Pokémon s'additionnent.",
    statueNote: 'Les statues apparaissent parmi les meubles de ta base secrète, dans le Poké Realm.',
    titleNote: (at, title) => `Ton premier Pokémon à atteindre ${at} parties apporte aussi le titre *${title}*.`,
    got: 'Reçu',
    left: (n) => `encore ${n}`,
    chip: (runs, at) => (at === null ? `Maîtrise : *${runs}*` : `Maîtrise : *${runs}*/${at}`),
    reached: (at, prize) => `Maîtrise ${at} : *${prize}*`,
    late: {
      title: 'Maîtrise : récompenses en retard !',
      text: 'Nous avons compté les parties que tu avais déjà faites avec chaque Pokémon. Ceci est déjà à toi :',
      where: 'La progression de chaque Pokémon est dans le choix du partenaire.',
      more: (n) => `et ${n} Pokémon de plus`,
      ok: 'Super !',
    },
    piece: { stone: (pokemon) => `Statue de ${pokemon}`, gold: (pokemon) => `Statue dorée de ${pokemon}` },
    earn: (n, pokemon) => `${n} parties avec ${pokemon}`,
    earnNote: "Cette statue vient de la maîtrise du Pokémon. Elle n'est pas à vendre !",
    title: 'Vrai Partenaire',
    titleHow: 'A joué 50 parties avec le même Pokémon',
    reason: 'Pour avoir atteint le sommet de la maîtrise avec un Pokémon !',
  },
  zh: {
    name: '熟練度',
    tab: '熟練度',
    runs: (n) => `${n} 場`,
    bag: (n, item) => `${n}× ${item}`,
    statue: { stone: '石像', gold: '黃金雕像' },
    statues: (n) => `${n} 座雕像`,
    next: (prize) => `下一個獎勵：${prize}`,
    done: '已領取所有獎勵！',
    open: (pokemon) => `${pokemon} 的熟練度：查看獎勵`,
    counts: (min) => `只要遊玩 ${min} 分鐘以上，不論輸贏都算一場：一般模式、每日挑戰、傳說模式和合作模式。競技場與道場不計算。`,
    family: '同一隻寶可夢的進化型、異色與暗影形態會一起累計。',
    statueNote: '雕像會出現在 Poké Realm 秘密基地的家具裡。',
    titleNote: (at, title) => `第一隻達到 ${at} 場的寶可夢還會帶來稱號*「${title}」*。`,
    got: '已領取',
    left: (n) => `還差 ${n} 場`,
    chip: (runs, at) => (at === null ? `熟練度：*${runs}*` : `熟練度：*${runs}*/${at}`),
    reached: (at, prize) => `熟練度 ${at}：*${prize}*`,
    late: {
      title: '熟練度：補發獎勵！',
      text: '我們計算了你之前用每隻寶可夢遊玩的場數。這些獎勵已經是你的了：',
      where: '在選擇夥伴的畫面可以查看每隻寶可夢的進度。',
      more: (n) => `還有 ${n} 隻寶可夢`,
      ok: '太棒了！',
    },
    piece: { stone: (pokemon) => `${pokemon} 石像`, gold: (pokemon) => `${pokemon} 黃金雕像` },
    earn: (n, pokemon) => `用 ${pokemon} 遊玩 ${n} 場`,
    earnNote: '這座雕像要靠寶可夢的熟練度獲得，不販售！',
    title: '真正的夥伴',
    titleHow: '用同一隻寶可夢遊玩了 50 場',
    reason: '獎勵你把一隻寶可夢的熟練度練到最高！',
  },
}
