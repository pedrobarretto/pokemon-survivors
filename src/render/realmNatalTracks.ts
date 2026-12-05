import { hash2 } from '../engine/rng'
import { detail } from './quality'

/**
 * Footprints in the Poké Realm's snow (Natal 2026): whoever walks outdoors
 * leaves a trail of prints behind, left foot then right, that the falling
 * snow fills in again; deeper as the days go, with a puff of snow kicked up
 * at each step once the snow lies deep. A ring of prints in typed arrays (no
 * allocation per frame, the oldest overwritten), each a few pixels: a frame
 * draws only the ones in view. Where a print may land is the caller's to say
 * (`render/realmNatalSnowMask.ts`: thick snow only).
 */

type Ctx = CanvasRenderingContext2D

export const TRACKS = {
  /** Prints kept at most; a lean frame draws only the newest half. */
  cap: 900,
  /** Px walked between one foot's print and the other's. */
  stride: 4.5,
  /** How long a print lasts under a fine snow (s); a heavy one fills it sooner, a clear sky keeps it longer. */
  life: 22,
  /** The snow's depth (0 to 1) from which a step kicks up a puff, and how long the puff flies (s). */
  puffFrom: 0.5,
  puff: 0.42,
} as const

/** A print's size by the walker's body: small feet leave dots, big ones a wide print. */
export type Paw = 0 | 1 | 2

export type Tracks = {
  x: Int16Array
  y: Int16Array
  at: Float32Array
  /** Bits 0-1 the paw, bit 2 a deep print (the snow lay deep when it was made). */
  kind: Uint8Array
  /** Where the next print is written, and how many were ever written. */
  next: number
  made: number
}

export const createTracks = (): Tracks => ({ x: new Int16Array(TRACKS.cap), y: new Int16Array(TRACKS.cap), at: new Float32Array(TRACKS.cap), kind: new Uint8Array(TRACKS.cap), next: 0, made: 0 })

export const clearTracks = (t: Tracks) => {
  t.next = t.made = 0
}

/** Prints alive in the ring (at most its cap). */
export const tracksHeld = (t: Tracks) => Math.min(t.made, TRACKS.cap)

/** One walker's gait: where its last print fell and which foot comes next. */
export type Gait = { x: number; y: number; left: boolean }

/**
 * A walker at (`x`, `y`) on its way: once it has walked a stride since its
 * last print, the next foot's print lands beside its path (`lands` says
 * whether the ground there takes one) and `true` comes back. `gait` is the
 * walker's own, kept by the caller.
 */
export const stepTracks = (t: Tracks, gait: Gait, x: number, y: number, paw: Paw, deep: boolean, now: number, lands: (x: number, y: number) => boolean) => {
  const dx = x - gait.x
  const dy = y - gait.y
  const far = Math.hypot(dx, dy)
  if (far < TRACKS.stride) return false
  // A jump (a door, a seat): no trail across it.
  if (far > TRACKS.stride * 4) {
    gait.x = x
    gait.y = y
    return false
  }
  gait.x = x
  gait.y = y
  gait.left = !gait.left
  // Beside the path: the left foot to the walker's left.
  const side = (gait.left ? -1 : 1) * (paw + 1)
  const px = Math.round(x + (dy / far) * side)
  const py = Math.round(y - (dx / far) * side * 0.6)
  if (!lands(px, py)) return false
  const i = t.next
  t.x[i] = px
  t.y[i] = py
  t.at[i] = now
  t.kind[i] = paw | (deep ? 4 : 0)
  t.next = (i + 1) % TRACKS.cap
  t.made++
  return true
}

/** A print's hollow, shade by shade as it fills in, the lit lip under a deep one and the puff a step kicks up. */
const SHADE = ['#9fb3d4', '#b7c7e0', '#ccd8ea', '#dde6f2'] as const
const LIP = '#ffffff'
const PUFF = '#ffffff'

/**
 * Draws the prints in view, under everyone. `fill` is how fast the sky fills
 * them (1 a fine snow; `life / fill` seconds each).
 */
export const drawTracks = (ctx: Ctx, t: Tracks, camX: number, camY: number, w: number, h: number, now: number, fill: number) => {
  const held = tracksHeld(t)
  if (held === 0) return
  const life = TRACKS.life / fill
  const count = detail.lean ? Math.min(held, TRACKS.cap >> 1) : held
  // One pass per shade, so the fill style changes four times a frame, not per print.
  for (let shade = 0; shade < SHADE.length; shade++) {
    ctx.fillStyle = SHADE[shade]!
    for (let n = 1; n <= count; n++) {
      const i = (t.next - n + TRACKS.cap) % TRACKS.cap
      const age = (now - t.at[i]!) / life
      if (age >= 1) break
      const x = t.x[i]! - camX
      const y = t.y[i]! - camY
      if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue
      const kind = t.kind[i]!
      const paw = kind & 3
      const deep = (kind & 4) !== 0
      // Fresh, a deep print's top row is its darkest; it shallows shade by shade over the last half of its life.
      const worn = age < 0.45 ? 0 : age < 0.65 ? 1 : age < 0.85 ? 2 : 3
      const top = Math.min(3, worn + (deep ? 0 : 1))
      const low = Math.min(3, top + 1)
      const wide = paw === 2 ? 3 : 2
      if (shade === top) ctx.fillRect(x - (wide >> 1), y - 1, wide, 1)
      if (shade === low && paw !== 0 && worn < 3) ctx.fillRect(x - (wide >> 1), y, wide, 1)
    }
  }
  // The lip of light under a fresh deep print, and the snow each step kicks up.
  ctx.fillStyle = LIP
  for (let n = 1; n <= count; n++) {
    const i = (t.next - n + TRACKS.cap) % TRACKS.cap
    const since = now - t.at[i]!
    if (since >= life * 0.45) break
    const kind = t.kind[i]!
    if (!(kind & 4)) continue
    const x = t.x[i]! - camX
    const y = t.y[i]! - camY
    if (x < -8 || y < -8 || x > w + 8 || y > h + 8) continue
    const paw = kind & 3
    const wide = paw === 2 ? 3 : 2
    ctx.fillRect(x - (wide >> 1), y + (paw === 0 ? 0 : 1), wide, 1)
  }
  if (detail.lean) return
  ctx.fillStyle = PUFF
  for (let n = 1; n <= count; n++) {
    const i = (t.next - n + TRACKS.cap) % TRACKS.cap
    const since = now - t.at[i]!
    if (since >= TRACKS.puff) break
    if (!(t.kind[i]! & 4)) continue
    const k = since / TRACKS.puff
    const x = t.x[i]! - camX
    const y = t.y[i]! - camY
    // Three specks thrown up and out, falling back as they go.
    for (let s = 0; s < 3; s++) {
      if (k > 0.55 + s * 0.15) continue
      const out = (hash2(i, s, 311) - 0.5) * 9 * k
      const up = Math.sin(k * Math.PI) * (3 + hash2(i, s, 312) * 3)
      ctx.fillRect(Math.round(x + out), Math.round(y - 1 - up), 1, 1)
    }
  }
}
