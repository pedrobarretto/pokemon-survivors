import type { XmasOrigin } from '../../data/christmasLooks'
import type { LookBundleId } from '../../data/lookBundles'
import { natalWords } from './words'

/**
 * The words of Natal 2026's looks (`data/christmasLooks.ts`): the Boutique's
 * featured collection (`ui/xmasShop.ts`), where each piece that isn't sold
 * comes from, its two packs (`LOOK_BUNDLES`), and the gift box's line for a look that
 * comes as a present (`cosmetic` gifts, `ui/gifts.ts`). The pieces' own names
 * live with their kind's (`wearables`, `arenaEffects`, `mart.styles`).
 * Dates come in already written for the language. `*…*` is the gift box's bold.
 */
const pt = {
  gift: {
    /** A look came out of a present: `signedIn` tells where to wear it, a guest that it waits for the account. */
    look: (name: string, signedIn: boolean) => (signedIn ? `Novo visual: *${name}*! Vista na Boutique da Leavanny.` : `Novo visual: *${name}*! Entre na sua conta para vestir na Boutique.`),
    /** A look this build's catalog doesn't have yet. */
    unknown: 'Um *visual novo*! Atualize o jogo para vê-lo na Boutique.',
  },
  collection: {
    title: 'Coleção de Natal',
    /** Under the title: the collection's last day in the shop. */
    until: (date: string) => `Na loja até ${date}. Depois, só no Natal que vem.`,
    /** How much of it the account has. */
    have: (n: number, of: number) => `${n} de ${of}`,
    haveLabel: 'Sua coleção',
    /** The row of the Trainer Card's styles. */
    styles: 'Para o Trainer Card',
    kinds: { frame: 'Moldura', background: 'Fundo', wallpaper: 'Papel de parede' },
    owned: 'Seu',
    /** A piece's tag when it isn't sold: where it comes from. */
    origin: { daily: 'Presente do dia', sack: 'Saco do Delibird', goal: 'Meta da comunidade', hunt: 'Caça da Nevasca', nightmare: 'Caça no Pesadelo' } satisfies Record<XmasOrigin, string>,
    /** The same, as a sentence under the chosen piece. */
    how: {
      daily: 'Não se vende: vem num dos presentes do dia, no Chalé do Delibird.',
      sack: 'Não se vende: vem do Saco do Delibird. Junte presentes nas partidas.',
      goal: 'Não se vende: é um presente para todos quando a comunidade alcança a meta.',
      hunt: 'Não se vende: é de quem vencer todos os chefes da Caça da Nevasca.',
      nightmare: 'Não se vende: é de quem vencer os dez chefes da Caça da Nevasca no Pesadelo.',
    } satisfies Record<XmasOrigin, string>,
  },
  packs: {
    christmasCollection: { name: 'Coleção Completa', confirm: (n: number, price: string) => `Comprar a Coleção Completa (${n} ${n === 1 ? 'visual' : 'visuais'}) por ${price} gemas?`, bought: 'A Coleção Completa é sua! Já está tudo no seu Visual.' },
    christmasPack: { name: 'Pacote de Natal', confirm: (n: number, price: string) => `Comprar o Pacote de Natal (${n} ${n === 1 ? 'visual' : 'visuais'}) por ${price} gemas?`, bought: 'O Pacote de Natal é seu! Já está tudo no seu Visual.' },
  } satisfies Record<LookBundleId, unknown>,
  pack: {
    /** How many skins a pack brings; its other looks go by name after it. */
    skins: (n: number) => `${n} skins`,
    /** Against its looks bought one by one: the gems saved, and the badge's percent off. */
    saves: (n: string) => `Economize ${n}`,
    off: (pct: number) => `−${pct}%`,
    /** What the looks the account already owns took off the pack's price. */
    less: (n: string) => `−${n} pelo que você já tem`,
    complete: 'Completo',
  },
  skins: {
    /** The Christmas skins' heading (the Loja's row, the Skins page's group), and the row's button to all of them. */
    title: 'Skins de Natal',
    all: (n: number) => `Ver as ${n}`,
    /** The heading over the collection's other looks. */
    looks: 'Chapéus e efeitos',
    /** A skin whose Pokémon the player doesn't have yet. */
    lacks: (name: string) => `Você ainda não tem ${name}`,
    /** The lobby's line under the Boutique, while they're on sale. */
    lobby: (date: string) => `Skins de Natal até ${date}`,
  },
}

export const xmasLookWords = natalWords(pt, {
  en: {
    gift: {
      look: (name, signedIn) => (signedIn ? `New look: *${name}*! Wear it at Leavanny’s Boutique.` : `New look: *${name}*! Sign in to wear it at the Boutique.`),
      unknown: 'A *new look*! Update the game to see it at the Boutique.',
    },
    collection: {
      title: 'Christmas Collection',
      until: (date) => `In the shop until ${date}. After that, only next Christmas.`,
      have: (n, of) => `${n} of ${of}`,
      haveLabel: 'Your collection',
      styles: 'For the Trainer Card',
      kinds: { frame: 'Frame', background: 'Background', wallpaper: 'Wallpaper' },
      owned: 'Yours',
      origin: { daily: 'Daily present', sack: 'Delibird’s Sack', goal: 'Community goal', hunt: 'Blizzard Hunt', nightmare: 'Hunt on Nightmare' },
      how: {
        daily: 'Not for sale: it comes in one of the daily presents, at Delibird’s Chalet.',
        sack: 'Not for sale: it comes from Delibird’s Sack. Collect presents in your runs.',
        goal: 'Not for sale: a present for everyone when the community reaches the goal.',
        hunt: 'Not for sale: it goes to whoever beats every boss of the Blizzard Hunt.',
        nightmare: 'Not for sale: it goes to whoever beats all ten bosses of the Blizzard Hunt on Nightmare.',
      },
    },
    packs: {
      christmasCollection: { name: 'Complete Collection', confirm: (n, price) => `Buy the Complete Collection (${n} ${n === 1 ? 'look' : 'looks'}) for ${price} gems?`, bought: 'The Complete Collection is yours! It’s all in your Looks.' },
      christmasPack: { name: 'Christmas Pack', confirm: (n, price) => `Buy the Christmas Pack (${n} ${n === 1 ? 'look' : 'looks'}) for ${price} gems?`, bought: 'The Christmas Pack is yours! It’s all in your Looks.' },
    },
    pack: {
      skins: (n) => `${n} skins`,
      saves: (n) => `Save ${n}`,
      off: (pct) => `−${pct}%`,
      less: (n) => `−${n} for what you already own`,
      complete: 'Complete',
    },
    skins: {
      title: 'Christmas skins',
      all: (n) => `See all ${n}`,
      looks: 'Hats and effects',
      lacks: (name) => `You don’t have ${name} yet`,
      lobby: (date) => `Christmas skins until ${date}`,
    },
  },
  es: {
    gift: {
      look: (name, signedIn) => (signedIn ? `Nuevo look: *${name}*. ¡Póntelo en la Boutique de Leavanny!` : `Nuevo look: *${name}*. Inicia sesión para ponértelo en la Boutique.`),
      unknown: '¡Un *look nuevo*! Actualiza el juego para verlo en la Boutique.',
    },
    collection: {
      title: 'Colección de Navidad',
      until: (date) => `En la tienda hasta el ${date}. Después, solo la próxima Navidad.`,
      have: (n, of) => `${n} de ${of}`,
      haveLabel: 'Tu colección',
      styles: 'Para la Trainer Card',
      kinds: { frame: 'Marco', background: 'Fondo', wallpaper: 'Fondo del PC' },
      owned: 'Tuyo',
      origin: { daily: 'Regalo del día', sack: 'Saco de Delibird', goal: 'Meta de la comunidad', hunt: 'Caza de la Ventisca', nightmare: 'Caza en Pesadilla' },
      how: {
        daily: 'No se vende: viene en uno de los regalos del día, en el Chalet de Delibird.',
        sack: 'No se vende: viene del Saco de Delibird. Junta regalos en tus partidas.',
        goal: 'No se vende: es un regalo para todos cuando la comunidad alcanza la meta.',
        hunt: 'No se vende: es de quien venza a todos los jefes de la Caza de la Ventisca.',
        nightmare: 'No se vende: es de quien venza a los diez jefes de la Caza de la Ventisca en Pesadilla.',
      },
    },
    packs: {
      christmasCollection: { name: 'Colección completa', confirm: (n, price) => `¿Comprar la Colección completa (${n} ${n === 1 ? 'look' : 'looks'}) por ${price} gemas?`, bought: '¡La Colección completa es tuya! Ya está todo en tu Visual.' },
      christmasPack: { name: 'Paquete de Navidad', confirm: (n, price) => `¿Comprar el Paquete de Navidad (${n} ${n === 1 ? 'look' : 'looks'}) por ${price} gemas?`, bought: '¡El Paquete de Navidad es tuyo! Ya está todo en tu Visual.' },
    },
    pack: {
      skins: (n) => `${n} skins`,
      saves: (n) => `Ahorra ${n}`,
      off: (pct) => `−${pct}%`,
      less: (n) => `−${n} por lo que ya tienes`,
      complete: 'Completo',
    },
    skins: {
      title: 'Skins de Navidad',
      all: (n) => `Ver las ${n}`,
      looks: 'Sombreros y efectos',
      lacks: (name) => `Todavía no tienes a ${name}`,
      lobby: (date) => `Skins de Navidad hasta el ${date}`,
    },
  },
  fr: {
    gift: {
      look: (name, signedIn) => (signedIn ? `Nouveau look : *${name}* ! Porte-le à la Boutique de Leavanny.` : `Nouveau look : *${name}* ! Connecte-toi pour le porter à la Boutique.`),
      unknown: 'Un *nouveau look* ! Mets le jeu à jour pour le voir à la Boutique.',
    },
    collection: {
      title: 'Collection de Noël',
      until: (date) => `En boutique jusqu’au ${date}. Ensuite, seulement à Noël prochain.`,
      have: (n, of) => `${n} sur ${of}`,
      haveLabel: 'Ta collection',
      styles: 'Pour la Trainer Card',
      kinds: { frame: 'Cadre', background: 'Fond', wallpaper: 'Fond du PC' },
      owned: 'À toi',
      origin: { daily: 'Cadeau du jour', sack: 'Sac de Delibird', goal: 'Objectif commun', hunt: 'Chasse du Blizzard', nightmare: 'Chasse en Cauchemar' },
      how: {
        daily: 'Pas en vente : il vient dans l’un des cadeaux du jour, au Chalet de Delibird.',
        sack: 'Pas en vente : il vient du Sac de Delibird. Ramasse des cadeaux dans tes parties.',
        goal: 'Pas en vente : c’est un cadeau pour tous quand la communauté atteint l’objectif.',
        hunt: 'Pas en vente : il revient à qui bat tous les boss de la Chasse du Blizzard.',
        nightmare: 'Pas en vente : il revient à qui bat les dix boss de la Chasse du Blizzard en Cauchemar.',
      },
    },
    packs: {
      christmasCollection: { name: 'Collection complète', confirm: (n, price) => `Acheter la Collection complète (${n} ${n === 1 ? 'look' : 'looks'}) pour ${price} gemmes ?`, bought: 'La Collection complète est à toi ! Tout est dans ton Look.' },
      christmasPack: { name: 'Pack de Noël', confirm: (n, price) => `Acheter le Pack de Noël (${n} ${n === 1 ? 'look' : 'looks'}) pour ${price} gemmes ?`, bought: 'Le Pack de Noël est à toi ! Tout est dans ton Look.' },
    },
    pack: {
      skins: (n) => `${n} skins`,
      saves: (n) => `Économise ${n}`,
      off: (pct) => `−${pct} %`,
      less: (n) => `−${n} pour ce que tu as déjà`,
      complete: 'Complet',
    },
    skins: {
      title: 'Skins de Noël',
      all: (n) => `Voir les ${n}`,
      looks: 'Chapeaux et effets',
      lacks: (name) => `Tu n’as pas encore ${name}`,
      lobby: (date) => `Skins de Noël jusqu’au ${date}`,
    },
  },
  zh: {
    gift: {
      look: (name, signedIn) => (signedIn ? `新造型：*${name}*！到 Leavanny 的精品店穿上吧。` : `新造型：*${name}*！登入帳號後就能在精品店穿上。`),
      unknown: '一個*新造型*！更新遊戲後就能在精品店看到。',
    },
    collection: {
      title: '聖誕系列',
      until: (date) => `販售到 ${date}，之後要等明年聖誕節。`,
      have: (n, of) => `${n} / ${of}`,
      haveLabel: '你的收藏',
      styles: '訓練家卡片用',
      kinds: { frame: '邊框', background: '背景', wallpaper: '桌布' },
      owned: '已擁有',
      origin: { daily: '每日禮物', sack: 'Delibird 的袋子', goal: '社群目標', hunt: '暴風雪狩獵', nightmare: '惡夢狩獵' },
      how: {
        daily: '不販售：會出現在 Delibird 小屋的每日禮物裡。',
        sack: '不販售：來自 Delibird 的袋子。在對戰中收集禮物吧。',
        goal: '不販售：社群達成目標時，大家都會收到的禮物。',
        hunt: '不販售：送給打倒暴風雪狩獵所有頭目的人。',
        nightmare: '不販售：送給在惡夢難度打倒暴風雪狩獵十隻頭目的人。',
      },
    },
    packs: {
      christmasCollection: { name: '完整收藏', confirm: (n, price) => `要用 ${price} 寶石購買完整收藏（${n} 個造型）嗎？`, bought: '完整收藏是你的了！全都放進你的造型裡了。' },
      christmasPack: { name: '聖誕禮包', confirm: (n, price) => `要用 ${price} 寶石購買聖誕禮包（${n} 個造型）嗎？`, bought: '聖誕禮包是你的了！全都放進你的造型裡了。' },
    },
    pack: {
      skins: (n) => `${n} 款皮膚`,
      saves: (n) => `省下 ${n}`,
      off: (pct) => `−${pct}%`,
      less: (n) => `已擁有的部分 −${n}`,
      complete: '已收齊',
    },
    skins: {
      title: '聖誕皮膚',
      all: (n) => `查看全部 ${n} 款`,
      looks: '帽子與特效',
      lacks: (name) => `你還沒有 ${name}`,
      lobby: (date) => `聖誕皮膚販售到 ${date}`,
    },
  },
})
