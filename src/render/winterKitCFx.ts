import { blitCentered, blitEllipse, blitRotated } from '../engine/pixelart'
import { TAU } from '../engine/math'
import { hash2 } from '../engine/rng'
import { localPlayer } from '../game/players'
import type { Attack, Game, Player } from '../game/types'
import { quarkFill, quarkOn, WINTER_KIT_C } from '../game/winterKitCRules'
import { detail } from './quality'
import { dashedRing } from './strokes'
import { QUARK_COLORS, WINTER_C_FX } from './winterKitCArt'

/**
 * How Natal 2026's Iron Bundle looks (`game/winterKitCMoves.ts`,
 * `game/winterKitCSystem.ts`): Chilling Water's jet and the kick that sends
 * it skating, the Quark Drive's ignition, and what rides on the player (the
 * sack's meter, the thrusters while they burn, the steam while it vents).
 * Presentation only; whole pixels.
 */

type Ctx = CanvasRenderingContext2D

const clamp01 = (k: number) => Math.max(0, Math.min(1, k))

const fadeOut = (a: Attack, window: number) => clamp01((a.ttl - a.age) / window)

const radiusOf = (a: Attack, fallback: number) => (a.shape.kind === 'circle' ? a.shape.r : fallback)

/** The jet's water, deep to foam, and the supercooled one's ice. */
const WATER = ['#1c58b0', '#3890e0', '#70c8f8', '#c8f0ff', '#ffffff'] as const
const FROST = ['#5088c8', '#90c8f0', '#c8ecff', '#eefaff', '#ffffff'] as const

/** How flat a ring on the ground is drawn. */
const SQUASH = 0.62

/** Where each of the 8 sheet rows faces (`Dir8`): down, down-right, right, up-right, up, up-left, left, down-left. */
const FACING = [[0, 1], [0.7, 0.7], [1, 0], [0.7, -0.7], [0, -1], [-0.7, -0.7], [-1, 0], [-0.7, 0.7]] as const

/** Where the sack sits on Iron Bundle's back, and which way it points (away from where it faces). */
const sackOf = (p: Player) => {
  const [fx, fy] = FACING[p.dir]
  return { x: p.x - fx * 9, y: p.y - 9 - fy * 5, bx: -fx, by: -fy }
}

/**
 * One pulse of the jet: a ribbon of water from where it left the sack to its head, thin at the mouth and wide
 * where it breaks (the pulses fan out, so together they are one stream), a lit core down its middle, glints
 * running along it, foam at the front. Late in its flight the ribbon lets go of the sack and follows the head.
 * Supercooled, it is ice: chips tumble off it and a crystal rides its head.
 */
const drawJet = (ctx: Ctx, a: Attack, t: number, g: Game) => {
  const m = a.motion
  if (m.kind !== 'linear') return
  const speed = Math.hypot(m.vx, m.vy) || 1
  const ux = m.vx / speed
  const uy = m.vy / speed
  const r = radiusOf(a, 6)
  const iced = a.tier === 1
  const C = iced ? FROST : WATER
  const fade = fadeOut(a, 0.12)
  const k = clamp01(a.age / a.ttl)
  // The ribbon's tail: at the sack's mouth (wherever the kick has carried it by now), then catching up with the head.
  const loose = clamp01((k - 0.4) / 0.6)
  const owner = g.players.find((q) => q.slot === a.owner)
  const mouth = owner ? sackOf(owner) : null
  const fx = mouth ? mouth.x + mouth.bx * 4 : a.from.x
  const fy = mouth ? mouth.y + mouth.by * 3 : a.from.y
  const sx = fx + (a.x - fx) * loose
  const sy = fy + (a.y - fy) * loose
  const len = Math.hypot(a.x - sx, a.y - sy)
  const tx = len > 0 ? (a.x - sx) / len : ux
  const ty = len > 0 ? (a.y - sy) / len : uy
  // Drawing lean: links further apart, a little wider at the mouth so they still touch.
  const gap = detail.lean ? 4 : 2.5
  const thin = detail.lean ? 2.6 : 2
  const widthAt = (q: number) => thin + (r - thin) * q * q
  // Three coats: the deep rim, the water, the lit core.
  const coats = [[1.2, C[0], 0.85], [0, C[1], 0.9], [-0.55, C[3], 0.95]] as const
  for (const [grow, color, alpha] of coats) {
    ctx.globalAlpha = fade * alpha
    for (let d = 0; d <= len; d += gap) {
      const base = widthAt(len > 0 ? d / len : 1)
      const w = Math.max(1, Math.round(grow < 0 ? base * (1 + grow) : base + grow))
      blitEllipse(ctx, w, w, color, sx + tx * d, sy + ty * d)
    }
  }
  // Glints racing down the stream.
  ctx.globalAlpha = fade
  ctx.fillStyle = C[4]
  const glints = detail.lean ? 2 : 4
  for (let i = 0; i < glints; i++) {
    const q = (t * 4 + i / glints + hash2(a.id, i, 13)) % 1
    const side = (hash2(a.id, i, 17) - 0.5) * widthAt(q) * 0.9
    const gx = sx + tx * len * q - ty * side
    const gy = sy + ty * len * q + tx * side
    ctx.fillRect(Math.round(gx), Math.round(gy), Math.abs(ux) > Math.abs(uy) ? 3 : 1, Math.abs(ux) > Math.abs(uy) ? 1 : 3)
  }
  // The head: the lit body and the foam breaking at the front.
  ctx.globalAlpha = fade * 0.95
  blitEllipse(ctx, Math.max(1, Math.round(r * 0.5)), Math.max(1, Math.round(r * 0.45)), C[3], a.x + ux * r * 0.3, a.y + uy * r * 0.3)
  const beat = Math.floor(t * 18)
  const foam = detail.lean ? 5 : 10
  ctx.globalAlpha = fade
  for (let i = 0; i < foam; i++) {
    const off = (hash2(a.id, i, beat) - 0.5) * 2.4
    const d = r * (0.7 + 0.45 * hash2(a.id, i, 11))
    const cos = Math.cos(off)
    const sin = Math.sin(off)
    const s = i % 3 === 0 ? 2 : 1
    ctx.fillStyle = i % 4 === 3 ? C[3] : C[4]
    ctx.fillRect(Math.round(a.x + (ux * cos - uy * sin) * d), Math.round(a.y + (uy * cos + ux * sin) * d), s, s)
  }
  if (!detail.lean) {
    // Drops shed to both sides, falling behind the head.
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const back = r * (0.4 + 1.8 * hash2(a.id, i, 23)) * (0.4 + k)
      const out = (r + 1 + 6 * hash2(a.id, i, 29) * k) * side
      ctx.fillStyle = i % 2 === 0 ? C[4] : C[2]
      ctx.fillRect(Math.round(a.x - ux * back - uy * out), Math.round(a.y - uy * back + ux * out), 1, 1)
    }
    if (iced) {
      // Supercooled: chips of ice tumble off the stream, a crystal riding its head.
      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0 ? 1 : -1
        const back = len * hash2(a.id, i, 43)
        const out = (widthAt(1 - back / Math.max(1, len)) + 3) * side
        blitRotated(ctx, WINTER_C_FX.chip(), a.x - ux * back - uy * out, a.y - uy * back + ux * out, t * 9 + i * 2)
      }
      blitRotated(ctx, WINTER_C_FX.crystal(), a.x + ux * r * 0.2, a.y + uy * r * 0.2, t * 5 + a.id)
    }
  }
  ctx.globalAlpha = 1
}

/**
 * The kick: the sack fires (a flash and a puff at its mouth, spray thrown the way the jet went) and Iron Bundle
 * skates the other way, its feet cutting two bright lines in the ground from where it stood.
 */
const drawKick = (ctx: Ctx, a: Attack) => {
  const m = a.motion
  if (m.kind !== 'lunge') return
  const speed = Math.hypot(m.vx, m.vy) || 1
  const ux = m.vx / speed
  const uy = m.vy / speed
  const k = clamp01(a.age / a.ttl)
  const hot = a.tier === 1
  // The skate marks, from where it stood to where it is, fading as it comes to rest.
  const sx = a.from.x
  const sy = a.from.y + 9
  const ex = a.x
  const ey = a.y + 9
  const len = Math.hypot(ex - sx, ey - sy)
  if (len >= 2) {
    ctx.globalAlpha = (1 - k) * 0.85
    for (const side of [-1, 1] as const) {
      ctx.fillStyle = side < 0 ? '#ffffff' : '#b8e8ff'
      for (let d = 0; d < len; d += 2) {
        const q = d / len
        ctx.fillRect(Math.round(sx + (ex - sx) * q - uy * 3 * side), Math.round(sy + (ey - sy) * q + ux * 2 * side), d % 4 === 0 ? 2 : 1, 1)
      }
    }
  }
  // The sack's mouth, on the side it left from.
  const mx = a.x - ux * 10
  const my = a.y - uy * 8
  if (k < 0.55) {
    const q = k / 0.55
    ctx.globalAlpha = (1 - q) * 0.6
    blitEllipse(ctx, Math.max(1, Math.round((hot ? 11 : 9) * (1 - q * 0.5))), Math.max(1, Math.round((hot ? 9 : 7) * (1 - q * 0.5))), hot ? '#f8e060' : '#70c8f8', mx, my)
    ctx.globalAlpha = 1 - q
    blitEllipse(ctx, Math.max(1, Math.round((hot ? 8 : 6) * (1 - q * 0.6))), Math.max(1, Math.round((hot ? 6 : 5) * (1 - q * 0.6))), '#ffffff', mx, my)
    ctx.globalAlpha = (1 - q) * 0.9
    dashedRing(ctx, mx, my, 5 + q * (hot ? 14 : 11), a.id, hot ? ['#ffffff', '#f8e060', '#b8f0ff'] : ['#ffffff', '#70c8f8'], 0.9, 0.8)
  }
  // Spray blown out behind it.
  const drops = detail.lean ? 5 : 10
  for (let i = 0; i < drops; i++) {
    const off = (hash2(a.id, i, 3) - 0.5) * 1.3
    const d = 6 + k * (14 + 22 * hash2(a.id, i, 5))
    const cos = Math.cos(off)
    const sin = Math.sin(off)
    ctx.globalAlpha = (1 - k) * 0.9
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#c8f0ff' : '#70c8f8'
    const s = i % 4 === 0 ? 2 : 1
    ctx.fillRect(Math.round(mx - (ux * cos - uy * sin) * d), Math.round(my - (uy * cos + ux * sin) * d - Math.sin(k * Math.PI) * 3), s, s)
  }
  ctx.globalAlpha = 1
}

/**
 * The ignition: a flash at the sack, then a band of cold light rolling out over the ground with shards of ice on
 * its crest, rays, and the Drive's sparks thrown out with it.
 */
const drawIgnite = (ctx: Ctx, a: Attack, t: number) => {
  // The ring stops where its hits did (the hitbox keeps growing while it fades).
  const r = Math.min(radiusOf(a, 40), 8 + a.grow * WINTER_KIT_C.quark.blast.grow)
  const k = clamp01(a.age / a.ttl)
  const fade = fadeOut(a, 0.22)
  const y = a.y + 4
  if (k < 0.3) {
    // The flash.
    const q = k / 0.3
    ctx.globalAlpha = 0.85 * (1 - q)
    blitEllipse(ctx, Math.round(10 + q * 14), Math.round(7 + q * 9), '#ffffff', a.x, a.y - 2)
  }
  ctx.globalAlpha = fade * 0.32 * (1 - k)
  blitEllipse(ctx, Math.round(r), Math.round(r * SQUASH), '#b8f0ff', a.x, y)
  // The band: rings close together, white on the crest, a deep edge ahead of it so it reads on snow too.
  ctx.globalAlpha = fade * 0.85
  dashedRing(ctx, a.x, y, r + 1, a.id + 4, ['#2060c0', '#3890e0'], 1, SQUASH)
  ctx.globalAlpha = fade
  dashedRing(ctx, a.x, y, r, a.id, ['#ffffff'], 1, SQUASH)
  dashedRing(ctx, a.x, y, Math.max(1, r - 1), a.id + 1, ['#ffffff', '#b8f0ff'], 1, SQUASH)
  ctx.globalAlpha = fade * 0.9
  dashedRing(ctx, a.x, y, Math.max(1, r - 2), a.id + 2, ['#70d0f8', '#b8f0ff'], 1, SQUASH)
  ctx.globalAlpha = fade * 0.75
  dashedRing(ctx, a.x, y, Math.max(1, r - 4), a.id + 3, ['#3890e0', '#70d0f8'], 0.8, SQUASH)
  dashedRing(ctx, a.x, y, r * 0.66, a.id + Math.floor(t * 20), ['#f8e060', '#ffffff'], 0.45, SQUASH)
  // Rays shooting out and shrinking.
  ctx.globalAlpha = fade
  ctx.fillStyle = '#ffffff'
  const rays = detail.lean ? 6 : 12
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * TAU + a.id * 0.7
    const inner = r * (0.3 + 0.6 * k)
    const len = Math.max(1, Math.round(r * 0.4 * (1 - k)))
    for (let s = 0; s < len; s++) ctx.fillRect(Math.round(a.x + Math.cos(ang) * (inner + s)), Math.round(y + Math.sin(ang) * (inner + s) * SQUASH), 1, 1)
  }
  // Shards of ice riding the crest, and the Drive's sparks leaping off it.
  const shards = detail.lean ? 4 : 8
  for (let i = 0; i < shards; i++) {
    const ang = (i / shards) * TAU + a.id + 0.4
    blitRotated(ctx, WINTER_C_FX.crystal(), a.x + Math.cos(ang) * r, y + Math.sin(ang) * r * SQUASH - Math.sin(k * Math.PI) * 6, ang + k * 6)
  }
  if (!detail.lean) {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + a.id + k * 1.5
      blitCentered(ctx, i % 2 === 0 ? WINTER_C_FX.quark() : WINTER_C_FX.quarkHot(), a.x + Math.cos(ang) * r * 0.8, y + Math.sin(ang) * r * 0.8 * SQUASH - Math.sin(k * Math.PI) * 12)
    }
  }
  ctx.globalAlpha = 1
}

export const drawWinterCAttack = (ctx: Ctx, a: Attack, t: number, g: Game) => {
  switch (a.visual) {
    case 'wcJet': return drawJet(ctx, a, t, g)
    case 'wcKick': return drawKick(ctx, a)
    case 'wcIgnite': return drawIgnite(ctx, a, t)
    default:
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
  return lx + w
}

/** The exhaust's flame, white-hot at the sack to deep blue at its tip: cold fire, whatever stat it feeds. */
const FLAME = ['#ffffff', '#ffffff', '#c8f4ff', '#70d0f8', '#3890e0', '#2060c0'] as const

/**
 * The thrusters' exhaust out of the sack: a tongue of cold fire tapering to its tip, licking and sputtering,
 * sparks in the stat's color shaken loose down it. Drawn under the sprite while Iron Bundle faces us (the sack
 * is behind it then), over it otherwise.
 */
const drawExhaust = (ctx: Ctx, p: Player, t: number) => {
  const kit = p.kitWC
  if (!kit || !quarkOn(kit)) return
  const s = sackOf(p)
  const tint = QUARK_COLORS[kit.stat]
  const beat = Math.floor(t * 24)
  // Longer on the move; sputtering out over its last second.
  const power = Math.min(1, kit.on) * (p.moving ? 1 : 0.7)
  const long = (16 + 5 * hash2(beat, 1, 3)) * power
  const links = FLAME.length
  // The blue around the flame first, then its heart over it, tip to mouth.
  for (const halo of [true, false]) {
    for (let i = links - 1; i >= 0; i--) {
      const q = i / (links - 1)
      const wob = (hash2(beat, i, 7) - 0.5) * 3 * q
      const d = 5 + q * long
      const br = Math.max(1, Math.round(3 - q * 2.3)) + (halo ? 1 : 0)
      ctx.globalAlpha = halo ? 0.9 - q * 0.3 : 1
      blitEllipse(ctx, br, br, halo ? FLAME[Math.min(links - 1, i + 3)]! : FLAME[i]!, s.x + s.bx * d - s.by * wob, s.y + s.by * d + s.bx * wob)
    }
  }
  if (!detail.lean) {
    for (let i = 0; i < 4; i++) {
      const q = (t * 2.4 + i / 4) % 1
      const wob = (hash2(i, Math.floor(t * 2.4 + i / 4), 5) - 0.5) * 9
      ctx.globalAlpha = 1 - q
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : tint[0]
      const size = i % 2 === 0 ? 1 : 2
      ctx.fillRect(Math.round(s.x + s.bx * (10 + q * 20) - s.by * wob), Math.round(s.y + s.by * (10 + q * 20) + s.bx * wob), size, size)
    }
  }
  ctx.globalAlpha = 1
}

/** Whether the sack is behind the sprite as drawn (Iron Bundle faces down the screen), so what leaves it goes under. */
const sackBehind = (p: Player) => FACING[p.dir][1] > 0

/** What lies under Iron Bundle: the thrusters' light on the ground, and their exhaust while the sack is behind it. */
export const drawWinterCGround = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWC
  if (!kit || !quarkOn(kit)) return
  const tint = QUARK_COLORS[kit.stat]
  ctx.globalAlpha = 0.2 + 0.08 * Math.sin(t * 9)
  blitEllipse(ctx, p.radius + 5, Math.round((p.radius + 5) * 0.5), tint[1], p.x, p.y + 1)
  ctx.globalAlpha = 0.5
  dashedRing(ctx, p.x, p.y + 1, p.radius + 6, Math.floor(t * 12), ['#ffffff', tint[0]], 0.45, 0.5)
  ctx.globalAlpha = 1
  if (sackBehind(p)) drawExhaust(ctx, p, t)
}

/** What rides on Iron Bundle: the sack's meter, the Drive's motes and the stat it raised, the exhaust, the vent's steam. */
export const drawWinterCAir = (ctx: Ctx, g: Game, t: number) => {
  const p = localPlayer(g)
  const kit = p.kitWC
  if (!kit) return
  const Q = WINTER_KIT_C.quark
  const y = Math.round(p.y + 9)
  const fill = quarkFill(kit, p.level)
  const blink = Math.floor(t * 10) % 2 === 0
  if (quarkOn(kit)) {
    const tint = QUARK_COLORS[kit.stat]
    if (!sackBehind(p)) drawExhaust(ctx, p, t)
    // Running out, the meter blinks.
    const end = drawMeter(ctx, p.x, y, fill, kit.on < 1.5 && blink ? '#ffffff' : tint[0], WINTER_C_FX.sackHot())
    blitCentered(ctx, WINTER_C_FX.stats()[kit.stat], end + 6, y + 1)
    if (!detail.lean) {
      // The Drive's sparks circling the body.
      for (let i = 0; i < 3; i++) {
        const ang = t * 5.5 + (i * TAU) / 3
        blitCentered(ctx, i === 0 ? WINTER_C_FX.quarkHot() : WINTER_C_FX.quark(), p.x + Math.cos(ang) * (p.radius + 9), p.y - 10 + Math.sin(ang) * (p.radius + 9) * 0.42)
      }
    }
    // As it ignites, the stat it raised climbs over its head under an arrow.
    const since = kit.span - kit.on
    if (since < 1.3) {
      const rise = Math.round(Math.min(1, since / 0.35) * 10)
      const top = p.y - p.radius * 2 - 14 - rise
      ctx.globalAlpha = since < 1 ? 1 : (1.3 - since) / 0.3
      blitCentered(ctx, WINTER_C_FX.stats()[kit.stat], p.x, top)
      blitCentered(ctx, WINTER_C_FX.up(), p.x, top - 7 - (Math.floor(t * 8) % 2))
      ctx.globalAlpha = 1
    }
    return
  }
  if (kit.down > 0) {
    // Venting: a dull meter creeping back, and steam off the sack.
    drawMeter(ctx, p.x, y, fill, '#7088a0', WINTER_C_FX.sackCold())
    if (detail.lean) return
    const s = sackOf(p)
    const hot = kit.down / Q.cooldown
    const puffs = hot > 0.6 ? 4 : 2
    for (let i = 0; i < puffs; i++) {
      const q = (t * 0.9 + i / puffs) % 1
      const br = 2 + Math.round(q * 2)
      const px = s.x + s.bx * 3 + Math.sin(t * 2 + i * 2) * 3
      const py = s.y + s.by * 2 - 3 - q * 18
      // A shade under each puff, so the steam shows on snow.
      ctx.globalAlpha = (1 - q) * 0.45
      blitEllipse(ctx, br + 1, br + 1, '#587898', px, py + 1)
      ctx.globalAlpha = (1 - q) * 0.9
      blitEllipse(ctx, br, br, i % 2 === 0 ? '#ffffff' : '#c8d8e8', px, py)
    }
    ctx.globalAlpha = 1
    return
  }
  // Charging: nearly full, the meter blinks and the sack crackles.
  const near = fill > 0.85
  drawMeter(ctx, p.x, y, fill, near && blink ? '#ffffff' : '#58c8f8', WINTER_C_FX.sack())
  if (detail.lean || !near) return
  const s = sackOf(p)
  for (let i = 0; i < 3; i++) {
    const ang = hash2(Math.floor(t * 14), i, 9) * TAU
    ctx.fillStyle = i === 0 ? '#f8e060' : '#ffffff'
    ctx.fillRect(Math.round(s.x + Math.cos(ang) * 5), Math.round(s.y + Math.sin(ang) * 4), 1, 1)
  }
}
