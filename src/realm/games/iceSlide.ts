import { playSfx } from '../../engine/audio'
import type { Dir8 } from '../../engine/math'
import { context2d, createCanvas, fromStrings, lazy } from '../../engine/pixelart'
import { gameClock, natalGamesWords } from '../../i18n/natal/minigames'
import { detail } from '../../render/quality'
import { drawPokemon, loadSpecies, sprites } from '../../render/sprites'
import { h } from '../../ui/dom'
import { burst, drawFx, drawIcon, drawText, partnerDex, plate, shakeOffset, stepFx, textWidth, type Particle, type Popup } from './arcadeKit'
import type { GameInput, GameRun, SoloCtx, SoloGame } from './frame'
import { callout, gameSheet, sheetTitle, type Rect } from './gameSheet'
import { cellAt, iceMedal, icePuzzle, iceScore, iceSolution, movesToExit, slide, type Cell, type IceDir, type IcePuzzle } from './iceSlide.rules'
import { natalGamesDay, natalGamesDev } from './natalGames'

/**
 * Gelo Liso (`MINIGAMES.iceSlide`), at Natal's winter stall on the trail: the
 * day's ice puzzle (`iceSlide.rules.ts`). The player's partner stands on a
 * frozen pond ringed by a snow bank; a swipe (or an arrow key) sends it
 * sliding until a rock stops it or it lands on snow, and the flag marks the
 * gap in the bank it has to leave by. The star counts the day's minimum of
 * moves; ↺ puts the partner back at the start (the moves start over, the
 * clock doesn't), and blinks when there's no way out from where it stands.
 *
 * The pond is drawn whole on a canvas that follows the stage (`fluid`):
 * upright on a phone held upright, turned on its side (rows for columns)
 * when the screen is wide, the same puzzle either way. Only numbers are
 * drawn on it; the words are the kit's sheet, a banner at the foot upright
 * and a card beside the pond sideways.
 *
 * Touch: swipe anywhere, or tap the side of the partner to slide to. Keys:
 * the arrows or WASD, R to start over.
 */

/** A cell's side and the snow bank's width round the pond (game px). */
const T = 16
const RIM = 8

/** How fast the partner slides (cells a second), and how long a slide lasts at least. */
const SLIDE = { speed: 17, min: 0.1 } as const

/** Upright: the HUD's row over the pond and the ↺ key under it. Sideways: the HUD's column beside it. */
const HUD_H = 13
const KEY = { w: 34, h: 20 } as const
const SIDE = 46

const C = {
  night: '#141c34',
  drift: '#1d2a4a',
  bank: '#eef7ff',
  bankLo: '#c3d9ee',
  bankEdge: '#7f9fc6',
  ice: '#aee0f4',
  iceAlt: '#a3d8ef',
  iceShade: '#8cc4e2',
  glint: '#e6f8ff',
  crack: '#8fcbe6',
  snow: '#f6fcff',
  snowLo: '#cfe3f4',
  ink: '#22304a',
  gold: '#f8d030',
  plank: '#c48c52',
  plankLo: '#8c5c32',
} as const

/** A boulder with snow on it, a little taller than its cell (it hides the feet of whoever stands behind). */
const ROCK_ROWS = [
  [
    '.....osssso.....',
    '...oosssssssoo..',
    '..ossssssssssso.',
    '.osssbsssssbssso',
    '.osbbllsssbblmmo',
    'oblllllbbbllmmdo',
    'ollllllllllmmmdo',
    'olllllllllmmmmdo',
    'ollllmllllmmmddo',
    'olllmmmllmmmmddo',
    'ollmmmmmmmmmdddo',
    'olmmmmmmmmmddddo',
    'ommmmmdmmmdddddo',
    'ommdmdddmddddddo',
    '.odddddddddddddo',
    '.oddddddddddddo.',
    '..oooooooooooo..',
  ],
  [
    '................',
    '......ossso.....',
    '....oossssso....',
    '..oosssssssso...',
    '.osssbbsssssso..',
    '.osbbllbssbbsmo.',
    'oblllllllbllmmo.',
    'olllllllllmmmmdo',
    'ollllmlllmmmmddo',
    'olllmmllmmmmdddo',
    'ollmmmmmmmmddddo',
    'olmmmmmmmmdddddo',
    'ommmmdmmmddddddo',
    'ommddddmdddddddo',
    '.odddddddddddddo',
    '.oddddddddddddo.',
    '..oooooooooooo..',
  ],
] as const

const ROCK_PALETTE = { o: C.ink, s: '#ffffff', b: '#cfe3f4', l: '#a3b3cc', m: '#7888a6', d: '#55627f' } as const

const ROCKS = lazy(() => ROCK_ROWS.flatMap((rows) => [fromStrings(rows, ROCK_PALETTE), fromStrings(rows, ROCK_PALETTE, { mirror: true })]))

/** The flag by the way out. */
const FLAG = lazy(() =>
  fromStrings(['.oo......', '.orooo...', '.orrrroo.', '.orrrrrro', '.orrrroo.', '.orooo...', '.oo......', '.oo......', '.oo......', '.oo......', '.oo......', 'oooo.....'], { o: C.ink, r: '#e83a3a' }),
)

/** The HUD's own icons, beside the kit's clock and star: steps taken, and the ↺ on its key. */
const STEPS = lazy(() => fromStrings(['...1...', '..111..', '.1.1.1.', '1111111', '.1.1.1.', '..111..', '...1...'], { 1: '#ffffff' }))
const AGAIN = lazy(() => fromStrings(['...1111..', '..1....1.', '.1......1', '.1.......', '111.....1', '.1.....1.', '.......1.', '..11111..'], { 1: C.ink }))

/** The chevron that points out of the way out (pointing up; turned for the other sides). */
const CHEVRON = ['...o...', '..o1o..', '.o111o.', 'o11o11o', 'ooo.ooo'] as const

/** A cheap, steady number in [0, 1) for a cell: where its glints and cracks go. */
const noise = (x: number, y: number, k: number) => {
  let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

type Layout = {
  flip: boolean
  /** The pond with its bank: its box on the canvas. */
  board: Rect
  /** Where each HUD plate's left edge and top are, and the ↺ key. */
  hud: { steps: { x: number; y: number }; par: { x: number; y: number }; clock: { x: number; y: number }; align: 'row' | 'column' }
  key: Rect
}

/** What the wide screen keeps for the pond and its HUD's column (game px): the card stands past it. */
const WIDE_KEEP = SIDE + 6 + (12 * T + RIM * 2) + 6

const layoutOf = (w: number, hgt: number, free: Rect, p: IcePuzzle): Layout => {
  const flip = w > hgt
  const cols = (flip ? p.h : p.w) - 2
  const rows = (flip ? p.w : p.h) - 2
  const bw = cols * T + RIM * 2
  const bh = rows * T + RIM * 2
  if (!flip) {
    const total = HUD_H + 4 + bh + 5 + KEY.h
    const top = Math.max(1, Math.floor((free.h - total) / 2))
    const bx = Math.floor((w - bw) / 2)
    const by = top + HUD_H + 4
    return {
      flip,
      board: { x: bx, y: by, w: bw, h: bh },
      hud: { steps: { x: bx, y: top }, par: { x: bx + Math.floor(bw / 2), y: top }, clock: { x: bx + bw, y: top }, align: 'row' },
      key: { x: bx + bw - KEY.w, y: by + bh + 5, w: KEY.w, h: KEY.h },
    }
  }
  const total = SIDE + 6 + bw
  const left = Math.max(1, Math.floor((free.w - total) / 2))
  const bx = left + SIDE + 6
  const by = Math.max(0, Math.floor((hgt - bh) / 2))
  return {
    flip,
    board: { x: bx, y: by, w: bw, h: bh },
    hud: { steps: { x: left, y: by + 8 }, par: { x: left, y: by + 26 }, clock: { x: left, y: by + 44 }, align: 'column' },
    key: { x: left + Math.floor((SIDE - KEY.w) / 2), y: by + bh - KEY.h - 8, w: KEY.w, h: KEY.h },
  }
}

/** A way to slide as the screen shows it when the pond lies on its side (rows for columns), and back: its own inverse. */
const TURNED: Record<IceDir, IceDir> = { up: 'left', left: 'up', right: 'down', down: 'right' }

/** The way a sprite faces sliding `dir` on the screen. */
const FACING: Record<IceDir, Dir8> = { down: 0, right: 2, up: 4, left: 6 }

const STEP: Record<IceDir, { x: number; y: number }> = { up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 } }

/** A cell's middle on the canvas (a cell of the bank falls on the bank's outer edge). */
const middleOf = (L: Layout, c: Cell) => {
  const col = L.flip ? c.y : c.x
  const row = L.flip ? c.x : c.y
  return { x: L.board.x + RIM + (col - 1) * T + T / 2, y: L.board.y + RIM + (row - 1) * T + T / 2 }
}

/** The side of the pond the way out is on, as the screen shows it. */
const exitSide = (p: IcePuzzle, flip: boolean): IceDir => {
  const side: IceDir = p.exit.y === 0 ? 'up' : p.exit.y === p.h - 1 ? 'down' : p.exit.x === 0 ? 'left' : 'right'
  return flip ? TURNED[side] : side
}

/** The pond as it lies still (the bank, the ice, its glints, the snow, the gap), painted once per puzzle and way it's held. */
const ponds = new Map<string, HTMLCanvasElement>()

const pondArt = (p: IcePuzzle, flip: boolean) => {
  const key = `${p.day}:${flip}`
  const hit = ponds.get(key)
  if (hit) return hit
  const cols = (flip ? p.h : p.w) - 2
  const rows = (flip ? p.w : p.h) - 2
  const w = cols * T + RIM * 2
  const hgt = rows * T + RIM * 2
  const c = createCanvas(w, hgt)
  const g = context2d(c)
  /** The cell the screen's (col, row) of the ice shows, 0-based inside the bank. */
  const at = (col: number, row: number) => (flip ? cellAt(p, row + 1, col + 1) : cellAt(p, col + 1, row + 1))

  // The bank: a ring of packed snow with its corners cut, lit from above.
  g.fillStyle = C.bankEdge
  g.fillRect(2, 0, w - 4, hgt)
  g.fillRect(0, 2, w, hgt - 4)
  g.fillRect(1, 1, w - 2, hgt - 2)
  g.fillStyle = C.bank
  g.fillRect(3, 1, w - 6, hgt - 2)
  g.fillRect(1, 3, w - 2, hgt - 6)
  g.fillRect(2, 2, w - 4, hgt - 4)
  g.fillStyle = C.bankLo
  g.fillRect(3, hgt - 3, w - 6, 2)
  for (let i = 0; i < (w + hgt) / 3; i++) {
    // Lumps along the bank, so it reads as snow shovelled aside.
    const along = noise(i, 7, 3)
    const onTop = noise(i, 3, 5) < w / (w + hgt)
    const far = noise(i, 1, 9) < 0.5
    const x = onTop ? 4 + Math.floor(along * (w - 10)) : far ? w - RIM + 2 : 2
    const y = onTop ? (far ? hgt - RIM + 2 : 2) : 4 + Math.floor(along * (hgt - 10))
    g.fillStyle = noise(i, 5, 11) < 0.5 ? '#ffffff' : C.snowLo
    g.fillRect(x, y, 3, 1)
    g.fillRect(x + 1, y + 1, 2, 1)
  }

  // The ice, a faint checker to count cells by.
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const x = RIM + col * T
      const y = RIM + row * T
      g.fillStyle = (col + row) % 2 ? C.iceAlt : C.ice
      g.fillRect(x, y, T, T)
      // Glints: short diagonal strokes; here and there a crack.
      const n = noise(col, row, flip ? 2 : 1)
      if (n < 0.42) {
        const gx = x + 2 + Math.floor(noise(col, row, 4) * 8)
        const gy = y + 3 + Math.floor(noise(col, row, 6) * 7)
        g.fillStyle = C.glint
        for (let i = 0; i < 4; i++) g.fillRect(gx + i, gy + 3 - i, 1, 1)
        if (n < 0.16) for (let i = 0; i < 3; i++) g.fillRect(gx + 3 + i, gy + 5 - i, 1, 1)
      } else if (n > 0.9) {
        const gx = x + 3 + Math.floor(noise(col, row, 8) * 6)
        g.fillStyle = C.crack
        g.fillRect(gx, y + 4, 1, 3)
        g.fillRect(gx + 1, y + 7, 1, 2)
        g.fillRect(gx - 1, y + 9, 1, 2)
      }
    }
  // The bank's shadow on the ice along its top and left, and its lit lip along the bottom and right.
  g.fillStyle = C.iceShade
  g.fillRect(RIM, RIM, w - RIM * 2, 2)
  g.fillRect(RIM, RIM, 1, hgt - RIM * 2)
  g.fillStyle = C.bankLo
  g.fillRect(RIM - 1, RIM - 1, w - RIM * 2 + 2, 1)
  g.fillRect(RIM - 1, RIM - 1, 1, hgt - RIM * 2 + 2)

  // Snow lying on the ice (the start's too): a soft patch that stops whoever lands on it.
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      if (at(col, row) !== 'snow') continue
      const x = RIM + col * T
      const y = RIM + row * T
      const inset = [5, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5]
      inset.forEach((d, i) => {
        g.fillStyle = i >= 13 ? C.snowLo : C.snow
        g.fillRect(x + d, y + i, T - d * 2, 1)
      })
      g.fillStyle = C.snowLo
      g.fillRect(x + 9, y + 9, 3, 1)
      g.fillRect(x + 4, y + 6, 2, 1)
      g.fillStyle = '#ffffff'
      g.fillRect(x + 5, y + 2, 4, 1)
      g.fillRect(x + 3, y + 4, 2, 1)
    }

  // The rocks' shadows on the ice (the rocks themselves are drawn among whoever stands on it).
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      if (at(col, row) !== 'rock') continue
      g.fillStyle = 'rgba(40,84,130,0.3)'
      g.fillRect(RIM + col * T + 1, RIM + row * T + T - 2, T, 3)
    }

  // The way out: the bank opens onto the ice.
  const side = exitSide(p, flip)
  const col = (flip ? p.exit.y : p.exit.x) - 1
  const row = (flip ? p.exit.x : p.exit.y) - 1
  const gap = side === 'up' ? { x: RIM + col * T, y: 0, w: T, h: RIM } : side === 'down' ? { x: RIM + col * T, y: hgt - RIM, w: T, h: RIM } : side === 'left' ? { x: 0, y: RIM + row * T, w: RIM, h: T } : { x: w - RIM, y: RIM + row * T, w: RIM, h: T }
  // Planks laid across the bank, a dusting of snow on them.
  g.fillStyle = C.plank
  g.fillRect(gap.x, gap.y, gap.w, gap.h)
  g.fillStyle = C.plankLo
  if (side === 'up' || side === 'down') {
    for (let y = gap.y + 1; y < gap.y + gap.h; y += 3) g.fillRect(gap.x, y, gap.w, 1)
    g.fillRect(gap.x, gap.y, 1, gap.h)
    g.fillRect(gap.x + gap.w - 1, gap.y, 1, gap.h)
  } else {
    for (let x = gap.x + 1; x < gap.x + gap.w; x += 3) g.fillRect(x, gap.y, 1, gap.h)
    g.fillRect(gap.x, gap.y, gap.w, 1)
    g.fillRect(gap.x, gap.y + gap.h - 1, gap.w, 1)
  }
  g.fillStyle = C.snow
  g.fillRect(gap.x + 2, gap.y + 2, 2, 1)
  g.fillRect(gap.x + gap.w - 5, gap.y + gap.h - 3, 3, 1)
  if (ponds.size > 6) ponds.clear()
  ponds.set(key, c)
  return c
}

/** The night round the pond: a snowy clearing, painted once per screen size. */
const nights = new Map<string, HTMLCanvasElement>()
const nightArt = (w: number, hgt: number) => {
  const key = `${w}x${hgt}`
  const hit = nights.get(key)
  if (hit) return hit
  const c = createCanvas(w, hgt)
  const g = context2d(c)
  g.fillStyle = C.night
  g.fillRect(0, 0, w, hgt)
  // Drifts: long low mounds of a paler blue, and a scatter of snow that caught the light.
  for (let i = 0; i < Math.ceil((w * hgt) / 2600); i++) {
    const x = Math.floor(noise(i, 1, 21) * w)
    const y = Math.floor(noise(i, 2, 23) * hgt)
    const len = 14 + Math.floor(noise(i, 3, 25) * 22)
    g.fillStyle = C.drift
    g.fillRect(x - len / 2 + 2, y, len - 4, 1)
    g.fillRect(x - len / 2, y + 1, len, 2)
  }
  for (let i = 0; i < Math.ceil((w * hgt) / 700); i++) {
    g.fillStyle = noise(i, 4, 27) < 0.3 ? '#5a6e9a' : '#34456e'
    g.fillRect(Math.floor(noise(i, 5, 29) * w), Math.floor(noise(i, 6, 31) * hgt), 1, 1)
  }
  if (nights.size > 4) nights.clear()
  nights.set(key, c)
  return c
}

const MEDALS = { gold: ['#f8d030', '#fff4a8', '#b8860b'], silver: ['#d0d8e4', '#ffffff', '#8792a8'], bronze: ['#d88848', '#f8c090', '#96521e'] } as const

/** The medal a solve earns, its middle at (x, y): two ribbons and a disc with a star on it. */
const drawMedal = (g: CanvasRenderingContext2D, x: number, y: number, medal: keyof typeof MEDALS) => {
  const [face, hi, lo] = MEDALS[medal]
  g.fillStyle = C.ink
  g.fillRect(x - 8, y - 17, 7, 13)
  g.fillRect(x + 1, y - 17, 7, 13)
  g.fillStyle = '#e83a3a'
  g.fillRect(x - 7, y - 16, 5, 11)
  g.fillStyle = '#3a78e8'
  g.fillRect(x + 2, y - 16, 5, 11)
  const r = 10
  for (let dy = -r; dy <= r; dy++) {
    const span = Math.round(Math.sqrt(r * r - dy * dy))
    g.fillStyle = C.ink
    g.fillRect(x - span - 1, y + dy, span * 2 + 2, 1)
  }
  for (let dy = -r + 1; dy <= r - 1; dy++) {
    const span = Math.round(Math.sqrt((r - 1) * (r - 1) - dy * dy))
    g.fillStyle = dy < -4 ? hi : dy > 5 ? lo : face
    g.fillRect(x - span, y + dy, span * 2, 1)
  }
  // The star.
  g.fillStyle = lo
  const star = ['...1...', '...1...', '1111111', '.11111.', '..111..', '.11.11.', '.1...1.']
  star.forEach((row, j) => [...row].forEach((ch, i) => ch === '1' && g.fillRect(x - 3 + i, y - 3 + j, 1, 1)))
}

/** The medals as pictures (the screen draws them twice their size), made once each. */
const medalArts = new Map<keyof typeof MEDALS, HTMLCanvasElement>()
const medalArt = (medal: keyof typeof MEDALS) => {
  let c = medalArts.get(medal)
  if (!c) {
    c = createCanvas(24, 30)
    drawMedal(context2d(c), 12, 19, medal)
    medalArts.set(medal, c)
  }
  return c
}

/** A slide under way: the cells it crosses from `from`, how far along it is and how long it lasts. */
type Sliding = { from: Cell; path: readonly Cell[]; dir: IceDir; t: number; dur: number }

/** A scratch the partner's slide left on the ice, between two cells; it fades. */
type Scratch = { a: Cell; b: Cell; age: number }

const inRect = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h

const start = (ctx: SoloCtx): GameRun => {
  const w = natalGamesWords().ice
  const puzzle = icePuzzle(natalGamesDay())
  const toExit = movesToExit(puzzle)
  const dex = partnerDex(ctx.partner)
  void loadSpecies(dex, ctx.shiny).catch(() => {})

  /** The canvas as last drawn, which the kit's sheet tracks. */
  const view = { w: 164, h: 280 }
  const sheet = gameSheet(ctx.stage, view, { x: WIDE_KEEP, y: 0 })
  let L: Layout = layoutOf(view.w, view.h, { x: 0, y: 0, ...view }, puzzle)
  /** What the sheet keeps of the canvas (its foot upright, at least its tallest banner's 86 CSS px; its right side sideways), never given back while the phone is held the same way: the pond doesn't jump when a line changes. */
  let kept = 0
  let said = ''

  let at: Cell = puzzle.start
  let facing: IceDir = 'down'
  let moves = 0
  let clock = 0
  let played = 0
  let sliding: Sliding | null = null
  let queued: IceDir | null = null
  /** Seconds since the partner left the pond; null while it plays. */
  let solved: number | null = null
  let stuck = false
  let moved = false
  let bump = 0
  let shake = 0
  let keyHeld = 0
  let swipe: { x: number; y: number; used: boolean } | null = null
  /** Dev: how long the autopilot has stood still. */
  let idle = -0.8
  const scratches: Scratch[] = []
  const parts: Particle[] = []
  const pops: Popup[] = []
  const flakes = Array.from({ length: 26 }, (_, i) => ({ x: noise(i, 1, 41), y: noise(i, 2, 43), v: 0.035 + noise(i, 3, 45) * 0.05, sway: noise(i, 4, 47) * 6 }))

  /** Says the sheet's words for where the game stands: only when they change, or the phone turns. */
  const say = () => {
    const state = solved !== null ? 'solved' : stuck ? 'stuck' : moved ? 'par' : 'hint'
    const key = `${state}:${L.flip}`
    if (key === said) return
    said = key
    const line = (text: string) => h('p', {}, text)
    if (state === 'solved') return sheet.hide()
    if (!L.flip) {
      if (state === 'stuck') return sheet.show('banner', [callout(w.stuck)])
      return sheet.show('banner', state === 'hint' ? [line(w.hint), h('p', { class: 'mg-small' }, w.hintMore)] : [line(w.par(puzzle.par)), h('p', { class: 'mg-small' }, w.reset)])
    }
    sheet.show('dock', [sheetTitle(w.goal(puzzle.par), w.kicker), state === 'stuck' ? callout(w.stuck) : line(`${w.hint} ${w.hintMore}`), h('p', { class: 'mg-small' }, w.reset), h('p', { class: 'mg-small mg-keys' }, w.keys)])
  }

  const reset = () => {
    if (solved !== null) return
    at = puzzle.start
    facing = 'down'
    moves = 0
    sliding = null
    queued = null
    stuck = false
    scratches.length = 0
    keyHeld = 0.15
    playSfx('select')
    const m = middleOf(L, at)
    burst(parts, m.x, m.y, ['#ffffff', C.snowLo], 8, 40, 60)
  }

  /** Sends the partner sliding `dir` (as the grid counts it); against a rock it only shrugs. */
  const go = (dir: IceDir) => {
    const path = slide(puzzle, at, dir)
    facing = dir
    if (path.length === 0) {
      bump = 0.14
      return void playSfx('move')
    }
    moves += 1
    moved = true
    sliding = { from: at, path, dir, t: 0, dur: Math.max(SLIDE.min, path.length / SLIDE.speed) }
    playSfx('whoosh', 80)
  }

  const land = (s: Sliding) => {
    const end = s.path.at(-1)!
    scratches.push({ a: s.from, b: end, age: 0 })
    if (scratches.length > 14) scratches.shift()
    at = end
    const m = middleOf(L, end)
    const kind = cellAt(puzzle, end.x, end.y)
    if (kind === 'exit') {
      solved = 0
      const medal = iceMedal(moves - puzzle.par)
      playSfx(medal === 'gold' ? 'shiny' : 'levelUp')
      burst(parts, m.x, m.y - 6, medal === 'gold' ? [C.gold, '#fff4a8', '#ffffff'] : ['#ffffff', '#bfe6f8', C.gold], 30, 110)
      if (moves <= puzzle.par) ctx.brag('par')
      return
    }
    if (kind === 'snow') {
      playSfx('kill')
      burst(parts, m.x, m.y + 4, ['#ffffff', C.snowLo], 10, 46, 120)
    } else {
      // Stopped by a rock: a thud, chips of ice, a small jolt.
      const d = STEP[L.flip ? TURNED[s.dir] : s.dir]
      playSfx('bone')
      burst(parts, m.x + d.x * 7, m.y + d.y * 7, [C.glint, '#ffffff', C.iceShade], 8, 60)
      bump = 0.14
      shake = 0.12
    }
    stuck = toExit[end.y * puzzle.w + end.x] === -1
    if (stuck) playSfx('denied')
  }

  /** The way a swipe or a tap points on the screen, or null when it's too short to tell. */
  const wayOf = (dx: number, dy: number, least: number): IceDir | null =>
    Math.max(Math.abs(dx), Math.abs(dy)) < least ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'

  const step = (dt: number, input: GameInput) => {
    clock += dt
    stepFx(parts, pops, dt)
    for (const s of scratches) s.age += dt
    bump = Math.max(0, bump - dt)
    shake = Math.max(0, shake - dt)
    keyHeld = Math.max(0, keyHeld - dt)
    if (solved !== null) {
      solved += dt
      return
    }
    played += dt

    // What the player asks for: a key, a swipe, or a tap beside the partner.
    let want: IceDir | null = null
    if (input.pressed('ArrowUp') || input.pressed('KeyW')) want = 'up'
    else if (input.pressed('ArrowRight') || input.pressed('KeyD')) want = 'right'
    else if (input.pressed('ArrowDown') || input.pressed('KeyS')) want = 'down'
    else if (input.pressed('ArrowLeft') || input.pressed('KeyA')) want = 'left'
    if (input.pressed('KeyR')) reset()
    const p = input.pointer
    if (p.pressed) swipe = { x: p.x, y: p.y, used: inRect(L.key, p.x, p.y) }
    if (swipe && p.pressed && swipe.used) reset()
    if (swipe && !swipe.used && p.down) {
      const way = wayOf(p.x - swipe.x, p.y - swipe.y, 9)
      if (way) {
        want = way
        swipe.used = true
      }
    }
    if (p.released && swipe) {
      if (!swipe.used) {
        const m = middleOf(L, at)
        want = wayOf(p.x - m.x, p.y - (m.y - 4), 9) ?? want
      }
      swipe = null
    }
    if (want) {
      const dir = L.flip ? TURNED[want] : want
      if (sliding) queued = dir
      else go(dir)
    }
    // Dev: the autopilot takes the shortest way out, a beat between slides.
    if (natalGamesDev.autopilot && !sliding) {
      idle += dt
      const next = idle > 0.55 ? iceSolution(puzzle, at)?.[0] : undefined
      if (next) {
        idle = 0
        go(next)
      }
    }

    if (sliding) {
      const s: Sliding = sliding
      s.t += dt
      if (s.t >= s.dur) {
        sliding = null
        land(s)
        if (queued && solved === null) go(queued)
        queued = null
      } else if (!detail.lean && Math.random() < dt * 40) {
        // Ice spray off the heels.
        const m = partnerAt()
        parts.push({ x: m.x, y: m.y + 5, vx: (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 16, life: 0.3, age: 0, color: Math.random() < 0.5 ? '#ffffff' : C.glint, size: 1, g: 90 })
      }
    }
  }

  /** Where the partner's cell middle is on the canvas now (along its slide, or nudged by a bump). */
  const partnerAt = () => {
    if (sliding) {
      const s = sliding
      const k = (s.t / s.dur) ** 1.2 * s.path.length
      const a = middleOf(L, s.from)
      const d = STEP[L.flip ? TURNED[s.dir] : s.dir]
      return { x: a.x + d.x * k * T, y: a.y + d.y * k * T }
    }
    const m = middleOf(L, at)
    const d = STEP[L.flip ? TURNED[facing] : facing]
    // A bump: a nudge toward the rock and back.
    const nudge = bump > 0 ? Math.sin((bump / 0.14) * Math.PI) * 2 : 0
    return { x: m.x + d.x * nudge, y: m.y + d.y * nudge }
  }

  const drawHud = (g: CanvasRenderingContext2D) => {
    const secs = String(Math.min(999, Math.floor(played)))
    const tile = (x: number, y: number, align: 'left' | 'center' | 'right', icon: (ix: number, iy: number) => void, text: string, color: string) => {
      const wide = textWidth(text) + 14
      const left = L.hud.align === 'column' ? x : align === 'left' ? x : align === 'center' ? x - Math.floor(wide / 2) : x - wide
      plate(g, left, y, L.hud.align === 'column' ? SIDE : wide, 11)
      icon(left + 2, y + 2)
      drawText(g, text, left + 11, y + 2, color)
    }
    tile(L.hud.steps.x, L.hud.steps.y, 'left', (x, y) => g.drawImage(STEPS(), x, y), String(moves), moves > puzzle.par ? '#ffb0a0' : '#ffffff')
    tile(L.hud.par.x, L.hud.par.y, 'center', (x, y) => drawIcon(g, 'star', x, y), String(puzzle.par), C.gold)
    tile(L.hud.clock.x, L.hud.clock.y, 'right', (x, y) => drawIcon(g, 'clock', x, y), secs, '#ffffff')

    // The ↺ key: cream, sinking as it's pressed; gold and blinking when there's no way out.
    const k = L.key
    const sink = keyHeld > 0 ? 2 : 0
    const hot = stuck && Math.floor(clock * 3) % 2 === 0
    const box = (x: number, y: number, bw: number, bh: number, color: string) => {
      g.fillStyle = color
      g.fillRect(x + 1, y, bw - 2, bh)
      g.fillRect(x, y + 1, bw, bh - 2)
    }
    box(k.x, k.y + sink, k.w, k.h - sink, C.ink)
    box(k.x + 1, k.y + 1 + sink, k.w - 2, k.h - 2 - sink, '#7a6a58')
    box(k.x + 1, k.y + 1 + sink, k.w - 2, k.h - 5, hot ? C.gold : '#f0e8d8')
    g.fillStyle = hot ? '#fff4b0' : '#ffffff'
    g.fillRect(k.x + 3, k.y + 2 + sink, k.w - 6, 1)
    g.drawImage(AGAIN(), k.x + Math.floor((k.w - 9) / 2), k.y + sink + Math.floor((k.h - 3 - 8) / 2))
  }

  const drawExit = (g: CanvasRenderingContext2D) => {
    const side = exitSide(puzzle, L.flip)
    const m = middleOf(L, puzzle.exit)
    const d = STEP[side]
    // The planks' middle: half a bank inwards of the pond's outer edge.
    const px = m.x - d.x * (RIM / 2)
    const py = m.y - d.y * (RIM / 2)
    // The flag stands beside the planks: on the bank, or past it under the pond, never over the ice.
    const foot = side === 'down' ? { x: px + 13, y: py + 17 } : side === 'up' ? { x: px + 13, y: py + 3 } : { x: px - 1, y: py - 10 }
    const wave = solved === null ? Math.floor(clock * 3) % 2 : 0
    // Kept on the canvas where the pond reaches its edge (a phone held sideways leaves no room over the bank).
    const flag = FLAG()
    g.drawImage(flag, Math.max(0, Math.min(g.canvas.width - flag.width, Math.round(foot.x) - 1)), Math.max(0, Math.min(g.canvas.height - flag.height, Math.round(foot.y) - 12 - wave)))
    if (solved !== null) return
    // The planks glow, and chevrons run out of the gap wherever the screen has room past it.
    const beat = 0.5 + 0.5 * Math.sin(clock * 5)
    g.globalAlpha = 0.25 + 0.3 * beat
    g.fillStyle = C.gold
    if (side === 'up' || side === 'down') g.fillRect(Math.round(px - T / 2), Math.round(py - RIM / 2), T, RIM)
    else g.fillRect(Math.round(px - RIM / 2), Math.round(py - T / 2), RIM, T)
    const run = (clock * 1.4) % 1
    for (let i = 0; i < 2; i++) {
      const phase = (run + i / 2) % 1
      const cx = Math.round(m.x + d.x * (4 + phase * 9))
      const cy = Math.round(m.y + d.y * (4 + phase * 9))
      g.globalAlpha = 1 - phase * 0.6
      CHEVRON.forEach((row, j) =>
        [...row].forEach((ch, c) => {
          if (ch === '.') return
          // Turned to point `side`: the art points up.
          const ox = c - 3
          const oy = j - 2
          const [qx, qy] = side === 'up' ? [ox, oy] : side === 'down' ? [ox, -oy] : side === 'left' ? [oy, ox] : [-oy, ox]
          g.fillStyle = ch === '1' ? C.gold : C.ink
          g.fillRect(cx + qx, cy + qy, 1, 1)
        }),
      )
    }
    g.globalAlpha = 1
  }

  const draw = (g: CanvasRenderingContext2D) => {
    const cw = g.canvas.width
    const ch = g.canvas.height
    const css = g.canvas.clientWidth / Math.max(1, cw) || 2
    const turned = cw > ch !== view.w > view.h
    view.w = cw
    view.h = ch
    sheet.track()
    if (turned) kept = 0
    const flip = cw > ch
    const free = sheet.free()
    kept = Math.max(kept, flip ? cw - free.w : Math.max(Math.ceil(86 / css), ch - free.h))
    L = layoutOf(cw, ch, flip ? { x: 0, y: 0, w: cw - kept, h: ch } : { x: 0, y: 0, w: cw, h: ch - kept }, puzzle)
    say()

    g.drawImage(nightArt(cw, ch), 0, 0)
    const off = shakeOffset(shake, 2)
    g.save()
    g.translate(off.x, off.y)
    g.drawImage(pondArt(puzzle, L.flip), L.board.x, L.board.y)

    // The scratches of the slides so far, fading.
    for (const s of scratches) {
      const a = middleOf(L, s.a)
      const b = middleOf(L, s.b)
      g.globalAlpha = Math.max(0.12, 0.55 - s.age * 0.05)
      g.fillStyle = C.glint
      if (a.y === b.y) g.fillRect(Math.min(a.x, b.x), a.y + 4, Math.abs(b.x - a.x), 1)
      else g.fillRect(a.x - 1, Math.min(a.y, b.y) + 4, 1, Math.abs(b.y - a.y))
    }
    g.globalAlpha = 1
    drawExit(g)

    // The rocks and the partner, row by row from the back, so a rock hides the feet of whoever stands behind it.
    const s = sprites(dex, ctx.shiny)
    const me = partnerAt()
    const cols = (L.flip ? puzzle.h : puzzle.w) - 2
    const rows = (L.flip ? puzzle.w : puzzle.h) - 2
    const meRow = Math.floor((me.y - L.board.y - RIM) / T)
    const drawMe = () => {
      const hop = solved !== null ? Math.abs(Math.sin(Math.min(solved, 1.2) * Math.PI * 2.5)) * 6 : 0
      g.fillStyle = 'rgba(30,70,120,0.3)'
      g.fillRect(Math.round(me.x - 6), Math.round(me.y + 4), 12, 2)
      const dir = L.flip ? TURNED[facing] : facing
      drawPokemon(g, s, sliding ? 'Idle' : bump > 0.07 ? 'Hurt' : 'Idle', solved !== null ? 0 : FACING[dir], sliding ? 0 : clock, Math.round(me.x), Math.round(me.y + 5 - hop))
    }
    for (let row = -1; row <= rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (row < 0 || row >= rows) continue
        if ((L.flip ? cellAt(puzzle, row + 1, col + 1) : cellAt(puzzle, col + 1, row + 1)) !== 'rock') continue
        const art = ROCKS()[Math.floor(noise(col, row, 61) * ROCKS().length)]!
        g.drawImage(art, L.board.x + RIM + col * T, L.board.y + RIM + row * T + T - art.height)
      }
      if (row === Math.max(-1, Math.min(rows, meRow))) drawMe()
    }
    drawFx(g, parts, pops)
    g.restore()

    // Snow falling over it all (half as much on a lean frame).
    const n = detail.lean ? flakes.length / 2 : flakes.length
    g.fillStyle = '#ffffff'
    for (let i = 0; i < n; i++) {
      const f = flakes[i]!
      const y = ((f.y + clock * f.v) % 1) * ch
      const x = (f.x * cw + Math.sin(clock * 0.8 + f.sway) * 6 + cw) % cw
      g.globalAlpha = 0.35 + (i % 3) * 0.2
      g.fillRect(Math.round(x), Math.round(y), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1)
    }
    g.globalAlpha = 1
    drawHud(g)

    if (solved !== null) {
      // The medal drops in over the pond, twice its size, rays turning behind it and the moves under it.
      const medal = iceMedal(moves - puzzle.par)
      const into = Math.min(1, solved / 0.35)
      const mx = L.board.x + Math.floor(L.board.w / 2)
      const my = L.board.y + Math.floor(L.board.h / 2) - 8 - Math.round((1 - into) ** 2 * 70)
      g.fillStyle = `rgba(16,22,40,${Math.min(0.5, solved * 1.4)})`
      g.fillRect(0, 0, cw, ch)
      if (into >= 1 && !detail.lean) {
        g.fillStyle = MEDALS[medal][0]
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + solved * 0.7
          g.globalAlpha = i % 2 ? 0.2 : 0.34
          for (let r = 26; r < 26 + (i % 2 ? 10 : 18); r += 2) g.fillRect(Math.round(mx + Math.cos(a) * r) - 1, Math.round(my + Math.sin(a) * r) - 1, 2, 2)
        }
        g.globalAlpha = 1
      }
      const art = medalArt(medal)
      g.drawImage(art, mx - art.width, my - art.height - 6 + 20, art.width * 2, art.height * 2)
      if (solved > 0.45) {
        const moves$ = String(moves)
        const wide = textWidth(moves$, 2) + 22
        plate(g, mx - Math.floor(wide / 2), my + 48, wide, 20)
        g.drawImage(STEPS(), mx - Math.floor(wide / 2) + 4, my + 54)
        drawText(g, moves$, mx - Math.floor(wide / 2) + 15, my + 52, MEDALS[medal][0], 'left', 2)
      }
    }
  }

  return {
    step,
    draw,
    over: () => {
      if (solved === null || solved < 2.2) return null
      const secs = Math.floor(played)
      const medal = iceMedal(moves - puzzle.par)
      return {
        score: iceScore(moves, puzzle.par, secs),
        feats: moves <= puzzle.par ? ['par'] : [],
        headline: w.medals[medal],
        notes: [w.moves(moves, puzzle.par), w.time(gameClock(secs)), w.tomorrow],
      }
    },
    dispose: () => sheet.dispose(),
  }
}

/** The canvas for a stage of this CSS size: as large a pixel as the pond allows, whole device pixels. */
const fluid = (stageW: number, stageH: number) => {
  const dpr = window.devicePixelRatio || 1
  const tall = stageH >= stageW
  // Upright: the pond's 160 px edge to edge (a phone's 374 px of stage then takes it at 7/3), and its 208 with the HUD, the ↺ key and the banner. Sideways: the pond on its side, its HUD and the card.
  const need = tall ? { w: 160, h: 280 } : { w: WIDE_KEEP + 112, h: 160 }
  const raw = Math.min(stageW / need.w, stageH / need.h, 4)
  const k = Math.max(1, Math.floor(raw * dpr) / dpr)
  return { w: Math.floor(stageW / k), h: Math.floor(stageH / k) }
}

/** Gelo Liso (`MINIGAMES.iceSlide`): the day's ice puzzle; its pond fills the screen whichever way the phone is held. */
export const iceSlide: SoloGame = {
  size: { w: 164, h: 280 },
  fluid,
  start,
}
