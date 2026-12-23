import { blitEllipse, canvasCache, context2d, createCanvas, onCanvasReset } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { fits } from '../game/arenaFloor'
import type { ArenaShape, Circle, FloorPlan } from '../data/arenas'
import { domainOf, type ArenaTransform, type LegendDomain, type ThreatKind } from '../data/domains'
import { ARENAS, RIFT, type ArenaTheme, type RiftLegend } from '../data/rifts'
import { perBeast } from '../data/ultraBeasts'
import { composePlan, transformStage } from '../game/domainRules'
import type { DomainState } from '../game/domain'
import { riftDomain, type RiftArena, type RiftPortal } from '../game/rift'
import type { Game } from '../game/types'
import { FACES, lavaColor, mix, PATTERNS, PRISM, rgb } from './rift'
import { shade } from './sculpt'
import { dashedRing } from './strokes'

type Ctx = CanvasRenderingContext2D

/**
 * A legendary's domain on screen (`game/domain.ts`): its floor, baked in
 * 128 px chunks as they come into view (a domain is far bigger than the
 * screen, and a phone shouldn't hold all of it at once), the arena's
 * transforms (baked once each, blinking through their warning), the threat
 * rising behind the crossing, the rubble that seals the way back, and the
 * huge tear of its portal on the map.
 */

const CHUNK = 128
/** Px of floor read around a chunk: the platform's side under a south edge reaches `FACE` below it, its rim 2 px. */
const FACE = 14
const APRON = FACE + 3

type Painter = { domain: LegendDomain; plan: FloorPlan; theme: ArenaTheme; legend: RiftLegend; box: { x0: number; y0: number; x1: number; y1: number } }

const boxOf = (shapes: readonly ArenaShape[]) => {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const s of shapes) {
    if (s.kind === 'circle') {
      x0 = Math.min(x0, s.x - s.r)
      y0 = Math.min(y0, s.y - s.r)
      x1 = Math.max(x1, s.x + s.r)
      y1 = Math.max(y1, s.y + s.r)
    } else {
      for (const [x, y] of s.pts) {
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
      }
    }
  }
  return { x0, y0, x1, y1 }
}

const painters = new Map<RiftLegend, Painter>()

/** How a legendary's domain floor is painted: its whole floor (crossing and arena, before any transform), colors and extent. */
const painterOf = (legend: RiftLegend): Painter | null => {
  const known = painters.get(legend)
  if (known) return known
  const domain = domainOf(legend)
  if (!domain) return null
  const plan = composePlan(domain, false, [])
  const painter = { domain, plan, theme: ARENAS[legend], legend, box: boxOf(plan.floor) }
  painters.set(legend, painter)
  return painter
}

/** Whether (x, y) (domain px) is in any of `shapes`, skipping those whose box is far. */
const inAny = (shapes: readonly ArenaShape[] | undefined, x: number, y: number) => shapes?.some((s) => fits(s, x, y, 0)) ?? false

/** The color of a floor pixel at domain (x, y): the arena's pattern around its center, the crossing's elsewhere, water and islands over it. */
const floorColor = (p: Painter, x: number, y: number, inArena: boolean) => {
  const { domain, theme, plan } = p
  const [ax, ay] = domain.arena.at
  let color = inArena ? PATTERNS[domain.arena.pattern](x - ax, y - ay, theme) : PATTERNS[domain.crossing.pattern](x, y, theme)
  if (inAny(plan.shallow, x, y) && !inAny(plan.islands, x, y)) {
    const ripple = Math.abs(((Math.sqrt(x * x + y * y) + hash2(Math.floor(x / 16), Math.floor(y / 16), 4) * 9) % 13) - 6) < 0.5 && hash2(x >> 3, y >> 3, 5) < 0.5
    color = ripple ? '#88c8e8' : mix(color, '#2878b0', 0.62)
  }
  if (plan.lava?.length) color = lavaColor(plan, x, y, color)
  if (plan.ice?.length && inAny(plan.ice, x, y)) color = iceColor(x, y, !inAny(plan.ice, x, y - 1.5) || !inAny(plan.ice, x - 1.5, y))
  return color
}

/** Ground frozen over (a floor plan's `ice`): glassy blue with long streaks of sheen across it and a bright lip where it starts (`rim`). */
const iceColor = (x: number, y: number, rim: boolean) => {
  if (rim) return '#f4fbff'
  const streak = Math.abs(((x * 0.6 + y + hash2(Math.floor(x / 24), Math.floor(y / 24), 71) * 30 + 4000) % 17) - 8.5)
  if (streak < 0.7 && hash2(Math.floor(x / 5), Math.floor(y / 5), 72) < 0.7) return '#ffffff'
  if (hash2(Math.floor(x), Math.floor(y), 73) > 0.992) return '#ffffff'
  return streak > 6.4 ? '#8cc8ec' : hash2(Math.floor(x / 9), Math.floor(y / 7), 74) < 0.5 ? '#b8e0f8' : '#a8d8f4'
}

/** How deep (x, y) is inside the nearest of `holes`, px (negative: outside them all). */
const holeDepth = (holes: readonly Circle[], x: number, y: number) => {
  let best = -Infinity
  for (const h of holes) best = Math.max(best, h.r - Math.sqrt((x - h.x) * (x - h.x) + (y - h.y) * (y - h.y)))
  return best
}

type HoleLook = (x: number, y: number, depth: number) => string | null

/** Deep water rolling in waves (Kyogre's pool, and any domain without its own look). */
const waterHole: HoleLook = (x, y) => {
  const wave = Math.abs(((y + Math.sin(x / 9) * 2.5 + 4000) % 10) - 5) < 0.6 && hash2(Math.floor(x / 14), Math.floor(y / 10), 1) < 0.7
  return wave ? '#3890c0' : hash2(Math.floor(x), Math.floor(y), 2) < 0.5 ? '#0c3450' : '#0e3a58'
}

/** A lava lake: a dark crust at its rim, then bright flowing magma. */
const lavaHole: HoleLook = (x, y, depth) => {
  if (depth < 2.5) return '#a02808'
  const flow = hash2(Math.floor((x + y * 0.3) / 6), Math.floor(y / 4), 6)
  return depth < 5 ? '#e85818' : flow < 0.3 ? '#f8e060' : flow < 0.75 ? '#f89830' : '#e86020'
}

/** What a domain's holes are, by legendary; null leaves the pixel clear, so the backdrop (Rayquaza's open sky) shows through. */
/** A crevasse in old ice: blue walls going down into the dark. */
const crevasse: HoleLook = (x, y, depth) => (depth < 2 ? '#3c6ca0' : depth < 5 ? '#1c3c70' : hash2(Math.floor(x / 3), Math.floor(y / 5), 9) < 0.12 ? '#16305c' : '#0a1830')

const HOLES: Partial<Record<RiftLegend, HoleLook>> = {
  groudon: lavaHole,
  kyurem: crevasse,
  rayquaza: () => null,
  darkrai: () => null,
  // Ultra Space shows through the gaps in its glass.
  ...perBeast((): HoleLook => () => null),
}

/** Bakes chunk (cx, cy) of a domain's floor, or null when it holds no floor at all. */
const bakeChunk = (p: Painter, cx: number, cy: number) => {
  const x0 = cx * CHUNK
  const y0 = cy * CHUNK
  const { box } = p
  if (x0 > box.x1 + APRON || y0 > box.y1 + APRON || x0 + CHUNK < box.x0 - APRON || y0 + CHUNK < box.y0 - APRON) return null
  const W = CHUNK + APRON * 2
  const floorShapes = p.plan.floor.filter((s) => {
    const b = boxOf([s])
    return !(b.x0 > x0 + CHUNK + APRON || b.y0 > y0 + CHUNK + APRON || b.x1 < x0 - APRON || b.y1 < y0 - APRON)
  })
  if (floorShapes.length === 0) return null
  const [ax, ay] = p.domain.arena.at
  const arenaShapes = p.domain.arena.floor.map((s) => (s.kind === 'circle' ? { ...s, x: s.x + ax, y: s.y + ay } : { ...s, pts: s.pts.map(([x, y]) => [x + ax, y + ay] as const) }))
  const holes = p.plan.holes ?? []
  const mask = new Uint8Array(W * W)
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const x = x0 - APRON + px + 0.5
      const y = y0 - APRON + py + 0.5
      mask[py * W + px] = floorShapes.some((s) => fits(s, x, y, 0)) && !holes.some((h) => fits(h, x, y, 0)) ? 1 : 0
    }
  }
  const at = (px: number, py: number) => px >= 0 && py >= 0 && px < W && py < W && mask[py * W + px] === 1
  const canvas = createCanvas(CHUNK, CHUNK)
  const ctx = context2d(canvas)
  const img = ctx.createImageData(CHUNK, CHUNK)
  const faces = FACES[p.legend]
  const [light, dark] = p.theme.wall
  let any = false
  for (let py = 0; py < CHUNK; py++) {
    for (let px = 0; px < CHUNK; px++) {
      const mx = px + APRON
      const my = py + APRON
      const x = x0 + px + 0.5
      const y = y0 + py + 0.5
      let color: string | null = null
      if (!at(mx, my)) {
        let k = 0
        for (let d = 1; d <= FACE && !k; d++) if (at(mx, my - d)) k = d
        if (k) color = shade(faces, 0.9 - k / FACE + (k % 4 === 0 ? -0.25 : 0) + (hash2(Math.floor(x) >> 2, k, 3) - 0.5) * 0.2, Math.floor(x), Math.floor(y))
        else {
          const depth = holeDepth(holes, x, y)
          // Over open space a hole goes straight through: the void, with a star or two.
          if (depth >= 0 && p.domain.backdrop === 'space') color = hash2(Math.floor(x), Math.floor(y), 8) > 0.992 ? p.theme.motes : p.theme.void
          else if (depth >= 0) color = (HOLES[p.legend] ?? waterHole)(x, y, depth)
        }
      } else {
        let near = 0
        for (let d = 1; d <= 2 && !near; d++) if (!at(mx + d, my) || !at(mx - d, my) || !at(mx, my + d) || !at(mx, my - d)) near = d
        color = near === 1 ? light : near === 2 ? dark : floorColor(p, x, y, arenaShapes.some((s) => fits(s, x, y, 0)))
      }
      if (!color) continue
      any = true
      const [r, g, b] = rgb(color)
      const i = (py * CHUNK + px) * 4
      img.data[i] = r
      img.data[i + 1] = g
      img.data[i + 2] = b
      img.data[i + 3] = 255
    }
  }
  if (!any) return null
  ctx.putImageData(img, 0, 0)
  return canvas
}

/**
 * Baked chunks by `legend:cx:cy` (null: nothing there), least recently drawn first. Dropped when the
 * domain is left (`warmDomain`).
 */
const chunks = canvasCache<string, HTMLCanvasElement | null>('shared', 'owned')
const chunkKey = (legend: RiftLegend, cx: number, cy: number) => `${legend}:${cx}:${cy}`

/** Chunks kept past what the view and the screen ahead `warmDomain` bakes touch, so turning back doesn't bake again. */
const SPARE_CHUNKS = 8

/**
 * How many chunks stay baked for a `w`×`h` view: what it and the screen ahead touch, and a few spare.
 * Without a cap a long fight kept every chunk it walked over (40-odd canvases for Ho-Oh's).
 */
const chunkCap = (w: number, h: number) => (Math.ceil(w / CHUNK) + 1) * (Math.ceil((h * 2) / CHUNK) + 1) + SPARE_CHUNKS
let cap = chunkCap(480, 270)

const chunkOf = (p: Painter, cx: number, cy: number) => {
  const key = chunkKey(p.legend, cx, cy)
  if (chunks.has(key)) {
    const hit = chunks.get(key) ?? null
    chunks.delete(key)
    chunks.set(key, hit)
    return hit
  }
  const c = bakeChunk(p, cx, cy)
  chunks.set(key, c)
  for (const [old, chunk] of chunks) {
    if (chunks.size <= cap) break
    chunks.delete(old)
    freeCanvas(chunk)
  }
  return c
}

/** Chunks a frame may bake when they're missing on screen (the rest wait for idle time or the next frame). */
const FRAME_BUDGET = 2

/* ---------------- Transforms ---------------- */

/** A baked transform; a crumble over the open sky also keeps `sky`, a mask of where the floor is gone (the sky shows through it). */
type Baked = { canvas: HTMLCanvasElement; x: number; y: number; sky?: HTMLCanvasElement }
/**
 * Baked transforms, keyed by the domains' own data: dropped with every other canvas on a GPU reset,
 * and freed as the domain is left (`warmDomain`). Kept for the session, each rift fought in left
 * its arena-sized floods, lava and crumbles behind for the rest of the run.
 */
const transforms = new Map<ArenaTransform, Baked>()
onCanvasReset(
  () => transforms.clear(),
  () => transforms,
)

/** Frees canvases right away (sized to 0×0), without waiting for the garbage collector. */
const freeCanvas = (c: HTMLCanvasElement | null | undefined) => {
  if (c) c.width = c.height = 0
}

/** Frees the domain's baked floor and transforms: nothing draws them once it's left, and coming back bakes them again. */
const dropDomainArt = () => {
  for (const c of chunks.values()) freeCanvas(c)
  chunks.clear()
  for (const b of transforms.values()) {
    freeCanvas(b.canvas)
    freeCanvas(b.sky)
  }
  transforms.clear()
}

/** Bakes what a transform turns the arena into: flood water around its islands, lava around its cool spots, or the holes it crumbles. */
const bakeTransform = (p: Painter, t: ArenaTransform): Baked => {
  const area = t.kind === 'crumble' ? t.spare : t.area
  const b = boxOf(area)
  const x0 = Math.floor(b.x0)
  const y0 = Math.floor(b.y0)
  const w = Math.ceil(b.x1) - x0 + 1
  const h = Math.ceil(b.y1) - y0 + 8
  const floor = p.domain.arena.floor
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const img = ctx.createImageData(w, h)
  const open = t.kind === 'crumble' && p.domain.backdrop === 'sky'
  const mask = open ? new Uint8ClampedArray(w * h * 4) : null
  const islandSide = mix(p.theme.wall[1], '#000000', 0.35)
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = x0 + px + 0.5
      const y = y0 + py + 0.5
      if (!floor.some((s) => fits(s, x, y, 0))) continue
      let color: string | null = null
      if (t.kind === 'crumble') {
        if (t.spare.some((s) => fits(s, x, y, 0))) {
          color = crumbleColor(p, t.spare, x, y)
          if (color === null && mask) mask.fill(255, (py * w + px) * 4, (py * w + px) * 4 + 4)
        }
      } else if (t.area.some((s) => fits(s, x, y, 0))) {
        const spared = t.spare.some((s) => fits(s, x, y, 0))
        if (t.kind === 'flood') {
          if (spared) continue
          // Islands rise a few px out of the water: their side shows under the south shore, foam all round.
          const side = t.spare.some((s) => fits(s, x, y - 4, 0) && y > s.y)
          const shore = t.spare.some((s) => fits(s, x, y, -2))
          const ripple = Math.abs(((Math.sqrt(x * x + y * y) + hash2(Math.floor(x / 16), Math.floor(y / 16), 4) * 9) % 13) - 6) < 0.5 && hash2(Math.floor(x) >> 3, Math.floor(y) >> 3, 5) < 0.5
          color = side ? islandSide : shore ? '#d8f0f8' : ripple ? '#68b0e0' : hash2(Math.floor(x), Math.floor(y), 9) < 0.5 ? '#1c5c94' : '#1e6098'
        } else {
          if (spared) continue
          const flow = hash2(Math.floor((x + y * 0.3) / 6), Math.floor(y / 4), 6)
          color = t.spare.some((s) => fits(s, x, y, -2)) ? '#a02808' : flow < 0.35 ? '#f8e060' : '#f89830'
        }
      }
      if (!color) continue
      const [r, g, bl] = rgb(color)
      const i = (py * w + px) * 4
      img.data[i] = r
      img.data[i + 1] = g
      img.data[i + 2] = bl
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  if (!mask) return { canvas, x: x0, y: y0 }
  const sky = createCanvas(w, h)
  context2d(sky).putImageData(new ImageData(mask, w, h), 0, 0)
  return { canvas, x: x0, y: y0, sky }
}

/** Where the floor fell away: the platform's broken side under the north rim, then what lies below (the sky's blue and clouds, or the void). */
const crumbleColor = (p: Painter, spare: readonly Circle[], x: number, y: number): string | null => {
  for (let k = 1; k <= 8; k++) {
    if (spare.some((s) => fits(s, x, y - k, 0))) continue
    return shade(FACES[p.legend], 0.9 - k / 8 + (hash2(Math.floor(x) >> 2, k, 3) - 0.5) * 0.25, Math.floor(x), Math.floor(y))
  }
  // Over the open sky the hole stays clear: the sky is drawn through its mask (`drawTransform`).
  return p.domain.backdrop === 'sky' ? null : p.theme.void
}

const transformOf = (p: Painter, t: ArenaTransform) => {
  let baked = transforms.get(t)
  if (!baked) transforms.set(t, (baked = bakeTransform(p, t)))
  return baked
}

/* ---------------- Drawing ---------------- */

const MOTE_TILE = 128
const MOTES = 18

const ROCK_TILE = 96

/** Cave rock past the floor: blotches of the void's color, cracks and wet glints, tiled with the world. */
const rockTile = (theme: ArenaTheme) => {
  const canvas = createCanvas(ROCK_TILE, ROCK_TILE)
  const ctx = context2d(canvas)
  const img = ctx.createImageData(ROCK_TILE, ROCK_TILE)
  const dark = mix(theme.void, '#000000', 0.3)
  const mid = mix(theme.void, theme.floor[2], 0.45)
  const light = mix(theme.void, theme.floor[0], 0.35)
  for (let y = 0; y < ROCK_TILE; y++) {
    for (let x = 0; x < ROCK_TILE; x++) {
      // Wrapped noise, so the tile repeats seamlessly.
      const n = hash2(Math.floor(x / 8) % (ROCK_TILE / 8), Math.floor(y / 6) % (ROCK_TILE / 6), 11) * 0.6 + hash2(Math.floor(x / 3) % (ROCK_TILE / 3), Math.floor(y / 3) % (ROCK_TILE / 3), 12) * 0.4
      const crack = hash2(x, y, 13) < 0.012
      const glint = hash2(x, y, 14) > 0.997
      const [r, g, b] = rgb(glint ? theme.motes : crack ? dark : n > 0.68 ? light : n > 0.42 ? mid : theme.void)
      const i = (y * ROCK_TILE + x) * 4
      img.data[i] = r
      img.data[i + 1] = g
      img.data[i + 2] = b
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

const rockTiles = canvasCache<RiftLegend, HTMLCanvasElement>()

/** Volcanic rock past a magma domain's floor: dark and calm, with a rare ember glinting in it. */
const MAGMA_ROCK: ArenaTheme = { floor: ['#3c1e14', '#2c140c', '#2a140e'], wall: ['#f89038', '#a03810'], void: '#140604', motes: '#f86820' }

/** The open sky under the Sky Pillar: its blues and its clouds. */
const SKY = { blue: '#3a64a8', cloud: '#c8d8f0', light: '#f0f8ff', shadow: '#8ca8d8' } as const

const CLOUD_TILE = 192

/** A tile of puffy clouds seen from above, each a few overlapping lumps with a shadowed belly; `seed` varies the layer. */
const cloudTile = (seed: number) => {
  const canvas = createCanvas(CLOUD_TILE, CLOUD_TILE)
  const ctx = context2d(canvas)
  for (let i = 0; i < 5; i++) {
    const cx = Math.floor(hash2(i, 1, seed) * CLOUD_TILE)
    const cy = Math.floor(hash2(i, 2, seed) * CLOUD_TILE)
    for (let j = 0; j < 5; j++) {
      const rx = 8 + Math.floor(hash2(i, j + 3, seed) * 10)
      const x = cx + (j - 2) * 9
      const y = cy + Math.floor((hash2(i, j + 9, seed) - 0.5) * 8)
      // Drawn in every wrapped copy that touches the tile, so it repeats seamlessly.
      for (const ox of [-CLOUD_TILE, 0, CLOUD_TILE]) {
        for (const oy of [-CLOUD_TILE, 0, CLOUD_TILE]) {
          blitEllipse(ctx, rx, Math.round(rx * 0.55), SKY.shadow, x + ox, y + oy + 2)
          blitEllipse(ctx, rx, Math.round(rx * 0.5), SKY.cloud, x + ox, y + oy)
          blitEllipse(ctx, Math.max(2, rx - 4), Math.max(1, Math.round(rx * 0.3)), SKY.light, x + ox - 2, y + oy - 2)
        }
      }
    }
  }
  return canvas
}

const cloudTiles = canvasCache<number, HTMLCanvasElement>()

/** Two layers of clouds drifting far below at their own parallax, over the sky's blue; (sx, sy) is where on screen the target's corner sits. */
const drawSky = (ctx: Ctx, camX: number, camY: number, w: number, h: number, t: number, sx = 0, sy = 0) => {
  ctx.fillStyle = SKY.blue
  ctx.fillRect(0, 0, w, h)
  for (const [seed, depth, drift] of [[31, 0.3, 4], [37, 0.55, 9]] as const) {
    let tile = cloudTiles.get(seed)
    if (!tile) cloudTiles.set(seed, (tile = cloudTile(seed)))
    const x0 = -((((Math.round(camX * depth + t * drift) + sx) % CLOUD_TILE) + CLOUD_TILE) % CLOUD_TILE)
    const y0 = -((((Math.round(camY * depth) + sy) % CLOUD_TILE) + CLOUD_TILE) % CLOUD_TILE)
    ctx.globalAlpha = depth < 0.5 ? 0.55 : 0.9
    for (let y = y0; y < h; y += CLOUD_TILE) for (let x = x0; x < w; x += CLOUD_TILE) ctx.drawImage(tile, x, y)
  }
  ctx.globalAlpha = 1
}

/** Open sea past the floor (`sea`): deep water with whitecaps rolling across it, anchored to the world. */
const drawSea = (ctx: Ctx, camX: number, camY: number, w: number, h: number, t: number) => {
  ctx.fillStyle = '#0a1c34'
  ctx.fillRect(0, 0, w, h)
  const cx = Math.round(camX)
  const cy = Math.round(camY)
  const x0 = -(((cx % 16) + 16) % 16)
  const y0 = -(((cy % 6) + 6) % 6)
  for (let y = y0; y < h; y += 6) {
    const row = Math.floor((y + cy) / 6)
    const drift = Math.round(Math.sin(row * 0.7 + t * 1.3) * 3)
    for (let x = x0; x < w; x += 16) {
      const n = hash2(Math.floor((x + cx) / 16), row, 3)
      if (n > 0.3) continue
      ctx.fillStyle = n < 0.06 ? '#a8c8e8' : '#24507c'
      ctx.fillRect(x + drift, y, n < 0.06 ? 3 : 6, 1)
    }
  }
}

/** Ribbons of light streaming through Ultra Space: how many, and how far apart they lie (screen px, before parallax). */
const RIBBONS = { count: 6, apart: 96 } as const

/**
 * Ultra Space past the floor: a deep violet void with ribbons of prismatic
 * light streaming through it, each a wavy band with a bright core, slower the
 * farther it lies (parallax), and the beast's glints adrift.
 */
const drawUltraVoid = (ctx: Ctx, theme: ArenaTheme, camX: number, camY: number, w: number, h: number, t: number) => {
  ctx.fillStyle = theme.void
  ctx.fillRect(0, 0, w, h)
  const span = RIBBONS.count * RIBBONS.apart
  for (let i = 0; i < RIBBONS.count; i++) {
    const depth = 0.15 + hash2(i, 1, 61) * 0.25
    const base = i * RIBBONS.apart + hash2(i, 2, 61) * 40
    const tilt = (hash2(i, 3, 61) - 0.5) * 0.5
    const amp = 10 + hash2(i, 4, 61) * 14
    const wave = 40 + hash2(i, 5, 61) * 50
    const half = 2 + Math.floor(hash2(i, 6, 61) * 3)
    for (let x = 0; x < w; x += 2) {
      const wx = x + camX * depth
      const y0 = (((base + wx * tilt + Math.sin(wx / wave + t * 0.4 + i) * amp - camY * depth) % span) + span) % span
      // The band repeats every `span` px down the screen.
      for (let y = y0 - span; y < h + half; y += span) {
        const cy = Math.round(y)
        if (cy < -half || cy > h + half) continue
        const hue = PRISM[Math.floor((wx + t * 30) / 24 + i) % PRISM.length]!
        // A dithered violet halo, the band in its hue, a white core flickering along it.
        if ((x + cy) % 4 === 0) {
          ctx.fillStyle = '#3c2878'
          ctx.fillRect(x, cy - half - 2, 2, 1)
          ctx.fillRect(x, cy + half + 1, 2, 1)
        }
        ctx.fillStyle = mix(hue, theme.void, 0.55)
        ctx.fillRect(x, cy - half, 2, half * 2 + 1)
        ctx.fillStyle = hue
        ctx.fillRect(x, cy - 1, 2, 3)
        if (hash2(Math.floor(wx / 2), i, Math.floor(t * 4)) < 0.3) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(x, cy, 2, 1)
        }
      }
    }
  }
  ctx.fillStyle = theme.motes
  const ox = Math.round(camX * 0.4)
  const oy = Math.round(camY * 0.4)
  for (let i = 0; i < MOTES; i++) {
    if (Math.sin(t * 2 + i * 1.7) < -0.4) continue
    const bx = Math.floor(hash2(i, 1, 79) * MOTE_TILE)
    const by = Math.floor(hash2(i, 2, 79) * MOTE_TILE)
    const x0 = (((bx - ox) % MOTE_TILE) + MOTE_TILE) % MOTE_TILE
    const y0 = (((by - oy) % MOTE_TILE) + MOTE_TILE) % MOTE_TILE
    for (let y = y0; y < h; y += MOTE_TILE) for (let x = x0; x < w; x += MOTE_TILE) ctx.fillRect(x, y, 1, 1)
  }
}

/** The void around the floor: cave rock, the open sky, open sea, Ultra Space, or open space with slow parallax motes. */
const drawVoid = (ctx: Ctx, p: Painter, camX: number, camY: number, w: number, h: number, t: number) => {
  const theme = p.theme
  if (p.domain.backdrop === 'ultra') return drawUltraVoid(ctx, theme, camX, camY, w, h, t)
  if (p.domain.backdrop === 'sky') return drawSky(ctx, camX, camY, w, h, t)
  if (p.domain.backdrop === 'sea') return drawSea(ctx, camX, camY, w, h, t)
  if (p.domain.backdrop === 'cave' || p.domain.backdrop === 'magma') {
    let tile = rockTiles.get(p.legend)
    if (!tile) rockTiles.set(p.legend, (tile = rockTile(p.domain.backdrop === 'magma' ? MAGMA_ROCK : theme)))
    const x0 = -(((Math.round(camX) % ROCK_TILE) + ROCK_TILE) % ROCK_TILE)
    const y0 = -(((Math.round(camY) % ROCK_TILE) + ROCK_TILE) % ROCK_TILE)
    for (let y = y0; y < h; y += ROCK_TILE) for (let x = x0; x < w; x += ROCK_TILE) ctx.drawImage(tile, x, y)
    return
  }
  ctx.fillStyle = theme.void
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = theme.motes
  const ox = Math.round(camX * 0.4)
  const oy = Math.round(camY * 0.4)
  for (let i = 0; i < MOTES; i++) {
    if (Math.sin(t * 2 + i * 1.7) < -0.4) continue
    const bx = Math.floor(hash2(i, 1, 77) * MOTE_TILE)
    const by = Math.floor(hash2(i, 2, 77) * MOTE_TILE)
    const x0 = (((bx - ox) % MOTE_TILE) + MOTE_TILE) % MOTE_TILE
    const y0 = (((by - oy) % MOTE_TILE) + MOTE_TILE) % MOTE_TILE
    for (let y = y0; y < h; y += MOTE_TILE) for (let x = x0; x < w; x += MOTE_TILE) ctx.fillRect(x, y, 1, 1)
  }
}

/** The threat's front on screen: a band from `sy` down, by kind. */
const THREATS: Record<ThreatKind, { body: string; edge: string; foam: string }> = {
  tide: { body: 'rgba(20,72,128,0.86)', edge: '#58a8e8', foam: '#e8f8ff' },
  collapse: { body: 'rgba(12,8,6,0.94)', edge: '#5a4030', foam: '#a08060' },
  fire: { body: 'rgba(160,40,8,0.86)', edge: '#f86818', foam: '#f8e060' },
  void: { body: 'rgba(8,4,24,0.94)', edge: '#7850c8', foam: '#c8a8f8' },
  storm: { body: 'rgba(52,64,84,0.92)', edge: '#c8d8e8', foam: '#ffffff' },
  time: { body: 'rgba(36,44,84,0.88)', edge: '#a8f0f8', foam: '#ffffff' },
  magma: { body: 'rgba(176,44,8,0.9)', edge: '#f8a030', foam: '#fff0a0' },
  crumble: { body: 'rgba(44,84,152,0.94)', edge: '#2c4c34', foam: '#f8e070' },
  mist: { body: 'rgba(236,224,244,0.9)', edge: '#f8c8e0', foam: '#ffffff' },
  ultra: { body: 'rgba(14,6,36,0.95)', edge: '#c8a8f8', foam: '#ffffff' },
  fold: { body: 'rgba(28,8,44,0.92)', edge: '#e070c8', foam: '#f8d0f0' },
  frost: { body: 'rgba(216,236,250,0.93)', edge: '#8cc4e8', foam: '#ffffff' },
}

/** What rides a threat's band besides its bubbles: crust and rubble on the magma, tiles tumbling into the sky. */
const drawThreatExtra = (ctx: Ctx, kind: ThreatKind, top: number, w: number, h: number, t: number) => {
  if (kind === 'magma') {
    // Plates of cooling crust drifting on the lava.
    ctx.fillStyle = 'rgba(48,14,4,0.75)'
    for (let i = 0; i < 14; i++) {
      const x = Math.round((hash2(i, 1, 51) * (w + 40) + t * (6 + hash2(i, 2, 51) * 8)) % (w + 40)) - 20
      const y = Math.round(top + 10 + hash2(i, 3, 51) * Math.max(0, h - top))
      ctx.fillRect(x, y, 6 + Math.floor(hash2(i, 4, 51) * 8), 2 + Math.floor(hash2(i, 5, 51) * 2))
    }
    // The tunnel caving in: boulders dropping into the front.
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.9 + hash2(i, 6, 51)) % 1
      const x = Math.round(hash2(i, 7, 51) * w)
      const y = Math.round(top - 30 + k * 34)
      const s = 2 + Math.floor(hash2(i, 8, 51) * 3)
      ctx.fillStyle = '#2a1a12'
      ctx.fillRect(x - s, y - s, s * 2, s * 2)
      ctx.fillStyle = '#5a4030'
      ctx.fillRect(x - s, y - s, s * 2 - 1, 1)
    }
    return
  }
  if (kind === 'ultra') {
    // The wormhole closing: the edge burns through the prism, and slivers of light are sucked down into it.
    for (let x = 0; x < w; x += 2) {
      const off = Math.round(Math.sin(x / 9 + t * 3) * 2 + Math.sin(x / 23 - t * 1.7) * 1.5)
      ctx.fillStyle = PRISM[Math.floor(x / 6 + t * 10) % PRISM.length]!
      ctx.fillRect(x, top + off + 3, 2, 1)
    }
    for (let i = 0; i < 16; i++) {
      const k = (t * 0.8 + hash2(i, 1, 57)) % 1
      const x = Math.round(hash2(i, 2, 57) * w)
      const y = Math.round(top - 26 + k * 40)
      ctx.fillStyle = PRISM[i % PRISM.length]!
      ctx.fillRect(x, y, 1, 3 - Math.floor(k * 2))
    }
    return
  }
  if (kind === 'fold') {
    // Space creasing as it folds up: bright seams zigzag across the band and slabs of pearl tip into it.
    for (let i = 0; i < 5; i++) {
      const y0 = top + 10 + i * 16 + Math.round(Math.sin(t * 1.3 + i) * 3)
      if (y0 > h) break
      ctx.fillStyle = i % 2 === 0 ? '#f8b8e8' : '#b070d8'
      for (let x = 0; x < w; x += 2) {
        const zig = Math.abs((((x + t * (14 + i * 5)) % 24) + 24) % 24 - 12) / 3
        ctx.fillRect(x, Math.round(y0 + zig), 2, 1)
      }
    }
    for (let i = 0; i < 10; i++) {
      const k = (t * 0.6 + hash2(i, 1, 57)) % 1
      const x = Math.round(hash2(i, 2, 57) * w)
      const y = Math.round(top + 2 + k * 60)
      const s = Math.max(1, Math.round((1 - k) * 6))
      ctx.fillStyle = '#dcd4ec'
      ctx.fillRect(x, y, s + 1, s)
      ctx.fillStyle = '#9c88b8'
      ctx.fillRect(x, y + s, s + 1, 1)
    }
    return
  }
  if (kind === 'frost') {
    // The freezing mist: banks of white rolling over each other, and ice crystals growing up out of its edge.
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    for (let i = 0; i < 9; i++) {
      const x = Math.round(((hash2(i, 1, 59) * (w + 80) + t * (5 + hash2(i, 2, 59) * 9)) % (w + 80)) - 40)
      const y = Math.round(top + 8 + hash2(i, 3, 59) * Math.max(0, h - top))
      ctx.fillRect(x, y, 26 + Math.floor(hash2(i, 4, 59) * 30), 3)
    }
    for (let x = 3; x < w; x += 9) {
      const tall = 3 + Math.floor(hash2(Math.floor(x / 9), Math.floor(t * 0.7 + x), 60) * 6)
      const off = Math.round(Math.sin(x / 9 + t * 3) * 2 + Math.sin(x / 23 - t * 1.7) * 1.5)
      ctx.fillStyle = '#f4fbff'
      ctx.fillRect(x, top + off - tall, 1, tall)
      ctx.fillStyle = '#8cc4e8'
      ctx.fillRect(x + 1, top + off - tall + 2, 1, Math.max(1, tall - 2))
    }
    return
  }
  if (kind === 'crumble') {
    // Tiles of the floor breaking off and tumbling down, smaller as they fall.
    for (let i = 0; i < 18; i++) {
      const k = (t * 0.7 + hash2(i, 1, 53)) % 1
      const x = Math.round(hash2(i, 2, 53) * w + Math.sin(t * 2 + i) * 3)
      const y = Math.round(top + 4 + k * 70)
      const s = Math.max(1, Math.round((1 - k) * 5))
      ctx.fillStyle = i % 3 === 0 ? '#467654' : '#3c6848'
      ctx.fillRect(x, y, s, s)
      ctx.fillStyle = '#1c3424'
      ctx.fillRect(x, y + s, s, 1)
    }
    // Wisps of cloud far below.
    ctx.fillStyle = 'rgba(200,216,240,0.35)'
    for (let i = 0; i < 6; i++) {
      const x = Math.round((hash2(i, 3, 53) * (w + 60) - t * 10) % (w + 60) + w + 60) % (w + 60) - 30
      const y = Math.round(top + 40 + hash2(i, 4, 53) * Math.max(0, h - top))
      ctx.fillRect(x, y, 22 + Math.floor(hash2(i, 5, 53) * 20), 3)
    }
  }
}

const drawThreat = (ctx: Ctx, kind: ThreatKind, sy: number, w: number, h: number, t: number) => {
  if (sy >= h + 4) return
  const look = THREATS[kind]
  const top = Math.max(-4, Math.round(sy))
  ctx.fillStyle = look.body
  ctx.fillRect(0, top + 2, w, h - top)
  // A rolling edge: a crest of foam over a lighter lip, each column on its own wave.
  for (let x = 0; x < w; x += 2) {
    const off = Math.round(Math.sin(x / 9 + t * 3) * 2 + Math.sin(x / 23 - t * 1.7) * 1.5)
    ctx.fillStyle = look.edge
    ctx.fillRect(x, top + off, 2, 3)
    ctx.fillStyle = look.foam
    ctx.fillRect(x, top + off - 1, 2, 1)
  }
  drawThreatExtra(ctx, kind, top, w, h, t)
  // Bubbles (or embers) rising through it.
  ctx.fillStyle = look.foam
  for (let i = 0; i < 24; i++) {
    const x = Math.floor(hash2(i, 1, 31) * w)
    const rise = (t * (18 + hash2(i, 2, 31) * 20) + hash2(i, 3, 31) * 200) % 200
    const y = Math.round(top + 8 + (h - top) - rise)
    if (y > top + 4 && y < h) ctx.fillRect(x, y, 1, 1)
  }
}

/** Rocks piled across the arena's way in once it seals. */
const drawSeal = (ctx: Ctx, p: Painter, ox: number, oy: number) => {
  const [ax, ay] = p.domain.arena.at
  const r = boxOf(p.domain.arena.floor).y1
  const stone = FACES[p.legend]
  for (let i = 0; i < 9; i++) {
    const x = Math.round(ox + ax + (i - 4) * 9 + (hash2(i, 1, 5) - 0.5) * 4)
    const y = Math.round(oy + ay + r - 2 + (hash2(i, 2, 5) - 0.5) * 6)
    const s = 6 + Math.floor(hash2(i, 3, 5) * 4)
    blitEllipse(ctx, s + 1, s, '#05080c', x, y + 1)
    blitEllipse(ctx, s, s - 1, stone[2]!, x, y)
    blitEllipse(ctx, Math.max(1, s - 3), Math.max(1, s - 4), stone[3]!, x - 1, y - 2)
  }
}

/** A transform's look: hidden, blinking through its warning, or there. */
/** A canvas reused to cut the sky to a crumbled hole's shape. */
let scratch: HTMLCanvasElement | null = null
onCanvasReset(
  () => (scratch = null),
  () => scratch,
)

/** The open sky seen through a crumbled hole: the sky drawn on a scratch canvas, kept only inside the hole's mask. */
const drawSkyThrough = (ctx: Ctx, mask: HTMLCanvasElement, sx: number, sy: number, camX: number, camY: number, t: number) => {
  if (!scratch || scratch.width < mask.width || scratch.height < mask.height) scratch = createCanvas(Math.max(mask.width, scratch?.width ?? 0), Math.max(mask.height, scratch?.height ?? 0))
  const sctx = context2d(scratch)
  sctx.globalCompositeOperation = 'source-over'
  sctx.clearRect(0, 0, scratch.width, scratch.height)
  drawSky(sctx, camX, camY, mask.width, mask.height, t, sx, sy)
  sctx.globalCompositeOperation = 'destination-in'
  sctx.drawImage(mask, 0, 0)
  sctx.globalCompositeOperation = 'source-over'
  ctx.drawImage(scratch, 0, 0, mask.width, mask.height, sx, sy, mask.width, mask.height)
}

const drawTransform = (ctx: Ctx, p: Painter, t: ArenaTransform, stage: ReturnType<typeof transformStage>, ox: number, oy: number, time: number, camX: number, camY: number) => {
  if (stage === 'hidden') return
  const baked = transformOf(p, t)
  const [ax, ay] = p.domain.arena.at
  const sx = Math.round(ox + ax + baked.x)
  const sy = Math.round(oy + ay + baked.y)
  if (stage === 'warn') {
    if (Math.floor(time * 6) % 2 === 1) return
    ctx.globalAlpha = 0.5
  } else ctx.globalAlpha = baked.sky ? 1 : 0.92
  if (baked.sky) {
    if (stage === 'landed') drawSkyThrough(ctx, baked.sky, sx, sy, camX, camY, time)
    else ctx.drawImage(baked.sky, sx, sy)
  }
  ctx.drawImage(baked.canvas, sx, sy)
  ctx.globalAlpha = 1
}

/**
 * The ground of a domain, in screen space before the world's translation:
 * the void, the floor's chunks in view, the landed and warning transforms,
 * the seal, and the threat behind the crossing.
 */
export const drawDomainFloor = (ctx: Ctx, arena: RiftArena, d: DomainState, camX: number, camY: number, w: number, h: number, t: number) => {
  const p = painterOf(d.legend)
  if (!p) return
  cap = chunkCap(w, h)
  drawVoid(ctx, p, camX, camY, w, h, t)
  const ox = arena.x - camX
  const oy = arena.y - camY
  let budget = FRAME_BUDGET
  for (let cy = Math.floor((camY - arena.y) / CHUNK); cy <= Math.floor((camY + h - arena.y) / CHUNK); cy++) {
    for (let cx = Math.floor((camX - arena.x) / CHUNK); cx <= Math.floor((camX + w - arena.x) / CHUNK); cx++) {
      const key = chunkKey(p.legend, cx, cy)
      if (!chunks.has(key) && budget-- <= 0) continue
      const c = chunkOf(p, cx, cy)
      if (c) ctx.drawImage(c, Math.round(ox + cx * CHUNK), Math.round(oy + cy * CHUNK))
    }
  }
  for (const done of d.landed) if (!d.pending.some((q) => q.def === done)) drawTransform(ctx, p, done, 'landed', ox, oy, t, camX, camY)
  for (const q of d.pending) drawTransform(ctx, p, q.def, q.landed ? 'landed' : transformStage(q.def, d.phaseAge), ox, oy, t, camX, camY)
  if (d.act !== 'crossing') drawSeal(ctx, p, ox, oy)
  else drawThreat(ctx, p.domain.crossing.threat.kind, oy + d.front, w, h, t)
}

/**
 * Bakes one missing piece of the domain in idle time, most needed first: the
 * chunks in view and a screen ahead (north), then the arena's, then its
 * transforms. With no domain on, frees the chunks and the transforms (`dropDomainArt`). True if it baked one.
 */
export const warmDomain = (g: Game) => {
  const arena = g.rift.arena
  const outside = g.rift.omen?.legend ?? g.rift.portal?.legend
  const legend = arena?.domain?.legend ?? (outside && riftDomain(g, outside) ? outside : undefined)
  const p = legend ? painterOf(legend) : null
  if (!p) {
    if (chunks.size > 0 || transforms.size > 0) dropDomainArt()
    return false
  }
  const { w, h } = g.view
  cap = chunkCap(w, h)
  // Before stepping in, the crossing's start; inside, the view and a screen ahead.
  const [sx, sy] = p.domain.crossing.start
  const ox = arena ? g.camera.x - arena.x : sx - w / 2
  const oy = arena ? g.camera.y - arena.y : sy - h / 2
  for (let cy = Math.floor((oy - h) / CHUNK); cy <= Math.floor((oy + h) / CHUNK); cy++) {
    for (let cx = Math.floor(ox / CHUNK); cx <= Math.floor((ox + w) / CHUNK); cx++) {
      if (chunks.has(chunkKey(p.legend, cx, cy))) continue
      chunkOf(p, cx, cy)
      return true
    }
  }
  const d = arena?.domain
  if (!d || d.act === 'crossing') return false
  for (const phase of p.domain.phases) {
    for (const tr of phase.arena ?? []) {
      if (transforms.has(tr)) continue
      transformOf(p, tr)
      return true
    }
  }
  return false
}

/* ---------------- The tear on the map ---------------- */

/** A legendary's portal: a huge jagged tear in the air over a swirl on the ground, its domain showing through, filling as the player stands in it. */
export const drawTear = (ctx: Ctx, portal: RiftPortal, t: number) => {
  if (portal.left < 8 && Math.floor(t * (portal.left < 3 ? 10 : 5)) % 3 === 0) return
  const theme = ARENAS[portal.legend]
  const x = Math.round(portal.x)
  const y = Math.round(portal.y)
  const r = RIFT.tearRadius
  blitEllipse(ctx, r + 6, Math.round((r + 6) * 0.4), 'rgba(120,80,200,0.35)', x, y)
  dashedRing(ctx, x, y, r, t * 5, ['#ffffff', theme.motes, '#7850c8'], 0.5, 0.4)
  const H = 92
  const top = y - 18 - H
  // The tear: each row's half-width follows a jagged lens, shimmering.
  for (let i = 0; i < H; i++) {
    const k = i / H
    const lens = Math.sin(k * Math.PI)
    const jag = (hash2(i >> 2, 0, 41) - 0.5) * 6 + Math.round(Math.sin(t * 9 + i * 0.7))
    const half = Math.max(1, Math.round(lens * 15 + jag * lens))
    const yy = top + i
    ctx.fillStyle = 'rgba(200,168,248,0.35)'
    ctx.fillRect(x - half - 3, yy, half * 2 + 7, 1)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - half - 1, yy, half * 2 + 3, 1)
    ctx.fillStyle = theme.motes
    ctx.fillRect(x - half, yy, half * 2 + 1, 1)
    if (half > 2) {
      ctx.fillStyle = theme.void
      ctx.fillRect(x - half + 2, yy, half * 2 - 3, 1)
    }
  }
  // The domain glimpsed through it: its motes drifting.
  ctx.fillStyle = theme.motes
  for (let i = 0; i < 10; i++) {
    const k = (t * 0.3 + hash2(i, 1, 43)) % 1
    const yy = Math.round(top + 10 + k * (H - 20))
    const half = Math.sin(((yy - top) / H) * Math.PI) * 10
    ctx.fillRect(Math.round(x + (hash2(i, 2, 43) - 0.5) * half * 1.6), yy, 1, 1)
  }
  // Lightning crackling at its edges now and then.
  if (Math.floor(t * 7) % 9 === 0) {
    ctx.fillStyle = '#ffffff'
    let bx = x + 14
    for (let yy = top + 20; yy < top + 60; yy += 3) {
      bx += Math.round((hash2(yy, Math.floor(t * 7), 7) - 0.5) * 6)
      ctx.fillRect(bx, yy, 1, 3)
    }
  }
  if (portal.charge <= 0) return
  const k = Math.min(1, portal.charge / RIFT.enterTime)
  const rr = r + 3
  const steps = Math.ceil(rr * TAU * k)
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < steps; i++) {
    const a = -Math.PI / 2 + i / rr
    ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.4), 2, 1)
  }
}

/* ---------------- The Ultra Wormhole on the map ---------------- */

/** One of a wormhole's rings: an ellipse `rx`×`ry` tilted `tilt`, turning `spin`; its back half (`back`) or its front half, pixel by pixel. */
const wormRing = (ctx: Ctx, x: number, y: number, rx: number, ry: number, tilt: number, spin: number, back: boolean, t: number) => {
  const steps = Math.ceil(rx * 7)
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TAU
    if (Math.sin(a) < 0 !== back) continue
    const px = Math.cos(a) * rx
    const py = Math.sin(a) * ry
    const sx = Math.round(x + px * Math.cos(tilt) - py * Math.sin(tilt))
    const sy = Math.round(y + px * Math.sin(tilt) + py * Math.cos(tilt))
    // Its light runs around it: a bright stretch chasing round the front, the back dim.
    ctx.fillStyle = back ? '#4a3490' : (((a - spin) / TAU) % 1 + 1) % 1 < 0.18 ? '#ffffff' : PRISM[Math.floor(i / 3 + t * 4) % PRISM.length]!
    ctx.fillRect(sx, sy, 1, 1)
  }
}

/** The tilts of a wormhole's rings, and how fast the light runs round each. */
const WORM_RINGS = [
  { rx: 19, ry: 6, tilt: -0.35, spin: 2.4 },
  { rx: 22, ry: 8, tilt: 0.4, spin: -1.8 },
] as const

/**
 * An Ultra Wormhole: a hole into Ultra Space hovering over the ground, dark
 * violet with a white core and prism light spiraling into it, rimmed in
 * white, wrapped in two tilted rings of light that turn, motes of light
 * drawn in from around it, its glow pooling on the ground in the ring the
 * player steps into (filling as they stand in it). Unlike a legendary's tear
 * it's round and turns, so it reads apart at a glance.
 */
export const drawWormhole = (ctx: Ctx, portal: RiftPortal, t: number) => {
  if (portal.left < 8 && Math.floor(t * (portal.left < 3 ? 10 : 5)) % 3 === 0) return
  const x = Math.round(portal.x)
  const y = Math.round(portal.y)
  const r = RIFT.tearRadius
  const cy = y - 24 + Math.round(Math.sin(t * 2) * 2)
  // Its glow pooling on the ground under it, the ring the player steps into around it.
  blitEllipse(ctx, Math.round(r * 0.75), Math.round(r * 0.3), '#4a3490', x, y)
  blitEllipse(ctx, Math.round(r * 0.5), Math.round(r * 0.2), '#8870d0', x, y)
  blitEllipse(ctx, Math.round(r * 0.25), Math.round(r * 0.1), '#e8e0ff', x, y)
  dashedRing(ctx, x, y, r, t * 4, ['#ffffff', PRISM[0], PRISM[3]], 0.5, 0.4)
  for (const ring of WORM_RINGS) wormRing(ctx, x, cy, ring.rx, ring.ry, ring.tilt, t * ring.spin, true, t)
  // The hole: a white rim, Ultra Space's dark inside, prism light spiraling in to a white core.
  blitEllipse(ctx, 13, 13, '#ffffff', x, cy)
  blitEllipse(ctx, 12, 12, PRISM[Math.floor(t * 5) % PRISM.length]!, x, cy)
  blitEllipse(ctx, 11, 11, '#1a0838', x, cy)
  for (let arm = 0; arm < 3; arm++) {
    for (let d = 2; d < 11; d++) {
      const a = (arm / 3) * TAU - t * 3 + d * 0.45
      ctx.fillStyle = PRISM[(arm * 2 + d) % PRISM.length]!
      ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1)
    }
  }
  blitEllipse(ctx, 4, 4, '#c8b8f8', x, cy)
  blitEllipse(ctx, 2, 2, '#ffffff', x, cy)
  for (const ring of WORM_RINGS) wormRing(ctx, x, cy, ring.rx, ring.ry, ring.tilt, t * ring.spin, false, t)
  // Motes of light drawn in from around it.
  for (let i = 0; i < 12; i++) {
    const k = (t * 0.7 + hash2(i, 1, 59)) % 1
    const a = hash2(i, 2, 59) * TAU + k * 2.4
    const d = 40 * (1 - k) + 14
    ctx.fillStyle = PRISM[i % PRISM.length]!
    ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.7), k > 0.7 ? 1 : 2, 1)
  }
  if (portal.charge <= 0) return
  const k = Math.min(1, portal.charge / RIFT.enterTime)
  const rr = r + 3
  const steps = Math.ceil(rr * TAU * k)
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < steps; i++) {
    const a = -Math.PI / 2 + i / rr
    ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.4), 2, 1)
  }
}
