/**
 * The words of the National Dex's milestones (`game/dexMilestones.ts`): the
 * Pokédex's progress line and why a milestone's gift came. A table per
 * language (`pt` is the reference).
 */
type Words = {
  /** The next milestone, in light markup: "Marco de *25%*". */
  next: (percent: number) => string
  /** Entries caught of those it asks for. */
  caught: (n: number, need: number) => string
  /** Every milestone reached. */
  done: string
  /** Gifts of milestones reached, not opened yet. */
  waiting: (n: number) => string
  /** Why the gift came, over the Mystery Gift. */
  reason: (percent: number) => string
  /** The last milestone's title, and how it's earned. */
  title: string
  /** That title as the next milestone's prize. */
  prizeTitle: (title: string) => string
  titleHow: string
}

export const DEX_MILESTONE_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    next: (percent) => `Marco de *${percent}%*`,
    caught: (n, need) => `${n}/${need} capturados`,
    done: 'Todos os marcos de captura alcançados!',
    waiting: (n) => (n > 1 ? `${n} presentes no lobby` : '1 presente no lobby'),
    reason: (percent) => (percent === 100 ? 'Por capturar 100% da Pokédex Nacional!' : `Por capturar ${percent}% da Pokédex Nacional`),
    title: 'Mestre da Pokédex',
    prizeTitle: (title) => `Título ${title}`,
    titleHow: 'Capturou 100% da Pokédex Nacional',
  },
  en: {
    next: (percent) => `*${percent}%* milestone`,
    caught: (n, need) => `${n}/${need} caught`,
    done: 'Every catch milestone reached!',
    waiting: (n) => (n > 1 ? `${n} gifts in the lobby` : '1 gift in the lobby'),
    reason: (percent) => (percent === 100 ? 'For catching 100% of the National Dex!' : `For catching ${percent}% of the National Dex`),
    title: 'Pokédex Master',
    prizeTitle: (title) => `${title} title`,
    titleHow: 'Caught 100% of the National Dex',
  },
  es: {
    next: (percent) => `Meta del *${percent}%*`,
    caught: (n, need) => `${n}/${need} capturados`,
    done: '¡Todas las metas de captura alcanzadas!',
    waiting: (n) => (n > 1 ? `${n} regalos en el lobby` : '1 regalo en el lobby'),
    reason: (percent) => (percent === 100 ? '¡Por capturar el 100% de la Pokédex Nacional!' : `Por capturar el ${percent}% de la Pokédex Nacional`),
    title: 'Maestro(a) de la Pokédex',
    prizeTitle: (title) => `Título ${title}`,
    titleHow: 'Capturó el 100% de la Pokédex Nacional',
  },
  fr: {
    next: (percent) => `Palier *${percent} %*`,
    caught: (n, need) => `${n}/${need} capturés`,
    done: 'Tous les paliers de capture atteints !',
    waiting: (n) => (n > 1 ? `${n} cadeaux dans le lobby` : '1 cadeau dans le lobby'),
    reason: (percent) => (percent === 100 ? 'Pour avoir capturé 100 % du Pokédex National !' : `Pour avoir capturé ${percent} % du Pokédex National`),
    title: 'Maître du Pokédex',
    prizeTitle: (title) => `Titre ${title}`,
    titleHow: 'A capturé 100 % du Pokédex National',
  },
  zh: {
    next: (percent) => `*${percent}%* 里程碑`,
    caught: (n, need) => `已捕捉 ${n}/${need}`,
    done: '已達成所有捕捉里程碑！',
    waiting: (n) => `大廳有 ${n} 份禮物`,
    reason: (percent) => (percent === 100 ? '獎勵你捕捉了全國圖鑑的 100%！' : `獎勵你捕捉了全國圖鑑的 ${percent}%`),
    title: '圖鑑大師',
    prizeTitle: (title) => `稱號「${title}」`,
    titleHow: '捕捉了全國圖鑑的 100%',
  },
}
