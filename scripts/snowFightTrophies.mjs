// The Guerra de Neve's trophies (Natal 2026, `MINIGAMES.snowFight.trophies`), drawn here in code and written as
// PNGs into public/assets/furniture: the golden snowman (a 1 × 1 piece for a table top) and the Untouchable
// pennant (2 × 1, for the wall). Run it again after changing the art: `node scripts/snowFightTrophies.mjs`.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'ascii')
  const tail = Buffer.alloc(4)
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, tail])
}

/** Rows of palette letters ('.' clear) into an RGBA PNG. */
const png = (rows, palette) => {
  const w = Math.max(...rows.map((r) => r.length))
  const raw = Buffer.alloc(rows.length * (w * 4 + 1))
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const hex = palette[row[x]]
      if (!hex) continue
      const at = y * (w * 4 + 1) + 1 + x * 4
      raw[at] = parseInt(hex.slice(1, 3), 16)
      raw[at + 1] = parseInt(hex.slice(3, 5), 16)
      raw[at + 2] = parseInt(hex.slice(5, 7), 16)
      raw[at + 3] = 255
    }
  })
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(rows.length, 4)
  head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

/** The golden snowman: top hat with a red band, a red scarf, on a wooden base. */
const SNOWMAN = [
  '......kkkk......',
  '.....kyyook.....',
  '.....kyyook.....',
  '.....krrrrk.....',
  '...kkkkkkkkkk...',
  '....kYyyyyok....',
  '...kYyyyyyyok...',
  '...kykyykyyok...',
  '...kyyyttyyok...',
  '...kyyyyyyook...',
  '....krrrrrrk....',
  '...krrrrrrrrk...',
  '..kYyyyrryyyok..',
  '.kYyyykyyryyyok.',
  '.kYyyyyyyyyyook.',
  '.kyyyykyyyyyook.',
  '.kyyyyyyyyyoook.',
  '..kyyyyyyyoook..',
  '...kkkkkkkkkk...',
  '....kbbbbbbk....',
  '..kkkkkkkkkkkk..',
  '.kBBBBBBBBBBBBk.',
  '.kBbbbbbbbbbbbk.',
  '.kbbbbbbbbbbbbk.',
  '..kkkkkkkkkkkk..',
]
const GOLD = { k: '#2a1c10', Y: '#fff2a8', y: '#f6c838', o: '#c08a10', r: '#d83848', t: '#f08030', b: '#7a4a28', B: '#a06a3c' }

const FLAKE = ['.....w.....', '...w.w.w...', '....www....', '.w...w...w.', '..w..w..w..', 'wwwwwwwwwww', '..w..w..w..', '.w...w...w.', '....www....', '...w.w.w...', '.....w.....']

/** The pennant: a wooden rod, an ice-blue cloth tapering to a point, a snowflake on its band. */
const pennant = () => {
  const W = 41
  const H = 35
  const g = Array.from({ length: H }, () => Array.from({ length: W }, () => '.'))
  const set = (x, y, c) => {
    if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c
  }
  // The cloth: how far it reaches each side of the middle, row by row.
  const half = (y) => (y < 4 || y > 33 ? -1 : y < 11 ? 14 : Math.round(14 - (y - 11) * 0.62))
  for (let y = 4; y <= 33; y++) {
    const hw = half(y)
    for (let x = 20 - hw; x <= 20 + hw; x++) {
      const edge = x === 20 - hw || x === 20 + hw || half(y + 1) < Math.abs(x - 20)
      set(x, y, edge ? 'k' : y < 8 ? 'l' : y < 22 ? (x < 20 - hw + 3 ? 'B' : 'b') : y < 24 ? 'l' : 'd')
    }
  }
  FLAKE.forEach((row, j) => [...row].forEach((c, i) => c === 'w' && set(15 + i, 9 + j, 'w')))
  // The rod, with a knob at each end.
  for (let x = 1; x < W - 1; x++) {
    set(x, 1, 'k')
    set(x, 2, 'o')
    set(x, 3, 'n')
    set(x, 4, g[4][x] === '.' ? 'k' : g[4][x])
  }
  for (const x of [0, W - 1]) for (let y = 1; y <= 4; y++) set(x, y, 'k')
  for (const x of [1, 2, W - 3, W - 2]) {
    set(x, 0, 'k')
    set(x, 1, 'o')
  }
  for (let x = 6; x < W - 6; x++) set(x, 4, 'k')
  return g.map((row) => row.join(''))
}
const ICE = { k: '#252220', l: '#e8f4ff', b: '#4f9ee6', B: '#3a80c8', d: '#2a5cc8', w: '#ffffff', o: '#a06a3c', n: '#7a4a28' }

const out = new URL('../public/assets/furniture/', import.meta.url)
writeFileSync(new URL('snowFightTrophy.png', out), png(SNOWMAN, GOLD))
writeFileSync(new URL('snowFightPennant.png', out), png(pennant(), ICE))
console.log('wrote snowFightTrophy.png and snowFightPennant.png')
