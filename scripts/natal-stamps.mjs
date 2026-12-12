// Natal 2026's Estampas of the chalet and the winter stall (`STAMPS` in src/data/realmStamps.ts): their icons, drawn
// here in code and painted into the book's sheet (public/assets/realm/stamps.png, 40 px cells, 9 to a row, in
// `SHEET_ORDER`'s order, src/render/stampArt.ts). The cells before `FIRST` are the sheet's own and stay as they are.
// Run it again after changing the art: `node scripts/natal-stamps.mjs` (`--preview <file>` also writes the new cells
// alone, 6 times larger, to look at).
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPng, writePng } from './png.mjs'

const SHEET = join(dirname(fileURLToPath(import.meta.url)), '..', 'public/assets/realm/stamps.png')
const CELL = 40
const COLUMNS = 9
/** The first cell drawn here (after `natalEve`), and the icons in the sheet's order from it. */
const FIRST = 61
const ORDER = ['natalGift', 'natalAllGifts', 'natalGolden', 'natalGames', 'natalPar', 'natalCombo', 'natalSnorlax', 'natalDitto', 'natalKecleon', 'natalSecrets']

/* ---------------- A 40 px canvas of RGBA bytes ---------------- */

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

const canvas = () => {
  const px = new Uint8Array(CELL * CELL * 4)
  const inside = (x, y) => x >= 0 && y >= 0 && x < CELL && y < CELL
  const set = (x, y, hex) => {
    x = Math.round(x)
    y = Math.round(y)
    if (inside(x, y)) px.set([...rgb(hex), 255], (y * CELL + x) * 4)
  }
  const clear = (x, y) => inside(x, y) && px.fill(0, (y * CELL + x) * 4, (y * CELL + x) * 4 + 4)
  const solid = (x, y) => inside(x, y) && px[(y * CELL + x) * 4 + 3] !== 0
  const rect = (x, y, w, h, hex) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, hex)
  }
  /** A filled ellipse round (cx, cy), half-pixel centers so even sizes come out symmetric. */
  const oval = (cx, cy, rx, ry, hex) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) set(x, y, hex)
  }
  /** A filled polygon (even-odd, sampled at pixel centers). */
  const poly = (points, hex) => {
    const ys = points.map((p) => p[1])
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const cuts = []
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length]
        if (y1 > y + 0.5 !== y2 > y + 0.5) cuts.push(x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1))
      })
      cuts.sort((a, b) => a - b)
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.ceil(cuts[i] - 0.5); x + 0.5 <= cuts[i + 1]; x++) set(x, y, hex)
    }
  }
  const line = (x1, y1, x2, y2, hex) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))
    for (let i = 0; i <= n; i++) set(x1 + ((x2 - x1) * i) / (n || 1), y1 + ((y2 - y1) * i) / (n || 1), hex)
  }
  /** A dark line round everything drawn so far (the 8 neighbors, so corners close). */
  const outline = (hex) => {
    const rim = []
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        if (solid(x, y)) continue
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => solid(x + dx, y + dy))) rim.push([x, y])
      }
    for (const [x, y] of rim) set(x, y, hex)
  }
  /** Rows of palette letters ('.' leaves what's there) with their top left at (x, y). */
  const art = (x, y, rows, ink) => rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && set(x + i, y + j, ink[ch])))
  return { px, set, clear, solid, rect, oval, poly, line, outline, art }
}

/* ---------------- Colors: light, mid, dark ---------------- */

const RED = ['#f86858', '#d83038', '#981828']
const GOLD = ['#fff088', '#f8c030', '#c08018']
const GREEN = ['#68d070', '#30a050', '#186838']
const BLUE = ['#70b0f8', '#3878d8', '#204898']
const LILAC = ['#f0c8f8', '#d090e8', '#9858c0']
const ICE = ['#f0fbff', '#a8dcf8', '#5c9ce0']
const WOOD = ['#e0a868', '#a86838', '#704020']
const BRICK = ['#e88060', '#c04c38', '#8a2c28']
const SNOW = ['#ffffff', '#dce8f8', '#a4b8dc']
const SILVER = ['#ffffff', '#c8d4e8', '#8090b0']
const PINE = ['#58b868', '#2c8848', '#185c38']
const INK = '#2a1838'

/* ---------------- Pieces ---------------- */

/** A four-point glint with its middle at (x, y), `r` px long. */
const glint = (c, x, y, r = 2, hex = '#fff8c8') => {
  for (let i = -r; i <= r; i++) {
    c.set(x + i, y, hex)
    c.set(x, y + i, hex)
  }
  c.set(x, y, '#ffffff')
}

/** A bow with its knot at (cx, y): two loops and their tails' start, in the ribbon's ramp. */
const bow = (c, cx, y, R, size = 1) => {
  const w = 4 + size
  c.oval(cx - w + 1, y, w - 1, 2.5 + size * 0.5, R[1])
  c.oval(cx + w - 1, y, w - 1, 2.5 + size * 0.5, R[1])
  // Lit from the top left; the loops' hollows a shade down.
  c.oval(cx - w + 0.5, y - 0.8, w - 2.5, 1.2, R[0])
  c.oval(cx + w - 1.5, y - 0.8, w - 2.5, 1.2, R[0])
  c.set(cx - w + 1, y + 1, R[2])
  c.set(cx + w - 2, y + 1, R[2])
  c.rect(cx - 2, y - 2, 4, 4, R[1])
  c.rect(cx - 2, y - 2, 3, 1, R[0])
  c.rect(cx + 1, y - 1, 1, 3, R[2])
}

/**
 * A wrapped box with its lid's top left at (x, y): `w` wide, `h` tall in all,
 * lit from the top left, with a ribbon down its middle (and round it, `band`).
 */
const box = (c, x, y, w, h, P, R, { lid = 5, band = false, ribbon = true } = {}) => {
  c.rect(x, y, w, lid, P[1])
  c.rect(x, y, w, 1, P[0])
  c.rect(x, y, 1, lid - 1, P[0])
  c.rect(x, y + lid - 1, w, 1, P[2])
  c.rect(x + w - 1, y + 1, 1, lid - 1, P[2])
  c.rect(x + 1, y + lid, w - 2, h - lid, P[1])
  c.rect(x + 1, y + lid, w - 2, 1, P[2])
  c.rect(x + 1, y + lid + 1, 2, h - lid - 2, P[0])
  c.rect(x + w - 4, y + lid + 1, 3, h - lid - 1, P[2])
  c.rect(x + 1, y + h - 1, w - 2, 1, P[2])
  if (band) {
    const by = y + lid + Math.floor((h - lid) / 2) - 1
    c.rect(x + 1, by, w - 2, 3, R[1])
    c.rect(x + 1, by, w - 2, 1, R[0])
    c.rect(x + w - 4, by, 3, 3, R[2])
  }
  if (!ribbon) return
  const rx = x + Math.floor(w / 2) - 2
  c.rect(rx, y, 4, h, R[1])
  c.rect(rx, y, 1, h, R[0])
  c.rect(rx + 3, y, 1, h, R[2])
  c.rect(rx, y + lid - 1, 4, 2, R[2])
}

/** A five-point star round (cx, cy). */
const star = (c, cx, cy, r, G = GOLD) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 === 0 ? r : r * 0.45
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]
  })
  c.poly(pts, G[1])
  c.poly(pts.map(([x, y]) => [cx + (x - cx) * 0.55 - 0.6, cy + (y - cy) * 0.55 - 0.6]), G[0])
}

/* ---------------- The icons ---------------- */

const ICONS = {
  /** The first present opened: the box with its lid thrown up and light coming out. */
  natalGift: (c) => {
    // The open box: its dark mouth, and the glow rising out of it.
    c.rect(9, 20, 22, 15, RED[1])
    c.rect(9, 20, 22, 3, '#701020')
    c.rect(11, 20, 18, 2, '#fff088')
    c.rect(9, 23, 22, 1, RED[2])
    c.rect(9, 24, 2, 10, RED[0])
    c.rect(27, 24, 4, 11, RED[2])
    c.rect(9, 34, 22, 1, RED[2])
    c.rect(18, 23, 4, 12, GOLD[1])
    c.rect(18, 23, 1, 12, GOLD[0])
    c.rect(21, 23, 1, 12, GOLD[2])
    // The lid, tossed up and tilted.
    c.poly([[10, 12], [29, 5], [31, 10], [12, 17]], RED[1])
    c.poly([[10, 12], [29, 5], [29.5, 6.2], [10.5, 13.2]], RED[0])
    c.poly([[11.5, 15.8], [30.5, 8.8], [31, 10], [12, 17]], RED[2])
    c.poly([[18.5, 9], [22.2, 7.6], [24, 12.6], [20.3, 14]], GOLD[1])
    c.line(19, 9, 20.6, 13.6, GOLD[0])
    bow(c, 20, 6, GOLD, 0)
    c.outline(INK)
    // The light: rays and glints, over the outline.
    for (const [x, y] of [[14, 18], [20, 17], [26, 18]]) c.rect(x, y, 1, 2, '#fff8c8')
    glint(c, 5, 16, 2)
    glint(c, 35, 17, 2)
    glint(c, 33, 27, 1)
  },

  /** Every present opened: a pile of them. */
  natalAllGifts: (c) => {
    // The one on top first, each drawn whole with its own rim, so the pile reads as three boxes.
    const put = (draw) => {
      const p = canvas()
      draw(p)
      p.outline(INK)
      for (let i = 0; i < CELL * CELL; i++) if (p.px[i * 4 + 3] !== 0) c.px.set(p.px.subarray(i * 4, i * 4 + 4), i * 4)
    }
    put((p) => {
      box(p, 12, 6, 15, 14, RED, GOLD, { lid: 4 })
      bow(p, 19, 5, GOLD, 0)
    })
    put((p) => {
      box(p, 21, 23, 16, 13, BLUE, GOLD, { lid: 4 })
      bow(p, 29, 22, GOLD, 0)
    })
    put((p) => {
      box(p, 3, 19, 18, 17, GREEN, SILVER, { lid: 5, band: true })
      bow(p, 12, 18, SILVER, 0)
    })
  },

  /** The golden present: gold paper, a red bow, and its shine. */
  natalGolden: (c) => {
    box(c, 7, 13, 26, 23, GOLD, RED, { lid: 7, band: true })
    // Stars pressed into the paper.
    for (const [x, y] of [[11, 24], [27, 23], [12, 32], [27, 32]]) c.set(x, y, '#ffffff')
    bow(c, 20, 11, RED, 2)
    c.outline('#482808')
    glint(c, 5, 8, 3)
    glint(c, 35, 10, 2)
    glint(c, 34, 30, 2, '#ffffff')
    glint(c, 4, 27, 1, '#ffffff')
  },

  /** The winter stall's games: its striped booth under the snow. */
  natalGames: (c) => {
    // Posts and the counter.
    c.rect(7, 17, 3, 18, WOOD[1])
    c.rect(7, 17, 1, 18, WOOD[0])
    c.rect(30, 17, 3, 18, WOOD[1])
    c.rect(32, 17, 1, 18, WOOD[2])
    c.rect(5, 26, 30, 9, WOOD[1])
    c.rect(5, 26, 30, 2, WOOD[0])
    c.rect(5, 33, 30, 2, WOOD[2])
    for (const x of [12, 20, 28]) c.rect(x, 28, 1, 5, WOOD[2])
    // The back of the booth, dark, with a prize on the shelf.
    c.rect(10, 17, 20, 9, '#3a2848')
    c.rect(13, 20, 5, 5, RED[1])
    c.rect(15, 20, 1, 5, GOLD[1])
    c.oval(24.5, 22.5, 2.5, 2.5, ICE[1])
    c.set(24, 21, '#ffffff')
    // The awning: red and white stripes, scalloped.
    for (let i = 0; i < 6; i++) {
      const x = 4 + i * 5.4
      const ramp = i % 2 === 0 ? RED : SNOW
      c.poly([[x + 2, 8], [x + 6.4, 8], [x + 5.4, 17], [x, 17]], ramp[1])
      c.oval(x + 2.7, 17, 2.7, 2.2, ramp[1])
      c.rect(Math.round(x + 2), 8, 4, 1, ramp[0])
      c.oval(x + 2.7, 18.2, 2.2, 0.8, ramp[2])
    }
    // Snow on top.
    c.oval(20, 7.5, 15, 3, SNOW[0])
    c.oval(11, 6.5, 5, 2.5, SNOW[0])
    c.oval(27, 6, 6, 2.6, SNOW[0])
    c.rect(7, 9, 26, 1, SNOW[2])
    c.outline(INK)
  },

  /** Gelo Liso in the fewest moves: a block of ice with a star on it. */
  natalPar: (c) => {
    // The block, in three quarters: a lit top, a front and a shaded side.
    c.poly([[6, 15], [14, 8], [34, 8], [27, 15]], ICE[0])
    c.rect(6, 15, 21, 19, ICE[1])
    c.poly([[27, 15], [34, 8], [34, 26], [27, 34]], ICE[2])
    c.rect(6, 15, 21, 1, '#ffffff')
    c.rect(6, 32, 21, 2, ICE[2])
    // Glints running down the front, and the slide marks under it.
    c.line(9, 29, 15, 19, '#ffffff')
    c.line(10, 29, 16, 19, ICE[0])
    c.line(14, 30, 17, 25, '#ffffff')
    c.set(29, 14, '#ffffff')
    c.set(31, 12, '#ffffff')
    c.outline('#204878')
    c.rect(2, 36, 5, 1, ICE[1])
    c.rect(9, 37, 8, 1, ICE[1])
    c.rect(20, 36, 4, 1, ICE[1])
    star(c, 27, 12, 8.5)
    // The star's own rim, so it reads over the ice.
    const rim = []
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        const at = (y * CELL + x) * 4
        const gold = (i) => c.px[i] > 230 && c.px[i + 1] > 180 && c.px[i + 2] < 150 && c.px[i + 3] !== 0
        if (gold(at)) continue
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < CELL && y + dy < CELL && gold(((y + dy) * CELL + x + dx) * 4))) rim.push([x, y])
      }
    for (const [x, y] of rim) c.set(x, y, '#7a4808')
  },

  /** A combo of deliveries: a present dropping down a snowy chimney. */
  natalCombo: (c) => {
    // The chimney: its bricks, a cap of stone and the snow on it.
    c.rect(9, 20, 20, 17, BRICK[1])
    c.rect(9, 20, 2, 17, BRICK[0])
    c.rect(25, 20, 4, 17, BRICK[2])
    for (let row = 0; row < 5; row++) {
      const y = 23 + row * 3
      c.rect(11, y, 14, 1, BRICK[2])
      for (let x = row % 2 === 0 ? 14 : 18; x < 25; x += 7) c.rect(x, y - 2, 1, 2, BRICK[2])
    }
    c.rect(6, 16, 26, 5, '#8c94a8')
    c.rect(6, 16, 26, 1, '#c4ccdc')
    c.rect(6, 20, 26, 1, '#5c6478')
    c.rect(28, 17, 4, 4, '#5c6478')
    c.rect(11, 15, 16, 2, '#2a2030')
    c.oval(10, 15.5, 4.5, 2.2, SNOW[0])
    c.oval(28, 15.5, 4.5, 2.2, SNOW[0])
    c.rect(7, 17, 5, 1, SNOW[2])
    c.rect(26, 17, 5, 1, SNOW[2])
    c.outline(INK)
    // The present on its way in, and the lines of its fall.
    const p = canvas()
    box(p, 14, 4, 11, 10, GREEN, RED, { lid: 3 })
    bow(p, 19, 3, RED, 0)
    p.outline(INK)
    for (let i = 0; i < CELL * CELL; i++) if (p.px[i * 4 + 3] !== 0) c.px.set(p.px.subarray(i * 4, i * 4 + 4), i * 4)
    for (const [x, y, h] of [[10, 3, 5], [29, 2, 6], [32, 7, 3], [7, 8, 3]]) c.rect(x, y, 1, h, '#ffffff')
  },

  /** Snorlax woken: its cushion, and the Z's that just stopped. */
  natalSnorlax: (c) => {
    // A fat cushion in Snorlax's teal, with its cream belly patch and corner tufts.
    c.oval(18, 27, 14.5, 8.5, '#3c7c8c')
    c.oval(17.5, 26, 13.5, 7.5, '#58a4b0')
    c.oval(16, 24.5, 9, 3.6, '#7cc4cc')
    c.oval(18, 28, 8.5, 4.6, '#f8ecc8')
    c.oval(17.5, 27.2, 7, 3.2, '#fffbe8')
    c.oval(18, 31.5, 6, 1.2, '#e0cc98')
    for (const [x, y] of [[4, 21], [31, 21], [4, 33], [31, 33]]) c.rect(x, y, 2, 2, '#3c7c8c')
    c.outline(INK)
    // Z z z, each smaller, drifting up to the right.
    const Z = { o: '#204898', z: '#ffffff' }
    c.art(18, 9, ['ooooooo', 'ozzzzzo', 'oooozzo', '.oozzoo', 'oozzoo.', 'ozzoooo', 'ozzzzzo', 'ooooooo'], Z)
    c.art(27, 5, ['oooooo', 'ozzzzo', 'ooozzo', 'oozzoo', 'ozzzzo', 'oooooo'], Z)
    c.art(33, 1, ['ooooo', 'ozzzo', 'oozoo', 'ozzzo', 'ooooo'], Z)
    // The alarm: three little marks where it stirred.
    for (const [x1, y1, x2, y2] of [[6, 14, 8, 17], [10, 11, 11, 15], [3, 18, 6, 19]]) c.line(x1, y1, x2, y2, GOLD[1])
  },

  /** The present that blinked: lilac paper, a bow, and Ditto's face on it, melting at the foot. */
  natalDitto: (c) => {
    // The puddle it's sinking into.
    c.oval(20, 35, 16, 3, LILAC[2])
    c.oval(19, 34.5, 14, 2.2, LILAC[1])
    box(c, 8, 12, 24, 23, LILAC, GOLD, { lid: 6, ribbon: false })
    // Soft at the corners: it's only pretending to be a box.
    for (const [x, y] of [[8, 12], [31, 12], [9, 34], [30, 34]]) c.clear(x, y)
    c.rect(18, 12, 4, 6, GOLD[1])
    c.rect(18, 12, 1, 6, GOLD[0])
    c.rect(21, 12, 1, 6, GOLD[2])
    bow(c, 20, 10, GOLD, 1)
    // Two dots and a line.
    c.rect(14, 23, 2, 2, INK)
    c.rect(24, 23, 2, 2, INK)
    c.rect(15, 28, 10, 1, INK)
    c.set(14, 27, INK)
    c.set(25, 27, INK)
    // A drip down its side.
    c.rect(31, 24, 2, 5, LILAC[1])
    c.rect(31, 29, 2, 2, LILAC[2])
    c.outline('#40205c')
    glint(c, 35, 8, 2)
    c.set(4, 20, '#fff8c8')
  },

  /** Kecleon on the chalet's tree: a pine with a red zigzag belt and one eye open. */
  natalKecleon: (c) => {
    c.rect(18, 33, 4, 4, WOOD[1])
    c.rect(18, 33, 1, 4, WOOD[0])
    for (const [top, bottom, half] of [[21, 34, 15], [12, 25, 12], [4, 16, 8.5]]) {
      c.poly([[20, top], [20 + half, bottom], [20 - half, bottom]], PINE[1])
      c.poly([[20, top], [20 + half * 0.25, top + (bottom - top) * 0.25], [20 - half * 0.7, bottom - 1], [20 - half, bottom]], PINE[0])
      c.poly([[20 + half * 0.45, bottom - 3], [20 + half, bottom], [20 - half * 0.2, bottom]], PINE[2])
    }
    // The belt: Kecleon's zigzag, the one thing that never changes color.
    const zig = [[9, 24], [12, 21], [15, 24], [18, 21], [21, 24], [24, 21], [27, 24], [30, 21]]
    zig.forEach(([x, y], i) => {
      const next = zig[i + 1]
      if (!next) return
      for (const dy of [0, 1, 2]) c.line(x, y + dy, next[0], next[1] + dy, dy === 0 ? RED[0] : dy === 1 ? RED[1] : RED[2])
    })
    c.outline(INK)
    // The eye: round, yellow-rimmed, looking back at whoever found it.
    c.oval(23.5, 13.5, 3.5, 3.5, INK)
    c.oval(23.5, 13.5, 2.5, 2.5, '#fff088')
    c.rect(23, 13, 2, 2, INK)
    c.set(23, 12, '#ffffff')
    // Baubles, so it passes for a tree.
    for (const [x, y, ramp] of [[14, 15, GOLD], [11, 30, BLUE], [27, 30, GOLD], [20, 29, RED]]) {
      c.rect(x, y, 2, 2, ramp[1])
      c.set(x, y, ramp[0])
    }
    star(c, 20, 4, 4.5)
  },

  /** Every secret of the chalet: a magnifying glass over a snowflake. */
  natalSecrets: (c) => {
    // The handle, then the rim over it.
    c.poly([[25, 27], [28, 24], [37, 33], [34, 36]], WOOD[1])
    c.line(26, 27, 34, 35, WOOD[0])
    c.line(28, 25, 36, 33, WOOD[2])
    c.oval(16, 16, 13.5, 13.5, GOLD[1])
    c.oval(15.5, 15.5, 12.5, 12.5, GOLD[0])
    c.oval(16.5, 16.5, 12.5, 12.5, GOLD[2])
    c.oval(16, 16, 12, 12, GOLD[1])
    // The lens: the chalet's dusk through it, lighter where the light falls.
    c.oval(16, 16, 9.5, 9.5, '#3c4c94')
    c.oval(15, 15, 8, 8, '#5870c4')
    c.outline(INK)
    // What it found: a snowflake, crisp in the glass.
    for (let i = -6; i <= 6; i++) {
      c.set(16 + i, 16, '#ffffff')
      c.set(16, 16 + i, '#ffffff')
    }
    for (let i = -4; i <= 4; i++) {
      c.set(16 + i, 16 + i, '#d8ecff')
      c.set(16 + i, 16 - i, '#d8ecff')
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      c.set(16 + dx * 5 + dy, 16 + dy * 5 + dx, '#ffffff')
      c.set(16 + dx * 5 - dy, 16 + dy * 5 - dx, '#ffffff')
    }
    c.set(16, 16, '#fff088')
    // The glass's shine.
    c.line(9, 12, 12, 9, '#ffffff')
    c.set(8, 14, '#ffffff')
    glint(c, 33, 7, 2)
    c.set(4, 31, '#fff8c8')
  },
}

/* ---------------- Into the sheet ---------------- */

const sheet = await readPng(SHEET)
if (sheet.width !== COLUMNS * CELL) throw new Error(`stamps.png is ${sheet.width} px wide, not ${COLUMNS * CELL}`)
const rows = Math.ceil((FIRST + ORDER.length) / COLUMNS)
const out = new Uint8Array(sheet.width * rows * CELL * 4)
out.set(sheet.rgba.subarray(0, Math.min(sheet.rgba.length, out.length)))

ORDER.forEach((id, i) => {
  const c = canvas()
  ICONS[id](c)
  const cell = FIRST + i
  const [ox, oy] = [(cell % COLUMNS) * CELL, Math.floor(cell / COLUMNS) * CELL]
  for (let y = 0; y < CELL; y++) out.set(c.px.subarray(y * CELL * 4, (y + 1) * CELL * 4), ((oy + y) * sheet.width + ox) * 4)
})

await writeFile(SHEET, writePng(sheet.width, rows * CELL, out))
console.log(`stamps.png: ${ORDER.length} icons from cell ${FIRST} (${sheet.width} × ${rows * CELL})`)

const preview = process.argv.indexOf('--preview')
if (preview >= 0) {
  const scale = 6
  const w = ORDER.length * CELL * scale
  const h = CELL * scale
  const big = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const cell = FIRST + Math.floor(x / (CELL * scale))
      const sx = (cell % COLUMNS) * CELL + (Math.floor(x / scale) % CELL)
      const sy = Math.floor(cell / COLUMNS) * CELL + Math.floor(y / scale)
      const at = (sy * sheet.width + sx) * 4
      const a = out[at + 3] / 255
      // The stamps' paper behind, so the icons read as the book shows them.
      const paper = [246, 196, 188]
      for (let k = 0; k < 3; k++) big[(y * w + x) * 4 + k] = Math.round(out[at + k] * a + paper[k] * (1 - a))
      big[(y * w + x) * 4 + 3] = 255
    }
  await writeFile(process.argv[preview + 1], writePng(w, h, big))
}
