import { assetUrl } from '../assets'
import { artImages, canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { presentSprite } from './chaletPresents'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'
import type { Strand } from './realmNatalLayout'
import { ARCADE_WREATH, EVE_STRANDS, GIFT_PILES, LIGHTHOUSE_TOP, PIER_PROPS, RINK_HUT, type GiftPile, type PierProp } from './realmNatalPierLayout'
import { rinkPieces } from './realmNatalRink'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'

/**
 * Natal 2026's pier beyond the rink's own ice and fence
 * (`render/realmNatalRink.ts`): the hut with its smoke and its keeper, the
 * rack of skates and the benches, the piles of presents on the sand, the
 * wreath on the arcade and, on the Festa de Natal, the canopy of lights over
 * the ice and the star on the lighthouse. Where each stands is
 * `render/realmNatalPierLayout.ts`. Client art, there only while the town's
 * winter is up.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- The pictures ---------------- */

type Art = PierProp['art'] | 'wreath'

const FILES: Record<Art, string> = { hut: 'realm/pier/rink-hut', bench: 'realm/pier/rink-bench', rack: 'realm/pier/rink-rack', wreath: 'furniture/xmasWreath' }

const pictures = artImages((art: Art) => assetUrl(`${FILES[art]}.png`))
const copies = canvasCache<string, { canvas: HTMLCanvasElement; shadow: HTMLCanvasElement }>()

/** How flat a piece's shadow lies, as the town's pieces' (`render/realmArt.ts`). */
const SQUASH = 0.28
const SHADOW = 'rgba(30,40,30,0.3)'

/** A picture ready to draw (mirrored for `flip`) with its shadow; null until it's in. */
const pic = (art: Art, flip = false) => {
  const key = `${art}:${flip}`
  const held = copies.get(key)
  if (held) return held
  const source = pictures.copy(art)
  if (!source) return null
  let canvas = source
  if (flip) {
    canvas = createCanvas(source.width, source.height)
    const g = context2d(canvas)
    g.translate(source.width, 0)
    g.scale(-1, 1)
    g.drawImage(source, 0, 0)
  }
  const shadow = createCanvas(canvas.width, Math.max(1, Math.round(canvas.height * SQUASH)))
  const g = context2d(shadow)
  g.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, shadow.width, shadow.height)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = SHADOW
  g.fillRect(0, 0, shadow.width, shadow.height)
  const made = { canvas, shadow }
  copies.set(key, made)
  return made
}

let loaded = false

/** Starts the pier's pictures and its keeper loading. */
const loadPier = () => {
  if (loaded) return
  loaded = true
  for (const art of Object.keys(FILES) as Art[]) pictures.get(art)
  void loadSpecies(RINK_HUT.keeper.dex).catch(() => {})
}

/* ---------------- The presents ---------------- */

const piles = canvasCache<number, { canvas: HTMLCanvasElement; dx: number; dy: number }>()

/** A pile painted once: its boxes back to front, and where its picture's top-left stands from its foot. */
const pileArt = (pile: GiftPile, i: number) => {
  let made = piles.get(i)
  if (made) return made
  const boxes = pile.boxes.map(([box, dx, dy]) => ({ sprite: presentSprite(box), dx, dy }))
  const left = Math.min(...boxes.map((b) => b.dx - Math.ceil(b.sprite.width / 2)))
  const right = Math.max(...boxes.map((b) => b.dx + Math.ceil(b.sprite.width / 2)))
  const top = Math.min(...boxes.map((b) => b.dy - b.sprite.height))
  const bottom = Math.max(...boxes.map((b) => b.dy))
  const canvas = createCanvas(right - left + 1, bottom - top + 1)
  const g = context2d(canvas)
  for (const b of [...boxes].sort((p, q) => p.dy - q.dy)) g.drawImage(b.sprite, b.dx - Math.round(b.sprite.width / 2) - left, b.dy - b.sprite.height - top)
  made = { canvas, dx: left, dy: top }
  piles.set(i, made)
  return made
}

/* ---------------- Under everyone ---------------- */

/** The pier's own shadows, under everyone: the hut's, the rack's and the benches', and the presents'. */
export const drawPierGround = (ctx: Ctx, camX: number, camY: number) => {
  loadPier()
  for (const p of PIER_PROPS) {
    const a = pic(p.art, p.flip)
    if (a) ctx.drawImage(a.shadow, Math.round(p.x - a.canvas.width / 2 - camX) + 2, Math.round(p.y - a.shadow.height - camY) + 2)
  }
  ctx.fillStyle = SHADOW
  for (const g of GIFT_PILES) {
    ctx.beginPath()
    ctx.ellipse(Math.round(g.x - camX) + 1, Math.round(g.y - camY), 12, 3, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.ellipse(Math.round(RINK_HUT.keeper.x - camX), Math.round(RINK_HUT.keeper.y - camY), 7, 3, 0, 0, Math.PI * 2)
  ctx.fill()
}

/* ---------------- Among the walkers ---------------- */

/** The hut's life: smoke from its chimney, its window's fire flickering, and the steam of the mugs on its counter. */
const drawHutLife = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const w = RINK_HUT.window
  // The fire inside: the pane breathes, brighter by night.
  ctx.globalAlpha = (realmWinter.night ? 0.16 : 0.07) + 0.05 * Math.sin(time * 5.3) * Math.sin(time * 2.1)
  ctx.fillStyle = '#fff0a0'
  ctx.fillRect(w.x - Math.round(camX), w.y - Math.round(camY), w.w, w.h)
  ctx.globalAlpha = 1
  if (detail.lean) return
  for (let i = 0; i < 5; i++) {
    const k = (time * 0.28 + i / 5) % 1
    const x = RINK_HUT.chimney.x + Math.sin(k * 5 + i * 1.7) * 2.5 + k * 9
    const y = RINK_HUT.chimney.y - k * 26
    const size = k < 0.25 ? 2 : k < 0.7 ? 3 : 2
    ctx.globalAlpha = 0.75 * (1 - k)
    ctx.fillStyle = '#f2f6fc'
    ctx.fillRect(Math.round(x - camX), Math.round(y - camY), size, size)
    ctx.fillStyle = '#d6e2f2'
    ctx.fillRect(Math.round(x - camX), Math.round(y - camY) + size - 1, size, 1)
  }
  // Steam over the two mugs on the counter.
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 2; i++) {
    const k = (time * 0.9 + i * 0.5) % 1
    ctx.globalAlpha = 0.7 * (1 - k)
    ctx.fillRect(Math.round(w.x + 26 + i * 5 + Math.sin(k * 6 + i) - camX), Math.round(w.y + 12 - k * 7 - camY), 1, 1)
  }
  ctx.globalAlpha = 1
}

/** The star the lighthouse wears on the Festa de Natal: 1 its rim, 2 its gold, 3 its light. */
const STAR = ['....1....', '...121...', '...121...', '111131111', '.1233321.', '..12321..', '..12221..', '.121.121.', '.11...11.']
const STAR_INK: Record<string, string> = { 1: '#a86a00', 2: '#ffd23a', 3: '#fff6c0' }

const drawStar = (ctx: Ctx, x: number, y: number, time: number) => {
  STAR.forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      if (!STAR_INK[ch]) return
      ctx.fillStyle = STAR_INK[ch]!
      ctx.fillRect(x - 4 + dx, y - 8 + dy, 1, 1)
    }),
  )
  if (detail.lean) return
  // Its rays, turning on and off.
  ctx.fillStyle = '#fff6c0'
  const beat = Math.floor(time * 3) % 4
  for (const [dx, dy] of [[0, -11], [7, -4], [-7, -4], [5, 3], [-5, 3]] as const) if ((Math.abs(dx) + Math.abs(dy) + beat) % 2 === 0) ctx.fillRect(x + dx, y - 4 + dy, 1, 1)
  if (beat === 0) {
    ctx.fillRect(x - 1, y - 12, 3, 1)
    ctx.fillRect(x, y - 13, 1, 3)
  }
}

/** Draws a string of lights (`render/realmNatal.ts`'s own, handed in so the two never import each other). */
export type DrawStrand = (ctx: Ctx, s: Strand, seed: number, camX: number, camY: number, time: number) => void

let pieces: readonly Piece[] | null = null

/**
 * The pier's winter pieces, each sorted by its feet among the walkers: the
 * rink's (fence, poles, skaters), the hut and its keeper, the rack and the
 * benches, the presents, the arcade's wreath, and the Festa's canopy and
 * star (there in the list every day, drawn only then).
 */
export const pierPieces = (strand: DrawStrand): readonly Piece[] =>
  (pieces ??= [
    ...rinkPieces(),
    ...PIER_PROPS.map(
      (p): Piece => ({
        y: p.y,
        draw: (ctx, camX, camY, time) => {
          const a = pic(p.art, p.flip)
          if (!a) return
          ctx.drawImage(a.canvas, Math.round(p.x - a.canvas.width / 2 - camX), Math.round(p.y - a.canvas.height - camY))
          if (p.art === 'hut') drawHutLife(ctx, camX, camY, time)
        },
      }),
    ),
    {
      y: RINK_HUT.keeper.y,
      draw: (ctx, camX, camY, time) => {
        const s = loadedSprites(RINK_HUT.keeper.dex)
        if (s) drawPokemon(ctx, s, 'Idle', RINK_HUT.keeper.facing, time, Math.round(RINK_HUT.keeper.x - camX), Math.round(RINK_HUT.keeper.y - camY))
      },
    },
    ...GIFT_PILES.map(
      (g, i): Piece => ({
        y: g.y,
        draw: (ctx, camX, camY, time) => {
          const a = pileArt(g, i)
          ctx.drawImage(a.canvas, Math.round(g.x + a.dx - camX), Math.round(g.y + a.dy - camY))
          // A ribbon catching the light now and then.
          if (detail.lean || (time * 0.6 + hash2(i, 3, 77) * 5) % 5 > 0.3) return
          ctx.fillStyle = '#ffffff'
          const x = Math.round(g.x - camX + (hash2(i, 4, 77) - 0.5) * 12)
          const y = Math.round(g.y - camY - 6 - hash2(i, 5, 77) * 8)
          ctx.fillRect(x - 1, y, 3, 1)
          ctx.fillRect(x, y - 1, 1, 3)
        },
      }),
    ),
    {
      // Over the arcade's doors, just in front of its picture.
      y: 138.5,
      draw: (ctx, camX, camY) => {
        const a = pic('wreath')
        if (a) ctx.drawImage(a.canvas, Math.round(ARCADE_WREATH.x - a.canvas.width / 2 - camX), Math.round(ARCADE_WREATH.y - a.canvas.height / 2 - camY))
      },
    },
    ...EVE_STRANDS.map((s, i): Piece => ({ y: s.y, draw: (ctx, camX, camY, time) => void (realmWinter.eve && strand(ctx, s, i * 3 + 1, camX, camY, time)) })),
    {
      // On the lighthouse's roof, in front of its picture.
      y: 150.5,
      draw: (ctx, camX, camY, time) => void (realmWinter.eve && drawStar(ctx, Math.round(LIGHTHOUSE_TOP.x - camX), Math.round(LIGHTHOUSE_TOP.y - camY), time)),
    },
  ])
