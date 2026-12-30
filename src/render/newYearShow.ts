import { NEW_YEAR } from '../data/newYear'
import type { Dir8 } from '../engine/math'
import { hash2 } from '../engine/rng'

/**
 * New Year's choreography, as pure data and functions of the show's clock
 * (`t`, s from midnight or from a first visit's start): which shells burst
 * when, where and in what shape, where the sparks of the year's digits stand,
 * and how the Pokémon celebrate. No state, so a frame can be drawn from any
 * `t` (`render/newYearArt.ts` draws it) and a tab that comes back is right.
 */

/** A shell's shape: a round peony, one of two colors, a ring with a heart of sparks, a weeping willow, and the ones that draw a figure. */
export type ShellKind = 'peony' | 'double' | 'ring' | 'willow' | 'crackle' | 'star' | 'heart' | 'ball' | 'pikachu'

export type ShellColor = 'gold' | 'red' | 'blue' | 'green' | 'pink' | 'violet' | 'cyan' | 'orange' | 'white'

/** A shell bursting at `at` s. `x` runs -1 to 1 across the sky and `y` 0 to 1 down it; `size` is a share of the sky's usual reach. */
export type Shell = { at: number; x: number; y: number; kind: ShellKind; color: ShellColor; second?: ShellColor; size: number }

const shell = (at: number, x: number, y: number, kind: ShellKind, color: ShellColor, size = 1, second?: ShellColor): Shell => ({ at, x, y, kind, color, size, ...(second ? { second } : {}) })

/** How long a rocket climbs before its shell bursts (s). */
export const RISE = 1.15

/** How long each kind stays in the sky (s): a figure holds its shape a while, a willow weeps. */
export const LIFE: Record<ShellKind, number> = { peony: 1.9, double: 2.1, ring: 1.9, willow: 3.4, crackle: 2, star: 2.7, heart: 2.9, ball: 3.2, pikachu: 3.8 }

/**
 * The show's shells in the order they burst: an opening volley as the clock
 * turns (its rockets climb through the countdown's last second), the figures
 * one by one, then a finale round the year's digits.
 */
export const SHOW_SHELLS: readonly Shell[] = [
  // Midnight.
  shell(0, 0, 0.44, 'double', 'gold', 1.25, 'red'),
  shell(0.18, -0.62, 0.5, 'peony', 'red'),
  shell(0.36, 0.62, 0.5, 'peony', 'blue'),
  shell(1.7, -0.34, 0.24, 'ring', 'cyan', 1, 'white'),
  shell(2.2, 0.36, 0.24, 'ring', 'pink', 1, 'white'),
  shell(3.4, 0, 0.5, 'peony', 'green', 1.15),
  shell(4.6, -0.72, 0.3, 'double', 'violet', 1, 'pink'),
  shell(5, 0.72, 0.3, 'double', 'orange', 1, 'gold'),
  shell(6.6, 0, 0.34, 'willow', 'gold', 1.35),
  shell(8.2, -0.5, 0.42, 'crackle', 'white'),
  shell(8.7, 0.5, 0.42, 'crackle', 'white'),
  shell(10.4, 0, 0.46, 'double', 'blue', 1.25, 'cyan'),
  // The figures.
  shell(12.4, -0.5, 0.48, 'star', 'gold', 1.15),
  shell(14, 0.5, 0.48, 'heart', 'pink', 1.15),
  shell(15.7, -0.76, 0.56, 'ring', 'green', 0.8, 'white'),
  shell(16.1, 0.76, 0.56, 'ring', 'violet', 0.8, 'white'),
  shell(17.4, 0, 0.5, 'ball', 'red', 1.25),
  shell(20.2, -0.62, 0.34, 'star', 'cyan', 0.95),
  shell(20.6, 0.62, 0.34, 'star', 'pink', 0.95),
  shell(23, 0, 0.47, 'pikachu', 'gold', 1.3),
  shell(25.8, -0.66, 0.44, 'heart', 'red', 0.95),
  shell(26.2, 0.66, 0.44, 'heart', 'violet', 0.95),
  // The finale, low and to the sides: the digits hold the middle.
  shell(33.4, -0.8, 0.8, 'peony', 'red', 0.8),
  shell(34.2, 0.8, 0.8, 'peony', 'blue', 0.8),
  shell(36, -0.5, 0.92, 'ring', 'cyan', 0.75, 'white'),
  shell(37, 0.5, 0.92, 'ring', 'pink', 0.75, 'white'),
  shell(38.8, 0.84, 0.72, 'double', 'green', 0.8, 'gold'),
  shell(39.6, -0.84, 0.72, 'double', 'orange', 0.8, 'red'),
  shell(41.6, 0, 0.98, 'heart', 'pink', 0.8),
  shell(43.4, -0.82, 0.3, 'willow', 'gold', 0.95),
  shell(44, 0.82, 0.3, 'willow', 'gold', 0.95),
  shell(46, -0.66, 0.86, 'star', 'gold', 0.75),
  shell(46.6, 0.66, 0.86, 'star', 'cyan', 0.75),
  shell(48.4, -0.84, 0.66, 'peony', 'violet', 0.85),
  shell(48.8, 0.84, 0.66, 'peony', 'green', 0.85),
  shell(49.4, -0.44, 0.96, 'crackle', 'white', 0.8),
  shell(49.8, 0.44, 0.96, 'crackle', 'white', 0.8),
  shell(50.4, 0, 0.9, 'double', 'red', 0.9, 'gold'),
  // The goodbye, as the digits fall.
  shell(54, -0.5, 0.4, 'willow', 'gold', 1.1),
  shell(54.6, 0.5, 0.4, 'willow', 'gold', 1.1),
]

/** The day's light shells, dealt by slot (`NEW_YEAR.light`): the small, quiet kinds. */
const LIGHT_KINDS = ['peony', 'ring', 'double', 'peony', 'star', 'heart', 'willow'] as const satisfies readonly ShellKind[]
const LIGHT_COLORS = ['gold', 'red', 'blue', 'green', 'pink', 'violet', 'cyan', 'orange'] as const satisfies readonly ShellColor[]

const pick = <T>(list: readonly T[], roll: number) => list[Math.floor(roll * list.length)]!

/** The shell of the day's `slot`, or null in a slot that rests. The same for the slot whenever it's asked. */
export const lightShell = (slot: number): Shell | null => {
  if (slot < 0 || hash2(slot, 1, NEW_YEAR.year) > NEW_YEAR.light.share) return null
  const at = (slot + 0.35 + hash2(slot, 2, NEW_YEAR.year) * 0.4) * NEW_YEAR.light.every
  // Side to side, never the middle, where the lobby keeps its words.
  const side = slot % 2 === 0 ? -1 : 1
  return shell(at, side * (0.3 + hash2(slot, 3, NEW_YEAR.year) * 0.55), 0.24 + hash2(slot, 4, NEW_YEAR.year) * 0.4, pick(LIGHT_KINDS, hash2(slot, 5, NEW_YEAR.year)), pick(LIGHT_COLORS, hash2(slot, 6, NEW_YEAR.year)), 0.8 + hash2(slot, 7, NEW_YEAR.year) * 0.2, pick(LIGHT_COLORS, hash2(slot, 8, NEW_YEAR.year)))
}

/** The longest a light shell takes from its rocket to its last spark, in slots: how many slots back one may still be up. */
const SLOTS_BACK = Math.ceil((RISE + Math.max(...Object.values(LIFE))) / NEW_YEAR.light.every)

/** Calls `each` for the light shells in the sky `t` s into the day, `left` s before it ends: one that wouldn't burn out by then never goes up. */
export const eachLightShell = (t: number, left: number, each: (s: Shell, seed: number) => void) => {
  const now = Math.floor(t / NEW_YEAR.light.every)
  for (let slot = now - SLOTS_BACK; slot <= now + 1; slot++) {
    const s = lightShell(slot)
    if (!s || t < s.at - RISE || t > s.at + LIFE[s.kind]) continue
    if (s.at + LIFE[s.kind] > t + left) continue
    each(s, slot)
  }
}

/* ---------------- Figures ---------------- */

/** A spark of a figure: its place in units of the shell's reach, and its color (the shell's own when none). */
export type Dot = { x: number; y: number; color?: ShellColor | 'dark' }

/** Points every `gap` along a closed outline. */
const outline = (corners: readonly (readonly [number, number])[], gap: number): Dot[] => {
  const dots: Dot[] = []
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length]!
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap))
    for (let k = 0; k < n; k++) dots.push({ x: a[0] + ((b[0] - a[0]) * k) / n, y: a[1] + ((b[1] - a[1]) * k) / n })
  }
  return dots
}

const TAU = Math.PI * 2

/** The same outline, smaller and in another color, inside itself: a figure with some body to it. */
const nested = (dots: readonly Dot[], k: number, color: ShellColor, every = 2): Dot[] => dots.flatMap((d, i) => (i % every === 0 ? [{ x: d.x * k, y: d.y * k, color }] : []))

const starDots = (gap: number): Dot[] => {
  const star = outline(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU - Math.PI / 2
      const r = i % 2 === 0 ? 1 : 0.44
      return [Math.cos(a) * r, Math.sin(a) * r] as const
    }),
    0.115 * gap,
  )
  return [...star, ...nested(star, 0.5, 'white')]
}

/** Points evenly along a curve (`at` 0 to 1), about `gap` apart. */
const along = (at: (k: number) => readonly [number, number], gap: number, closed = true): Dot[] => {
  const dots: Dot[] = []
  let [lx, ly] = at(0)
  dots.push({ x: lx, y: ly })
  let gone = 0
  for (let i = 1; i <= 600; i++) {
    const [x, y] = at(i / 600)
    gone += Math.hypot(x - lx, y - ly)
    lx = x
    ly = y
    if (gone >= gap && (i < 594 || !closed)) {
      gone = 0
      dots.push({ x, y })
    }
  }
  return dots
}

const ellipseAt = (cx: number, cy: number, rx: number, ry: number, from = 0, span = TAU) => (k: number) => [cx + Math.cos(from + k * span) * rx, cy + Math.sin(from + k * span) * ry] as const

const heartDots = (gap: number): Dot[] => {
  const heart = along((k) => {
    const a = k * TAU
    return [Math.sin(a) ** 3 * 0.98, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 - 0.08]
  }, 0.12 * gap)
  return [...heart, ...nested(heart, 0.55, 'white')]
}

const tinted = (dots: readonly Dot[], color: ShellColor | 'dark'): Dot[] => dots.map((d) => ({ ...d, color }))

/** A Poké Ball: the red half with some fill, the white half, the band across and the button. */
const ballDots = (gap: number): Dot[] => [
  ...tinted(along(ellipseAt(0, 0, 1, 1, Math.PI, Math.PI), 0.1 * gap, false), 'red'),
  ...tinted(along(ellipseAt(0, 0, 1, 1, 0, Math.PI), 0.1 * gap, false), 'white'),
  ...[0.8, 0.6, 0.42].flatMap((r) => tinted(along(ellipseAt(0, -0.06, r, r, Math.PI * 1.04, Math.PI * 0.92), 0.17 * gap, false), 'red')),
  ...[-1, 1].flatMap((side) => Array.from({ length: Math.round(7 / gap) }, (_, i): Dot => ({ x: side * (0.31 + i * 0.1 * gap), y: 0, color: 'white' }))),
  ...tinted(along(ellipseAt(0, 0, 0.22, 0.22), 0.11 * gap), 'white'),
  { x: 0, y: 0, color: 'gold' },
]

/** Pikachu's face: the wide head, the long ears leaning out with their dark tips, the red cheeks, the eyes and the mouth. */
const pikachuDots = (gap: number): Dot[] => {
  const dots: Dot[] = []
  // The head, open where the ears grow out of it.
  for (const d of along(ellipseAt(0, 0.4, 0.78, 0.58), 0.095 * gap)) if (!(d.y < 0.1 && Math.abs(d.x) > 0.3 && Math.abs(d.x) < 0.68)) dots.push({ ...d, color: 'gold' })
  for (const side of [-1, 1]) {
    // An ear: a leaf from the head's corner out to its tip, `k` of the way along and `w` to either side.
    const ear = (k: number, w: number) => {
      const wide = 0.15 * Math.sin(Math.PI * Math.min(1, 0.22 + k * 0.78)) ** 0.8
      return { x: side * (0.46 + 0.6 * k + 0.75 * w * wide), y: -0.02 - 0.86 * k + 0.62 * w * wide }
    }
    const steps = Math.round(10 / gap)
    for (let i = 0; i <= steps; i++) {
      const k = i / steps
      const tip = k > 0.62
      for (const w of i === steps ? [0] : tip ? [-1, 0, 1] : [-1, 1]) dots.push({ ...ear(k, w), color: tip ? 'dark' : 'gold' })
    }
    // A cheek, an eye with its shine.
    for (const [dx, dy] of [[0, 0], [-0.09, 0], [0.09, 0], [0, -0.09], [0, 0.09], [0.07, 0.07], [-0.07, 0.07], [0.07, -0.07], [-0.07, -0.07]] as const) dots.push({ x: side * 0.53 + dx, y: 0.6 + dy, color: 'red' })
    for (const [dx, dy] of [[0, 0], [0, 0.08], [0.08, 0], [0.08, 0.08], [0, 0.16], [0.08, 0.16]] as const) dots.push({ x: side * (0.27 + dx), y: 0.2 + dy, color: 'white' })
    dots.push(...tinted(along((k) => [side * (0.02 + 0.16 * k), 0.56 + Math.sin(k * Math.PI) * 0.09], 0.07, false), 'orange'))
  }
  dots.push({ x: 0, y: 0.43, color: 'orange' })
  return dots
}

type Figures = Partial<Record<ShellKind, readonly Dot[]>>
const drawn = (gap: number): Figures => ({ star: starDots(gap), heart: heartDots(gap), ball: ballDots(gap), pikachu: pikachuDots(gap) })
let coarse: Figures | null = null
let fine: Figures | null = null

/** The sparks of a kind that draws a figure, or null for the ones that burst any way they like: closer together (`dense`) where a shell opens wide. */
export const figureOf = (kind: ShellKind, dense: boolean): readonly Dot[] | null => (dense ? (fine ??= drawn(0.62)) : (coarse ??= drawn(1)))[kind] ?? null

/* ---------------- What a frame can hold ---------------- */

/** Sparks drawn at most: in full detail and on a lean frame (safe mode's last level takes `safeShare` of that). The year's own always all show. */
export const SPARK_CAP = { full: 450, lean: 250 } as const

/** How many sparks each kind that draws no figure throws in full detail. */
export const BURST_SPARKS = { peony: 72, double: 84, ring: 58, willow: 40, crackle: 64 } as const satisfies Partial<Record<ShellKind, number>>
export type BurstKind = keyof typeof BURST_SPARKS

/** How much of the show a frame draws: its most sparks, the share of them each shell throws, and whether its figures are drawn dense. */
export type ShowDetail = { cap: number; share: number; dense: boolean }

/** Whether the shell's figure is drawn dense: never beside the year, which takes the sparks then. */
export const isDense = (s: Shell, dense: boolean) => dense && s.at < NEW_YEAR.show.digits

/** A figure keeps its shape or isn't there: on a thin frame every other spark goes (its outlines are dense enough to still read). */
export const figureStep = (share: number) => (share < 0.6 ? 2 : 1)

/** The sparks a shell takes from the frame, all through its life. */
export const sparksOf = (s: Shell, { share, dense }: ShowDetail) => {
  const dots = figureOf(s.kind, isDense(s, dense))
  return dots ? Math.ceil(dots.length / figureStep(share)) : Math.round(BURST_SPARKS[s.kind as BurstKind] * share)
}

/** The sparks the year takes `t` s into the show. */
export const yearSparks = (t: number) => (t >= digitAt(0) && t < NEW_YEAR.show.fall + 3 ? yearDots().length : 0)

/**
 * Which of `SHOW_SHELLS` a frame of this detail shows: the ones that find their
 * sparks as they burst, beside the shells already up and the year, for as long
 * as they last. The rest never leave the ground, so no shell comes in halfway
 * through its burst or changes shape as another one goes out. In full detail
 * that's all of them.
 */
export const billOf = (d: ShowDetail): readonly boolean[] => {
  const bill: boolean[] = []
  for (const s of SHOW_SHELLS) {
    const up = SHOW_SHELLS.reduce((sum, o, i) => (bill[i] && o.at + LIFE[o.kind] >= s.at ? sum + sparksOf(o, d) : sum), 0)
    const year = Math.max(yearSparks(s.at), yearSparks(s.at + LIFE[s.kind]))
    bill.push(up + year + sparksOf(s, d) <= d.cap)
  }
  return bill
}

/* ---------------- The year ---------------- */

/** The digits the year needs, a spark per `#`. */
const DIGITS: Record<string, readonly string[]> = {
  '0': ['.#####.', '#######', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '#######', '.#####.'],
  '2': ['.#####.', '#######', '##...##', '.....##', '....##.', '...##..', '..##...', '.##....', '#######', '#######'],
  '7': ['#######', '#######', '.....##', '....##.', '....##.', '...##..', '...##..', '..##...', '..##...', '..##...'],
}

export const DIGIT = { w: 7, h: 10, gap: 2 } as const

/** A spark of the year: its cell across the whole number, and which digit's rocket carries it. */
export type YearDot = { col: number; row: number; digit: number }

export const YEAR_TEXT = String(NEW_YEAR.year)

/** How many cells wide the whole number stands. */
export const YEAR_COLS = YEAR_TEXT.length * (DIGIT.w + DIGIT.gap) - DIGIT.gap

let year: readonly YearDot[] | null = null
export const yearDots = (): readonly YearDot[] =>
  (year ??= [...YEAR_TEXT].flatMap((ch, digit) => DIGITS[ch]!.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [{ col: digit * (DIGIT.w + DIGIT.gap) + x, row: y, digit }] : [])))))

/** When a digit's rocket bursts. */
export const digitAt = (digit: number) => NEW_YEAR.show.digits + digit * NEW_YEAR.show.digitGap

/** The color each digit's burst leaves in before its sparks turn gold. */
export const DIGIT_COLORS = ['red', 'blue', 'green', 'pink'] as const satisfies readonly ShellColor[]

/** The show's room in a `w`×`h` view: the sky it plays in (`tall` px from `top`), how far a shell of size 1 reaches and how big its sparks are, and the digits' cell and top left (view px). */
export type Stage = { w: number; h: number; top: number; tall: number; reach: number; spark: 1 | 2; cell: number; left: number; yearTop: number }

/** View px the words under the year take, with the gap over them. */
const WORDS = 21

/**
 * Lays the show out for a view: `top` is what the screen keeps at its top
 * (px), and `floor` where what stands under the year begins (the lobby's
 * cast): the digits and their words fit between the two.
 */
export const stageFor = (w: number, h: number, top = 0, floor: number | null = null): Stage => {
  const tall = Math.round((h - top) * 0.54)
  const reach = Math.min(84, Math.max(20, Math.min(w * 0.21, tall * 0.42)))
  const room = Math.max(30, (floor ?? top + tall * 0.86) - top - WORDS)
  const cell = Math.max(2, Math.min(9, Math.floor(Math.min((w * 0.92) / YEAR_COLS, (room * 0.92) / DIGIT.h))))
  return { w, h, top, tall, reach, spark: reach > 56 ? 2 : 1, cell, left: Math.round((w - YEAR_COLS * cell) / 2), yearTop: Math.round(top + (room - DIGIT.h * cell) * 0.6) }
}

/** The row right under the digits, where the words go (view px). */
export const underYear = (s: Stage) => s.yearTop + DIGIT.h * s.cell + 4

/** Where the sky with its words ends (view px): what gathers for the show stands under it. */
export const skyFloor = (s: Stage) => s.yearTop + DIGIT.h * s.cell + WORDS

/* ---------------- The party ---------------- */

/** How the Pokémon celebrate now: `lively` through the show, a hop now and then in the light hours. `t` is the clock they share. */
export type Party = { t: number; lively: boolean }

export type PartyEmote = 'heart' | 'note' | 'bang' | 'sparkle'

/** One Pokémon's moment of it, filled in place (it's asked for everyone, every frame): px off the ground, the way it faces (null: its own) and the emote over its head. */
export type PartyMove = { lift: number; dir: Dir8 | null; emote: PartyEmote | null }

export const createMove = (): PartyMove => ({ lift: 0, dir: null, emote: null })

const HOP = 0.32
const CHEERS = ['heart', 'note', 'sparkle', 'note', 'bang'] as const satisfies readonly PartyEmote[]

/** What Pokémon `id` does at the party: two hops, sometimes a spin on its feet, an emote, then a rest looking on; each on a beat of its own. */
export const partyMove = (id: number, party: Party, out: PartyMove): PartyMove => {
  const round = party.lively ? 2.2 : 7
  const clock = party.t + hash2(id, 1, 2027) * round + 100 * round
  const lap = Math.floor(clock / round)
  const at = clock - lap * round
  const roll = hash2(id, lap, 77)
  out.lift = at < HOP * 2 ? Math.round(Math.sin((Math.PI * (at % HOP)) / HOP) * (party.lively ? 7 : 4)) : 0
  out.dir = null
  if (party.lively && roll < 0.45 && at >= HOP * 2 && at < HOP * 2 + 0.72) {
    out.dir = (Math.floor((at - HOP * 2) / 0.09) % 8) as Dir8
    out.lift = Math.round(Math.sin((Math.PI * (at - HOP * 2)) / 0.72) * 6)
  }
  out.emote = roll > (party.lively ? 0.3 : 0.6) && at < 1.3 ? CHEERS[Math.floor(hash2(id, lap, 78) * CHEERS.length)]! : null
  return out
}
