import { assetUrl } from '../assets'
import type { Shape } from '../data/realmMap'
import type { Dir8 } from '../engine/math'
import { blitPacked, context2d, createCanvas, textSprite } from '../engine/pixelart'
import type { Piece } from './plaza'
import { drawPokemon, loadedSprites, loadSpecies } from './sprites'

/**
 * The Chalé do Delibird under construction on the Poké Realm's plaza, while
 * Natal 2026 counts down (`ui/realm.ts` asks `natalToday`): the half-built
 * chalet (a PixelLab PNG), a sign with the opening day and three Pokémon at
 * work. Client art only: it isn't in `TOWN_LAYOUT` nor in `REALM_ROOMS`, so
 * the relays never hear of it, and the screen adds its `solid` to the
 * walker's own ground. The chalet itself (a room and its door) comes with the
 * event, from its own front.
 */

type Ctx = CanvasRenderingContext2D

/**
 * Where the site stands (room px): the lot west of the café, in the row of
 * buildings along the plaza's north, off the paving. `at` is the art's bottom
 * middle; `solids` the walls' footprint and the sign's post.
 */
export const NATAL_SITE = {
  at: { x: 204, y: 122 },
  solids: [
    { kind: 'rect', x: 153, y: 98, w: 100, h: 24 },
    { kind: 'rect', x: 241, y: 137, w: 5, h: 3 },
  ],
  sign: { x: 243, y: 140, text: '12.12' },
} as const satisfies { at: { x: number; y: number }; solids: readonly Shape[]; sign: { x: number; y: number; text: string } }

/** A Pokémon at work: standing, or (with `to`) carrying along the front between `x` and `to`. */
type Builder = { dex: number; x: number; y: number; facing: Dir8; to?: number }

/** Bibarel (the Realm's carpenter) on the doorstep, Delibird out front minding the work, Timburr carrying its log from the logs along the front, short of the sign, and back. None stands west of the logs: the co-op portal's label floats there, wider on a phone. */
const BUILDERS: readonly Builder[] = [
  { dex: 400, x: 204, y: 126, facing: 0 },
  { dex: 225, x: 206, y: 152, facing: 0 },
  { dex: 532, x: 184, y: 133, facing: 5, to: 222 },
]

/** A carrier's pace (px/s) and its rest at each end (s). */
const PACE = 14
const REST = 2.4

/** Where a builder is at `time`: a carrier walks to its far end, rests looking up the ladder, walks back and rests by the logs. */
const builderAt = (b: Builder, time: number): { x: number; facing: Dir8; moving: boolean } => {
  if (b.to === undefined) return { x: b.x, facing: b.facing, moving: false }
  const leg = (b.to - b.x) / PACE
  const k = time % (2 * (leg + REST))
  if (k < leg) return { x: b.x + k * PACE, facing: 2, moving: true }
  if (k < leg + REST) return { x: b.to, facing: 3, moving: false }
  if (k < 2 * leg + REST) return { x: b.to - (k - leg - REST) * PACE, facing: 6, moving: true }
  return { x: b.x, facing: b.facing, moving: false }
}

let art: { img: HTMLImageElement; shadow: HTMLCanvasElement | null } | null = null

/** The site's PNG, asked for on first use; null until it's in. */
const siteArt = () => {
  if (!art) {
    const img = new Image()
    img.src = assetUrl('realm/natal-site.png')
    art = { img, shadow: null }
    for (const b of BUILDERS) void loadSpecies(b.dex).catch(() => {})
  }
  return art.img.complete && art.img.naturalWidth > 0 ? art : null
}

/** How flat the site's shadow lies, as the town's pieces' (`render/realmArt.ts`). */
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

/** Under everyone: the site's shadow and its builders'. */
export const drawNatalSiteGround = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const a = siteArt()
  if (!a) return
  const { at } = NATAL_SITE
  const shadow = shadowOf(a)
  ctx.drawImage(shadow, Math.round(at.x - camX - a.img.width / 2) + 2, Math.round(at.y - camY - shadow.height) + 2)
  ctx.fillStyle = SHADOW
  for (const b of BUILDERS) {
    ctx.beginPath()
    ctx.ellipse(Math.round(builderAt(b, time).x - camX), Math.round(b.y - camY), 8, 3, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** The sign's plank on its post, snow on top, the opening day painted on it; (x, y) its foot. */
const drawSign = (ctx: Ctx, x: number, y: number) => {
  const text = textSprite(NATAL_SITE.sign.text, '#fff6dc', '#4a2c14')
  const half = Math.ceil(text.w / 2) + 2
  ctx.fillStyle = '#3a2414'
  ctx.fillRect(x - 1, y - 9, 3, 9)
  ctx.fillRect(x - half - 1, y - 21, half * 2 + 2, 13)
  ctx.fillStyle = '#b07a44'
  ctx.fillRect(x - half, y - 20, half * 2, 11)
  ctx.fillStyle = '#8a5a2e'
  ctx.fillRect(x - half, y - 11, half * 2, 2)
  ctx.fillRect(x, y - 8, 1, 7)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x - half - 1, y - 23, half * 2 + 2, 3)
  ctx.fillRect(x - half + 2, y - 20, 2, 1)
  ctx.fillRect(x + half - 5, y - 20, 3, 1)
  blitPacked(ctx, text, x, y - 14)
}

let pieces: readonly Piece[] | null = null

/** The site's standing pieces, sorted by their feet among the walkers like the town's (`townPieces`). */
export const natalSitePieces = (): readonly Piece[] =>
  (pieces ??= [
    {
      y: NATAL_SITE.at.y,
      draw: (ctx, camX, camY) => {
        const a = siteArt()
        if (a) ctx.drawImage(a.img, Math.round(NATAL_SITE.at.x - camX - a.img.width / 2), Math.round(NATAL_SITE.at.y - camY - a.img.height))
      },
    },
    { y: NATAL_SITE.sign.y, draw: (ctx, camX, camY) => siteArt() && drawSign(ctx, Math.round(NATAL_SITE.sign.x - camX), Math.round(NATAL_SITE.sign.y - camY)) },
    ...BUILDERS.map(
      (b): Piece => ({
        y: b.y,
        draw: (ctx, camX, camY, time) => {
          const s = siteArt() && loadedSprites(b.dex)
          if (!s) return
          const now = builderAt(b, time)
          drawPokemon(ctx, s, now.moving ? 'Walk' : 'Idle', now.facing, time, Math.round(now.x - camX), Math.round(b.y - camY))
        },
      }),
    ),
  ])
