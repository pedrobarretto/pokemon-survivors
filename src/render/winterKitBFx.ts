import { beginRects, blitCentered, blitEllipse, blitRotated } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { localPlayer } from '../game/players'
import type { Attack, Game } from '../game/types'
import { BODY_PRESS, HAIL, ICE_SPINNER } from '../game/winterKitBMoves'
import { atStage, snowFull, tollRadius, WINTER_KIT_B } from '../game/winterKitBRules'
import { detail } from './quality'
import { dashedRing } from './strokes'
import { WINTER_B_FX } from './winterKitBArt'

/**
 * How Natal 2026's second batch of families look
 * (`game/winterKitBMoves.ts`, `game/winterKitBSystem.ts`): their hitboxes
 * (the tolls, the hail, the sneeze's cone and its ice, the snowball's charge,
 * the walls), what lies around the player (the bells and the sound strung
 * between them, the snowball) and what rides on it (the nose's icicle, the
 * skating, the ice plates). Presentation only; whole pixels.
 */

type Ctx = CanvasRenderingContext2D

const GOLD: readonly [string, string, string] = ['#f8e070', '#ffffff', '#d89010']
const PALE: readonly [string, string, string] = ['#d8ecff', '#ffffff', '#7ca8dc']
const SNOW = ['#ffffff', '#d8f0ff', '#98d0f0'] as const

const fadeOut = (a: Attack, window: number) => Math.max(0, Math.min(1, (a.ttl - a.age) / window))

const radiusOf = (a: Attack) => (a.shape.kind === 'circle' ? a.shape.r : 8)

/**
 * A ring of sound: an ellipse whose edge ripples, drawn as one path. `width` px wide; `every` > 1 leaves gaps
 * (glints on a band); drawing lean, it plots half the points.
 */
const soundRing = (ctx: Ctx, x: number, y: number, r: number, phase: number, color: string, ripple: number, width = 1, every = 1) => {
  const steps = Math.max(24, Math.floor(r * TAU * (detail.lean ? 0.6 : 1.15)))
  beginRects(ctx, color)
  for (let i = 0; i < steps; i += every) {
    const a = (i / steps) * TAU
    const rr = r + Math.sin(a * 8 + phase) * ripple
    ctx.rect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.6), width, 1)
  }
  ctx.fill()
}

/** A toll: a band of sound spreading out with its echoes behind it, gold when its bell resonates, notes riding it. */
const drawToll = (ctx: Ctx, a: Attack, colors: readonly [string, string, string], notes: number) => {
  const r = radiusOf(a)
  const fade = fadeOut(a, 0.16)
  const phase = a.age * 30
  ctx.globalAlpha = fade
  soundRing(ctx, a.x, a.y, r, phase, colors[2], 1.4, 2)
  if (r > 4) soundRing(ctx, a.x, a.y, r - 1, phase, colors[0], 1.4, 2)
  if (r > 4) soundRing(ctx, a.x, a.y, r - 1, phase, colors[1], 1.4, 1, 5)
  ctx.globalAlpha = fade * 0.7
  if (r > 10) soundRing(ctx, a.x, a.y, r - 6, phase + 2, colors[0], 1.1)
  ctx.globalAlpha = fade * 0.45
  if (r > 17 && !detail.lean) soundRing(ctx, a.x, a.y, r - 12, phase + 4, colors[0], 0.9)
  ctx.globalAlpha = fade
  const note = colors === GOLD ? WINTER_B_FX.noteGold() : WINTER_B_FX.notePale()
  for (let i = 0; i < (detail.lean ? Math.min(1, notes) : notes); i++) {
    const ang = hash2(a.id, i, 5) * TAU
    blitCentered(ctx, note, a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r * 0.6 - 5 - a.age * 14)
  }
  ctx.globalAlpha = 1
}

/** A ball of packed snow `r` px across at (x, y): lit from the upper left, specks turning as it rolls. */
const snowball = (ctx: Ctx, x: number, y: number, r: number, roll: number) => {
  const R = Math.max(2, Math.round(r))
  blitEllipse(ctx, R + 1, R + 1, '#4c8cc0', x, y)
  blitEllipse(ctx, R, R, '#c4e0f4', x, y)
  blitEllipse(ctx, Math.max(1, R - 1), Math.max(1, R - 1), '#ffffff', x - 1, y - 1)
  if (R < 4) return
  ctx.fillStyle = '#9cc4e4'
  for (let i = 0; i < 3; i++) {
    const ang = roll + i * 2.1
    ctx.fillRect(Math.round(x + Math.cos(ang) * R * 0.55), Math.round(y + Math.sin(ang) * R * 0.55), R > 6 ? 2 : 1, 1)
  }
}

/** Chunks thrown out of an impact at (x, y): out to `r` and up and down again over `k` (0..1). */
const chunks = (ctx: Ctx, a: Attack, sprite: HTMLCanvasElement, count: number, r: number, k: number, height: number) => {
  for (let i = 0; i < count; i++) {
    const ang = hash2(a.id, i, 41) * TAU
    const d = r * (0.25 + 0.75 * k) * (0.55 + 0.45 * hash2(a.id, i, 43))
    const up = Math.sin(k * Math.PI) * (height * 0.5 + height * 0.5 * hash2(a.id, i, 47))
    blitCentered(ctx, sprite, a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d * 0.55 - up)
  }
}

const MIST = ['#ffffff', '#d4f0ff', '#9cd4f4'] as const

/**
 * The sneeze: frost blasted out of the nose in a cone `a.tier` px long toward `a.memo`. The mist fills the cone as
 * its front rushes out, gusts cross it as white arcs, and flakes whirl at its edges; then it all thins away.
 */
const drawSneeze = (ctx: Ctx, a: Attack) => {
  const k = Math.min(1, a.age / a.ttl)
  const reach = a.tier
  const cx = Math.cos(a.memo)
  const cy = Math.sin(a.memo)
  const front = Math.min(1, k * 2.6)
  const fade = k < 0.5 ? 1 : Math.max(0, 1 - (k - 0.5) / 0.5)
  /** Half the cone's width `d` px out. */
  const half = (d: number) => (0.14 + 0.4 * (d / reach)) * d
  const at = (d: number, side: number) => ({ x: a.from.x + cx * d - cy * side, y: a.from.y + cy * d + cx * side })
  ctx.globalAlpha = fade
  const n = detail.lean ? 54 : 150
  for (let c = 0; c < 3; c++) {
    beginRects(ctx, MIST[c]!)
    for (let i = c; i < n; i += 3) {
      const d = reach * front * Math.sqrt(hash2(a.id, i, 1))
      if (d < 3) continue
      const spot = at(d, (hash2(a.id, i, 2) * 2 - 1) * half(d))
      const size = 1 + Math.floor(hash2(a.id, i, 3) * 2.3)
      ctx.rect(Math.round(spot.x - size / 2), Math.round(spot.y - size / 2 - k * 5 * hash2(a.id, i, 4)), size, size)
    }
    ctx.fill()
  }
  // The gusts: arcs across the cone, bulging the way it blows.
  beginRects(ctx, '#ffffff')
  for (let j = 0; j < 4; j++) {
    const d = reach * (0.3 + 0.22 * j)
    if (reach * front < d) continue
    const w = half(d)
    for (let s = -w; s <= w; s++) {
      const spot = at(d + (1 - (s / w) * (s / w)) * 5, s)
      ctx.rect(Math.round(spot.x), Math.round(spot.y), 2, 2)
    }
  }
  ctx.fill()
  for (let i = 0; i < (detail.lean ? 4 : 9); i++) {
    const d = reach * front * (0.35 + hash2(a.id, i, 11) * 0.65)
    const spin = (i % 2 === 0 ? 1 : -1) * (0.75 + 0.35 * Math.sin(k * 9 + i))
    const spot = at(d, half(d) * spin)
    blitCentered(ctx, WINTER_B_FX.flake(), spot.x, spot.y - k * 4)
  }
  ctx.globalAlpha = 1
}

/**
 * The hitboxes still waiting to land (`age < 0`, which `drawAttack` skips): Hail's stones falling onto their
 * marks, a streak of cold behind each and its shadow growing under it.
 */
export const drawWinterBPending = (ctx: Ctx, g: Game, visible: (x: number, y: number, m?: number) => boolean) => {
  for (const a of g.attacks) {
    if (a.age >= 0 || a.visual !== 'wbHail' || !visible(a.x, a.y, 160)) continue
    const k = 1 + a.age / HAIL.fall
    if (k <= 0) continue
    const x = a.x + (1 - k) * 14
    const y = a.y - (1 - k) * 120
    if (!detail.lean) blitEllipse(ctx, 1 + Math.round(k * 4), 1 + Math.round(k), 'rgba(16,40,72,0.35)', a.x, a.y + 2)
    beginRects(ctx, '#e4f8ff')
    for (let s = 1; s <= 5; s++) ctx.rect(Math.round(x + s * 1.4), Math.round(y - s * 6), s < 3 ? 2 : 1, 4)
    ctx.fill()
    blitRotated(ctx, WINTER_B_FX.hailstone(), x, y, k * 5)
  }
}

export const drawWinterBAttack = (ctx: Ctx, a: Attack, t: number) => {
  switch (a.visual) {
    case 'wbUproar': return drawToll(ctx, a, GOLD, 3)
    case 'wbToll': return drawToll(ctx, a, a.tier > 0 ? GOLD : PALE, a.tier > 0 ? 1 + a.tier : 1)
    case 'wbHail': {
      // The stone breaks where it lands: a flash, a ring of frost and shards.
      const k = Math.min(1, a.age / a.ttl)
      const r = radiusOf(a)
      if (k < 0.25) blitEllipse(ctx, Math.round(r * 0.7), Math.round(r * 0.4), '#ffffff', a.x, a.y)
      ctx.globalAlpha = fadeOut(a, 0.2)
      dashedRing(ctx, a.x, a.y, r * (0.5 + 0.5 * k), a.id, SNOW, 0.9, 0.55)
      chunks(ctx, a, WINTER_B_FX.shard(), detail.lean ? 4 : 7, r * 1.2, k, 10)
      ctx.globalAlpha = 1
      return
    }
    case 'wbSneeze': return drawSneeze(ctx, a)
    case 'wbIce': {
      // A sheet of ice on the ground: a hard edge, a paler middle and gleams across it.
      const r = Math.round(radiusOf(a))
      const ry = Math.round(r * 0.55)
      const fade = Math.min(1, a.age / 0.2) * fadeOut(a, 0.8)
      ctx.globalAlpha = 0.85 * fade
      blitEllipse(ctx, r, ry, '#6cb8e4', a.x, a.y)
      blitEllipse(ctx, r - 1, ry - 1, '#b4e2f8', a.x, a.y)
      blitEllipse(ctx, Math.round(r * 0.55), Math.round(ry * 0.5), '#dcf4ff', a.x - 2, a.y - 1)
      if (!detail.lean) {
        ctx.globalAlpha = fade
        ctx.fillStyle = '#ffffff'
        for (let i = 0; i < 3; i++) {
          const gx = Math.round(a.x + (hash2(a.id, i, 3) - 0.5) * r * 1.2)
          const gy = Math.round(a.y + (hash2(a.id, i, 5) - 0.5) * ry)
          ctx.fillRect(gx, gy, 3, 1)
          ctx.fillRect(gx + 3, gy - 1, 2, 1)
        }
      }
      ctx.globalAlpha = 1
      return
    }
    case 'wbSpin': {
      const heading = a.motion.kind === 'lunge' ? Math.atan2(a.motion.vy, a.motion.vx) : 0
      const hx = Math.cos(heading)
      const hy = Math.sin(heading)
      const r = radiusOf(a)
      // Snow sprayed off behind the charge.
      const spray = detail.lean ? 8 : 18
      for (let c = 0; c < 2; c++) {
        beginRects(ctx, c === 0 ? '#ffffff' : '#b8dcf4')
        for (let i = c; i < spray; i += 2) {
          const back = 4 + ((t * 60 + i * 7) % 22)
          const side = (hash2(a.id, i, 3) - 0.5) * r * 1.6
          ctx.rect(Math.round(a.x - hx * back - hy * side), Math.round(a.y + 6 - hy * back + hx * side * 0.6 - (back % 5)), i % 3 === 0 ? 2 : 1, 1)
        }
        ctx.fill()
      }
      // The spin: two arcs of ice whirling round the body.
      beginRects(ctx, '#e4f8ff')
      for (let j = 0; j < 2; j++) {
        const start = t * 26 + j * Math.PI
        for (let s = 0; s < 9; s++) ctx.rect(Math.round(a.x + Math.cos(start + s * 0.2) * (r + 2)), Math.round(a.y + 2 + Math.sin(start + s * 0.2) * (r + 2) * 0.55), s > 5 ? 2 : 1, 1)
      }
      ctx.fill()
      // The snowball it rolled, leading the charge.
      if (a.tier > 0) {
        const R = 3 + a.tier * 2
        snowball(ctx, a.x + hx * (R + 5), a.y + 4 + hy * (R + 5) * 0.75 - R * 0.4, R, t * 22)
        if (a.tier >= ICE_SPINNER.tiers) blitCentered(ctx, WINTER_B_FX.glint(), a.x + hx * (R + 5) - 3, a.y - R)
      }
      return
    }
    case 'wbBurst': {
      // The snowball bursts: a wall of snow rolling out, lumps and flakes thrown up.
      const k = Math.min(1, a.age / a.ttl)
      const r = radiusOf(a)
      if (k < 0.2) blitEllipse(ctx, Math.round(r * 0.8), Math.round(r * 0.45), '#ffffff', a.x, a.y)
      ctx.globalAlpha = fadeOut(a, 0.2)
      for (let w = 0; w < 3; w++) dashedRing(ctx, a.x, a.y, Math.max(2, r - w * 2), a.id + w, w === 0 ? ['#ffffff', '#e4f4ff'] : ['#b8dcf4', '#88bce0'], 1, 0.55)
      ctx.globalAlpha = 1
      for (let i = 0; i < (detail.lean ? 5 : 10); i++) {
        const ang = hash2(a.id, i, 41) * TAU
        const d = r * (0.3 + 0.7 * k) * (0.6 + 0.4 * hash2(a.id, i, 43))
        const up = Math.sin(k * Math.PI) * (10 + 12 * hash2(a.id, i, 47))
        snowball(ctx, a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d * 0.55 - up, 2 + (i % 2), 0)
      }
      ctx.globalAlpha = 1 - k
      chunks(ctx, a, WINTER_B_FX.flake(), detail.lean ? 3 : 6, r * 1.1, k, 18)
      ctx.globalAlpha = 1
      return
    }
    case 'wbPress': {
      // The slam: cracks shooting out over the ground under rings of frost, and ice knocked off the plates.
      const k = Math.min(1, a.age / BODY_PRESS.time)
      const r = radiusOf(a)
      const fade = fadeOut(a, 0.2)
      ctx.globalAlpha = fade
      beginRects(ctx, '#3c84bc')
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * TAU + hash2(a.id, i, 3) * 0.5
        const len = r * (0.55 + 0.4 * hash2(a.id, i, 7)) * k
        for (let s = 4; s < len; s += 1) {
          const jag = Math.sin(s * 0.9 + i) * 1.5
          ctx.rect(Math.round(a.x + Math.cos(ang) * s - Math.sin(ang) * jag), Math.round(a.y + 4 + (Math.sin(ang) * s + Math.cos(ang) * jag) * 0.55), 1, 1)
        }
      }
      ctx.fill()
      // The shock: a hard white edge with frost rolling behind it.
      soundRing(ctx, a.x, a.y + 3, r, 0, '#5cacdc', 0, 2)
      if (r > 3) soundRing(ctx, a.x, a.y + 3, r - 1, 0, '#ffffff', 0, 2)
      for (let w = 1; w < 3; w++) dashedRing(ctx, a.x, a.y + 3, Math.max(2, r - 1 - w * 4), a.id + w, ['#d8f4ff', '#8cd4f4'], 0.9, 0.6)
      chunks(ctx, a, WINTER_B_FX.shard(), Math.min(14, 4 + a.tier * 2), r, Math.min(1, a.age / a.ttl), 14)
      ctx.globalAlpha = 1
      return
    }
    case 'wbWall': {
      // A block of the wall: it rises out of the ground, stands, and flickers as it melts away.
      const s = WINTER_B_FX.block()
      const h = Math.max(1, Math.round(s.height * Math.min(1, a.age / 0.16)))
      const left = a.ttl - a.age
      if (!detail.lean) blitEllipse(ctx, 8, 2, 'rgba(16,40,72,0.3)', a.x, a.y + 6)
      if (left < 1.2 && Math.floor(left * 10) % 2 === 0) ctx.globalAlpha = 0.5
      ctx.drawImage(s, 0, 0, s.width, h, Math.round(a.x - s.width / 2), Math.round(a.y + 6 - h), s.width, h)
      ctx.globalAlpha = 1
      if (!detail.lean && Math.floor(t * 3 + a.id * 1.7) % 6 === 0) blitCentered(ctx, WINTER_B_FX.glint(), a.x - 3, a.y - 4)
      return
    }
  }
}

/** The sound strung between two bells that resonate: a standing wave, gold and white. */
const drawString = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, t: number, seed: number) => {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.max(1, Math.hypot(dx, dy))
  const nx = -dy / len
  const ny = dx / len
  const swing = Math.sin(t * 13 + seed) * 3.2
  const steps = Math.floor(len / (detail.lean ? 2 : 1))
  const waves = Math.max(2, Math.round(len / 26))
  beginRects(ctx, '#f0b830')
  for (let i = 0; i <= steps; i++) {
    const k = i / steps
    const off = Math.sin(k * Math.PI * waves) * swing
    ctx.rect(Math.round(x0 + dx * k + nx * off), Math.round(y0 + dy * k + ny * off), 1, 2)
  }
  ctx.fill()
  // Its crests catch the light.
  beginRects(ctx, '#fff8c8')
  for (let i = 0; i <= steps; i++) {
    const k = i / steps
    const wave = Math.sin(k * Math.PI * waves)
    if (Math.abs(wave) < 0.75) continue
    ctx.rect(Math.round(x0 + dx * k + nx * wave * swing), Math.round(y0 + dy * k + ny * wave * swing), 1, 1)
  }
  ctx.fill()
}

/** How high over its spot a bell hangs. */
const BELL_HANG = 20

/** The way each of the sprite's eight rows looks (`Dir8`: 0 down the screen, then turning toward the right). */
const ROW_X = [0, 0.7, 1, 0.7, 0, -0.7, -1, -0.7] as const
const ROW_Y = [1, 0.7, 0, -0.7, -1, -0.7, 0, 0.7] as const

/** Where the snowball rolls: just ahead of the player, the way its sprite looks. */
const ballSpot = (g: Game, r: number) => {
  const p = localPlayer(g)
  const out = p.radius + r + 3
  return { x: p.x + ROW_X[p.dir] * out, y: p.y - r + ROW_Y[p.dir] * out * 0.6, front: ROW_Y[p.dir] > 0.1 }
}

/** The snowball Cetoddle rolls along, as big as the snow it gathered; a full one gleams. */
const drawBall = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWB
  if (kit?.kind !== 'snowball' || kit.snow <= 0.02) return
  const r = 2 + kit.snow * (p.stage >= 1 ? 9 : 7)
  const at = ballSpot(g, r)
  if (!detail.lean) blitEllipse(ctx, Math.round(r), Math.max(1, Math.round(r * 0.3)), 'rgba(16,40,72,0.3)', at.x, at.y + r)
  snowball(ctx, at.x, at.y, r, p.walked / Math.max(3, r))
  if (!snowFull(kit.snow)) return
  // Full: it gleams, and a ring of cold pulses round it.
  const pulse = (t * 1.6) % 1
  ctx.globalAlpha = 1 - pulse
  dashedRing(ctx, at.x, at.y, r + 2 + pulse * 5, Math.floor(t * 6), ['#ffffff', '#b8e4ff'], 0.7, 1)
  ctx.globalAlpha = 1
  if (Math.floor(t * 4) % 2 === 0) blitCentered(ctx, WINTER_B_FX.glint(), at.x - r * 0.4, at.y - r * 0.5)
}

/** What lies on the ground around a player of the batch: the bells and their reach, the snowball rolling behind the body. */
export const drawWinterBGround = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWB
  if (!kit) return
  switch (kit.kind) {
    case 'chime': {
      const C = WINTER_KIT_B.chime
      const link = atStage(C.link, p.stage)
      const bells = kit.bells
      // Each bell's reach on the ground: gold once it resonates.
      for (const b of bells) {
        ctx.globalAlpha = b.links > 0 ? 0.6 : 0.4
        dashedRing(ctx, b.x, b.y - 2, tollRadius(p.stage, b.links) * p.stats.area, Math.floor(t * 3), b.links > 0 ? ['#f8e070', '#fff8c8'] : ['#c8dcf4', '#ffffff'], 0.3, 0.6)
      }
      ctx.globalAlpha = 0.85
      for (let i = 0; i < bells.length; i++) {
        for (let j = i + 1; j < bells.length; j++) {
          const a = bells[i]!
          const b = bells[j]!
          if (Math.hypot(a.x - b.x, a.y - b.y) <= link) drawString(ctx, a.x, a.y - BELL_HANG + 4, b.x, b.y - BELL_HANG + 4, t, i * 3 + j)
        }
      }
      ctx.globalAlpha = 1
      return
    }
    case 'snowball':
      if (!ballSpot(g, 4).front) drawBall(ctx, g, t)
      return
    default:
  }
}

/** A small bar under the HP bar: a charge. */
const drawMeter = (ctx: Ctx, x: number, y: number, fill: number, color: string) => {
  const w = 22
  const lx = Math.round(x - w / 2)
  ctx.fillStyle = '#181828'
  ctx.fillRect(lx - 1, y - 1, w + 2, 4)
  ctx.fillStyle = color
  ctx.fillRect(lx, y, Math.round(w * Math.max(0, Math.min(1, fill))), 2)
}

/** Pips under the HP bar: the ice plates, the skating's speed. */
const drawPips = (ctx: Ctx, x: number, y: number, count: number, cap: number, color: string) => {
  const lx = Math.round(x - (cap * 3) / 2)
  for (let i = 0; i < cap; i++) {
    ctx.fillStyle = i < count ? color : 'rgba(0,0,0,0.45)'
    ctx.fillRect(lx + i * 3, y, 2, 2)
  }
}

/** Where the nose sits over the feet, how far out it pokes sideways and how long its icicle grows, by stage (Cubchoo, Beartic), read off their sheets. */
const NOSE = [{ up: 12, out: 6, drip: 4 }, { up: 27, out: 9, drip: 6 }] as const

/** The icicle on Cubchoo's nose: it grows as the nose fills, and quivers, gleaming, when a sneeze is coming. */
const drawNose = (ctx: Ctx, g: Game, meter: number, t: number) => {
  const p = localPlayer(g)
  // Seen from behind, the head hides the nose.
  if (ROW_Y[p.dir] < -0.5) return
  const nose = atStage(NOSE, p.stage)
  const full = meter >= 1
  const x = Math.round(p.x + ROW_X[p.dir] * nose.out + (full ? Math.sin(t * 40) * 0.8 : 0)) - 1
  const y = Math.round(p.y - nose.up)
  const drip = 1 + Math.round(Math.min(1, meter) * nose.drip)
  // The icicle: two px wide at the nose, tapering to a point, lit on its left.
  ctx.fillStyle = full && Math.floor(t * 10) % 2 === 0 ? '#ffffff' : '#8cd0f4'
  ctx.fillRect(x, y, 2, Math.max(1, drip - 1))
  ctx.fillStyle = '#5cacdc'
  ctx.fillRect(x, y + drip - 1, 1, 1)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x, y, 1, Math.max(1, drip - 2))
  if (full && !detail.lean) blitCentered(ctx, WINTER_B_FX.glint(), x + 3, y - 3 - (Math.floor(t * 6) % 2))
}

/** What rides on a player of the batch: the bells themselves, the nose and the skating, the snowball ahead, the ice plates. */
export const drawWinterBAir = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWB
  if (!kit) return
  const y = Math.round(p.y + 9)
  switch (kit.kind) {
    case 'chime': {
      const sprite = p.stage >= 1 ? WINTER_B_FX.chime() : WINTER_B_FX.bell()
      const every = WINTER_KIT_B.chime.every
      // Lower on the screen hangs in front.
      for (const b of [...kit.bells].sort((a, c) => a.y - c.y)) {
        // A bell about to fade blinks.
        if (b.left < 1.5 && Math.floor(b.left * 8) % 2 === 0) continue
        if (!detail.lean) blitEllipse(ctx, 4, 1, 'rgba(24,24,16,0.3)', b.x, b.y)
        // It swings hard as it tolls, then settles.
        const since = every - b.next
        const swing = Math.sin(t * 16 + b.x) * 0.5 * Math.max(0.12, 1 - since / 0.5)
        blitRotated(ctx, sprite, b.x, b.y - BELL_HANG + Math.round(Math.sin(t * 2 + b.x) * 1.5), swing)
        if (b.links > 0 && !detail.lean && Math.floor(t * 5 + b.y) % 3 === 0) blitCentered(ctx, WINTER_B_FX.glint(), b.x + 5, b.y - BELL_HANG - 6)
      }
      return
    }
    case 'sneeze': {
      drawMeter(ctx, p.x, y, kit.meter, kit.meter >= 1 && Math.floor(t * 8) % 2 === 0 ? '#ffffff' : '#88d0f0')
      drawNose(ctx, g, kit.meter, t)
      if (p.stage < 1) return
      drawPips(ctx, p.x, y + 4, kit.level, atStage(WINTER_KIT_B.sneeze.skate.levels, p.stage), '#c8f0ff')
      if (kit.level <= 0) return
      // Skating: ice sprayed off both blades behind it, more the faster it goes.
      const back = Math.atan2(-ROW_Y[p.dir], -ROW_X[p.dir])
      const n = (detail.lean ? 2 : 4) * kit.level
      beginRects(ctx, '#e4f8ff')
      for (let i = 0; i < n; i++) {
        const k = (t * 3 + i / n) % 1
        const side = (i % 2 === 0 ? -1 : 1) * (3 + k * 4)
        ctx.rect(Math.round(p.x + Math.cos(back) * (5 + k * 14) - Math.sin(back) * side), Math.round(p.y - 1 + Math.sin(back) * (5 + k * 14) * 0.7 + Math.cos(back) * side * 0.6 - Math.sin(k * Math.PI) * 4), k < 0.5 ? 2 : 1, 1)
      }
      ctx.fill()
      return
    }
    case 'snowball': {
      if (ballSpot(g, 4).front) drawBall(ctx, g, t)
      if (!kit.force) return
      // Sheer Force in the snow: cold rising off the body.
      const n = detail.lean ? 4 : 8
      beginRects(ctx, '#d8f4ff')
      for (let i = 0; i < n; i++) {
        const k = (t * 1.2 + hash2(i, 3, 11)) % 1
        ctx.rect(Math.round(p.x + (hash2(i, 5, 13) - 0.5) * (p.radius * 2 + 8)), Math.round(p.y - 4 - k * 26), 1, k < 0.6 ? 2 : 1)
      }
      ctx.fill()
      return
    }
    case 'fortress': {
      drawPips(ctx, p.x, y, kit.plates, atStage(WINTER_KIT_B.fortress.cap, p.stage), '#c8f0ff')
      // The plates ride round the body, a slow turn of armor.
      const rx = Math.max(12, p.radius * 1.5 + 5)
      const mid = p.y - (p.stage >= 1 ? 12 : 8)
      for (let i = 0; i < kit.plates; i++) {
        const ang = (i / kit.plates) * TAU + t * 0.7
        blitCentered(ctx, WINTER_B_FX.plate(), p.x + Math.cos(ang) * rx, mid + Math.sin(ang) * rx * 0.4)
      }
      return
    }
    default:
  }
}

/** Lifts Bergmite's sprite as it heaves itself up for Body Press (`drawPlayer`'s moment look). */
export const winterBPlayerLook = (g: Game) => {
  const p = localPlayer(g)
  if (p.kitWB?.kind !== 'fortress') return null
  for (const a of g.attacks) {
    if (a.visual !== 'wbPress' || a.owner !== p.slot || a.age >= 0) continue
    const k = Math.max(0, Math.min(1, 1 + a.age / BODY_PRESS.windup))
    return { lift: Math.round(Math.sin(k * Math.PI) * (p.stage >= 1 ? 9 : 7)), alpha: 1 }
  }
  return null
}
