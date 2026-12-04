/**
 * What the mini games' own tables ask every game for, for Natal 2026's two
 * (`i18n/natal/minigames.ts` has the rest of their words): the name and the
 * blurb (`minigames.games`), the feats' brags (`minigames.feats`) and the
 * trophies' names (the furniture's). Spread into `pt.ts` and its twins by a
 * line each, so it imports nothing.
 */

/** What every mini game's tables hold, for the two games: name and blurb, the feats' brags and the trophies' names. */
type GameNames = {
  games: Record<'iceSlide' | 'delivery', { name: string; blurb: string }>
  feats: { iceSlide: { par: string }; delivery: { combo25: string; golden5: string } }
  trophies: { iceSlideTrophy: string; deliveryTrophy: string }
}

export const NATAL_GAME_NAMES = {
  pt: {
    games: {
      iceSlide: { name: 'Gelo Liso', blurb: 'Escorregue até a saída no mínimo de movimentos. Um quebra-cabeça novo por dia.' },
      delivery: { name: 'Entrega Expressa', blurb: 'Voe com o Delibird e acerte os presentes nas chaminés.' },
    },
    feats: { iceSlide: { par: 'Gelo Liso no mínimo de movimentos!' }, delivery: { combo25: 'Combo de 25 entregas!', golden5: 'Cinco chaminés douradas numa rodada!' } },
    trophies: { iceSlideTrophy: 'Troféu Floco de Gelo', deliveryTrophy: 'Chaminé de ouro' },
  },
  en: {
    games: {
      iceSlide: { name: 'Slippery Ice', blurb: 'Slide to the way out in the fewest moves. A new puzzle every day.' },
      delivery: { name: 'Express Delivery', blurb: 'Fly with Delibird and drop the presents down the chimneys.' },
    },
    feats: { iceSlide: { par: 'Slippery Ice in the fewest moves!' }, delivery: { combo25: 'A combo of 25 deliveries!', golden5: 'Five golden chimneys in one round!' } },
    trophies: { iceSlideTrophy: 'Snowflake Trophy', deliveryTrophy: 'Golden chimney' },
  },
  es: {
    games: {
      iceSlide: { name: 'Hielo Liso', blurb: 'Resbala hasta la salida con los mínimos movimientos. Un rompecabezas nuevo cada día.' },
      delivery: { name: 'Entrega Exprés', blurb: 'Vuela con Delibird y acierta los regalos en las chimeneas.' },
    },
    feats: { iceSlide: { par: '¡Hielo Liso con el mínimo de movimientos!' }, delivery: { combo25: '¡Combo de 25 entregas!', golden5: '¡Cinco chimeneas doradas en una ronda!' } },
    trophies: { iceSlideTrophy: 'Trofeo Copo de Hielo', deliveryTrophy: 'Chimenea de oro' },
  },
  fr: {
    games: {
      iceSlide: { name: 'Glace Vive', blurb: 'Glisse jusqu’à la sortie en un minimum de coups. Un nouveau casse-tête chaque jour.' },
      delivery: { name: 'Livraison Express', blurb: 'Vole avec Delibird et lâche les cadeaux dans les cheminées.' },
    },
    feats: { iceSlide: { par: 'Glace Vive en un minimum de coups !' }, delivery: { combo25: 'Un combo de 25 livraisons !', golden5: 'Cinq cheminées dorées en une manche !' } },
    trophies: { iceSlideTrophy: 'Trophée Flocon', deliveryTrophy: 'Cheminée en or' },
  },
  zh: {
    games: {
      iceSlide: { name: '滑冰迷宮', blurb: '用最少的步數滑到出口。每天一道新謎題。' },
      delivery: { name: '特快配送', blurb: '和 Delibird 一起飛，把禮物投進煙囪。' },
    },
    feats: { iceSlide: { par: '以最少步數通過滑冰迷宮！' }, delivery: { combo25: '連續送達 25 份禮物！', golden5: '一局投中五個金色煙囪！' } },
    trophies: { iceSlideTrophy: '冰晶獎盃', deliveryTrophy: '黃金煙囪' },
  },
} as const satisfies Record<'pt' | 'en' | 'es' | 'fr' | 'zh', GameNames>
