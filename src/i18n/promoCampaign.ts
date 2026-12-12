import type { GemPromoName } from '../data/gems'

/**
 * The gem promotions' lobby campaign (`ui/promoCampaign.ts`): the sheet that
 * opens once per promotion and the Hoje card, a table per language (`pt` is
 * the reference). `hello` and `title` are each promotion's own; the rest
 * serves any promotion (its name from `gems.promo.names`, its share and time
 * left from `GEM_PROMOS`).
 */
type Words = {
  /** What the speaker says as the sheet opens, in the shop's voice. */
  hello: Record<GemPromoName, string>
  title: Record<GemPromoName, string>
  /** The deal: `pct` more gems on every paid pack, for the same price. */
  deal: (pct: string) => string
  /** The welcome pack is left out of the promotion: it already gives `times`× the Punhado's gems (null: no whole multiple to say). */
  welcomeOut: (times: string | null) => string
  /** What gems buy, a row per kind with its icon. */
  buys: string
  items: { skins: string; skinsLine: string; hats: string; trails: string; titles: string; plates: string; effects: string; emotes: string }
  /** The tag on what only shows in the Arena. */
  arena: string
  looksOnly: string
  /** Patreon: gems every month. */
  patreon: string
  offers: string
  patreonButton: string
  later: string
  /** The Hoje card's line: the share and the time left (`left` is `gems.promo.short`). */
  card: (pct: string, left: string) => string
}

const pt: Words = {
  hello: {
    blackFriday: 'Bem-vindo, bem-vindo! Psiu, segredo de vendedor: é Black Friday na Boutique da Leavanny! As gemas rendem como nunca, pelo mesmo preço!',
    christmas: 'Bem-vindo, bem-vindo! O Natal chegou à Boutique da Leavanny: até o dia 25, todo pacote de gemas rende mais pelo mesmo preço. É o meu presente!',
  },
  title: { blackFriday: 'Black Friday na Boutique', christmas: 'Natal na Boutique' },
  deal: (pct) => `+${pct}% de gemas em todo pacote pago, pelo mesmo preço.`,
  welcomeOut: (times) => (times ? `O Pacote de boas-vindas fica de fora: ele já dá ${times}× as gemas.` : 'O Pacote de boas-vindas fica de fora: ele já tem o seu bônus.'),
  buys: 'O que as gemas compram',
  items: {
    skins: 'Skins',
    skinsLine: 'Redesenham a linha inteira, shiny incluso',
    hats: 'Chapéus',
    trails: 'Rastros',
    titles: 'Títulos',
    plates: 'Placas de nome',
    effects: 'Efeitos',
    emotes: 'Emotes',
  },
  arena: 'Arena',
  looksOnly: 'Tudo só visual: nenhum dá poder.',
  patreon: 'Gemas todo mês com o Patreon',
  offers: 'Ver ofertas',
  patreonButton: 'Conhecer o Patreon',
  later: 'Agora não',
  card: (pct, left) => `+${pct}% gemas · ${left}`,
}

export const PROMO_CAMPAIGN_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt,
  en: {
    hello: {
      blackFriday: 'Welcome, welcome! Psst, a merchant’s secret: it’s Black Friday at Leavanny’s Boutique! Gems go further than ever, for the same price!',
      christmas: 'Welcome, welcome! Christmas has come to Leavanny’s Boutique: until the 25th, every gem pack goes further for the same price. My present to you!',
    },
    title: { blackFriday: 'Black Friday at the Boutique', christmas: 'Christmas at the Boutique' },
    deal: (pct) => `+${pct}% gems on every paid pack, for the same price.`,
    welcomeOut: (times) => (times ? `The Welcome pack sits this one out: it already gives ${times}× the gems.` : 'The Welcome pack sits this one out: it already has its bonus.'),
    buys: 'What gems buy',
    items: {
      skins: 'Skins',
      skinsLine: 'Redraw the whole line, shiny included',
      hats: 'Hats',
      trails: 'Trails',
      titles: 'Titles',
      plates: 'Name plates',
      effects: 'Effects',
      emotes: 'Emotes',
    },
    arena: 'Arena',
    looksOnly: 'All looks: none of it gives power.',
    patreon: 'Gems every month with Patreon',
    offers: 'See the deals',
    patreonButton: 'Check out Patreon',
    later: 'Not now',
    card: (pct, left) => `+${pct}% gems · ${left}`,
  },
  es: {
    hello: {
      blackFriday: '¡Bienvenido, bienvenido! Psst, secreto de comerciante: ¡es Black Friday en la Boutique de Leavanny! ¡Las gemas rinden como nunca, al mismo precio!',
      christmas: '¡Bienvenido, bienvenido! La Navidad llegó a la Boutique de Leavanny: hasta el día 25, cada paquete de gemas rinde más por el mismo precio. ¡Es mi regalo!',
    },
    title: { blackFriday: 'Black Friday en la Boutique', christmas: 'Navidad en la Boutique' },
    deal: (pct) => `+${pct}% de gemas en todo paquete pagado, al mismo precio.`,
    welcomeOut: (times) => (times ? `El Paquete de bienvenida queda fuera: ya da ${times}× las gemas.` : 'El Paquete de bienvenida queda fuera: ya tiene su bono.'),
    buys: 'Lo que compran las gemas',
    items: {
      skins: 'Skins',
      skinsLine: 'Redibujan toda la línea, shiny incluido',
      hats: 'Sombreros',
      trails: 'Rastros',
      titles: 'Títulos',
      plates: 'Placas de nombre',
      effects: 'Efectos',
      emotes: 'Emotes',
    },
    arena: 'Arena',
    looksOnly: 'Todo es visual: nada da poder.',
    patreon: 'Gemas cada mes con Patreon',
    offers: 'Ver ofertas',
    patreonButton: 'Conocer Patreon',
    later: 'Ahora no',
    card: (pct, left) => `+${pct}% gemas · ${left}`,
  },
  fr: {
    hello: {
      blackFriday: 'Bienvenue, bienvenue ! Psst, un secret de marchand : c’est le Black Friday à la Boutique de Leavanny ! Les gemmes rapportent comme jamais, au même prix !',
      christmas: 'Bienvenue, bienvenue ! Noël est arrivé à la Boutique de Leavanny : jusqu’au 25, chaque pack de gemmes rapporte plus pour le même prix. C’est mon cadeau !',
    },
    title: { blackFriday: 'Black Friday à la Boutique', christmas: 'Noël à la Boutique' },
    deal: (pct) => `+${pct} % de gemmes sur chaque pack payant, au même prix.`,
    welcomeOut: (times) => (times ? `Le pack de bienvenue n’en fait pas partie : il donne déjà ${times}× les gemmes.` : 'Le pack de bienvenue n’en fait pas partie : il a déjà son bonus.'),
    buys: 'Ce que les gemmes achètent',
    items: {
      skins: 'Skins',
      skinsLine: 'Redessinent toute la lignée, shiny compris',
      hats: 'Chapeaux',
      trails: 'Traînées',
      titles: 'Titres',
      plates: 'Plaques de nom',
      effects: 'Effets',
      emotes: 'Emotes',
    },
    arena: 'Arène',
    looksOnly: 'Que du style : rien ne donne de puissance.',
    patreon: 'Des gemmes chaque mois avec Patreon',
    offers: 'Voir les offres',
    patreonButton: 'Découvrir Patreon',
    later: 'Pas maintenant',
    card: (pct, left) => `+${pct} % gemmes · ${left}`,
  },
  zh: {
    hello: {
      blackFriday: '歡迎、歡迎！噓，告訴你一個商人的小祕密：Leavanny 的精品店正在辦黑色星期五！同樣的價錢，寶石多更多！',
      christmas: '歡迎、歡迎！聖誕節來到 Leavanny 的精品店了：到 25 日為止，每個寶石包都是同樣的價錢、更多的寶石。這是我送你的禮物！',
    },
    title: { blackFriday: '精品店黑色星期五', christmas: '精品店的聖誕節' },
    deal: (pct) => `所有付費寶石包多送 ${pct}%，價錢不變。`,
    welcomeOut: (times) => (times ? `新手禮包不參加：它本來就給 ${times} 倍的寶石。` : '新手禮包不參加：它本來就有加贈。'),
    buys: '寶石可以買什麼',
    items: {
      skins: '造型皮膚',
      skinsLine: '重繪整條進化線，連異色也有',
      hats: '帽子',
      trails: '軌跡',
      titles: '稱號',
      plates: '名牌',
      effects: '特效',
      emotes: '表情',
    },
    arena: '競技場',
    looksOnly: '全是外觀：不會增加任何能力。',
    patreon: '用 Patreon 每月拿寶石',
    offers: '看優惠',
    patreonButton: '認識 Patreon',
    later: '下次再說',
    card: (pct, left) => `寶石 +${pct}% · ${left}`,
  },
}
