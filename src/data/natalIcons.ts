/**
 * Natal 2026's item icons: the event's presents, sweets, winter things and
 * ornaments. Most are official item sprites (PokeAPI's `sprites/items`), a few
 * are drawn for the game (the present, the event's currency, and its
 * wrappings; the wreath). `npm run natal-icons` (`scripts/fetch-natal-icons.mjs`) reads this
 * table and writes each `file` under `public/assets/`.
 *
 * Import-free, so the script, the relays and the API can read it. The game
 * gets an icon's URL from `natalIconUrl(id)` (`src/natalIcons.ts`).
 */

export type NatalIconGroup = 'present' | 'sweet' | 'winter' | 'ornament' | 'mail'

export type NatalIconDef = {
  /** The picture, relative to `public/assets/` (what `assetUrl` takes). */
  file: string
  /** The item's official English name (the presents have none: they're ours). */
  name: string
  group: NatalIconGroup
  /**
   * Where the picture comes from: `api` an official sprite the script
   * downloads, `shared` an official sprite the game already had (never
   * rewritten here), `drawn` code-authored in the script.
   */
  source: 'api' | 'shared' | 'drawn'
  /** PokeAPI's file name, when it isn't the id in kebab-case. */
  slug?: string
}

const icon = (group: NatalIconGroup, id: string, name: string, source: NatalIconDef['source'] = 'api', slug?: string): NatalIconDef => ({
  file: `items/${id}.png`,
  name,
  group,
  source,
  ...(slug === undefined ? {} : { slug }),
})

export const NATAL_ICONS = {
  // The event's currency and its wrappings, drawn for the game.
  present: icon('present', 'present', 'Present', 'drawn'),
  presentGreen: icon('present', 'presentGreen', 'Green Present', 'drawn'),
  presentBlue: icon('present', 'presentBlue', 'Blue Present', 'drawn'),
  presentGold: icon('present', 'presentGold', 'Golden Present', 'drawn'),
  presentWhite: icon('present', 'presentWhite', 'White Present', 'drawn'),
  presentPurple: icon('present', 'presentPurple', 'Purple Present', 'drawn'),
  lootSack: icon('present', 'lootSack', 'Loot Sack'),

  strawberrySweet: icon('sweet', 'strawberrySweet', 'Strawberry Sweet'),
  loveSweet: icon('sweet', 'loveSweet', 'Love Sweet'),
  berrySweet: icon('sweet', 'berrySweet', 'Berry Sweet'),
  cloverSweet: icon('sweet', 'cloverSweet', 'Clover Sweet'),
  flowerSweet: icon('sweet', 'flowerSweet', 'Flower Sweet'),
  starSweet: icon('sweet', 'starSweet', 'Star Sweet'),
  ribbonSweet: icon('sweet', 'ribbonSweet', 'Ribbon Sweet'),
  rareCandy: icon('sweet', 'rareCandy', 'Rare Candy', 'shared'),
  expCandyXs: icon('sweet', 'expCandyXs', 'Exp. Candy XS'),
  expCandyS: icon('sweet', 'expCandyS', 'Exp. Candy S'),
  expCandyM: icon('sweet', 'expCandyM', 'Exp. Candy M'),
  expCandyL: icon('sweet', 'expCandyL', 'Exp. Candy L'),
  expCandyXl: icon('sweet', 'expCandyXl', 'Exp. Candy XL'),
  dynamaxCandy: icon('sweet', 'dynamaxCandy', 'Dynamax Candy'),
  oldGateau: icon('sweet', 'oldGateau', 'Old Gateau'),
  lavaCookie: icon('sweet', 'lavaCookie', 'Lava Cookie'),
  casteliacone: icon('sweet', 'casteliacone', 'Casteliacone'),
  whippedDream: icon('sweet', 'whippedDream', 'Whipped Dream'),
  sweetHeart: icon('sweet', 'sweetHeart', 'Sweet Heart'),
  sweetApple: icon('sweet', 'sweetApple', 'Sweet Apple'),
  tartApple: icon('sweet', 'tartApple', 'Tart Apple'),
  moomooMilk: icon('sweet', 'moomooMilk', 'Moomoo Milk'),
  rageCandyBar: icon('sweet', 'rageCandyBar', 'Rage Candy Bar'),
  lumioseGalette: icon('sweet', 'lumioseGalette', 'Lumiose Galette'),
  shalourSable: icon('sweet', 'shalourSable', 'Shalour Sable'),
  bigMalasada: icon('sweet', 'bigMalasada', 'Big Malasada'),
  lemonade: icon('sweet', 'lemonade', 'Lemonade'),
  sodaPop: icon('sweet', 'sodaPop', 'Soda Pop'),

  snowball: icon('winter', 'snowball', 'Snowball'),
  neverMeltIce: icon('winter', 'neverMeltIce', 'Never-Melt Ice', 'shared'),
  icyRock: icon('winter', 'icyRock', 'Icy Rock'),
  iceStone: icon('winter', 'iceStone', 'Ice Stone', 'shared'),
  iceGem: icon('winter', 'iceGem', 'Ice Gem'),

  starPiece: icon('ornament', 'starPiece', 'Star Piece'),
  stardust: icon('ornament', 'stardust', 'Stardust'),
  cometShard: icon('ornament', 'cometShard', 'Comet Shard'),
  wishingPiece: icon('ornament', 'wishingPiece', 'Wishing Piece'),
  sootheBell: icon('ornament', 'sootheBell', 'Soothe Bell'),
  shellBell: icon('ornament', 'shellBell', 'Shell Bell'),
  clearBell: icon('ornament', 'clearBell', 'Clear Bell'),
  tidalBell: icon('ornament', 'tidalBell', 'Tidal Bell'),
  prettyFeather: icon('ornament', 'prettyFeather', 'Pretty Feather', 'api', 'pretty-wing'),
  rainbowWing: icon('ornament', 'rainbowWing', 'Rainbow Wing'),
  silverWing: icon('ornament', 'silverWing', 'Silver Wing'),
  redScarf: icon('ornament', 'redScarf', 'Red Scarf'),
  greenScarf: icon('ornament', 'greenScarf', 'Green Scarf'),
  blueScarf: icon('ornament', 'blueScarf', 'Blue Scarf'),
  pinkScarf: icon('ornament', 'pinkScarf', 'Pink Scarf'),
  yellowScarf: icon('ornament', 'yellowScarf', 'Yellow Scarf'),
  sachet: icon('ornament', 'sachet', 'Sachet'),
  gracidea: icon('ornament', 'gracidea', 'Gracidea'),
  pearl: icon('ornament', 'pearl', 'Pearl'),
  bigPearl: icon('ornament', 'bigPearl', 'Big Pearl'),
  pearlString: icon('ornament', 'pearlString', 'Pearl String'),
  // The official sprite is HD art shrunk, not pixel art (`scripts/fetch-natal-icons.mjs`): this one is drawn for the game.
  wreath: icon('ornament', 'wreath', 'Galarica Wreath', 'drawn'),

  snowMail: icon('mail', 'snowMail', 'Snow Mail'),
  glitterMail: icon('mail', 'glitterMail', 'Glitter Mail'),
  heartMail: icon('mail', 'heartMail', 'Heart Mail'),
  bloomMail: icon('mail', 'bloomMail', 'Bloom Mail'),
  greetMail: icon('mail', 'greetMail', 'Greet Mail'),
  thanksMail: icon('mail', 'thanksMail', 'Thanks Mail'),
  favoredMail: icon('mail', 'favoredMail', 'Favored Mail'),
} as const satisfies Record<string, NatalIconDef>

export type NatalIconId = keyof typeof NATAL_ICONS

/** The event's currency: the red present with the golden bow. */
export const PRESENT_ICON = 'present' satisfies NatalIconId

/** A wrapping's colors: the paper's and the ribbon's ramps (light, mid, dark) and the outline. */
export type PresentColors = { paper: readonly [string, string, string]; ribbon: readonly [string, string, string]; outline: string }

const RED = ['#f86858', '#d83038', '#981828'] as const
const GOLD = ['#fff088', '#f8c030', '#c08018'] as const
const SILVER = ['#ffffff', '#c8d4e8', '#8090b0'] as const

/**
 * The drawn presents' colors, by icon. Whatever draws a present another way
 * (the runs' small pickup on the map) paints it from these.
 */
export const PRESENT_COLORS = {
  present: { paper: RED, ribbon: GOLD, outline: '#401018' },
  presentGreen: { paper: ['#68d070', '#30a050', '#186838'], ribbon: RED, outline: '#103020' },
  presentBlue: { paper: ['#70b0f8', '#3878d8', '#204898'], ribbon: SILVER, outline: '#101840' },
  presentGold: { paper: GOLD, ribbon: RED, outline: '#482808' },
  presentWhite: { paper: ['#ffffff', '#dce4f0', '#98a8c8'], ribbon: RED, outline: '#283050' },
  presentPurple: { paper: ['#b888f0', '#8050c8', '#502888'], ribbon: GOLD, outline: '#281040' },
} as const satisfies Partial<Record<NatalIconId, PresentColors>>
