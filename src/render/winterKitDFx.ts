import { blitCentered, blitEllipse, blitRotated } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { localPlayer } from '../game/players'
import type { Attack, Game } from '../game/types'
import { mimicFill, poseCharge, posesAt, surpriseFull, WINTER_KIT_D } from '../game/winterKitDRules'
import { treePosed } from '../game/winterKitDSystem'
import { detail } from './quality'
import { dashedRing } from './strokes'
import { WINTER_D_FX } from './winterKitDArt'

/**
 * How Natal 2026's Bonsly line looks (`game/winterKitDMoves.ts`,
 * `game/winterKitDSystem.ts`): Rock Throw's rocks in the air and landing,
 * Bonsly's Fake Tears, and Sudowoodo's tree pose: the reach of the whack
 * winding up on the ground, the foes around wondering where it went, and the
 * whack itself. Presentation only; whole pixels.
 */

type Ctx = CanvasRenderingContext2D

const SQUASH = 0.55

const fadeOut = (a: Attack, window: number) => Math.max(0, Math.min(1, (a.ttl - a.age) / window))

const radiusOf = (a: Attack, fallback: number) => (a.shape.kind === 'circle' ? a.shape.r : fallback)

const clamp01 = (k: number) => Math.max(0, Math.min(1, k))

/** Whether the player on this screen holds the tree pose: `drawPlayer` then draws it whole, not as a hidden player's ghost. */
export const winterDPosed = (g: Game) => treePosed(localPlayer(g))

/* ---------------- Rock Throw ---------------- */

const DUST = ['#f4dc98', '#e0b060', '#c08a40'] as const

/** A rock in the air at `q` (0 to 1) of its way from where it left to where it lands. */
const flightAt = (a: Attack, q: number) => {
  const arc = Math.min(54, 22 + Math.hypot(a.x - a.from.x, a.y - a.from.y) * 0.25)
  return { x: a.from.x + (a.x - a.from.x) * q, y: a.from.y + (a.y - a.from.y) * q - Math.sin(q * Math.PI) * arc }
}

/** The rock lands: a thump of dust spreading low, the rock split in shards that hop away, chips flung out. */
const drawLanding = (ctx: Ctx, a: Attack) => {
  const r = radiusOf(a, 17)
  const k = clamp01(a.age / a.ttl)
  const fade = fadeOut(a, 0.16)
  const y = a.y + 3
  if (k < 0.3) {
    ctx.globalAlpha = 0.7 * (1 - k / 0.3)
    blitEllipse(ctx, Math.round(r * (0.4 + k * 1.6)), Math.round(r * (0.22 + k * 0.8)), '#fff4d0', a.x, y)
  }
  ctx.globalAlpha = fade
  dashedRing(ctx, a.x, y, r * (0.4 + 0.6 * Math.min(1, k * 2.4)), a.id, [DUST[1], DUST[0]], 0.8, SQUASH)
  ctx.globalAlpha = fade * 0.7
  dashedRing(ctx, a.x, y, r * (0.25 + 0.5 * Math.min(1, k * 2)), a.id + 3, [DUST[2], DUST[1]], 0.6, SQUASH)
  ctx.globalAlpha = fade
  // Shards: the rock in three, each hopping its own way.
  const shards = detail.lean ? 2 : 3
  for (let i = 0; i < shards; i++) {
    const ang = hash2(a.id, i, 11) * TAU
    const d = r * 0.9 * k
    blitRotated(ctx, WINTER_D_FX.shard(), a.x + Math.cos(ang) * d, a.y - 1 + Math.sin(ang) * d * SQUASH - Math.sin(k * Math.PI) * (7 + i * 2), ang + k * 7)
  }
  // Chips and dust.
  const chips = detail.lean ? 5 : 11
  for (let i = 0; i < chips; i++) {
    const ang = hash2(a.id, i, 31) * TAU
    const d = r * 1.15 * k * (0.4 + 0.6 * hash2(a.id, i, 37))
    const up = Math.sin(k * Math.PI) * (5 + 9 * hash2(a.id, i, 41))
    ctx.fillStyle = DUST[i % DUST.length]!
    ctx.fillRect(Math.round(a.x + Math.cos(ang) * d), Math.round(a.y + Math.sin(ang) * d * SQUASH - up), i % 3 === 0 ? 2 : 1, 1)
  }
  ctx.globalAlpha = 1
}

/* ---------------- Fake Tears ---------------- */

/** Bonsly bawls: two fountains of tears arcing out from its eyes while a ring of sobs spreads round it. */
const drawTears = (ctx: Ctx, a: Attack, t: number) => {
  const T = WINTER_KIT_D.tears
  const r = Math.min(radiusOf(a, T.r), 8 + a.grow * T.grow)
  const k = clamp01(a.age / a.ttl)
  const fade = fadeOut(a, 0.25)
  const y = a.y + 6
  ctx.globalAlpha = fade * 0.26 * (1 - k)
  blitEllipse(ctx, Math.round(r), Math.round(r * SQUASH), '#b8e8ff', a.x, y)
  // The sob spreading: a deep edge ahead of a white crest, so it reads on grass and on snow.
  ctx.globalAlpha = fade * 0.8
  dashedRing(ctx, a.x, y, r + 1, a.id + 4, ['#2870c8', '#58b8f8'], 1, SQUASH)
  ctx.globalAlpha = fade
  dashedRing(ctx, a.x, y, r, a.id + Math.floor(t * 14), ['#ffffff', '#e0f6ff'], 1, SQUASH)
  ctx.globalAlpha = fade * 0.7
  dashedRing(ctx, a.x, y, Math.max(1, r - 3), a.id + 2 + Math.floor(t * 14), ['#b8e8ff', '#58b8f8'], 0.6, SQUASH)
  ctx.globalAlpha = fade
  // The fountains: drops leaving the eyes one after another, up and out to each side.
  const drops = detail.lean ? 4 : 8
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < drops; i++) {
      const q = (a.age * 2.6 + i / drops) % 1
      const x = a.x + side * (4 + q * 16)
      const top = a.y - 3 - Math.sin(q * Math.PI) * 12 + q * 10
      if (i % 3 === 0) blitCentered(ctx, WINTER_D_FX.tear(), x, top)
      else blitCentered(ctx, WINTER_D_FX.drop(), x, top)
    }
  }
  // Drops riding the ring.
  if (!detail.lean) {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + a.id
      blitCentered(ctx, WINTER_D_FX.drop(), a.x + Math.cos(ang) * r, y + Math.sin(ang) * r * SQUASH - Math.sin(k * Math.PI) * 5)
    }
  }
  ctx.globalAlpha = 1
}

/* ---------------- The whack out of the tree pose ---------------- */

/** The pose breaks: a ring of force with its leaves torn off, rays out of the middle; fully wound up, impact stars too. */
const drawWhack = (ctx: Ctx, a: Attack) => {
  const P = WINTER_KIT_D.pose
  const full = a.tier >= 1
  const r = Math.min(radiusOf(a, P.r), 10 + a.grow * P.grow)
  const k = clamp01(a.age / a.ttl)
  const fade = fadeOut(a, 0.2)
  const y = a.y + 6
  if (k < 0.28) {
    const q = k / 0.28
    ctx.globalAlpha = 0.85 * (1 - q)
    blitEllipse(ctx, Math.round(10 + q * 16), Math.round(7 + q * 10), '#ffffff', a.x, a.y - 2)
  }
  ctx.globalAlpha = fade * 0.26 * (1 - k)
  blitEllipse(ctx, Math.round(r), Math.round(r * SQUASH), full ? '#fff0a0' : '#d8f0a8', a.x, y)
  ctx.globalAlpha = fade * 0.85
  dashedRing(ctx, a.x, y, r + 1, a.id + 4, ['#5a3a18', '#8a5a28'], 1, SQUASH)
  ctx.globalAlpha = fade
  dashedRing(ctx, a.x, y, r, a.id, ['#ffffff'], 1, SQUASH)
  dashedRing(ctx, a.x, y, Math.max(1, r - 1), a.id + 1, full ? ['#ffe070', '#ffffff'] : ['#a8e870', '#ffffff'], 1, SQUASH)
  ctx.globalAlpha = fade * 0.8
  dashedRing(ctx, a.x, y, Math.max(1, r - 3), a.id + 2, ['#58b838', '#a8e870'], 0.8, SQUASH)
  // Rays shooting out and shrinking.
  ctx.globalAlpha = fade
  ctx.fillStyle = '#ffffff'
  const rays = detail.lean ? 6 : full ? 14 : 10
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * TAU + a.id * 0.7
    const inner = r * (0.3 + 0.6 * k)
    const len = Math.max(1, Math.round(r * 0.4 * (1 - k)))
    for (let s = 0; s < len; s++) ctx.fillRect(Math.round(a.x + Math.cos(ang) * (inner + s)), Math.round(y + Math.sin(ang) * (inner + s) * SQUASH), 1, 1)
  }
  // Leaves torn off its hands, riding the ring and fluttering down.
  const leaves = detail.lean ? 4 : full ? 10 : 7
  for (let i = 0; i < leaves; i++) {
    const ang = (i / leaves) * TAU + a.id + 0.4
    const d = r * (0.5 + 0.6 * k)
    blitRotated(ctx, i % 2 === 0 ? WINTER_D_FX.leafBig() : WINTER_D_FX.leaf(), a.x + Math.cos(ang) * d, y + Math.sin(ang) * d * SQUASH - Math.sin(k * Math.PI) * (9 + (i % 3) * 3), ang + k * 9)
  }
  if (full && !detail.lean) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * TAU + a.id + k
      blitCentered(ctx, WINTER_D_FX.pow(), a.x + Math.cos(ang) * r * 0.75, y + Math.sin(ang) * r * 0.75 * SQUASH - 8 - Math.sin(k * Math.PI) * 6)
    }
  }
  ctx.globalAlpha = 1
}

export const drawWinterDAttack = (ctx: Ctx, a: Attack, t: number) => {
  switch (a.visual) {
    case 'wdRock': return drawLanding(ctx, a)
    case 'wdTears': return drawTears(ctx, a, t)
    case 'wdWhack': return drawWhack(ctx, a)
    default:
  }
}

/** The rocks still in the air (`age < 0`, which `drawAttack` skips): each tumbling through its lob, its shadow growing where it will land. */
export const drawWinterDPending = (ctx: Ctx, g: Game, visible: (x: number, y: number, m?: number) => boolean) => {
  for (const a of g.attacks) {
    if (a.age >= 0 || a.visual !== 'wdRock' || !visible(a.x, a.y, 180)) continue
    const k = clamp01(1 + a.age / Math.max(0.01, a.memo))
    const at = flightAt(a, k)
    if (!detail.lean) blitEllipse(ctx, 2 + Math.round(k * 5), 1 + Math.round(k * 1.5), 'rgba(24,16,8,0.3)', a.x, a.y + 4)
    const rocks = WINTER_D_FX.rocks()
    blitRotated(ctx, rocks[Math.max(0, a.tier) % rocks.length]!, at.x, at.y, k * 7 * (a.x < a.from.x ? -1 : 1))
  }
}

/* ---------------- On the player ---------------- */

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

/** Under Sudowoodo as it holds the pose: the reach of the whack, filling in as it winds up. */
export const drawWinterDGround = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWD
  if (!kit || !treePosed(p)) return
  const charge = poseCharge(kit.posed)
  const full = surpriseFull(kit.posed)
  const r = WINTER_KIT_D.pose.r * p.stats.area
  // The wind-up: a pale pool growing out to the reach.
  ctx.globalAlpha = 0.16 + 0.12 * charge
  blitEllipse(ctx, Math.round(r * (0.25 + 0.75 * charge)), Math.round(r * (0.25 + 0.75 * charge) * SQUASH), full ? '#fff0a0' : '#f4ffd8', p.x, p.y)
  // The reach itself: a dark edge under a bright dashed ring, so it reads on grass, sand and snow alike.
  ctx.globalAlpha = 0.45
  dashedRing(ctx, p.x, p.y + 1, r, Math.floor(t * (full ? 12 : 5)), ['#143a18'], full ? 0.8 : 0.5, SQUASH)
  ctx.globalAlpha = full ? 0.95 : 0.75
  dashedRing(ctx, p.x, p.y, r, Math.floor(t * (full ? 12 : 5)), full ? ['#ffffff', '#ffe070'] : ['#ffffff', '#d8f0a8'], full ? 0.8 : 0.5, SQUASH)
  ctx.globalAlpha = 1
}

/** How many foes near the tree wonder where it went (their "?"), at most. */
const PUZZLED = 6

/** What rides on the line: its meter, and while Sudowoodo holds the pose, the foes around it wondering where it went. */
export const drawWinterDAir = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWD
  if (!kit) return
  const tree = posesAt(p.stage)
  const fill = mimicFill(kit, p.stage)
  const ready = !kit.on && kit.ready <= 0
  const y = Math.round(p.y + 9)
  const blink = Math.floor(t * 10) % 2 === 0
  if (tree) {
    const full = kit.on && surpriseFull(kit.posed)
    drawMeter(ctx, p.x, y, fill, kit.on ? (full && blink ? '#ffffff' : full ? '#ffe070' : '#a8e870') : ready ? '#58b838' : '#607058', ready || kit.on ? WINTER_D_FX.sprig() : WINTER_D_FX.sprigDim())
  } else drawMeter(ctx, p.x, y, fill, ready ? '#58b8f8' : '#708090', ready ? WINTER_D_FX.tearMark() : WINTER_D_FX.tearDim())
  if (!treePosed(p)) return
  // Wound all the way up: a glint over its head, the tell that the whack is at its peak.
  if (surpriseFull(kit.posed)) blitCentered(ctx, WINTER_D_FX.pow(), p.x, p.y - p.radius * 2 - 16 - (Math.floor(t * 6) % 2))
  // In the rain it can't keep still: sweat flying off it.
  if (kit.wet && !detail.lean) {
    for (let i = 0; i < 3; i++) {
      const q = (t * 2.2 + i / 3) % 1
      const side = i % 2 === 0 ? -1 : 1
      blitCentered(ctx, WINTER_D_FX.drop(), p.x + side * (6 + q * 8), p.y - 22 - Math.sin(q * Math.PI) * 6 + q * 8)
    }
  }
  if (detail.lean) return
  // The foes closest by lost it: a "?" bobbing over each.
  const far = WINTER_KIT_D.pose.r * p.stats.area + 40
  const reach = far * far
  let shown = 0
  for (const e of g.enemies) {
    if (e.dying >= 0 || e.boss || e.behavior.kind !== 'chase') continue
    const dx = e.x - p.x
    const dy = e.y - p.y
    if (dx * dx + dy * dy > reach) continue
    blitCentered(ctx, WINTER_D_FX.what(), e.x, e.y - e.radius * 2 - 8 - Math.round(Math.sin(t * 5 + e.id) * 1.5))
    if (++shown >= PUZZLED) break
  }
}
