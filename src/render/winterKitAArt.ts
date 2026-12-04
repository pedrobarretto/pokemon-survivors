import { context2d, createCanvas, fromStrings, lazy, type Palette, type PixelSprite } from '../engine/pixelart'

/**
 * Pixel art of Natal 2026's first batch of families
 * (`game/winterKitAMoves.ts`, `game/winterKitASystem.ts`): the sprites their
 * effects blit and their move icons. Only the engine is imported, so `art.ts`
 * can spread the icons in without a cycle.
 */

const sprite = (rows: readonly string[], palette: Palette) => {
  const w = Math.max(...rows.map((r) => r.length))
  return fromStrings(rows.map((r) => r.padEnd(w, '.')), palette)
}

/** A one-pixel dark outline around a sprite. */
const outline = (s: PixelSprite, color = '#181818'): PixelSprite => {
  const canvas = createCanvas(s.width + 2, s.height + 2)
  const ctx = context2d(canvas)
  const sil = createCanvas(s.width, s.height)
  const sctx = context2d(sil)
  sctx.drawImage(s, 0, 0)
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = color
  sctx.fillRect(0, 0, sil.width, sil.height)
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const) ctx.drawImage(sil, dx, dy)
  ctx.drawImage(s, 1, 1)
  return canvas
}

const icon = (rows: readonly string[], palette: Palette) => () => outline(sprite(rows, palette))

/* ---------------- Delibird's presents ---------------- */

/**
 * A wrapped present, seen a little from above: the bow, the lid, the box and its ribbon cross
 * (1 paper shade, 2 paper, 3 paper light, 4 ribbon, 5 ribbon light).
 */
const BOX = [
  '..4...4..',
  '.454.454.',
  '..45454..',
  '333353333',
  '222242222',
  '111141111',
  '.3224223.',
  '.4444444.',
  '.2224222.',
  '.1114111.',
]

/** The big one: the same present, a size up. */
const BOX_BIG = [
  '...44...44...',
  '..4554.4554..',
  '...4454544...',
  '....45554....',
  '3333335333333',
  '2222224222222',
  '2222224222222',
  '1111114111111',
  '.32222422223.',
  '.22222422222.',
  '.44444444444.',
  '.22222422222.',
  '.11111411111.',
]

/** A present's lid alone, flying off as it bursts. */
const LID = ['..4...4..', '.454.454.', '..45454..', '333353333', '222242222', '111141111']
const LID_BIG = ['...44...44...', '..4554.4554..', '...4454544...', '....45554....', '3333335333333', '2222224222222', '1111114111111']

/** The paper and ribbon of each present: small (blue), medium (green), big (red and gold), and the healing one (white and pink). */
const PAPERS: readonly Palette[] = [
  { 1: '#2850a0', 2: '#4880e0', 3: '#90b8f8', 4: '#e0a818', 5: '#f8e070' },
  { 1: '#1c7038', 2: '#3cac58', 3: '#88e098', 4: '#d03038', 5: '#f88878' },
  { 1: '#a01c28', 2: '#e03c40', 3: '#f88078', 4: '#e8b020', 5: '#fff0a0' },
  { 1: '#c898b0', 2: '#f8e8f0', 3: '#ffffff', 4: '#e84880', 5: '#f8a0c0' },
]

/** The confetti each present throws: its paper and ribbon, and white. */
export const PRESENT_CONFETTI = [
  ['#4880e0', '#f8e070', '#ffffff', '#90b8f8'],
  ['#3cac58', '#f88878', '#ffffff', '#d03038'],
  ['#e03c40', '#fff0a0', '#ffffff', '#e8b020', '#3cac58'],
  ['#f8a0c0', '#e84880', '#ffffff'],
] as const

/** The heart over a healing present (1 shade, 2 heart, 3 its shine). */
const HEART = ['.11.11.', '1321221', '1222221', '.12221.', '..121..', '...1...']

/** A five-point star off a big present's burst (1 gold, 2 light, 3 white). */
const STAR = ['...1...', '...2...', '.12321.', '..232..', '.12.21.', '.1...1.']

/** Delibird's sack beside its meter: a white sack tied in red (1 shade, 2 cloth, 3 light, 4 the tie). */
const SACK = ['..2.2..', '..444..', '.12321.', '1223321', '1222321', '1222221', '.11111.']

/* ---------------- Stantler's antlers ---------------- */

/** The psychic shield in front of the charge, facing right: a curved pane (1 edge, 2 pane, 3 light, 4 the glint). */
const SHIELD = [
  '.11.....',
  '.1231...',
  '..1231..',
  '...1231.',
  '...12341',
  '....1231',
  '....1241',
  '....1231',
  '....1241',
  '....1231',
  '...12341',
  '...1231.',
  '..1231..',
  '.1231...',
  '.11.....',
]

/** A mote of the antlers' light (1 glow, 2 light). */
const MOTE = ['.1.', '121', '.1.']

/** An antler beside Stantler's meter (1 shade, 2 horn, 3 the orb). */
const ANTLER = ['3.2..3.', '2.2.2..', '.222...', '..2.3..', '..22...', '..2....', '.12....']

/* ---------------- Vanillite's cold ---------------- */

/** A snowflake: six arms round a bright heart (1 ice, 2 white). */
const FLAKE = ['...1...', '.1.1.1.', '..121..', '1122211', '..121..', '.1.1.1.', '...1...']

/** A small ice crystal orbiting Vanillite as the cold gathers (1 shade, 2 ice, 3 light). */
const CRYSTAL = ['.3.', '323', '222', '121', '.1.']

/** Mirror Shot's flash, flying right: a lozenge of light off polished ice (1 edge, 2 ice, 3 light, 4 white). */
const MIRROR = ['....11...', '..112321.', '112344321', '..112321.', '....11...']

/** The glint Mirror Shot leaves where it started and on what it hits: a four-point flare. */
const GLINT = ['...1...', '...2...', '..121..', '1223221', '..121..', '...2...', '...1...']

/* ---------------- Eiscue's Ice Face ---------------- */

/** The Ice Face's block coming down on a foe (1 shade, 2 ice, 3 light, 4 white, 5 the face's line). */
const BLOCK = [
  '.3333333333.',
  '344444444443',
  '342222222223',
  '342222222223',
  '342252252223',
  '342222222223',
  '342225552223',
  '342222222223',
  '342222222213',
  '342222222113',
  '311111111113',
  '.1111111111.',
]

/** Chunks of the block as it shatters (1 shade, 2 ice, 3 light). */
const CHUNK_A = ['.33.', '3221', '3211', '.11.']
const CHUNK_B = ['..3..', '.322.', '32221', '.211.', '..1..']

/** A shard of the Ice Face flying right (1 shade, 2 ice, 3 light). */
const SHARD = ['.11....', '1222333', '.11....']

/** The block beside Eiscue's meter. */
const CUBE = ['.3333.', '344443', '342213', '342213', '311113', '.1111.']

const ICE = { 1: '#4888c0', 2: '#98d0f0', 3: '#d8f0ff', 4: '#ffffff', 5: '#285890' } as const

export const WINTER_A_FX = {
  boxes: lazy(() => PAPERS.map((paper, kind) => outline(sprite(kind === 2 ? BOX_BIG : BOX, paper), '#201018'))),
  lids: lazy(() => PAPERS.map((paper, kind) => outline(sprite(kind === 2 ? LID_BIG : LID, paper), '#201018'))),
  heart: lazy(() => outline(sprite(HEART, { 1: '#c02058', 2: '#f85888', 3: '#ffffff' }), '#501028')),
  star: lazy(() => sprite(STAR, { 1: '#e8a020', 2: '#f8e070', 3: '#ffffff' })),
  sack: lazy(() => outline(sprite(SACK, { 1: '#a09078', 2: '#f0e8d8', 3: '#ffffff', 4: '#d83838' }), '#281810')),
  shield: lazy(() => sprite(SHIELD, { 1: '#8038b0', 2: '#d070e8', 3: '#f8b8f8', 4: '#ffffff' })),
  mote: lazy(() => sprite(MOTE, { 1: '#d070e8', 2: '#ffffff' })),
  antler: lazy(() => outline(sprite(ANTLER, { 1: '#785838', 2: '#e8d8b0', 3: '#d070e8' }), '#281810')),
  flake: lazy(() => sprite(FLAKE, { 1: '#b8e4f8', 2: '#ffffff' })),
  frostMote: lazy(() => sprite(MOTE, { 1: '#98d8f8', 2: '#ffffff' })),
  flakeTwin: lazy(() => sprite(FLAKE, { 1: '#c0b8f8', 2: '#ffffff' })),
  crystal: lazy(() => outline(sprite(CRYSTAL, ICE), '#204870')),
  mirror: lazy(() => outline(sprite(MIRROR, { 1: '#6890b8', 2: '#a8d0f0', 3: '#e0f4ff', 4: '#ffffff' }), '#284868')),
  glint: lazy(() => sprite(GLINT, { 1: '#a8d0f0', 2: '#e0f4ff' })),
  block: lazy(() => outline(sprite(BLOCK, ICE), '#183858')),
  chunkA: lazy(() => outline(sprite(CHUNK_A, ICE), '#183858')),
  chunkB: lazy(() => outline(sprite(CHUNK_B, ICE), '#183858')),
  shard: lazy(() => outline(sprite(SHARD, ICE), '#183858')),
  cube: lazy(() => outline(sprite(CUBE, ICE), '#183858')),
}

/* ---------------- Move icons ---------------- */

export const WINTER_KIT_A_ICONS = {
  present: icon(['..3...3...', '.343.343..', '..34343...', '2222322222', '1111311111', '.12131211.', '.33333333.', '.12131211.', '.11131111.'], { 1: '#c83038', 2: '#f07068', 3: '#f8d848' }),
  psyshieldBash: icon(['3..3......', '3.33..11..', '.33..1221.', '..3...1221', '..33...121', '..3....121', '......1221', '.....1221.', '......11..'], { 1: '#8038b0', 2: '#f0a0f8', 3: '#e8d8b0' }),
  mirrorShot: icon(['....1.....', '....2.....', '...121....', '..12321...', '1123332111', '..12321...', '...121....', '....2.....', '....1.....'], { 1: '#6890b8', 2: '#c8e4f8', 3: '#ffffff' }),
  headbutt: icon(['.33333333.', '3444444443', '3422222223', '3425225223', '3422222223', '3422555223', '3422222213', '3111111113', '.11111111.'], ICE),
} as const satisfies Record<string, () => PixelSprite>
