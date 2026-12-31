import { assetUrl } from '../assets'
import { clamp, type Dir8, type Vec } from '../engine/math'
import { artImages, blitCentered, canvasCache, context2d, createCanvas, glow, lazy, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { drawSnow } from './natalArt'
import { drawColdOmen } from './kyuremOmen'
import { drawSnowGround, snowAt, snowLook, type SnowLook } from './natalSnow'
import type { Piece } from './plaza'
import { detail } from './quality'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'
import { meadowPath } from './world'

/**
 * Natal 2026 on the lobby's meadow, while its decoration is up
 * (`data/natalDecor.ts`): the snow on the ground (`render/natalSnow.ts`), deeper each
 * day; the community's Christmas tree, a snowman and pines with lights on the
 * grass the lobby leaves free at home, more pines and snowmen across the
 * meadow; the footprints of who walks by; the snow in the air; and, on the
 * Christmas Night, the aurora and Delibird's sleigh crossing the view behind
 * two Stantler. The shell sets a `Winter` on the scene (`dressMeadow` in
 * `ui/natalLobby.ts`) from the Brasília day alone; with none the meadow is
 * what it always was. Pure presentation: the pictures are PNGs made with
 * PixelLab (`public/assets/natal/`), the Pokémon SpriteCollab's sheets.
 */

type Ctx = CanvasRenderingContext2D

/** A box of the view (px from its top-left), as the lobby's covers (`Cover` in `render/titleScene.ts`). */
type Box = { left: number; top: number; right: number; bottom: number }

/** The community tree's growth: 0 (a pot waiting) to 5 (the star on top). */
export type TreeStage = 0 | 1 | 2 | 3 | 4 | 5

/* ---------------- The pictures ---------------- */

/** Each picture's file and its feet on its canvas (px): what stands on the ground at the spot it's drawn at. */
const PICS = {
  pot: { file: 'pot', foot: { x: 16, y: 26 } },
  sapling: { file: 'sapling', foot: { x: 16, y: 45 } },
  tree2: { file: 'tree-s2', foot: { x: 31, y: 82 } },
  tree3: { file: 'tree-s3', foot: { x: 31, y: 82 } },
  tree4: { file: 'tree-s4', foot: { x: 31, y: 82 } },
  tree5: { file: 'tree-s5', foot: { x: 31, y: 82 } },
  pine: { file: 'pine', foot: { x: 24, y: 56 } },
  pineLights: { file: 'pine-lights', foot: { x: 24, y: 56 } },
  snowman: { file: 'snowman', foot: { x: 16, y: 40 } },
  sleigh: { file: 'sleigh', foot: { x: 28, y: 33 } },
  sign: { file: 'stop-sign', foot: { x: 24, y: 58 } },
} as const satisfies Record<string, { file: string; foot: Vec }>

export type NatalPic = keyof typeof PICS

/** A picture ready to draw and the lights painted on it (canvas px), which twinkle. */
type Pic = { canvas: HTMLCanvasElement; lights: readonly Vec[] }

const pictures = artImages((id: NatalPic) => assetUrl(`natal/${PICS[id].file}.png`))
const copies = canvasCache<NatalPic, Pic>('lobby')

/** At most this many of a picture's lights twinkle. */
const MAX_LIGHTS = 36

/**
 * The lights and ornaments painted on a picture: its strongly colored pixels
 * that aren't the tree's green, a wrapping's red or the trunk's brown, thinned
 * so two never sit side by side.
 */
const lightsOf = (canvas: HTMLCanvasElement, upTo: number): Vec[] => {
  const data = readPixels(context2d(canvas), 0, 0, canvas.width, canvas.height)?.data
  if (!data) return []
  const found: Vec[] = []
  for (let y = 1; y < Math.min(upTo, canvas.height - 1); y += 1) {
    for (let x = 1; x < canvas.width - 1; x++) {
      const i = (y * canvas.width + x) * 4
      if (data[i + 3]! < 255) continue
      const r = data[i]!
      const g = data[i + 1]!
      const b = data[i + 2]!
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      // Bright and saturated: a bulb or a glass ball's shine.
      if (max < 190 || (max - min) / max < 0.55) continue
      if (found.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 4)) continue
      found.push({ x, y })
    }
  }
  // An even pick across the tree when it has more than twinkle.
  const step = Math.max(1, found.length / MAX_LIGHTS)
  return Array.from({ length: Math.min(found.length, MAX_LIGHTS) }, (_, i) => found[Math.floor(i * step)]!)
}

/** The pictures whose lights twinkle, and the row their lights end at (below it stand the presents). */
const LIT: Partial<Record<NatalPic, number>> = { tree4: 76, tree5: 76, pineLights: 54 }

/** A picture, asked for on first use: null until it's in. */
const pic = (id: NatalPic): Pic | null => {
  const held = copies.get(id)
  if (held) return held
  const canvas = pictures.copy(id)
  if (!canvas) return null
  const made = { canvas, lights: LIT[id] ? lightsOf(canvas, LIT[id]) : [] }
  copies.set(id, made)
  return made
}

/** Starts the winter's pictures and Pokémon loading, so they're in by the time the snow shows. */
export const loadWinterArt = () => {
  for (const id of Object.keys(PICS) as NatalPic[]) pictures.get(id)
  for (const dex of WINTER_DEX) void loadSpecies(dex).catch(() => {})
}

/** Only what the sleigh stop needs once the decoration is down (the grace): the sleigh, Delibird and the Stantler. */
export const loadSleighArt = () => {
  pictures.get('sleigh')
  for (const dex of WINTER_DEX) void loadSpecies(dex).catch(() => {})
}

const LIGHT_COLORS = ['#fff6b0', '#ffffff', '#ffd0e8', '#c8f4ff'] as const

/** Draws a picture with its feet at (x, y), view px, its lights twinkling. `alpha` fades it in. */
export const drawNatalPic = (ctx: Ctx, id: NatalPic, x: number, y: number, time: number, alpha = 1, seed = 0) => {
  const p = pic(id)
  if (!p) return
  const { foot } = PICS[id]
  const left = Math.round(x) - foot.x
  const top = Math.round(y) - foot.y
  if (alpha < 1) ctx.globalAlpha = alpha
  ctx.drawImage(p.canvas, left, top)
  // A lean frame keeps the lights still.
  if (!detail.lean) {
    for (const [i, light] of p.lights.entries()) {
      const beat = (time * 0.9 + hash2(i, seed, 1224) * 7) % 2.6
      if (beat > 0.5) continue
      ctx.fillStyle = LIGHT_COLORS[(i + seed) % LIGHT_COLORS.length]!
      ctx.fillRect(left + light.x, top + light.y, 1, 1)
      if (beat > 0.12 && beat < 0.38) {
        ctx.fillRect(left + light.x - 1, top + light.y, 3, 1)
        ctx.fillRect(left + light.x, top + light.y - 1, 1, 3)
      }
    }
  }
  if (alpha < 1) ctx.globalAlpha = 1
}

/* ---------------- What stands on the meadow ---------------- */

export type DecorKind = 'tree' | 'snowman' | 'pine' | 'pineLights'

/** Something standing on the meadow: its feet (world px), and the scene time it was put there (it fades in). */
type Decor = { kind: DecorKind; x: number; y: number; at: number; id: number }

/** The room each kind takes on the grass (px): half its width, its height, and half the width of its foot, which walkers go around. */
const BODY: Record<DecorKind, { half: number; tall: number; foot: number }> = {
  tree: { half: 23, tall: 80, foot: 14 },
  snowman: { half: 14, tall: 35, foot: 9 },
  pine: { half: 16, tall: 50, foot: 8 },
  pineLights: { half: 16, tall: 50, foot: 8 },
}

const TREE_PICS = ['pot', 'sapling', 'tree2', 'tree3', 'tree4', 'tree5'] as const satisfies readonly NatalPic[]

const picOf = (kind: DecorKind, stage: TreeStage): NatalPic => (kind === 'tree' ? TREE_PICS[stage] : kind)

/** A place of the meadow nothing of the winter stands in: a place's paving and its buildings (world px). */
type Keep = { x: number; y: number; rx: number; ry: number }

/** Delibird and the Stantler that pull its sleigh. */
const DELIBIRD = 225
const STANTLER = 234
/** The species the winter draws, for the menus' sprite stream to keep. */
export const WINTER_DEX = [DELIBIRD, STANTLER] as const

export type Winter = {
  /** How far the snow has come, 0 to 1 (`snowDepth`). */
  depth: number
  /** The Christmas Night (22 to 25/12): the aurora, and Delibird's sleigh crossing the view. */
  night: boolean
  /** The community goal's stage, which the lobby's tree grows with. */
  stage: TreeStage
  /** The event's second week is open: the sky darkens and a blizzard blows in (`render/kyuremOmen.ts`). */
  omen: boolean
  look: SnowLook
  home: Vec
  keep: readonly Keep[]
  /** What stands in the view at home, placed where the lobby leaves the grass free. */
  decor: Decor[]
  /**
   * The title's intro, set by the shell while it shows: its logo and its "press start" (view px, the prompt last), which
   * the pieces stand clear of; `wait` until they're measured, null off the intro.
   */
  title: readonly Box[] | 'wait' | null
  /** What `decor` was placed for: the lobby's covers (null: none, the title) with the title's boxes then, and the view. */
  placed: { covers: readonly Box[] | null; title: readonly Box[] | null; w: number; h: number } | null
  /** The height (view px) Delibird's sleigh crosses at: the band the lobby leaves freest. */
  lane: number
  /** Scene time of a crossing asked for out of turn (the dev console's), else far in the past. */
  flyAt: number
  /** Footprints in the snow, oldest first. */
  prints: Print[]
  /** Where each walker left its last footprint, by its id. */
  trod: Map<number, Vec & { left: boolean }>
  /** The scattered pines and snowmen around the view, worked out again only when the view crosses a cell. */
  around: { key: string; items: Decor[] }
}

export const createWinter = (home: Vec, keep: readonly Keep[], depth: number, night: boolean, stage: TreeStage, omen = false): Winter => {
  loadWinterArt()
  return { depth, night, stage, omen, look: snowLook(depth, home), home, keep, decor: [], title: null, placed: null, lane: 0, flyAt: -99, prints: [], trod: new Map(), around: { key: '', items: [] } }
}

/** Brings a winter up to date (a new day, the tree grown): the same object while nothing changed. */
export const tuneWinter = (winter: Winter, depth: number, night: boolean, stage: TreeStage, omen = false) => {
  winter.omen = omen
  if (winter.depth !== depth) {
    winter.depth = depth
    winter.look = snowLook(depth, winter.home)
  }
  winter.night = night
  winter.stage = stage
  return winter
}

/* ---------------- Placing it at home ---------------- */

/** Px kept between what's placed and a cover, and between two placed things. */
const GAP = 4
/** The grid the free spots are looked for on (px). */
const CELL = 4

const touches = (boxes: readonly Box[], b: Box, gap: number) => {
  for (const c of boxes) if (b.right + gap > c.left && b.left - gap < c.right && b.bottom + gap > c.top && b.top - gap < c.bottom) return true
  return false
}

export const boxOf = (kind: DecorKind, x: number, y: number): Box => ({ left: x - BODY[kind].half, right: x + BODY[kind].half, top: y - BODY[kind].tall, bottom: y + 2 })

/**
 * Where the winter's pieces stand in a `w`×`h` view at home (view px, their
 * feet), on the grass `covers` leaves free: the tree beside the lobby's cast
 * (the last cover), on its left when there's room, the snowman on the other
 * side, and pines as far from everything as the view allows. With no lobby
 * (the title), on either side of "press start" (`title`: the logo's box and
 * the prompt's, last), clear of both.
 */
export const arrange = (covers: readonly Box[] | null, w: number, h: number, title: readonly Box[] | null = null): { kind: DecorKind; x: number; y: number }[] => {
  const out: { kind: DecorKind; x: number; y: number }[] = []
  const blocks: Box[] = covers ? [...covers] : title ? [...title] : []
  const cast = covers?.[covers.length - 1]
  const prompt = title?.[title.length - 1]
  const anchor =
    cast ? { x: (cast.left + cast.right) / 2, y: cast.bottom }
    : prompt ? { x: (prompt.left + prompt.right) / 2, y: prompt.bottom }
    : { x: w / 2, y: Math.round(h * 0.5 + Math.min(h * 0.22, 80)) }
  const fits = (kind: DecorKind, x: number, y: number) => {
    const b = boxOf(kind, x, y)
    return b.left >= 2 && b.right <= w - 2 && b.top >= 2 && b.bottom <= h - 2 && !touches(blocks, b, GAP)
  }
  /** Puts `kind` on the free spot `cost` likes best (lowest); nowhere when none is free. */
  const put = (kind: DecorKind, cost: (x: number, y: number) => number) => {
    let best: Vec | null = null
    let low = Infinity
    for (let y = BODY[kind].tall + 2; y <= h - 4; y += CELL) {
      for (let x = BODY[kind].half + 2; x <= w - BODY[kind].half - 2; x += CELL) {
        if (!fits(kind, x, y)) continue
        const c = cost(x, y)
        if (c < low) {
          low = c
          best = { x, y }
        }
      }
    }
    if (!best) return
    out.push({ kind, ...best })
    blocks.push(boxOf(kind, best.x, best.y))
  }
  const near = (x: number, y: number) => Math.abs(x - anchor.x) + Math.abs(y - anchor.y) * 1.6
  if (cast) {
    put('tree', (x, y) => near(x, y) + (x > anchor.x ? 18 : 0))
    const tree = out[0]
    // The snowman on the side the tree isn't.
    put('snowman', (x, y) => near(x, y) + (tree && x > anchor.x === tree.x > anchor.x ? 70 : 0))
  } else {
    // The title: the tree and the snowman on either side of "press start", under the logo.
    const aside = prompt ? (prompt.right - prompt.left) / 2 + GAP : Math.min(76, w / 2 - 28)
    put('tree', (x, y) => Math.abs(x - (anchor.x - aside - BODY.tree.half)) + Math.abs(y - (anchor.y + 6)) * 1.2)
    put('snowman', (x, y) => Math.abs(x - (anchor.x + aside + BODY.snowman.half)) + Math.abs(y - (anchor.y + 2)) * 1.2)
  }
  // Pines where the view is emptiest: each as far as it can get from what's placed, the cast and the others.
  const pines = clamp(Math.round((w * h) / 38000), 2, 4)
  for (let i = 0; i < pines; i++) {
    const others = [...out.map((d) => ({ x: d.x, y: d.y - 20 })), { x: anchor.x, y: anchor.y - 20 }]
    put(i % 2 === 0 ? 'pineLights' : 'pine', (x, y) => -Math.min(...others.map((o) => Math.hypot(o.x - x, (o.y - (y - 20)) * 1.3))))
  }
  return out
}

/** The height (view px) the lobby leaves freest for something `tall` px high crossing the whole view, nearest `want`. */
const freeLane = (covers: readonly Box[] | null, w: number, h: number, tall: number, want: number) => {
  if (!covers) return want
  let best = want
  let most = -1
  for (let y = tall + 4; y <= h - 8; y += 6) {
    let free = 0
    for (let x = 8; x < w; x += 12) if (!touches(covers, { left: x - 6, right: x + 6, top: y - tall, bottom: y }, 0)) free++
    const score = free / (w / 12) - (Math.abs(y - want) / h) * 2.2
    if (score > most) {
      most = score
      best = y
    }
  }
  return best
}

/** How far (px) a piece placed again may land from where one of its kind stood and still be the same one, never faded in again. */
const STEADY = 3

/**
 * Places the winter's pieces for the view at home when the lobby's covers or
 * the view changed (`covers` null: no lobby, the title or a trip, which keeps
 * what a lobby placed). `cam` is the camera's top-left resting at home, `time`
 * the scene's. Returns true when it placed them anew.
 */
export const placeWinter = (winter: Winter, covers: readonly Box[] | null, w: number, h: number, cam: Vec, time: number) => {
  const p = winter.placed
  // A lobby that hasn't measured itself or its cast yet says nothing, nor does a title still measuring its logo: what stands stays.
  const cast = covers?.[covers.length - 1]
  if (covers ? !cast || cast.right - cast.left < 8 : winter.title === 'wait') return false
  const title = covers ? null : winter.title === 'wait' ? null : winter.title
  // With no lobby and off the title (a trip, another screen over the meadow), what a lobby placed stays.
  if (p && p.w === w && p.h === h && (covers ? p.covers === covers : title === null || p.title === title)) return false
  winter.placed = { covers, title, w, h }
  const before = winter.decor
  winter.decor = arrange(covers, w, h, title).map((d, i) => {
    const x = d.x + cam.x
    const y = d.y + cam.y
    // Only a new spot fades in: a piece placed again where one of its kind stood (a measure a pixel off) stays in view (WAV-307).
    const stood = before.find((o) => o.kind === d.kind && Math.abs(o.x - x) <= STEADY && Math.abs(o.y - y) <= STEADY)
    return { kind: d.kind, x, y, at: stood ? stood.at : time, id: i }
  })
  winter.lane = freeLane(covers, w, h, 44, Math.round(h * 0.36))
  winter.around.key = ''
  return true
}

/** What the winter's pieces keep the meadow's walkers off at home (view px for a camera at `cam`): each one's foot. */
export const winterBlocks = (winter: Winter, cam: Vec): Box[] =>
  winter.decor.map((d) => ({ left: d.x - cam.x - BODY[d.kind].foot, right: d.x - cam.x + BODY[d.kind].foot, top: d.y - cam.y - 8, bottom: d.y - cam.y + 1 }))

/* ---------------- Scattered across the meadow ---------------- */

const SCATTER_CELL = 104

/** Pines and snowmen scattered by world cell around a `w`×`h` view, off the paths, the places and the view at home (which has its own). */
const scattered = (winter: Winter, camX: number, camY: number, w: number, h: number): Decor[] => {
  const x0 = Math.floor((camX - 40) / SCATTER_CELL)
  const x1 = Math.floor((camX + w + 40) / SCATTER_CELL)
  const y0 = Math.floor(camY / SCATTER_CELL)
  const y1 = Math.floor((camY + h + 60) / SCATTER_CELL)
  const key = `${x0},${y0},${x1},${y1},${w},${h}`
  if (winter.around.key === key) return winter.around.items
  const items: Decor[] = []
  // The view at home, and a tree's height below it.
  const home = { left: winter.home.x - w / 2 - 24, right: winter.home.x + w / 2 + 24, top: winter.home.y - h / 2 - 8, bottom: winter.home.y + h / 2 + 58 }
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const roll = hash2(cx, cy, 1225)
      if (roll > 0.44) continue
      const x = Math.round(cx * SCATTER_CELL + 18 + hash2(cx, cy, 1226) * (SCATTER_CELL - 36))
      const y = Math.round(cy * SCATTER_CELL + 18 + hash2(cx, cy, 1227) * (SCATTER_CELL - 36))
      if (x > home.left && x < home.right && y > home.top && y < home.bottom) continue
      if (winter.keep.some((k) => ((x - k.x) / k.rx) ** 2 + ((y - k.y) / k.ry) ** 2 < 1)) continue
      if (meadowPath(x, y) || meadowPath(x - 10, y) || meadowPath(x + 10, y) || meadowPath(x, y - 6)) continue
      items.push({ kind: roll < 0.14 ? 'pineLights' : roll < 0.32 ? 'pine' : 'snowman', x, y, at: -9, id: 100 + ((cx * 31 + cy * 17) & 1023) })
    }
  }
  winter.around = { key, items }
  return items
}

/* ---------------- Footprints ---------------- */

/** A footprint (world px): `across` when its walker went sideways, `ahead` when it went right or down, so its toe points the way. */
type Print = { x: number; y: number; at: number; across: boolean; ahead: boolean }

const PRINT = { stride: 7, life: 12, max: 220 } as const

/**
 * Leaves the footprints of whoever walks the snow: one every `stride` px,
 * left foot then right, only where the snow lies thick. None on a lean frame.
 */
export const stepWinter = (winter: Winter, walkers: readonly { id: number; x: number; y: number; goneAt?: number | null }[], time: number) => {
  while (winter.prints.length > 0 && time - winter.prints[0]!.at > PRINT.life) winter.prints.shift()
  if (detail.lean) {
    if (winter.prints.length > 0) winter.prints.length = 0
    return
  }
  for (const wd of walkers) if (wd.goneAt == null) tread(winter, wd.id, wd.x, wd.y, time)
  if (winter.trod.size > 96) winter.trod.clear()
}

/** One walker's step: a footprint once it has gone a stride since its last. */
const tread = (winter: Winter, id: number, x: number, y: number, time: number) => {
  const last = winter.trod.get(id)
  if (!last) return void winter.trod.set(id, { x, y, left: false })
  const dx = x - last.x
  const dy = y - last.y
  const far = Math.hypot(dx, dy)
  if (far < PRINT.stride) return
  // A walker that jumped (a new one under an old id) starts over.
  if (far < 40 && snowAt(winter.look, x, y)) {
    const side = last.left ? 2 : -2
    const across = Math.abs(dx) > Math.abs(dy)
    winter.prints.push({ x: Math.round(x - (dy / far) * side), y: Math.round(y + (dx / far) * side), at: time, across, ahead: across ? dx > 0 : dy > 0 })
    if (winter.prints.length > PRINT.max) winter.prints.shift()
  }
  last.x = x
  last.y = y
  last.left = !last.left
}

const PRINT_SHADES = ['#a3b6d6', '#b9c8e0', '#d2deee'] as const

const drawPrints = (ctx: Ctx, winter: Winter, camX: number, camY: number, time: number) => {
  for (const p of winter.prints) {
    const age = (time - p.at) / PRINT.life
    ctx.fillStyle = PRINT_SHADES[age < 0.45 ? 0 : age < 0.75 ? 1 : 2]!
    ctx.fillRect(p.x - camX, p.y - camY, 2, 2)
    // The toe, the way it walked.
    if (p.across) ctx.fillRect(p.x - camX + (p.ahead ? 2 : -1), p.y - camY, 1, 1)
    else ctx.fillRect(p.x - camX, p.y - camY + (p.ahead ? 2 : -1), 1, 1)
  }
}

/* ---------------- Drawing ---------------- */

const FADE = 0.4
const SHADE = 'rgba(40,60,110,0.22)'

const shade = lazy(() => {
  const canvas = createCanvas(37, 11)
  const ctx = context2d(canvas)
  ctx.fillStyle = SHADE
  for (let y = 0; y < 11; y++) {
    const half = Math.round(18 * Math.sqrt(1 - ((y - 5) / 5.5) ** 2))
    ctx.fillRect(18 - half, y, half * 2 + 1, 1)
  }
  return canvas
}, 'lobby')

/** The snow on the ground, the footprints in it and the shade under what stands on it: over the meadow's grass, under everything else. */
export const drawWinterGround = (ctx: Ctx, winter: Winter, camX: number, camY: number, w: number, h: number, time: number) => {
  drawSnowGround(ctx, winter.look, camX, camY, w, h)
  drawPrints(ctx, winter, camX, camY, time)
  const under = (d: Decor) => {
    const x = d.x - camX
    const y = d.y - camY
    if (x < -30 || x > w + 30 || y < -10 || y > h + 90) return
    // The pot and the sapling cast a small shade; a tree a wide one.
    const wide = d.kind === 'tree' ? (winter.stage < 2 ? 14 : 34) : d.kind === 'snowman' ? 22 : 26
    ctx.globalAlpha = Math.min(1, (time - d.at) / FADE)
    ctx.drawImage(shade(), Math.round(x - wide / 2), Math.round(y - 3), wide, 7)
  }
  for (const d of winter.decor) under(d)
  for (const d of scattered(winter, camX, camY, w, h)) under(d)
  ctx.globalAlpha = 1
}

/** The star's light on the grown tree and the lit pines' glow, by night. */
const lights = lazy(() => ({ star: glow(13, '#ffe98a', 0.5), pine: glow(15, '#ffcf8a', 0.16), tree: glow(24, '#ffcf8a', 0.16) }), 'lobby')

const pieces: Piece[] = []

/** What stands on the meadow in a `w`×`h` view at (camX, camY), for the meadow to sort among the walkers by their feet. The array is reused. */
export const winterPieces = (winter: Winter, camX: number, camY: number, w: number, h: number): readonly Piece[] => {
  pieces.length = 0
  const add = (d: Decor) => {
    if (d.x - camX < -40 || d.x - camX > w + 40 || d.y - camY < -10 || d.y - camY > h + 90) return
    pieces.push({
      y: d.y,
      draw: (ctx, cx, cy, time) => {
        const id = picOf(d.kind, winter.stage)
        drawNatalPic(ctx, id, d.x - cx, d.y - cy, time, Math.min(1, (time - d.at) / FADE), d.id)
        // The star on the grown tree shines, a slow pulse.
        if (id === 'tree5' && !detail.lean) {
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = 0.55 + Math.sin(time * 2.2) * 0.3
          blitCentered(ctx, lights().star, Math.round(d.x - cx), Math.round(d.y - cy - 73))
          ctx.globalAlpha = 1
          ctx.globalCompositeOperation = 'source-over'
        }
      },
    })
  }
  for (const d of winter.decor) add(d)
  for (const d of scattered(winter, camX, camY, w, h)) add(d)
  return pieces
}

/* ---------------- The Christmas Night ---------------- */

/** The night's blue over the meadow (multiplied), and the aurora's ribbons: each one's color, where it hangs (share of the view's height) and its beat. */
const NIGHT = '#a4b2e4'
const RIBBONS = [
  { color: '#40f096', at: 0.03, beat: 0 },
  { color: '#46d6f0', at: 0.11, beat: 2.1 },
  { color: '#b074f6', at: 0.19, beat: 4.4 },
] as const
/** A ribbon's light from its bright lower edge up: how tall each band is (share of the ribbon) and how strong. */
const BANDS = [
  [0.14, 0.85],
  [0.26, 0.6],
  [0.3, 0.34],
  [0.3, 0.14],
] as const

/** How far from home (world px) the aurora has faded out: on the way to a place it gives way, so its ribbons never lie over a building. */
const AURORA_REACH = 150

/** The night sky's dark over the top of the view, which the aurora glows against: bands from the top edge down, each `SKY_BAND` of the view's height. */
const SKY = '#161a4e'
const SKY_BANDS = [0.4, 0.33, 0.26, 0.19, 0.12, 0.06] as const
const SKY_BAND = 0.055

const drawAurora = (ctx: Ctx, w: number, h: number, time: number, strong: number) => {
  ctx.fillStyle = SKY
  const deep = Math.ceil(h * SKY_BAND)
  for (const [i, alpha] of SKY_BANDS.entries()) {
    ctx.globalAlpha = alpha * strong
    ctx.fillRect(0, i * deep, w, deep)
  }
  // Columns of light, wider on a lean frame.
  const step = detail.lean ? 6 : 3
  for (const r of RIBBONS) {
    ctx.fillStyle = r.color
    for (let x = 0; x < w; x += step) {
      const sway = Math.sin(x * 0.011 + time * 0.22 + r.beat) * h * 0.035 + Math.sin(x * 0.033 - time * 0.37 + r.beat * 1.7) * 5
      const bottom = Math.round(h * r.at + 30 + sway)
      const tall = 38 + Math.sin(x * 0.019 + time * 0.45 + r.beat * 0.8) * 14 + Math.sin(x * 0.07 + time * 0.9) * 4
      // Curtains: columns brighten and dim along the ribbon.
      const lit = (0.55 + 0.45 * Math.sin(x * 0.045 + time * 0.6 + r.beat * 2.3)) * strong
      let y = bottom
      for (const [share, strength] of BANDS) {
        const band = Math.max(1, Math.round(tall * share))
        ctx.globalAlpha = strength * lit
        ctx.fillRect(x, y - band, step, band)
        y -= band
      }
    }
  }
  ctx.globalAlpha = 1
}

/** Delibird's sleigh: how often it crosses (s), how long a crossing takes and where each Stantler runs ahead of it (px from the sleigh's feet). */
const FLIGHT = { every: 26, time: 9, first: 3, team: [36, 60] } as const
/** The row of the sleigh's canvas its side starts at: drawn again over Delibird, so it sits inside. */
const SLEIGH_SIDE = 22

/**
 * Delibird in its sleigh behind two Stantler, with the sleigh's feet at (x, y):
 * parked (`run` false) or at a run, the Stantler galloping. Shared by the
 * sleigh stop (`render/sleighStop.ts`).
 */
export const drawSleighTeam = (ctx: Ctx, x: number, y: number, time: number, run: boolean, rider = true) => {
  const stag = loadedSprites(STANTLER)
  const bird = loadedSprites(DELIBIRD)
  const sleigh = pic('sleigh')
  const east: Dir8 = 2
  // The reins, from the sleigh's front to each Stantler's collar.
  if (stag && sleigh) {
    ctx.fillStyle = '#6a4424'
    for (let px = x + 17; px < x + FLIGHT.team[1] - 6; px += 2) ctx.fillRect(px, y - 12 + Math.round(Math.sin(((px - x - 17) / (FLIGHT.team[1] - 23)) * Math.PI) * 2), 1, 1)
  }
  if (stag) {
    for (const [i, ahead] of FLIGHT.team.entries()) {
      const bob = run ? Math.round(Math.sin(time * 9 + i * 1.6) * 1.5) : 0
      drawPokemon(ctx, stag, run ? 'Walk' : 'Idle', east, time * (run ? 1.7 : 1) + i * 0.3, x + ahead, y - 2 + bob)
    }
  }
  if (!sleigh) return
  const { foot } = PICS.sleigh
  ctx.drawImage(sleigh.canvas, x - foot.x, y - foot.y)
  if (rider && bird) {
    drawPokemon(ctx, bird, 'Idle', east, time, x + 4, y - 7)
    ctx.drawImage(sleigh.canvas, 0, SLEIGH_SIDE, sleigh.canvas.width, sleigh.canvas.height - SLEIGH_SIDE, x - foot.x, y - foot.y + SLEIGH_SIDE, sleigh.canvas.width, sleigh.canvas.height - SLEIGH_SIDE)
  }
}

const drawFlight = (ctx: Ctx, winter: Winter, w: number, time: number) => {
  const asked = (time - winter.flyAt) / FLIGHT.time
  const k = asked >= 0 && asked <= 1 ? asked : time < FLIGHT.first ? -1 : ((time - FLIGHT.first) % FLIGHT.every) / FLIGHT.time
  if (k < 0 || k > 1) return
  const x = Math.round(-150 + k * (w + 300))
  const y = Math.round(winter.lane - Math.sin(k * Math.PI) * 10 + Math.sin(time * 2.4) * 2)
  // Stardust behind the runners.
  if (!detail.lean) {
    for (let i = 0; i < 18; i++) {
      const back = 18 + i * 7 + hash2(i, 3, 1224) * 6
      const drift = Math.sin(time * 3 + i * 1.3) * 3 + i * 0.5
      if ((time * 5 + i * 0.7) % 1 > 0.75) continue
      ctx.fillStyle = i % 3 === 0 ? '#ffe98a' : '#ffffff'
      const size = i < 6 ? 2 : 1
      ctx.fillRect(Math.round(x - back), Math.round(y - 6 + drift), size, size)
    }
  }
  drawSleighTeam(ctx, x, y, time, true)
}

/** What comes over everyone, last: on the Christmas Night the dusk, the lights' glow, the aurora and Delibird's sleigh; from the second week the cold's omen; then the snow in the air, thicker as the days go. */
export const drawWinterSky = (ctx: Ctx, winter: Winter, camX: number, camY: number, w: number, h: number, time: number) => {
  if (winter.night) {
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = NIGHT
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    const glows = lights()
    const lit = (d: Decor) => {
      if (d.kind === 'pineLights') blitCentered(ctx, glows.pine, d.x - camX, d.y - camY - 26)
      else if (d.kind === 'tree' && winter.stage >= 4) blitCentered(ctx, glows.tree, d.x - camX, d.y - camY - 36)
    }
    for (const d of winter.decor) lit(d)
    for (const d of scattered(winter, camX, camY, w, h)) lit(d)
    ctx.globalCompositeOperation = 'source-over'
    const strong = 1 - Math.min(1, Math.hypot(camX + w / 2 - winter.home.x, camY + h / 2 - winter.home.y) / AURORA_REACH)
    if (strong > 0.02) drawAurora(ctx, w, h, time, strong)
    drawFlight(ctx, winter, w, time)
  }
  if (winter.omen) drawColdOmen(ctx, w, h, time, winter.night)
  drawSnow(ctx, w, h, time, 1.3 + winter.depth * 0.9)
}
