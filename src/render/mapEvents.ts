import { blitCentered, blitEllipse, blitRing, blitRotated, context2d, createCanvas, drawPacked, type PixelSprite } from '../engine/pixelart'
import { TAU } from '../engine/math'
import type { BuffId } from '../data/consumables'
import { MAP_EVENTS, type MapEvent, type MapEventKind, type MapEventOf } from '../game/mapEvents'
import { BOMB, CHEST, FADE, FOUNTAIN, MEOWTH_DEX, SPIKES } from '../game/mapEventRules'
import { courierMark, drawCourier, drawLightPine, pineMark } from './christmasEvents'
import { CASTFORM_FIND } from '../data/seasonOneUnlocks'
import type { Game } from '../game/types'
import { shareToFind } from './expShare'
import { art, lazy, PICKUPS, SPARKLE, toIconUrl } from './art'
import { consumableSprite } from './props'
import { drawPokemon, loadedSprites } from './sprites'
import { dashedRing } from './strokes'
import { tmDisc, TM_FX } from './tmArt'
import { TUTOR } from '../game/tmRules'
import { isMission } from '../game/fieldMissions'
import { drawFieldMission, missionIcon, missionSpot } from './fieldMissions'
import { HURT_TINT } from './flashes'
import { sceneryArt } from './scenery'
import { PATH_ART, TEMPLE, TEMPLE_LIGHTS, TEMPLE_MARKS, TEMPLES } from './pathLegendArt'
import { TEMPLE_RISE, TEMPLE_WAKE } from '../game/pathRun'
import { RUINS, RUINS_SIDES } from '../data/forces'
import { RUINS_LEGENDS, type RuinsRegi } from '../data/legends'
import { ruinSpot, ruinThreshold, RUINS_SINK, RUINS_WAKE } from '../game/splitRuins'
import { RUIN, RUIN_GATE, RUINS_ART, ruinsIcon } from './ruinsArt'
import { seeThrough, seeThroughEnd } from './terrain'

/** The temple shrunk to an arrow's icon: its middle, with the three lights on. */
const templeIcon = lazy(() => {
  const canvas = createCanvas(14, 12)
  context2d(canvas).drawImage(TEMPLES()[3]!, 25, 1, 14, 12, 0, 0, 14, 12)
  return canvas
})

/**
 * Map events on the ground (altar, fountain, chest, traps, Meowth, the Move Tutor) and the
 * arrows that point at the important ones from the screen edge.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- Art ---------------- */

const PEDESTAL = [
  '..1111111..', '.122222221.', '11333333311', '.1111111111', '...13431...', '...13431...',
  '...13331...', '...13431...', '..1333331..', '.122222221.', '13333333331', '11111111111',
]
const CHEST_ART = [
  '.11111111111.', '1222222222221', '1233333333321', '1444444444441', '1222255522221',
  '1222256522221', '1222255522221', '1222222222221', '1444444444441', '1111111111111',
]
const CHEST_OPEN = [
  '.11111111111.', '1666666666661', '1444444444441', '1222222222221', '1222222222221',
  '1222222222221', '1222222222221', '1444444444441', '1111111111111',
]
const BOMB_ART = ['......3.', '.....3..', '...11...', '.111111.', '12211111', '12111111', '11111111', '11111111', '.111111.', '..1111..']
const DROP = ['..1..', '.121.', '.121.', '12231', '12221', '.111.']
const ARROW = ['1......', '121....', '12221..', '1222221', '12221..', '121....', '1......']

const STONE = { 1: '#383048', 2: '#d0c8d8', 3: '#9890a8', 4: '#f8e8a0' }

const ART = lazy(() => ({
  pedestal: art(PEDESTAL, STONE, '#181820'),
  chest: art(CHEST_ART, { 1: '#382010', 2: '#a06030', 3: '#c88848', 4: '#f8c830', 5: '#e0e0e8', 6: '#383848' }, '#181818'),
  chestOpen: art(CHEST_OPEN, { 1: '#382010', 2: '#a06030', 4: '#f8c830', 6: '#fff8c0' }, '#181818'),
  bomb: art(BOMB_ART, { 1: '#383848', 2: '#a0a8c8', 3: '#a08060' }, '#101018'),
  bombLit: art(BOMB_ART, { 1: '#c03028', 2: '#ffb0a0', 3: '#a08060' }, '#101018'),
  drop: art(DROP, { 1: '#2860b0', 2: '#78c0f8', 3: '#ffffff' }, '#101830'),
  // The last one (pink) is the field missions'.
  arrows: ['#f8e8a0', '#78c0f8', '#f8c830', '#f8d030', '#f878a8'].map((c) => art(ARROW, { 1: '#181818', 2: c })),
}))

export const fountainIcon = () => toIconUrl('fountain', () => ART().drop)

const BUFF_COLORS: Record<BuffId, string> = { xAttack: '#f85838', xSpeed: '#58a0f8', maxRepel: '#58d878' }

/* ---------------- Ground ---------------- */

/** Pixel arc of `k` (0..1) of a circle, clockwise from the top: 2 px of `color` with a dark outer edge. */
const progressArc = (ctx: Ctx, x: number, y: number, r: number, k: number, color: string) => {
  const steps = Math.ceil(r * TAU * 1.5)
  for (let i = 0; i <= steps * k; i++) {
    const a = -Math.PI / 2 + (i / steps) * TAU
    const cx = Math.cos(a)
    const cy = Math.sin(a)
    ctx.fillStyle = '#583808'
    ctx.fillRect(Math.round(x + cx * (r + 1)), Math.round(y + cy * (r + 1)), 1, 1)
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x + cx * r), Math.round(y + cy * r), 1, 1)
    ctx.fillRect(Math.round(x + cx * (r - 1)), Math.round(y + cy * (r - 1)), 1, 1)
  }
}

const groundShadow = (ctx: Ctx, x: number, y: number, rx: number) => blitEllipse(ctx, rx, Math.max(1, Math.round(rx * 0.35)), 'rgba(16,40,16,0.3)', x, y)

const drawAltar = (ctx: Ctx, ev: MapEventOf<'altar'>, t: number) => {
  const painted = sceneryArt('pedestal')?.packed
  const sculpted = ART().pedestal
  const pw = painted ? painted.w : sculpted.width
  const ph = painted ? painted.h : sculpted.height
  const color = BUFF_COLORS[ev.state.buff]
  groundShadow(ctx, ev.x, ev.y, 8)
  if (painted) drawPacked(ctx, painted, Math.round(ev.x - pw / 2), Math.round(ev.y - ph + 1))
  else ctx.drawImage(sculpted, Math.round(ev.x - pw / 2), Math.round(ev.y - ph + 1))
  const top = ev.y - ph - 2
  const pulse = Math.sin(t * 4 + ev.id) > 0
  blitEllipse(ctx, 4, 4, color, ev.x, top)
  blitEllipse(ctx, 2, 2, pulse ? '#ffffff' : '#f8f0d0', ev.x - 1, top - 1)
  // The buff on offer floats above, so you can decide from afar.
  const icon = consumableSprite(ev.state.buff)
  blitCentered(ctx, icon, ev.x, top - 12 + Math.round(Math.sin(t * 3 + ev.id) * 1.5))
  if ((t + ev.id * 0.3) % 1.4 < 0.2) blitCentered(ctx, SPARKLE()[1]!, ev.x + 6, top - 16)
  dashedRing(ctx, ev.x, ev.y, 14, t * 2, [color, '#ffffff'], 0.35, 0.5)
}

const drawFountain = (ctx: Ctx, ev: MapEventOf<'fountain'>, t: number) => {
  const r = FOUNTAIN.radius
  const left = ev.state.charges / FOUNTAIN.charges
  blitEllipse(ctx, r, Math.round(r * 0.55), '#383048', ev.x, ev.y)
  blitEllipse(ctx, r - 1, Math.round(r * 0.55) - 1, '#9890a8', ev.x, ev.y - 1)
  blitEllipse(ctx, r - 4, Math.round(r * 0.55) - 3, '#2a3050', ev.x, ev.y)
  // The water shrinks with every sip taken.
  if (left > 0) {
    const wr = Math.max(2, Math.round((r - 5) * (0.35 + 0.65 * left)))
    blitEllipse(ctx, wr, Math.max(1, Math.round(wr * 0.5)), '#3880d8', ev.x, ev.y)
    blitEllipse(ctx, Math.max(1, wr - 3), Math.max(1, Math.round(wr * 0.3)), '#78c0f8', ev.x - 1, ev.y - 1)
    const sx = Math.round(ev.x + Math.sin(t * 2.5 + ev.id) * (wr - 2))
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(sx, Math.round(ev.y - 1), 2, 1)
  }
  // Spout: a little stone column with a bubbling jet.
  ctx.fillStyle = '#383048'
  ctx.fillRect(Math.round(ev.x - 2), Math.round(ev.y - 10), 5, 10)
  ctx.fillStyle = '#c0b8d0'
  ctx.fillRect(Math.round(ev.x - 1), Math.round(ev.y - 9), 3, 9)
  if (left > 0) {
    for (let i = 0; i < 6; i++) {
      const ph = (t * 1.6 + i / 6) % 1
      const side = i % 2 ? 1 : -1
      ctx.fillStyle = i % 3 ? '#a8d8f8' : '#ffffff'
      ctx.fillRect(Math.round(ev.x + side * ph * 7), Math.round(ev.y - 12 - Math.sin(ph * Math.PI) * 6 + ph * 6), 1, 1)
    }
  }
}

const drawChest = (ctx: Ctx, ev: MapEventOf<'chest'>, t: number) => {
  const { chest, chestOpen } = ART()
  const k = ev.state.progress
  dashedRing(ctx, ev.x, ev.y - 4, CHEST.radius, t * 1.5, ['#b88818', '#806010'], 0.3)
  if (k > 0) progressArc(ctx, ev.x, ev.y - 4, CHEST.radius, k, '#fff0a0')
  groundShadow(ctx, ev.x, ev.y, 8)
  const sprite = ev.gone >= 0 ? chestOpen : chest
  // Rattles harder as the lock gives way.
  const shake = k > 0 && ev.gone < 0 ? Math.round(Math.sin(t * 40) * k * 1.5) : 0
  ctx.drawImage(sprite, Math.round(ev.x - sprite.width / 2 + shake), Math.round(ev.y - sprite.height + 1))
  if (ev.gone < 0 && (t + ev.id * 0.4) % 1.8 < 0.2) blitCentered(ctx, SPARKLE()[1]!, ev.x + 6, ev.y - 12)
}

/** Spike tips laid out on the plate (offsets from the center). */
const SPIKE_SPOTS = [
  [-12, 0], [-6, -4], [0, 0], [6, -4], [12, 0], [-6, 4], [6, 4], [0, -7], [0, 7], [-17, -3], [17, -3], [-15, 4], [15, 4],
] as const

const drawSpikes = (ctx: Ctx, ev: MapEventOf<'spikes'>, t: number) => {
  const r = SPIKES.radius
  const phase = ev.state.phase
  blitEllipse(ctx, r, Math.round(r * 0.5), '#383040', ev.x, ev.y)
  blitEllipse(ctx, r - 1, Math.round(r * 0.5) - 1, '#686078', ev.x, ev.y)
  if (phase === 'warn' && Math.floor(t * 12) % 2 === 0) dashedRing(ctx, ev.x, ev.y, r + 2, 0, ['#f04030'], 0.9, 0.5)
  for (const [ox, oy] of SPIKE_SPOTS) {
    const x = Math.round(ev.x + ox)
    const y = Math.round(ev.y + oy * 0.9)
    if (phase === 'down') {
      ctx.fillStyle = '#201820'
      ctx.fillRect(x, y, 2, 1)
    } else if (phase === 'warn') {
      ctx.fillStyle = '#c8c8d8'
      ctx.fillRect(x, y - 1, 2, 1)
    } else {
      ctx.fillStyle = '#9898b0'
      ctx.fillRect(x, y - 4, 2, 4)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x, y - 5, 1, 2)
    }
  }
}

const drawBomb = (ctx: Ctx, ev: MapEventOf<'bomb'>, t: number) => {
  const { bomb, bombLit } = ART()
  const fuse = ev.state.fuse
  const lit = fuse >= 0
  if (lit) {
    const k = Math.min(1, fuse / BOMB.fuse)
    blitEllipse(ctx, Math.max(1, Math.round(BOMB.radius * k)), Math.max(1, Math.round(BOMB.radius * k)), 'rgba(240,64,48,0.22)', ev.x, ev.y)
    // The warning ring blinks faster as the fuse burns down.
    if (Math.floor(fuse * (6 + k * 20)) % 2 === 0) blitRing(ctx, BOMB.radius, 1, '#f04030', ev.x, ev.y)
  } else {
    dashedRing(ctx, ev.x, ev.y, BOMB.radius, t, ['#e05040'], 0.15)
  }
  groundShadow(ctx, ev.x, ev.y, 5)
  const flashing = lit && Math.floor(fuse * (4 + fuse * 10)) % 2 === 0
  const sprite = flashing ? bombLit : bomb
  const jitter = lit ? Math.round(Math.sin(t * 50)) : 0
  ctx.drawImage(sprite, Math.round(ev.x - sprite.width / 2 + jitter), Math.round(ev.y - sprite.height + 1))
  // Spark on the fuse tip.
  const tipX = Math.round(ev.x - sprite.width / 2 + 7 + jitter)
  const tipY = Math.round(ev.y - sprite.height + 1)
  ctx.fillStyle = lit ? (Math.floor(t * 20) % 2 ? '#ffffff' : '#f8d030') : '#585048'
  ctx.fillRect(tipX, tipY, lit ? 2 : 1, lit ? 2 : 1)
}

/** `calm` (Flashes: reduced): a hit tints it dim red instead of white, and it fades instead of blinking as it leaves. */
const drawMeowth = (ctx: Ctx, ev: MapEventOf<'meowth'>, t: number, calm: boolean) => {
  const s = loadedSprites(MEOWTH_DEX)
  if (!s) return
  const fainted = ev.gone >= 0 && ev.state.hp <= 0
  // Blinks in its last seconds, before it escapes.
  const leaving = ev.gone < 0 && ev.ttl - ev.age < 3 && (calm || Math.floor(t * 10) % 2 === 0)
  groundShadow(ctx, ev.x, ev.y, Math.max(4, Math.round(s.bodyW * 0.36)))
  drawPokemon(ctx, s, fainted || ev.state.flash > 0 ? 'Hurt' : 'Walk', ev.state.dir, ev.age * 1.6, ev.x, ev.y, {
    flash: ev.state.flash > 0.1 && !calm ? 0.8 : 0,
    tint: ev.state.flash > 0.1 && calm ? HURT_TINT : undefined,
    alpha: leaving ? (calm ? 0.7 : 0.5) : 1,
  })
  if (ev.gone < 0 && (t + ev.id * 0.2) % 0.9 < 0.15) blitCentered(ctx, PICKUPS.coins()[0]!, ev.x + 7, ev.y - s.bodyH - 4)
}

/** Temporada 1's Castform, floating and bobbing; it blinks (or dims, Flashes: reduced) in its last seconds. */
const drawCastform = (ctx: Ctx, ev: MapEventOf<'castform'>, t: number, calm: boolean) => {
  const s = loadedSprites(CASTFORM_FIND.dex)
  if (!s) return
  const leaving = ev.gone < 0 && ev.ttl - ev.age < 3 && (calm || Math.floor(t * 10) % 2 === 0)
  groundShadow(ctx, ev.x, ev.y, Math.max(4, Math.round(s.bodyW * 0.36)))
  drawPokemon(ctx, s, 'Walk', ev.state.dir, ev.age * 1.6, ev.x, ev.y - 5 - Math.round(Math.sin(t * 3) * 2), { alpha: leaving ? (calm ? 0.7 : 0.5) : 1 })
}

/**
 * The Move Tutor's striped tent with the old tutor beside it, waving a TM.
 * Standing in the ring fills it; the disc above the tent spins faster as it does.
 */
const drawTutor = (ctx: Ctx, ev: MapEventOf<'tutor'>, t: number) => {
  const k = ev.state.stand / TUTOR.stand
  dashedRing(ctx, ev.x, ev.y - 2, TUTOR.radius, t * 1.5, ['#78c0f8', '#3868b0'], 0.35)
  if (k > 0) progressArc(ctx, ev.x, ev.y - 2, TUTOR.radius, k, '#d8f0ff')
  groundShadow(ctx, ev.x, ev.y + 1, 17)
  const tent = TM_FX.tent()
  ctx.drawImage(tent, Math.round(ev.x - tent.width / 2), Math.round(ev.y - tent.height + 1))
  const tutor = TM_FX.tutor()
  const hop = Math.floor(t * 2 + ev.id) % 4 === 0 ? 1 : 0
  groundShadow(ctx, ev.x - 21, ev.y + 2, 4)
  ctx.drawImage(tutor, Math.round(ev.x - 21 - tutor.width / 2), Math.round(ev.y - tutor.height + 2 - hop))
  // A TM disc bobbing over the tent, in a color that cycles through the types it can teach.
  const colors = ['#f08030', '#6890f0', '#f8d030', '#98d8d8', '#b8a038', '#f85888', '#705898', '#a8a878']
  const color = colors[Math.floor(t * 1.2 + ev.id) % colors.length]!
  const bob = Math.round(Math.sin(t * 3 + ev.id) * 2)
  blitCentered(ctx, tmDisc(color), ev.x, ev.y - tent.height - 6 + bob - Math.round(k * 4))
  if (ev.gone < 0 && (t + ev.id * 0.3) % 1.6 < 0.2) blitCentered(ctx, SPARKLE()[1]!, ev.x + 7, ev.y - tent.height - 10)
}

/** A Zygarde Cell or Core: bobbing over its shadow, its glow beating, green motes rising; a Core's eye glints. It blinks out in its last seconds, burrowing. A shiny Core (`shiny`, the shell's say) is teal and sparkles all over. */
const drawPiece = (ctx: Ctx, ev: MapEventOf<'zygardeCell' | 'zygardeCore'>, t: number, calm: boolean, shiny = false) => {
  const core = ev.kind === 'zygardeCore'
  const frames = core ? (shiny ? PATH_ART.shinyCore() : PATH_ART.core()) : PATH_ART.cell()
  const beat = Math.floor(t * 3 + ev.id) % 2
  const leaving = ev.gone < 0 && ev.ttl - ev.age < 4 && (calm || Math.floor(t * 10) % 2 === 0)
  const bob = Math.round(Math.sin(t * 3 + ev.id) * 1.5)
  groundShadow(ctx, ev.x, ev.y, core ? 7 : 5)
  // Zygarde's hexagon on the ground under it, a light running round its edge: it stands out on any biome.
  const rx = core ? 15 : 12
  const run = calm ? -1 : Math.floor((t * 1.5 + ev.id * 0.1) % 1 * 36)
  const corners = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: Math.cos((i / 6) * TAU) * rx, y: Math.sin((i / 6) * TAU) * rx * 0.45 }))
  for (let side = 0; side < 6; side++) {
    const a = corners[side]!
    const b = corners[side + 1]!
    for (let k = 0; k < 6; k++) {
      const n = side * 6 + k
      const lit = run >= 0 && (n - run + 36) % 36 < 4
      const x = Math.round(ev.x + a.x + ((b.x - a.x) * k) / 6)
      const y = Math.round(ev.y + a.y + ((b.y - a.y) * k) / 6)
      ctx.fillStyle = '#1f5a2c'
      ctx.fillRect(x, y + 1, 2, 1)
      ctx.fillStyle = lit ? '#ffffff' : n % 2 === 0 ? '#e8ffd8' : '#a8f090'
      ctx.fillRect(x, y, 2, 1)
    }
  }
  ctx.globalAlpha *= leaving ? 0.55 : 1
  const sprite = frames[beat]!
  ctx.drawImage(sprite, Math.round(ev.x - sprite.width / 2), Math.round(ev.y - sprite.height - 3 + bob))
  ctx.globalAlpha = ev.gone >= 0 ? Math.max(0, 1 - ev.gone / FADE) : 1
  if (calm) return
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.7 + i / 3 + ev.id * 0.13) % 1
    ctx.fillStyle = i === 1 ? '#ffffff' : '#78e098'
    ctx.fillRect(Math.round(ev.x - 5 + i * 5 + Math.sin(t * 2 + i) * 1.5), Math.round(ev.y - 6 - k * 18), 1, k > 0.6 ? 1 : 2)
  }
  if (core && (t + ev.id * 0.37) % 1.4 < 0.14) blitCentered(ctx, SPARKLE()[1]!, ev.x + 5, ev.y - sprite.height - 2)
  // A shiny Core: sparkles turning round it, as a shiny's do.
  if (core && shiny)
    for (let i = 0; i < 3; i++) {
      const a = t * 2.4 + (i / 3) * TAU
      if (Math.floor(t * 8 + i * 3) % 4 === 0) continue
      blitCentered(ctx, SPARKLE()[i % 2]!, Math.round(ev.x + Math.cos(a) * 10), Math.round(ev.y - sprite.height / 2 - 3 + Math.sin(a) * 7))
    }
}

/** A fixed scatter of `n` values in 0..1 for the temple's dust and stones, so they need no rng. */
const scatter = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** The churned earth ringing the temple's foot: a dark ring of dirt with clods, the ground it broke through. */
const drawBrokenGround = (ctx: Ctx, x: number, y: number, spread: number) => {
  const rx = Math.round((TEMPLE.w / 2 + 4) * spread)
  if (rx < 2) return
  blitEllipse(ctx, rx, Math.max(1, Math.round(rx * 0.3)), '#5c4428', x, y)
  blitEllipse(ctx, rx - 2, Math.max(1, Math.round(rx * 0.3) - 1), '#7a5c38', x, y - 1)
  for (let i = 0; i < 12; i++) {
    const a = scatter(i, 1) * TAU
    ctx.fillStyle = i % 3 === 0 ? '#9c7c50' : '#4a3620'
    ctx.fillRect(Math.round(x + Math.cos(a) * (rx + 1)), Math.round(y + Math.sin(a) * (rx * 0.3 + 1)), 2, 1)
  }
}

/**
 * Regigigas's temple: it rises out of the ground over `TEMPLE_RISE` (only the part above the
 * ground shows, the earth churning at its foot, dust rolling out and stones falling off it),
 * then waits, a mark pulsing now and then; woken, its three Regi marks light one by one and
 * it shakes, and once the giant is out it stands lit behind it. Its broken ground lies on the
 * ground layer (`drawTempleGround`); the temple stands in the depth pass (`drawStanding`).
 */
const drawTemple = (ctx: Ctx, g: Game, ev: MapEventOf<'regiTemple'>, t: number, calm: boolean) => {
  const { waking, out } = ev.state
  const rise = Math.min(1, ev.age / TEMPLE_RISE)
  const up = 1 - (1 - rise) * (1 - rise)
  const lit = out ? 3 : waking < 0 ? 0 : Math.min(3, 1 + Math.floor((waking / TEMPLE_WAKE) * 3))
  const sprite = TEMPLES()[lit]!
  const foot = Math.round(ev.y + 2)
  const left = Math.round(ev.x - TEMPLE.w / 2)
  const rumbling = rise < 1 || (waking >= 0 && !out)
  const jolt = rumbling && !calm ? (Math.floor(t * 24) % 2 === 0 ? 1 : -1) * (rise < 1 ? 1 : Math.min(2, 1 + Math.floor(waking))) : 0
  const shown = Math.round(TEMPLE.h * up)
  if (shown > 0) drawRisen(ctx, g, sprite, TEMPLE.w, shown, left + jolt, foot - shown, ev.y + 2)
  if (rise < 1 && !calm) {
    // Dust rolling out from its foot, and stones knocked off its top falling back down.
    for (let i = 0; i < 16; i++) {
      const k = (ev.age * 1.6 + scatter(i, 2)) % 1
      const side = i % 2 === 0 ? -1 : 1
      const r = 2 + Math.round(k * 3)
      ctx.fillStyle = i % 3 === 0 ? '#e0d4b8' : '#b8a888'
      ctx.globalAlpha = 1 - k
      ctx.fillRect(Math.round(ev.x + side * (TEMPLE.w / 2 - 6 + k * 18) * scatter(i, 3)), Math.round(foot - 2 - k * 8 - scatter(i, 4) * 4), r, r - 1)
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 6; i++) {
      const k = (ev.age * 1.1 + scatter(i, 5)) % 1
      ctx.fillStyle = i % 2 === 0 ? '#6c5e50' : '#8e7e6a'
      ctx.fillRect(Math.round(left + 6 + scatter(i, 6) * (TEMPLE.w - 12)), Math.round(foot - shown + k * k * shown), 2, 2)
    }
  }
  // Asleep, one mark at a time breathes a faint glow: something stirs inside.
  if (rise >= 1 && waking < 0 && !calm && (t + ev.id * 0.2) % 2.4 < 0.3) {
    const i = Math.floor(t / 2.4) % 3
    const spot = TEMPLE_MARKS[i]!
    ctx.fillStyle = TEMPLE_LIGHTS[i]![0]
    ctx.fillRect(left + spot.at[0] + 3, foot - TEMPLE.h + spot.at[1] + 3, 2, 2)
  }
}

/** The part of a rising structure's sprite above the ground (its top `w`×`shown` px) at (x, y), see-through around the player behind it. */
const drawRisen = (ctx: Ctx, g: Game, sprite: CanvasImageSource, w: number, shown: number, x: number, y: number, foot: number) => {
  const sc = seeThrough(g, x, y, w, shown, foot)
  if (!sc) return ctx.drawImage(sprite, 0, 0, w, shown, x, y, w, shown)
  sc.drawImage(sprite, 0, 0, w, shown, 0, 0, w, shown)
  seeThroughEnd(ctx)
}

/** The temple's churned earth, on the ground layer under everything standing. */
const drawTempleGround = (ctx: Ctx, ev: MapEventOf<'regiTemple'>) =>
  drawBrokenGround(ctx, ev.x, Math.round(ev.y + 2), Math.min(1, (ev.age / TEMPLE_RISE) * 3))

/** How the Ruínas da Decisão stand this frame: how far they've risen, and one ruin's look and how far it has sunk. */
const ruinPose = (ev: MapEventOf<'splitRuins'>, regi: RuinsRegi) => {
  const { free, pick, waking, out } = ev.state
  const rise = Math.min(1, ev.age / RUINS.rise)
  const open = free.includes(regi)
  const chosen = pick === regi
  const sealed = pick !== null && !chosen
  const sink = sealed ? Math.min(1, (out ? RUINS_SINK : waking) / RUINS_SINK) : 0
  const at = ruinSpot(ev, regi)
  return { rise, open, chosen, sealed, sink, at, foot: Math.round(at.y + 2) }
}

/**
 * One ruin of the Ruínas da Decisão: both rise out of the ground like the
 * temple; asleep, each free ruin's gate breathes its Regi's light, its sign
 * bobbing over it; a caught Regi's ruin stands dark and shut. Once one is
 * chosen, it lights and shakes while the other sinks back into the earth.
 * Their footings and the rings at their gates lie on the ground layer
 * (`drawRuinsGround`); each ruin stands in the depth pass (`drawStanding`).
 */
const drawRuin = (ctx: Ctx, g: Game, ev: MapEventOf<'splitRuins'>, regi: RuinsRegi, t: number, calm: boolean) => {
  const { pick, waking, out } = ev.state
  const { rise, open, chosen, sealed, sink, at, foot } = ruinPose(ev, regi)
  const up = 1 - (1 - rise) * (1 - rise)
  const look = !open ? 'dark' : chosen ? 'lit' : 'asleep'
  const sprite = RUINS_ART()[regi][look]
  const left = Math.round(at.x - RUIN.w / 2)
  const shaking = (rise < 1 || (chosen && !out) || (sealed && sink < 1)) && !calm
  const jolt = shaking ? (Math.floor(t * 24 + (regi === 'regieleki' ? 0 : 1)) % 2 === 0 ? 1 : -1) : 0
  const shown = Math.round(RUIN.h * up * (1 - sink))
  if (shown > 0) drawRisen(ctx, g, sprite, RUIN.w, shown, left + jolt, foot - shown, at.y + 2)
  if (rise < 1 || !open || sealed) return
  const [glow, core] = RUINS_SIDES[regi].light
  const gx = left + RUIN_GATE.x
  const gy = foot - RUIN.h + RUIN_GATE.y
  if (pick === null) {
    // Asleep and free: its gate breathes, and its sign bobs over it.
    if (!calm && (t * 1.2 + (regi === 'regieleki' ? 0 : 0.5)) % 1.6 < 0.5) blitEllipse(ctx, 3, 4, glow, gx, gy)
    const bob = Math.round(Math.sin(t * 3 + (regi === 'regieleki' ? 0 : 1.5)) * 1.5)
    blitCentered(ctx, RUINS_ICONS()[regi], at.x, foot - RUIN.h - 8 + bob)
  } else if (chosen && !out) {
    // Waking: its gate floods with light, brighter as the Regi comes.
    const k = Math.min(1, waking / RUINS_WAKE)
    blitEllipse(ctx, Math.round(3 + k * 3), Math.round(4 + k * 6), glow, gx, gy)
    blitEllipse(ctx, Math.round(1 + k * 2), Math.round(2 + k * 4), core, gx, gy)
  }
}

/** The ruins' footings, and while none is chosen the way into each free one: a ring on the ground at its gate. */
const drawRuinsGround = (ctx: Ctx, ev: MapEventOf<'splitRuins'>, t: number) => {
  for (const regi of RUINS_LEGENDS) {
    const { rise, open, sealed, at, foot } = ruinPose(ev, regi)
    const rx = Math.round(RUIN.w / 2 + 3)
    blitEllipse(ctx, rx, Math.max(1, Math.round(rx * 0.3)), '#5c4428', at.x, foot)
    if (rise < 1 || !open || sealed || ev.state.pick !== null) continue
    const [glow, core] = RUINS_SIDES[regi].light
    const step = ruinThreshold(ev, regi)
    dashedRing(ctx, step.x, step.y, RUINS.wake, t * 1.5, [glow, core], 0.55, 0.45)
  }
}

/**
 * A map event that stands up off the ground (Regigigas's temple, one ruin of
 * the Ruínas da Decisão): it goes through the frame's depth pass with the
 * terrain's solids, the foes and the players, sorted by its foot (`y`), so
 * what stands south of it draws in front and what stands north behind.
 */
export type Standing = { standing: MapEventOf<'regiTemple'> | MapEventOf<'splitRuins'>; regi: RuinsRegi | null; y: number }

/** The box (world px) a standing event's sprite covers at its full height. */
const standingBox = (d: Standing) => {
  if (d.regi === null) return { x: d.standing.x - TEMPLE.w / 2, w: TEMPLE.w, h: TEMPLE.h }
  return { x: ruinSpot(d.standing, d.regi).x - RUIN.w / 2, w: RUIN.w, h: RUIN.h + 12 }
}

/** Pushes every standing map event near the screen into `out`, for the depth pass. */
export const standingInView = (g: Game, out: { push: (d: Standing) => unknown }) => {
  for (const ev of g.mapEvents.list) {
    if (ev.kind === 'regiTemple' && near(g, ev.x, ev.y, 80)) out.push({ standing: ev, regi: null, y: ev.y + 2 })
    else if (ev.kind === 'splitRuins' && near(g, ev.x, ev.y, 80 + RUINS.apart / 2)) {
      for (const regi of RUINS_LEGENDS) out.push({ standing: ev, regi, y: ruinSpot(ev, regi).y + 2 })
    }
  }
}

/** Whether a standing event drawn after a body at (x, y) (its feet) `bw` × `bh` px hides it: their boxes overlap. */
export const standingCovers = (d: Standing, x: number, y: number, bw: number, bh: number) => {
  const box = standingBox(d)
  return x + bw / 2 > box.x && x - bw / 2 < box.x + box.w && y > d.y - box.h && y - bh < d.y
}

/** Draws a standing map event in its place in the depth pass, fading out once spent as the ground layer does. */
export const drawStanding = (ctx: Ctx, g: Game, d: Standing, t: number, calm: boolean) => {
  const ev = d.standing
  ctx.globalAlpha = ev.gone >= 0 ? Math.max(0, 1 - ev.gone / FADE) : 1
  if (ev.kind === 'regiTemple') drawTemple(ctx, g, ev, t, calm)
  else if (d.regi !== null) drawRuin(ctx, g, ev, d.regi, t, calm)
  ctx.globalAlpha = 1
}

/** Each Regi's sign over its free ruin: a type mark in its colors on a dark disc. */
const RUINS_ICONS = lazy(() => ({
  regieleki: art(['.....22', '....221', '...2221', '..22211', '...221.', '..221..', '.221...', '22.....'], { 1: '#c89818', 2: '#f8e048' }, '#3a2c08'),
  regidrago: art(['..1111...', '.122221..', '12232221.', '122222211', '1221111..', '1221.....', '.1221....', '..11.....'], { 1: '#3a8a3c', 2: '#78d058', 3: '#f8f8f8' }, '#0c2c10'),
}))

const near = (g: Game, x: number, y: number, m = 60) =>
  x > g.camera.x - m && x < g.camera.x + g.view.w + m && y > g.camera.y - m && y < g.camera.y + g.view.h + m

const drawEvent = (ctx: Ctx, g: Game, ev: MapEvent, t: number, calm: boolean, shinyCore: boolean) => {
  if (isMission(ev)) return drawFieldMission(ctx, g, ev, t, calm)
  switch (ev.kind) {
    case 'altar': return drawAltar(ctx, ev, t)
    case 'fountain': return drawFountain(ctx, ev, t)
    case 'chest': return drawChest(ctx, ev, t)
    case 'spikes': return drawSpikes(ctx, ev, t)
    case 'bomb': return drawBomb(ctx, ev, t)
    case 'meowth': return drawMeowth(ctx, ev, t, calm)
    case 'castform': return drawCastform(ctx, ev, t, calm)
    case 'zygardeCell':
    case 'zygardeCore': return drawPiece(ctx, ev, t, calm, shinyCore)
    case 'regiTemple': return drawTempleGround(ctx, ev)
    case 'splitRuins': return drawRuinsGround(ctx, ev, t)
    case 'tutor': return drawTutor(ctx, ev, t)
    case 'lightPine': return drawLightPine(ctx, ev, t)
    case 'courier': return drawCourier(ctx, ev, t, g.christmas?.presents ?? 0)
  }
}

/** Ground layer: every map event near the screen, fading out once spent. `calm`: Flashes reduced (`render/flashes.ts`). */
/** The map's events. `shinyCore`: this run's Zygarde Core shines (the shell's say, `runPieces`). */
export const drawMapEvents = (ctx: Ctx, g: Game, t: number, calm: boolean, shinyCore = false) => {
  for (const ev of g.mapEvents.list) {
    // A collect mission's balls spread far from its center.
    if (!near(g, ev.x, ev.y, ev.kind === 'collect' || ev.kind === 'escort' ? 400 : 60)) continue
    // A popped bomb leaves nothing behind; the rest fade out.
    if (ev.gone >= 0 && ev.kind === 'bomb') continue
    ctx.globalAlpha = ev.gone >= 0 ? Math.max(0, 1 - ev.gone / FADE) : 1
    drawEvent(ctx, g, ev, t, calm, shinyCore)
  }
  ctx.globalAlpha = 1
}

/* ---------------- Off-screen markers ---------------- */

/** Arrow color (index into `ART().arrows`) and icon of every kind with `marker: true`. Altars show their buff. */
const MARKER: Partial<Record<MapEventKind, { arrow: number; icon: () => PixelSprite }>> = {
  altar: { arrow: 0, icon: () => ART().pedestal },
  fountain: { arrow: 1, icon: () => ART().drop },
  chest: { arrow: 2, icon: () => ART().chest },
  meowth: { arrow: 3, icon: () => PICKUPS.coins()[0]! },
  castform: { arrow: 1, icon: () => ART().drop },
  zygardeCell: { arrow: 4, icon: () => PATH_ART.cell()[0]! },
  zygardeCore: { arrow: 4, icon: () => PATH_ART.core()[0]! },
  regiTemple: { arrow: 2, icon: () => templeIcon() },
  splitRuins: { arrow: 2, icon: () => ruinsIcon() },
  tutor: { arrow: 1, icon: () => tmDisc('#78c0f8') },
  defense: { arrow: 4, icon: () => missionIcon('defense') },
  collect: { arrow: 4, icon: () => missionIcon('collect') },
  escort: { arrow: 4, icon: () => missionIcon('escort') },
  lightPine: { arrow: 2, icon: () => pineMark() },
  courier: { arrow: 3, icon: () => courierMark() },
}

export type MarkerInsets = { top: number; bottom: number; side: number }

/** World px kept free at each screen edge, so arrows never hide under the HUD. The shell measures it (`setMarkerInsets`). */
let inset: MarkerInsets = { top: 30, bottom: 24, side: 14 }

export const setMarkerInsets = (next: MarkerInsets) => {
  inset = next
}

/** The margins edge arrows keep (the Alphas' too, `render/alphas.ts`). */
export const markerInsets = () => inset

/**
 * An arrow on the screen edge pointing at (x, y) (world px), `icon` in its
 * disc and arrow `arrow` of the set; nothing while the spot is on screen.
 * `seed` sets its bob apart from the others'.
 */
export const drawEdgeMarker = (ctx: Ctx, g: Game, t: number, x: number, y: number, icon: CanvasImageSource & { width: number; height: number }, arrow: number, seed: number) => {
  const { w, h } = g.view
  const cx = w / 2
  const cy = h / 2
  const sx = x - g.camera.x
  const sy = y - 8 - g.camera.y
  if (sx > 4 && sx < w - 4 && sy > 4 && sy < h - 4) return
  const dx = sx - cx
  const dy = sy - cy
  const kx = dx === 0 ? Infinity : (cx - inset.side) / Math.abs(dx)
  const ky = dy === 0 ? Infinity : (dy > 0 ? h - inset.bottom - cy : cy - inset.top) / Math.abs(dy)
  const k = Math.min(kx, ky)
  const angle = Math.atan2(dy, dx)
  const bob = Math.round(Math.sin(t * 6 + seed) * 1.5)
  const ax = cx + dx * k + Math.cos(angle) * (6 + bob)
  const ay = cy + dy * k + Math.sin(angle) * (6 + bob)
  const ix = cx + dx * k - Math.cos(angle) * 7
  const iy = cy + dy * k - Math.sin(angle) * 7
  blitEllipse(ctx, 8, 8, 'rgba(16,24,48,0.7)', ix, iy)
  blitRing(ctx, 8, 1, '#f8f8f8', ix, iy)
  blitCentered(ctx, icon, ix, iy)
  blitRotated(ctx, ART().arrows[arrow]!, ax, ay, angle)
}

/**
 * Screen layer: an edge arrow for each Exp. Share off screen (`shareToFind`), drawn before every other arrow so
 * a boss's, a place's or a rift's lands on top of it; the shell's insets keep it off the HUD and the touch buttons.
 */
export const drawShareMarkers = (ctx: Ctx, g: Game, t: number) => {
  for (const p of g.pickups) if (shareToFind(g, p)) drawEdgeMarker(ctx, g, t, p.x, p.y, consumableSprite('expShare'), 1, p.id)
}

/**
 * Screen layer: an arrow on the screen edge for every important event that's
 * off-screen, with its icon, pointing the way.
 */
export const drawMapEventMarkers = (ctx: Ctx, g: Game, t: number) => {
  for (const ev of g.mapEvents.list) {
    const marker = MARKER[ev.kind]
    if (ev.gone >= 0 || !marker || !MAP_EVENTS[ev.kind].marker) continue
    // The temple's giant is out: it's the boss's fight now.
    if ((ev.kind === 'regiTemple' || ev.kind === 'splitRuins') && ev.state.out) continue
    // A mission points at where to go next (the nearest ball, Togepi's nest).
    const at = isMission(ev) ? missionSpot(g, ev) : ev
    const icon = ev.kind === 'altar' ? consumableSprite(ev.state.buff) : isMission(ev) ? missionIcon(ev.kind, g.christmas !== null) : marker.icon()
    drawEdgeMarker(ctx, g, t, at.x, at.y, icon, marker.arrow, ev.id)
  }
}
