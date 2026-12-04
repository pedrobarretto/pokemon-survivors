import { blitCentered, blitEllipse, type PixelSprite } from '../engine/pixelart'
import { ENEMIES } from '../data/enemies'
import { ESCORT, FIELD_TUNING } from '../game/fieldMissionRules'
import type { MapEventOf } from '../game/mapEvents'
import type { Game } from '../game/types'
import { art, lazy, toIconUrl } from './art'
import { HURT_TINT } from './flashes'
import { drawPresent } from './christmasRunArt'
import { drawPokemon, loadedSprites } from './sprites'
import { dashedRing } from './strokes'

/**
 * The field missions as a Christmas run shows them (Natal 2026; their rules
 * are `game/fieldMissions.ts`'s): Chaminés, the collect mission's stops as
 * chimneys to drop a present down, and Trenó atolado, the escort as Stantler
 * hitched to a sled of presents, led to its drop-off. Code-authored art.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- Chaminés ---------------- */

/** A brick chimney under snow, its mouth open to the sky: 1 snow, 2 the rim, 3 brick, 4 mortar and shade, 5 the dark mouth, 6 snow in shade. */
const CHIMNEY = [
  '..111111111..',
  '.12222222221.',
  '.25555555552.',
  '.25555555552.',
  '.22222222222.',
  '.11222222211.',
  '..334333433..',
  '..333333333..',
  '..433343334..',
  '..333333333..',
  '..334333433..',
  '..333333333..',
  '..433343334..',
  '.1333333331..',
  '1111633661111',
  '.11111111111.',
]
const CHIMNEY_COLORS = { 1: '#ffffff', 2: '#7a3a30', 3: '#b8553f', 4: '#8a3d2e', 5: '#241618', 6: '#cfe0f2' } as const

const MISSION_ART = lazy(() => ({
  chimney: art(CHIMNEY, CHIMNEY_COLORS, '#3a1c18'),
  // A candy-cane pole with a golden ball: the sled's drop-off.
  pole: art(['.555.', '.555.', '.121.', '.211.', '.112.', '.121.', '.211.', '.112.', '.121.', '.211.', '.112.', '.121.', '.211.', '.112.', '.121.', '.222.'], { 1: '#ffffff', 2: '#d83a3a', 5: '#f2b824' }, '#4a1418'),
  // The sled, heading right: 1 the runners, 2 its red body, 3 the stripe, 4 a present, 5 its ribbon, 6 the sack, 7 the sack in shade.
  sled: art(
    [
      '.....666...44........',
      '....66667.4544.......',
      '...6666677.444.......',
      '..66666677.454.....1.',
      '.2222222222222222.1..',
      '.2333333333333332.1..',
      '.2222222222222222.1..',
      '..1...........1..1...',
      '..1...........1.1....',
      '111111111111111111...',
    ],
    { 1: '#c89848', 2: '#c8302e', 3: '#f06a58', 4: '#2f9a50', 5: '#f2b824', 6: '#b88448', 7: '#8a5c2c' },
    '#3a1810',
  ),
  // Snow piled over a stuck sled's runners.
  drift: art(['...1111....', '.11111111..', '11111111111', '.666666666.'], { 1: '#ffffff', 6: '#cfe0f2' }, '#8aa8cc'),
  heart: art(['.11.11.', '1221221', '1222221', '.12221.', '..121..', '...1...'], { 1: '#902848', 2: '#f878a8' }, '#181818'),
}))

export const chimneyIcon = () => toIconUrl('natal:chimney', () => MISSION_ART().chimney)
export const sledIcon = () => toIconUrl('natal:sled', () => MISSION_ART().sled)

/** The chimney's and the sled's small signs in an edge arrow. */
const MARKS = lazy(() => ({
  chimney: art(['.11111.', '.25552.', '.22222.', '..333..', '..343..', '..333..', '.11111.'], { 1: '#ffffff', 2: '#7a3a30', 3: '#b8553f', 4: '#8a3d2e', 5: '#241618' }),
  sled: art(['..66.4..', '.6664..1', '2222221.', '2333321.', '.1...1..', '1111111.'], { 1: '#c89848', 2: '#c8302e', 3: '#f06a58', 4: '#2f9a50', 6: '#b88448' }),
}))
export const chimneyMark = (): PixelSprite => MARKS().chimney
export const sledMark = (): PixelSprite => MARKS().sled

/** Smoke rising from a chimney once its present went down: a few round puffs on the clock alone, grey enough to read against the snow. */
const smoke = (ctx: Ctx, x: number, y: number, t: number, seed: number) => {
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.5 + i / 3 + seed * 0.37) % 1 + 1) % 1
    const px = Math.round(x + Math.sin(k * 5 + seed + i) * 2.5)
    const py = Math.round(y - k * 16)
    ctx.globalAlpha = (1 - k) * 0.85
    // A puff grows as it rises: a dot, then a small round cloud with a lit top.
    ctx.fillStyle = '#7a8696'
    if (k < 0.3) ctx.fillRect(px, py, 2, 2)
    else {
      ctx.fillRect(px - 1, py, 4, 2)
      ctx.fillRect(px, py - 1, 2, 4)
      ctx.fillStyle = '#b4bcc8'
      ctx.fillRect(px, py - 1, 2, 2)
    }
  }
  ctx.globalAlpha = 1
}

/**
 * Chaminés: every stop of the collect mission is a chimney. One still waiting
 * has its ring and a present bobbing over its mouth; one served puffs smoke.
 */
export const drawChimneys = (ctx: Ctx, ev: MapEventOf<'collect'>, t: number) => {
  const chimney = MISSION_ART().chimney
  for (const [i, b] of ev.state.balls.entries()) {
    const x = Math.round(b.x)
    const y = Math.round(b.y)
    blitEllipse(ctx, 7, 2, 'rgba(24,40,72,0.3)', x, y)
    if (!b.got && ev.gone < 0) dashedRing(ctx, x, y - 2, 11, t * 2 + i, ['#d83a3a', '#ffffff'], 0.4, 0.6)
    ctx.drawImage(chimney, x - Math.floor(chimney.width / 2), y - chimney.height + 3)
    const mouth = y - chimney.height + 4
    if (b.got) smoke(ctx, x, mouth, t, i)
    else if (ev.gone < 0) drawPresent(ctx, i, x, mouth - 9 + Math.round(Math.sin(t * 4 + i) * 1.5), t)
  }
}

/* ---------------- Trenó atolado ---------------- */

const STANTLER_DEX = ENEMIES.stantler.dex

/** Where each sled last stood and which way it was heading, kept between frames so the sled trails behind Stantler. Drawing only. */
const trails = new WeakMap<object, { x: number; y: number; hx: number; hy: number }>()

/** How far behind Stantler (px) its sled rides. */
const HITCH = 15

/**
 * Trenó atolado: Stantler hitched to a sled of presents. Stuck, the sled sits
 * in a drift with a heart calling for help; once someone comes it follows
 * them, the sled trailing behind, to the candy-cane pole of its drop-off.
 */
export const drawSled = (ctx: Ctx, g: Game, ev: MapEventOf<'escort'>, t: number, calm: boolean) => {
  const a = MISSION_ART()
  const s = ev.state
  // The drop-off: a candy-cane pole in its ring, a heart over it once the sled is on its way.
  const hx = Math.round(s.home.x)
  const hy = Math.round(s.home.y)
  dashedRing(ctx, hx, hy, ESCORT.arrive + 4, t, ['#d83a3a', '#ffffff'], 0.3, 0.6)
  blitEllipse(ctx, 5, 2, 'rgba(24,40,72,0.3)', hx, hy)
  ctx.drawImage(a.pole, hx - Math.floor(a.pole.width / 2), hy - a.pole.height + 2)
  if (s.following && ev.gone < 0) blitCentered(ctx, a.heart, hx, hy - a.pole.height - 5 + Math.round(Math.sin(t * 3) * 1.5))

  // The sled trails behind where Stantler is heading (east until it first moves).
  let trail = trails.get(ev)
  if (!trail) trails.set(ev, (trail = { x: ev.x, y: ev.y, hx: 1, hy: 0 }))
  const dx = ev.x - trail.x
  const dy = ev.y - trail.y
  const d = Math.hypot(dx, dy)
  if (d > 0.4) {
    trail.hx += (dx / d - trail.hx) * 0.2
    trail.hy += (dy / d - trail.hy) * 0.2
  }
  trail.x = ev.x
  trail.y = ev.y
  const sx = Math.round(ev.x - trail.hx * HITCH)
  const sy = Math.round(ev.y - trail.hy * HITCH * 0.6)
  const drawTheSled = () => {
    blitEllipse(ctx, 9, 2, 'rgba(24,40,72,0.3)', sx, sy)
    // The art heads right: flipped when the sled is being pulled left.
    if (trail.hx < 0) {
      ctx.save()
      ctx.translate(sx, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(a.sled, -Math.floor(a.sled.width / 2), sy - a.sled.height + 2)
      ctx.restore()
    } else ctx.drawImage(a.sled, sx - Math.floor(a.sled.width / 2), sy - a.sled.height + 2)
    if (!s.following) ctx.drawImage(a.drift, sx - Math.floor(a.drift.width / 2), sy - a.drift.height + 3)
  }
  const sprites = loadedSprites(STANTLER_DEX)
  // Whichever stands further north is drawn first.
  if (sy <= ev.y) drawTheSled()
  if (sprites) {
    blitEllipse(ctx, 6, 2, 'rgba(16,40,16,0.3)', Math.round(ev.x), Math.round(ev.y))
    drawPokemon(ctx, sprites, s.flash > 0 ? 'Hurt' : s.moving ? 'Walk' : 'Idle', s.dir, ev.age, ev.x, ev.y, {
      flash: s.flash > 0.1 && !calm ? 0.6 : 0,
      tint: s.flash > 0.1 && calm ? HURT_TINT : undefined,
    })
  }
  if (sy > ev.y) drawTheSled()
  if (ev.gone >= 0) return
  const top = ev.y - (sprites?.bodyH ?? 22) - 6
  // Its HP, as the escort's.
  const k = s.hp / FIELD_TUNING[g.difficulty].escort.hp
  const left = Math.round(ev.x - 8)
  ctx.fillStyle = '#181818'
  ctx.fillRect(left - 1, Math.round(top) - 1, 18, 4)
  ctx.fillStyle = '#483038'
  ctx.fillRect(left, Math.round(top), 16, 2)
  ctx.fillStyle = k > 0.5 ? '#58d858' : k > 0.25 ? '#f8c830' : '#f04030'
  ctx.fillRect(left, Math.round(top), Math.max(0, Math.round(16 * k)), 2)
  // Stuck and calling: a blinking heart until someone comes close.
  if (!s.following && Math.floor(t * 2) % 2 === 0) blitCentered(ctx, a.heart, ev.x + 9, top - 3)
}
