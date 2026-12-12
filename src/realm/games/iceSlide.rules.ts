/**
 * Gelo Liso's rules (`MINIGAMES.iceSlide`, Natal 2026): the day's ice puzzle,
 * as in the games' ice caves. The Pokémon slides in a straight line until a
 * rock stops it or it lands on snow, and has to reach the way out in the rim.
 * One puzzle a Brasília day, the same for everyone: a pure function of the
 * day's key, always solvable, with the fewest moves it takes (`par`) known
 * from a search of every place it can stop. Pure and import-free; the API
 * reads the score's packing (`iceScoreFits`).
 */

/** The puzzle's grid, rim included: 9 × 12 cells of ice inside a ring of rock. */
export const ICE = { w: 11, h: 14 } as const

/** What a cell is: ice slides, snow stops whoever lands on it, a rock blocks, the way out ends the puzzle. */
export type IceCell = 'ice' | 'snow' | 'rock' | 'exit'

export type Cell = { x: number; y: number }

/** The four ways to slide, as steps on the grid. */
export const ICE_DIRS = { up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 } } as const

export type IceDir = keyof typeof ICE_DIRS

export const ICE_DIR_IDS = ['up', 'right', 'down', 'left'] as const satisfies readonly IceDir[]

/** A day's puzzle: its cells row by row (`cells[y * w + x]`), where the Pokémon starts (on snow), the way out (a cell of the rim) and the fewest moves from one to the other. */
export type IcePuzzle = { day: string; w: number; h: number; cells: readonly IceCell[]; start: Cell; exit: Cell; par: number }

export const cellAt = (p: Pick<IcePuzzle, 'w' | 'h' | 'cells'>, x: number, y: number): IceCell => (x < 0 || y < 0 || x >= p.w || y >= p.h ? 'rock' : p.cells[y * p.w + x]!)

/**
 * Where a slide from `from` toward `dir` ends, and the cells it crosses
 * (the last is where it stops): on the last ice before a rock, or on the
 * first snow or the way out. No cells: a rock is right there, so it isn't a move.
 */
export const slide = (p: Pick<IcePuzzle, 'w' | 'h' | 'cells'>, from: Cell, dir: IceDir): Cell[] => {
  const d = ICE_DIRS[dir]
  const path: Cell[] = []
  let { x, y } = from
  for (;;) {
    const next = cellAt(p, x + d.x, y + d.y)
    if (next === 'rock') return path
    x += d.x
    y += d.y
    path.push({ x, y })
    if (next !== 'ice') return path
  }
}

/**
 * The fewest moves to the way out from every cell the Pokémon can stand on
 * (`moves[y * w + x]`; -1 where no way leads out): a search backwards from
 * the way out over every slide of the grid.
 */
export const movesToExit = (p: Pick<IcePuzzle, 'w' | 'h' | 'cells' | 'exit'>): number[] => {
  const n = p.w * p.h
  /** For each cell, the cells a slide leaves it from. */
  const into: number[][] = Array.from({ length: n }, () => [])
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (cellAt(p, x, y) === 'rock') continue
      for (const dir of ICE_DIR_IDS) {
        const end = slide(p, { x, y }, dir).at(-1)
        if (end) into[end.y * p.w + end.x]!.push(y * p.w + x)
      }
    }
  const moves = new Array<number>(n).fill(-1)
  const exit = p.exit.y * p.w + p.exit.x
  moves[exit] = 0
  const queue = [exit]
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!
    for (const from of into[at]!) {
      if (moves[from] !== -1) continue
      moves[from] = moves[at]! + 1
      queue.push(from)
    }
  }
  return moves
}

/** The cells the Pokémon can come to a stop on from `start` (itself included), each with the fewest moves that reach it. */
const stops = (p: Pick<IcePuzzle, 'w' | 'h' | 'cells'>, start: Cell): Map<number, number> => {
  const seen = new Map([[start.y * p.w + start.x, 0]])
  const queue = [start]
  for (let i = 0; i < queue.length; i++) {
    const from = queue[i]!
    const moves = seen.get(from.y * p.w + from.x)! + 1
    for (const dir of ICE_DIR_IDS) {
      const end = slide(p, from, dir).at(-1)
      if (!end || seen.has(end.y * p.w + end.x)) continue
      seen.set(end.y * p.w + end.x, moves)
      queue.push(end)
    }
  }
  return seen
}

/** A day's own stream of numbers in [0, 1): a hash of its key seeds a small generator (mulberry32). */
const dayRandom = (day: string) => {
  let h = 2166136261
  for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** How a day's puzzle is drawn: the layouts tried, the moves a puzzle should take at least and at most, and what stands on the ice. */
const DRAW = { tries: 240, par: { min: 7, max: 12 }, rocks: { min: 9, more: 8 }, snow: { min: 2, more: 3 } } as const

/** A puzzle that always works, should a day's draw ever find none (no day in the event's does: `iceSlide.rules.test.ts`). */
const FALLBACK = [
  '#####E#####',
  '#.........#',
  '#...#.....#',
  '#.........#',
  '#.......#.#',
  '#.#.......#',
  '#.........#',
  '#......#..#',
  '#.........#',
  '#...#.....#',
  '#.........#',
  '#........##',
  '#S........#',
  '###########',
] as const

const fromRows = (day: string, rows: readonly string[]): IcePuzzle => {
  const w = rows[0]!.length
  const cells = rows.flatMap((row) => [...row].map((c): IceCell => (c === '#' ? 'rock' : c === 'E' ? 'exit' : c === 'S' || c === 'o' ? 'snow' : 'ice')))
  const find = (c: string): Cell => {
    const y = rows.findIndex((row) => row.includes(c))
    return { x: rows[y]!.indexOf(c), y }
  }
  const grid = { w, h: rows.length, cells, exit: find('E') }
  const start = find('S')
  return { day, ...grid, start, par: movesToExit(grid)[start.y * w + start.x]! }
}

/** One layout drawn from `rnd`, or null when its way out isn't there or takes too few or too many moves: rocks and patches of snow on the ice, a start and a gap in the rim. */
const drawLayout = (day: string, rnd: () => number): { puzzle: IcePuzzle; stops: number; traps: number } | null => {
  const { w, h } = ICE
  const pick = (n: number) => Math.floor(rnd() * n)
  const cells: IceCell[] = Array.from({ length: w * h }, (_, i) => (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1) ? 'rock' : 'ice'))
  const inside = (): Cell => ({ x: 1 + pick(w - 2), y: 1 + pick(h - 2) })
  const put = (kind: IceCell, n: number) => {
    for (let i = 0; i < n; i++) {
      const c = inside()
      cells[c.y * w + c.x] = kind
    }
  }
  put('rock', DRAW.rocks.min + pick(DRAW.rocks.more))
  put('snow', DRAW.snow.min + pick(DRAW.snow.more))
  const start = inside()
  cells[start.y * w + start.x] = 'snow'
  // The way out: a gap in the rim, never at a corner, with open ice (not a rock) before it.
  const side = pick(4)
  const exit = side === 0 ? { x: 1 + pick(w - 2), y: 0 } : side === 1 ? { x: w - 1, y: 1 + pick(h - 2) } : side === 2 ? { x: 1 + pick(w - 2), y: h - 1 } : { x: 0, y: 1 + pick(h - 2) }
  const before = { x: Math.min(w - 2, Math.max(1, exit.x)), y: Math.min(h - 2, Math.max(1, exit.y)) }
  if (cells[before.y * w + before.x] === 'rock' || (before.x === start.x && before.y === start.y)) return null
  cells[exit.y * w + exit.x] = 'exit'
  const grid = { w, h, cells, exit }
  // Walked forwards first, which is cheap: most layouts end here, with no way out or one too short or too long.
  const reach = stops(grid, start)
  const par = reach.get(exit.y * w + exit.x)
  if (par === undefined || par < DRAW.par.min || par > DRAW.par.max) return null
  const moves = movesToExit(grid)
  return { puzzle: { day, ...grid, start, par }, stops: reach.size, traps: [...reach.keys()].filter((c) => moves[c] === -1).length }
}

const made = new Map<string, IcePuzzle>()

/**
 * The puzzle of the Brasília day `day`: of the layouts its numbers draw, the
 * one nearest the day's own aim of moves (between `DRAW.par.min` and `.max`)
 * with the most places to go wrong (more cells to stop on, more of them dead
 * ends). The same on every device and on the API.
 */
export const icePuzzle = (day: string): IcePuzzle => {
  const kept = made.get(day)
  if (kept) return kept
  const rnd = dayRandom(day)
  const aim = DRAW.par.min + Math.floor(rnd() * (DRAW.par.max - DRAW.par.min + 1))
  let best: { puzzle: IcePuzzle; worth: number } | null = null
  for (let i = 0; i < DRAW.tries; i++) {
    const drawn = drawLayout(day, rnd)
    if (!drawn) continue
    const worth = -6 * Math.abs(drawn.puzzle.par - aim) + Math.min(drawn.stops, 40) / 4 + Math.min(drawn.traps, 8) / 2
    if (!best || worth > best.worth) best = { puzzle: drawn.puzzle, worth }
  }
  const puzzle = best?.puzzle ?? fromRows(day, FALLBACK)
  if (made.size > 64) made.clear()
  made.set(day, puzzle)
  return puzzle
}

/** The fewest moves that solve `p` from `start`, as the ways to slide; null when there's no way out from there. */
export const iceSolution = (p: IcePuzzle, start: Cell = p.start): IceDir[] | null => {
  const moves = movesToExit(p)
  let at = start
  if (moves[at.y * p.w + at.x] === -1) return null
  const out: IceDir[] = []
  while (moves[at.y * p.w + at.x] !== 0) {
    const here = moves[at.y * p.w + at.x]!
    const dir = ICE_DIR_IDS.find((d) => {
      const end = slide(p, at, d).at(-1)
      return end !== undefined && moves[end.y * p.w + end.x] === here - 1
    })
    if (!dir) return null
    out.push(dir)
    at = slide(p, at, dir).at(-1)!
  }
  return out
}

/* ---------------- The score ---------------- */

/** The score at the puzzle's minimum of moves with no time counted; each move over takes `MOVE` off, each second 1 (up to `SECS`). */
const TOP = 50
const MOVE = 1000
const SECS = 999

/**
 * A solve as one number, larger the better, so the Placar ranks by moves and
 * then by time whatever the day's puzzle: the moves over the minimum (`par`)
 * and the whole seconds it took.
 */
export const iceScore = (moves: number, par: number, secs: number): number => (TOP - Math.min(TOP, Math.max(0, moves - par))) * MOVE + (SECS - Math.min(SECS, Math.max(0, Math.floor(secs))))

/** What a score says: the moves over the minimum and the seconds. */
export const iceResult = (score: number): { over: number; secs: number } => ({ over: TOP - Math.floor(score / MOVE), secs: SECS - (score % MOVE) })

/** Whether a claimed score can be a game that lasted `ms`: its seconds never run past the game's own length (the screen's clock starts after the game opens). */
export const iceScoreFits = (score: number, ms: number): boolean => {
  const { over, secs } = iceResult(score)
  return over >= 0 && over <= TOP && secs >= 0 && secs * 1000 <= ms
}

/** The medal a solve earns: gold at the minimum, silver within two moves of it, bronze for any way out. */
export const iceMedal = (over: number): 'gold' | 'silver' | 'bronze' => (over <= 0 ? 'gold' : over <= 2 ? 'silver' : 'bronze')
