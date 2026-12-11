import { assetUrl } from '../assets'
import { CHRISTMAS } from '../data/christmas'
import { NATAL_TREE } from '../data/realmNatal'
import { artImages, canvasCache, context2d, fromStrings, lazy, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { dayNumber } from '../game/day'
import { presentSprite } from './natalArt'
import type { TreeStage } from './natalMeadow'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'

/**
 * The community tree on the Poké Realm's plaza, in the fountain's basin
 * (frozen over and full of snow, `render/realmNatalArt.ts`). It grows with the
 * community goal's stage, the same one the lobby's tree shows
 * (`natalTreeStage`): a pot waiting, a sapling, a young pine, then the giant
 * (a PixelLab piece) that gets its strings of lights and its presents, and at
 * last its star. Every event day up to the Christmas Night's first hangs one
 * or two more ornaments on it (`ORNAMENTS`, `ornamentsOn`), so the party finds
 * it whole, and by the device's night the lights and the star are lit. The ornaments,
 * the bulbs and the star are drawn here in code, so they blink and glow.
 */

type Ctx = CanvasRenderingContext2D
type Vec = { x: number; y: number }

/** How far above the basin's feet (px) the tree stands: the middle of its snow. */
const BASE_UP = 30

/** Each stage's picture (a path under `public/assets/`) and how many ornaments it carries. */
const STAGES = [
  { file: 'natal/pot', holds: 0 },
  { file: 'natal/sapling', holds: 2 },
  { file: 'natal/tree-s2', holds: 9 },
  { file: 'realm/natal/tree', holds: 17 },
  { file: 'realm/natal/tree', holds: 17 },
  { file: 'realm/natal/tree', holds: 17 },
] as const satisfies readonly { file: string; holds: number }[]

/** The giant comes at this stage; its lights at `LIGHTS_AT`, its star at `STAR_AT`. */
const GIANT_AT = 3
const LIGHTS_AT = 4
const STAR_AT = 5

/**
 * The ornaments, in the order they are hung (the opening day's first;
 * `ornamentsOn` says how many by each day): its shape and its colors (`1` the
 * outline, `2` the body, `3` its light).
 */
export const ORNAMENTS = [
  { id: 'redBall', shape: 'ball', ink: ['#6a1420', '#d83a3a', '#ffb0a0'] },
  { id: 'goldBell', shape: 'bell', ink: ['#7a5010', '#f2b824', '#fff0a0'] },
  { id: 'candyCane', shape: 'cane', ink: ['#8a1c28', '#f4f4f8', '#e03a44'] },
  { id: 'blueBall', shape: 'ball', ink: ['#16244e', '#3a76d8', '#b0d4ff'] },
  { id: 'starSweet', shape: 'star', ink: ['#8a5a10', '#ffd84a', '#fff8c8'] },
  { id: 'snowflake', shape: 'flake', ink: ['#5a8ac8', '#e8f4ff', '#ffffff'] },
  { id: 'greenBall', shape: 'ball', ink: ['#123c22', '#2fa850', '#a8f0b0'] },
  { id: 'heart', shape: 'heart', ink: ['#7a1438', '#f05a8a', '#ffc0d4'] },
  { id: 'silverBell', shape: 'bell', ink: ['#4a5670', '#c8d4e8', '#ffffff'] },
  { id: 'purpleBall', shape: 'ball', ink: ['#3a1a5e', '#9a5ad8', '#dcc0ff'] },
  { id: 'goldStar', shape: 'star', ink: ['#8a5a10', '#f2b824', '#fff0a0'] },
  { id: 'berry', shape: 'ball', ink: ['#5a1030', '#e0407a', '#ffb0cc'] },
  { id: 'mintCane', shape: 'cane', ink: ['#1a5a3a', '#f4f4f8', '#2fa850'] },
  { id: 'iceFlake', shape: 'flake', ink: ['#3a6ab0', '#b8e0ff', '#ffffff'] },
  { id: 'orangeBall', shape: 'ball', ink: ['#7a3410', '#f08a30', '#ffd8a0'] },
  { id: 'tidalBell', shape: 'bell', ink: ['#1a4a6a', '#4ab8d8', '#c8f4ff'] },
  { id: 'comet', shape: 'star', ink: ['#5a2a7a', '#e8a0ff', '#ffffff'] },
] as const satisfies readonly { id: string; shape: Shape; ink: readonly [string, string, string] }[]

type Shape = 'ball' | 'bell' | 'cane' | 'star' | 'flake' | 'heart'

/** Each shape's pixels, hanging from its top middle. */
const SHAPES: Record<Shape, readonly string[]> = {
  ball: ['..1..', '.111.', '12321', '12221', '12221', '.111.'],
  bell: ['..1..', '.121.', '.131.', '12221', '11111', '..2..'],
  cane: ['.111.', '13231', '11.21', '...31', '...21', '...11'],
  star: ['..1..', '.121.', '11311', '.121.', '1.1.1'],
  flake: ['1.2.1', '.232.', '22322', '.232.', '1.2.1'],
  heart: ['.1.1.', '12121', '12321', '.121.', '..1..'],
}

const ornamentArt = canvasCache<number, HTMLCanvasElement>()
const ornament = (i: number) => {
  let c = ornamentArt.get(i)
  if (!c) {
    const o = ORNAMENTS[i]!
    ornamentArt.set(i, (c = fromStrings(SHAPES[o.shape], { 1: o.ink[0], 2: o.ink[1], 3: o.ink[2] })))
  }
  return c
}

const ornamentUrls = new Map<number, string>()

/** An ornament's picture as an image URL (its own pixels: the page scales it), for the tree's sheet. */
export const ornamentUrl = (i: number) => {
  let url = ornamentUrls.get(i)
  if (url === undefined) ornamentUrls.set(i, (url = ornament(i).toDataURL()))
  return url
}

/** The event day (0 the opening day) the last ornament is hung on: the Christmas Night's first, so the party finds the tree whole. */
export const ORNAMENTS_WHOLE = dayNumber(CHRISTMAS.phases.night.from) - dayNumber(CHRISTMAS.from)

/**
 * How many ornaments hang on event day `day` (0 the opening day): they are
 * spread evenly from the opening to `ORNAMENTS_WHOLE`, at least one a day (two
 * on some, there being more ornaments than days), every one from then on.
 */
export const ornamentsOn = (day: number) => {
  const days = ORNAMENTS_WHOLE + 1
  const n = ORNAMENTS.length
  return Math.max(0, Math.min(n, Math.floor(((Math.floor(day) + 1) * n) / days)))
}

/** The ornaments hung on event day `day` itself, as indices of `ORNAMENTS` in hanging order: one or two up to `ORNAMENTS_WHOLE`, none after it. */
export const ornamentsHungOn = (day: number): number[] => {
  const before = ornamentsOn(day - 1)
  return Array.from({ length: ornamentsOn(day) - before }, (_, i) => before + i)
}

/** The bulbs' colors: lit, and resting between blinks (the lobby's string, `render/natalDecorArt.ts`). */
const BULBS = [
  { lit: '#ff5a4a', rest: '#b8303a', glow: '255,90,74' },
  { lit: '#ffd84a', rest: '#c8962a', glow: '255,216,74' },
  { lit: '#5fe07a', rest: '#2a9a4c', glow: '95,224,122' },
  { lit: '#5ab4ff', rest: '#3468c8', glow: '90,180,255' },
] as const

/** The star: 1 its outline, 2 gold, 3 its light. */
const STAR = ['.....1.....', '....121....', '....131....', '1111232111.', '.123333321.', '..1233321..', '..1232321..', '.123212321.', '.121...121.', '.11.....11.']
const star = lazy(() => ({ day: fromStrings(STAR, { 1: '#8a5a10', 2: '#f2b824', 3: '#ffe98a' }), night: fromStrings(STAR, { 1: '#c88a18', 2: '#ffe060', 3: '#ffffff' }) }))

/** A picture read for what hangs on it: its feet, where ornaments go, its strings of bulbs and its tip. */
type Tree = { canvas: HTMLCanvasElement; foot: Vec; tip: Vec; hooks: readonly Vec[]; bulbs: readonly (Vec & { color: number })[] }

const pictures = artImages((file: string) => assetUrl(`${file}.png`))
const trees = canvasCache<string, Tree>()

/** Reads a tree's picture: the rows its branches span, then hooks spread over them and strings of bulbs zigzagging down. */
const read = (canvas: HTMLCanvasElement): Tree => {
  const { width: w, height: h } = canvas
  const data = readPixels(context2d(canvas), 0, 0, w, h)?.data
  const at = (x: number, y: number) => (y * w + x) * 4
  const solid = (x: number, y: number) => data !== undefined && x >= 0 && y >= 0 && x < w && y < h && data[at(x, y) + 3]! > 40
  /** Pine green: the branches, never the snow on them, the trunk or a garland. */
  const green = (x: number, y: number) => solid(x, y) && data![at(x, y) + 1]! > data![at(x, y)]! + 12 && data![at(x, y) + 1]! > data![at(x, y) + 2]! + 6
  const spans: ({ left: number; right: number } | null)[] = []
  let top = h
  let bottom = 0
  for (let y = 0; y < h; y++) {
    let left = -1
    let right = -1
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue
      if (left < 0) left = x
      right = x
    }
    spans.push(left < 0 ? null : { left, right })
    if (left >= 0) {
      top = Math.min(top, y)
      bottom = y
    }
  }
  const tipRow = spans[top] ?? { left: w / 2, right: w / 2 }
  const lastRow = spans[bottom] ?? { left: 0, right: w - 1 }
  const tall = bottom - top
  // Hooks: tries spread over the branches, kept apart from each other and off the top and the foot.
  const hooks: Vec[] = []
  for (let i = 0; i < 400 && hooks.length < ORNAMENTS.length; i++) {
    const y = Math.round(top + tall * (0.16 + 0.62 * hash2(i, 1, 1225)))
    const span = spans[y]
    if (!span || span.right - span.left < 12) continue
    const x = Math.round(span.left + 4 + (span.right - span.left - 8) * hash2(i, 2, 1225))
    if (!green(x, y) || !green(x, y + 3)) continue
    if (hooks.some((p) => Math.hypot(p.x - x, p.y - y) < Math.max(8, tall / 9))) continue
    hooks.push({ x, y })
  }
  // Strings of bulbs: slanted runs across the branches every few rows, one way then the other.
  const bulbs: (Vec & { color: number })[] = []
  let n = 0
  for (let y0 = top + Math.round(tall * 0.14), run = 0; y0 < top + tall * 0.84; y0 += Math.max(9, Math.round(tall / 9)), run++) {
    const a = spans[y0]
    const b = spans[Math.min(bottom, y0 + 7)]
    if (!a || !b) continue
    const from = run % 2 === 0 ? { x: a.left + 3, y: y0 } : { x: a.right - 3, y: y0 }
    const to = run % 2 === 0 ? { x: b.right - 3, y: y0 + 7 } : { x: b.left + 3, y: y0 + 7 }
    const steps = Math.max(1, Math.round(Math.abs(to.x - from.x) / 6))
    for (let k = 0; k <= steps; k++) {
      const x = Math.round(from.x + ((to.x - from.x) * k) / steps)
      const y = Math.round(from.y + ((to.y - from.y) * k) / steps + Math.sin((k / steps) * Math.PI) * 2)
      if (solid(x, y) && solid(x, y + 2)) bulbs.push({ x, y, color: n++ % BULBS.length })
    }
  }
  return { canvas, foot: { x: Math.round((lastRow.left + lastRow.right) / 2), y: bottom }, tip: { x: Math.round((tipRow.left + tipRow.right) / 2), y: top }, hooks, bulbs }
}

const treeOf = (stage: TreeStage): Tree | null => {
  const { file } = STAGES[stage]
  const held = trees.get(file)
  if (held) return held
  const canvas = pictures.copy(file)
  if (!canvas) return null
  const tree = read(canvas)
  trees.set(file, tree)
  return tree
}

const BASIN = 'realm/natal/basin'
const basins = canvasCache<'basin', HTMLCanvasElement>()

/** The frozen basin's picture, for the sheet. */
const basinArt = () => {
  let c = basins.get('basin')
  if (!c) {
    const copy = pictures.copy(BASIN)
    if (copy) basins.set('basin', (c = copy))
  }
  return c ?? null
}

/** Starts every stage's picture loading. */
export const loadTreeArt = () => {
  for (const s of STAGES) pictures.get(s.file)
  pictures.get(BASIN)
}

/** Where the presents stand round the trunk on the basin's snow (px from the tree's foot), back to front. */
const PRESENTS: readonly (Vec & { wrap: 'red' | 'green' | 'blue' })[] = [
  { x: -22, y: -4, wrap: 'blue' },
  { x: 20, y: -3, wrap: 'green' },
  { x: -10, y: 3, wrap: 'red' },
  { x: 9, y: 4, wrap: 'blue' },
  { x: -27, y: 5, wrap: 'green' },
  { x: 27, y: 6, wrap: 'red' },
]

/** Whether the bulbs and the star are lit: by night, and on the Christmas Night all day long. */
const lit = () => realmWinter.night || realmWinter.eve

/** Where the tree's foot stands (world px). */
const foot = (): Vec => ({ x: NATAL_TREE.foot.x, y: NATAL_TREE.foot.y - BASE_UP })

/** Whether the player's own trainer stands behind the giant, hidden by its branches: it thins to show them. */
const hides = (tree: Tree) => {
  const me = realmWinter.me
  if (!me) return false
  const f = foot()
  return me.y < NATAL_TREE.foot.y - 30 && me.y > f.y - (tree.foot.y - tree.tip.y) + 14 && Math.abs(me.x - f.x) < tree.canvas.width / 2 - 6
}

/**
 * Draws the tree at `stage` with its foot at (fx, fy), view px: the picture,
 * the ornaments hung by event day `day`, its bulbs and its star (`on`: lit),
 * and the presents round its trunk. `thin`: the giant goes see-through.
 */
const paintTree = (ctx: Ctx, fx: number, fy: number, stage: TreeStage, day: number, time: number, on: boolean, thin: boolean) => {
  const tree = treeOf(stage)
  if (!tree) return
  const left = fx - tree.foot.x
  const top = fy - tree.foot.y
  if (thin) ctx.globalAlpha = 0.4
  ctx.drawImage(tree.canvas, left, top)
  const hung = Math.min(ornamentsOn(day), STAGES[stage].holds, tree.hooks.length)
  for (let i = 0; i < hung; i++) {
    const hook = tree.hooks[i]!
    const art = ornament(i)
    ctx.drawImage(art, left + hook.x - (art.width >> 1), top + hook.y)
  }
  if (stage >= LIGHTS_AT) {
    const beat = Math.floor(time * 2.2)
    for (const [i, b] of tree.bulbs.entries()) {
      const color = BULBS[b.color]!
      // By day they rest, a few glinting; by night they chase along the strings, two in three lit.
      const shining = on ? detail.lean || (i + beat) % 3 !== 0 : (i * 7 + beat) % 11 === 0
      ctx.fillStyle = shining ? color.lit : color.rest
      ctx.fillRect(left + b.x, top + b.y, 2, 2)
      if (shining && on) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(left + b.x, top + b.y, 1, 1)
      }
    }
  }
  if (stage >= STAR_AT) {
    const art = on ? star().night : star().day
    const sx = left + tree.tip.x - (art.width >> 1)
    const sy = top + tree.tip.y - art.height + 4
    if (on && !detail.lean) {
      // Its rays, breathing.
      const reach = 5 + Math.round(Math.sin(time * 2.4) * 1.5)
      ctx.fillStyle = 'rgba(255,240,170,0.7)'
      const cx = sx + (art.width >> 1)
      const cy = sy + 5
      ctx.fillRect(cx - reach - 5, cy, reach, 1)
      ctx.fillRect(cx + 6, cy, reach, 1)
      ctx.fillRect(cx, cy - reach - 6, 1, reach)
    }
    ctx.drawImage(art, sx, sy)
  }
  if (thin) ctx.globalAlpha = 1
  if (stage >= LIGHTS_AT) {
    const n = stage >= STAR_AT ? PRESENTS.length : 4
    for (const p of PRESENTS.slice(0, n)) {
      const art = presentSprite(p.wrap)
      ctx.drawImage(art, fx + p.x - (art.width >> 1), fy + p.y - art.height + 4)
    }
  }
}

/** The plaza's tree, at the town's stage and day. */
const drawTree = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const stage = realmWinter.stage
  const tree = treeOf(stage)
  if (!tree) return
  const f = foot()
  paintTree(ctx, Math.round(f.x - camX), Math.round(f.y - camY), stage, realmWinter.day, time, lit(), stage >= GIANT_AT && hides(tree))
}

/** The tree's sheet shows it on a canvas this size (px), basin and all. */
export const TREE_VIEW = { w: 112, h: 184 } as const

/** Draws the tree in its basin for the sheet (`ui/realmNatal.ts`), filling a `TREE_VIEW` canvas; false until the pictures are in. */
export const drawTreeView = (ctx: Ctx, stage: TreeStage, day: number, time: number, on: boolean) => {
  const basin = basinArt()
  const tree = treeOf(stage)
  if (!basin || !tree) return false
  ctx.clearRect(0, 0, TREE_VIEW.w, TREE_VIEW.h)
  const fx = TREE_VIEW.w >> 1
  const fy = TREE_VIEW.h - 2
  ctx.drawImage(basin, fx - (basin.width >> 1), fy - basin.height + 1)
  paintTree(ctx, fx, fy - BASE_UP, stage, day, time, on, false)
  return true
}

/**
 * The lights the tree throws by night, for the town's dusk to add back
 * (`render/realmNatal.ts`): a pool round its bulbs and one round its star,
 * each (x, y) in view px with its radius and color.
 */
export const treeGlows = (camX: number, camY: number, time: number): { x: number; y: number; r: number; color: string }[] => {
  const stage = realmWinter.stage
  const tree = stage >= LIGHTS_AT ? treeOf(stage) : null
  if (!tree) return []
  const f = foot()
  const left = Math.round(f.x - camX) - tree.foot.x
  const top = Math.round(f.y - camY) - tree.foot.y
  const tall = tree.foot.y - tree.tip.y
  const glows = [{ x: left + tree.foot.x, y: top + tree.tip.y + Math.round(tall * 0.55), r: Math.round(tall * 0.5), color: '255,214,140' }]
  if (!detail.lean) for (const [i, b] of tree.bulbs.entries()) if (i % 3 === Math.floor(time * 2.2) % 3) glows.push({ x: left + b.x + 1, y: top + b.y + 1, r: 5, color: BULBS[b.color]!.glow })
  if (stage >= STAR_AT) glows.push({ x: left + tree.tip.x, y: top + tree.tip.y - 2, r: 16 + Math.round(Math.sin(time * 2.4) * 2), color: '255,236,150' })
  return glows
}

/** The tree as a standing piece, sorted just in front of its basin. */
export const treePiece = (): Piece => ({ y: NATAL_TREE.foot.y + 0.2, draw: drawTree })

/** Where one of the maypole's strings ties to the tree (world px), or null before the giant has its lights. */
export const treeTie = (): Vec | null => {
  const stage = realmWinter.stage
  const tree = stage >= LIGHTS_AT ? treeOf(stage) : null
  if (!tree) return null
  const f = foot()
  return { x: f.x, y: f.y - Math.round((tree.foot.y - tree.tip.y) * 0.72) }
}
