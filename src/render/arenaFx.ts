import { assetUrl } from '../assets'
import { effectIn, type BurstKind, type EmoteAnim, type EffectOf, type Flourish, type TrailKind } from '../data/arenaEffects'
import type { Look } from '../data/cosmetics'
import { bodyOf } from '../data/bodies'
import emoteManifest from '../data/emotes.generated.json'
import { VERSUS } from '../data/versus'
import { TAU } from '../engine/math'
import { blitCentered, blitEllipse, blitRing, context2d, createCanvas, fromStrings, lazy } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { formAt } from '../game/branch'
import { localPlayer } from '../game/players'
import type { Game, GameEvent, Player } from '../game/types'
import type { VersusState } from '../game/versus'
import { lookOf, looksGameKey, shownLook } from './looks'
import { detail } from './quality'
import { drawPokemon, freeSheet, loadSheet, sprites, type Sheet } from './sprites'
import { concealed } from './valeGrass'
import { TEAM_COLORS } from './vale'

/**
 * The cosmetic effects in a game (`data/arenaEffects.ts`), read from each
 * seat's look as its mode shows it (`shownLook`): the trails in a run
 * (solo or co-op) and in the Arena; there also the spawn, KO and goal effects and the emotes'
 * animations and flourishes. Shell state only, never the simulation's: it
 * steps on the drawing clock and hears the match's events (`arenaFxEvent`);
 * the emote is the one thing a player sends (`versusSocial.ts`), and the
 * match only keeps when it played, so every screen plays the seat's own.
 *
 * Particles live in fixed pools (typed arrays, no allocation per frame:
 * eight players' trails on a phone at 60 Hz), the match's and one per
 * preview or Realm screen, capped lower and emitted half as often when the
 * frame governor draws lean (`render/quality.ts`); a lean run drops its
 * teammates' trails sparser still (the horde already fills a struggling
 * phone's frame). Trails are bought, so no cap leaves them out: a share of
 * every pool is theirs (`TRAIL_SHARE`), which bursts and flourishes never
 * take. Anything of a Pokémon hidden from this screen in the tall grass
 * (`concealed`) shows nowhere: its trail, its emote.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- Art ---------------- */

const sprite = (rows: readonly string[], palette: Record<string, string>) => fromStrings(rows, palette)

const HEART = ['.1.1.', '12111', '11111', '.111.', '..1..']
const STAR = ['..1..', '..1..', '11211', '.111.', '.1.1.']
const NOTE = ['..11.', '..1.1', '..1..', '.11..', '111..', '.1...']
const FLAKE = ['1.1.1', '.121.', '12221', '.121.', '1.1.1']
const PETAL = ['.11.', '1221', '.11.']
const LEAF = ['..11', '.121', '121.', '1...']
const COIN = ['.111.', '12221', '12321', '12221', '.111.']
const BALLOON = ['.111.', '11121', '11111', '11111', '.111.', '..1..', '..2..', '.2...', '..2..']
const ZEE = ['1111', '..1.', '.1..', '1111']
const GHOST = ['..11111..', '.1222221.', '122222221', '123223221', '122222221', '122222221', '122222221', '121212121', '1.1.1.1.1']
const CANE = ['..1122.', '.11..22', '.22..11', '.....22', '.....11', '.....22', '.....11', '.....22', '.....11']
const MINT = ['.222.', '21212', '22122', '21212', '.222.']
const GIFT = ['.3.3.', '11311', '22322', '22322', '22322']
const PRESENT = ['..3.3..', '...3...', '1113111', '2223222', '2223222', '2223222', '4443444']
const BELL = ['...1...', '..141..', '.14221.', '.12221.', '.12221.', '1222221']

/** Natal 2026's colors, for what bursts and blinks: red, gold, green, ice and white. */
const YULE = ['#f04848', '#f8d030', '#58d868', '#58c8f8', '#ffffff'] as const
/** A Christmas light's colors, lit and dark, in the order they hang on the string. */
const BULBS = [['#f04848', '#7a2028'], ['#f8d030', '#806818'], ['#58d868', '#1f6a30'], ['#58c8f8', '#205878'], ['#f080c0', '#783060']] as const
/** A wrapped present's paper (lid, side, shade) and ribbon. */
const WRAPS = [
  { 1: '#f06868', 2: '#d83038', 4: '#a01c28', 3: '#f8d030' },
  { 1: '#ffe880', 2: '#f0c030', 4: '#c08820', 3: '#e02838' },
  { 1: '#78b8f8', 2: '#3878e0', 4: '#2050a8', 3: '#ffffff' },
  { 1: '#ffffff', 2: '#e0e4f0', 4: '#a8b0c8', 3: '#e02838' },
] as const

/** The looks' art, `spared` by the canvas budget: a trail or an effect someone bought is never made again to make room, in a run or in the Boutique's preview. */
const lookArt = <T>(build: () => T) => lazy(build, 'shared', true)

const ART = {
  heart: lookArt(() => sprite(HEART, { 1: '#e83878', 2: '#ffc0d8' })),
  hearts: lookArt(() => [sprite(HEART, { 1: '#e83878', 2: '#ffc0d8' }), sprite(HEART, { 1: '#f870a8', 2: '#ffffff' }), sprite(HEART, { 1: '#c02050', 2: '#f898b8' })]),
  stars: lookArt(() => [sprite(STAR, { 1: '#f8d030', 2: '#ffffff' }), sprite(STAR, { 1: '#a8d8f8', 2: '#ffffff' }), sprite(STAR, { 1: '#f8a8e0', 2: '#ffffff' })]),
  notes: lookArt(() => [sprite(NOTE, { 1: '#3868d8' }), sprite(NOTE, { 1: '#d84890' }), sprite(NOTE, { 1: '#38a058' })]),
  flake: lookArt(() => sprite(FLAKE, { 1: '#d8f0ff', 2: '#ffffff' })),
  petals: lookArt(() => [sprite(PETAL, { 1: '#f080b0', 2: '#ffd0e8' }), sprite(PETAL, { 1: '#f8a8c8', 2: '#ffffff' })]),
  leaves: lookArt(() => [sprite(LEAF, { 1: '#307828', 2: '#88d850' }), sprite(LEAF, { 1: '#58a030', 2: '#c8f070' })]),
  coin: lookArt(() => sprite(COIN, { 1: '#a87000', 2: '#f8c830', 3: '#fff8c0' })),
  balloons: lookArt(() => ['#e83838', '#3878e8', '#f8c830', '#48b848', '#e860b0'].map((c) => sprite(BALLOON, { 1: c, 2: '#f8f8f8' }))),
  zee: lookArt(() => sprite(ZEE, { 1: '#e8f0ff' })),
  ghost: lookArt(() => sprite(GHOST, { 1: '#584878', 2: '#e8e0f8', 3: '#282040' })),
  /** A candy cane, its hook to either side. */
  canes: lookArt(() => [sprite(CANE, { 1: '#e02838', 2: '#ffffff' }), sprite(CANE.map((r) => [...r].reverse().join('')), { 1: '#e02838', 2: '#ffffff' })]),
  mint: lookArt(() => sprite(MINT, { 1: '#e02838', 2: '#ffffff' })),
  gifts: lookArt(() => WRAPS.map((w) => sprite(GIFT, w))),
  presents: lookArt(() => WRAPS.map((w) => sprite(PRESENT, w))),
  /** A bell swinging: its clapper to the left, then to the right. */
  bells: lookArt(() => [[...BELL, '..3....'], [...BELL, '....3..']].map((rows) => sprite(rows, { 1: '#a87010', 2: '#f8d030', 3: '#7a4a10', 4: '#fff4b0' }))),
  /** A wrapped box big enough to hold a Pokémon, in two pieces so it can open: the `lid` with its bow and the `body`. */
  giftBox: lookArt(() => {
    const [paper, light, shade, ribbon, shine, line] = ['#d83038', '#f06868', '#a01c28', '#f0c030', '#fff4b0', '#40101c']
    const piece = (w: number, h: number, paint: (ctx: Ctx) => void) => {
      const c = createCanvas(w, h)
      paint(context2d(c))
      return c
    }
    const body = piece(23, 17, (ctx) => {
      ctx.fillStyle = line
      ctx.fillRect(0, 0, 23, 17)
      ctx.fillStyle = paper
      ctx.fillRect(1, 0, 21, 16)
      ctx.fillStyle = shade
      ctx.fillRect(1, 0, 21, 2)
      ctx.fillRect(1, 14, 21, 2)
      ctx.fillRect(18, 0, 4, 16)
      ctx.fillStyle = ribbon
      ctx.fillRect(9, 0, 5, 16)
      ctx.fillStyle = shine
      ctx.fillRect(10, 0, 1, 16)
    })
    const lid = piece(25, 12, (ctx) => {
      // The bow: two loops and its knot.
      ctx.fillStyle = line
      ctx.fillRect(5, 0, 7, 6)
      ctx.fillRect(13, 0, 7, 6)
      ctx.fillStyle = ribbon
      ctx.fillRect(6, 1, 5, 4)
      ctx.fillRect(14, 1, 5, 4)
      ctx.fillStyle = line
      ctx.fillRect(7, 2, 2, 2)
      ctx.fillRect(16, 2, 2, 2)
      ctx.fillStyle = shine
      ctx.fillRect(6, 1, 2, 1)
      ctx.fillRect(14, 1, 2, 1)
      ctx.fillStyle = line
      ctx.fillRect(10, 2, 5, 4)
      ctx.fillStyle = ribbon
      ctx.fillRect(11, 3, 3, 3)
      // The lid itself, wider than the box.
      ctx.fillStyle = line
      ctx.fillRect(0, 5, 25, 7)
      ctx.fillStyle = light
      ctx.fillRect(1, 6, 23, 2)
      ctx.fillStyle = paper
      ctx.fillRect(1, 8, 23, 3)
      ctx.fillStyle = shade
      ctx.fillRect(20, 6, 4, 5)
      ctx.fillStyle = ribbon
      ctx.fillRect(10, 6, 5, 5)
      ctx.fillStyle = shine
      ctx.fillRect(11, 6, 1, 5)
    })
    return { lid, body }
  }),
  /** A brick chimney under its cap of snow, 21×30: it rises out of the ground and sinks back (`chimney`). */
  chimney: lookArt(() => {
    const c = createCanvas(21, 30)
    const ctx = context2d(c)
    const [line, brick, light, shade, mortar] = ['#2c1010', '#b04a34', '#d06c4c', '#7c3024', '#5c2018']
    // The stack: courses of bricks, every other one shifted half a brick.
    ctx.fillStyle = line
    ctx.fillRect(2, 8, 17, 22)
    ctx.fillStyle = brick
    ctx.fillRect(3, 8, 15, 22)
    ctx.fillStyle = mortar
    for (let y = 11; y < 30; y += 4) ctx.fillRect(3, y, 15, 1)
    for (let row = 0, y = 8; y < 30; y += 4, row++) for (let x = row % 2 === 0 ? 7 : 4; x < 18; x += 6) ctx.fillRect(x, y, 1, 3)
    ctx.fillStyle = light
    ctx.fillRect(3, 8, 1, 22)
    ctx.fillStyle = shade
    ctx.fillRect(15, 8, 3, 22)
    // Its rim, and the snow lying on it with a drip or two.
    ctx.fillStyle = line
    ctx.fillRect(0, 3, 21, 6)
    ctx.fillStyle = '#8c5444'
    ctx.fillRect(1, 5, 19, 3)
    ctx.fillStyle = '#6a3a30'
    ctx.fillRect(16, 5, 4, 3)
    ctx.fillStyle = line
    ctx.fillRect(1, 0, 19, 4)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(2, 1, 17, 3)
    ctx.fillRect(1, 2, 19, 3)
    ctx.fillRect(4, 5, 2, 2)
    ctx.fillRect(12, 5, 1, 1)
    ctx.fillStyle = '#c8dcf4'
    ctx.fillRect(14, 3, 6, 2)
    ctx.fillRect(4, 6, 2, 1)
    return c
  }),
  /** A Poké Ball, 13 px, painted in halves so it can open: `top` and `bottom`. */
  ball: lookArt(() => {
    const r = 6
    const half = (top: boolean) => {
      const rows: string[] = []
      for (let y = -r; y <= r; y++) {
        let row = ''
        for (let x = -r; x <= r; x++) {
          const d = x * x + y * y
          const inside = d <= r * r + 2
          const mine = top ? y < 0 : y >= 0
          if (!inside || !mine) row += '.'
          else if (d > (r - 1) * (r - 1) + 1) row += '1'
          else if (y === -1 || y === 0) row += '1'
          else if (x * x + y * y <= 4) row += y < 0 ? '1' : '3'
          else row += top ? '2' : '4'
        }
        rows.push(row)
      }
      return sprite(rows, { 1: '#181818', 2: '#e83030', 3: '#f8f8f8', 4: '#f0f0f0' })
    }
    return { top: half(true), bottom: half(false) }
  }),
  /** A rainbow's arch, 61×24: revealed left to right as it grows (`goalRainbow`). */
  rainbow: lookArt(() => {
    const colors = ['#e83838', '#f89030', '#f8d830', '#48c048', '#3888f0', '#8850d0']
    const w = 61
    const rows: string[] = []
    for (let y = 0; y < 24; y++) {
      let row = ''
      for (let x = 0; x < w; x++) {
        const dx = (x - 30) / 30
        const dy = (24 - y) / 24
        const d = Math.sqrt(dx * dx + dy * dy)
        const band = Math.floor((1 - d) * 24)
        row += band >= 0 && band < colors.length ? String(band) : '.'
      }
      rows.push(row)
    }
    return sprite(rows, Object.fromEntries(colors.map((c, i) => [String(i), c])))
  }),
}

const RAINBOW = ['#e83838', '#f89030', '#f8d830', '#48c048', '#3888f0', '#8850d0'] as const
const CONFETTI = ['#e83838', '#f8d830', '#48c048', '#3888f0', '#e860b0', '#ffffff'] as const

/* ---------------- The particle pool ---------------- */

/** Every particle the effects leave, by its drawing. */
const KINDS = ['spark', 'petal', 'bubble', 'ember', 'snow', 'heart', 'star', 'rainbow', 'confetti', 'coin', 'leaf', 'smoke', 'note', 'zee', 'balloon', 'drop', 'glint', 'cane', 'mint', 'gift', 'bulb', 'wire', 'present', 'streamer', 'gust', 'bell'] as const
type PKind = (typeof KINDS)[number]
const KIND = Object.fromEntries(KINDS.map((k, i) => [k, i])) as Record<PKind, number>

/** How each kind moves: px/s² down (negative rises), and the share of its speed it keeps per second. */
const MOTION: Record<PKind, { fall: number; keep: number }> = {
  spark: { fall: 0, keep: 0.05 },
  petal: { fall: 14, keep: 0.4 },
  bubble: { fall: -22, keep: 0.3 },
  ember: { fall: -30, keep: 0.3 },
  snow: { fall: 10, keep: 0.3 },
  heart: { fall: -24, keep: 0.3 },
  star: { fall: 0, keep: 0.1 },
  rainbow: { fall: 0, keep: 0.05 },
  confetti: { fall: 70, keep: 0.25 },
  coin: { fall: 180, keep: 0.6 },
  leaf: { fall: 0, keep: 0.25 },
  smoke: { fall: -10, keep: 0.15 },
  note: { fall: -18, keep: 0.3 },
  zee: { fall: -14, keep: 0.4 },
  balloon: { fall: -26, keep: 0.6 },
  drop: { fall: 200, keep: 0.7 },
  glint: { fall: 20, keep: 0.12 },
  cane: { fall: 26, keep: 0.3 },
  mint: { fall: 26, keep: 0.3 },
  // A present lands where it's dropped and hops there (drawn, `drawParticle`); a light and its wire lie where they fell.
  gift: { fall: 0, keep: 0.02 },
  bulb: { fall: 0, keep: 0.02 },
  wire: { fall: 0, keep: 0.02 },
  present: { fall: 210, keep: 0.6 },
  streamer: { fall: 60, keep: 0.2 },
  gust: { fall: 8, keep: 0.8 },
  bell: { fall: -12, keep: 0.4 },
}

const MAX_PARTICLES = 384
/** Particles alive at most while the frame governor draws lean. */
const LEAN_PARTICLES = 140
/**
 * The share of a pool's cap kept for trails (`isTrail`): bursts and
 * flourishes stop there, so a burst of confetti never leaves a walking
 * Pokémon without the trail its player bought. Trails may fill the whole cap.
 */
const TRAIL_SHARE = 1 / 3

/** Bursts playing at once at most in a pool (the oldest gives way). */
const BURSTS = 12

/**
 * Particles and bursts, in typed arrays (no allocation per frame). The match
 * has one, and every preview (`createFxPreview`) and the Poké Realm's trails
 * (`createTrailLayer`) one each: the Boutique shows a few previews at once,
 * and one shared pool meant each wiped the others' every frame (WAV-165).
 */
const createPool = (size: number) => ({
  size,
  /** Particles alive, the first `count` of the arrays. */
  count: 0,
  /** How many of them are trails' (`isTrail`). */
  trails: 0,
  x: new Float32Array(size),
  y: new Float32Array(size),
  vx: new Float32Array(size),
  vy: new Float32Array(size),
  age: new Float32Array(size),
  life: new Float32Array(size),
  /** 0..1, rolled at birth: its color, its sway's phase. */
  seed: new Float32Array(size),
  kind: new Uint8Array(size),
  /** The seat whose trail or emote it is (hidden with it in the grass), or -1 (a burst's). */
  owner: new Int8Array(size),
  /** 1: drawn over the Pokémon (bursts, flourishes); 0: on the ground with the trails. */
  air: new Uint8Array(size),
  bursts: Array.from({ length: BURSTS }, (): Burst => ({ kind: 'beam', x: 0, y: 0, age: 0, life: 0, seed: 0, team: 0, on: false })),
})
type Pool = ReturnType<typeof createPool>

/** The match's pool. */
const matchPool = createPool(MAX_PARTICLES)
/** The pool the effects throw into and draw from now: the match's, but while a preview or the Realm steps or draws its own (`within`). */
let P: Pool = matchPool

/** Runs `fn` on `pool`'s particles and bursts. */
const within = <T>(pool: Pool, fn: () => T): T => {
  const was = P
  P = pool
  try {
    return fn()
  } finally {
    P = was
  }
}

/** A trail's particle: on the ground (`air` 0) and someone's (bursts are nobody's, flourishes fly). */
const isTrail = (owner: number, air: number) => air === 0 && owner >= 0

/** Empties `pool`: its particles and bursts. */
const clearPool = (pool: Pool) => {
  pool.count = pool.trails = 0
  for (const b of pool.bursts) b.on = false
}

const emit = (kind: PKind, x: number, y: number, vx: number, vy: number, life: number, owner = -1, air = 1, seed = Math.random()) => {
  const cap = Math.min(P.size, detail.lean ? LEAN_PARTICLES : MAX_PARTICLES)
  if (P.count >= cap) return
  const trail = isTrail(owner, air)
  if (!trail && P.count - P.trails >= cap - Math.floor(cap * TRAIL_SHARE)) return
  if (trail) P.trails++
  const i = P.count++
  P.x[i] = x
  P.y[i] = y
  P.vx[i] = vx
  P.vy[i] = vy
  P.age[i] = 0
  P.life[i] = life
  P.seed[i] = seed
  P.kind[i] = KIND[kind]
  P.owner[i] = owner
  P.air[i] = air
}

/** `n` particles out of (x, y) in a ring, `speed` px/s give or take a third, rising by `up`. */
const ringOut = (kind: PKind, n: number, x: number, y: number, speed: number, life: number, up = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.random() * 0.4
    const s = speed * (0.67 + Math.random() * 0.66)
    emit(kind, x, y, Math.cos(a) * s, Math.sin(a) * s * 0.6 - up, life * (0.8 + Math.random() * 0.4))
  }
}

const stepParticles = (dt: number) => {
  for (let i = P.count - 1; i >= 0; i--) {
    const age = (P.age[i]! += dt)
    if (age >= P.life[i]!) {
      if (isTrail(P.owner[i]!, P.air[i]!)) P.trails--
      const last = --P.count
      if (i !== last) {
        P.x[i] = P.x[last]!
        P.y[i] = P.y[last]!
        P.vx[i] = P.vx[last]!
        P.vy[i] = P.vy[last]!
        P.age[i] = P.age[last]!
        P.life[i] = P.life[last]!
        P.seed[i] = P.seed[last]!
        P.kind[i] = P.kind[last]!
        P.owner[i] = P.owner[last]!
        P.air[i] = P.air[last]!
      }
      continue
    }
    const m = MOTION[KINDS[P.kind[i]!]!]
    const keep = Math.pow(m.keep, dt)
    P.vx[i] = P.vx[i]! * keep
    P.vy[i] = P.vy[i]! * keep + m.fall * dt
    P.x[i] = P.x[i]! + P.vx[i]! * dt
    P.y[i] = P.y[i]! + P.vy[i]! * dt
  }
}

/** Ages the pool's bursts `dt` seconds, ending the ones played out. */
const ageBursts = (dt: number) => {
  for (const b of P.bursts) if (b.on && (b.age += dt) >= b.life) b.on = false
}

/** A tiny plus in `color`, its middle `core`. */
const plus = (ctx: Ctx, x: number, y: number, color: string, core: string) => {
  ctx.fillStyle = color
  ctx.fillRect(x - 1, y, 3, 1)
  ctx.fillRect(x, y - 1, 1, 3)
  ctx.fillStyle = core
  ctx.fillRect(x, y, 1, 1)
}

const pick = <T>(list: readonly T[], seed: number) => list[Math.floor(seed * list.length) % list.length]!

/** One particle, `k` of its life gone. */
const drawParticle = (ctx: Ctx, i: number, t: number) => {
  const kind = KINDS[P.kind[i]!]!
  const seed = P.seed[i]!
  const k = P.age[i]! / P.life[i]!
  const sway = Math.sin(P.age[i]! * 5 + seed * TAU)
  const x = Math.round(P.x[i]!)
  const y = Math.round(P.y[i]!)
  ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1
  switch (kind) {
    case 'spark':
      if (k < 0.5) plus(ctx, x, y, '#f8d030', '#ffffff')
      else {
        ctx.fillStyle = '#f8b830'
        ctx.fillRect(x, y, 1, 1)
      }
      break
    case 'glint':
      if (k < 0.45) plus(ctx, x, y, pick(CONFETTI, seed), '#ffffff')
      else {
        ctx.fillStyle = pick(CONFETTI, seed)
        ctx.fillRect(x, y, 1, 1)
      }
      break
    case 'rainbow':
      // A column of the six bands: dropped every few px, they make a ribbon.
      for (let b = 0; b < 6; b++) {
        ctx.fillStyle = RAINBOW[b]!
        ctx.fillRect(x - 1, y - 6 + b + Math.round(Math.sin(P.age[i]! * 6 + seed * TAU) * (k * 2)), 2, 1)
      }
      break
    case 'petal':
      blitCentered(ctx, pick(ART.petals(), seed), x + Math.round(sway * 2), y)
      break
    case 'leaf':
      blitCentered(ctx, pick(ART.leaves(), seed), x + Math.round(sway * 2), y)
      break
    case 'bubble': {
      const r = k < 0.3 ? 1 : 2
      ctx.fillStyle = '#a8d8f8'
      ctx.fillRect(x - r, y, r * 2 + 1, 1)
      ctx.fillRect(x, y - r, 1, r * 2 + 1)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x - 1, y - 1, 1, 1)
      if (k > 0.9) plus(ctx, x, y, '#d8f0ff', '#ffffff')
      break
    }
    case 'ember':
      ctx.fillStyle = k < 0.3 ? '#fff0a0' : k < 0.6 ? '#f89030' : '#c83018'
      ctx.fillRect(x + Math.round(sway), y, Math.floor(t * 20 + seed * 9) % 3 === 0 ? 1 : 2, 2)
      break
    case 'snow':
      if (k < 0.6) blitCentered(ctx, ART.flake(), x + Math.round(sway * 2), y)
      else plus(ctx, x + Math.round(sway * 2), y, '#d8f0ff', '#ffffff')
      break
    case 'heart':
      blitCentered(ctx, pick(ART.hearts(), seed), x + Math.round(sway * 1.5), y)
      break
    case 'star':
      if (Math.floor((P.age[i]! + seed) * 12) % 4 !== 0) blitCentered(ctx, pick(ART.stars(), seed), x, y)
      break
    case 'confetti': {
      ctx.fillStyle = pick(CONFETTI, seed)
      const flip = Math.floor(P.age[i]! * 12 + seed * 4) % 2
      ctx.fillRect(x + Math.round(sway * 2), y, flip ? 2 : 1, flip ? 1 : 2)
      break
    }
    case 'coin':
      blitCentered(ctx, ART.coin(), x, y)
      break
    case 'smoke': {
      // A round puff that swells and greys, its top lit.
      const r = 2 + Math.round(k * 3)
      ctx.globalAlpha *= 0.75
      blitEllipse(ctx, r, r - 1, k < 0.5 ? '#d8d0c8' : '#a8a098', x, y)
      blitEllipse(ctx, Math.max(1, r - 2), Math.max(1, r - 3), '#f0ece8', x - 1, y - 1)
      break
    }
    case 'note':
      blitCentered(ctx, pick(ART.notes(), seed), x + Math.round(sway * 2), y)
      break
    case 'zee':
      blitCentered(ctx, ART.zee(), x + Math.round(sway * 2), y)
      break
    case 'balloon':
      blitCentered(ctx, pick(ART.balloons(), seed), x + Math.round(sway * 2), y)
      break
    case 'drop':
      ctx.fillStyle = '#6890f0'
      ctx.fillRect(x, y, 1, 2)
      ctx.fillStyle = '#d8f0ff'
      ctx.fillRect(x, y, 1, 1)
      break
    case 'cane':
      // It tumbles: its hook to one side, then the other.
      blitCentered(ctx, ART.canes()[Math.floor(P.age[i]! * 5 + seed * 2) % 2]!, x + Math.round(sway), y)
      break
    case 'mint':
      blitCentered(ctx, ART.mint(), x + Math.round(sway), y)
      break
    case 'gift': {
      // Dropped, it hops twice on the spot, lower each time, then sits.
      const hop = Math.round(Math.abs(Math.sin(P.age[i]! * 9)) * 6 * Math.max(0, 1 - k * 2.2))
      blitCentered(ctx, pick(ART.gifts(), seed), x, y - 2 - hop)
      break
    }
    case 'bulb': {
      // A light on the string: every other one lit, turn about, twice a second; a lit one glows a pixel around.
      const n = Math.floor(seed * 100)
      const [lit, dark] = BULBS[n % BULBS.length]!
      const on = (Math.floor(t * 2) + n) % 2 === 0
      ctx.fillStyle = '#1c5a2c'
      ctx.fillRect(x, y - 2, 1, 1)
      if (on) {
        const alpha = ctx.globalAlpha
        ctx.globalAlpha = alpha * 0.4
        ctx.fillStyle = lit
        ctx.fillRect(x - 2, y, 5, 1)
        ctx.fillRect(x, y - 2, 1, 5)
        ctx.globalAlpha = alpha
      }
      ctx.fillStyle = on ? lit : dark
      ctx.fillRect(x - 1, y - 1, 3, 2)
      ctx.fillRect(x, y + 1, 1, 1)
      if (on) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x - 1, y - 1, 1, 1)
      }
      break
    }
    case 'wire':
      ctx.fillStyle = '#1c5a2c'
      ctx.fillRect(x, y - 2, 2, 1)
      break
    case 'present':
      blitCentered(ctx, pick(ART.presents(), seed), x, y)
      break
    case 'streamer': {
      // A curl of ribbon, twisting as it falls.
      ctx.fillStyle = pick(YULE, seed)
      const flip = Math.floor(P.age[i]! * 10 + seed * 4) % 2
      ctx.fillRect(x + flip, y, 1, 1)
      ctx.fillRect(x + 1 - flip, y + 1, 1, 1)
      ctx.fillRect(x + flip, y + 2, 1, 1)
      break
    }
    case 'gust':
      // Snow on the wind: a flake now and then among the streaks.
      if (seed > 0.8) blitCentered(ctx, ART.flake(), x, y)
      else {
        ctx.fillStyle = seed > 0.4 ? '#ffffff' : '#d8f0ff'
        ctx.fillRect(x, y, seed > 0.2 ? 3 : 2, 1)
      }
      break
    case 'bell':
      blitCentered(ctx, ART.bells()[Math.floor(P.age[i]! * 6) % 2]!, x + Math.round(sway * 2), y)
      break
  }
}

/* ---------------- Bursts: the spawn, KO and goal effects ---------------- */

/** A one-shot effect playing at (x, y) for `life` seconds; `team` colors the ones that wear it. */
type Burst = { kind: BurstKind; x: number; y: number; age: number; life: number; seed: number; team: number; on: boolean }

/** How long each one-shot effect plays, in seconds. */
export const BURST_LIFE: Record<BurstKind, number> = {
  beam: 1.1,
  leaves: 1.2,
  splash: 1,
  thunder: 1,
  pokeball: 1.5,
  stars: 1.5,
  puff: 0.9,
  ghost: 1.7,
  lightning: 0.8,
  supernova: 1.6,
  confetti: 2,
  coins: 1.7,
  balloons: 2.6,
  hearts: 1.6,
  rainbow: 2.4,
  giftBox: 1.7,
  chimney: 2.2,
  gifts: 1.6,
  blizzard: 2.4,
  yuleFireworks: 2.8,
}

/** The particles a burst throws as it starts. */
const BURST_PARTICLES: Record<BurstKind, (x: number, y: number) => void> = {
  beam: (x, y) => {
    for (let i = 0; i < 10; i++) emit('glint', x + (Math.random() - 0.5) * 16, y - Math.random() * 6, 0, -40 - Math.random() * 50, 0.8)
  },
  leaves: (x, y) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU
      emit('leaf', x + Math.cos(a) * 6, y + Math.sin(a) * 3, Math.cos(a + 1.2) * 70, Math.sin(a + 1.2) * 40 - 20, 1)
    }
  },
  splash: (x, y) => {
    for (let i = 0; i < 18; i++) {
      const a = Math.PI + (i / 17) * Math.PI
      emit('drop', x, y - 2, Math.cos(a) * (40 + Math.random() * 40), Math.sin(a) * (60 + Math.random() * 60), 0.7)
    }
  },
  thunder: (x, y) => ringOut('spark', 14, x, y, 60, 0.5, 20),
  pokeball: (x, y) => {
    ringOut('star', 10, x, y - 10, 70, 0.9, 10)
    ringOut('glint', 12, x, y - 10, 50, 0.8, 20)
  },
  stars: () => {},
  puff: (x, y) => ringOut('smoke', 9, x, y - 6, 30, 0.8),
  ghost: (x, y) => ringOut('smoke', 5, x, y - 4, 22, 0.6),
  lightning: (x, y) => ringOut('spark', 16, x, y - 8, 80, 0.5),
  supernova: (x, y) => {
    ringOut('glint', 24, x, y - 10, 120, 0.9)
    ringOut('star', 8, x, y - 10, 60, 1.1)
  },
  confetti: (x, y) => {
    for (let i = 0; i < 40; i++) emit('confetti', x + (Math.random() - 0.5) * 20, y - 6, (Math.random() - 0.5) * 140, -90 - Math.random() * 90, 1.6 + Math.random() * 0.5)
  },
  coins: (x, y) => {
    for (let i = 0; i < 16; i++) emit('coin', x + (Math.random() - 0.5) * 12, y - 6, (Math.random() - 0.5) * 110, -120 - Math.random() * 80, 1.2 + Math.random() * 0.4)
    ringOut('glint', 10, x, y - 8, 50, 0.7, 20)
  },
  balloons: (x, y) => {
    for (let i = 0; i < 7; i++) emit('balloon', x + (i - 3) * 7 + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 6, (Math.random() - 0.5) * 10, -20 - Math.random() * 20, 2.4 + Math.random() * 0.4, -1, 1, i / 7)
  },
  hearts: (x, y) => {
    ringOut('heart', 14, x, y - 10, 70, 1.2, 20)
    for (let i = 0; i < 6; i++) emit('heart', x + (Math.random() - 0.5) * 24, y - Math.random() * 8, 0, -30 - Math.random() * 20, 1.5)
  },
  rainbow: (x, y) => {
    ringOut('star', 10, x, y - 20, 50, 1.6, 10)
    for (let i = 0; i < 16; i++) emit('glint', x - 30 + i * 4, y - 6, rnd(10), -30 - Math.random() * 30, 1.4)
  },
  // The box, the chimney and the fireworks are drawn as they play (`drawBurstAir`): what they throw comes mid-way, not as they start.
  giftBox: () => {},
  chimney: () => {},
  gifts: (x, y) => {
    for (let i = 0; i < 12; i++) emit('present', x + rnd(10), y - 8, rnd(150), -110 - Math.random() * 90, 1.1 + Math.random() * 0.4)
    for (let i = 0; i < 16; i++) emit('streamer', x + rnd(14), y - 8, rnd(120), -70 - Math.random() * 80, 1.2 + Math.random() * 0.4)
    ringOut('star', 6, x, y - 8, 60, 0.9, 16)
  },
  blizzard: (x, y) => {
    // Snow on a gust from the left: thrown from farther and farther back, so it keeps coming.
    for (let i = 0; i < 40; i++) emit('gust', x - 20 - Math.random() * 90, y - 40 + Math.random() * 46, 120 + Math.random() * 90, 6 + Math.random() * 22, 1.1 + Math.random() * 1.1)
    for (let i = 0; i < 8; i++) emit('snow', x + rnd(60), y - 30 - Math.random() * 20, 20 + Math.random() * 20, 10, 1.6 + Math.random() * 0.6)
  },
  yuleFireworks: () => {},
}

const startBurst = (kind: BurstKind, x: number, y: number, team: number) => {
  let slot = P.bursts.find((b) => !b.on)
  if (!slot) slot = P.bursts.reduce((a, b) => (b.age / b.life > a.age / a.life ? b : a))
  Object.assign(slot, { kind, x, y, age: 0, life: BURST_LIFE[kind], seed: Math.floor(Math.random() * 1000), team, on: true })
  BURST_PARTICLES[kind](x, y)
}

/** A bolt from far above down to (x, y), jagged by `seed`, re-rolled a few times a second so it crackles. */
const bolt = (ctx: Ctx, x: number, y: number, height: number, seed: number, t: number, edge: string, core: string) => {
  const steps = Math.max(3, Math.round(height / 9))
  let px = x + (hash2(seed, 0, Math.floor(t * 18)) - 0.5) * 18
  let py = y - height
  for (let i = 1; i <= steps; i++) {
    const k = i / steps
    const qx = i === steps ? x : x + (hash2(seed, i, Math.floor(t * 18)) - 0.5) * 18 * (1 - k * 0.5)
    const qy = y - height * (1 - k)
    const n = Math.max(1, Math.round(Math.max(Math.abs(qx - px), Math.abs(qy - py))))
    for (let s = 0; s < n; s++) {
      const bx = Math.round(px + ((qx - px) * s) / n)
      const by = Math.round(py + ((qy - py) * s) / n)
      ctx.fillStyle = edge
      ctx.fillRect(bx - 1, by, 3, 1)
      ctx.fillStyle = core
      ctx.fillRect(bx, by, 1, 1)
    }
    px = qx
    py = qy
  }
}

/** The part of a burst on the floor, under the Pokémon: rings and marks. */
const drawBurstGround = (ctx: Ctx, b: Burst) => {
  const k = b.age / b.life
  const x = Math.round(b.x)
  const y = Math.round(b.y)
  ctx.globalAlpha = 1 - k
  switch (b.kind) {
    case 'beam':
      blitRing(ctx, 6 + k * 14, 1, '#fff8c0', x, y)
      break
    case 'leaves':
      blitRing(ctx, 8 + k * 16, 1, '#88d850', x, y)
      break
    case 'splash':
      blitRing(ctx, 6 + k * 20, 1, '#a8d8f8', x, y)
      if (k > 0.25) blitRing(ctx, (k - 0.25) * 20, 1, '#6890f0', x, y)
      break
    case 'thunder':
    case 'lightning':
      ctx.globalAlpha = Math.max(0, 0.7 - k)
      blitRing(ctx, 5 + k * 6, 2, '#403018', x, y)
      break
    case 'pokeball':
      blitRing(ctx, 8 + k * 22, 2, '#e83030', x, y)
      blitRing(ctx, 4 + k * 18, 1, '#ffffff', x, y)
      break
    case 'supernova':
      blitRing(ctx, 6 + k * 34, 2, '#f8d030', x, y)
      blitRing(ctx, k * 26, 1, '#f070c0', x, y)
      break
    case 'rainbow':
    case 'confetti':
    case 'coins':
    case 'hearts':
    case 'yuleFireworks':
      blitRing(ctx, 10 + k * 16, 1, TEAM_COLORS[b.team] ?? '#ffffff', x, y)
      break
    case 'giftBox':
      // A gold ring as the box bursts open.
      if (k > GIFT_BOX.open) {
        const open = (k - GIFT_BOX.open) / (1 - GIFT_BOX.open)
        ctx.globalAlpha = 1 - open
        blitRing(ctx, 8 + open * 20, 1, '#f8d030', x, y)
      }
      break
    case 'gifts':
      blitRing(ctx, 6 + k * 24, 2, '#f04848', x, y)
      blitRing(ctx, 2 + k * 18, 1, '#58d868', x, y)
      break
    case 'blizzard':
      // Frost spreading over the goal.
      blitRing(ctx, 8 + k * 24, 2, '#ffffff', x, y)
      if (k > 0.2) blitRing(ctx, (k - 0.2) * 26, 1, '#a8d8f8', x, y)
      break
    default:
      break
  }
  ctx.globalAlpha = 1
}

/** When the gift box's parts play, in shares of its life: it lands by `land`, shakes until `open`, then bursts open. */
const GIFT_BOX = { land: 0.2, open: 0.46 } as const

/** When the chimney's parts play, in shares of its life: risen by `up`, the fall down it ends at `in`, soot until `soot`, sunk by the end. */
const CHIMNEY = { up: 0.14, in: 0.4, soot: 0.62 } as const

/** The Christmas fireworks' shells: when each bursts (a share of the effect's life), where from the goal, its color, and the last one's shape. */
const SHELLS = [
  { at: 0.06, dx: -22, dy: -44, color: '#f04848', core: '#ffd0c8' },
  { at: 0.3, dx: 24, dy: -52, color: '#f8d030', core: '#ffffff' },
  { at: 0.54, dx: 0, dy: -60, color: '#58d868', core: '#f8d030' },
] as const

/** The last shell opens into a fir tree: its sparks' places, in units of the shell's reach, top to bottom (the star first). */
const TREE_SPARKS: readonly (readonly [number, number])[] = [
  [0, -1],
  [-0.2, -0.62], [0.2, -0.62],
  [-0.42, -0.22], [0, -0.3], [0.42, -0.22],
  [-0.64, 0.2], [-0.22, 0.14], [0.22, 0.14], [0.64, 0.2],
  [-0.86, 0.62], [-0.44, 0.56], [0, 0.5], [0.44, 0.56], [0.86, 0.62],
  [0, 0.86],
]

/** A shell of the Christmas fireworks `k` of the effect's life in: its streak up, then its sparks spreading and falling as they fade. */
const drawShell = (ctx: Ctx, shell: (typeof SHELLS)[number], tree: boolean, x: number, y: number, k: number, seed: number) => {
  const rise = 0.07
  const since = k - shell.at
  if (since < -rise || since > 0.42) return
  const sx = x + shell.dx
  const sy = y + shell.dy
  if (since < 0) {
    // The streak up from the goal.
    const up = 1 + since / rise
    ctx.globalAlpha = 1
    ctx.fillStyle = shell.core
    ctx.fillRect(Math.round(x + shell.dx * up), Math.round(y - 6 + (shell.dy + 6) * up), 1, 4)
    return
  }
  const p = since / 0.42
  const reach = (tree ? 26 : 24) * (1 - (1 - p) * (1 - p) * (1 - p))
  const sag = p * p * 9
  ctx.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1
  if (tree) {
    TREE_SPARKS.forEach(([tx, ty], i) => {
      const px = Math.round(sx + tx * reach)
      const py = Math.round(sy + ty * reach + sag)
      // Its star on top in gold, its trunk under it, lights among the green.
      if (i === 0) plus(ctx, px, py, '#f8d030', '#ffffff')
      else plus(ctx, px, py, i === TREE_SPARKS.length - 1 ? '#c07838' : i % 4 === 1 ? '#f04848' : shell.color, i % 4 === 1 ? '#ffd0c8' : '#d8ffd0')
    })
    return
  }
  const sparks = detail.lean ? 9 : 18
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks) * TAU + hash2(seed, i, 7) * 0.3
    const far = reach * (i % 2 === 0 ? 1 : 0.62)
    const px = Math.round(sx + Math.cos(a) * far)
    const py = Math.round(sy + Math.sin(a) * far + sag)
    if (p < 0.5) plus(ctx, px, py, shell.color, shell.core)
    else {
      ctx.fillStyle = Math.floor(p * 20 + i) % 2 === 0 ? shell.color : shell.core
      ctx.fillRect(px, py, 1, 1)
    }
  }
}

/** The part of a burst in the air, over the Pokémon. */
const drawBurstAir = (ctx: Ctx, b: Burst, t: number) => {
  const k = b.age / b.life
  const x = Math.round(b.x)
  const y = Math.round(b.y)
  switch (b.kind) {
    case 'beam': {
      // A pillar of light, narrowing as it fades.
      const w = Math.max(1, Math.round(10 * (1 - k)))
      ctx.globalAlpha = 0.75 * (1 - k)
      ctx.fillStyle = '#fff8c0'
      ctx.fillRect(x - w, y - 90, w * 2, 90)
      ctx.globalAlpha = 1 - k
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x - Math.max(1, w >> 1), y - 90, Math.max(1, w >> 1) * 2, 90)
      break
    }
    case 'thunder':
    case 'lightning':
      if (k < 0.35) {
        ctx.globalAlpha = 1
        bolt(ctx, x, y - (b.kind === 'lightning' ? 8 : 0), 110, b.seed, t, '#f8d030', '#ffffff')
      } else if (k < 0.5) {
        ctx.globalAlpha = 0.5
        bolt(ctx, x, y, 110, b.seed, t, '#f8b830', '#fff8c0')
      }
      break
    case 'pokeball': {
      // Drops in, bounces, then pops open.
      const ball = ART.ball()
      const fall = Math.min(1, k / 0.3)
      const drop = Math.round((1 - fall * fall) * 50)
      const bounce = k > 0.3 && k < 0.45 ? Math.round(Math.sin(((k - 0.3) / 0.15) * Math.PI) * 4) : 0
      const open = k > 0.5 ? Math.min(1, (k - 0.5) / 0.15) : 0
      ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1
      blitCentered(ctx, ball.bottom, x, y - 7 - drop - bounce)
      blitCentered(ctx, ball.top, x - Math.round(open * 3), y - 7 - drop - bounce - Math.round(open * 6))
      if (open > 0 && open < 1) {
        ctx.globalAlpha = 1 - open
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x - 10, y - 14, 20, 8)
      }
      break
    }
    case 'stars': {
      // Dizzy stars circling over the fallen Pokémon.
      const stars = ART.stars()
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1
      for (let i = 0; i < 5; i++) {
        const a = t * 6 + (i / 5) * TAU
        blitCentered(ctx, stars[i % stars.length]!, x + Math.round(Math.cos(a) * 11), y - 24 + Math.round(Math.sin(a) * 4))
      }
      break
    }
    case 'ghost': {
      ctx.globalAlpha = (k > 0.6 ? (1 - k) / 0.4 : 1) * 0.9
      blitCentered(ctx, ART.ghost(), x + Math.round(Math.sin(k * 10) * 4), y - 14 - Math.round(k * 30))
      break
    }
    case 'supernova':
      if (k < 0.25) {
        ctx.globalAlpha = 1 - k / 0.25
        ctx.fillStyle = '#ffffff'
        const r = Math.round(4 + k * 40)
        ctx.fillRect(x - r, y - 10 - 2, r * 2, 4)
        ctx.fillRect(x - 2, y - 10 - r, 4, r * 2)
      }
      break
    case 'rainbow': {
      const arch = ART.rainbow()
      const grow = Math.min(1, k / 0.35)
      const w = Math.max(1, Math.round(arch.width * grow))
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 0.9
      ctx.drawImage(arch, 0, 0, w, arch.height, x - (arch.width >> 1), y - 34, w, arch.height)
      break
    }
    case 'giftBox': {
      // A wrapped box drops over the Pokémon, shakes, and bursts open: the lid flies off, the box falls away and ribbons fly.
      const { lid, body } = ART.giftBox()
      const fall = Math.min(1, k / GIFT_BOX.land)
      const drop = Math.round((1 - fall * fall) * 54)
      const squash = k > GIFT_BOX.land && k < GIFT_BOX.land + 0.06 ? 2 : 0
      const shake = k > GIFT_BOX.land + 0.06 && k < GIFT_BOX.open ? (Math.floor(t * 24) % 2 === 0 ? -1 : 1) : 0
      const open = k > GIFT_BOX.open ? (k - GIFT_BOX.open) / (1 - GIFT_BOX.open) : 0
      const base = y + 3 - drop
      if (open < 0.5) {
        // The box sinks flat as it opens.
        const h = Math.max(1, Math.round((body.height - squash) * (1 - open * 2)))
        ctx.globalAlpha = 1 - open * 2
        ctx.drawImage(body, 0, 0, body.width, body.height, x - 11 + shake, base - h, body.width, h)
      }
      if (open < 1) {
        const up = 1 - (1 - open) * (1 - open)
        ctx.globalAlpha = open > 0.5 ? (1 - open) * 2 : 1
        ctx.drawImage(lid, x - 12 + shake + Math.round(up * 14), base - body.height + squash - 9 - Math.round(up * 40))
      }
      if (open > 0) {
        const ribbons = detail.lean ? 8 : 16
        ctx.globalAlpha = open > 0.6 ? (1 - open) / 0.4 : 1
        for (let i = 0; i < ribbons; i++) {
          const a = (i / ribbons) * TAU + hash2(b.seed, i, 3)
          const far = (16 + hash2(b.seed, i, 5) * 18) * (1 - (1 - open) * (1 - open))
          const px = Math.round(x + Math.cos(a) * far)
          const py = Math.round(y - 10 + Math.sin(a) * far * 0.7 - open * 14 + open * open * 26)
          ctx.fillStyle = YULE[i % YULE.length]!
          const flip = Math.floor(t * 12 + i) % 2
          ctx.fillRect(px, py, flip ? 2 : 1, flip ? 1 : 2)
        }
        if (open < 0.25) {
          // The flash as it opens.
          ctx.globalAlpha = 1 - open * 4
          ctx.fillStyle = '#ffffff'
          const r = Math.round(4 + open * 60)
          ctx.fillRect(x - r, y - 10, r * 2, 2)
          ctx.fillRect(x - 1, y - 9 - r, 2, r * 2)
        }
      }
      break
    }
    case 'chimney': {
      // A chimney rises where the Pokémon lands, something drops down it in a streak of light, soot puffs out of
      // its top and it sinks back, leaving the Pokémon where it stood.
      const stack = ART.chimney()
      const up = k < CHIMNEY.up ? k / CHIMNEY.up : k > CHIMNEY.soot ? Math.max(0, 1 - (k - CHIMNEY.soot) / (1 - CHIMNEY.soot - 0.08)) : 1
      const shown = Math.round(stack.height * up)
      const shake = k > CHIMNEY.in && k < CHIMNEY.in + 0.08 ? (Math.floor(t * 24) % 2 === 0 ? -1 : 1) : 0
      const topY = y + 3 - shown
      ctx.globalAlpha = 1
      if (shown > 0) ctx.drawImage(stack, 0, 0, stack.width, shown, x - 10 + shake, topY, stack.width, shown)
      if (k > CHIMNEY.up && k < CHIMNEY.in) {
        // The way down: a streak of gold from the sky into the chimney's mouth.
        const p = (k - CHIMNEY.up) / (CHIMNEY.in - CHIMNEY.up)
        const head = y - 110 + (110 - stack.height + 4) * p * p
        ctx.fillStyle = '#fff4b0'
        ctx.fillRect(x - 1, Math.round(head) - 12, 2, 12)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x - 1, Math.round(head) - 3, 2, 4)
        for (let i = 0; i < 4; i++) plus(ctx, x + Math.round((hash2(b.seed, i, Math.floor(t * 14)) - 0.5) * 10), Math.round(head) - 6 - i * 7, '#f8d030', '#ffffff')
      }
      if (k > CHIMNEY.in) {
        // Soot, then snow shaken off the rim.
        const p = Math.min(1, (k - CHIMNEY.in) / 0.4)
        const puffs = detail.lean ? 3 : 6
        for (let i = 0; i < puffs; i++) {
          const a = hash2(b.seed, i, 11) * TAU
          const r = 2 + Math.round(p * 4)
          ctx.globalAlpha = (1 - p) * 0.85
          blitEllipse(ctx, r, r - 1, i % 2 === 0 ? '#585060' : '#787080', Math.round(x + Math.cos(a) * p * 12), Math.round(y - stack.height + 2 - p * 18 - hash2(b.seed, i, 13) * 8))
        }
        ctx.globalAlpha = 1 - p
        ctx.fillStyle = '#ffffff'
        for (let i = 0; i < 8; i++) ctx.fillRect(Math.round(x - 12 + hash2(b.seed, i, 17) * 24), Math.round(y - stack.height + 4 + p * (16 + hash2(b.seed, i, 19) * 18)), 1, 1)
      }
      break
    }
    case 'gifts':
      // The flash the presents fly out of.
      if (k < 0.2) {
        ctx.globalAlpha = 1 - k / 0.2
        ctx.fillStyle = '#ffffff'
        const r = Math.round(3 + k * 50)
        ctx.fillRect(x - r, y - 9, r * 2, 2)
        ctx.fillRect(x - 1, y - 8 - r, 2, r * 2)
      }
      break
    case 'blizzard': {
      // The wind itself: streaks sweeping across, one after another.
      const gusts = detail.lean ? 2 : 4
      for (let j = 0; j < gusts; j++) {
        const p = k * 1.7 - j * 0.24
        if (p <= 0 || p >= 1) continue
        const head = x - 56 + p * 112
        for (let i = 0; i < 16; i++) {
          const px = head - i * 2
          ctx.globalAlpha = (1 - i / 16) * (p > 0.8 ? (1 - p) / 0.2 : 1) * 0.9
          ctx.fillStyle = i < 4 ? '#ffffff' : '#c8e4fc'
          ctx.fillRect(Math.round(px), Math.round(y - 8 - j * 10 + Math.sin(px * 0.07 + j * 2) * 5), 2, 1)
        }
      }
      break
    }
    case 'yuleFireworks':
      SHELLS.forEach((shell, i) => drawShell(ctx, shell, i === SHELLS.length - 1, x, y, k, b.seed + i))
      break
    default:
      break
  }
  ctx.globalAlpha = 1
}

/* ---------------- Trails and flourishes ---------------- */

/**
 * Seconds between two of a trail's particles while its Pokémon walks (more
 * drawing lean, `stepTrail`), and how they leave (`n`: how many it has thrown); `gap`: px walked between two
 * instead (a ribbon that must stay whole at any speed).
 */
const TRAILS: Record<TrailKind, { every: number; gap?: number; emit: (x: number, y: number, owner: number, n: number) => void }> = {
  spark: {
    every: 0.03,
    emit: (x, y, o) => {
      emit('spark', x + rnd(10), y - 1 - Math.random() * 8, rnd(16), -8, 0.55, o, 0)
      emit('spark', x + rnd(6), y - Math.random() * 3, rnd(10), -4, 0.35, o, 0)
    },
  },
  petal: { every: 0.055, emit: (x, y, o) => emit('petal', x + rnd(12), y - 4 - Math.random() * 10, rnd(14), -10, 1.1, o, 0) },
  bubble: { every: 0.06, emit: (x, y, o) => emit('bubble', x + rnd(12), y - 2 - Math.random() * 6, rnd(8), -12, 1, o, 0) },
  ember: {
    every: 0.035,
    emit: (x, y, o) => {
      emit('ember', x + rnd(10), y - 1 - Math.random() * 4, rnd(10), -14, 0.75, o, 0)
      emit('spark', x + rnd(6), y - Math.random() * 2, rnd(8), -6, 0.3, o, 0)
    },
  },
  snow: { every: 0.055, emit: (x, y, o) => emit('snow', x + rnd(14), y - 8 - Math.random() * 12, rnd(8), 0, 1.2, o, 0) },
  heart: { every: 0.085, emit: (x, y, o) => emit('heart', x + rnd(12), y - 2 - Math.random() * 8, rnd(8), -12, 1.1, o, 0) },
  star: {
    every: 0.045,
    emit: (x, y, o, n) => (n % 3 === 0 ? emit('star', x + rnd(14), y - 2 - Math.random() * 12, 0, -5, 1, o, 0) : emit('glint', x + rnd(12), y - 1 - Math.random() * 8, 0, -8, 0.6, o, 0, 0.6 + Math.random() * 0.25)),
  },
  rainbow: { every: 0.02, gap: 2, emit: (x, y, o) => emit('rainbow', x, y - 2, 0, 0, 0.6, o, 0) },
  // Canes and peppermints, turn about, tossed up behind it.
  candy: { every: 0.075, emit: (x, y, o, n) => emit(n % 3 === 0 ? 'mint' : 'cane', x + rnd(12), y - 4 - Math.random() * 6, rnd(16), -22, 1.1, o, 0) },
  // Presents dropped behind it, each hopping where it lands, with a glint now and then.
  gift: {
    every: 0.13,
    emit: (x, y, o, n) => {
      emit('gift', x + rnd(12), y - 1 + rnd(4), 0, 0, 1.3, o, 0)
      if (n % 2 === 0) emit('glint', x + rnd(12), y - 6 - Math.random() * 6, 0, -10, 0.6, o, 0, 0.2 + Math.random() * 0.1)
    },
  },
  // A string of lights laid behind it: a light every 6 px walked, the wire between them (the seed tells each light its place on the string).
  lights: { every: 0.03, gap: 3, emit: (x, y, o, n) => (n % 2 === 0 ? emit('bulb', x, y - 1, 0, 0, 1.5, o, 0, ((n / 2) % 100) / 100 + 0.005) : emit('wire', x, y - 1, 0, 0, 1.5, o, 0)) },
}

const rnd = (spread: number) => (Math.random() - 0.5) * spread

/** Where one walker's trail is: seconds to its next particle, particles thrown, and where a ribbon last dropped one (`on`: while walking). */
type TrailState = { wait: number; n: number; x: number; y: number; on: boolean }
const trailState = (): TrailState => ({ wait: 0, n: 0, x: 0, y: 0, on: false })

/**
 * Steps a walker's trail `dt` seconds, at (x, y) now: while it walks, its
 * particles drop `sparse` times as far apart as the trail's own (2 drawing
 * lean); standing, nothing. The match, the shop's previews and the Realm all
 * step their trails here, into the pool `within` names.
 */
const stepTrail = (s: TrailState, kind: TrailKind | undefined, x: number, y: number, moving: boolean, dt: number, owner: number, sparse: number) => {
  const rule = kind && TRAILS[kind]
  if (!rule || !moving) {
    s.on = false
    return
  }
  if (rule.gap) {
    // A ribbon: a particle every `gap` px walked since the last one, at most a few a frame.
    if (!s.on) Object.assign(s, { x, y, on: true })
    const d = Math.hypot(x - s.x, y - s.y)
    const n = Math.min(8, Math.floor(d / (rule.gap * sparse)))
    for (let i = 1; i <= n; i++) rule.emit(s.x + ((x - s.x) * i) / n, s.y + ((y - s.y) * i) / n, owner, ++s.n)
    if (n > 0 || d > 40) Object.assign(s, { x, y })
  } else if ((s.wait -= dt) <= 0) {
    s.wait = rule.every * sparse
    rule.emit(x, y, owner, ++s.n)
  }
}

/** What an emote's flourish throws while it plays, `every` seconds (none: `aura` is drawn, not thrown). */
const FLOURISHES: Record<Flourish, { every: number; emit: (x: number, head: number, owner: number, n: number) => void }> = {
  confetti: { every: 0.06, emit: (x, head, o) => emit('confetti', x + rnd(30), head - 10, rnd(30), 10, 1, o) },
  sparkles: {
    every: 0.07,
    emit: (x, head, o, n) => {
      const a = n * 0.9
      emit('glint', x + Math.cos(a) * 14, head + 8 + Math.sin(a) * 6, 0, -14, 0.6, o)
    },
  },
  zz: { every: 0.55, emit: (x, head, o) => emit('zee', x + 6, head, 8, -10, 1.4, o) },
  aura: { every: 0.05, emit: (x, head, o) => emit('spark', x + rnd(18), head + 14 + Math.random() * 10, 0, -50, 0.4, o) },
  notes: { every: 0.24, emit: (x, head, o) => emit('note', x + rnd(20), head, rnd(14), -18, 1.3, o) },
  fireworks: {
    every: 0.45,
    emit: (x, head, o) => {
      const fx = x + rnd(40)
      const fy = head - 16 - Math.random() * 14
      const seed = Math.random()
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU
        emit('glint', fx, fy, Math.cos(a) * 64, Math.sin(a) * 64, 0.8, o, 1, seed)
      }
      emit('star', fx, fy, 0, 0, 0.5, o, 1, seed)
    },
  },
  // A bell rings over its head, and the sound rings out in glints of gold.
  bells: {
    every: 0.42,
    emit: (x, head, o, n) => {
      const bx = x + (n % 2 === 0 ? -9 : 9)
      emit('bell', bx, head - 4, rnd(6), -8, 1.2, o)
      for (let i = 0; i < 3; i++) emit('glint', bx + rnd(10), head - 2 + rnd(6), rnd(40), -10 + rnd(20), 0.5, o, 1, 0.2 + Math.random() * 0.1)
    },
  },
}

/* ---------------- Emote sheets ---------------- */

type EmoteMeta = { frameWidth: number; frameHeight: number; durations: number[] }
const EMOTES = emoteManifest as Record<string, Partial<Record<EmoteAnim, EmoteMeta>>>

/** The first of an emote's animations a species has, or null (it plays the flourish alone). */
export const emoteAnimOf = (dex: number, anims: readonly EmoteAnim[]): EmoteAnim | null => {
  const has = EMOTES[String(dex)]
  return anims.find((a) => has?.[a] !== undefined) ?? null
}

const emoteUrl = (dex: number, anim: EmoteAnim) => assetUrl(`pokemon/${dex}/emote/${anim}.png`)

/** Emote sheets by `dex:anim`: loaded, on their way (null) or failed (false). Freed when the match ends. */
const sheets = new Map<string, Sheet | null | false>()

/** Bumped by every `resetArenaFx`: a load asked before it lands into nothing (its sheet is freed), however soon the same sheet is asked again. */
let sheetsGen = 0

/** The emote sheet of `dex`, loading it the first time it's asked for; null until it lands. */
const emoteSheet = (dex: number, anim: EmoteAnim): Sheet | null => {
  const key = `${dex}:${anim}`
  const got = sheets.get(key)
  if (got !== undefined) return got || null
  const meta = EMOTES[String(dex)]?.[anim]
  if (!meta) {
    sheets.set(key, false)
    return null
  }
  sheets.set(key, null)
  const gen = sheetsGen
  loadSheet(emoteUrl(dex, anim), meta).then(
    (sheet) => (gen === sheetsGen && sheets.get(key) === null ? sheets.set(key, sheet) : freeSheet(sheet)),
    () => gen === sheetsGen && sheets.set(key, false),
  )
  return null
}

/* ---------------- The game's state ---------------- */

/**
 * The game the effects belong to (`matchOf`: the shell's key for it, else
 * its state object), and what they hold for it.
 */
let match: string | VersusState | Game | null = null

/**
 * What names `g`'s game: the shell's room and run (`setLooksGame`), which a
 * snapshot heal or a rejoin keeps; else the match's state, or the run's (a
 * new game is a new one).
 */
const matchOf = (g: Game): string | VersusState | Game => looksGameKey() ?? g.versus ?? g

let last = -1
/** Each seat's trail. */
const trails: TrailState[] = []
const flourishIn: number[] = []
const flourishN: number[] = []
/** Each seat's emote cut short by moving (its `at`). */
const cut: number[] = []

/** Lets go of a game's effects: its particles, bursts and emote sheets. */
export const resetArenaFx = () => {
  match = null
  last = -1
  clearPool(matchPool)
  trails.length = flourishIn.length = flourishN.length = cut.length = readied.length = 0
  for (const sheet of sheets.values()) if (sheet) freeSheet(sheet)
  sheets.clear()
  sheetsGen++
}

const headOf = (p: Player) => p.y - bodyOf(formAt(p.starter, p.branch, p.stage).dex).bodyH

/** The emote `p` plays now (the latest the match kept, not cut short), with its entry; null when none. */
const playing = (g: Game, p: Player) => {
  const s = g.versus
  if (!s) return null
  for (let i = s.emotes.length - 1; i >= 0; i--) {
    const e = s.emotes[i]!
    if (e.slot !== p.slot) continue
    if (g.now - e.at >= VERSUS.emote.keep || cut[p.slot] === e.at) return null
    const def = effectIn('emote', shownLook(g, p.slot).emote)
    return def ? { at: e.at, def } : null
  }
  return null
}

/**
 * What `p`'s sprite plays now in a match: their emote's sheet (facing the
 * camera), its clock and whether it loops, or null to draw them as usual. Read by `drawPlayer`;
 * a sheet still loading draws the usual sprite under the flourish.
 */
export const arenaEmote = (g: Game, p: Player): { sheet: Sheet; seconds: number; loop: boolean } | null => {
  const e = p.versus ? playing(g, p) : null
  return e ? emoteFrame(formAt(p.starter, p.branch, p.stage).dex, e.def, g.now - e.at) : null
}

/** What `dex` plays `seconds` into emote `def`: the sheet (loading it the first time), its clock and whether it loops; null while it loads. */
const emoteFrame = (dex: number, def: EffectOf<'emote'>, seconds: number): { sheet: Sheet; seconds: number; loop: boolean } | null => {
  if (!def.sequence) {
    const anim = emoteAnimOf(dex, def.anims)
    const sheet = anim && emoteSheet(dex, anim)
    return sheet ? { sheet, seconds, loop: def.once !== true } : null
  }
  // A sequence: each animation the species has, a loop each, round and round.
  const loops: Sheet[] = []
  for (const anim of def.anims) {
    if (emoteAnimOf(dex, [anim]) === null) continue
    const sheet = emoteSheet(dex, anim)
    if (!sheet) return null
    loops.push(sheet)
  }
  const total = loops.reduce((sum, sheet) => sum + sheet.totalTicks / 60, 0)
  let left = total > 0 ? seconds % total : 0
  for (const sheet of loops) {
    const length = sheet.totalTicks / 60
    if (left < length) return { sheet, seconds: left, loop: true }
    left -= length
  }
  return null
}

/** What `dex` plays `seconds` into the emote cosmetic `id` outside a match (the Poké Realm's `look` emote, `ui/realm.ts`), or null: no such emote, or its sheet still loading. */
export const lookEmoteFrame = (dex: number, id: string | undefined, seconds: number) => {
  const def = effectIn('emote', id)
  return def ? emoteFrame(dex, def, seconds) : null
}

/** Whether `p` and what's theirs show on this screen: in the match, standing, and not hidden from `viewer` in the grass. */
const shows = (viewer: Player, p: Player | undefined): p is Player => !!p && !p.gone && p.hp > 0 && !concealed(viewer, p)

/** Each seat's form and emote whose sheets were asked for ahead. */
const readied: { dex: number; id: string | undefined }[] = []

/** Loads `p`'s emote sheets ahead of its first play, again when the emote or the form changes. */
const readyEmote = (g: Game, p: Player) => {
  const id = shownLook(g, p.slot).emote
  const dex = formAt(p.starter, p.branch, p.stage).dex
  const had = readied[p.slot]
  if (had && had.dex === dex && had.id === id) return
  readied[p.slot] = { dex, id }
  const emote = effectIn('emote', id)
  for (const anim of emote ? (emote.sequence ? emote.anims : [emoteAnimOf(dex, emote.anims)]) : []) if (anim && emoteAnimOf(dex, [anim])) emoteSheet(dex, anim)
}

/** Takes up a new game: its emote sheets and the opening spawn effects. */
const begin = (g: Game) => {
  resetArenaFx()
  match = matchOf(g)
  for (const p of g.players) {
    readyEmote(g, p)
    spawnFx(g, p)
  }
}

const spawnFx = (g: Game, p: Player) => {
  const def = effectIn('spawn', shownLook(g, p.slot).spawn)
  if (def) startBurst(def.burst, p.x, p.y, p.versus?.team ?? 0)
}

/** The goal nearest (x, y): where a score's effect plays. */
const goalNear = (s: VersusState, x: number, y: number) => {
  let best = s.goals[0]
  let d = Infinity
  for (const goal of s.goals) {
    const dd = (goal.x - x) ** 2 + (goal.y - y) ** 2
    if (dd < d) {
      d = dd
      best = goal
    }
  }
  return best
}

/** Hears a match's event (`main.ts`, with the match's sounds): the spawn, KO and goal effects of the seat it belongs to. */
export const arenaFxEvent = (g: Game, e: GameEvent) => {
  const s = g.versus
  if (!s) return
  if (match !== matchOf(g)) begin(g)
  switch (e.kind) {
    case 'versusBack': {
      const p = g.players[e.slot]
      if (p) spawnFx(g, p)
      return
    }
    case 'versusKo': {
      const victim = g.players[e.slot]
      const def = e.by >= 0 ? effectIn('ko', shownLook(g, e.by).ko) : null
      if (victim && def) startBurst(def.burst, victim.x, victim.y, g.players[e.by]?.versus?.team ?? 0)
      return
    }
    case 'versusScore': {
      const p = g.players[e.slot]
      const def = effectIn('goal', shownLook(g, e.slot).goal)
      const goal = p && goalNear(s, p.x, p.y)
      if (def && goal) startBurst(def.burst, goal.x, goal.y, e.team)
      return
    }
    default:
      return
  }
}

/**
 * How much sparser `p`'s trail drops on this screen: drawing lean, half as
 * often, and a run's teammates a quarter (the horde already fills a
 * struggling phone's frame). Never left out: a trail is bought (WAV-165), and
 * the pool keeps a share for trails (`TRAIL_SHARE`).
 */
const sparseness = (g: Game, viewer: Player, p: Player) => (!detail.lean ? 1 : !g.versus && p !== viewer ? 4 : 2)

/**
 * One drawn frame of a game's effects, on the drawing clock `t` (seconds):
 * trails and flourishes throw their particles, particles and bursts age.
 * Called by `render` before it draws; a new game lets go of the last one's.
 */
export const stepArenaFx = (g: Game, t: number) => {
  if (match !== matchOf(g)) begin(g)
  const dt = last < 0 ? 0 : Math.max(0, Math.min(0.1, t - last))
  last = t
  if (dt === 0) return
  const lean = detail.lean ? 2 : 1
  const viewer = localPlayer(g)
  for (const p of g.players) {
    const slot = p.slot
    const look = shownLook(g, slot)
    readyEmote(g, p)
    // An emote stops the moment its Pokémon moves or is hit.
    const e = playing(g, p)
    if (e && (p.moving || p.hurt > 0)) cut[slot] = e.at
    if (!shows(viewer, p)) continue
    stepTrail((trails[slot] ??= trailState()), effectIn('trail', look.trail)?.trail, p.x, p.y, p.moving, dt, slot, sparseness(g, viewer, p))
    const now = e && cut[slot] !== e.at ? e : null
    if (now) {
      const rule = FLOURISHES[now.def.flourish]
      if ((flourishIn[slot] = (flourishIn[slot] ?? 0) - dt) <= 0) {
        flourishIn[slot] = rule.every * lean
        flourishN[slot] = (flourishN[slot] ?? 0) + 1
        rule.emit(p.x, headOf(p), slot, flourishN[slot]!)
      }
    }
  }
  stepParticles(dt)
  ageBursts(dt)
}

/** Whether this screen draws particle `i` now: its owner standing and not hidden from it. */
const particleShows = (g: Game, viewer: Player, i: number, visible: (x: number, y: number, m?: number) => boolean) => {
  const owner = P.owner[i]!
  return visible(P.x[i]!, P.y[i]!, 8) && (owner < 0 || shows(viewer, g.players[owner]))
}

/** Under the Pokémon: the trails' particles, the bursts' rings and an emote's aura. */
export const drawArenaFxGround = (ctx: Ctx, g: Game, t: number, visible: (x: number, y: number, m?: number) => boolean) => {
  if (match !== matchOf(g)) return
  const viewer = localPlayer(g)
  for (const b of P.bursts) if (b.on && visible(b.x, b.y, 60)) drawBurstGround(ctx, b)
  for (const p of g.players) {
    if (!shows(viewer, p)) continue
    const e = playing(g, p)
    if (e?.def.flourish !== 'aura') continue
    const k = ((g.now - e.at) * 2) % 1
    ctx.globalAlpha = 1 - k
    blitRing(ctx, 8 + k * 12, 1, '#f8d030', p.x, p.y)
    ctx.globalAlpha = 1
  }
  for (let i = 0; i < P.count; i++) if (P.air[i] === 0 && particleShows(g, viewer, i, visible)) drawParticle(ctx, i, t)
  ctx.globalAlpha = 1
}

/** Over the Pokémon: the bursts and the flourishes. */
export const drawArenaFxAir = (ctx: Ctx, g: Game, t: number, visible: (x: number, y: number, m?: number) => boolean) => {
  if (match !== matchOf(g)) return
  const viewer = localPlayer(g)
  for (const b of P.bursts) if (b.on && visible(b.x, b.y, 120)) drawBurstAir(ctx, b, t)
  for (let i = 0; i < P.count; i++) if (P.air[i] === 1 && particleShows(g, viewer, i, visible)) drawParticle(ctx, i, t)
  ctx.globalAlpha = 1
}

/** Plays a burst at (x, y) now, for the dev console's staging (`ps.look`). */
export const playBurst = (kind: BurstKind, x: number, y: number, team: number) => startBurst(kind, x, y, team)

/** The emote equipped in `slot`'s look, for the shell's button (null: none). */
export const equippedEmote = (slot: number): EffectOf<'emote'> | null => effectIn('emote', lookOf(slot).emote)

/** How many particles are alive now, for the dev console. */
export const arenaFxStats = () => ({ particles: matchPool.count, trails: matchPool.trails, bursts: matchPool.bursts.filter((b) => b.on).length, sheets: sheets.size })

/** The art circling a victory pose, by its emote's flourish. */
const POSE_ART: Record<Flourish, () => readonly HTMLCanvasElement[]> = {
  confetti: () => ART.stars(),
  sparkles: () => ART.stars(),
  zz: () => [ART.zee()],
  aura: () => ART.stars(),
  notes: () => ART.notes(),
  fireworks: () => [...ART.stars(), ...ART.hearts()],
  bells: () => ART.bells(),
}

/**
 * The end screen's victory pose (`ui/versusEnd.ts`): `p`'s Pokémon playing
 * their equipped emote, facing the camera in a canvas of its own (CSS scales
 * it up), its flourish's art circling it. It loads its own sheet, since the
 * match's may be let go first, and frees it with `dispose`. Null without an
 * emote equipped.
 */
export const victoryPose = (p: Player): { el: HTMLCanvasElement; dispose: () => void } | null => {
  const def = effectIn('emote', lookOf(p.slot).emote)
  if (!def) return null
  const dex = formAt(p.starter, p.branch, p.stage).dex
  const anim = emoteAnimOf(dex, def.anims)
  const meta = anim && EMOTES[String(dex)]?.[anim]
  const canvas = createCanvas(80, 72)
  canvas.className = 'vs-victory-pose'
  const ctx = context2d(canvas)
  let sheet: Sheet | null = null
  let gone = false
  if (anim && meta) void loadSheet(emoteUrl(dex, anim), meta).then((got) => (gone ? freeSheet(got) : (sheet = got)), () => {})
  const art = POSE_ART[def.flourish]()
  const start = performance.now()
  let frame = 0
  const draw = () => {
    const t = (performance.now() - start) / 1000
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    // The flourish's art circles it: the far half behind the Pokémon, the near half in front.
    const around = (front: boolean) => {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.6 + (i / 6) * TAU
        if (Math.sin(a) > 0 !== front) continue
        blitCentered(ctx, art[i % art.length]!, 40 + Math.round(Math.cos(a) * 30), 40 + Math.round(Math.sin(a) * 9))
      }
    }
    around(false)
    // A pose (`once`) strikes again every couple of seconds.
    drawPokemon(ctx, sprites(dex), 'Idle', 0, def.once ? t % 2 : t, 40, 62, sheet ? { sheet, loop: !def.once } : {})
    around(true)
    frame = requestAnimationFrame(draw)
  }
  draw()
  return {
    el: canvas,
    dispose: () => {
      gone = true
      cancelAnimationFrame(frame)
      if (sheet) freeSheet(sheet)
    },
  }
}

/* ---------------- The shop's stage ---------------- */

/** Particles a preview's pool holds: one Pokémon's trail, flourish and bursts. */
const PREVIEW_PARTICLES = 192

/** Previews alive: the last one to go lets go of the emote sheets (when no match holds them). */
let previews = 0

/**
 * The gem shop's stage (`ui/gemShop.ts`): a look's effects around a Pokémon
 * on a canvas of its own, out of any match. Its trail drops behind it while it walks, its emote plays (the sheet facing the
 * camera, and the flourish) and a spawn, KO or goal effect plays on demand.
 * Each preview has a pool of its own (`createPool`), so the Boutique's
 * stages (the Vitrine's picks beside the one trying an item on) and a match
 * never take each other's particles; `dispose` lets go.
 */
export const createFxPreview = () => {
  const pool = createPool(PREVIEW_PARTICLES)
  const trail = trailState()
  let last = -1
  let flourishIn = 0
  let n = 0
  let gone = false
  previews++
  return {
    /**
     * Steps to the clock `t` (seconds): `dex` stands at (x, y) wearing
     * `look`, walking or not, `emoting` (its flourish throws) or not.
     */
    step: (look: Look, dex: number, x: number, y: number, moving: boolean, emoting: boolean, t: number) => {
      const dt = last < 0 ? 0 : Math.max(0, Math.min(0.1, t - last))
      last = t
      if (dt === 0) return
      within(pool, () => {
        stepTrail(trail, effectIn('trail', look.trail)?.trail, x, y, moving, dt, 0, 1)
        const emote = emoting ? effectIn('emote', look.emote) : null
        if (emote && (flourishIn -= dt) <= 0) {
          flourishIn = FLOURISHES[emote.flourish].every
          FLOURISHES[emote.flourish].emit(x, y - bodyOf(dex).bodyH, 0, ++n)
        }
        stepParticles(dt)
        ageBursts(dt)
      })
    },
    /** Plays spawn, KO or goal effect `id` at (x, y), in the blue team's colors. */
    burst: (id: string | undefined, x: number, y: number) => {
      const def = effectIn('spawn', id) ?? effectIn('ko', id) ?? effectIn('goal', id)
      if (def) within(pool, () => startBurst(def.burst, x, y, 0))
    },
    /** What `dex` plays `seconds` into `look`'s emote (null: none, or its sheet still loading). */
    emote: (look: Look, dex: number, seconds: number) => {
      const def = effectIn('emote', look.emote)
      return def ? emoteFrame(dex, def, def.once ? seconds % 2 : seconds) : null
    },
    /** Under the Pokémon: the trail, the bursts' rings and an emote's aura (`emoting` since `at`). */
    drawGround: (ctx: Ctx, look: Look, x: number, y: number, emoting: number | null) =>
      within(pool, () => {
        for (const b of P.bursts) if (b.on) drawBurstGround(ctx, b)
        if (emoting !== null && effectIn('emote', look.emote)?.flourish === 'aura') {
          const k = (emoting * 2) % 1
          ctx.globalAlpha = 1 - k
          blitRing(ctx, 8 + k * 12, 1, '#f8d030', x, y)
        }
        for (let i = 0; i < P.count; i++) if (P.air[i] === 0) drawParticle(ctx, i, last)
        ctx.globalAlpha = 1
      }),
    /** Over the Pokémon: the bursts and the flourishes. */
    drawAir: (ctx: Ctx, t: number) =>
      within(pool, () => {
        for (const b of P.bursts) if (b.on) drawBurstAir(ctx, b, t)
        for (let i = 0; i < P.count; i++) if (P.air[i] === 1) drawParticle(ctx, i, t)
        ctx.globalAlpha = 1
      }),
    /** How many particles its pool holds now, for tests and the dev console. */
    particles: () => pool.count,
    /** Lets go of its pool and, the last preview to go with no match on, of the emote sheets. */
    dispose: () => {
      if (gone) return
      gone = true
      clearPool(pool)
      if (--previews === 0 && !match) resetArenaFx()
    },
  }
}

export type FxPreview = ReturnType<typeof createFxPreview>

/* ---------------- The Poké Realm's trails ---------------- */

/** Particles a Realm screen's trails hold at most: a full city walking. */
const REALM_PARTICLES = 256

/** One of the Realm's walkers, as `createTrailLayer` reads them. */
export type TrailWalker = { x: number; y: number; moving: boolean; look: Look }

/**
 * The Poké Realm's trails (`ui/realm.ts`): every trainer's look's trail
 * (`SLOT_MODES` shows it there) drops behind its Pokémon as it walks, in a
 * pool of the screen's own. `step` takes the room and everyone in it by id
 * (a new room clears the ground; those gone are forgotten), `draw` puts the
 * particles on the ground, under the trainers.
 */
export const createTrailLayer = () => {
  const pool = createPool(REALM_PARTICLES)
  const walkers = new Map<number, { trail: TrailState; seen: number }>()
  let room = ''
  let last = -1
  let tick = 0
  return {
    step: (at: string, who: ReadonlyMap<number, TrailWalker>, t: number) => {
      if (at !== room) {
        room = at
        clearPool(pool)
        walkers.clear()
      }
      const dt = last < 0 ? 0 : Math.max(0, Math.min(0.1, t - last))
      last = t
      if (dt === 0) return
      tick++
      const sparse = detail.lean ? 2 : 1
      within(pool, () => {
        for (const [id, w] of who) {
          const kind = effectIn('trail', w.look.trail)?.trail
          let mine = walkers.get(id)
          if (!mine && kind) walkers.set(id, (mine = { trail: trailState(), seen: tick }))
          if (!mine) continue
          mine.seen = tick
          stepTrail(mine.trail, kind, w.x, w.y, w.moving, dt, 0, sparse)
        }
        stepParticles(dt)
      })
      for (const [id, mine] of walkers) if (mine.seen !== tick) walkers.delete(id)
    },
    /** The particles on the ground, the camera at (camX, camY). */
    draw: (ctx: Ctx, camX: number, camY: number, t: number) => {
      if (pool.count === 0) return
      ctx.save()
      ctx.translate(-camX, -camY)
      within(pool, () => {
        for (let i = 0; i < P.count; i++) drawParticle(ctx, i, t)
      })
      ctx.restore()
    },
    /** How many particles it holds now, for the dev console. */
    particles: () => pool.count,
  }
}
