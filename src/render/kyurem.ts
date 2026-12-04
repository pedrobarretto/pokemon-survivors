import { blitEllipse, blitRing, context2d, createCanvas, lazy } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { CATHEDRAL } from '../data/domains/kyurem'
import { arenaPoint, domainHere } from '../game/domain'
import { transformStage } from '../game/domainRules'
import { frozenStrips, pillarShare, pillarsGrowing, postAt, wallRadius } from '../game/kyuremDomain'
import type { Enemy, Game } from '../game/types'
import { art, toIconUrl } from './art'
import { drawAurora, drawChristmasNight } from './christmasRunArt'
import { thickLine } from './legendaryFx'
import { darkLayer, lightDisc } from './places'
import { detail } from './quality'

type Ctx = CanvasRenderingContext2D

/**
 * Kyurem's Ice Cathedral on screen (`data/domains/kyurem.ts`,
 * `game/kyuremDomain.ts`): the strips Glaciate froze (pale bands of ice over
 * the floor, blinking as they thaw), the glacier closing in from the rim with
 * its crown of ice teeth, the pillars that hold it (cracking as they're hit),
 * the blizzard that whites the choir out but for a ring around each player
 * (every attack, its warning, the shelters of Freeze Shock, the cracks about
 * to open and Kyurem itself show through it), and the aurora that comes out
 * over the capture once the storm breaks. Pure presentation.
 */

const { walls: WALLS, pillars: PILLARS, blizzard: BLIZZARD } = CATHEDRAL

/** The domain the team is in, when it is Kyurem's. */
const cathedral = (g: Game) => {
  const here = domainHere(g)
  return here?.d.legend === 'kyurem' ? here : null
}

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))

/* ---------------- Frozen strips ---------------- */

/** The part of segment (x1, y1)-(x2, y2) inside the box, or null when none of it is (Liang–Barsky). */
const clipSegment = (x1: number, y1: number, x2: number, y2: number, left: number, top: number, right: number, bottom: number) => {
  let t0 = 0
  let t1 = 1
  const dx = x2 - x1
  const dy = y2 - y1
  const edges = [[-dx, x1 - left], [dx, right - x1], [-dy, y1 - top], [dy, bottom - y1]] as const
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null
      continue
    }
    const r = q / p
    if (p < 0) {
      if (r > t1) return null
      t0 = Math.max(t0, r)
    } else {
      if (r < t0) return null
      t1 = Math.min(t1, r)
    }
  }
  return [x1 + dx * t0, y1 + dy * t0, x1 + dx * t1, y1 + dy * t1] as const
}

/** The part of segment (x1, y1)-(x2, y2) inside the circle of radius `r` at (cx, cy), or null when it misses it. */
const chord = (x1: number, y1: number, x2: number, y2: number, cx: number, cy: number, r: number) => {
  const dx = x2 - x1
  const dy = y2 - y1
  const a = dx * dx + dy * dy
  if (a === 0) return null
  const b = 2 * ((x1 - cx) * dx + (y1 - cy) * dy)
  const disc = b * b - 4 * a * ((x1 - cx) * (x1 - cx) + (y1 - cy) * (y1 - cy) - r * r)
  if (disc <= 0) return null
  const root = Math.sqrt(disc)
  const t0 = Math.max(0, (-b - root) / (2 * a))
  const t1 = Math.min(1, (-b + root) / (2 * a))
  return t0 < t1 ? ([x1 + dx * t0, y1 + dy * t0, x1 + dx * t1, y1 + dy * t1] as const) : null
}

/**
 * A frozen strip: a band of glassy ice across the choir (never past its rim),
 * a bright lip on one side and a shaded one on the other, a sheen down it and
 * glints along it; it blinks through its last moments.
 */
const drawStrips = (ctx: Ctx, g: Game, t: number) => {
  const here = cathedral(g)
  if (!here || here.d.act !== 'battle') return
  const { x: camX, y: camY } = g.camera
  const { w, h } = g.view
  const c = arenaPoint(here.arena, here.d, [0, 0])
  const rim = wallRadius(here.d) - 1
  const strips = frozenStrips(g, here.arena, here.d)
  if (strips.length === 0) return
  // Cut to the choir's floor: the bands end at its rim, whatever their slant.
  ctx.save()
  ctx.beginPath()
  ctx.arc(Math.round(c.x), Math.round(c.y), rim, 0, TAU)
  ctx.clip()
  for (const s of strips) {
    if (s.left < 1.4 && Math.floor(t * 8) % 2 === 0) continue
    const m = s.half + 4
    const inside = chord(s.x1, s.y1, s.x2, s.y2, c.x, c.y, rim + m)
    const seg = inside && clipSegment(inside[0], inside[1], inside[2], inside[3], camX - m, camY - m, camX + w + m, camY + h + m)
    if (!seg) continue
    const [x1, y1, x2, y2] = seg
    const len = Math.hypot(x2 - x1, y2 - y1) || 1
    const ux = (x2 - x1) / len
    const uy = (y2 - y1) / len
    const nx = -uy * s.half
    const ny = ux * s.half
    ctx.globalAlpha = 0.66
    thickLine(ctx, x1, y1, x2, y2, s.half * 2, '#a4d4f4')
    ctx.globalAlpha = 1
    thickLine(ctx, x1 + nx, y1 + ny, x2 + nx, y2 + ny, 1, '#f4fbff')
    thickLine(ctx, x1 - nx, y1 - ny, x2 - nx, y2 - ny, 1, '#6ca8d8')
    if (detail.lean) continue
    ctx.globalAlpha = 0.7
    thickLine(ctx, x1 + nx * 0.4, y1 + ny * 0.4, x2 + nx * 0.4, y2 + ny * 0.4, 2, '#e4f6ff')
    // Glints sliding slowly down the band.
    ctx.fillStyle = '#ffffff'
    ctx.globalAlpha = 1
    for (let along = (t * 9) % 26; along < len; along += 26) ctx.fillRect(Math.round(x1 + ux * along - nx * 0.3), Math.round(y1 + uy * along - ny * 0.3), 2, 1)
  }
  ctx.restore()
  ctx.globalAlpha = 1
}

/* ---------------- The glacier ---------------- */

const TILE = 32

/** A tile of glacier seen from above: facets of old ice in three blues, dark seams between them and a glint here and there. Tiles with the world. */
const glacierTile = lazy(() => {
  const canvas = createCanvas(TILE, TILE)
  const ctx = context2d(canvas)
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      // Slanted facets: each cell of a sheared grid is one face of the ice.
      const u = Math.floor(((x + y * 0.5) % TILE) / 8)
      const v = Math.floor(y / 8)
      const face = hash2(u, v, 61)
      const seam = (x + Math.floor(y * 0.5)) % 8 === 0 || y % 8 === 0
      const glint = hash2(x, y, 62) > 0.985
      ctx.fillStyle = glint ? '#e4f4ff' : seam ? '#2c5488' : face < 0.35 ? '#4c7cb4' : face < 0.75 ? '#5c8cc4' : '#7ca8d8'
      ctx.fillRect(x, y, 1, 1)
    }
  }
  return canvas
})

/** The glacier's teeth, by size: 1 the bright face, 2 the mid, 3 the shaded side. The small ones line its south edge, where the room's floor runs under them. */
const TOOTH_ROWS = {
  small: [
    ['..1....', '..12...', '.112...', '.1123..', '.1223..', '1122333'],
    ['...1...', '..112..', '..123..', '.1123..', '.12233.', '1122333', '1122333'],
  ],
  big: [
    ['....1....', '....1....', '...112...', '...123...', '..1123...', '..1223...', '..12233..', '.112233..', '.1122333.', '.1122333.', '11222333.', '112223333', '112223333', '112223333'],
    ['...1...', '...12..', '..112..', '..123..', '.1123..', '.12233.', '.12233.', '1122333', '1122333', '1122333'],
    ['.....1.....', '.....1.....', '....112....', '....123....', '....123....', '...1123....', '...1223....', '...12233...', '..112233...', '..112233...', '..1222333..', '.11222333..', '.11222333..', '.112223333.', '1112223333.', '11122233333', '11122233333', '11122233333'],
  ],
} as const

const TEETH = lazy(() => {
  const cut = (rows: readonly string[]) => art(rows, { 1: '#f4fbff', 2: '#b4d8f0', 3: '#6c9ccc' }, '#1c3c64')
  return { small: TOOTH_ROWS.small.map(cut), big: TOOTH_ROWS.big.map(cut) }
})

/** Whether the glacier stands now: through the walls' phase, once they started in. */
const wallNow = (g: Game) => {
  const here = cathedral(g)
  if (!here || here.d.act !== 'battle' || here.d.phase !== WALLS.phase) return null
  const r = wallRadius(here.d)
  return r < WALLS.from - 0.5 ? { ...arenaPoint(here.arena, here.d, [0, 0]), r } : null
}

/**
 * The glacier's teeth along its edge. The north half (`south: false`) stands
 * behind whoever is in the room: tall spikes on the ice past the edge. The
 * south half stands in front, so its teeth are small: nothing on the floor
 * under them is ever hidden for more than a few px.
 */
const drawTeeth = (ctx: Ctx, g: Game, wall: { x: number; y: number; r: number }, south: boolean) => {
  const teeth = south ? TEETH().small : TEETH().big
  const { x: camX, y: camY } = g.camera
  const { w, h } = g.view
  const n = Math.max(12, Math.round((TAU * wall.r) / (south ? 8 : 10)))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const sin = Math.sin(a)
    if (sin >= 0 !== south) continue
    const x = Math.round(wall.x + Math.cos(a) * (wall.r + 2))
    const y = Math.round(wall.y + sin * (wall.r + 2))
    if (x < camX - 10 || x > camX + w + 10 || y < camY - 4 || y > camY + h + 20) continue
    const tooth = teeth[Math.floor(hash2(i, south ? 1 : 0, 63) * teeth.length)]!
    ctx.drawImage(tooth, x - (tooth.width >> 1), y - tooth.height + 3)
  }
}

/** The glacier itself: old ice from the walls' edge out past the rim, a dark line where it meets the floor. */
const drawGlacier = (ctx: Ctx, wall: { x: number; y: number; r: number }) => {
  const pattern = ctx.createPattern(glacierTile(), 'repeat')
  if (!pattern) return
  ctx.save()
  ctx.beginPath()
  ctx.arc(wall.x, wall.y, WALLS.from + 8, 0, TAU)
  ctx.arc(wall.x, wall.y, wall.r, 0, TAU, true)
  ctx.fillStyle = pattern
  ctx.fill()
  ctx.restore()
  // Where it meets the floor: a dark foot, then a lip of light.
  blitRing(ctx, wall.r + 2, 2, '#1c3c64', wall.x, wall.y)
  blitRing(ctx, wall.r, 1, '#f4fbff', wall.x, wall.y)
}

/* ---------------- Pillars ---------------- */

const PILLAR_W = 15
const PILLAR_H = 30

/** Where the cracks run, each a broken line down the pillar's face: the first shows once it's hurt, the second once it's nearly through. */
const CRACK_LINES = [
  [[5, 8], [6, 10], [5, 12], [7, 14], [6, 16], [8, 18], [7, 21]],
  [[10, 9], [9, 11], [10, 13], [8, 15], [9, 17], [9, 20], [11, 23], [10, 26]],
] as const

/** An ice pillar's rows at a crack level (0 whole, 2 about to break): a six-sided column, lit on its left face, on a mound of snow. */
const pillarRows = (level: number) => {
  const cracks = new Set(CRACK_LINES.slice(0, level).flatMap((line) => line.map(([x, y]) => `${x},${y}`)))
  return Array.from({ length: PILLAR_H }, (_, y) => {
    const half = y < 5 ? 1 + y : y >= PILLAR_H - 3 ? 6 + (y === PILLAR_H - 1 ? 1 : 0) : 5
    let row = ''
    for (let x = 0; x < PILLAR_W; x++) {
      const dx = x - 7
      // About to break, a chip is gone from its top.
      if (Math.abs(dx) > half || (level >= 2 && y < 3 && dx > 0)) row += '.'
      else if (cracks.has(`${x},${y}`)) row += '5'
      else if (y >= PILLAR_H - 3) row += dx < 0 ? '1' : '6'
      else if (y < 5) row += dx <= 0 ? '1' : '2'
      else if (y === 5 || (y > 7 && y < 15 && dx === -3)) row += '1'
      else row += dx < -2 ? '2' : dx <= 1 ? '3' : '4'
    }
    return row
  })
}

const PILLAR_COLORS = { 1: '#ffffff', 2: '#d0ecfc', 3: '#98c8ec', 4: '#5c94c8', 5: '#24486c', 6: '#c8dcec' } as const
const PILLAR_FLASH = { 1: '#ffffff', 2: '#ffffff', 3: '#ffffff', 4: '#eaf6ff', 5: '#9cc0e0', 6: '#ffffff' } as const

/** The pillar at each crack level, and each flashing white as it's hit. */
const PILLARS_ART = lazy(() => [0, 1, 2].map((level) => ({ plain: art(pillarRows(level), PILLAR_COLORS, '#183454'), hit: art(pillarRows(level), PILLAR_FLASH, '#183454') })))

/** Whether an enemy is one of the Cathedral's ice pillars (drawn here, never as a Pokémon). */
export const isIcePillar = (e: Enemy) => e.kind === PILLARS.id

/**
 * An ice pillar, in the entities' depth pass: it grows out of the floor over
 * its first moments, cracks as it takes what breaks it (`pillarShare`) and
 * flashes at each hit; a bar over it says how much it still holds.
 */
export const drawIcePillar = (ctx: Ctx, e: Enemy, now: number) => {
  const share = pillarShare(e)
  const look = PILLARS_ART()[share < 0.34 ? 0 : share < 0.7 ? 1 : 2]!
  const sprite = e.flash > 0.08 ? look.hit : look.plain
  const grown = clamp01((now - e.bornAt) / 0.35)
  const rows = Math.max(1, Math.round(sprite.height * grown))
  const x = Math.round(e.x) - (sprite.width >> 1)
  const y = Math.round(e.y) + 3
  ctx.drawImage(sprite, 0, 0, sprite.width, rows, x, y - rows, sprite.width, rows)
  if (grown < 1) return
  // What it still holds: a small bar over its top.
  const bar = 13
  const bx = Math.round(e.x) - 6
  const by = y - sprite.height - 4
  ctx.fillStyle = '#183454'
  ctx.fillRect(bx - 1, by - 1, bar + 2, 4)
  ctx.fillStyle = '#3c6490'
  ctx.fillRect(bx, by, bar, 2)
  ctx.fillStyle = share > 0.66 ? '#f8d868' : '#d8f0ff'
  ctx.fillRect(bx, by, Math.max(1, Math.round(bar * (1 - share))), 2)
}

/** Where a pillar is about to grow: a ring of frost on the floor, closing as its time comes; under one that stands, a gold ring pulsing: it's what to break. */
const drawPosts = (ctx: Ctx, g: Game, t: number) => {
  const here = cathedral(g)
  if (!here) return
  for (const e of g.enemies) {
    if (!isIcePillar(e) || e.dying >= 0) continue
    blitEllipse(ctx, 11, 6, 'rgba(248,216,104,0.22)', e.x, e.y)
    blitRing(ctx, 11 + Math.round((Math.sin(t * 4 + e.id) + 1) * 1.5), 1, '#f8d868', e.x, e.y)
  }
  pillarsGrowing(g, here.d).forEach((left, i) => {
    if (left <= 0 || left > 3) return
    const at = postAt(here.arena, here.d, i)
    const k = left / 3
    blitEllipse(ctx, 9, 5, 'rgba(216,240,255,0.35)', at.x, at.y)
    if (Math.floor(t * 6) % 2 === 0) blitRing(ctx, 6 + Math.round(k * 8), 1, '#f0faff', at.x, at.y)
  })
}

/* ---------------- Layers ---------------- */

/** Ground layer (world space, under the entities): the frozen strips, the glacier and its north teeth, and the posts where pillars grow. */
export const drawKyuremGround = (ctx: Ctx, g: Game, t: number) => {
  if (!cathedral(g)) return
  drawStrips(ctx, g, t)
  const wall = wallNow(g)
  if (wall) {
    drawGlacier(ctx, wall)
    drawTeeth(ctx, g, wall, false)
  }
  drawPosts(ctx, g, t)
}

/** Air layer (over the entities): the glacier's south teeth, which stand in front of whoever is in the room. */
export const drawKyuremAir = (ctx: Ctx, g: Game) => {
  const wall = wallNow(g)
  if (wall) drawTeeth(ctx, g, wall, true)
}

/* ---------------- The blizzard ---------------- */

/** How long the storm takes to break once Kyurem falls, and the aurora to come out after it, in the capture scene's seconds. */
const THAW = { lift: 1.1, aurora: 0.5, full: 2.2 } as const

/** How much of the blizzard's white is down now (0..1): it rolls in as the last phase opens and lifts as Kyurem falls. */
export const blizzardNow = (g: Game) => {
  const here = cathedral(g)
  if (!here) return 0
  const { d } = here
  if (d.act === 'battle') return d.phase >= BLIZZARD.phase ? clamp01(d.phaseAge / BLIZZARD.settle) : 0
  // It only lifts if it had come down.
  if (d.act === 'capture') return d.phase >= BLIZZARD.phase ? 1 - clamp01(d.scene / THAW.lift) : 0
  return 0
}

/**
 * The blizzard's white-out, in screen space over the world (under the snow,
 * the blasts' glow and the damage numbers): white all over but for a ring
 * around each player, Kyurem's own shape, every attack on its way or warned,
 * the shelters of a charging Freeze Shock and the cracks about to open.
 * Nothing that can hurt is ever hidden: what it hides is the room.
 */
export const drawBlizzardVeil = (ctx: Ctx, g: Game, camX: number, camY: number, t: number) => {
  const k = blizzardNow(g)
  const here = cathedral(g)
  if (!here || k <= 0.02) return
  const { arena, d } = here
  const { w, h } = g.view
  const layer = darkLayer(w, h)
  const c = layer.ctx
  c.globalCompositeOperation = 'source-over'
  c.clearRect(0, 0, w, h)
  c.fillStyle = `rgba(150,174,206,${(BLIZZARD.shade * k).toFixed(3)})`
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'destination-out'
  const cut = (x: number, y: number, r: number) => {
    const disc = lightDisc(Math.max(4, Math.round(r)))
    c.drawImage(disc, Math.round(x - camX - disc.width / 2), Math.round(y - camY - disc.height / 2))
  }
  for (const p of g.players) if (!p.gone && p.hp > 0) cut(p.x, p.y - 10, BLIZZARD.light + Math.round(Math.sin(t * 2.4) * 2))
  for (const hz of g.hazards) {
    if (hz.kind === 'beam') {
      const steps = Math.min(40, Math.ceil(hz.len / 14))
      for (let i = 0; i <= steps; i++) cut(hz.x + (Math.cos(hz.angle) * hz.len * i) / steps, hz.y + (Math.sin(hz.angle) * hz.len * i) / steps, hz.r + 7)
      continue
    }
    if (hz.x < camX - 40 || hz.y < camY - 40 || hz.x > camX + w + 40 || hz.y > camY + h + 40) continue
    cut(hz.x, hz.y - (hz.kind === 'shot' ? 4 : 0), hz.r + 7)
  }
  const boss = g.enemies.find((e) => e.id === d.bossId)
  if (boss) cut(boss.x, boss.y - boss.radius, boss.radius + BLIZZARD.boss)
  const blast = boss?.fight?.blast
  if (blast) for (const s of blast.spots) cut(s.x, s.y, blast.radius + 8)
  // A crack about to open shows through, so nobody is standing on it blind.
  for (const q of d.pending) {
    if (q.landed || q.def.kind !== 'crumble' || transformStage(q.def, d.phaseAge) !== 'warn') continue
    for (const s of q.def.spare) {
      const at = arenaPoint(arena, d, [s.x, s.y])
      cut(at.x, at.y, s.r + 8)
    }
  }
  c.globalCompositeOperation = 'source-over'
  ctx.drawImage(layer.canvas, 0, 0)
}

/** Over the frame, after the storm broke: the night and the aurora over the capture, and while the loot waits. */
export const drawKyuremScreen = (ctx: Ctx, g: Game, camX: number, camY: number, t: number) => {
  const here = cathedral(g)
  if (!here || (here.d.act !== 'capture' && here.d.act !== 'after')) return
  const k = here.d.act === 'after' ? 1 : clamp01((here.d.scene - THAW.aurora) / (THAW.full - THAW.aurora))
  if (k <= 0) return
  const { w, h } = g.view
  ctx.save()
  ctx.globalAlpha = k * 0.7
  drawChristmasNight(ctx, w, h)
  ctx.globalAlpha = k
  drawAurora(ctx, w, h, t, camX, camY)
  ctx.restore()
}

/* ---------------- The partner select's badge ---------------- */

/** The Natal 2026 badge on an event legend (Kyurem): an ice crystal under a star. 1 the crystal's light, 2 its body, 3 its shade, 4 the star. */
const EVENT_BADGE = [
  '.....4.....',
  '....444....',
  '.....4.....',
  '.....1.....',
  '.1...1...1.',
  '..12.1.21..',
  '...12121...',
  '.11122211..',
  '...12321...',
  '..12.3.21..',
  '.1...3...3.',
  '.....3.....',
]

/** The badge of a legend only Natal brings (`LegendUnlock.event`), on the partner select. */
export const christmasLegendIcon = () => toIconUrl('natal:eventLegend', () => art(EVENT_BADGE, { 1: '#ffffff', 2: '#a8dcf8', 3: '#5c98d0', 4: '#f8d868' }, '#10243c'))
