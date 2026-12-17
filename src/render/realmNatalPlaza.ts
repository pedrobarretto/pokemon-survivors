import { assetUrl } from '../assets'
import type { Point } from '../data/realmMap'
import { NATAL_TREE } from '../data/realmNatal'
import type { Dir8 } from '../engine/math'
import { artImages, canvasCache, context2d, createCanvas, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'
import {
  BULBS,
  ballSprite,
  caneSprite,
  castShadow,
  giftStanding,
  halfSnowman,
  heapSprite,
  loadSculptures,
  loadVillagePictures,
  luminaria,
  noteSprite,
  picturesIn,
  postSprite,
  sculpture,
  sculpturesIn,
  standing,
  starSprite,
  swagSprite,
  wreathSprite,
  type Standing,
} from './realmNatalPlazaArt'
import {
  CANES,
  CHOIR,
  FORT,
  FORT_GUEST,
  GATES,
  GIFTS,
  HEAPS,
  KEEPERS,
  LANTERNS,
  LINES,
  MAILBOX,
  PINES,
  POLES,
  POLE_TOP,
  POST_TOP,
  SCULPTURES,
  SNOWMAN_SITE,
  STALLS,
  type Stall,
  type Stand,
  type Villager,
} from './realmNatalPlazaLayout'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'

/**
 * Natal 2026's Christmas village on the Poké Realm's plaza, drawn
 * (`render/realmNatal.ts` calls here by a line each; where everything stands
 * is `render/realmNatalPlazaLayout.ts`, the art `render/realmNatalPlazaArt.ts`).
 *
 * The plaza is the town's fullest room, so what never moves is baked: every
 * shadow and the luminárias on one layer under everyone, each string's wire
 * and resting bulbs on a sprite of its own, each heap of presents on one.
 * A frame then blits what's in view and lights the bulbs that are lit, each
 * a function of the clock: nothing here keeps state between frames. A lean
 * frame (`render/quality.ts`) keeps the bulbs steady and sheds the steam, the
 * twinkles and half the notes.
 */

type Ctx = CanvasRenderingContext2D
type Canvas = HTMLCanvasElement

/** The view the frame is drawn in (px), read once a frame, so a piece off screen costs nothing. */
const view = { w: 9999, h: 9999 }

const off = (left: number, top: number, w: number, h: number) => left + w < 0 || top + h < 0 || left > view.w || top > view.h

/** Whether the lights are lit: by night, and all the Festa de Natal long. */
const lit = () => realmWinter.night || realmWinter.eve

/** The bulbs' beat: they chase along a string, two in three lit. */
const beatOf = (time: number) => Math.floor(time * 2.2)

/* ---------------- Strings of bulbs ---------------- */

const WIRE = '#174428'

/** A string between two points in the air: its sprite's corner (`left`, `top`) and size, its wire and where each bulb hangs (world px). Its sprites are `strungArt`'s. */
type Strung = { left: number; top: number; w: number; h: number; wire: readonly Point[]; bulbs: readonly Point[]; seed: number; y: number }

/** Strings a string from `a` to `b`, hanging `sag` px in its middle (negative: it arches up), a bulb every `every` px. */
const string = (a: Point, b: Point, sag: number, y: number, seed: number, every = 8): Strung => {
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const at = (k: number) => ({ x: Math.round(a.x + (b.x - a.x) * k), y: Math.round(a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * sag) })
  const left = Math.min(a.x, b.x) - 2
  const top = Math.min(a.y, b.y) - Math.max(0, -sag) - 2
  const steps = Math.max(2, Math.ceil(length))
  const n = Math.max(2, Math.round(length / every))
  return {
    left,
    top,
    w: Math.abs(b.x - a.x) + 5,
    h: Math.abs(b.y - a.y) + Math.abs(sag) + 8,
    wire: Array.from({ length: steps + 1 }, (_, i) => at(i / steps)),
    bulbs: Array.from({ length: n - 1 }, (_, i) => at((i + 1) / n)),
    seed,
    y,
  }
}

/** A string's wire with its bulbs at rest and, for a lean frame by night (`steady`), with every bulb lit: let go of with the plaza. */
const strungArt = { rest: canvasCache<Strung, Canvas>(), steady: canvasCache<Strung, Canvas>() }

const restArt = (s: Strung) => {
  let art = strungArt.rest.get(s)
  if (art) return art
  art = createCanvas(s.w, s.h)
  const g = context2d(art)
  g.fillStyle = WIRE
  for (const p of s.wire) g.fillRect(p.x - s.left, p.y - s.top, 1, 1)
  for (const [i, p] of s.bulbs.entries()) {
    g.fillStyle = BULBS[(i + s.seed) % BULBS.length]!.rest
    g.fillRect(p.x - s.left - 1, p.y - s.top + 1, 2, 3)
  }
  strungArt.rest.set(s, art)
  return art
}

const steadyArt = (s: Strung) => {
  let art = strungArt.steady.get(s)
  if (art) return art
  art = createCanvas(s.w, s.h)
  const g = context2d(art)
  g.drawImage(restArt(s), 0, 0)
  for (const [i, p] of s.bulbs.entries()) {
    g.fillStyle = BULBS[(i + s.seed) % BULBS.length]!.lit
    g.fillRect(p.x - s.left - 1, p.y - s.top + 1, 2, 3)
    g.fillStyle = '#ffffff'
    g.fillRect(p.x - s.left - 1, p.y - s.top + 1, 1, 1)
  }
  strungArt.steady.set(s, art)
  return art
}

/** Draws a string: its sprite, then the bulbs lit this beat (by day a few glint). */
const drawString = (ctx: Ctx, s: Strung, camX: number, camY: number, time: number) => {
  const x = s.left - camX
  const y = s.top - camY
  if (off(x, y, s.w, s.h)) return
  const on = lit()
  // A lean frame blits: the string as it rests by day, every bulb lit and steady by night.
  if (detail.lean) return void ctx.drawImage(on ? steadyArt(s) : restArt(s), x, y)
  ctx.drawImage(restArt(s), x, y)
  const beat = beatOf(time)
  for (const [i, p] of s.bulbs.entries()) {
    const k = i + s.seed
    if (on ? (k + beat) % 3 === 0 : (k * 5 + beat) % 9 !== 0) continue
    ctx.fillStyle = BULBS[k % BULBS.length]!.lit
    ctx.fillRect(p.x - camX - 1, p.y - camY + 1, 2, 3)
    if (on) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(p.x - camX - 1, p.y - camY + 1, 1, 1)
    }
  }
}

/* ---------------- Sprites standing ---------------- */

/** Draws a standing sprite with its feet at (x, y), world px; false when it's off screen. */
const put = (ctx: Ctx, s: Standing, x: number, y: number, camX: number, camY: number) => {
  const left = Math.round(x - camX) - s.fx
  const top = Math.round(y - camY) - s.fy
  if (off(left, top, s.canvas.width, s.canvas.height)) return false
  ctx.drawImage(s.canvas, left, top)
  return true
}

const standPiece = (s: Stand): Piece => ({
  y: s.y,
  draw: (ctx, camX, camY) => {
    const art = standing(s.art)
    if (art) put(ctx, art, s.x, s.y, camX, camY)
  },
})

const villagerPiece = (v: Villager): Piece => ({
  y: v.y,
  draw: (ctx, camX, camY, time) => {
    const s = loadedSprites(v.dex)
    if (s && !off(v.x - camX - 24, v.y - camY - 48, 48, 56)) drawPokemon(ctx, s, 'Idle', v.facing, time, Math.round(v.x - camX), Math.round(v.y - camY))
  },
})

/* ---------------- The market ---------------- */

/** A stall's awning string, made once its picture is in (the picture's feet say where its top left is). */
const awnings = new Map<Stall, Strung>()

const stallPiece = (s: Stall, n: number): Piece => ({
  y: s.y,
  draw: (ctx, camX, camY, time) => {
    const art = standing(s.art)
    if (!art || !put(ctx, art, s.x, s.y, camX, camY)) return
    const left = s.x - art.fx
    const top = s.y - art.fy
    let awning = awnings.get(s)
    if (!awning) awnings.set(s, (awning = string({ x: left + s.awning.x0, y: top + s.awning.y }, { x: left + s.awning.x1, y: top + s.awning.y }, 2, s.y, n * 3, 7)))
    drawString(ctx, awning, camX, camY, time)
    const x = left - camX
    const y = top - camY
    if (s.star) {
      const star = starSprite(lit())
      ctx.drawImage(star, x + s.star.x - 3, y + s.star.y - 3)
    }
    if (s.fire) {
      // The coals in the oven: three tongues that never hold still.
      const tick = Math.floor(time * 9)
      for (let i = 0; i < 3; i++) {
        const tall = 1 + Math.floor(hash2(i, tick, 1231) * 3)
        ctx.fillStyle = i === 1 ? '#ffe070' : '#ff9a30'
        ctx.fillRect(x + s.fire.x - 3 + i * 3, y + s.fire.y - tall, 2, tall)
      }
    }
    if (s.steam && !detail.lean) {
      // Steam off the pot: puffs that rise, drift and thin out.
      ctx.fillStyle = '#f2f6fc'
      for (let i = 0; i < 4; i++) {
        const life = (time * 0.4 + i / 4) % 1
        const size = 1 + Math.round(life * 2)
        ctx.globalAlpha = 0.7 * (1 - life)
        ctx.fillRect(Math.round(x + s.steam.x + Math.sin(time * 1.3 + i * 2.1) * 2 + life * 3), Math.round(y + s.steam.y - life * 15), size, size)
      }
      ctx.globalAlpha = 1
    }
  },
})

/* ---------------- The buildings' own lights ---------------- */

/**
 * The lights the buildings' winter twins have painted on them (the café's
 * garland, the Game Corner's roof string): where each lies (world px), read
 * from the picture, so they twinkle in turn by night.
 */
type Painted = { file: string; left: number; top: number; rows: readonly [number, number]; cols: readonly [number, number]; y: number }

const PAINTED: readonly Painted[] = [
  { file: 'realm/cafe-snow', left: 266, top: 0, rows: [54, 70], cols: [18, 104], y: 124.1 },
  { file: 'realm/game-corner-snow', left: 408, top: 18, rows: [30, 44], cols: [2, 122], y: 122.1 },
]

const twins = artImages((file: string) => assetUrl(`${file}.png`))
const paintedLights = new Map<string, readonly (Point & { color: string })[]>()

/** A twin's painted lights: its bright, strongly colored pixels in the band given, never two side by side. */
const lightsOf = (p: Painted) => {
  const held = paintedLights.get(p.file)
  if (held) return held
  const canvas = twins.copy(p.file)
  if (!canvas) return null
  const data = readPixels(context2d(canvas), 0, 0, canvas.width, canvas.height)?.data
  const found: (Point & { color: string })[] = []
  if (data) {
    for (let y = p.rows[0]; y <= p.rows[1]; y++) {
      for (let x = p.cols[0]; x <= p.cols[1]; x++) {
        const i = (y * canvas.width + x) * 4
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
        const max = Math.max(r, g, b)
        if (data[i + 3]! < 255 || max < 170 || (max - Math.min(r, g, b)) / max < 0.5) continue
        // Gold trim isn't a bulb: a bulb is red, green or blue.
        if (r > 170 && g > 130 && b < 110) continue
        if (found.some((f) => Math.abs(f.x - x) + Math.abs(f.y - y) < 3)) continue
        found.push({ x, y, color: r >= g && r >= b ? '#ffb0a0' : g >= b ? '#b8ffc0' : '#b8dcff' })
      }
    }
  }
  canvas.width = canvas.height = 0
  paintedLights.set(p.file, found)
  return found
}

const paintedPiece = (p: Painted): Piece => ({
  y: p.y,
  draw: (ctx, camX, camY, time) => {
    if (!lit() || detail.lean) return
    const lights = lightsOf(p)
    if (!lights || off(p.left - camX, p.top - camY, 140, 130)) return
    const beat = beatOf(time)
    for (const [i, l] of lights.entries()) {
      if ((i + beat) % 3 !== 0) continue
      const x = p.left + l.x - camX
      const y = p.top + l.y - camY
      ctx.fillStyle = l.color
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x, y, 1, 1)
    }
  },
})

/** Wreaths on the Game Corner's double door, and a garland with bulbs under the board's roof. */
const GC_WREATHS: readonly Point[] = [
  { x: 452, y: 90 },
  { x: 468, y: 90 },
]
const BOARD_SWAG = { x: 81, y: 68, w: 47, sag: 3 } as const

const facadePieces = (): Piece[] => [
  ...PAINTED.map(paintedPiece),
  {
    y: 122.2,
    draw: (ctx, camX, camY) => {
      const art = wreathSprite()
      for (const p of GC_WREATHS) ctx.drawImage(art, p.x - 4 - camX, p.y - 4 - camY)
    },
  },
  {
    y: 114.1,
    draw: (ctx, camX, camY, time) => {
      const { x, y, w, sag } = BOARD_SWAG
      if (off(x - camX, y - camY, w, 12)) return
      ctx.drawImage(swagSprite(w, sag), x - camX, y - camY)
      const beat = beatOf(time)
      const on = lit()
      for (let i = 0, bx = 9; bx < w - 6; bx += 8, i++) {
        const shining = on ? detail.lean || (i + beat) % 3 !== 0 : false
        const color = BULBS[i % BULBS.length]!
        ctx.fillStyle = shining ? color.lit : color.rest
        ctx.fillRect(x + bx - camX, y + Math.round(Math.sin((bx / (w - 1)) * Math.PI) * sag) + 3 - camY, 2, 2)
      }
    },
  },
]

/* ---------------- The necklace and the gates ---------------- */

/** How far above its feet (px) the necklace ties to a gate's tall post. */
const GATE_TIE = 24

/** The necklace round the south rim: from the west gate's inner south post, pole to pole, to the east gate's. */
const necklace = (): Strung[] => {
  const ends = [GATES[0]!.south[1], GATES[1]!.south[1]] as const
  const stops = [{ ...ends[0], up: GATE_TIE }, ...POLES.map((p) => ({ ...p, up: POLE_TOP })), { ...ends[1], up: GATE_TIE }]
  return stops.slice(1).map((b, i) => {
    const a = stops[i]!
    return string({ x: a.x, y: a.y - a.up }, { x: b.x, y: b.y - b.up }, 4, Math.max(a.y, b.y) - 0.5, i * 2)
  })
}

/** A gate's strings: one along each side of the road, and two crossing over it in an arch, with where they meet (its star). */
const gateStrings = (north: readonly [Point, Point], south: readonly [Point, Point], seed: number) => {
  const top = (p: Point) => ({ x: p.x, y: p.y - POST_TOP })
  const sides = [string(top(north[0]), top(north[1]), 4, north[0].y - 0.5, seed), string(top(south[0]), top(south[1]), 4, south[0].y + 0.5, seed + 1)]
  const arches = [string(top(north[0]), top(south[1]), -9, south[0].y + 0.6, seed + 2, 7), string(top(north[1]), top(south[0]), -9, south[0].y + 0.6, seed + 3, 7)]
  const mid = { x: Math.round((north[0].x + north[1].x + south[0].x + south[1].x) / 4), y: Math.round((north[0].y + south[0].y) / 2) - POST_TOP - 9 }
  return { sides, arches, mid }
}

/** Every string of the village, strung once. */
let strung: { loose: Strung[]; gates: ReturnType<typeof gateStrings>[] } | null = null
const strings = () => (strung ??= { loose: [...necklace(), ...LINES.map((l, i) => string(l.from, l.to, l.sag, l.y, i + 1, 9))], gates: GATES.map((g, n) => gateStrings(g.north, g.south, n * 4)) })

const lightPieces = (): Piece[] => {
  const { loose, gates } = strings()
  const pieces: Piece[] = [
    ...POLES.map((p): Piece => ({ y: p.y, draw: (ctx, camX, camY) => void put(ctx, postSprite(POLE_TOP, false), p.x, p.y, camX, camY) })),
    ...loose.map((s): Piece => ({ y: s.y, draw: (ctx, camX, camY, time) => drawString(ctx, s, camX, camY, time) })),
  ]
  for (const [n, gate] of GATES.entries()) {
    const { sides, arches, mid } = gates[n]!
    for (const p of [...gate.north, ...gate.south]) {
      pieces.push({
        y: p.y,
        draw: (ctx, camX, camY) => {
          if (!put(ctx, postSprite(POST_TOP, true), p.x, p.y, camX, camY)) return
          const star = starSprite(lit())
          ctx.drawImage(star, p.x - 3 - camX, p.y - POST_TOP - 7 - camY)
        },
      })
    }
    for (const s of [...sides, ...arches]) pieces.push({ y: s.y, draw: (ctx, camX, camY, time) => drawString(ctx, s, camX, camY, time) })
    // The star where the arches cross, breathing by night.
    pieces.push({
      y: gate.south[0].y + 0.7,
      draw: (ctx, camX, camY, time) => {
        const x = mid.x - camX
        const y = mid.y - camY
        if (off(x - 12, y - 12, 24, 24)) return
        const on = lit()
        if (on && !detail.lean) {
          const reach = 3 + Math.round(Math.sin(time * 2.4 + n) * 1.5)
          ctx.fillStyle = 'rgba(255,240,170,0.75)'
          ctx.fillRect(x - reach - 4, y, reach, 1)
          ctx.fillRect(x + 5, y, reach, 1)
          ctx.fillRect(x, y - reach - 4, 1, reach)
          ctx.fillRect(x, y + 5, 1, reach)
        }
        ctx.drawImage(starSprite(on), x - 3, y - 3)
      },
    })
  }
  return pieces
}

/* ---------------- Presents ---------------- */

const giftPieces = (): Piece[] => [
  ...GIFTS.map((g): Piece => {
    const art = giftStanding(g.box)
    return { y: g.y, draw: (ctx, camX, camY) => void put(ctx, art, g.x, g.y, camX, camY) }
  }),
  // The heaps under the tree sort before it (its lower branches hang over them).
  ...HEAPS.map((h, i): Piece => ({ y: h.y + 10, draw: (ctx, camX, camY) => void put(ctx, heapSprite(i, realmWinter.stage), h.x, h.y, camX, camY) })),
]

/* ---------------- The choir ---------------- */

/** How many notes rise over each singer at once. */
const NOTES_EACH = 2

/** A singer of the choir: idling by day; singing, it bobs on its own beat and notes rise over its head. */
const singerPiece = (v: Villager, i: number): Piece => ({
  y: v.y,
  draw: (ctx, camX, camY, time) => {
    const s = loadedSprites(v.dex)
    const x = Math.round(v.x - camX)
    const y = Math.round(v.y - camY)
    if (!s || off(x - 24, y - 64, 48, 72)) return
    const singing = lit()
    const bob = singing && Math.floor(time * 2.2 + i * 0.5) % 2 === 0 ? 1 : 0
    drawPokemon(ctx, s, 'Idle', v.facing, time + i * 0.4, x, y - bob)
    if (!singing) return
    const each = detail.lean ? 1 : NOTES_EACH
    for (let k = 0; k < each; k++) {
      const at = time * 0.42 + k / each + i * 0.31
      const life = at % 1
      const turn = Math.floor(at)
      const art = noteSprite(i + k + turn, i * 3 + turn)
      ctx.globalAlpha = life < 0.15 ? life / 0.15 : Math.min(1, (1 - life) * 2.2)
      ctx.drawImage(art, Math.round(x - 3 + Math.sin(life * 5 + i * 1.7) * 5), Math.round(y - 24 - life * 28))
    }
    ctx.globalAlpha = 1
  },
})

/* ---------------- The snow ---------------- */

/** The roller's pace (px/s) and its rest at each end (s). */
const ROLL = { pace: 9, rest: 2.2 } as const

/** Where the snowball's roller is at `time`: out pushing the ball, a rest, back, a rest. */
const rollerAt = (time: number) => {
  const { from, to } = SNOWMAN_SITE.roller
  const leg = (to - from) / ROLL.pace
  const k = time % (2 * (leg + ROLL.rest))
  if (k < leg) return { x: from + k * ROLL.pace, facing: 2 as Dir8, moving: true, grown: k / leg }
  if (k < leg + ROLL.rest) return { x: to, facing: 2 as Dir8, moving: false, grown: 1 }
  if (k < 2 * leg + ROLL.rest) return { x: to - (k - leg - ROLL.rest) * ROLL.pace, facing: 6 as Dir8, moving: true, grown: 1 }
  return { x: from, facing: 6 as Dir8, moving: false, grown: 1 }
}

const snowPieces = (): Piece[] => {
  const site = SNOWMAN_SITE
  const half = halfSnowman()
  return [
    standPiece(FORT),
    villagerPiece(FORT_GUEST),
    { y: site.at.y, draw: (ctx, camX, camY) => void put(ctx, half, site.at.x, site.at.y, camX, camY) },
    villagerPiece(site.patter),
    {
      y: site.roller.y,
      draw: (ctx, camX, camY, time) => {
        const s = loadedSprites(site.roller.dex)
        if (!s || off(site.roller.from - camX - 30, site.roller.y - camY - 48, site.roller.to - site.roller.from + 60, 56)) return
        const now = rollerAt(time)
        const x = Math.round(now.x - camX)
        const y = Math.round(site.roller.y - camY)
        const ball = ballSprite(4 + Math.round(now.grown * 2))
        const ahead = now.facing === 2 ? 11 : -11
        // The ball rolls ahead of it, whichever way it's going.
        ctx.drawImage(ball, x + ahead - (ball.width >> 1), y - ball.height + 1)
        drawPokemon(ctx, s, now.moving ? 'Walk' : 'Idle', now.facing, time, x, y)
      },
    },
  ]
}

/* ---------------- The Festa de Natal ---------------- */

/** On the Festa de Natal, bulbs run round the tree's basin too: its front lip, from west to east. */
const basinPiece = (): Piece => {
  const bulbs = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (1 - (i + 0.5) / 13)
    return { x: Math.round(NATAL_TREE.foot.x + Math.cos(a) * 44), y: Math.round(NATAL_TREE.foot.y - 20 + Math.sin(a) * 19) }
  })
  return {
    y: NATAL_TREE.foot.y + 0.1,
    draw: (ctx, camX, camY, time) => {
      if (!realmWinter.eve) return
      const beat = beatOf(time)
      for (const [i, p] of bulbs.entries()) {
        const shining = detail.lean || (i + beat) % 3 !== 0
        ctx.fillStyle = shining ? BULBS[i % BULBS.length]!.lit : BULBS[i % BULBS.length]!.rest
        ctx.fillRect(p.x - camX - 1, p.y - camY, 2, 3)
        if (shining) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(p.x - camX - 1, p.y - camY, 1, 1)
        }
      }
    },
  }
}

/* ---------------- Under everyone ---------------- */

const SHADOW_ALPHA = 0.3
const SHADOW = '#1e281e'

/** The layer under everyone: every shadow of the village, the little canes and, on the Festa de Natal, the luminárias. Baked again as the pictures arrive and when the Festa starts. */
const grounds = canvasCache<'ground', { key: string; canvas: Canvas }>()

const bakeGround = (w: number, h: number) => {
  const mask = createCanvas(w, h)
  const m = context2d(mask)
  const blob = (x: number, y: number, rx: number, ry: number) => {
    m.beginPath()
    m.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2)
    m.fill()
  }
  m.fillStyle = SHADOW
  for (const s of [...STALLS, ...PINES, FORT, MAILBOX]) {
    const art = standing(s.art)
    if (art) castShadow(m, art, s.x, s.y)
  }
  for (const s of SCULPTURES) {
    const art = sculpture(s.dex, s.facing)
    if (art) castShadow(m, art, s.x, s.y)
  }
  for (const v of [...KEEPERS, ...CHOIR, FORT_GUEST, SNOWMAN_SITE.patter]) blob(v.x, v.y, 8, 3)
  blob(SNOWMAN_SITE.at.x + 2, SNOWMAN_SITE.at.y, 11, 4)
  for (const p of POLES) blob(p.x + 2, p.y, 4, 2)
  for (const g of GATES) for (const p of [...g.north, ...g.south]) blob(p.x + 3, p.y, 6, 2)
  for (const g of GIFTS) blob(g.x + 1, g.y, 7, 2)
  for (const hp of HEAPS) blob(hp.x + 2, hp.y + 4, 22, 6)
  // Shadows are one flat tone: whatever overlaps on the mask darkens the ground once.
  m.globalCompositeOperation = 'source-in'
  m.fillRect(0, 0, w, h)
  const canvas = createCanvas(w, h)
  const g = context2d(canvas)
  g.globalAlpha = SHADOW_ALPHA
  g.drawImage(mask, 0, 0)
  g.globalAlpha = 1
  mask.width = mask.height = 0
  for (const c of CANES) {
    const art = caneSprite(c.flip ?? false)
    g.drawImage(art, c.x - 3, c.y - art.height)
  }
  if (realmWinter.eve) {
    const art = luminaria()
    for (const p of LANTERNS) g.drawImage(art, p.x - 3, p.y - art.height)
  }
  return canvas
}

/**
 * Under everyone on the plaza: the village's baked layer, the flames of the
 * Festa's luminárias and the roller's shadow. `w`, `h`: the room's size.
 */
export const drawVillageGround = (ctx: Ctx, camX: number, camY: number, time: number, w: number, h: number) => {
  // The view, for this frame's pieces: the canvas in the frame's own units.
  const scale = ctx.getTransform().a || 1
  view.w = Math.ceil(ctx.canvas.width / scale)
  view.h = Math.ceil(ctx.canvas.height / scale)
  const key = `${picturesIn()}:${sculpturesIn()}:${realmWinter.eve}`
  let ground = grounds.get('ground')
  if (ground?.key !== key) {
    if (ground) ground.canvas.width = ground.canvas.height = 0
    grounds.set('ground', (ground = { key, canvas: bakeGround(w, h) }))
  }
  ctx.drawImage(ground.canvas, -camX, -camY)
  const roller = rollerAt(time)
  ctx.fillStyle = 'rgba(30,40,30,0.3)'
  ctx.beginPath()
  ctx.ellipse(Math.round(roller.x - camX), Math.round(SNOWMAN_SITE.roller.y - camY), 8, 3, 0, 0, Math.PI * 2)
  ctx.fill()
  if (!realmWinter.eve || detail.lean) return
  // Each candle flickers on its own.
  ctx.fillStyle = '#ffffff'
  const tick = Math.floor(time * 6)
  for (const [i, p] of LANTERNS.entries()) if (hash2(i, tick, 1232) < 0.35) ctx.fillRect(p.x - camX, p.y - 4 - camY, 1, 1)
}

/* ---------------- Among the walkers ---------------- */

let pieces: readonly Piece[] | null = null

/** The village's standing pieces, sorted by their feet among the walkers like the town's own. */
export const villagePieces = (): readonly Piece[] =>
  (pieces ??= [
    ...STALLS.map(stallPiece),
    ...KEEPERS.map(villagerPiece),
    ...PINES.map(standPiece),
    standPiece(MAILBOX),
    ...snowPieces(),
    ...SCULPTURES.map(
      (s): Piece => ({
        y: s.y,
        draw: (ctx, camX, camY) => {
          const art = sculpture(s.dex, s.facing)
          if (art) put(ctx, art, s.x, s.y, camX, camY)
        },
      }),
    ),
    ...facadePieces(),
    ...lightPieces(),
    ...giftPieces(),
    ...CHOIR.map(singerPiece),
    basinPiece(),
  ])

/** Starts everything the village draws loading: its pictures, its Pokémon and the sculptures' sheets. */
export const loadVillageArt = () => {
  loadVillagePictures()
  loadSculptures(SCULPTURES.map((s) => s.dex))
  for (const p of PAINTED) twins.get(p.file)
  for (const dex of [...KEEPERS.map((k) => k.dex), FORT_GUEST.dex, SNOWMAN_SITE.patter.dex, SNOWMAN_SITE.roller.dex, ...CHOIR.map((s) => s.dex)]) void loadSpecies(dex).catch(() => {})
}

/* ---------------- Lights, for the night ---------------- */

/** A light of the village: where it shines (world px), how far its halo reaches and its color (r,g,b). */
export type PlazaLight = { x: number; y: number; r: number; color: string }

const WARM = '255,206,130'
const lightLists = new Map<boolean, readonly PlazaLight[]>()

/**
 * The village's light sources, as plain data, for the night's halos: the
 * necklace and the strings (a pool per stretch), the gates' stars, the
 * stalls' lamps and the chestnut cart's coals, the decorated pines, the
 * ice sculptures' glint and, on the Festa de Natal, every
 * luminária and the basin's ring. The bulbs themselves are lit here; the
 * halo each throws is the night layer's.
 */
export const plazaLights = (): readonly PlazaLight[] => {
  const eve = realmWinter.eve
  let list = lightLists.get(eve)
  if (list) return list
  const mid = (s: Strung): PlazaLight => {
    const p = s.bulbs[s.bulbs.length >> 1] ?? { x: s.left, y: s.top }
    return { x: p.x, y: p.y + 2, r: 13, color: WARM }
  }
  const { loose, gates } = strings()
  list = [
    ...loose.map(mid),
    ...gates.flatMap(({ sides, mid: star }) => [...sides.map(mid), { x: star.x, y: star.y, r: 12, color: '255,236,150' }]),
    ...STALLS.map((s): PlazaLight => ({ x: s.x - 40 + s.lamp.x, y: s.y - 80 + s.lamp.y, r: s.fire ? 24 : 30, color: s.fire ? '255,150,80' : WARM })),
    ...PINES.map((p): PlazaLight => ({ x: p.x, y: p.y - 24, r: p.art === 'pineSmall' ? 14 : 22, color: '255,220,150' })),
    ...SCULPTURES.map((s): PlazaLight => ({ x: s.x, y: s.y - 20, r: 14, color: '170,220,255' })),
    ...(eve ? LANTERNS.map((p): PlazaLight => ({ x: p.x, y: p.y - 3, r: 9, color: '255,200,110' })) : []),
    ...(eve ? [{ x: NATAL_TREE.foot.x, y: NATAL_TREE.foot.y - 6, r: 30, color: WARM }] : []),
  ]
  lightLists.set(eve, list)
  return list
}
