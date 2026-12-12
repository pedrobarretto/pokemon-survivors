import type { Shape, TownRoomId } from '../data/realmMap'
import { context2d, readPixels } from '../engine/pixelart'
import { groundMap } from './realmArt'
import { winterLayer } from './realmNatalGround'

/**
 * Where the snow lies thick enough in a town room to take a footprint or to
 * sparkle, read from the snow as it's baked (`render/realmNatalGround.ts`)
 * and from what the ground is made of (`render/realmArt.ts`): the white
 * field on the grass and the sand, and the drifts on the paving. Never the
 * swept paving or the roads under their dusting, the boardwalk, the water or
 * its ice (the pier's rink is its own front's), nor indoors. Worked out once
 * per room and depth.
 */

export type SnowMask = { w: number; h: number; on: Uint8Array }

const masks = new Map<TownRoomId, { depth: number; mask: SnowMask | null }>()

/**
 * Ground a room's own front covers with something of its own (a rug, a
 * rink's apron): no footprint lands there. A front adds its room's shapes
 * here, world px; nothing does yet.
 */
export const TRACKLESS: Partial<Record<TownRoomId, readonly Shape[]>> = {}

const inside = (s: Shape, x: number, y: number) =>
  s.kind === 'rect' ? x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h : ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1

/** The room's mask at the depth its snow is baked at now; null until the snow's first frame, and indoors. */
export const snowMask = (room: TownRoomId): SnowMask | null => {
  const layer = winterLayer(room)
  if (!layer?.canvas) return null
  const held = masks.get(room)
  if (held?.depth === layer.depth) return held.mask
  const { w, h, mat, kinds: K } = groundMap(room)
  const px = readPixels(context2d(layer.canvas), 0, 0, w, h)?.data
  let mask: SnowMask | null = null
  if (px) {
    const white = new Uint8Array(w * h)
    for (let i = 0; i < w * h; i++) white[i] = px[i * 4 + 3]! > 200 && (mat[i] === K.grass || mat[i] === K.sand || mat[i] === K.paving) ? 1 : 0
    // Thick snow: white all round, so a lone flake on the stones or the edge of a drift takes no print.
    const on = new Uint8Array(w * h)
    const bare = TRACKLESS[room] ?? []
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        if (!white[i]) continue
        const round = white[i - 1]! + white[i + 1]! + white[i - w]! + white[i + w]! + white[i - w - 1]! + white[i - w + 1]! + white[i + w - 1]! + white[i + w + 1]!
        if (round >= 7 && !bare.some((s) => inside(s, x, y))) on[i] = 1
      }
    }
    mask = { w, h, on }
  }
  masks.set(room, { depth: layer.depth, mask })
  return mask
}

/** Whether thick snow lies at a spot of a mask (world px). */
export const snowAt = (mask: SnowMask, x: number, y: number) => {
  const ix = Math.round(x)
  const iy = Math.round(y)
  return ix >= 0 && iy >= 0 && ix < mask.w && iy < mask.h && mask.on[iy * mask.w + ix] === 1
}
