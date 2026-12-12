import { playSfx } from '../../engine/audio'
import { dir8, type Dir8 } from '../../engine/math'
import { canvasCache, context2d, createCanvas, fromStrings, lazy, type PixelSprite } from '../../engine/pixelart'
import { snowFightWords } from '../../i18n/natal/snowFight'
import type { TableView } from '../../net/realmTables'
import { detail } from '../../render/quality'
import { drawPokemon, sprites } from '../../render/sprites'
import { h } from '../../ui/dom'
import { INK, SEAT_COLORS, box, burst, centered, clip, drawBits, fluidSize, label, loadSeated, seatedAt, stepBits, type Bit, type Seated } from './cafeKit'
import type { GameInput, TableCtx, TableRun, TableUi } from './frame'
import { gameSheet, sheetTitle } from './gameSheet'
import { SNOW, afterRound, allowed, snowFightRules, type SnowPick, type SnowRound, type SnowView } from './snowFight.rules'
import './snowFight.css'

/**
 * The Guerra de Neve's screen (`MINIGAMES.snowFight`, rules in
 * `snowFight.rules.ts`): four Pokémon in their snow forts around a clearing
 * at dusk, you at the bottom, the rivals left, across and right.
 *
 * The canvas is the scene and only ever writes numbers and capitals: each
 * seat's plate (hearts, snowballs), who has locked a pick in, the round's
 * clock, and the round played out once everyone has picked: every pick
 * shown over its Pokémon, the ones ducking down in their forts, the balls
 * flying (over a fort that ducked, onto one that didn't), a heart lost, a
 * Pokémon buried when it falls. Every word lives in the kit's sheet
 * (`gameSheet.ts`), docked under the scene upright and beside it sideways:
 * the round, what happened, and the three big buttons (Fazer bola, Atirar,
 * Abaixar; Atirar then asks whom). A rival on the canvas can be tapped to
 * throw at it too.
 *
 * Keys: Space makes a ball, ↓ or S ducks, ← ↑ → (A W D) throw at the rival
 * on that side.
 */

/** Seconds into a round's reveal: the picks show, the balls leave, they land, the fallen go down, the sudden death gets them up, and it's over. */
const BEAT = { show: 0, launch: 0.5, land: 1.05, fall: 1.5, back: 2.0, calm: 1.35, end: 2.2, long: 2.8 } as const

/** Seconds the end plays before the frame's end sheet covers it: the last reveal, then the winner's hop. */
const OUTRO = 4.2

/* ---------------- Art ---------------- */

const SNOW_C = { w: '#ffffff', b: '#c4d6f4', k: INK } as const

const HEART = ['.kk..kk.', 'krrkkrrk', 'krwrrrrk', 'krrrrrrk', '.krrrrk.', '..krrk..', '...kk...']
const hearts = lazy(() => ({
  full: fromStrings(HEART, { k: INK, r: '#f04860', w: '#ffc0c8' }),
  none: fromStrings(HEART, { k: INK, r: '#3a4670', w: '#3a4670' }),
  broken: fromStrings(HEART, { k: INK, r: '#ffffff', w: '#ffffff' }),
}))

const BALL = ['..kkk..', '.kwwwk.', 'kwwwwbk', 'kwwwwbk', 'kwwwbbk', '.kbbbk.', '..kkk..']
const ballIcons = lazy(() => ({
  full: fromStrings(BALL, SNOW_C),
  none: fromStrings(BALL, { k: INK, w: '#33406a', b: '#33406a' }),
}))

/** The three picks' icons, 13 × 13: a snowball and a plus, a ball in flight, a fort and an arrow down. */
const PICK_ART = {
  make: [
    '.........g...',
    '.........g...',
    '.......ggggg.',
    '..kkkkk..g...',
    '.kwwwwwk.g...',
    'kwwwwwwwk....',
    'kwwwwwwbk....',
    'kwwwwwwbk....',
    'kwwwwwbbk....',
    'kwwwbbbbk....',
    '.kbbbbbk.....',
    '..kkkkk......',
    '.............',
  ],
  throw: [
    '.......kkkk..',
    '......kwwwwk.',
    '.....kwwwwwbk',
    '.....kwwwwbbk',
    '.....kwwwbbbk',
    '..s...kbbbbk.',
    '.s.....kkkk..',
    's...s........',
    '...s.........',
    '..s...s......',
    '.s...s.......',
    's...s........',
    '.............',
  ],
  duck: [
    '.....kkk.....',
    '.....kak.....',
    '.....kak.....',
    '...kkkakkk...',
    '....kaaak....',
    '.....kak.....',
    '......k......',
    '.............',
    '...kkkkkkk...',
    '..kwwwwwwwk..',
    '.kwwwwwwwbbk.',
    'kwwwwwwbbbbbk',
    'kkkkkkkkkkkkk',
  ],
} as const
type PickKind = keyof typeof PICK_ART
const PICK_PALETTE = { ...SNOW_C, g: '#f0b020', s: '#5c7cc8', a: '#38b070' } as const
const pickIcons = lazy(() => ({
  make: fromStrings(PICK_ART.make, PICK_PALETTE),
  throw: fromStrings(PICK_ART.throw, PICK_PALETTE),
  duck: fromStrings(PICK_ART.duck, PICK_PALETTE),
}))
/** The icons as image URLs for the sheet's buttons (the same pixels, scaled by CSS). */
const pickUrls = lazy(() => ({ make: pickIcons().make.toDataURL(), throw: pickIcons().throw.toDataURL(), duck: pickIcons().duck.toDataURL() }))

const CHECK = ['.......kk', '......kgk', '.kk..kgk.', 'kgk.kgk..', 'kggkgk...', '.kggk....', '..kk.....']
const checkIcon = lazy(() => fromStrings(CHECK, { k: INK, g: '#48c868' }))

const TREE = [
  '.......k.......',
  '......kwk......',
  '.....kwwwk.....',
  '.....kgwgk.....',
  '....kggwggk....',
  '...kwwgggwwk...',
  '...kkgggggkk...',
  '....kgggdgk....',
  '...kwggdddwk...',
  '..kwwwgddgwwk..',
  '..kkgggggddkk..',
  '...kgggdddgk...',
  '..kwggdddddwk..',
  '.kwwwgddddgwwk.',
  '.kkgggggdddgkk.',
  '..kkgdddddkk...',
  '....kkkkkkk....',
  '......ktk......',
  '......ktk......',
]
const tree = lazy(() => fromStrings(TREE, { k: '#14203c', g: '#2c6c5c', d: '#1c4c48', w: '#e8f0ff', t: '#5c4030' }))

const SNOWMAN = [
  '....kkkkk....',
  '...kwwwwwk...',
  '..kwwwwwwwk..',
  '..kwkwwkwwk..',
  '..kwwwowwbk..',
  '..kwwwwwbbk..',
  '...krrrrrk...',
  '..krrrrrrrk..',
  '.kwwwwwrwwwk.',
  'kwwwwkwwrwbbk',
  'kwwwwwwwwbbbk',
  'kwwwwkwwwbbbk',
  'kwwwwwwwbbbbk',
  '.kwwwwwbbbbk.',
  '..kkkkkkkkk..',
]
const snowman = lazy(() => fromStrings(SNOWMAN, { ...SNOW_C, k: '#14203c', o: '#f08030', r: '#d83848' }))

/** A mound of snow `w` × `h`, lit from the top left: a fort's wall, and the heap over a Pokémon that fell. */
const mounds = canvasCache<string, PixelSprite>()
const mound = (w: number, hh: number): PixelSprite => {
  const key = `${w}x${hh}`
  const hit = mounds.get(key)
  if (hit) return hit
  const c = createCanvas(w, hh)
  const g = context2d(c)
  const rx = w / 2
  const inside = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < hh && ((x + 0.5 - rx) / rx) ** 2 + ((hh - y - 0.5) / hh) ** 2 <= 1
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || y === hh - 1
      const shade = (x - rx) / rx + (y / hh) * 0.9 > 0.75
      g.fillStyle = edge ? INK : shade ? SNOW_C.b : SNOW_C.w
      g.fillRect(x, y, 1, 1)
    }
  mounds.set(key, c)
  return c
}

/** A stable number in [0, 1) from two whole numbers (the scenery's scatter, the snowfall). */
const hash = (a: number, b: number) => {
  let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35)
  x ^= x >>> 15
  x = Math.imul(x, 0x2c1b3c6d)
  return ((x ^ (x >>> 12)) >>> 0) / 4294967296
}

/** The canvas' only writing: numbers and capitals, at the Latin pixel font's size in every language. */
const caps = (text: string, color: string, outline: string = INK) => label(text, color, outline, true)

/* ---------------- Layout ---------------- */

type Point = { x: number; y: number }

/**
 * Where everything stands in the part of the canvas the sheet leaves free
 * (`w` × `h` from the top left): the four forts by place (0 you, 1 left,
 * 2 across, 3 right; each point is the Pokémon's feet), their plates, the
 * clearing and the clock's bar.
 */
type Layout = { w: number; h: number; s: number; feet: readonly Point[]; plates: readonly Point[]; mid: Point; rx: number; ry: number; bar: { x: number; y: number; w: number } }

const PLATE = { w: 60, h: 25 } as const

/** A Pokémon taller than this (px of its sheet) is drawn at the sheet's own size where the scene doubles the others. */
const TALL = 34

const layoutOf = (w: number, hh: number): Layout => {
  // The scene's own scale: its Pokémon, forts, trees and snowballs doubled wherever four of them and their plates still fit (the plates and bubbles never are).
  const s = (w >= 160 && hh >= 198) || (w >= 304 && hh >= 176) ? 2 : 1
  // With the height to spare, the fort across leaves room for the bubble over its head.
  const roomy = hh >= 250
  const topFeet = 12 + 30 * s + (roomy ? 18 : 0)
  const bottomFeet = Math.max(topFeet + 40, Math.min(hh - 3 - 4 * s, topFeet + 130 * s))
  const midY = Math.round((topFeet + bottomFeet) / 2)
  const side = Math.max(24, 15 * s + 3)
  const spanX = Math.min(w / 2 - side, 120 * s)
  const cx = Math.round(w / 2)
  // The plates: beside the two forts on the middle line, under the two on the sides.
  const beside = Math.min(cx + 13 * s + (roomy ? 8 : 2), w - PLATE.w - 1)
  const rightPlate = Math.min(w - PLATE.w - 1, Math.round(cx + spanX - PLATE.w / 2))
  // The side forts stand a little under the middle; on a narrow canvas, where their plates would run into this player's, higher (but clear of the plate of the fort across).
  const crowded = rightPlate < beside + PLATE.w + 1
  const sideY = crowded ? Math.max(topFeet + 26 * s, Math.min(midY + 7 * s, bottomFeet - 2 * PLATE.h - 4 * s - 5)) : midY + (roomy ? 7 : 3) * s
  const feet: Point[] = [
    { x: cx, y: bottomFeet },
    { x: Math.round(cx - spanX), y: sideY },
    { x: cx, y: topFeet },
    { x: Math.round(cx + spanX), y: sideY },
  ]
  const under = Math.min(sideY + 4 * s + 2, hh - PLATE.h - 1)
  const plates: Point[] = [
    { x: beside, y: bottomFeet - PLATE.h },
    { x: Math.max(1, Math.round(feet[1]!.x - PLATE.w / 2)), y: under },
    { x: beside, y: topFeet - PLATE.h - 4 * s },
    { x: rightPlate, y: under },
  ]
  return { w, h: hh, s, feet, plates, mid: { x: cx, y: midY - 6 * s }, rx: Math.round(spanX + 14 * s), ry: Math.round((bottomFeet - topFeet) / 2 + 6 * s), bar: { x: 6, y: 4, w: w - 12 } }
}

/** The dusk clearing behind everything, painted once per size: snow, the trodden ring, trees along the back, a snowman. */
const grounds = canvasCache<string, PixelSprite>()
const groundOf = (W: number, H: number, L: Layout): PixelSprite => {
  const key = `${W}x${H}|${L.w}x${L.h}`
  const S = L.s
  const hit = grounds.get(key)
  if (hit) return hit
  grounds.clear()
  const c = createCanvas(W, H)
  const g = context2d(c)
  g.fillStyle = '#8ea6d8'
  g.fillRect(0, 0, W, H)
  // Drifts: short pale and deep strokes.
  for (let y = 2; y < H; y += 5)
    for (let x = Math.floor(hash(y, 1) * 30); x < W; x += 26 + Math.floor(hash(x, y) * 22)) {
      g.fillStyle = hash(x, y + 7) > 0.5 ? '#9cb2e0' : '#8098cc'
      g.fillRect(x, y, 5 + Math.floor(hash(y, x) * 9), 1)
    }
  // The clearing: trodden snow, a deep rim under it, a pale one over.
  const inRing = (x: number, y: number, grow: number) => ((x - L.mid.x) / (L.rx + grow)) ** 2 + ((y - L.mid.y) / (L.ry + grow)) ** 2 <= 1
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!inRing(x, y, 2)) continue
      const inner = inRing(x, y, 0)
      g.fillStyle = !inner ? (y > L.mid.y ? '#6f88c0' : '#a8bce6') : (x + y * 3) % 7 === 0 && hash(x, y) > 0.55 ? '#a9bfea' : '#b6c8ee'
      g.fillRect(x, y, 1, 1)
    }
  // Sparkles on the snow.
  for (let i = 0; i < Math.floor((W * H) / 420); i++) {
    g.fillStyle = '#e4eeff'
    g.fillRect(Math.floor(hash(i, 3) * W), Math.floor(hash(i, 4) * H), 1, 1)
  }
  // Trees along the back and down the sides, clear of the forts and their plates.
  const t = tree()
  const tw = t.width * S
  const th = t.height * S
  const spots: Point[] = []
  for (let x = 3; x < W - tw + 4; x += tw + 5) spots.push({ x: x + Math.floor(hash(x, 9) * 5), y: 10 + Math.floor(hash(x, 5) * 7) })
  for (let y = 10 + th; y < L.h - th; y += th - 2) {
    spots.push({ x: -4 * S + Math.floor(hash(y, 2) * 5), y })
    spots.push({ x: W - tw + 3 * S + Math.floor(hash(y, 6) * 5), y: y + 7 })
  }
  const taken = (p: Point, w = tw, hh = th) =>
    L.feet.some((f) => Math.abs(f.x - (p.x + w / 2)) < 15 * S + w / 2 && p.y + hh > f.y - 34 * S && p.y < f.y + 6 * S) ||
    L.plates.some((q) => p.x + w > q.x - 2 && p.x < q.x + PLATE.w + 2 && p.y + hh > q.y - 2 && p.y < q.y + PLATE.h + 2)
  for (const p of spots.sort((a, b) => a.y - b.y)) {
    if (taken(p)) continue
    g.fillStyle = '#6f88c0'
    g.fillRect(p.x + 2 * S, p.y + th - S, tw - 3 * S, 2 * S)
    g.drawImage(t, p.x, p.y, tw, th)
  }
  // A snowman watching from the back of the clearing.
  const man = snowman()
  const sm = { x: Math.round(L.mid.x - L.rx * 0.6), y: Math.round(L.mid.y - L.ry * 0.74) }
  if (!taken(sm, man.width * S, man.height * S)) {
    g.fillStyle = '#7f96c8'
    g.fillRect(sm.x + S, sm.y + (man.height - 1) * S, (man.width - 1) * S, 2 * S)
    g.drawImage(man, sm.x, sm.y, man.width * S, man.height * S)
  }
  grounds.set(key, c)
  return c
}

/* ---------------- The screen ---------------- */

/** A snowball in the air: from where to where, when it left, how long it flies, whether it lands on its target (else it sails over), and its arc's lean. */
type Flight = { from: Point; to: Point; t0: number; dur: number; hits: boolean; lean: number; landed: boolean; target: number }

/** A heart knocked off a plate, tumbling. */
type Pop = { x: number; y: number; vx: number; vy: number; life: number }

/** What a seat is doing on the screen, beyond its numbers: how deep it's ducked, when it last got hit, lunged, fell or got back up. */
type Pose = { sink: number; hurtAt: number; lungeAt: number; lungeTo: Point | null; buried: number; popAt: number; plusAt: number }

type Shown = { hearts: number; balls: number; tired: boolean }

const parse = (tb: TableView | null): SnowView | null => (tb && tb.view !== null ? snowFightRules.parseView(tb.view) : null)

/** Won without losing a heart: `untouched`. */
const featsOf = (tb: TableView, seat: number): readonly string[] => {
  const v = parse(tb)
  return v && v.winner === seat && v.seats[seat]?.hearts === SNOW.hearts ? ['untouched'] : []
}

const FRESH: Shown = { hearts: SNOW.hearts, balls: SNOW.balls, tired: false }

const start = (ctx: TableCtx): TableRun => {
  const { source } = ctx
  const words = snowFightWords
  const size = { w: 0, h: 0 }
  const sheet = gameSheet(ctx.stage, size, { x: 0, y: 0 })
  const loaded = new Set<string>()
  let clock = 0
  let L: Layout = layoutOf(200, 260)
  /** The most the sheet took off the canvas upright (game px): the scene is laid out for it, so it never jumps as the sheet's lines change. */
  let taken = 0

  /** The seats as the screen shows them: a round still playing out hasn't changed them yet. */
  let shown: Shown[] = Array.from({ length: SNOW.seats }, () => ({ ...FRESH }))
  let queue: SnowRound[] = []
  let playing: { round: SnowRound; t: number; fired: Set<string> } | null = null
  /** The last round queued (0: none yet this match; -1: no view yet). */
  let lastN = -1
  let seenRound = 0
  /** The round a pick was sent for (its buttons wait for the table to say so). */
  let sentFor = 0
  let aiming = false
  let help = false
  let pressed: number | null = null
  let ticked = -1
  let told: string[] = []
  let wonAt: number | null = null
  let overAt: number | null = null
  let shake = 0
  let flights: Flight[] = []
  let pops: Pop[] = []
  let bits: Bit[] = []
  const poses: Pose[] = Array.from({ length: SNOW.seats }, () => ({ sink: 0, hurtAt: -9, lungeAt: -9, lungeTo: null, buried: 0, popAt: -9, plusAt: -9 }))
  let dockKey = ''

  const mySeat = () => source.seat()
  const bottom = () => mySeat() ?? 0
  /** A seat's place round the clearing: 0 you (the bottom), 1 left, 2 across, 3 right. */
  const placeOf = (seat: number) => (seat - bottom() + SNOW.seats) % SNOW.seats
  const seatAt = (place: number) => (bottom() + place) % SNOW.seats
  const seatedList = (tb: TableView | null): (Seated | null)[] => Array.from({ length: SNOW.seats }, (_, s) => seatedAt(ctx, tb, s, ''))
  const nameOf = (seated: readonly (Seated | null)[], seat: number) => seated[seat]?.name || '?'

  const feetOf = (seat: number) => L.feet[placeOf(seat)]!
  const facing = (place: number): Dir8 => ([4, 2, 0, 6] as const)[place]!
  /** The scale a seat's Pokémon is drawn at: the scene's, but a tall one keeps its sheet's size. */
  const scaleOf = (who: Seated | null) => (who && sprites(who.dex, who.shiny).bodyH > TALL ? 1 : L.s)
  /** How tall a seat's Pokémon stands on the canvas. */
  const heightOf = (who: Seated | null) => Math.max(14, Math.min(70, who ? sprites(who.dex, who.shiny).bodyH : 24)) * scaleOf(who)
  /** A burst of snow (or confetti) in the scene's own pixels. */
  const puff = (x: number, y: number, n: number, colors: readonly string[], speed: number) => {
    const from = bits.length
    burst(bits, x, y, n, colors, speed * (L.s === 2 ? 1.4 : 1))
    for (let i = from; i < bits.length; i++) bits[i]!.size *= L.s
  }
  /** The middle of a seat's Pokémon (where a ball leaves from and lands). */
  const chestOf = (seat: number, who: Seated | null): Point => {
    const f = feetOf(seat)
    return { x: f.x, y: f.y - Math.round(heightOf(who) * 0.55) }
  }

  /* ----- Reading the table ----- */

  const reset = (v: SnowView) => {
    queue = []
    playing = null
    flights = []
    pops = []
    shown = v.seats.map((s) => ({ hearts: s.hearts, balls: s.balls, tired: s.tired }))
    lastN = v.last?.n ?? 0
    sentFor = 0
    aiming = false
    told = []
    wonAt = null
    overAt = null
    poses.forEach((p, i) => Object.assign(p, { sink: 0, hurtAt: -9, lungeAt: -9, lungeTo: null, buried: v.seats[i]!.hearts > 0 ? 0 : 1, popAt: -9, plusAt: -9 }))
  }

  const read = (v: SnowView | null) => {
    if (!v) return
    const fresh = lastN < 0 || v.round < seenRound
    seenRound = v.round
    if (fresh) return reset(v)
    if (v.last && v.last.n > lastN) {
      // A round missed between two views: show the table as it stands.
      if (v.last.n !== lastN + 1) return reset(v)
      queue.push(v.last)
      lastN = v.last.n
    }
  }

  /* ----- The round playing out ----- */

  const once = (key: string, at: number, t: number, fired: Set<string>) => {
    if (t < at || fired.has(key)) return false
    fired.add(key)
    return true
  }

  /** How long a round's reveal lasts: shorter when nothing flew, longer when someone fell. */
  const lengthOf = (r: SnowRound) => (r.out.some(Boolean) ? BEAT.long : r.picks.some((p) => p?.k === 'throw') ? BEAT.end : BEAT.calm)

  /** What a round came to, in the player's own words (or the table's, for someone watching). */
  const tell = (r: SnowRound, seated: readonly (Seated | null)[]): string[] => {
    const w = words().told
    const me = mySeat()
    const lines: string[] = []
    if (r.back.some(Boolean)) return [w.sudden]
    const mine = me === null ? null : r.picks[me]
    if (me !== null && mine) {
      const at = r.picks.flatMap((p, i) => (p?.k === 'throw' && p.to === me ? [i] : []))
      if (r.hit[me]) lines.push(at.length > 1 ? w.hitYouMany : w.hitYou(nameOf(seated, at[0]!)))
      else if (mine.k === 'duck') lines.push(at.length > 0 ? w.dodged : w.safe)
      if (mine.k === 'throw') lines.push(r.hit[mine.to] ? w.youHit(nameOf(seated, mine.to)) : w.youMissed(nameOf(seated, mine.to)))
      else if (mine.k === 'make' && !r.hit[me]) lines.push(w.made)
    } else lines.push(w.hits(r.hit.filter(Boolean).length))
    const fell = r.out.findIndex((o, i) => o && i !== me)
    if (fell >= 0 && lines.length < 2) lines.push(w.fell(nameOf(seated, fell)))
    return lines.slice(0, 2)
  }

  const advance = (dt: number, seated: readonly (Seated | null)[]) => {
    if (!playing && queue.length > 0) {
      playing = { round: queue.shift()!, t: 0, fired: new Set() }
      told = []
      aiming = false
    }
    if (!playing) return
    const speed = 1 + queue.length * 0.8
    playing.t += dt * speed
    const { round: r, t, fired } = playing
    const me = mySeat()
    if (once('show', BEAT.show, t, fired)) playSfx('shing')
    if (once('launch', BEAT.launch, t, fired)) {
      const throws = r.picks.flatMap((p, i) => (p?.k === 'throw' ? [{ from: i, to: p.to }] : []))
      throws.forEach((th, n) => {
        const from = chestOf(th.from, seated[th.from]!)
        const at = chestOf(th.to, seated[th.to]!)
        const hits = r.picks[th.to]?.k !== 'duck'
        // A ball its target ducked sails on past the fort.
        const d = Math.hypot(at.x - from.x, at.y - from.y) || 1
        const to = hits ? at : { x: at.x + ((at.x - from.x) / d) * 20 * L.s, y: at.y + ((at.y - from.y) / d) * 20 * L.s + 8 * L.s }
        flights.push({ from, to, t0: clock, dur: (BEAT.land - BEAT.launch) / speed, hits, lean: n % 2 === 0 ? 1 : -1, landed: false, target: th.to })
        poses[th.from]!.lungeAt = clock
        poses[th.from]!.lungeTo = at
      })
      if (throws.length > 0) playSfx('whoosh')
    }
    if (once('land', BEAT.land, t, fired)) {
      r.picks.forEach((p, i) => {
        if (p?.k === 'make') poses[i]!.plusAt = clock
      })
      if (r.picks.some((p) => p?.k === 'make')) playSfx('pickup')
      r.hit.forEach((hit, i) => {
        if (!hit) return
        poses[i]!.hurtAt = clock
        const c = chestOf(i, seated[i]!)
        puff(c.x, c.y, 14, ['#ffffff', '#dce8ff', '#a8c0f0'], 90)
        const plate = L.plates[placeOf(i)]!
        const lost = shown[i]!.hearts - 1
        pops.push({ x: plate.x + 3 + lost * 9, y: plate.y + 14, vx: (hash(i, r.n) - 0.5) * 40, vy: -70, life: 0.9 })
      })
      const hits = r.hit.filter(Boolean).length
      if (hits > 0) {
        shake = 0.22
        playSfx(me !== null && r.hit[me] ? 'hurt' : 'hit')
      } else if (r.picks.some((p) => p?.k === 'throw')) playSfx('move')
      told = tell(r, seated)
    }
    if (once('fall', BEAT.fall, t, fired) && r.out.some(Boolean)) {
      r.out.forEach((o, i) => {
        if (!o) return
        const f = feetOf(i)
        puff(f.x, f.y - 8 * L.s, 18, ['#ffffff', '#dce8ff'], 70)
      })
      playSfx(me !== null && r.out[me] && !r.back[me] ? 'denied' : 'trip')
    }
    if (once('back', BEAT.back, t, fired) && r.back.some(Boolean)) {
      r.back.forEach((b, i) => {
        if (!b) return
        poses[i]!.popAt = clock
        const f = feetOf(i)
        puff(f.x, f.y - 10 * L.s, 16, ['#ffffff', '#f8e070', '#ffc0c8'], 110)
      })
      playSfx('heal')
    }
    if (t >= lengthOf(r)) {
      shown = afterRound(shown, r)
      playing = null
    }
  }

  /** A seat's numbers as drawn now: the round playing out changes them at its beats. */
  const drawn = (seat: number): Shown => {
    const s = shown[seat]!
    if (!playing) return s
    const { round: r, t } = playing
    const p = r.picks[seat]
    if (!p) return s
    const balls = p.k === 'throw' && t >= BEAT.launch ? s.balls - 1 : p.k === 'make' && t >= BEAT.land ? Math.min(SNOW.maxBalls, s.balls + 1) : s.balls
    const hearts = r.back[seat] && t >= BEAT.back ? 1 : r.hit[seat] && t >= BEAT.land ? s.hearts - 1 : s.hearts
    return { hearts, balls, tired: s.tired }
  }

  /* ----- Picking ----- */

  const idle = () => playing === null && queue.length === 0
  /** The view, when it's this player's move: in the match, standing, nothing picked or sent this round, nothing still playing out. */
  const choosing = (tb: TableView | null, v: SnowView | null): SnowView | null => {
    const seat = mySeat()
    if (!tb || !v || seat === null || tb.phase !== 'playing' || v.winner !== null || !idle()) return null
    return v.seats[seat]!.hearts > 0 && v.pick === null && sentFor !== v.round ? v : null
  }

  const send = (v: SnowView, p: SnowPick) => {
    const seat = mySeat()
    if (seat === null || !allowed(v.seats, seat, p)) return void playSfx('denied')
    sentFor = v.round
    aiming = false
    playSfx('select')
    source.play(p)
  }

  /** The rivals this seat may throw at now, by place (left, across, right). */
  const targets = (v: SnowView): number[] => {
    const seat = mySeat()
    if (seat === null) return []
    return [1, 2, 3].map(seatAt).filter((to) => allowed(v.seats, seat, { k: 'throw', to }))
  }

  const aim = (v: SnowView) => {
    const ts = targets(v)
    // One rival left: no need to ask.
    if (ts.length === 1) return send(v, { k: 'throw', to: ts[0]! })
    if (ts.length === 0) return void playSfx('denied')
    aiming = true
    playSfx('select')
  }

  /* ----- The sheet ----- */

  /** One of the three buttons: live (`on`), or greyed: with why (`off`) when it's the player's move and this one can't be picked, lit when it's the pick made. */
  const pickButton = (kind: PickKind, text: { label: string; note: string; off: string }, on: boolean, off: boolean, chosen: boolean, run: () => void) =>
    h(
      'button',
      { class: `arc-btn arc-btn-small snow-btn snow-${kind}${chosen ? ' snow-chosen' : ''}${off ? ' snow-off' : ''}`, type: 'button', disabled: !on, onclick: run },
      h('img', { src: pickUrls()[kind], alt: '' }),
      h('span', { class: 'arc-outline' }, text.label),
      h('small', {}, off ? text.off : text.note),
    )

  const lines = (main: string, sub = '') => [h('p', { class: 'snow-main' }, main), h('p', { class: 'snow-sub' }, sub)]

  const head = (round: number | null) =>
    h(
      'div',
      { class: 'snow-head' },
      round === null ? h('span', {}) : h('span', { class: 'mg-kicker' }, words().round(round)),
      h('button', { class: 'snow-help', type: 'button', onclick: () => ((help = true), playSfx('select')) }, words().howTo),
    )

  const dock = (key: string, build: () => HTMLElement[]) => {
    if (key === dockKey) return
    dockKey = key
    sheet.show('dock', build())
  }

  const layDock = (tb: TableView | null, v: SnowView | null, seated: readonly (Seated | null)[]) => {
    const w = words()
    const ending = overAt !== null && mySeat() !== null && clock - overAt > OUTRO - 0.3
    if (ending) help = false
    if (help) {
      if (dockKey === 'help') return
      dockKey = 'help'
      return sheet.show('card', [sheetTitle(w.help.title), h('ul', { class: 'snow-rules' }, ...w.help.lines.map((l) => h('li', {}, l)))], [{ label: w.help.close, run: () => (help = false), primary: true }])
    }
    // The frame's end sheet is on its way: out of its way.
    if (ending) {
      if (dockKey !== 'gone') ((dockKey = 'gone'), sheet.hide())
      return
    }
    if (!tb || !v || tb.phase === 'waiting') return dock('before', () => [head(null), ...lines(w.game.name, w.gathering)])
    const seat = mySeat()
    const round = playing ? playing.round.n : v.winner !== null ? (v.last?.n ?? v.round) : v.round
    if (v.winner !== null && idle()) {
      const line = seat === v.winner ? w.youWin : w.wins(nameOf(seated, v.winner))
      return dock(`won:${v.winner}`, () => [head(round), ...lines(line, told[0] ?? '')])
    }
    if (!idle()) return dock(`reveal:${round}:${told.join('|')}`, () => [head(round), ...lines(told[0] ?? w.revealing, told[1] ?? ''), ...(seat !== null && shown[seat]!.hearts > 0 ? [buttons(v, null, false)] : [])])
    if (seat === null) return dock(`watch:${round}`, () => [head(round), ...lines(w.watching, told[0] ?? '')])
    if (v.seats[seat]!.hearts <= 0) return dock(`out:${round}`, () => [head(round), ...lines(w.out, told[0] ?? '')])
    const mine = v.pick
    const open = choosing(tb, v)
    if (open && aiming) {
      const ts = targets(open)
      return dock(`aim:${round}:${ts.join(',')}`, () => [
        head(round),
        ...lines(w.whom),
        h(
          'div',
          { class: 'snow-row snow-targets', style: `--n: ${ts.length}` },
          ...ts.map((to) =>
            h(
              'button',
              { class: 'arc-btn arc-btn-small snow-btn snow-target', type: 'button', style: `--mode: ${SEAT_COLORS[to]!.mid}`, onclick: () => send(open, { k: 'throw', to }) },
              h('span', { class: 'arc-outline' }, nameOf(seated, to)),
              h('small', {}, `${'♥'.repeat(open.seats[to]!.hearts)}${open.seats[to]!.tired ? ` · ${w.duck.off}` : ''}`),
            ),
          ),
          h('button', { class: 'btn snow-back', type: 'button', onclick: () => ((aiming = false), playSfx('select')) }, w.back),
        ),
      ])
    }
    const state = open ? 'open' : 'locked'
    const flags = (['make', 'duck'] as const).map((k) => (allowed(v.seats, seat, { k }) ? 1 : 0)).join('') + (targets(v).length > 0 ? 1 : 0)
    return dock(`${state}:${round}:${flags}:${mine?.k ?? ''}:${told.join('|')}`, () => [head(round), ...lines(open ? w.choose : w.locked, open ? (told[0] ?? '') : ''), buttons(v, mine, open !== null)])
  }

  /** The three big buttons: live while it's the player's move, the one picked lit after. */
  const buttons = (v: SnowView, mine: SnowPick | null, open: boolean) => {
    const w = words()
    const seat = mySeat() ?? 0
    const can = { make: allowed(v.seats, seat, { k: 'make' }), throw: targets(v).length > 0, duck: allowed(v.seats, seat, { k: 'duck' }) }
    return h(
      'div',
      { class: 'snow-row' },
      pickButton('make', w.make, open && can.make, open && !can.make, mine?.k === 'make', () => send(v, { k: 'make' })),
      pickButton('throw', w.throwIt, open && can.throw, open && !can.throw, mine?.k === 'throw', () => aim(v)),
      pickButton('duck', w.duck, open && can.duck, open && !can.duck, mine?.k === 'duck', () => send(v, { k: 'duck' })),
    )
  }

  /* ----- Step ----- */

  /** The rival whose Pokémon is under (`x`, `y`), if any. */
  const rivalAt = (x: number, y: number, seated: readonly (Seated | null)[]): number | null => {
    for (const place of [1, 2, 3]) {
      const seat = seatAt(place)
      const f = feetOf(seat)
      const hh = heightOf(seated[seat] ?? null)
      if (Math.abs(x - f.x) <= 13 * L.s + 6 && y >= f.y - hh - 10 && y <= f.y + 6 * L.s) return seat
    }
    return null
  }

  const step = (dt: number, input: GameInput) => {
    clock += dt
    const tb = source.table()
    const v = parse(tb)
    const seated = seatedList(tb)
    loadSeated(seated, loaded)
    read(v)
    advance(dt, seated)
    shake = Math.max(0, shake - dt)
    bits = stepBits(bits, dt)
    pops = pops.filter((p) => {
      p.life -= dt
      p.vy += 300 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      return p.life > 0
    })
    for (const f of flights) {
      if (!f.landed && clock - f.t0 >= f.dur) {
        f.landed = true
        if (!f.hits) puff(f.to.x, f.to.y, 6, ['#ffffff', '#c4d6f4'], 50)
      }
    }
    flights = flights.filter((f) => clock - f.t0 < f.dur)
    // Each seat's pose eases to where the round has it: ducked down in its fort, buried once it fell.
    poses.forEach((p, i) => {
      const r = playing?.round
      const ducking = !!r && r.picks[i]?.k === 'duck' && playing!.t < lengthOf(r) - 0.25
      const fell = r ? (r.out[i] && playing!.t >= BEAT.fall && !(r.back[i] && playing!.t >= BEAT.back)) || (!r.picks[i] && shown[i]!.hearts <= 0) : shown[i]!.hearts <= 0 && !!v
      p.sink += ((ducking ? 1 : 0) - p.sink) * Math.min(1, dt * 16)
      p.buried += ((fell ? 1 : 0) - p.buried) * Math.min(1, dt * 10)
    })
    // The table caught up with a round that played out: its numbers are the table's.
    if (v && idle() && (v.last?.n ?? 0) === lastN) shown = v.seats.map((s) => ({ hearts: s.hearts, balls: s.balls, tired: s.tired }))

    if (v && v.winner !== null && overAt === null) overAt = clock
    if (v && v.winner !== null && idle() && wonAt === null) {
      wonAt = clock
      const f = feetOf(v.winner)
      for (let i = 0; i < 3; i++) puff(f.x, f.y - 16 * L.s, 16, ['#f8e070', '#ffffff', '#f04860', '#48c868', '#78a4f0'], 150)
      playSfx(mySeat() === v.winner ? 'levelUp' : mySeat() === null ? 'coin' : 'gameOver')
    }

    const open = choosing(tb, v)
    if (open && tb?.leftMs !== null && tb?.leftMs !== undefined) {
      const left = Math.ceil(tb.leftMs / 1000)
      if (left <= 4 && left !== ticked) ((ticked = left), playSfx('tick'))
    } else ticked = -1
    if (!open) {
      aiming = false
      pressed = null
    }
    layDock(tb, v, seated)
    if (!open || help) return

    // A rival tapped on the snow: a ball at it.
    const p = input.pointer
    if (p.pressed) pressed = rivalAt(p.x, p.y, seated)
    if (p.released && pressed !== null) {
      const to = pressed
      pressed = null
      if (rivalAt(p.x, p.y, seated) === to) return send(open, { k: 'throw', to })
    }
    if (!p.down) pressed = null
    if (input.pressed('Space') || input.pressed('Enter')) return send(open, { k: 'make' })
    if (input.pressed('ArrowDown') || input.pressed('KeyS')) return send(open, { k: 'duck' })
    const side = input.pressed('ArrowLeft') || input.pressed('KeyA') ? 1 : input.pressed('ArrowUp') || input.pressed('KeyW') ? 2 : input.pressed('ArrowRight') || input.pressed('KeyD') ? 3 : 0
    if (side) return send(open, { k: 'throw', to: seatAt(side) })
  }

  /* ----- Drawing ----- */

  const drawPlate = (g: CanvasRenderingContext2D, seat: number, who: Seated | null, s: Shown, playingNow: boolean) => {
    const at = L.plates[placeOf(seat)]!
    const col = SEAT_COLORS[seat]!
    const out = s.hearts <= 0
    box(g, at.x, at.y, PLATE.w, PLATE.h, who?.you ? '#f8e070' : INK)
    box(g, at.x + 1, at.y + 1, PLATE.w - 2, PLATE.h - 2, out ? '#262c44' : '#1c2444')
    box(g, at.x + 1, at.y + 1, PLATE.w - 2, 11, out ? '#3a4260' : col.dark)
    g.fillStyle = out ? '#4a5270' : col.mid
    g.fillRect(at.x + 2, at.y + 1, PLATE.w - 4, 9)
    if (!who) return centered(g, caps('...', '#9098b8'), at.x + PLATE.w / 2, at.y + 17)
    // The name, in capitals; this player's own plate wears a gold rim instead of a word.
    const name = who.you ? 'P1' : clip(who.name.toUpperCase(), 7)
    centered(g, caps(name, out ? '#aab0c8' : col.ink, out ? '#3a4260' : col.dark), at.x + PLATE.w / 2, at.y + 6)
    if (!playingNow) return
    for (let i = 0; i < SNOW.hearts; i++) g.drawImage(i < s.hearts ? hearts().full : hearts().none, at.x + 3 + i * 9, at.y + 14)
    for (let i = 0; i < SNOW.maxBalls; i++) g.drawImage(i < s.balls ? ballIcons().full : ballIcons().none, at.x + 32 + i * 8, at.y + 14)
  }

  /** A little speech bubble over a head, `icon` inside. */
  const bubble = (g: CanvasRenderingContext2D, x: number, y: number, icon: PixelSprite | null, time: number, pop = 1) => {
    const w = (icon?.width ?? 11) + 6
    const hh = (icon?.height ?? 7) + 6
    const bx = Math.round(x - w / 2)
    // It pops up into place.
    const by = Math.round(y - hh + (1 - pop) * 5)
    box(g, bx - 1, by - 1, w + 2, hh + 2, INK)
    box(g, bx, by, w, hh, '#ffffff')
    g.fillStyle = INK
    g.fillRect(Math.round(x) - 2, by + hh + 1, 4, 1)
    g.fillRect(Math.round(x) - 1, by + hh + 2, 2, 1)
    g.fillStyle = '#ffffff'
    g.fillRect(Math.round(x) - 1, by + hh, 2, 2)
    if (icon) return g.drawImage(icon, bx + 3, by + 3)
    // Still thinking: three dots, one lit at a time.
    for (let i = 0; i < 3; i++) {
      g.fillStyle = Math.floor(time * 4) % 3 === i ? INK : '#a8b4d0'
      g.fillRect(bx + 4 + i * 4, by + 5, 2, 2)
    }
  }

  /** A drop of sweat: a seat out of breath. */
  const SWEAT = ['..k..', '.kbk.', '.kbk.', 'kbbbk', 'kwbbk', '.kkk.']
  const sweat = lazy(() => fromStrings(SWEAT, { k: INK, b: '#78c8ff', w: '#e0f4ff' }))

  /** The gold arrow over this player's own Pokémon while its pick is awaited. */
  const ARROW = ['kkkkkkk', 'kyyyyyk', '.kyyyk.', '..kyk..', '...k...']
  const arrow = lazy(() => fromStrings(ARROW, { k: INK, y: '#f8e070' }))

  const drawSeat = (g: CanvasRenderingContext2D, tb: TableView | null, v: SnowView | null, seat: number, who: Seated | null, time: number) => {
    const place = placeOf(seat)
    const f = feetOf(seat)
    const pose = poses[seat]!
    const S = L.s
    const hh = heightOf(who)
    // The fort's hollow, then the Pokémon standing (or ducked down) in it, then its wall in front.
    g.fillStyle = '#6f88c0'
    g.fillRect(f.x - 13 * S, f.y - 3 * S, 26 * S, 5 * S)
    g.fillRect(f.x - 11 * S, f.y - 5 * S, 22 * S, 9 * S)
    if (who) {
      const sp = sprites(who.dex, who.shiny)
      const r = playing?.round
      const hurt = clock - pose.hurtAt < 0.45
      const lunge = pose.lungeTo && clock - pose.lungeAt < 0.22 ? Math.sin(((clock - pose.lungeAt) / 0.22) * Math.PI) * 5 * S : 0
      const to = pose.lungeTo ?? f
      const d = Math.hypot(to.x - f.x, to.y - f.y) || 1
      const won = wonAt !== null && v?.winner === seat
      const hop = won ? Math.round(Math.abs(Math.sin((time - (wonAt ?? 0)) * 8)) * 5 * S) : clock - pose.popAt < 0.4 ? Math.round(Math.sin(((clock - pose.popAt) / 0.4) * Math.PI) * 8 * S) : 0
      const making = !!r && r.picks[seat]?.k === 'make' && playing!.t < BEAT.land
      const sunk = Math.round(Math.max(pose.sink * hh * 0.45, pose.buried * hh * 0.6))
      const x = Math.round(f.x + ((to.x - f.x) / d) * lunge + (hurt ? (Math.floor(time * 40) % 2 ? S : -S) : 0))
      const y = f.y - hop + (making ? Math.round(Math.abs(Math.sin(time * 14))) * S : 0)
      const dir = pose.lungeTo && clock - pose.lungeAt < 0.6 ? dir8(to.x - f.x, to.y - f.y) : facing(place)
      g.save()
      g.beginPath()
      g.rect(f.x - 60, f.y - 160, 120, 161)
      g.clip()
      drawPokemon(g, sp, hurt ? 'Hurt' : making || lunge > 0 ? 'Walk' : 'Idle', dir, time + seat * 0.37, x, y + sunk, {
        scale: scaleOf(who),
        flash: clock - pose.hurtAt < 0.12 ? 0.9 : 0,
        ...(pose.buried > 0.5 ? { tint: { color: '#8fb4f0', amount: 0.45 } } : {}),
      })
      g.restore()
      // The ball it's rolling, growing at its feet.
      if (making) {
        const grow = Math.min(1, playing!.t / BEAT.land)
        const size = (3 + Math.round(grow * 4)) * S
        const bx = f.x + (place === 1 ? 13 : -13) * S
        g.drawImage(ballIcons().full, Math.round(bx - size / 2), f.y - size + S, size, size)
      }
    }
    const wall = mound(30, 7)
    g.drawImage(wall, f.x - 15 * S, f.y - 3 * S, 30 * S, 7 * S)
    // Fallen: a heap of snow over it.
    if (pose.buried > 0.05) {
      const heap = mound(28, Math.max(3, Math.round(9 * pose.buried)))
      g.drawImage(heap, f.x - 14 * S, f.y + 3 * S - heap.height * S, 28 * S, heap.height * S)
    }
    if (clock - pose.plusAt < 0.7) {
      const up = Math.round(((clock - pose.plusAt) / 0.7) * 10)
      const plus = caps('+1', '#f8e070')
      g.drawImage(plus, Math.round(f.x - plus.width), Math.round(f.y - hh - 12 - up - plus.height), plus.width * 2, plus.height * 2)
    }
    if (!who || !v || !tb || tb.phase === 'waiting') return
    // Over its head (beside it, where the canvas ends just above): its pick once the round shows, else whether it has locked one in.
    const top = f.y - hh - 5
    const at = top >= 32 ? { x: f.x, y: top } : { x: f.x - Math.round(hh * 0.4) - 12, y: f.y - Math.round(hh * 0.45) }
    const icons = pickIcons()
    if (playing) {
      const p = playing.round.picks[seat]
      if (p && playing.t < lengthOf(playing.round) - 0.2) bubble(g, at.x, at.y, icons[p.k], time, Math.min(1, playing.t / 0.12))
      return
    }
    if (v.winner !== null || v.seats[seat]!.hearts <= 0 || !idle()) return
    // Out of breath (it ducked last round, so it can't this one): drops of sweat by its head.
    if (v.seats[seat]!.tired) {
      const drip = Math.floor(time * 3 + seat) % 3
      g.drawImage(sweat(), f.x + 8 * S, top + 2 + drip * 2)
      g.drawImage(sweat(), f.x - 8 * S - 5, top + 7 + ((drip + 1) % 3) * 2)
    }
    if (seat === mySeat()) {
      if (v.pick) bubble(g, at.x, at.y, icons[v.pick.k], time)
      else g.drawImage(arrow(), f.x - 3, top - 8 + Math.round(Math.sin(time * 6) * 2))
      return
    }
    bubble(g, at.x, at.y, v.seats[seat]!.chose ? checkIcon() : null, time)
  }

  const draw = (g: CanvasRenderingContext2D, time: number) => {
    const W = g.canvas.width
    const H = g.canvas.height
    const k = g.canvas.clientWidth / Math.max(1, W) || 2
    size.w = W
    size.h = H
    sheet.track()
    // Upright the sheet docks under the scene; sideways beside it.
    if (H > W) {
      taken = Math.max(taken, Math.ceil(196 / k), H - sheet.free().h)
      sheet.setKeep({ x: 0, y: Math.max(150, H - Math.ceil(300 / k)) })
      L = layoutOf(W, Math.max(150, H - taken))
    } else {
      const right = Math.min(Math.floor(W * 0.46), Math.ceil(236 / k))
      sheet.setKeep({ x: W - right, y: 0 })
      L = layoutOf(W - right, H)
    }
    const tb = source.table()
    const v = parse(tb)
    const seated = seatedList(tb)
    g.drawImage(groundOf(W, H, L), 0, 0)
    g.save()
    if (shake > 0) g.translate(Math.floor(time * 40) % 2 === 0 ? 1 : -1, 0)

    // The round, stamped in the snow of the clearing.
    if (v && tb && tb.phase !== 'waiting') {
      const n = caps(`${playing ? playing.round.n : Math.min(v.round, v.last && v.winner !== null ? v.last.n : v.round)}`, '#9cb2e0', '#a8bcea')
      g.drawImage(n, Math.round(L.mid.x - n.width * L.s), Math.round(L.mid.y - n.height * L.s), n.width * 2 * L.s, n.height * 2 * L.s)
    }

    // The rival a finger is on, and the ones to pick from while aiming: a ring at their feet.
    const open = choosing(tb, v)
    if (open && (aiming || pressed !== null)) {
      for (const to of targets(open)) {
        if (!aiming && to !== pressed) continue
        const f = feetOf(to)
        g.globalAlpha = to === pressed ? 0.9 : 0.45 + 0.3 * Math.sin(time * 7)
        g.strokeStyle = '#f8e070'
        const hh = heightOf(seated[to] ?? null)
        const half = 14 * L.s + 4
        g.lineWidth = L.s
        g.strokeRect(f.x - half + 0.5 * L.s, f.y - hh - 6 + 0.5 * L.s, half * 2 - L.s, hh + 6 + 5 * L.s - L.s)
        g.lineWidth = 1
        g.globalAlpha = 1
      }
    }

    // Back to front: across, the sides, then this player's own fort.
    for (const place of [2, 1, 3, 0]) {
      const seat = seatAt(place)
      drawSeat(g, tb, v, seat, seated[seat] ?? null, time)
    }

    // Balls in the air, each over its shadow.
    const S = L.s
    for (const f of flights) {
      const u = Math.max(0, Math.min(1, (clock - f.t0) / f.dur))
      const d = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y) || 1
      const arc = Math.sin(u * Math.PI) * (10 * S + d * 0.12)
      const bow = f.lean * 4 * S * Math.sin(u * Math.PI)
      const x = Math.round(f.from.x + (f.to.x - f.from.x) * u - ((f.to.y - f.from.y) / d) * bow)
      const y = Math.round(f.from.y + (f.to.y - f.from.y) * u + ((f.to.x - f.from.x) / d) * bow)
      g.fillStyle = '#6f88c0'
      g.fillRect(x - 2 * S, y + 9 * S, 5 * S, 2 * S)
      // A trail of snow behind it.
      g.fillStyle = '#e8f0ff'
      for (let i = 1; i <= 3; i++) {
        const back = Math.max(0, u - i * 0.06)
        const bx = f.from.x + (f.to.x - f.from.x) * back
        const by = f.from.y + (f.to.y - f.from.y) * back - Math.sin(back * Math.PI) * (10 * S + d * 0.12)
        g.fillRect(Math.round(bx), Math.round(by), S, S)
      }
      const ball = ballIcons().full
      g.drawImage(ball, x - 3 * S, Math.round(y - arc) - 3 * S, ball.width * S, ball.height * S)
    }
    drawBits(g, bits)

    // The plates, over everything on the snow.
    for (let seat = 0; seat < SNOW.seats; seat++) drawPlate(g, seat, seated[seat] ?? null, drawn(seat), !!v && !!tb && tb.phase !== 'waiting')
    for (const p of pops) g.drawImage(p.life > 0.75 ? hearts().broken : hearts().full, Math.round(p.x), Math.round(p.y))
    g.restore()

    // Snow falling over the whole canvas (half the flakes on a lean frame).
    g.fillStyle = '#f4f8ff'
    for (let i = 0; i < (detail.lean ? 17 : 34); i++) {
      const speed = 9 + hash(i, 11) * 12
      const x = (hash(i, 12) * W + Math.sin(time * 0.7 + i) * 6 + W) % W
      const y = (hash(i, 13) * H + time * speed) % H
      g.fillRect(Math.round(x), Math.round(y), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1)
    }

    // The round's clock: a bar across the top, with its seconds once they run short.
    if (tb?.phase === 'playing' && v && v.winner === null && idle() && tb.leftMs !== null) {
      const share = Math.max(0, Math.min(1, tb.leftMs / (snowFightRules.open?.turnMs ?? 14_000)))
      const b = L.bar
      box(g, b.x - 1, b.y - 1, b.w + 2, 6, INK)
      g.fillStyle = '#243058'
      g.fillRect(b.x, b.y, b.w, 4)
      g.fillStyle = share > 0.5 ? '#58c058' : share > 0.25 ? '#f8c830' : Math.floor(time * 6) % 2 ? '#f85838' : '#f8a088'
      g.fillRect(b.x, b.y, Math.round(b.w * share), 4)
      const left = Math.ceil(tb.leftMs / 1000)
      if (left <= 5 && open) centered(g, caps(`${left}`, '#f85838'), L.w / 2, b.y + 14)
    }
  }

  return { step, draw, dispose: () => sheet.dispose() }
}

/** The Guerra de Neve (`MINIGAMES.snowFight`): the scene follows the stage, the sheet under it upright and beside it sideways. */
export const snowFight: TableUi = {
  size: { w: 195, h: 390 },
  fluid: fluidSize(150, 250),
  start,
  outro: OUTRO,
  feats: featsOf,
}
