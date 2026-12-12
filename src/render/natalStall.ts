import { assetUrl } from '../assets'
import { context2d, createCanvas, drawable } from '../engine/pixelart'
import { NATAL_STALL } from './natalStallLayout'
import type { Piece } from './plaza'
import { detail } from './quality'
import { realmWinter } from './realmNatalArt'
import { drawPokemon, loadSpecies, loadedSprites } from './sprites'

/**
 * Natal 2026's winter stall on the Poké Realm's trail (`NATAL_STALL`): the
 * booth (a PixelLab PNG in the town's snowy buildings' style), its keeper and
 * the lights that blink along its awning once the device's night falls.
 * Client art, there only while the stall is (`ui/natalStall.ts` decides as
 * the Realm opens).
 */

type Ctx = CanvasRenderingContext2D

/** The picture's rows below the booth's doorstep: the snow heaped at its foot. */
const BELOW = 6

let art: { img: HTMLImageElement; shadow: HTMLCanvasElement | null } | null = null

const stallArt = () => {
  if (!art) {
    const img = new Image()
    img.src = assetUrl('realm/natal-stall.png')
    art = { img, shadow: null }
    void loadSpecies(NATAL_STALL.keeper.dex).catch(() => {})
  }
  return drawable(art.img) ? art : null
}

/** How flat the booth's shadow lies, as the town's pieces' (`render/realmArt.ts`). */
const SQUASH = 0.28
const SHADOW = 'rgba(30,40,30,0.3)'

const shadowOf = (a: NonNullable<typeof art>) => {
  if (a.shadow) return a.shadow
  const s = createCanvas(a.img.width, Math.max(1, Math.round(a.img.height * SQUASH)))
  const ctx = context2d(s)
  ctx.drawImage(a.img, 0, 0, a.img.width, a.img.height, 0, 0, s.width, s.height)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = SHADOW
  ctx.fillRect(0, 0, s.width, s.height)
  return (a.shadow = s)
}

/** The picture's top left in the room. */
const origin = (img: HTMLImageElement) => ({ x: Math.round(NATAL_STALL.at.x - img.width / 2), y: NATAL_STALL.at.y + BELOW - img.height })

/** Under everyone: the booth's shadow and, at night, the light its lantern throws on the snow before the counter. */
export const drawStallGround = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const a = stallArt()
  if (!a) return
  const shadow = shadowOf(a)
  const o = origin(a.img)
  ctx.drawImage(shadow, o.x - Math.round(camX) + 2, NATAL_STALL.at.y + BELOW - shadow.height - Math.round(camY) + 2)
  if (!realmWinter.night) return
  ctx.globalAlpha = 0.1 + 0.03 * Math.sin(time * 3.7)
  ctx.fillStyle = '#ffd070'
  ctx.beginPath()
  ctx.ellipse(Math.round(NATAL_STALL.at.x - camX), Math.round(NATAL_STALL.at.y + 10 - camY), 40, 9, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

let pieces: readonly Piece[] | null = null

/** The stall's standing pieces, sorted by their feet among the walkers: the booth and its keeper. */
export const stallPieces = (): readonly Piece[] =>
  (pieces ??= [
    {
      y: NATAL_STALL.at.y,
      draw: (ctx, camX, camY, time) => {
        const a = stallArt()
        if (!a) return
        const o = origin(a.img)
        const x = o.x - Math.round(camX)
        const y = o.y - Math.round(camY)
        ctx.drawImage(a.img, x, y)
        if (detail.lean || !realmWinter.night) return
        // At night a warm glow breathes over the booth's front.
        ctx.globalAlpha = 0.06 + 0.04 * (0.5 + 0.5 * Math.sin(time * 2.3))
        ctx.fillStyle = '#ffe9a0'
        ctx.fillRect(x + 8, y + Math.round(a.img.height * 0.45), a.img.width - 16, Math.round(a.img.height * 0.4))
        ctx.globalAlpha = 1
      },
    },
    {
      y: NATAL_STALL.keeper.y,
      draw: (ctx, camX, camY, time) => {
        const s = loadedSprites(NATAL_STALL.keeper.dex)
        if (s) drawPokemon(ctx, s, 'Idle', NATAL_STALL.keeper.facing, time, Math.round(NATAL_STALL.keeper.x - camX), Math.round(NATAL_STALL.keeper.y - camY))
      },
    },
  ])

/** Where the stall's label floats (world px, its bottom): over the booth's roof. */
export const stallLabelTop = () => NATAL_STALL.at.y + BELOW - (art && drawable(art.img) ? art.img.height : 80) - 3
