import { fitSprites, loadSpecies, drawPokemon, sprites } from './sprites'

/**
 * A plush, for the claw machine and the secret bases: the species' Idle
 * sprite with a stitched outline and a sewn-on tag. Placeholder art until the
 * final plushes are drawn; whatever replaces it only has to fill this canvas.
 */

const made = new Map<string, HTMLCanvasElement>()

/** Room to draw a sprite in before it's cropped, and the feet's height in it. */
const ROOM = { w: 96, h: 96, feet: 88 } as const

/** How a plush is sewn the year round: its tag, no hat. */
const PLAIN = { holly: false, hat: false } as const

/** A Santa hat, its fur band on the last rows: 1 its outline, 2 red, 3 its light, 4 the fur. */
const HAT = ['.....11..', '...11221.', '..1223214', '.12222144', '144444441', '144444441', '.1111111.']
const HAT_INK: Record<string, string> = { 1: '#6a1420', 2: '#d83a3a', 3: '#f27a6a', 4: '#ffffff' }

const STITCH = { thread: [248, 236, 208], shade: [106, 74, 56] } as const

/** Whether a pixel of the sheet's data is drawn. */
const inked = (d: Uint8ClampedArray, x: number, y: number) => x >= 0 && y >= 0 && x < ROOM.w && y < ROOM.h && d[(y * ROOM.w + x) * 4 + 3]! > 40

/**
 * The plush of species `dex` at most `max` px wide, its feet on the canvas's
 * bottom row; null until the sprite is in (it loads on the first ask).
 */
export const plushArt = (dex: number, max: number, dress: { holly: boolean; hat: boolean } = PLAIN): HTMLCanvasElement | null => {
  const key = `${dex}:${max}:${dress.holly ? 'h' : ''}${dress.hat ? 'H' : ''}`
  const hit = made.get(key)
  if (hit) return hit
  const raw = sprites(dex)
  if (raw.variant === undefined) {
    void loadSpecies(dex).catch(() => {})
    return null
  }
  const c = document.createElement('canvas')
  c.width = ROOM.w
  c.height = ROOM.h
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  drawPokemon(g, fitSprites(raw, max), 'Idle', 0, 0, ROOM.w / 2, ROOM.feet)
  const image = g.getImageData(0, 0, ROOM.w, ROOM.h)
  const d = image.data
  const box: Record<'l' | 'r' | 't' | 'b', number> = { l: ROOM.w, r: -1, t: ROOM.h, b: -1 }
  for (let y = 0; y < ROOM.h; y++) {
    for (let x = 0; x < ROOM.w; x++) {
      if (!inked(d, x, y)) continue
      box.l = Math.min(box.l, x)
      box.r = Math.max(box.r, x)
      box.t = Math.min(box.t, y)
      box.b = Math.max(box.b, y)
    }
  }
  // Nothing drawn yet: the Idle sheet is still on its way.
  if (box.r < 0) return null
  const out = new Uint8ClampedArray(d)
  for (let y = box.t - 1; y <= box.b + 1; y++) {
    for (let x = box.l - 1; x <= box.r + 1; x++) {
      if (inked(d, x, y) || !(inked(d, x - 1, y) || inked(d, x + 1, y) || inked(d, x, y - 1) || inked(d, x, y + 1))) continue
      const [r, gr, b] = (x + y) % 3 === 0 ? STITCH.thread : STITCH.shade
      const at = (y * ROOM.w + x) * 4
      out[at] = r
      out[at + 1] = gr
      out[at + 2] = b
      out[at + 3] = 255
    }
  }
  g.putImageData(new ImageData(out, ROOM.w, ROOM.h), 0, 0)
  if (dress.holly) {
    // Natal's: a sprig of holly sewn on by the feet, two leaves and a berry.
    g.fillStyle = '#17542c'
    g.fillRect(box.r - 4, box.b - 4, 3, 2)
    g.fillRect(box.r, box.b - 4, 3, 2)
    g.fillStyle = '#3f9a52'
    g.fillRect(box.r - 3, box.b - 4, 1, 1)
    g.fillRect(box.r + 1, box.b - 4, 1, 1)
    g.fillStyle = '#d83a3a'
    g.fillRect(box.r - 1, box.b - 3, 2, 2)
    g.fillStyle = '#ffb0a0'
    g.fillRect(box.r - 1, box.b - 3, 1, 1)
  } else {
    // The sewn-on tag, by the feet.
    g.fillStyle = '#e85048'
    g.fillRect(box.r - 1, box.b - 3, 3, 3)
    g.fillStyle = '#ffffff'
    g.fillRect(box.r, box.b - 2, 1, 1)
  }
  let top = box.t - 1
  if (dress.hat) {
    // A Santa hat on the top of its head: found on the sprite's top rows, where it's widest.
    let left: number = ROOM.w
    let right = -1
    for (let y = box.t; y <= box.t + 2; y++) for (let x = box.l; x <= box.r; x++) if (inked(d, x, y)) ((left = Math.min(left, x)), (right = Math.max(right, x)))
    const hx = Math.round((left + right) / 2) - 4
    const hy = box.t - 5
    HAT.forEach((row, dy) => [...row].forEach((ch, dx) => HAT_INK[ch] && ((g.fillStyle = HAT_INK[ch]!), g.fillRect(hx + dx, hy + dy, 1, 1))))
    top = Math.min(top, hy)
  }
  const left = Math.min(box.l - 1, dress.holly ? box.r - 4 : box.l - 1)
  const w = Math.max(box.r + 1, dress.holly ? box.r + 2 : 0) - left + 1
  const h = box.b - top + 2
  const crop = document.createElement('canvas')
  crop.width = w
  crop.height = h
  crop.getContext('2d')?.drawImage(c, left, top, w, h, 0, 0, w, h)
  made.set(key, crop)
  return crop
}
