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

/** Where each of the 8 sheet rows faces (`Dir8`): down, down-right, right, up-right, up, up-left, left, down-left. */
const FACING = [[0, 1], [0.7, 0.7], [1, 0], [0.7, -0.7], [0, -1], [-0.7, -0.7], [-1, 0], [-0.7, 0.7]] as const

/** Where the sack sits on Iron Bundle's back, and which way it points (away from where it faces). */
const sackOf = (p: Player) => {
  const [fx, fy] = FACING[p.dir]
  return { x: p.x - fx * 9, y: p.y - 9 - fy * 5, bx: -fx, by: -fy }
}

/**
 * One pulse of the jet: a head of water swelling as it flies, a tail tapering back the way it came (never past
 * where it left), foam breaking at its front and drops shed to the sides. Supercooled, it is ice: chips and
 * crystals tumble off it.
 */
const drawJet = (ctx: Ctx, a: Attack, t: number) => {
  const m = a.motion
  if (m.kind !== 'linear') return
  const speed = Math.hypot(m.vx, m.vy) || 1
  const ux = m.vx / speed
  const uy = m.vy / speed
  const r = radiusOf(a, 6)
  const iced = a.tier === 1
  const C = iced ? FROST : WATER
  const fade = fadeOut(a, 0.14)
  const gone = Math.hypot(a.x - a.from.x, a.y - a.from.y)
  const tail = Math.min(gone, r * 2.8)
  // The tail, thin where it left and wide at the head.
  const links = detail.lean ? 3 : 5
  for (let i = 0; i < links; i++) {
    const q = i / links
    ctx.globalAlpha = fade * (0.3 + 0.45 * q)
    const br = Math.max(1, Math.round(r * (0.3 + 0.6 * q)))
    blitEllipse(ctx, br, Math.max(1, Math.round(br * 0.85)), C[q < 0.5 ? 0 : 1], a.x - ux * tail * (1 - q), a.y - uy * tail * (1 - q))
  }
  // The head: deep water, its lit body, and the foam at the front.
  const hr = Math.max(2, Math.round(r))
  ctx.globalAlpha = fade * 0.8
  blitEllipse(ctx, hr, Math.max(2, Math.round(hr * 0.85)), C[1], a.x, a.y)
  ctx.globalAlpha = fade * 0.9
  blitEllipse(ctx, Math.max(1, Math.round(r * 0.68)), Math.max(1, Math.round(r * 0.58)), C[2], a.x + ux * r * 0.18, a.y + uy * r * 0.18)
  ctx.globalAlpha = fade
  blitEllipse(ctx, Math.max(1, Math.round(r * 0.36)), Math.max(1, Math.round(r * 0.3)), C[3], a.x + ux * r * 0.45, a.y + uy * r * 0.45)
  // Foam breaking along the leading edge.
  const beat = Math.floor(t * 18)
  const foam = detail.lean ? 4 : 8
  ctx.fillStyle = C[4]
  for (let i = 0; i < foam; i++) {
    const off = (hash2(a.id, i, beat) - 0.5) * 2.2
    const d = r * (0.75 + 0.3 * hash2(a.id, i, 11))
    const cos = Math.cos(off)
    const sin = Math.sin(off)
    const s = i % 3 === 0 ? 2 : 1
    ctx.fillRect(Math.round(a.x + (ux * cos - uy * sin) * d), Math.round(a.y + (uy * cos + ux * sin) * d), s, 1)
  }
  if (!detail.lean) {
    // Drops shed to both sides, falling behind the head.
    const k = clamp01(a.age / a.ttl)
    for (let i = 0; i < 5; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const back = r * (0.4 + 1.6 * hash2(a.id, i, 23)) * (0.4 + k)
      const out = (r + 2 + 5 * hash2(a.id, i, 29) * k) * side
      ctx.fillStyle = i % 2 === 0 ? C[3] : C[2]
      ctx.fillRect(Math.round(a.x - ux * back - uy * out), Math.round(a.y - uy * back + ux * out), 1, 1)
    }
    if (iced) {
      // Supercooled: chips of ice tumble off the stream, a crystal riding its head.
      for (let i = 0; i < 3; i++) {
        const side = i % 2 === 0 ? 1 : -1
        const back = r * (0.2 + 1.4 * hash2(a.id, i, 43))
        const out = (r * 0.9 + 3) * side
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
    ctx.globalAlpha = 1 - q
    blitEllipse(ctx, Math.max(1, Math.round((hot ? 8 : 6) * (1 - q * 0.6))), Math.max(1, Math.round((hot ? 6 : 5) * (1 - q * 0.6))), hot ? '#fff8c0' : '#ffffff', mx, my)
    ctx.globalAlpha = (1 - q) * 0.9
    dashedRing(ctx, mx, my, 4 + q * (hot ? 13 : 10), a.id, hot ? ['#ffffff', '#f8e060', '#b8f0ff'] : ['#ffffff', '#70c8f8'], 0.8, 0.8)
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

/** The ignition: a shock of cold light rolling out over the ground, rays, and the Drive's motes thrown out with it. */
const drawIgnite = (ctx: Ctx, a: Attack, t: number) => {
  const r = radiusOf(a, 40)
  const k = clamp01(a.age / a.ttl)
  const fade = fadeOut(a, 0.2)
  ctx.globalAlpha = fade * 0.3 * (1 - k)
  blitEllipse(ctx, Math.round(r), Math.round(r * 0.62), '#b8f0ff', a.x, a.y + 4)
  ctx.globalAlpha = fade
  dashedRing(ctx, a.x, a.y + 4, r, a.id + Math.floor(t * 20), ['#ffffff', '#b8f0ff', '#58c8f8'], 0.9, 0.62)
  ctx.globalAlpha = fade * 0.7
  dashedRing(ctx, a.x, a.y + 4, r * 0.72, a.id + 5, ['#58c8f8', '#f8e060'], 0.6, 0.62)
  // Rays shooting out and shrinking.
  ctx.globalAlpha = fade
  ctx.fillStyle = '#ffffff'
  const rays = detail.lean ? 6 : 12
  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * TAU + a.id * 0.7
    const inner = r * (0.35 + 0.6 * k)
    const len = Math.max(1, Math.round(r * 0.35 * (1 - k)))
    for (let s = 0; s < len; s++) ctx.fillRect(Math.round(a.x + Math.cos(ang) * (inner + s)), Math.round(a.y + 4 + Math.sin(ang) * (inner + s) * 0.62), 1, 1)
  }
  if (!detail.lean) {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + a.id + k * 1.5
      blitCentered(ctx, i % 2 === 0 ? WINTER_C_FX.quark() : WINTER_C_FX.quarkHot(), a.x + Math.cos(ang) * r * 0.9, a.y + 4 + Math.sin(ang) * r * 0.56 - Math.sin(k * Math.PI) * 8)
    }
  }
  ctx.globalAlpha = 1
}

export const drawWinterCAttack = (ctx: Ctx, a: Attack, t: number) => {
  switch (a.visual) {
    case 'wcJet': return drawJet(ctx, a, t)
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

/**
 * The thrusters' exhaust out of the sack: a tongue of white-hot cold tapering into the stat's color, flickering.
 * Drawn under the sprite while Iron Bundle faces us (the sack is behind it then), over it otherwise.
 */
const drawExhaust = (ctx: Ctx, p: Player, t: number) => {
  const kit = p.kitWC
  if (!kit || !quarkOn(kit)) return
  const s = sackOf(p)
  const tint = QUARK_COLORS[kit.stat]
  const beat = Math.floor(t * 24)
  // Sputtering out over its last second.
  const power = Math.min(1, kit.on / 1) * (p.moving ? 1 : 0.75)
  const links = detail.lean ? 4 : 7
  for (let i = 0; i < links; i++) {
    const q = i / (links - 1)
    const wob = (hash2(beat, i, 7) - 0.5) * 2 * q
    const d = 2 + q * (13 + 4 * hash2(beat, 1, 3)) * power
    const br = Math.max(1, Math.round((3.4 - q * 2.6) * (0.7 + 0.3 * power)))
    ctx.globalAlpha = 0.95 - q * 0.5
    blitEllipse(ctx, br, br, q < 0.3 ? '#ffffff' : q < 0.6 ? '#c8f4ff' : tint[1], s.x + s.bx * d - s.by * wob, s.y + s.by * d + s.bx * wob)
  }
  if (!detail.lean) {
    // Sparks shaken loose down the exhaust.
    for (let i = 0; i < 3; i++) {
      const q = (t * 2.2 + i / 3) % 1
      const wob = (hash2(i, Math.floor(t * 2.2 + i / 3), 5) - 0.5) * 8
      ctx.globalAlpha = 1 - q
      ctx.fillStyle = i === 0 ? '#ffffff' : tint[0]
      ctx.fillRect(Math.round(s.x + s.bx * (8 + q * 16) - s.by * wob), Math.round(s.y + s.by * (8 + q * 16) + s.bx * wob), 1, 1)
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
      // The Drive's motes circling the body.
      for (let i = 0; i < 4; i++) {
        const ang = t * 5.5 + (i * TAU) / 4
        blitCentered(ctx, i % 2 === 0 ? WINTER_C_FX.quark() : WINTER_C_FX.quarkHot(), p.x + Math.cos(ang) * (p.radius + 8), p.y - 10 + Math.sin(ang) * (p.radius + 8) * 0.42)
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
    const puffs = hot > 0.6 ? 3 : 2
    for (let i = 0; i < puffs; i++) {
      const q = (t * 0.8 + i / puffs) % 1
      ctx.globalAlpha = (1 - q) * 0.7
      const br = 1 + Math.round(q * 2)
      blitEllipse(ctx, br, br, i % 2 === 0 ? '#e8f0f8' : '#b0c0d0', s.x + Math.sin(t * 2 + i * 2) * 3, s.y - 4 - q * 14)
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
