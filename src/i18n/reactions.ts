import type { FamilyItemId } from '../game/itemKitRules'

/**
 * The words of the items moves react to (`game/itemKitRules.ts`): the toast
 * as a reaction comes on, the move card's line and the site's guide. A table
 * per language (`pt` is the reference); item and move names come from the
 * data and stay in English, numbers from the rules.
 */
type Words = {
  /** The move card's label: "Reage com [Scope Lens] no máx." */
  reacts: string
  /** A reaction that's on, in place of the level it needs. */
  on: string
  /** The toast as an item reaches its max with a move of its family held (or the move comes after). */
  lit: (item: string, effect: string) => string
  /** What each item makes the moves of its family do, at its max. */
  effects: Record<FamilyItemId, string>
  /** Each item's kind of move, for the guide's table. */
  families: Record<FamilyItemId, string>
  guide: { title: string; text: string; familyHead: string; reactionHead: string; movesHead: string }
}

export const REACTION_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    reacts: 'Reage com',
    on: 'LIGADO',
    lit: (item, effect) => `*${item}* no máximo! ${effect}`,
    effects: {
      scopeLens: 'Críticos dos golpes cortantes acertam mais 2 inimigos ao lado.',
      rockyHelmet: 'Levar um golpe recarrega seus socos na hora.',
      razorFang: 'Derrotar com uma mordida atordoa os inimigos ao lado.',
      shellBell: 'Quando o sino toca, seus golpes de som ecoam.',
    },
    families: { scopeLens: 'Cortantes', rockyHelmet: 'Socos', razorFang: 'Mordidas', shellBell: 'Som' },
    guide: {
      title: 'Golpes que reagem a um item',
      text: 'Quatro itens têm um efeito próprio e combinam com um tipo de golpe. No nível máximo, eles mudam como esses golpes agem, inclusive os golpes assinatura e os de TM, que não evoluem. O item só aparece para quem aprende ou já tem um golpe do tipo, e não aparece na Arena.',
      familyHead: 'Golpes',
      reactionHead: 'No nível máximo',
      movesHead: 'Quais reagem',
    },
  },
  en: {
    reacts: 'Reacts to',
    on: 'ON',
    lit: (item, effect) => `*${item}* maxed out! ${effect}`,
    effects: {
      scopeLens: 'Slicing moves’ critical hits cut 2 more foes nearby.',
      rockyHelmet: 'Taking a hit recharges your punches at once.',
      razorFang: 'Knocking a foe out with a bite stuns the ones nearby.',
      shellBell: 'When the bell tolls, your sound moves echo.',
    },
    families: { scopeLens: 'Slicing', rockyHelmet: 'Punches', razorFang: 'Bites', shellBell: 'Sound' },
    guide: {
      title: 'Moves that react to an item',
      text: 'Four items have an effect of their own and pair with a kind of move. At max level they change how those moves act, signature and TM moves included, which never evolve. The item only shows up if your Pokémon learns or already has a move of that kind, and never in the Arena.',
      familyHead: 'Moves',
      reactionHead: 'At max level',
      movesHead: 'Which ones react',
    },
  },
  es: {
    reacts: 'Reacciona con',
    on: 'ACTIVO',
    lit: (item, effect) => `¡*${item}* al máximo! ${effect}`,
    effects: {
      scopeLens: 'Los críticos de los movimientos cortantes alcanzan a 2 enemigos más cercanos.',
      rockyHelmet: 'Recibir un golpe recarga tus puñetazos al instante.',
      razorFang: 'Derrotar con un mordisco aturde a los enemigos cercanos.',
      shellBell: 'Cuando suena la campana, tus movimientos de sonido hacen eco.',
    },
    families: { scopeLens: 'Cortantes', rockyHelmet: 'Puñetazos', razorFang: 'Mordiscos', shellBell: 'Sonido' },
    guide: {
      title: 'Movimientos que reaccionan a un objeto',
      text: 'Cuatro objetos tienen un efecto propio y combinan con un tipo de movimiento. Al nivel máximo cambian cómo actúan esos movimientos, incluidos los movimientos firma y los de MT, que no evolucionan. El objeto solo aparece si tu Pokémon aprende o ya tiene un movimiento de ese tipo, y nunca en la Arena.',
      familyHead: 'Movimientos',
      reactionHead: 'Al nivel máximo',
      movesHead: 'Cuáles reaccionan',
    },
  },
  fr: {
    reacts: 'Réagit à',
    on: 'ACTIF',
    lit: (item, effect) => `*${item}* au max ! ${effect}`,
    effects: {
      scopeLens: 'Les coups critiques des capacités tranchantes touchent 2 ennemis proches de plus.',
      rockyHelmet: 'Prendre un coup recharge aussitôt tes coups de poing.',
      razorFang: 'Mettre un ennemi K.O. d’une morsure étourdit ceux d’à côté.',
      shellBell: 'Quand le grelot sonne, tes capacités sonores font écho.',
    },
    families: { scopeLens: 'Tranchantes', rockyHelmet: 'Coups de poing', razorFang: 'Morsures', shellBell: 'Sonores' },
    guide: {
      title: 'Capacités qui réagissent à un objet',
      text: 'Quatre objets ont un effet bien à eux et vont avec un genre de capacités. Au niveau max, ils changent la façon dont ces capacités agissent, y compris les capacités signature et de CT, qui n’évoluent pas. L’objet n’apparaît que si ton Pokémon apprend ou possède déjà une capacité de ce genre, et jamais dans l’Arène.',
      familyHead: 'Capacités',
      reactionHead: 'Au niveau max',
      movesHead: 'Lesquelles réagissent',
    },
  },
  zh: {
    reacts: '呼應道具',
    on: '已生效',
    lit: (item, effect) => `*${item}* 已滿級！${effect}`,
    effects: {
      scopeLens: '切割類招式的會心一擊會再砍中旁邊2個敵人。',
      rockyHelmet: '受到攻擊時，拳類招式立刻完成冷卻。',
      razorFang: '用啃咬類招式擊倒敵人時，旁邊的敵人會畏縮。',
      shellBell: '鈴聲響起時，聲音類招式會產生回音。',
    },
    families: { scopeLens: '切割類', rockyHelmet: '拳類', razorFang: '啃咬類', shellBell: '聲音類' },
    guide: {
      title: '會呼應道具的招式',
      text: '有四種道具擁有獨特效果，並各自搭配一類招式。升到滿級後，它們會改變這類招式的表現，連不會進化的招牌招式和 TM 招式也包括在內。只有當你的寶可夢會學到或已經擁有該類招式時，道具才會出現；競技場中不會出現。',
      familyHead: '招式',
      reactionHead: '滿級效果',
      movesHead: '哪些招式會呼應',
    },
  },
}
