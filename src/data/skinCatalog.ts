import { XMAS_SALE } from './christmasLooks'
import type { CosmeticBase } from './cosmetics'

/**
 * Skins: a species' Walk, Idle and Hurt sheets redrawn (`src/data/skins/<id>.json`,
 * baked into `public/assets/skins/<id>/<dex>/`, the shiny's in a `shiny/`
 * below, by `npm run skins`), sold in the gem shop (`data/cosmetics.ts`
 * spreads them into the catalog). One buy dresses every stage of the line it
 * covers (`dexes`, its source's variants): the player's own Pokémon draws in
 * the skin whenever its species is one of them, in every mode; any other form
 * (a Mega, a Primal) draws as it is. A gift skin (`price: null`) is never
 * sold: the shop shows it, and its line, only to the accounts that own it. A look holds at most one skin per `line`
 * (`Look.skins`). Only the dex numbers live here, so the game never loads the
 * sources; `skinCatalog.test.ts` checks them against the sources and the
 * baked sheets. Names live in i18n (`skins`).
 */

/** The day the skins and their bundles go on sale (Brasília), and the launch offers' first. */
export const SKIN_LAUNCH = '2026-11-05'

/** How many days the seasons' launch offers (`SKIN_BUNDLES`, `days`) stay on sale from `SKIN_LAUNCH`. */
export const SKIN_OFFER_DAYS = 14

/**
 * The series: the seasons (each 3-stage and 2-stage grass line wears sakura,
 * autumn and winter) and Natal 2026's `christmas`, whose skins go on sale as
 * the event opens (`CHRISTMAS.from`).
 */
export const SEASONS = ['sakura', 'autumn', 'winter'] as const

/** A skin's series: one of the grass lines' seasons, or an event's collection (`christmas`: Natal 2026's, on sale from the event's opening). */
export type Season = (typeof SEASONS)[number] | 'christmas'

/** A skin's series (`Season`, the event's included). */
export type SkinSeries = Season

/**
 * `line`: the evolution line it dresses, by its first stage's `PlayableId`
 * (the look's one-skin-per-line key); `dexes`: the stages it covers;
 * `season`: its series, for the bundles.
 */
export type SkinDef = CosmeticBase & { slot: 'skin'; line: string; dexes: readonly number[]; season?: SkinSeries }

const at = { slot: 'skin', from: SKIN_LAUNCH } as const

export const SKINS = {
  /* ---------- Legendary ---------- */
  charmanderSuit: { ...at, rarity: 'legendary', line: 'charmander', dexes: [4, 5, 6] },
  squirtleNinja: { ...at, rarity: 'legendary', line: 'squirtle', dexes: [7, 8, 9] },
  torchicGi: { ...at, rarity: 'legendary', line: 'torchic', dexes: [255, 256, 257] },
  froakieSuit: { ...at, rarity: 'legendary', line: 'froakie', dexes: [656, 657, 658] },
  scorbunnySuit: { ...at, rarity: 'legendary', line: 'scorbunny', dexes: [813, 814, 815] },

  /* ---------- Epic ---------- */
  gengarSuit: { ...at, rarity: 'epic', price: 750, line: 'gastly', dexes: [94] },
  froakieDart: { ...at, rarity: 'epic', price: 750, line: 'froakie', dexes: [656, 657, 658] },
  rioluSuit: { ...at, rarity: 'epic', price: 750, line: 'riolu', dexes: [447, 448] },
  rayquazaCelestial: { ...at, rarity: 'epic', line: 'rayquaza', dexes: [384] },
  groudonObsidian: { ...at, rarity: 'epic', line: 'groudon', dexes: [383] },

  /* ---------- Natal 2026: on sale with the Christmas collection (`XMAS_SALE`) at 400 each, all of them in the Coleção Completa, back next Christmas ---------- */
  /** Santa's hat, open red coat with white fur trim and the belt for Snorlax; the hat and a little jacket for Munchlax. */
  snorlaxSanta: { slot: 'skin', rarity: 'epic', price: 400, line: 'munchlax', dexes: [446, 143], season: 'christmas', ...XMAS_SALE },
  /** A Santa hat between the ears and a green Christmas sweater, down to Pichu. */
  pikachuXmas: { slot: 'skin', rarity: 'epic', price: 400, line: 'pichu', dexes: [172, 25, 26], season: 'christmas', ...XMAS_SALE },
  /** An elf's green hat with a bell, a collar and cuffs or boots, down to Gastly. */
  gengarElf: { slot: 'skin', rarity: 'epic', price: 400, line: 'gastly', dexes: [92, 93, 94], season: 'christmas', ...XMAS_SALE },
  /** The Christmas tree the Realm's grove made of Sudowoodo: a star on its head, tinsel and lights down its trunk, a bauble under each green hand; a star, baubles and a string of lights for Bonsly, the sapling. Outside the Pacote de Natal. */
  sudowoodoTree: { slot: 'skin', rarity: 'epic', price: 400, line: 'bonsly', dexes: [438, 185], season: 'christmas', ...XMAS_SALE },
  /** A gingerbread cookie: the back baked brown, the belly a lighter biscuit, white icing piped along the back and at the paws, red and green candy buttons down the belly. The flames stay fire. Outside the Pacote de Natal. */
  cyndaquilGingerbread: { slot: 'skin', rarity: 'epic', price: 400, line: 'cyndaquil', dexes: [155, 156, 157], season: 'christmas', ...XMAS_SALE },
  /** Bundled up for the snow: a thick red scarf with a white fringe, its knot at the nape, and white earmuffs over the cheek gills on a red band that passes the head fin, on all three stages. Outside the Pacote de Natal. */
  mudkipScarf: { slot: 'skin', rarity: 'epic', price: 400, line: 'mudkip', dexes: [258, 259, 260], season: 'christmas', ...XMAS_SALE },
  /** The shell wrapped as a present: red paper, a gold ribbon crossing it and a bow on the back, belly included; the body stays. */
  squirtleGift: { slot: 'skin', rarity: 'epic', price: 400, line: 'squirtle', dexes: [7, 8, 9], season: 'christmas', ...XMAS_SALE },
  /** Winter knitwear: a green wool beanie with a cream cuff and pompom and a red-and-green striped scarf, on all three stages; Charizard's beanie sits over its horns. Outside the Pacote de Natal. */
  charmanderKnit: { slot: 'skin', rarity: 'epic', price: 400, line: 'charmander', dexes: [4, 5, 6], season: 'christmas', ...XMAS_SALE },
  /** A nutcracker soldier: a black shako with a gold band, a red jacket with gold buttons, white cuffs and hem; Croconaw's and Feraligatr's crest is the shako's plume. */
  totodileNutcracker: { slot: 'skin', rarity: 'epic', price: 400, line: 'totodile', dexes: [158, 159, 160], season: 'christmas', ...XMAS_SALE },
  /** Royalty in Santa's red: an open mantle with a white fur collar and hem and a gold bell at the throat, longer at each stage, Empoleon's down to its feet; the heads stay bare, the crest for a crown. Outside the Pacote de Natal. */
  piplupMantle: { slot: 'skin', rarity: 'epic', price: 400, line: 'piplup', dexes: [393, 394, 395], season: 'christmas', ...XMAS_SALE },
  /** A string of Christmas lights wound on, blinking as it moves, the tail's orb a gold bauble; Ampharos wears a red bow and, on its tail, the tree's star. Outside the Pacote de Natal. */
  mareepLights: { slot: 'skin', rarity: 'epic', price: 400, line: 'mareep', dexes: [179, 180, 181], season: 'christmas', ...XMAS_SALE },
  /** The sleigh's reindeer dog: a red harness with gold jingle bells, a green collar with a bigger bell and Rudolph's red nose; Arcanine adds a red saddle blanket with gold trim and a reindeer's antlers (Growlithe, the pup, has none). Outside the Pacote de Natal. */
  growlitheReindeer: { slot: 'skin', rarity: 'epic', price: 400, line: 'growlithe', dexes: [58, 59], season: 'christmas', ...XMAS_SALE },
  /** The tree from its ornaments up to the angel on top: Togepi's shell a red bauble with a gold rim and gold and green triangles; the same bauble for Togetic's body, under golden wings; for Togekiss, opened into a red cloak over its back and wings, edged in gold. The heads stay the sprite's own, so the shiny still tells. Outside the Pacote de Natal. */
  togepiAngel: { slot: 'skin', rarity: 'epic', price: 400, line: 'togepi', dexes: [175, 176, 468], season: 'christmas', ...XMAS_SALE },
  /** The deliverer on its own sleigh: red with gold trim and curled gold runners, a sack of presents at the back. The sleigh is a `prop` round Delibird's untouched frames, so the wearables stay off it. Outside the Pacote de Natal. */
  delibirdSleigh: { slot: 'skin', rarity: 'epic', price: 400, line: 'delibird', dexes: [225], season: 'christmas', ...XMAS_SALE },

  /* ---------- Gifts: never sold (`price: null`), granted by hand (`cosmetics_owned`, source `gift`) ---------- */
  ponytaPink: { slot: 'skin', rarity: 'legendary', price: null, line: 'ponyta', dexes: [77, 78] },
  /** Natal 2026's golden present (December 25): the courier's cap and mailbag, down to Dratini. Granted by the event (`grantCosmetic` in the API). */
  dragoniteCourier: { slot: 'skin', rarity: 'legendary', price: null, line: 'dratini', dexes: [147, 148, 149], season: 'christmas' },

  /* ---------- The seasons: 3-stage lines (epic) ---------- */
  bulbasaurSakura: { ...at, rarity: 'epic', line: 'bulbasaur', dexes: [1, 2, 3], season: 'sakura' },
  bulbasaurAutumn: { ...at, rarity: 'epic', line: 'bulbasaur', dexes: [1, 2, 3], season: 'autumn' },
  bulbasaurWinter: { ...at, rarity: 'epic', line: 'bulbasaur', dexes: [1, 2, 3], season: 'winter' },
  chikoritaSakura: { ...at, rarity: 'epic', line: 'chikorita', dexes: [152, 153, 154], season: 'sakura' },
  chikoritaAutumn: { ...at, rarity: 'epic', line: 'chikorita', dexes: [152, 153, 154], season: 'autumn' },
  chikoritaWinter: { ...at, rarity: 'epic', line: 'chikorita', dexes: [152, 153, 154], season: 'winter' },
  treeckoSakura: { ...at, rarity: 'epic', line: 'treecko', dexes: [252, 253, 254], season: 'sakura' },
  treeckoAutumn: { ...at, rarity: 'epic', line: 'treecko', dexes: [252, 253, 254], season: 'autumn' },
  treeckoWinter: { ...at, rarity: 'epic', line: 'treecko', dexes: [252, 253, 254], season: 'winter' },
  turtwigSakura: { ...at, rarity: 'epic', line: 'turtwig', dexes: [387, 388, 389], season: 'sakura' },
  turtwigAutumn: { ...at, rarity: 'epic', line: 'turtwig', dexes: [387, 388, 389], season: 'autumn' },
  turtwigWinter: { ...at, rarity: 'epic', line: 'turtwig', dexes: [387, 388, 389], season: 'winter' },
  budewSakura: { ...at, rarity: 'epic', line: 'budew', dexes: [406, 315, 407], season: 'sakura' },
  budewAutumn: { ...at, rarity: 'epic', line: 'budew', dexes: [406, 315, 407], season: 'autumn' },
  budewWinter: { ...at, rarity: 'epic', line: 'budew', dexes: [406, 315, 407], season: 'winter' },
  rowletSakura: { ...at, rarity: 'epic', line: 'rowlet', dexes: [722, 723, 724], season: 'sakura' },
  rowletAutumn: { ...at, rarity: 'epic', line: 'rowlet', dexes: [722, 723, 724], season: 'autumn' },
  rowletWinter: { ...at, rarity: 'epic', line: 'rowlet', dexes: [722, 723, 724], season: 'winter' },
  sprigatitoSakura: { ...at, rarity: 'epic', line: 'sprigatito', dexes: [906, 907, 908], season: 'sakura' },
  sprigatitoAutumn: { ...at, rarity: 'epic', line: 'sprigatito', dexes: [906, 907, 908], season: 'autumn' },
  sprigatitoWinter: { ...at, rarity: 'epic', line: 'sprigatito', dexes: [906, 907, 908], season: 'winter' },

  /* ---------- The seasons: 2-stage lines (rare) ---------- */
  shroomishSakura: { ...at, rarity: 'rare', price: 400, line: 'shroomish', dexes: [285, 286], season: 'sakura' },
  shroomishAutumn: { ...at, rarity: 'rare', price: 400, line: 'shroomish', dexes: [285, 286], season: 'autumn' },
  shroomishWinter: { ...at, rarity: 'rare', price: 400, line: 'shroomish', dexes: [285, 286], season: 'winter' },
  phantumpSakura: { ...at, rarity: 'rare', price: 400, line: 'phantump', dexes: [708, 709], season: 'sakura' },
  phantumpAutumn: { ...at, rarity: 'rare', price: 400, line: 'phantump', dexes: [708, 709], season: 'autumn' },
  phantumpWinter: { ...at, rarity: 'rare', price: 400, line: 'phantump', dexes: [708, 709], season: 'winter' },
} as const satisfies Record<string, SkinDef>

export type SkinId = keyof typeof SKINS

export const SKIN_IDS = Object.keys(SKINS) as SkinId[]

export const isSkinId = (v: unknown): v is SkinId => typeof v === 'string' && Object.hasOwn(SKINS, v)

export type SkinLine = (typeof SKINS)[SkinId]['line']

/** The lines with skins, in the catalog's order (the shop's line picker). */
export const SKIN_LINES = [...new Set(SKIN_IDS.map((id) => SKINS[id].line))] as SkinLine[]

export const lineOf = (id: SkinId): SkinLine => SKINS[id].line

/** Whether skin `id` dresses the species `dex`. */
export const skinCovers = (id: SkinId, dex: number) => (SKINS[id].dexes as readonly number[]).includes(dex)

/**
 * A bundle of skins sold together for `price` gems (less what the buyer owns
 * already, `bundlePrice` in `game/gems.ts`). `days`: on sale only that many
 * days from `SKIN_LAUNCH` (the launch offers); absent, from then on.
 */
export type SkinBundle = { items: readonly SkinId[]; price: number; days?: number; line?: SkinLine; season?: Season }

/** Whether a skin's series is one of the grass lines' seasons (not an event's collection). */
const isSeason = (v: SkinSeries | undefined) => (SEASONS as readonly unknown[]).includes(v)

const seasonsOf = (line: SkinLine) =>
  SKIN_IDS.filter((id) => {
    const def: SkinDef = SKINS[id]
    return def.line === line && isSeason(def.season)
  })

const lineBundle = (line: SkinLine, price: number): SkinBundle => ({ items: seasonsOf(line), price, line })

const seasonOffer = (season: Season): SkinBundle => ({
  items: SKIN_IDS.filter((id) => {
    const def: SkinDef = SKINS[id]
    return def.season === season
  }),
  price: 2600,
  days: SKIN_OFFER_DAYS,
  season,
})

/**
 * The bundles: each seasonal line's Coleção das Estações (its three seasons:
 * 1200 for a 3-stage line, 900 for a 2-stage one), and each season's launch
 * offer (its nine skins, 2600, for `SKIN_OFFER_DAYS`).
 */
export const SKIN_BUNDLES = {
  bulbasaurSeasons: lineBundle('bulbasaur', 1200),
  chikoritaSeasons: lineBundle('chikorita', 1200),
  treeckoSeasons: lineBundle('treecko', 1200),
  turtwigSeasons: lineBundle('turtwig', 1200),
  budewSeasons: lineBundle('budew', 1200),
  rowletSeasons: lineBundle('rowlet', 1200),
  sprigatitoSeasons: lineBundle('sprigatito', 1200),
  shroomishSeasons: lineBundle('shroomish', 900),
  phantumpSeasons: lineBundle('phantump', 900),
  sakuraLaunch: seasonOffer('sakura'),
  autumnLaunch: seasonOffer('autumn'),
  winterLaunch: seasonOffer('winter'),
} as const satisfies Record<string, SkinBundle>

export type SkinBundleId = keyof typeof SKIN_BUNDLES

export const SKIN_BUNDLE_IDS = Object.keys(SKIN_BUNDLES) as SkinBundleId[]

export const isSkinBundleId = (v: unknown): v is SkinBundleId => typeof v === 'string' && Object.hasOwn(SKIN_BUNDLES, v)

export const bundleOf = (id: SkinBundleId): SkinBundle => SKIN_BUNDLES[id]
