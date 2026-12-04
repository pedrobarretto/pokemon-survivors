// Natal 2026's item icons (src/data/natalIcons.ts): the official item sprites
// (PokeAPI's `sprites/items`), trimmed to the art and padded to a square like
// the fossils', and the presents and the wreath, drawn here, into
// `public/assets/items/<id>.png`. `npm run natal-icons` (`-- --only wreath` makes one); `--sheet <file.png>`
// also writes a numbered contact sheet of every icon (×4, nearest neighbor) and
// prints its legend. Needs a Node that imports TypeScript (22.18 or newer).
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NATAL_ICONS, PRESENT_COLORS } from '../src/data/natalIcons.ts'
import { readPng, writePng } from './png.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ITEMS = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'

/** PokeAPI's file name for an id: `expCandyXs` is `exp-candy-xs`. */
const kebab = (id) => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/**
 * The newer games' icons come as 64 px stickers: the pixel art doubled, with a
 * white rim around it. Halved back to its own pixels and the rim peeled off,
 * one matches the older 30 px sprites beside it. One that isn't doubled pixel
 * art (HD art shrunk: Iceroot Carrot, Galarica Wreath) has no place here.
 */
const unsticker = ({ width, height, rgba }) => {
  if (width !== 64 || height !== 64) return { width, height, rgba }
  const w = width / 2
  const h = height / 2
  const out = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (y * 2 * width + x * 2) * 4
      for (const o of [4, width * 4, width * 4 + 4]) {
        for (let c = 0; c < 4; c++) if (rgba[at + c] !== rgba[at + o + c]) throw new Error('a 64 px icon that is not doubled pixel art')
      }
      out.set(rgba.subarray(at, at + 4), (y * w + x) * 4)
    }
  }
  const clear = (x, y) => x < 0 || y < 0 || x >= w || y >= h || out[(y * w + x) * 4 + 3] === 0
  // The rim is two pixels thick at its corners: peel twice.
  for (let pass = 0; pass < 2; pass++) {
    const rim = []
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const at = (y * w + x) * 4
        // The rim is white, or a cream close to it.
        const white = out[at + 3] !== 0 && out[at] >= 216 && out[at + 1] >= 216 && out[at + 2] >= 216
        const edge = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => clear(x + dx, y + dy)))
        if (white && edge) rim.push(at)
      }
    }
    for (const at of rim) out.fill(0, at, at + 4)
  }
  return { width: w, height: h, rgba: out }
}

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

/**
 * The present: a lidded box tied with a crossed ribbon and a bow, lit from the
 * top left. `1 2 3` the paper's ramp, `a b c` the ribbon's, `o` the outline,
 * `w` a glint.
 */
const PRESENT = [
  '..oooo........oooo..',
  '.oaaaao......oaaaao.',
  '.oabbbaoo..ooabbbco.',
  '.oabccbbaooabbccbco.',
  '..obbbbbabbcbbbbco..',
  '.oooooooabbcooooooo.',
  'o1w11111aabc1111112o',
  'o1222222aabc2222223o',
  'o2222222abbc2222233o',
  'ooooooooobbcoooooooo',
  '.o333333bbcc333333o.',
  '.o1w2222aabc222223o.',
  '.o122222aabc222223o.',
  '.oaaaaaaaaaaaaaabco.',
  '.obbbbbbabbcbbbbcco.',
  '.o122222aabc222223o.',
  '.o122222aabc222223o.',
  '.o222222abbc222233o.',
  '.o233333bbcc333333o.',
  '..oooooooooooooooo..',
]

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** The present in a wrapping's colors, as a square of RGBA bytes. */
const present = ({ paper, ribbon, outline }) => {
  const ink = { o: outline, w: '#ffffff', 1: paper[0], 2: paper[1], 3: paper[2], a: ribbon[0], b: ribbon[1], c: ribbon[2] }
  const size = PRESENT.length
  const out = new Uint8Array(size * size * 4)
  PRESENT.forEach((row, y) => {
    if (row.length !== size) throw new Error(`present row ${y}: ${row.length} wide`)
    for (let x = 0; x < size; x++) if (row[x] !== '.') out.set([...rgb(ink[row[x]]), 255], (y * size + x) * 4)
  })
  return { size, out }
}

/** The wreath's bow: `o` the outline, `h r R` the ribbon's ramp, `g` its golden knot. */
const BOW = ['.oo...oo.', 'ohro.orho', 'ohrRoRrho', '.oRRgRRo.', '.orRoRro.', '.oro.oro.', '..o...o..']

/**
 * The wreath (the Galarica Wreath's place: the official sprite isn't pixel
 * art): a ring of pine lit from the top left, its needles in scallops, three
 * holly berries and a red bow at the foot. A square of RGBA bytes.
 */
const wreath = () => {
  const size = 22
  const out = new Uint8Array(size * size * 4)
  const put = (x, y, hex) => out.set([...rgb(hex), 255], (y * size + x) * 4)
  const [cx, cy] = [11, 10]
  const GREEN = ['#68d070', '#30a050', '#186838']
  const polar = (x, y) => ({ d: Math.hypot(x + 0.5 - cx, y + 0.5 - cy), a: Math.atan2(y + 0.5 - cy, x + 0.5 - cx) })
  // The ring's edges bump in and out, branch by branch.
  const inRing = (x, y) => {
    const { d, a } = polar(x, y)
    return x >= 0 && y >= 0 && x < size && y < size && d >= 4.1 - 0.4 * Math.sin(a * 8) && d <= 9.4 + 0.5 * Math.sin(a * 8)
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inRing(x, y)) continue
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => inRing(x + dx, y + dy))) {
        put(x, y, '#103020')
        continue
      }
      const { d, a } = polar(x, y)
      // Lit from the top left; every other scallop of needles a shade lighter.
      const lit = (x + 0.5 - cx + (y + 0.5 - cy)) / 14
      const scallop = (Math.floor(((a + Math.PI) * 16) / (2 * Math.PI)) + Math.round(d)) % 2 === 0
      const shade = (lit < -0.2 ? 0 : lit < 0.35 ? 1 : 2) + (scallop ? 0 : 1)
      put(x, y, GREEN[Math.min(2, shade)])
    }
  }
  for (const [x, y] of [[5, 5], [16, 6], [4, 12]]) {
    put(x, y, '#f86858')
    put(x + 1, y, '#d83038')
    put(x, y + 1, '#d83038')
    put(x + 1, y + 1, '#981828')
  }
  const ink = { o: '#401018', h: '#f86858', r: '#d83038', R: '#981828', g: '#f8c030' }
  BOW.forEach((row, dy) => [...row].forEach((ch, dx) => ch !== '.' && put(7 + dx, 14 + dy, ink[ch])))
  return { size, out }
}

/** The icons drawn here that aren't presents, by id. */
const DRAWN = { wreath }

/** `--only <id>`: makes that icon alone (a drawn one needs no download). */
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null

const tmp = join(tmpdir(), 'ps-natal-icons')
await mkdir(tmp, { recursive: true })

/** Each icon's pixels: downloaded, drawn, or read from the file the game already has. */
const icons = []
for (const [id, def] of Object.entries(NATAL_ICONS)) {
  if (only !== null && id !== only) continue
  const file = join(ROOT, 'public/assets', def.file)
  if (def.source === 'shared') {
    const { width, rgba } = await readPng(file)
    icons.push({ id, def, size: width, out: rgba })
    continue
  }
  let art
  if (def.source === 'drawn') art = id in DRAWN ? DRAWN[id]() : present(PRESENT_COLORS[id])
  else {
    const name = def.slug ?? kebab(id)
    const res = await fetch(`${ITEMS}/${name}.png`)
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    const raw = join(tmp, `${name}.png`)
    await writeFile(raw, Buffer.from(await res.arrayBuffer()))
    art = trimmed(unsticker(await readPng(raw)))
  }
  await writeFile(file, writePng(art.size, art.size, art.out))
  icons.push({ id, def, ...art })
  console.log(`${id}: ${art.size}×${art.size}`)
}

/* ---------------- The contact sheet ---------------- */

const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']

const sheetAt = process.argv.indexOf('--sheet')
if (sheetAt >= 0) {
  const [SCALE, CELL, COLS, BAND] = [4, 136, 10, 12]
  const groups = [...new Set(icons.map((i) => i.def.group))]
  const rows = groups.map((group) => icons.filter((i) => i.def.group === group))
  const lines = rows.flatMap((row) => Array.from({ length: Math.ceil(row.length / COLS) }, (_, n) => row.slice(n * COLS, (n + 1) * COLS)))
  const W = COLS * CELL
  const H = lines.length * CELL + groups.length * BAND
  const px = new Uint8Array(W * H * 4)
  const rect = (x0, y0, w, h, color) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px.set(color, (y * W + x) * 4)
  }
  rect(0, 0, W, H, [34, 38, 54, 255])
  let y0 = 0
  let n = 0
  let last = null
  const legend = []
  for (const line of lines) {
    const group = line[0].def.group
    if (group !== last) {
      rect(0, y0 + BAND / 2 - 1, W, 2, [70, 78, 104, 255])
      y0 += BAND
      last = group
      legend.push(`\n${group}:`)
    }
    line.forEach((icon, col) => {
      n += 1
      legend.push(`${n} ${icon.id} (${icon.def.name})`)
      const x0 = col * CELL
      rect(x0 + 4, y0 + 4, CELL - 8, CELL - 8, [48, 54, 76, 255])
      const ox = x0 + Math.floor((CELL - icon.size * SCALE) / 2)
      const oy = y0 + Math.floor((CELL - icon.size * SCALE) / 2) + 6
      for (let y = 0; y < icon.size; y++) {
        for (let x = 0; x < icon.size; x++) {
          const at = (y * icon.size + x) * 4
          if (icon.out[at + 3] !== 0) rect(ox + x * SCALE, oy + y * SCALE, SCALE, SCALE, [...icon.out.subarray(at, at + 3), 255])
        }
      }
      String(n)
        .split('')
        .forEach((digit, k) => {
          for (let i = 0; i < 15; i++) if (DIGITS[Number(digit)][i] === '1') rect(x0 + 10 + k * 8 + (i % 3) * 2, y0 + 10 + Math.floor(i / 3) * 2, 2, 2, [255, 255, 255, 255])
        })
    })
    y0 += CELL
  }
  await writeFile(process.argv[sheetAt + 1], writePng(W, H, px))
  console.log(legend.join('\n'))
}
