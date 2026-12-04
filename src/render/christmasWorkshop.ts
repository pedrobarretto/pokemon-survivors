import { blitCentered, blitEllipse } from '../engine/pixelart'
import { ENEMIES } from '../data/enemies'
import { COTTAGE } from '../game/landmarkLayout'
import { featuresNear } from '../game/terrain'
import type { Game } from '../game/types'
import { art, lazy } from './art'
import { presentSprite } from './natalArt'
import { detail } from './quality'
import { drawPokemon, loadedSprites } from './sprites'

/**
 * The Oficina do Delibird (Natal 2026): in a Christmas run the map's cottage
 * is Delibird's workshop, dressed over the cottage's own floor and inside its
 * walls: a rug, a stack of wrapped presents by the north wall, a little lit tree
 * and Delibird itself, busy by the table. Looks only (the crate's presents
 * are `workshopPresents`).
 */

type Ctx = CanvasRenderingContext2D

const DELIBIRD_DEX = ENEMIES.delibird.dex

/** A small tree for indoors, lit: 1 its boughs, 2 their shade, 3 the pot, 4 the star; the bulbs are drawn over it. */
const TREE = [
  '......4......',
  '.....444.....',
  '......1......',
  '.....111.....',
  '....11211....',
  '.....121.....',
  '....11111....',
  '...1121211...',
  '..112111211..',
  '....12121....',
  '...1111111...',
  '..112121211..',
  '.11211121121.',
  '...1211121...',
  '..111111111..',
  '.11212121211.',
  '1121112111211',
  '.....333.....',
  '.....333.....',
  '....33333....',
]

/** A roll of wrapping paper and a pair of scissors' worth of ribbon: the workbench's clutter. */
const RIBBON = ['.11..11.', '1221221.', '.11211..', '..121...', '.12.21..', '12...21.']

const WORKSHOP_ART = lazy(() => ({
  tree: art(TREE, { 1: '#2f8a4a', 2: '#1f6a3c', 3: '#8a5a30', 4: '#f2b824' }, '#12301f'),
  ribbon: art(RIBBON, { 1: '#a82430', 2: '#f06a58' }),
  twinkle: art(['.1.', '121', '.1.'], { 1: '#fff6c8', 2: '#ffffff' }),
}))

const BULBS = ['#ffd84a', '#ff5a52', '#58c8ff', '#7ae87a'] as const

/** The little tree's bulbs, on its sprite (outline included). */
const TREE_BULBS: ReadonlyArray<readonly [number, number]> = [[6, 5], [8, 8], [4, 9], [9, 12], [3, 13], [7, 14], [11, 16], [5, 17], [2, 17]]

/** A rug of `w` × `h` px centered at (x, y): red, a golden border and a lighter middle, hard-edged. */
const rug = (ctx: Ctx, x: number, y: number, w: number, h: number) => {
  const left = Math.round(x - w / 2)
  const top = Math.round(y - h / 2)
  ctx.fillStyle = '#7a1420'
  ctx.fillRect(left, top, w, h)
  ctx.fillStyle = '#f2b824'
  ctx.fillRect(left + 1, top + 1, w - 2, h - 2)
  ctx.fillStyle = '#b8232e'
  ctx.fillRect(left + 2, top + 2, w - 4, h - 4)
  ctx.fillStyle = '#d83a3a'
  ctx.fillRect(left + 5, top + 4, w - 10, h - 8)
  // Tassels on the short sides.
  ctx.fillStyle = '#f2b824'
  for (let yy = top + 1; yy < top + h - 1; yy += 2) {
    ctx.fillRect(left - 1, yy, 1, 1)
    ctx.fillRect(left + w, yy, 1, 1)
  }
}

/** One workshop inside the cottage anchored at its door (x, y), its yard on `side` (1 east, -1 west). */
const drawWorkshop = (ctx: Ctx, x: number, y: number, side: number, t: number, seed: number) => {
  const a = WORKSHOP_ART()
  const { depth: D } = COTTAGE
  rug(ctx, x + 16 * side, y - 27, 38, 18)
  // The little tree in the corner by the door, away from the crate, with presents under it.
  const tx = Math.round(x - 34 * side)
  const ty = Math.round(y - 22)
  blitEllipse(ctx, 6, 2, 'rgba(24,16,16,0.3)', tx, ty)
  const treeLeft = tx - Math.floor(a.tree.width / 2)
  const treeTop = ty - a.tree.height + 2
  ctx.drawImage(a.tree, treeLeft, treeTop)
  for (let i = 0; i < TREE_BULBS.length; i++) {
    const [bx, by] = TREE_BULBS[i]!
    const on = detail.lean || (Math.floor(t * 4) + i + seed) % 3 !== 0
    ctx.fillStyle = on ? BULBS[(i + seed) % BULBS.length]! : '#3a4a44'
    ctx.fillRect(treeLeft + bx, treeTop + by, 1, 1)
  }
  if ((t * 1.5 + seed * 0.3) % 1 < 0.3) blitCentered(ctx, a.twinkle, tx, treeTop + 1)
  // Two presents under it, low enough for the tree to stand over them.
  const pile = [
    ['blue', -9, 3],
    ['red', 8, 5],
  ] as const
  for (const [wrap, dx, dy] of pile) {
    const s = presentSprite(wrap)
    ctx.drawImage(s, Math.round(tx + dx * side - s.width / 2), Math.round(ty + dy - s.height + 3))
  }
  // The workbench: wrapped presents stacked by the north wall, ribbon lying about.
  const bx = Math.round(x + 22 * side)
  const by = Math.round(y - D + 22)
  for (const [wrap, dx, dy] of [['red', -9, 0], ['green', 5, 1], ['blue', -2, -9]] as const) {
    const s = presentSprite(wrap)
    blitEllipse(ctx, 6, 2, 'rgba(24,16,16,0.25)', bx + dx * side, by + dy)
    ctx.drawImage(s, Math.round(bx + dx * side - s.width / 2), Math.round(by + dy - s.height + 3))
  }
  ctx.drawImage(a.ribbon, Math.round(x + 30 * side - a.ribbon.width / 2), Math.round(y - 34))
  // Delibird, facing the door (dir 0: south), on the rug.
  const sprites = loadedSprites(DELIBIRD_DEX)
  if (!sprites) return
  const dx = Math.round(x + 16 * side)
  const dy = Math.round(y - 24)
  blitEllipse(ctx, Math.max(4, Math.round(sprites.bodyW * 0.36)), 2, 'rgba(24,16,16,0.3)', dx, dy)
  drawPokemon(ctx, sprites, 'Idle', 0, t + seed, dx, dy, {})
}

/** Every Oficina do Delibird near the view (world px, ground layer, after the landmarks' floors): the cottages of a Christmas run. */
export const drawWorkshops = (ctx: Ctx, g: Game, camX: number, camY: number, t: number) => {
  if (g.christmas === null) return
  const { w, h } = g.view
  for (const f of featuresNear(g, camX + w / 2, camY + h / 2, w / 2 + 120, h / 2 + 120)) {
    const lm = f.landmark
    if (lm?.id !== 'cottage') continue
    drawWorkshop(ctx, lm.x, lm.y, lm.variant % 2 === 0 ? 1 : -1, t, lm.cell & 7)
  }
}
