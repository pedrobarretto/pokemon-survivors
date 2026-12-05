import { natalWords } from './words'

/**
 * Natal 2026's words for what ties its fronts together (WAV-264): the
 * chalet's doors to the Presentes de Natal sheet and the Caça da Nevasca, a
 * present of the day that holds a piece of furniture, the community tree's
 * way to the goal, and the Recados that pay presents. The Estampas' own
 * words are the book's (`i18n/realmStamps/`).
 */
const pt = {
  /** Under a piece of furniture that came out of a present of the day: where it went. */
  furniture: 'Já está entre os móveis da sua base.',
  sack: {
    /** The chalet's door to the Presentes de Natal sheet, read aloud (the sack's own name is the economy's, `card.name`). */
    door: (left: string) => `Saco do Delibird: ${left} presentes para gastar`,
  },
  hunt: {
    door: (n: number, of: number) => `Caça da Nevasca: ${n} de ${of} chefes vencidos`,
    /** The same once the hunt's second lap shows (`difficulty`: the level's name). */
    doorNightmare: (n: number, of: number, difficulty: string) => `Caça da Nevasca, segunda volta: ${n} de ${of} chefes vencidos no ${difficulty}`,
  },
  tree: {
    /** The tree's sheet: on to the Meta da comunidade. */
    goal: 'Ver a meta',
  },
  errands: {
    /** A Recado that pays presents too: on its note, and as it's collected. */
    pay: (n: string) => `+${n}`,
    paid: (coins: string, presents: string) => `+₽${coins} e +${presents} presentes`,
    label: (coins: string, presents: string) => `₽${coins} e ${presents} presentes`,
  },
}

export const linkWords = natalWords(pt, {
  en: {
    furniture: 'It’s among your base’s furniture already.',
    sack: {
      door: (left) => `Delibird’s Sack: ${left} presents to spend`,
    },
    hunt: {
      door: (n, of) => `Blizzard Hunt: ${n} of ${of} bosses beaten`,
      doorNightmare: (n, of, difficulty) => `Blizzard Hunt, second lap: ${n} of ${of} bosses beaten on ${difficulty}`,
    },
    tree: {
      goal: 'See the goal',
    },
    errands: {
      pay: (n) => `+${n}`,
      paid: (coins, presents) => `+₽${coins} and +${presents} presents`,
      label: (coins, presents) => `₽${coins} and ${presents} presents`,
    },
  },
  es: {
    furniture: 'Ya está entre los muebles de tu base.',
    sack: {
      door: (left) => `Saco de Delibird: ${left} regalos para gastar`,
    },
    hunt: {
      door: (n, of) => `Caza de la Ventisca: ${n} de ${of} jefes vencidos`,
      doorNightmare: (n, of, difficulty) => `Caza de la Ventisca, segunda vuelta: ${n} de ${of} jefes vencidos en ${difficulty}`,
    },
    tree: {
      goal: 'Ver la meta',
    },
    errands: {
      pay: (n) => `+${n}`,
      paid: (coins, presents) => `+₽${coins} y +${presents} regalos`,
      label: (coins, presents) => `₽${coins} y ${presents} regalos`,
    },
  },
  fr: {
    furniture: 'Il est déjà parmi les meubles de votre base.',
    sack: {
      door: (left) => `Sac de Delibird : ${left} cadeaux à dépenser`,
    },
    hunt: {
      door: (n, of) => `Chasse du Blizzard : ${n} boss vaincus sur ${of}`,
      doorNightmare: (n, of, difficulty) => `Chasse du Blizzard, second tour : ${n} boss vaincus sur ${of} en ${difficulty}`,
    },
    tree: {
      goal: 'Voir l’objectif',
    },
    errands: {
      pay: (n) => `+${n}`,
      paid: (coins, presents) => `+₽${coins} et +${presents} cadeaux`,
      label: (coins, presents) => `₽${coins} et ${presents} cadeaux`,
    },
  },
  zh: {
    furniture: '已經放進你基地的家具裡了。',
    sack: {
      door: (left) => `Delibird的禮物袋：可花用${left}個禮物`,
    },
    hunt: {
      door: (n, of) => `暴風雪狩獵：已擊敗 ${n}／${of} 隻頭目`,
      doorNightmare: (n, of, difficulty) => `暴風雪狩獵第二輪：已在${difficulty}難度擊敗 ${n}／${of} 隻頭目`,
    },
    tree: {
      goal: '查看目標',
    },
    errands: {
      pay: (n) => `+${n}`,
      paid: (coins, presents) => `+₽${coins}、+${presents} 個禮物`,
      label: (coins, presents) => `₽${coins} 和 ${presents} 個禮物`,
    },
  },
})
