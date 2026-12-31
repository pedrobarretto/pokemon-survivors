/**
 * The words of what keeps runs from always ending in the same build
 * (`game/runChoices.ts`): the price under a level-up's Trocar and Pular, the
 * TM drawn of the ones armed, and Improviso, the bonus for moves found outside
 * the learnset. A table per language (`pt` is the reference); prices and
 * percents come in formatted.
 */
type Words = {
  /** Under Trocar or Pular: what this one costs, or how much ₽ the run is short. */
  cost: (price: string) => string
  short: (missing: string) => string
  /** The shop and the partner select, with two TMs armed: the draw and what makes up for it. */
  drawn: (level: number) => string
  improv: {
    name: string
    /** On a TM card that would count. */
    tag: (percent: string) => string
    /** Under the toast of a move learned that counts: the bonus now. */
    now: (percent: string) => string
    /** The pause menu's line: found moves held, the bonus now and its cap. */
    line: (moves: number, percent: string, cap: string) => string
  }
}

export const RUN_CHOICES_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    cost: (price) => `Custa ${price}`,
    short: (missing) => `Faltam ${missing}`,
    drawn: (level) => `Com duas armadas, a partida sorteia uma delas, que já chega no Nv ${level}. Quer uma TM garantida? Arme só ela.`,
    improv: {
      name: 'Improviso',
      tag: (percent) => `IMPROVISO ${percent}`,
      now: (percent) => `Improviso: ${percent} de dano`,
      line: (n, percent, cap) => `${n === 1 ? '1 golpe achado' : `${n} golpes achados`} fora do repertório: ${percent} de dano (até ${cap}).`,
    },
  },
  en: {
    cost: (price) => `Costs ${price}`,
    short: (missing) => `${missing} short`,
    drawn: (level) => `With two armed, the run draws one of them, and it comes at Lv ${level}. Want a sure TM? Arm just that one.`,
    improv: {
      name: 'Improv',
      tag: (percent) => `IMPROV ${percent}`,
      now: (percent) => `Improv: ${percent} damage`,
      line: (n, percent, cap) => `${n === 1 ? '1 move' : `${n} moves`} found outside your learnset: ${percent} damage (up to ${cap}).`,
    },
  },
  es: {
    cost: (price) => `Cuesta ${price}`,
    short: (missing) => `Faltan ${missing}`,
    drawn: (level) => `Con dos preparadas, la partida sortea una de ellas, que ya llega al Nv ${level}. ¿Quieres una MT segura? Prepara solo esa.`,
    improv: {
      name: 'Improvisación',
      tag: (percent) => `IMPROVISACIÓN ${percent}`,
      now: (percent) => `Improvisación: ${percent} de daño`,
      line: (n, percent, cap) => `${n === 1 ? '1 movimiento hallado' : `${n} movimientos hallados`} fuera de tu repertorio: ${percent} de daño (hasta ${cap}).`,
    },
  },
  fr: {
    cost: (price) => `Coûte ${price}`,
    short: (missing) => `Il manque ${missing}`,
    drawn: (level) => `Avec deux CT équipées, la partie en tire une au sort, qui arrive déjà au Nv ${level}. Tu veux une CT garantie ? N’équipe que celle-là.`,
    improv: {
      name: 'Impro',
      tag: (percent) => `IMPRO ${percent}`,
      now: (percent) => `Impro : ${percent} de dégâts`,
      line: (n, percent, cap) => `${n === 1 ? '1 capacité trouvée' : `${n} capacités trouvées`} hors de ton répertoire : ${percent} de dégâts (jusqu’à ${cap}).`,
    },
  },
  zh: {
    cost: (price) => `花費 ${price}`,
    short: (missing) => `還差 ${missing}`,
    drawn: (level) => `準備兩個時，對局會從中抽出一個，而且一學會就是 Lv ${level}。想要保證拿到某個TM？只準備那一個就好。`,
    improv: {
      name: '即興發揮',
      tag: (percent) => `即興 ${percent}`,
      now: (percent) => `即興發揮：傷害 ${percent}`,
      line: (n, percent, cap) => `持有 ${n} 個在對局中找到、可學招式以外的招式：傷害 ${percent}（上限 ${cap}）。`,
    },
  },
}
