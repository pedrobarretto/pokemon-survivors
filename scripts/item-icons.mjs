// The icons of the Scope Lens, the Rocky Helmet and the Razor Fang (WAV-347):
// the official item sprites (PokeAPI's `sprites/items`), trimmed to the art and
// padded to a square like the other items', into `public/assets/items/<id>.png`.
// `node scripts/item-icons.mjs` (`-- --only razorFang` makes one).
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPng, writePng } from './png.mjs'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public/assets/items')
const ITEMS = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'

/** The game's id for each item, and PokeAPI's. */
const ICONS = { scopeLens: 'scope-lens', rockyHelmet: 'rocky-helmet', razorFang: 'razor-fang' }

/** The art's opaque box, padded to a square around its center. */
const trimmed = ({ width, height, rgba }) => {
  let [x0, y0, x1, y1] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] === 0) continue
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  }
  if (x1 < 0) throw new Error('empty art')
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  const size = Math.max(w, h)
  const ox = Math.floor((size - w) / 2)
  const oy = Math.floor((size - h) / 2)
  const out = new Uint8Array(size * size * 4)
  for (let y = 0; y < h; y++) out.set(rgba.subarray(((y0 + y) * width + x0) * 4, ((y0 + y) * width + x0 + w) * 4), ((oy + y) * size + ox) * 4)
  return { size, out }
}

const tmp = await mkdtemp(join(tmpdir(), 'ps-item-icons-'))
const only = process.argv.indexOf('--only')
for (const id of only > 0 ? [process.argv[only + 1]] : Object.keys(ICONS)) {
  const res = await fetch(`${ITEMS}/${ICONS[id]}.png`)
  if (!res.ok) throw new Error(`${id}: ${res.status}`)
  const file = join(tmp, `${id}.png`)
  await writeFile(file, Buffer.from(await res.arrayBuffer()))
  const { size, out } = trimmed(await readPng(file))
  await writeFile(join(OUT, `${id}.png`), writePng(size, size, out))
  console.log(`${id}.png ${size}x${size}`)
}
