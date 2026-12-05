import { context2d, createCanvas, fromStrings } from '../engine/pixelart'
import type { TitleId } from '../data/achievements'
import type { BackgroundId, FrameId, WallpaperId } from '../data/style'

/**
 * Looks the player can show off: the frame and background of the share cards
 * (`render/card.ts`) and the Caixa do PC's wallpaper (`ui/pcBox.ts`). Each is
 * plain data keyed by id, so a new one is a new entry here (and a price on
 * the shelf, `data/style.ts`); everything that draws takes the equipped one,
 * or the default.
 */

/** A ball emblem for a frame's corners: 7×7 pixel strings and their palette. */
export type BallArt = readonly [rows: readonly string[], palette: Readonly<Record<string, string>>]

/**
 * A card's border, outside in: `edge` line, `light` line, `main` band (2 px,
 * or `band`), `edge` and `shade` lines. `accent` dots the corners, unless a
 * `ball` sits there (any size; `mirror` flips it into each corner, for an
 * art drawn for the top left). With `lower`, the band's lower half takes that
 * color and a dark line splits them on the sides, like a Poké Ball's two
 * halves. The rarest frames add `studs` (small rivets of that color along
 * the band), `inner` (more lines inside the shade, outside in) and a `crest`,
 * the frame's seal: in a card's header between the logo and the date, on top
 * of a small swatch.
 */
export type CardFrame = {
  edge: string
  light: string
  main: string
  shade: string
  accent: string
  lower?: string
  ball?: BallArt
  mirror?: true
  band?: number
  studs?: string
  inner?: readonly string[]
  crest?: BallArt
}

/** A ball's rows: 2 the top half, 5 its marks, 3 the bottom half, 4 the button. */
const ball = (top: string, marks: string): BallArt => [
  ['..111..', '.15251.', '1522251', '1114111', '1333331', '.13331.', '..111..'],
  { 1: '#181820', 2: top, 3: '#f0f0f0', 4: '#f8f8f8', 5: marks },
]

/** The Ambassador's heart, for its corners (same palette keys as a ball: 1 outline, 2 the heart, 4 its shine). */
const HEART: BallArt = [
  ['.11.11.', '1421221', '1222221', '1222221', '.12221.', '..121..', '...1...'],
  { 1: '#301018', 2: '#f05888', 4: '#ffffff' },
]

/** The Supporter's star, for its corners (same palette keys as a ball: 1 outline, 2 the star, 4 its shine). */
const STAR: BallArt = [
  ['...1...', '..141..', '1112111', '1222221', '.12221.', '.12121.', '.11.11.'],
  { 1: '#4a3008', 2: '#f8d030', 4: '#fff8c8' },
]

/** The Noite das Bruxas jack-o'-lantern, for its corners (1 outline, 2 the pumpkin, 3 the stem, 5 the glow inside). */
const JACK: BallArt = [
  ['...3...', '.11311.', '1222221', '1525251', '1222221', '1255521', '.11111.'],
  { 1: '#401808', 2: '#f08020', 3: '#40a038', 5: '#ffe060' },
]

/** The Caça aos Fantasmas ghost, for its corners: a little Gastly-like wisp (1 outline, 2 the ghost, 4 its eyes, 5 the glow). */
const WISP: BallArt = [
  ['.11111.', '1222221', '1424241', '1222221', '1255521', '1222221', '1.1.1.1'],
  { 1: '#180c28', 2: '#b8a0f0', 4: '#180c28', 5: '#f05870' },
]

/** The loyalty card's stamp, for the Freguês frame's corners (1 outline, 2 the red ink, 4 the paper showing through). */
const STAMP: BallArt = [
  ['.11111.', '1222221', '1244221', '1242421', '1224221', '1222221', '.11111.'],
  { 1: '#581818', 2: '#e04040', 4: '#fff0e0' },
]

/** A gold coin with Kecleon's red zigzag, for the Department Store's frame (1 outline, 2 gold, 3 its shade, 5 the zigzag). */
const KECLEON_COIN: BallArt = [
  ['..111..', '.12221.', '1222221', '1525251', '1252521', '.13331.', '..111..'],
  { 1: '#3a2808', 2: '#f8d030', 3: '#c89028', 5: '#e03838' },
]

/** Meowth's charm coin, for its frame's corners (1 outline, 2 gold, 3 its shade, 4 the shine, 5 the oval). */
const CHARM: BallArt = [
  ['..111..', '.14221.', '1225221', '1252521', '1225221', '.13331.', '..111..'],
  { 1: '#4a3008', 2: '#f8d030', 3: '#c89028', 4: '#fffbe0', 5: '#a06818' },
]

/** A Game Corner token, for the Team Rocket frame's corners: a red coin with a black R on it (1 outline, 2 red, 3 its shade, 4 the shine, 5 the letter). */
const ROCKET_TOKEN: BallArt = [
  ['..111..', '.14221.', '1255521', '1252321', '1255321', '.15353.', '..111..'],
  { 1: '#200808', 2: '#e02828', 3: '#901818', 4: '#ffb0a0', 5: '#181010' },
]

/** A paper lantern, for the Festival das Lanternas frame's corners (1 outline, 2 the paper, 3 its ribs, 4 the flame, 5 the cap). */
const LANTERN: BallArt = [
  ['..151..', '.12221.', '1232321', '1224221', '1232321', '.12221.', '..151..'],
  { 1: '#4a1008', 2: '#f05030', 3: '#a82818', 4: '#fff0a0', 5: '#f8d030' },
]

/** A video's play button, for the Creator frame's corners: a rounded hot-pink tile with a white triangle (1 outline, 2 the tile, 4 the triangle). */
const PLAY: BallArt = [
  ['.11111.', '1222221', '1242221', '1244221', '1242221', '1222221', '.11111.'],
  { 1: '#300818', 2: '#e8306a', 4: '#ffffff' },
]

/** A leaf with a dewdrop, for the Gruta Oculta frame's corners (1 outline, 2 the leaf, 3 its shade, 4 the vein, 5 the dew). */
const LEAF: BallArt = [
  ['....111', '..11221', '.122451', '1224221', '1242231', '1423331', '.1111..'],
  { 1: '#0c2408', 2: '#69b84c', 3: '#2e7424', 4: '#c8f0a0', 5: '#f8f8ff' },
]

/** The Concurso de Insetos's badge, for its frame's corners: an amber beetle shell with its black spots (1 outline, 2 amber, 3 its shade, 4 the shine, 5 the spots). */
const BEETLE: BallArt = [
  ['..1..1..', '...11...', '.111111.', '14221221', '12512521', '12215221', '13522531', '.133331.', '..1111..'],
  { 1: '#1c1408', 2: '#f0a820', 3: '#b86c10', 4: '#fff0b0', 5: '#2a1c10' },
]

/** The Concurso de Insetos's seal, over its frame's header: the amber beetle with its straw wings open (6 the wings). */
const BEETLE_WINGS: BallArt = [
  [
    '...........1...1...........',
    '............1.1............',
    '...........15551...........',
    '111.......1422241.......111',
    '1661.....142252241.....1661',
    '.16611..14252525241..11661.',
    '..16666114222522241166661..',
    '...166661422252224166661...',
    '....1666122525252216661....',
    '.....11112222222221111.....',
    '........13222222231........',
    '.........133333331.........',
    '..........1111111..........',
  ],
  { ...BEETLE[1], 6: '#f4e8a0' },
]

/** Era 1's coin, for its frame's corners: gold with a navy "I" (1 outline, 2 gold, 3 its shade, 4 the shine, 5 the numeral). */
const ERA_COIN: BallArt = [
  ['..11111..', '.1422221.', '142555221', '122252221', '122252221', '122252221', '123555321', '.1333331.', '..11111..'],
  { 1: '#2a1808', 2: '#f8d030', 3: '#c08820', 4: '#fff4c0', 5: '#22357e' },
]

/** Era 1's coin spreading gold wings, hung at the top of its frame (same palette as the coin). */
const ERA_WINGS: BallArt = [
  [
    '...............111...............',
    '.............1144411.............',
    '...........11444242211...........',
    '111........14255555221........111',
    '12211111..1422255522221..11111221',
    '.1222222114422255522233112222221.',
    '..12222224442225552223332222221..',
    '.1222222244222255522223322222221.',
    '..13333334442225552223333333331..',
    '...122222442222555222333222221...',
    '....1333311222255522231133331....',
    '.....1111..12255555231..1111.....',
    '...........11233233311...........',
    '.............1133311.............',
    '...............111...............',
  ],
  ERA_COIN[1],
]

/** The Era 1 Champion's ruby, cut and set in a gold bezel, for its frame's corners (1 outline, 2 gold, 3 its shade, 4 the shine, 5 ruby, 6 its shade, 7 its light, 8 the glint). */
const RUBY: BallArt = [
  [
    '...11111...',
    '..1422221..',
    '.141111121.',
    '14177555121',
    '12178555121',
    '12155556121',
    '12155566131',
    '12156666131',
    '.121111131.',
    '..1333331..',
    '...11111...',
  ],
  { 1: '#2a1404', 2: '#f8d030', 3: '#b87818', 4: '#fff4c0', 5: '#e02848', 6: '#8a0c28', 7: '#ff9cb0', 8: '#ffffff' },
]

/** The Era 1 Champion's crown, pearls on its points and rubies on its band, hung at the top of its frame (1 outline, 2 gold, 3 its shade, 4 the shine, 5 ruby, 7 its light, 8 pearl). */
const CROWN: BallArt = [
  [
    '..............1..............',
    '.............481.............',
    '............18881............',
    '....1........181........1....',
    '...481........1........481...',
    '..18881......141......18881..',
    '...181......12431......181...',
    '....1......1224331......1....',
    '...141....122223331....141...',
    '..12431..12222233331..12431..',
    '..1243311422222333331122431..',
    '..1223332432222333333222231..',
    '.111111111111111111111111111.',
    '.122227222222272222222722221.',
    '.122255522822555228225552221.',
    '.133335333333353333333533331.',
    '.111111111111111111111111111.',
  ],
  { 1: '#2a1404', 2: '#f8d030', 3: '#b87818', 4: '#fff4c0', 5: '#e02848', 7: '#ff9cb0', 8: '#f8f8f8' },
]

/** The Pokédex's big blue lens in its white rim, for the National Dex frame's corners (1 outline, 3 the rim, 4 the lens, 5 its light, 6 the glint). */
const DEX_LENS: BallArt = [
  ['..111..', '.13331.', '1365431', '1354441', '1344441', '.13331.', '..111..'],
  { 1: '#200c10', 3: '#f0f0f8', 4: '#2878d8', 5: '#78c8f8', 6: '#ffffff' },
]

/** A Christmas bauble, for the Christmas frame's corners: red glass under a gold cap, a gold stripe round it (1 outline, 2 red, 3 its shade, 4 the shine, 5 gold). */
const BAUBLE: BallArt = [
  ['...5...', '..151..', '.12221.', '1242221', '1422221', '1555551', '1222331', '.12331.', '..111..'],
  { 1: '#3a0810', 2: '#e02838', 3: '#a01428', 4: '#ffd0c8', 5: '#f8d030' },
]

/** The Christmas frame's seal: a decorated tree under its star, a present on each side (1 outline, 2 the tree, 3 its shade, 4 the star and ribbons, 5 red, 6 blue, 7 the trunk, 8 snow and shine). */
const XMAS_TREE: BallArt = [
  [
    '.............4.............',
    '............444............',
    '.............4.............',
    '............121............',
    '...........12821...........',
    '..........1225221..........',
    '...........12231...........',
    '..........1282231..........',
    '.........122226231.........',
    '..........1522331..........',
    '..4.4....122823331....4.4..',
    '.11411..12622253331..11411.',
    '1554551.11117711111.1664661',
    '1444441....1771.....1444441',
    '1554551....1111.....1664661',
  ],
  { 1: '#0c2014', 2: '#2c9c48', 3: '#1a6a30', 4: '#f8d030', 5: '#e02838', 6: '#3878e0', 7: '#7a4a20', 8: '#f8f8f8' },
]

/** A snowflake on a navy tile, for the Blizzard frame's corners (1 the tile, 2 the flake, 3 its core). */
const FLAKE: BallArt = [
  ['.1111111.', '111121111', '112121211', '111222111', '122232221', '111222111', '112121211', '111121111', '.1111111.'],
  { 1: '#12305c', 2: '#ffffff', 3: '#a8d8f8' },
]

/** The Blizzard frame's seal: a great snowflake between two small ones, the wind's streaks under them (2 the flakes, 3 their ice, 4 the wind). */
const BLIZZARD: BallArt = [
  [
    '.............2.............',
    '..........2..2..2..........',
    '...........2.2.2...........',
    '.........2..222..2.........',
    '..2.......2.232.2.......2..',
    '2.2.2....22233322....2.2.2.',
    '.232...2222332332222...232.',
    '2.2.2....22233322....2.2.2.',
    '..2.......2.232.2.......2..',
    '.........2..222..2.........',
    '...........2.2.2...........',
    '..........2..2..2..........',
    '.............2.............',
    '..444444.............444444',
    '.....4444444...4444444.....',
  ],
  { 2: '#ffffff', 3: '#a8d8f8', 4: '#78b8f0' },
]

export const CARD_FRAMES = {
  /** The game's own dialog box: dark line, paper, blue. */
  classic: { edge: '#283040', light: '#f8f8f8', main: '#6878a8', shade: '#101830', accent: '#ffcb05' },
  poke: { edge: '#201818', light: '#f8f8f8', main: '#e03838', shade: '#581818', accent: '#f8f8f8', lower: '#e8e8f0', ball: ball('#e03838', '#e03838') },
  great: { edge: '#101c40', light: '#f8f8f8', main: '#3070e0', shade: '#0c1848', accent: '#e83838', lower: '#e8e8f0', ball: ball('#3070e0', '#e83838') },
  ultra: { edge: '#080808', light: '#f8d030', main: '#303038', shade: '#000000', accent: '#f8d030', lower: '#e8e8f0', ball: ball('#303038', '#f8d030') },
  master: { edge: '#200830', light: '#f8b8f0', main: '#8040c8', shade: '#180428', accent: '#f070c0', lower: '#e8e8f0', ball: ball('#8040c8', '#f070c0') },
  /** A gift for bringing friends: rose and gold, hearts in the corners. */
  ambassador: { edge: '#301018', light: '#f8e098', main: '#e05888', shade: '#581830', accent: '#f8d030', ball: HEART },
  /** A donor's thank-you: emerald and gold, gold stars in the corners. */
  supporter: { edge: '#0c2418', light: '#f8e8a0', main: '#30a070', shade: '#0c3820', accent: '#f8d030', ball: STAR },
  /** The Noite das Bruxas candy jar's first reward: pumpkin orange and witch purple, jack-o'-lanterns in the corners. */
  pumpkin: { edge: '#1c0c24', light: '#ffc040', main: '#f07818', shade: '#4a1c5c', accent: '#a058e0', ball: JACK },
  /** The Noite das Bruxas Caça aos Fantasmas, every night boss beaten: spectral violet and ghost-fire teal, wisps in the corners. */
  spectral: { edge: '#0c0618', light: '#80f0d0', main: '#5a38a0', shade: '#1c0c38', accent: '#58f0b0', ball: WISP },
  /** The Kecleon Shop's loyalty card, 14 stamps: Kecleon green with red stamps in the corners. */
  regular: { edge: '#10280c', light: '#c8f0a0', main: '#48a040', shade: '#183c14', accent: '#e04040', ball: STAMP },
  /** The Kecleon Shop grown to the Department Store: gold leaf, Kecleon's zigzag coins in the corners. */
  kecleon: { edge: '#3a2808', light: '#fff4b0', main: '#d8a020', shade: '#6a4a10', accent: '#e03838', ball: KECLEON_COIN },
  /** Meowth's weekend caravan: cream fur, brown trim and a charm coin in each corner. */
  meowth: { edge: '#2c1c0c', light: '#fff4d8', main: '#e0c890', shade: '#7a5a30', accent: '#f8d030', ball: CHARM },
  /** The Festival das Lanternas' ₽30M milestone: dusk indigo and lantern red, a paper lantern in each corner. */
  lantern: { edge: '#140c28', light: '#ffd890', main: '#d84028', shade: '#2a1848', accent: '#f8d030', ball: LANTERN },
  /** For content creators (`data/creators.ts`): stream pink and cyan, play buttons in the corners. */
  creator: { edge: '#140c28', light: '#c8f8f8', main: '#e8306a', shade: '#3a0820', accent: '#25e8e8', ball: PLAY },
  /** The Hidden Grotto, found (`game/hiddenGifts.ts`): moss and canopy green, Audino's cream and pink, a dewy leaf in each corner. */
  grotto: { edge: '#0c2010', light: '#f8ecc8', main: '#3c8c34', shade: '#143c18', accent: '#f0a0b8', ball: LEAF },
  /** 12 Estampas in the Poké Realm (`STAMP_MILESTONES`): a stamp book's indigo cover, paper light and red stamps in the corners. */
  stampFrame: { edge: '#1c1430', light: '#f8ecc8', main: '#6a58c0', shade: '#2a2058', accent: '#e04040', ball: STAMP },
  /** A top place on an Era 1 board (`game/era1.ts`): a wide royal navy band between gold lines, gold rivets, an "I" coin in each corner and a winged one for its seal. */
  era1: { edge: '#120e26', light: '#f8d878', main: '#22357e', shade: '#c89028', accent: '#f8d030', band: 3, studs: '#f8d030', inner: ['#0a0a1c'], ball: ERA_COIN, crest: ERA_WINGS },
  /** An Era 1 board's #1: a wide gold band set with rubies and a gold line inside it, a ruby in a gold bezel in each corner and the crown for its seal. */
  era1Champion: { edge: '#2a1404', light: '#fff4c0', main: '#e8b030', shade: '#f8d030', accent: '#e02848', band: 3, studs: '#e02848', inner: ['#2a1404'], ball: RUBY, crest: CROWN },
  /** Every region's Pokédex complete (`game/dexRegions.ts`): the Pokédex's red shell, its little lights along the band and its blue lens in each corner. */
  nationalDex: { edge: '#200c10', light: '#ffd0c8', main: '#d82828', shade: '#7a1018', accent: '#78c8f8', band: 3, studs: '#78c8f8', inner: ['#200c10'], ball: DEX_LENS },
  /** The Rocket Game Corner's counter (`data/rocketCorner.ts`): Team Rocket's black and red, a gold line and a red token in each corner. */
  rocket: { edge: '#080808', light: '#f8d030', main: '#202024', shade: '#000000', accent: '#e02828', ball: ROCKET_TOKEN },
  /** The Concurso de Insetos's podium (`CONTEST_GIFTS`): a wide meadow-green band between straw lines, amber rivets, an amber beetle in each corner and the beetle in flight for its seal. */
  bugContest: { edge: '#142008', light: '#f4e8a0', main: '#5c9c2c', shade: '#203c10', accent: '#f0a820', band: 3, studs: '#f0a820', inner: ['#0c1404'], ball: BEETLE, crest: BEETLE_WINGS },
  /** Natal 2026's community goal (`data/christmasLooks.ts`): a wide fir-green band strung with gold lights, a red line inside it, a bauble in each corner and the decorated tree for its seal. */
  christmas: { edge: '#0c2014', light: '#fff4c8', main: '#1f8a3c', shade: '#c82030', accent: '#f8d030', band: 3, studs: '#f8d030', inner: ['#0c2014'], ball: BAUBLE, crest: XMAS_TREE },
  /** Natal 2026's blizzard hunt: a wide band of deep ice dotted with snow, a snowflake in each corner and a great one for its seal. */
  blizzard: { edge: '#0a1830', light: '#d8f0ff', main: '#2a62b8', shade: '#78b8f0', accent: '#ffffff', band: 3, studs: '#ffffff', inner: ['#0a1830'], ball: FLAKE, crest: BLIZZARD },
} as const satisfies Record<FrameId, CardFrame>

/** A card's backdrop: sky bands top to bottom (dithered where they meet) and how many stars (fireflies, crystals, snow…); `gusts` drives that many streaks of wind-blown snow across it. */
export type CardBackground = { sky: readonly string[]; stars: number; starColors: readonly string[]; gusts?: { count: number; colors: readonly string[] } }

/** Night skies: the classic one and each biome at dusk, all dark enough for the card's white text. */
export const CARD_BACKGROUNDS = {
  night: { sky: ['#080c20', '#0e1430', '#141c40', '#1a2450', '#202c5c'], stars: 90, starColors: ['#ffffff', '#a8b8f8', '#f8e070', '#6878a8'] },
  meadow: { sky: ['#0a1a24', '#0e2630', '#123438', '#18443c', '#205440'], stars: 60, starColors: ['#f8f070', '#c0f070', '#ffffff', '#58a868'] },
  forest: { sky: ['#041008', '#08180c', '#0c2412', '#103018', '#163c1e'], stars: 70, starColors: ['#e8f870', '#a8e858', '#f8f8c0', '#2c6830'] },
  cave: { sky: ['#0e0806', '#18100a', '#22160e', '#2c1e12', '#362618'], stars: 50, starColors: ['#80d0f8', '#c8a8f8', '#f8f8f8', '#6a5440'] },
  snow: { sky: ['#0a1428', '#101e3c', '#182a50', '#203664', '#2a4478'], stars: 130, starColors: ['#ffffff', '#d8e8f8', '#a8c8f0', '#ffffff'] },
  tower: { sky: ['#0e0616', '#160a24', '#1e0e32', '#281240', '#32164e'], stars: 70, starColors: ['#b080f8', '#80f0d0', '#f8f8f8', '#5a4078'] },
  /** The gold supporters' sky: a warm dusk full of golden stars. */
  supporter: { sky: ['#0c0814', '#180e22', '#26142a', '#341c2c', '#44262c'], stars: 120, starColors: ['#f8d030', '#fff4b0', '#ffffff', '#c89038'] },
  /** Noite das Bruxas: a witching-hour dusk, purple into a pumpkin glow, with orange embers among the stars. */
  halloween: { sky: ['#0c0614', '#180a24', '#26102e', '#3a1430', '#5a2028'], stars: 80, starColors: ['#ffa030', '#ffffff', '#c080ff', '#ff6020'] },
  /** Bringing 10 friends (`game/referral.ts`): a rose dusk with pink and gold stars, the Ambassador frame's colors. */
  friendship: { sky: ['#140818', '#220c26', '#341232', '#481a3a', '#5c2440'], stars: 100, starColors: ['#f8a0c8', '#f8e098', '#ffffff', '#e05888'] },
  /** An Era 1 board's #1 (`game/era1.ts`): a throne room's dusk, royal purple into ruby, thick with gold stars. */
  era1Champion: { sky: ['#0a0614', '#140a24', '#200e30', '#30143a', '#461c40'], stars: 130, starColors: ['#f8d030', '#fff4b0', '#ffffff', '#e02848'] },
  /** Natal 2026, from a day's present: a snowy night over the lights of a town, thick with flakes and a few lights of gold, red and green among them. */
  christmasSnow: { sky: ['#081226', '#0e1e3e', '#162c50', '#263a5c', '#463a54'], stars: 170, starColors: ['#ffffff', '#ffffff', '#e0f0ff', '#ffffff', '#f8d868', '#ffffff', '#f07070', '#70d890'] },
  /** Natal 2026's blizzard hunt, its second lap (all ten winter bosses in Nightmare runs): Nightmare's violet night with a blizzard driving across it, the Blizzard frame's pair. */
  blizzardNight: { sky: ['#0a0618', '#140a2e', '#1e1046', '#2a1a5c', '#38286e'], stars: 210, starColors: ['#ffffff', '#ffffff', '#d8f0ff', '#c8a8f8', '#ffffff', '#a8d8f8'], gusts: { count: 130, colors: ['#ffffff', '#d8f0ff', '#a890e8', '#7868c8'] } },
} as const satisfies Record<BackgroundId, CardBackground>

/** What a card wears. */
export type CardStyle = { frame: FrameId; background: BackgroundId }

export const DEFAULT_CARD_STYLE: CardStyle = { frame: 'classic', background: 'night' }

/** A Caixa do PC wallpaper: a 16×16 tile in pixel strings and its palette. */
export type Wallpaper = { tile: readonly string[]; palette: Readonly<Record<string, string>> }

export const PC_WALLPAPERS = {
  /** Blue diamonds, like the first box of the games' PC. */
  classic: {
    tile: [
      '1111111111111111',
      '1111111211111111',
      '1111112321111111',
      '1111123332111111',
      '1111233433211111',
      '1112334443321111',
      '1111233433211111',
      '1111123332111111',
      '1111112321111111',
      '1111111211111111',
      '1111111111111111',
      '1111111111111111',
      '2111111111111112',
      '3211111111111123',
      '3321111111111233',
      '3211111111111123',
    ],
    palette: { 1: '#5070b8', 2: '#5878c0', 3: '#6888d0', 4: '#80a0e0' },
  },
  /** Leaves on green, like Viridian Forest. */
  forest: {
    tile: [
      '1111111111111111',
      '1111112211111111',
      '1111122321111111',
      '1111223332111111',
      '1112233332111111',
      '1112333321111111',
      '1111233211111111',
      '1111144111111111',
      '1111141111111111',
      '1111111111111111',
      '1111111111122111',
      '1111111111223211',
      '1111111112233321',
      '1111111112333211',
      '1111111111232111',
      '1111111111141111',
    ],
    palette: { 1: '#3a7a3a', 2: '#2e662e', 3: '#58a048', 4: '#285428' },
  },
  /** Pebbles on brown, like Mt. Moon. */
  cave: {
    tile: [
      '1111111111111111',
      '1112221111111111',
      '1123332111111111',
      '1233333211111111',
      '1233343211111111',
      '1123332111111211',
      '1112221111112321',
      '1111111111111211',
      '1111111111111111',
      '1111111122211111',
      '1111111233321111',
      '1121111233432111',
      '1232111123321111',
      '1121111112211111',
      '1111111111111111',
      '1111111111111111',
    ],
    palette: { 1: '#6a5440', 2: '#54402e', 3: '#8a7258', 4: '#a89070' },
  },
  /** Snowflakes on ice blue, like Mt. Silver. */
  snow: {
    tile: [
      '1111111111111111',
      '1111111211111111',
      '1111121212111111',
      '1111112321111111',
      '1112223432221111',
      '1111112321111111',
      '1111121212111111',
      '1111111211111111',
      '1111111111111111',
      '1111111111111121',
      '1111111111111111',
      '1121111111111111',
      '1232111111111111',
      '1121111111111111',
      '1111111111111111',
      '1111111111111111',
    ],
    palette: { 1: '#88b0d8', 2: '#a8c8e8', 3: '#d0e4f8', 4: '#ffffff' },
  },
  /** Little ghosts on purple, like Lavender Tower. */
  tower: {
    tile: [
      '1111111111111111',
      '1111112222111111',
      '1111123333211111',
      '1111233333321111',
      '1111234334321111',
      '1111233333321111',
      '1111233333321111',
      '1111232323221111',
      '1111121212111111',
      '1111111111111111',
      '1111111111111111',
      '1111111111111311',
      '1111111111113331',
      '1111111111111311',
      '1111111111111111',
      '1111111111111111',
    ],
    palette: { 1: '#5a4078', 2: '#6a4c8c', 3: '#8468a8', 4: '#3a2850' },
  },
  /** Gold stars on emerald, for the gold supporters (the Supporter frame's colors). */
  supporter: {
    tile: [
      '1111111111111111',
      '1111111311111111',
      '1111113331111111',
      '1113333433331111',
      '1111333333311111',
      '1111133333111111',
      '1111133133111111',
      '1111311111311111',
      '1111111111111111',
      '1111111111111111',
      '1111111111111311',
      '1111111111113431',
      '1111111111111311',
      '1111111111111111',
      '1121111111111111',
      '1111111111111111',
    ],
    palette: { 1: '#1e6a4a', 2: '#2a7e5a', 3: '#f8d030', 4: '#fff4b0' },
  },
  /** Jack-o'-lanterns and bats on a haunted purple, for filling the Noite das Bruxas candy jar. */
  haunted: {
    tile: [
      '1111111111111111',
      '1111151111111211',
      '1113333311111111',
      '1133433431111111',
      '1133333331111111',
      '1134444431111111',
      '1113333311111111',
      '1111111111111111',
      '1111111111111111',
      '1111111111111111',
      '1211111111111111',
      '1111111116111116',
      '1111111116616166',
      '1111111111666661',
      '1111111111161611',
      '1111111111111111',
    ],
    palette: { 1: '#3a2450', 2: '#7058a0', 3: '#c06428', 4: '#f0b048', 5: '#4a7a30', 6: '#24142e' },
  },
  /** Packed earth with spheres and a flag, like a Secret Base dug in Diamond and Pearl's Underground (`game/hiddenGifts.ts`). */
  secretBase: {
    tile: [
      '1111111111111111',
      '1112111111111211',
      '1111111111111111',
      '1111133311111111',
      '1111344431111111',
      '1111344531111111',
      '1111133311111121',
      '1211111111111111',
      '1111111111611111',
      '1111111111677711',
      '1111111111677771',
      '1111111111677711',
      '1121111111611111',
      '1111111111611111',
      '1111111112222111',
      '1111111111111111',
    ],
    palette: { 1: '#8a6a48', 2: '#6e5238', 3: '#2c4c88', 4: '#68b8f8', 5: '#ffffff', 6: '#3a2c20', 7: '#e03838' },
  },
  /** Natal 2026, from a day's present: a little tree under its star and a wrapped present on wrapping-paper red, snow between them. */
  christmas: {
    tile: [
      '1111111111111111',
      '1111411111111211',
      '1114441111111111',
      '1111411111111111',
      '1113331111111111',
      '1133633111151111',
      '1113331111111111',
      '1133333111111111',
      '1336333311111111',
      '1111711111147411',
      '1111711111144411',
      '1211111111555551',
      '1111111111445441',
      '1111151111555551',
      '1111111111555551',
      '1111111111111111',
    ],
    palette: { 1: '#8c1c2c', 2: '#a83040', 3: '#2c9c48', 4: '#f8d030', 5: '#f4f4f8', 6: '#e86070', 7: '#5a3418' },
  },
} as const satisfies Record<WallpaperId, Wallpaper>

export const DEFAULT_WALLPAPER: WallpaperId = 'classic'

const frameIcons = new Map<FrameId, string>()

/** A frame as a small icon (the Poké Mart's rows): its ball, or its rings as nested squares. */
export const frameIcon = (id: FrameId) => {
  let url = frameIcons.get(id)
  if (!url) {
    const f: CardFrame = CARD_FRAMES[id]
    const size = f.ball?.[0].length ?? 7
    const canvas = createCanvas(size, size)
    const ctx = context2d(canvas)
    if (f.ball) ctx.drawImage(fromStrings(f.ball[0], f.ball[1]), 0, 0)
    else
      [f.edge, f.light, f.main, f.accent].forEach((color, i) => {
        ctx.fillStyle = color
        ctx.fillRect(i, i, 7 - i * 2, 7 - i * 2)
      })
    frameIcons.set(id, (url = canvas.toDataURL()))
  }
  return url
}

const artUrls = new Map<BallArt, string>()

/** A piece of frame art (a corner's ball, a crest) as a data URL, for the screens that show it bigger (the Hall, the Trainer Card). */
export const frameArtUrl = (art: BallArt) => {
  let url = artUrls.get(art)
  if (!url) {
    const sprite = fromStrings(art[0], art[1])
    const canvas = createCanvas(sprite.width, sprite.height)
    context2d(canvas).drawImage(sprite, 0, 0)
    artUrls.set(art, (url = canvas.toDataURL()))
  }
  return url
}

/** The Era 1 marks: the winged coin and the coin of a top place (`era1`), the Champion's crown and ruby (`era1Champion`). */
export const ERA1_MARKS = { hall: ERA_WINGS, coin: ERA_COIN, champion: CROWN, ruby: RUBY } as const satisfies Record<string, BallArt>

/** The mark an Era 1 title wears in the ★'s place (the share cards, the Trainer Card): the Champion's ruby, the Legend's coin. */
export const titleMark = (title: TitleId | null): BallArt | null => (title === 'era1Champion' ? RUBY : title === 'era1Legend' ? ERA_COIN : null)

const wallpaperUrls = new Map<WallpaperId, string>()

/** A wallpaper's tile as a data URL, for a CSS background (scaled in whole `--px` steps). */
export const wallpaperUrl = (id: WallpaperId = DEFAULT_WALLPAPER) => {
  let url = wallpaperUrls.get(id)
  if (!url) {
    const { tile, palette } = PC_WALLPAPERS[id]
    const sprite = fromStrings(tile, palette)
    const canvas = createCanvas(sprite.width, sprite.height)
    context2d(canvas).drawImage(sprite, 0, 0)
    wallpaperUrls.set(id, (url = canvas.toDataURL()))
  }
  return url
}
