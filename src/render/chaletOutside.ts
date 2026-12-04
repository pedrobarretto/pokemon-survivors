import { assetUrl } from '../assets'
import { CHALET_LOT } from '../data/chaletRoom'
import { context2d, createCanvas, drawable } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import type { Piece } from './plaza'
import { detail } from './quality'

/**
 * The Chalé do Delibird on the Poké Realm's plaza, from Natal 2026's opening
 * day through the grace (`ui/realm.ts` asks the day as the Realm opens): the
 * finished chalet (a PixelLab PNG) on the lot where the teaser's site stood
 * (`render/natalSite.ts`), in the same footprint, smoke rising from its
 * chimney and its windows aglow. Client art, like the site: its walls are the
 * walker's own ground (`CHALET_LOT.solids`); the relay only knows the door.
 */

type Ctx = CanvasRenderingContext2D

/** The picture's rows below its doorstep (the presents by the door hang lower than the walls' foot). */
const BELOW = 4
/** Where the chimney's mouth and the two windows are in the picture (px from its top left). */
const CHIMNEY = { x: 37, y: 12 }
const WINDOWS = [
  { x: 31, y: 68, w: 7, h: 11 },
  { x: 80, y: 68, w: 7, h: 11 },
]

let art: { img: HTMLImageElement; shadow: HTMLCanvasElement | null } | null = null

const chaletArt = () => {
  if (!art) {
    const img = new Image()
    img.src = assetUrl('realm/chalet.png')
    art = { img, shadow: null }
  }
  return drawable(art.img) ? art : null
}

/** How flat the chalet's shadow lies, as the town's pieces' (`render/realmArt.ts`). */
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
const origin = (img: HTMLImageElement) => ({ x: Math.round(CHALET_LOT.at.x - img.width / 2), y: CHALET_LOT.at.y + BELOW - img.height })

/** Under everyone: the chalet's shadow, and the light its door and windows throw on the snow before it. */
export const drawChaletOutsideGround = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const a = chaletArt()
  if (!a) return
  const shadow = shadowOf(a)
  const o = origin(a.img)
  ctx.drawImage(shadow, o.x - Math.round(camX) + 2, CHALET_LOT.at.y + BELOW - shadow.height - Math.round(camY) + 2)
  ctx.globalAlpha = 0.1 + 0.03 * Math.sin(time * 4.1)
  ctx.fillStyle = '#ffd070'
  ctx.beginPath()
  ctx.ellipse(Math.round(CHALET_LOT.at.x - camX), Math.round(CHALET_LOT.at.y + 8 - camY), 44, 10, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

let pieces: readonly Piece[] | null = null

/** The chalet's standing piece, sorted by its feet among the walkers: the building, its windows' flicker and the chimney's smoke. */
export const chaletOutsidePieces = (): readonly Piece[] =>
  (pieces ??= [
    {
      y: CHALET_LOT.at.y,
      draw: (ctx, camX, camY, time) => {
        const a = chaletArt()
        if (!a) return
        const o = origin(a.img)
        const x = o.x - Math.round(camX)
        const y = o.y - Math.round(camY)
        ctx.drawImage(a.img, x, y)
        // The fire inside, flickering through the windows.
        ctx.fillStyle = '#fff2a8'
        for (const [i, w] of WINDOWS.entries()) {
          ctx.globalAlpha = 0.1 + 0.18 * (0.5 + 0.5 * Math.sin(time * (5 + i) + i * 2))
          ctx.fillRect(x + w.x, y + w.y, w.w, w.h)
        }
        ctx.globalAlpha = 1
        if (detail.lean) return
        // Smoke from the chimney: puffs that rise, drift east and thin out.
        ctx.fillStyle = '#e8eef8'
        for (let i = 0; i < 5; i++) {
          const life = (time * 0.22 + i / 5) % 1
          const size = 2 + Math.round(life * 3)
          ctx.globalAlpha = 0.55 * (1 - life)
          ctx.fillRect(Math.round(x + CHIMNEY.x + 4 + life * 10 + Math.sin(time * 0.8 + i * 2.3) * 2 + hash2(i, 0, 71) * 2), Math.round(y + CHIMNEY.y - 10 - life * 20), size, size)
        }
        ctx.globalAlpha = 1
      },
    },
  ])
