import { blitCentered, blitEllipse, blitRotated } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { localPlayer } from '../game/players'
import type { Attack, Game, Player } from '../game/types'
import { weatherHere } from '../game/weather'
import { atStage, bashEvolves, faceOn, HEAL_PRESENT, rainOf, sackNeed, WINTER_KIT_A } from '../game/winterKitARules'
import { detail } from './quality'
import { dashedRing } from './strokes'
import { PRESENT_CONFETTI, WINTER_A_FX } from './winterKitAArt'

/**
 * How Natal 2026's first batch of families looks (`game/winterKitAMoves.ts`,
 * `game/winterKitASystem.ts`): their hitboxes (the presents' flight and
 * bursts, the healing present waiting to be opened, Psyshield Bash's pane and
 * Wyrdeer's trail of light, Mirror Shot's flashes and the frost, the Ice
 * Face's blow, its shatter and shards) and what rides on the player (the
 * sack, the shield, the gathering cold, the block growing back).
 * Presentation only; whole pixels.
 */

type Ctx = CanvasRenderingContext2D

const fadeOut = (a: Attack, window: number) => Math.max(0, Math.min(1, (a.ttl - a.age) / window))

const headingOf = (a: Attack) => (a.motion.kind === 'linear' || a.motion.kind === 'homing' || a.motion.kind === 'lunge' ? Math.atan2(a.motion.vy, a.motion.vx) : 0)

const radiusOf = (a: Attack, fallback: number) => (a.shape.kind === 'circle' ? a.shape.r : fallback)

const clamp01 = (k: number) => Math.max(0, Math.min(1, k))

/** Pixels flung out from (x, y) as `k` goes 0 to 1, each its own way from the hitbox's id, rising then falling by `rise`. */
const spray = (ctx: Ctx, a: Attack, x: number, y: number, k: number, reach: number, colors: readonly string[], count: number, rise = 0, big = 3) => {
  for (let i = 0; i < count; i++) {
    const ang = hash2(a.id, i, 31) * TAU
    const d = reach * k * (0.45 + 0.55 * hash2(a.id, i, 37))
    const up = rise * Math.sin(k * Math.PI) * (0.5 + 0.5 * hash2(a.id, i, 41))
    ctx.fillStyle = colors[i % colors.length]!
    const s = i % big === 0 ? 2 : 1
    ctx.fillRect(Math.round(x + Math.cos(ang) * d), Math.round(y + Math.sin(ang) * d * 0.6 - up), s, i % 2 === 0 ? s : 1)
  }
}

/** Short rays shooting out and shrinking: an impact. */
const rays = (ctx: Ctx, x: number, y: number, k: number, r: number, color: string, count: number, seed: number) => {
  ctx.fillStyle = color
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * TAU + seed * 0.7
    const inner = r * (0.3 + 0.7 * k)
    const len = Math.max(1, Math.round(r * 0.5 * (1 - k)))
    for (let s = 0; s < len; s++) ctx.fillRect(Math.round(x + Math.cos(ang) * (inner + s)), Math.round(y + Math.sin(ang) * (inner + s) * 0.6), 1, 1)
  }
}

/** A ring's edge color for each present's burst: its paper. */
const PRESENT_RINGS = [['#90b8f8', '#ffffff'], ['#88e098', '#ffffff'], ['#f8e070', '#f88078'], ['#f8a0c0', '#ffffff']] as const

/** A present in the air at `q` (0 to 1) of its way from where it left to where it lands: a lob, or a straight fall when it left from right above. */
const flightAt = (a: Attack, q: number) => {
  const fall = a.from.x === a.x
  const arc = fall ? 0 : Math.min(48, 18 + Math.hypot(a.x - a.from.x, a.y - a.from.y) * 0.22)
  return { x: a.from.x + (a.x - a.from.x) * q, y: a.from.y + (a.y - a.from.y) * (fall ? q * q : q) - Math.sin(q * Math.PI) * arc, fall }
}

export const drawWinterAAttack = (ctx: Ctx, a: Attack, t: number) => {
  switch (a.visual) {
    case 'waPresent': {
      // The box lands and bursts: the lid flies off, a ring in its paper's color, confetti; the big one throws stars too.
      const kind = Math.max(0, Math.min(2, a.tier))
      const big = kind === 2
      const r = radiusOf(a, 20)
      const k = clamp01(a.age / a.ttl)
      ctx.globalAlpha = fadeOut(a, 0.18)
      if (k < 0.35) {
        ctx.globalAlpha = 0.75 - k
        blitEllipse(ctx, Math.round(r * (0.35 + k)), Math.round(r * (0.2 + k * 0.5)), k < 0.12 ? '#ffffff' : PRESENT_RINGS[kind]![0], a.x, a.y + 2)
        ctx.globalAlpha = fadeOut(a, 0.18)
      }
      dashedRing(ctx, a.x, a.y + 2, r * (0.45 + 0.55 * Math.min(1, k * 2.2)), a.id, PRESENT_RINGS[kind]!, 0.85, 0.55)
      if (big) {
        rays(ctx, a.x, a.y, Math.min(1, k * 1.6), r + 6, '#fff0a0', 10, a.id)
        dashedRing(ctx, a.x, a.y + 2, r * (0.3 + 0.5 * k), a.id + 3, ['#e8b020', '#ffffff'], 0.6, 0.55)
      }
      spray(ctx, a, a.x, a.y - 2, Math.min(1, k * 1.3), r * 1.25, PRESENT_CONFETTI[kind]!, detail.lean ? 6 : big ? 22 : kind === 1 ? 14 : 10, big ? 18 : 12)
      // The lid tumbles up and away.
      const side = hash2(a.id, 1, 7) < 0.5 ? -1 : 1
      blitRotated(ctx, WINTER_A_FX.lids()[kind]!, a.x + side * k * (big ? 16 : 11), a.y - 6 - Math.sin(k * Math.PI * 0.85) * (big ? 26 : 18), side * k * 5)
      if (big && !detail.lean) {
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * TAU + a.id
          const d = r * (0.4 + 0.8 * k)
          blitCentered(ctx, WINTER_A_FX.star(), a.x + Math.cos(ang) * d, a.y - 4 + Math.sin(ang) * d * 0.55 - Math.sin(k * Math.PI) * 10)
        }
      }
      ctx.globalAlpha = 1
      return
    }
    case 'waGift': {
      // The healing present lying there: a soft ring where it is opened, the box, and a heart bobbing over it.
      const left = a.ttl - a.age
      // Opened (or gone): nothing lingers; fading, it blinks.
      if (left <= 0 || (left < 3 && Math.floor(left * 6) % 2 === 0)) return
      const land = clamp01(a.age / 0.18)
      if (!detail.lean) {
        ctx.globalAlpha = 0.4 + 0.2 * Math.sin(t * 4 + a.id)
        dashedRing(ctx, a.x, a.y + 2, radiusOf(a, 12) + 2, Math.floor(t * 4) + a.id, ['#f8a0c0', '#ffffff'], 0.4, 0.5)
        ctx.globalAlpha = 1
        blitEllipse(ctx, 5, 2, 'rgba(24,16,24,0.28)', a.x, a.y + 4)
      }
      // A squash as it lands.
      blitCentered(ctx, WINTER_A_FX.boxes()[HEAL_PRESENT]!, a.x, a.y - 3 + Math.round((1 - land) * 2))
      blitCentered(ctx, WINTER_A_FX.heart(), a.x, a.y - 15 + Math.round(Math.sin(t * 4 + a.id) * 1.5))
      return
    }
    case 'waBash': {
      // The charge: a psychic pane ahead of the antlers, ripples of it behind.
      const ang = headingOf(a)
      const k = clamp01(a.age / a.ttl)
      const r = radiusOf(a, 13)
      ctx.globalAlpha = fadeOut(a, 0.1)
      if (!detail.lean) {
        for (let i = 1; i <= 3; i++) {
          ctx.globalAlpha = fadeOut(a, 0.1) * (0.5 - i * 0.12)
          blitRotated(ctx, WINTER_A_FX.shield(), a.x - Math.cos(ang) * i * 7, a.y - Math.sin(ang) * i * 7, ang)
        }
        ctx.globalAlpha = fadeOut(a, 0.1)
      }
      blitRotated(ctx, WINTER_A_FX.shield(), a.x + Math.cos(ang) * (r * 0.6), a.y + Math.sin(ang) * (r * 0.6), ang, r >= 18 ? 2 : 1)
      rays(ctx, a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r, k, r * 0.9, '#f8b8f8', 6, a.id)
      ctx.globalAlpha = 1
      return
    }
    case 'waTrail': {
      // Wyrdeer's light on the ground: a glowing ribbon that pulses down its length and sheds motes.
      // Each patch is wide enough to run into the next, so the trail is one band; it thins out toward its tail.
      const thin = 0.4 + 0.6 * clamp01((a.ttl - a.age) / a.ttl)
      const r = radiusOf(a, 9) * thin
      const life = fadeOut(a, 0.6) * clamp01(a.age / 0.12 + 0.3)
      const pulse = 0.5 + 0.5 * Math.sin(t * 7 - a.id * 0.8)
      ctx.globalAlpha = life * 0.35
      blitEllipse(ctx, Math.round(r + 3), Math.max(2, Math.round(r * 0.75) + 2), '#6030a8', a.x, a.y)
      ctx.globalAlpha = life * 0.75
      blitEllipse(ctx, Math.max(2, Math.round(r)), Math.max(1, Math.round(r * 0.75)), '#c868e8', a.x, a.y)
      ctx.globalAlpha = life * (0.55 + 0.45 * pulse)
      blitEllipse(ctx, Math.max(2, Math.round(r * 0.7)), Math.max(1, Math.round(r * 0.5)), pulse > 0.6 ? '#ffffff' : '#f8c8f8', a.x, a.y)
      if (!detail.lean) {
        // A ring ripples out as the light is laid: the antlers' pull.
        if (a.age < 0.4) {
          ctx.globalAlpha = (1 - a.age / 0.4) * 0.8
          dashedRing(ctx, a.x, a.y, 2 + (a.age / 0.4) * (r + 3), a.id, ['#f8b8f8', '#ffffff'], 0.7, 0.5)
        }
        const rise = (t * 0.8 + hash2(a.id, 3, 5)) % 1
        ctx.globalAlpha = life * (1 - rise)
        blitCentered(ctx, WINTER_A_FX.mote(), a.x + (hash2(a.id, 7, 9) - 0.5) * r, a.y - 2 - rise * 14)
      }
      ctx.globalAlpha = 1
      return
    }
    case 'waMirror': {
      if (a.age < 0) return
      // A lozenge of light, its afterimages thinning out behind, and a flare where it left.
      const ang = headingOf(a)
      const r = radiusOf(a, 5)
      for (let i = 3; i >= 1; i--) {
        ctx.globalAlpha = 0.5 - i * 0.13
        blitRotated(ctx, WINTER_A_FX.mirror(), a.x - Math.cos(ang) * i * 6, a.y - Math.sin(ang) * i * 6, ang)
      }
      ctx.globalAlpha = fadeOut(a, 0.08)
      blitRotated(ctx, WINTER_A_FX.mirror(), a.x, a.y, ang, r >= 8 ? 2 : 1)
      if (a.age < 0.1) blitRotated(ctx, WINTER_A_FX.glint(), a.from.x, a.from.y, a.age * 8)
      else if (!detail.lean && Math.floor(t * 12 + a.id) % 3 === 0) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(Math.round(a.x + Math.cos(ang) * (r + 2)), Math.round(a.y + Math.sin(ang) * (r + 2)), 1, 1)
      }
      ctx.globalAlpha = 1
      return
    }
    case 'waFrost': {
      // The cold let go: a ring of snowflakes racing out over ground that frosts white, needles of ice ahead of it.
      const r = radiusOf(a, 40)
      const k = clamp01(a.age / a.ttl)
      const twin = a.tier === 1
      ctx.globalAlpha = fadeOut(a, 0.25) * 0.3
      blitEllipse(ctx, Math.round(r), Math.max(2, Math.round(r * 0.55)), twin ? '#c8c0f8' : '#c8ecf8', a.x, a.y + 4)
      ctx.globalAlpha = fadeOut(a, 0.25)
      dashedRing(ctx, a.x, a.y + 4, r, a.id, twin ? ['#ffffff', '#c0b8f8'] : ['#ffffff', '#98d8f8'], 1, 0.55)
      dashedRing(ctx, a.x, a.y + 4, Math.max(2, r - 3), a.id + 5, twin ? ['#c0b8f8', '#8880d8'] : ['#98d8f8', '#58a8e0'], 0.6, 0.55)
      const flakes = detail.lean ? 6 : 12
      const flake = twin ? WINTER_A_FX.flakeTwin() : WINTER_A_FX.flake()
      for (let i = 0; i < flakes; i++) {
        const ang = (i / flakes) * TAU + a.id * 0.4 + k * (twin ? -1.4 : 1.4)
        blitRotated(ctx, flake, a.x + Math.cos(ang) * r, a.y + 4 + Math.sin(ang) * r * 0.55 - Math.sin(k * Math.PI) * 5, k * 4 + i)
      }
      spray(ctx, a, a.x, a.y + 2, k, r * 1.1, ['#ffffff', '#c8ecf8', '#98d8f8'], detail.lean ? 8 : 20, 8)
      ctx.globalAlpha = 1
      return
    }
    case 'waHeadbutt': {
      if (a.age < 0) return
      const k = clamp01(a.age / a.ttl)
      const r = radiusOf(a, 12)
      ctx.globalAlpha = fadeOut(a, 0.1)
      if (a.tier === 1) {
        // The block's weight: it comes down, the ground cracks white round it.
        blitRotated(ctx, WINTER_A_FX.block(), a.x, a.y - 2 - Math.round(Math.max(0, 0.07 - a.age) * 90), 0, r >= 20 ? 2 : 1)
        rays(ctx, a.x, a.y + 2, k, r + 5, '#ffffff', 8, a.id)
        dashedRing(ctx, a.x, a.y + 4, r * (0.5 + 0.6 * k), a.id, ['#d8f0ff', '#98d0f0'], 0.8, 0.55)
        spray(ctx, a, a.x, a.y, k, r * 1.2, ['#ffffff', '#d8f0ff', '#98d0f0'], detail.lean ? 5 : 10, 8)
      } else {
        // A peck: a quick jab of the beak.
        rays(ctx, a.x, a.y, k, r, '#ffffff', 5, a.id)
        rays(ctx, a.x, a.y, Math.min(1, k * 1.5), r * 0.6, '#f8d048', 4, a.id + 1)
      }
      ctx.globalAlpha = 1
      return
    }
    case 'waShatter': {
      // The Ice Face bursts: a white flash, a ring, and chunks of the block tumbling out and down.
      const r = radiusOf(a, 40)
      const k = clamp01(a.age / a.ttl)
      ctx.globalAlpha = fadeOut(a, 0.2)
      if (k < 0.25) blitEllipse(ctx, Math.round(r * 0.6), Math.round(r * 0.4), '#ffffff', a.x, a.y)
      dashedRing(ctx, a.x, a.y + 4, r, a.id, ['#ffffff', '#98d0f0'], 1, 0.55)
      rays(ctx, a.x, a.y, k, r * 0.9, '#d8f0ff', 10, a.id)
      const chunks = detail.lean ? 5 : 9
      for (let i = 0; i < chunks; i++) {
        const ang = hash2(a.id, i, 3) * TAU
        const d = r * k * (0.5 + 0.6 * hash2(a.id, i, 5))
        const up = Math.sin(k * Math.PI) * (10 + 12 * hash2(a.id, i, 7))
        blitRotated(ctx, i % 2 === 0 ? WINTER_A_FX.chunkA() : WINTER_A_FX.chunkB(), a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d * 0.6 - up, k * 9 + i)
      }
      spray(ctx, a, a.x, a.y, k, r * 1.2, ['#ffffff', '#d8f0ff'], detail.lean ? 6 : 14, 12)
      ctx.globalAlpha = 1
      return
    }
    case 'waShard': {
      const ang = headingOf(a)
      ctx.globalAlpha = fadeOut(a, 0.12)
      if (!detail.lean) {
        ctx.fillStyle = '#d8f0ff'
        for (let i = 1; i <= 3; i++) ctx.fillRect(Math.round(a.x - Math.cos(ang) * (4 + i * 3)), Math.round(a.y - Math.sin(ang) * (4 + i * 3)), 1, 1)
      }
      blitRotated(ctx, WINTER_A_FX.shard(), a.x, a.y, ang)
      ctx.globalAlpha = 1
      return
    }
  }
}

/**
 * The hitboxes still on their way (`age < 0`, which `drawAttack` skips): a present tumbling through its lob (or
 * straight down out of the sky in the rain), its ribbon streaming, its shadow growing where it will land.
 */
export const drawWinterAPending = (ctx: Ctx, g: Game, t: number, visible: (x: number, y: number, m?: number) => boolean) => {
  for (const a of g.attacks) {
    if (a.age >= 0 || (a.visual !== 'waPresent' && a.visual !== 'waGift') || !visible(a.x, a.y, 180)) continue
    const kind = a.visual === 'waGift' ? HEAL_PRESENT : Math.max(0, Math.min(2, a.tier))
    const k = clamp01(1 + a.age / Math.max(0.01, a.memo))
    const at = flightAt(a, k)
    if (!detail.lean) blitEllipse(ctx, 2 + Math.round(k * (kind === 2 ? 6 : 4)), 1 + Math.round(k), 'rgba(24,16,24,0.3)', a.x, a.y + 4)
    // The ribbon streams behind it.
    const colors = PRESENT_CONFETTI[kind]!
    for (let i = 1; i <= 4; i++) {
      const back = flightAt(a, Math.max(0, k - i * 0.04))
      ctx.fillStyle = colors[1]!
      ctx.fillRect(Math.round(back.x + Math.sin(t * 18 + i * 1.3 + a.id) * 1.5), Math.round(back.y - (at.fall ? 4 + i : 0)), 1, 1)
    }
    blitRotated(ctx, WINTER_A_FX.boxes()[kind]!, at.x, at.y, at.fall ? Math.sin(t * 9 + a.id) * 0.25 : k * 6.5 * (a.x < a.from.x ? -1 : 1))
  }
}

/** A small bar under the HP bar with its icon at the left: a charge or a cooldown. */
const drawMeter = (ctx: Ctx, x: number, y: number, fill: number, color: string, mark: CanvasImageSource & { width: number; height: number }) => {
  const w = 22
  const lx = Math.round(x - w / 2) + 3
  ctx.fillStyle = '#181828'
  ctx.fillRect(lx - 1, y - 1, w + 2, 4)
  ctx.fillStyle = color
  ctx.fillRect(lx, y, Math.round(w * clamp01(fill)), 2)
  blitCentered(ctx, mark, lx - 6, y + 1)
}

/** The reach Vanillite's line draws cold from: a frosted patch of ground, whiter as the cold gathers, its rim turning. */
const drawChillGround = (ctx: Ctx, p: Player, t: number) => {
  const kit = p.kitWA
  if (kit?.kind !== 'chill') return
  const C = WINTER_KIT_A.chill
  const r = atStage(C.r, p.stage) * p.stats.area
  const k = kit.cold / C.full
  if (!detail.lean) {
    ctx.globalAlpha = 0.08 + 0.14 * k
    blitEllipse(ctx, Math.round(r), Math.round(r * 0.55), '#d8f0ff', p.x, p.y)
  }
  ctx.globalAlpha = 0.45 + 0.45 * k
  dashedRing(ctx, p.x, p.y, r, Math.floor(t * 3), ['#ffffff', '#98d8f8'], 0.45 + 0.4 * k, 0.55)
  ctx.globalAlpha = 1
}

/** Wisps of cold drifting in from each foe inside the reach: what fills the meter. */
const drawChillWisps = (ctx: Ctx, g: Game, p: Player, t: number) => {
  const kit = p.kitWA
  if (kit?.kind !== 'chill' || detail.lean || kit.near <= 0) return
  const C = WINTER_KIT_A.chill
  const r = atStage(C.r, p.stage) * p.stats.area
  let drawn = 0
  const reach = r * r
  for (const e of g.enemies) {
    const dx = e.x - p.x
    const dy = e.y - p.y
    if (e.dying >= 0 || dx * dx + dy * dy > reach) continue
    // Motes of cold on their way from the foe's head to Vanillite's, each a small cross of frost, shrinking as it arrives.
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.9 + i / 4 + e.id * 0.37) % 1
      const wob = Math.sin(q * 7 + e.id) * 3 * (1 - q)
      const x = e.x - dx * q + wob
      const y = e.y - e.radius * 1.4 - (dy - e.radius * 1.4 + 12) * q + wob * 0.5
      ctx.globalAlpha = q < 0.1 ? q * 10 : 1
      if (q < 0.75) blitCentered(ctx, WINTER_A_FX.frostMote(), x, y)
      else {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
      }
    }
    if (++drawn >= atStage(C.foes, p.stage)) break
  }
  ctx.globalAlpha = 1
}

/** What lies on the ground around a player of the batch: the reach of Vanillite's cold. */
export const drawWinterAGround = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  if (p.kitWA?.kind === 'chill') drawChillGround(ctx, p, t)
}

/** What rides on a player of the batch: the sack and its rain, the shield and Stantler's antlers, the gathered cold, the block growing back. */
export const drawWinterAAir = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWA
  if (!kit) return
  const y = Math.round(p.y + 9)
  switch (kit.kind) {
    case 'sack': {
      const raining = kit.rain > 0
      // Filling with KOs; raining, it empties.
      const fill = raining ? kit.rain / rainOf(p.level).presents : kit.kos / sackNeed(p.level)
      const flash = raining && Math.floor(t * 10) % 2 === 0
      drawMeter(ctx, p.x, y, fill, flash ? '#ffffff' : fill > 0.8 ? '#f8d848' : '#e03c40', WINTER_A_FX.sack())
      if (detail.lean || (!raining && fill < 0.8)) return
      if (raining) {
        // Confetti drifting down all round while the presents fall.
        for (let i = 0; i < 18; i++) {
          const fall = (t * (0.7 + 0.3 * hash2(i, 3, 5)) + hash2(i, 7, 11)) % 1
          ctx.globalAlpha = fall < 0.85 ? 0.9 : (1 - fall) * 6
          ctx.fillStyle = ['#f8d848', '#ffffff', '#e03c40', '#3cac58'][i % 4]!
          const flip = Math.floor(t * 8 + i) % 2 === 0
          ctx.fillRect(Math.round(p.x + (hash2(i, 13, 17) - 0.5) * 280 + Math.sin(t * 3 + i) * 4), Math.round(p.y - 120 + fall * 170), flip ? 2 : 1, flip ? 1 : 2)
        }
        ctx.globalAlpha = 1
      }
      // Nearly full, and all through the rain: the sack sparkles.
      for (let i = 0; i < (raining ? 6 : 3); i++) {
        const q = (t * 1.1 + i / 6) % 1
        const ang = i * 2.4 + t * 0.7
        ctx.globalAlpha = 1 - q
        ctx.fillStyle = ['#f8d848', '#ffffff', '#e03c40', '#3cac58'][i % 4]!
        ctx.fillRect(Math.round(p.x + Math.cos(ang) * (p.radius + 5)), Math.round(p.y - 8 - q * 18), i % 2 === 0 ? 2 : 1, 1)
      }
      ctx.globalAlpha = 1
      return
    }
    case 'antlers': {
      if (kit.shield > 0) {
        // The shield still standing: a pane turning round the body, fading as it runs out.
        // The shield still standing: a dome of psychic light over the body, its facets glinting, fading as it runs out.
        const left = Math.min(1, kit.shield / 0.5)
        const r = p.radius + 11
        const cy = p.y - 10
        ctx.globalAlpha = left * 0.2
        blitEllipse(ctx, r, Math.round(r * 0.85), '#d070e8', p.x, cy)
        ctx.globalAlpha = left
        dashedRing(ctx, p.x, cy, r, 0, ['#f8b8f8', '#d070e8'], 1, 0.85)
        if (!detail.lean) {
          // Six facets round the dome; a glint runs from one to the next.
          const lit = Math.floor(t * 9) % 6
          for (let i = 0; i < 6; i++) {
            const ang = (i * TAU) / 6 + 0.5
            ctx.fillStyle = i === lit ? '#ffffff' : '#f8b8f8'
            const fx = Math.round(p.x + Math.cos(ang) * r * 0.62)
            const fy = Math.round(cy + Math.sin(ang) * r * 0.5)
            ctx.fillRect(fx - 1, fy, 3, 1)
            ctx.fillRect(fx, fy - 1, 1, 3)
          }
        }
        ctx.globalAlpha = 1
      }
      // Stantler: Psyshield Bash's KOs on the way to Wyrdeer.
      if (p.stage === 0) {
        const fill = kit.kos / WINTER_KIT_A.antlers.evolve
        const ready = bashEvolves(kit.kos)
        drawMeter(ctx, p.x, y, fill, ready && Math.floor(t * 8) % 2 === 0 ? '#ffffff' : '#d070e8', WINTER_A_FX.antler())
      }
      return
    }
    case 'chill': {
      const C = WINTER_KIT_A.chill
      const k = kit.cold / C.full
      drawChillWisps(ctx, g, p, t)
      drawMeter(ctx, p.x, y, k, k > 0.85 && Math.floor(t * 10) % 2 === 0 ? '#ffffff' : '#98d8f8', WINTER_A_FX.flake())
      // Crystals of ice gather round it, one more with every sixth of the cold.
      const crystals = Math.floor(k * 6)
      for (let i = 0; i < crystals; i++) {
        const ang = t * (1.2 + k * 2.4) + (i * TAU) / 6
        const cy = p.y - 10 + Math.sin(ang) * (p.radius + 6) * 0.45
        blitCentered(ctx, WINTER_A_FX.crystal(), p.x + Math.cos(ang) * (p.radius + 8), cy - Math.round(Math.sin(t * 3 + i) * 1))
      }
      return
    }
    case 'face': {
      const snow = weatherHere(g) === 'snow'
      if (faceOn(kit.down)) {
        // The block is on: a glint runs over it now and then.
        const beat = (t * 0.6) % 1
        if (!detail.lean && beat < 0.12) blitCentered(ctx, WINTER_A_FX.glint(), p.x - 3 + beat * 50, p.y - p.radius * 2 - 10)
        return
      }
      const fill = 1 - kit.down / Math.max(0.01, kit.total)
      drawMeter(ctx, p.x, y, fill, snow ? '#ffffff' : '#98d0f0', WINTER_A_FX.cube())
      if (detail.lean) return
      // Bare-headed and quick: streaks trail behind as it runs.
      if (p.moving) {
        const len = Math.hypot(p.facing.x, p.facing.y) || 1
        const bx = -p.facing.x / len
        const by = -p.facing.y / len
        ctx.fillStyle = '#d8f0ff'
        for (let i = 0; i < 3; i++) {
          const q = (t * 3 + i / 3) % 1
          ctx.globalAlpha = 0.8 - q * 0.7
          const off = (i - 1) * 4
          ctx.fillRect(Math.round(p.x + bx * (8 + q * 12) - by * off), Math.round(p.y - 8 + by * (8 + q * 12) + bx * off), 3, 1)
        }
        ctx.globalAlpha = 1
      }
      // The ice growing back over its head: flakes settle faster as it nears (and in the snow).
      const flakes = snow ? 3 : fill > 0.6 ? 2 : 1
      for (let i = 0; i < flakes; i++) {
        const q = (t * (snow ? 1.6 : 0.9) + i / flakes) % 1
        ctx.globalAlpha = q < 0.8 ? 1 : (1 - q) * 5
        blitCentered(ctx, WINTER_A_FX.flake(), p.x + Math.sin(t * 2 + i * 2) * 6, p.y - p.radius * 2 - 22 + q * 14)
      }
      ctx.globalAlpha = 1
      return
    }
  }
}
