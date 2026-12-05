import { assetUrl } from '../assets'
import { CHALET_BOX_IDS, GOLDEN_BOX, type ChaletBoxId } from '../data/chaletGifts'
import { CHALET_FLOOR as F, type ChaletEggId } from '../data/chaletRoom'
import type { Point } from '../data/realmMap'
import { context2d, createCanvas, drawable, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import type { Piece } from './plaza'
import { dittoBoxSprite, goldenTag, presentSprite } from './chaletPresents'
import { detail } from './quality'
import { drawPokemon, loadSpecies, loadedSprites } from './sprites'

/**
 * The Chalé do Delibird's room (`CHALET_FLOOR` in `data/chaletRoom.ts`), drawn
 * in the town's three layers (`render/realmArt.ts` hands the chalet over to
 * these): `drawChaletGround` under everyone (the log walls, the plank floor
 * and its rugs, painted once; then the fire's glow, the snow falling outside
 * the windows and the lights along the beam), `chaletPieces` sorted by their
 * feet among the walkers (the PixelLab furniture, the player's own presents,
 * Snorlax, the Ditto, Kecleon and Delibird) and `drawChaletOverhead` (the
 * tree's lights, the golden present's glints, the room's warm dusk).
 *
 * What the room shows of the player's own chalet comes in as `ChaletView`
 * (the opened boxes, the golden one's lock, the day), so the same painter
 * serves the Realm's room and the window a guest peeks through.
 */

type Ctx = CanvasRenderingContext2D

/** What of the player's chalet the room shows: the opened boxes, whether the golden one is still locked, and how far the event has come (0 the opening day … 1 its last), for the cookies. */
export type ChaletView = { opened: ReadonlySet<ChaletBoxId>; locked: boolean; eaten: number }

/** The furniture's PNGs (`public/assets/realm/chalet/`), each standing on the bottom middle of its picture. */
const ART = ['fireplace', 'tree', 'sofa', 'armchair', 'cookies', 'radio', 'globe', 'list', 'logs', 'horse', 'poinsettia', 'coatRack', 'rug', 'train', 'lantern', 'mailSack', 'sled', 'stand', 'snorlax-sleep'] as const

type ArtId = (typeof ART)[number]

const images = new Map<ArtId, HTMLImageElement>()

const load = () => {
  if (images.size) return
  for (const id of ART) {
    const img = new Image()
    img.src = assetUrl(`realm/chalet/${id}.png`)
    images.set(id, img)
  }
  for (const dex of [F.host.dex, F.ditto.dex, F.kecleon.dex, F.snorlax.dex]) void loadSpecies(dex).catch(() => {})
}

const art = (id: ArtId) => {
  load()
  const img = images.get(id)
  return img && drawable(img) ? img : null
}

/** Draws a piece with the bottom middle of its picture at (x, y). */
const stand = (ctx: Ctx, id: ArtId, x: number, y: number) => {
  const img = art(id)
  if (img) ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height))
}

/* ---------------- The room's shell ---------------- */

type Rgb = readonly [number, number, number]
const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

const LOGS = ['#a8703c', '#9c6634', '#8e5a2c', '#b47a44'].map(rgb)
const LOG_HI = rgb('#c89058')
const LOG_LO = rgb('#5a3418')
const LOG_GAP = rgb('#3a2010')
const BEAM = rgb('#4a2a14')
const BEAM_HI = rgb('#6e4424')
const PLANKS = ['#b8824e', '#c08a56', '#ad7846', '#b98450'].map(rgb)
const PLANK_GAP = rgb('#7a4e2a')
const PLANK_HI = rgb('#d0a06a')
const FRAME = rgb('#5a3418')
const FRAME_HI = rgb('#8a5a2e')
const NIGHT = ['#1c2a5e', '#22336c', '#293d7b', '#30478a'].map(rgb)
const FROST = rgb('#dfeaff')
const SNOW = rgb('#f4f8ff')
const RUG = { edge: rgb('#6a1018'), red: rgb('#b02030'), red2: rgb('#c03040'), cream: rgb('#f2e4c4'), green: rgb('#2f7a4a'), gold: rgb('#e8b840') }
const MAT = { edge: rgb('#184830'), green: rgb('#2f7a4a'), hi: rgb('#48a060') }

/** A window's pane (room px): its middle `x` from `CHALET_FLOOR.windows`. */
const PANE = { y: 30, w: 34, h: 28 }

/** The lights strung along the beam: where each bulb hangs and its color. */
const BULB_COLORS = ['#ff5a5a', '#ffd84a', '#5ae07a', '#5ab4ff', '#ff8ad0']
const BULBS = Array.from({ length: 24 }, (_, i) => ({ x: 14 + i * 16.2, y: 11 + Math.round(Math.sin((i / 23) * Math.PI * 6) * 2 + 2), color: BULB_COLORS[i % BULB_COLORS.length]! }))

let ground: HTMLCanvasElement | null = null

/** The room's shell, painted once: the log wall and its windows' frames, the beam, the plank floor, the big rug, the doormat and the fire's light on the boards. */
const paintGround = () => {
  const { w, h, wall } = F
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  const image = ctx.createImageData(w, h)
  const px = image.data
  const set = (x: number, y: number, c: Rgb, alpha = 255) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const i = (y * w + x) * 4
    const k = alpha / 255
    px[i] = Math.round((px[i] ?? 0) * (1 - k) + c[0] * k)
    px[i + 1] = Math.round((px[i + 1] ?? 0) * (1 - k) + c[1] * k)
    px[i + 2] = Math.round((px[i + 2] ?? 0) * (1 - k) + c[2] * k)
    px[i + 3] = 255
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (y < wall) {
        // Round logs laid across: a lit crown, a dark belly, a gap between each, their ends staggered.
        const course = Math.floor((y - 6) / 12)
        const ly = (y - 6) % 12
        const joint = (x + course * 37) % 96 === 0
        if (y < 6) set(x, y, y === 5 ? LOG_GAP : y < 2 ? BEAM : BEAM_HI)
        else if (y >= wall - 4) set(x, y, y === wall - 4 ? BEAM_HI : y === wall - 1 ? LOG_GAP : BEAM)
        else if (ly === 11 || joint) set(x, y, LOG_GAP)
        else if (ly <= 1) set(x, y, LOG_HI)
        else if (ly >= 9) set(x, y, LOG_LO)
        else set(x, y, hash2(Math.floor(x / 3), y, 7) < 0.12 ? LOG_LO : LOGS[(course + Math.floor((x + course * 37) / 96)) % LOGS.length]!)
      } else {
        // Planks running across, their joints staggered row by row.
        const row = Math.floor((y - wall) / 9)
        const ly = (y - wall) % 9
        const lx = (x + row * 43) % 64
        if (ly === 8 || lx === 0) set(x, y, PLANK_GAP)
        else if (ly === 0 && hash2(x, y, 3) < 0.5) set(x, y, PLANK_HI)
        else set(x, y, hash2(Math.floor(x / 5), y, 9) < 0.1 ? PLANK_GAP : PLANKS[(row * 3 + Math.floor((x + row * 43) / 64)) % PLANKS.length]!, hash2(Math.floor(x / 5), y, 9) < 0.1 ? 90 : 255)
      }
    }
  }
  // The wall's shadow on the boards, and the side walls.
  for (let y = wall; y < h; y++) {
    for (let x = 0; x < w; x++) if (y < wall + 5) set(x, y, [30, 14, 6], 90 - (y - wall) * 16)
    for (const x of [0, 1, 2, 3, 4, 5]) {
      set(x, y, x === 5 ? LOG_GAP : x === 4 ? BEAM_HI : BEAM)
      set(w - 1 - x, y, x === 5 ? LOG_GAP : x === 4 ? BEAM_HI : BEAM)
    }
  }
  // The windows: a thick frame with a cross bar, the night behind (the snow falls over it every frame), frost in the corners and snow on the sill.
  for (const mid of F.windows) {
    const left = mid - PANE.w / 2
    for (let y = -3; y < PANE.h + 5; y++) {
      for (let x = -3; x < PANE.w + 3; x++) {
        const inside = x >= 0 && x < PANE.w && y >= 0 && y < PANE.h
        const bar = x === PANE.w / 2 - 1 || x === PANE.w / 2 || y === PANE.h / 2 - 1 || y === PANE.h / 2
        if (!inside || bar) set(left + x, PANE.y + y, y >= PANE.h + 2 ? FRAME : x === -3 || y === -3 ? FRAME_HI : FRAME)
        else {
          const corner = Math.min(x, PANE.w - 1 - x) + Math.min(y, PANE.h - 1 - y)
          set(left + x, PANE.y + y, NIGHT[Math.min(NIGHT.length - 1, Math.floor((y / PANE.h) * NIGHT.length))]!)
          if (corner < 4 && hash2(x, y, 5) < 0.8 - corner * 0.15) set(left + x, PANE.y + y, FROST, 200)
        }
      }
    }
    for (let x = -4; x < PANE.w + 4; x++) {
      set(left + x, PANE.y + PANE.h + 1, SNOW)
      if (hash2(x, mid, 11) < 0.6) set(left + x, PANE.y + PANE.h, SNOW)
    }
  }
  // The big woven rug: a dark edge, a cream band, a green one, then red with gold diamonds.
  const { rug } = F
  for (let y = rug.y - rug.ry; y <= rug.y + rug.ry; y++) {
    for (let x = rug.x - rug.rx; x <= rug.x + rug.rx; x++) {
      const k = Math.sqrt(((x - rug.x) / rug.rx) ** 2 + ((y - rug.y) / rug.ry) ** 2)
      if (k > 1) continue
      const lx = Math.abs((x % 16) - 8)
      const ly = Math.abs((y % 12) - 6)
      if (k > 0.97) set(x, y, RUG.edge)
      else if (k > 0.9) set(x, y, RUG.cream)
      else if (k > 0.86) set(x, y, RUG.green)
      else if (k > 0.82) set(x, y, RUG.cream)
      else if (lx + ly * 1.3 < 2.4) set(x, y, RUG.gold)
      else set(x, y, (x + y) % 2 === 0 && lx + ly * 1.3 < 6 ? RUG.red2 : RUG.red)
    }
  }
  // The doormat, in the doorway.
  for (let y = h - 13; y < h - 1; y++) {
    for (let x = F.door.x + 2; x < F.door.x + F.door.w - 2; x++) {
      const edge = y === h - 13 || y === h - 2 || x === F.door.x + 2 || x === F.door.x + F.door.w - 3
      set(x, y, edge ? MAT.edge : (x + y) % 4 === 0 ? MAT.hi : MAT.green)
    }
  }
  // The fire's light on the boards before the hearth, and the moon's through each window.
  for (let y = wall; y < Math.min(h, wall + 120); y++) {
    for (let x = F.fireplace.x - 120; x < F.fireplace.x + 120; x++) {
      const d = Math.hypot((x - F.fireplace.x) / 1.25, y - wall)
      if (d < 96) set(x, y, [255, 170, 70], Math.round(64 * (1 - d / 96) ** 1.5))
    }
  }
  for (const mid of F.windows) {
    for (let y = wall + 2; y < wall + 46; y++) {
      const run = y - wall
      for (let x = Math.round(mid - 15 + run * 0.3 * (mid < w / 2 ? 1 : -1)); x < mid + 15 + run * 0.3 * (mid < w / 2 ? 1 : -1); x++) set(x, y, [170, 200, 255], Math.round(34 * (1 - run / 46)))
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

/* ---------------- The fire ---------------- */

/** Where the fire burns in the fireplace's picture (found once from its pixels: the bright oranges), room px; null until the picture is in. */
let hearth: { x: number; y: number; w: number; h: number } | null = null

const hearthOf = () => {
  if (hearth) return hearth
  const img = art('fireplace')
  if (!img) return null
  const canvas = createCanvas(img.width, img.height)
  const ctx = context2d(canvas)
  ctx.drawImage(img, 0, 0)
  const data = readPixels(ctx, 0, 0, img.width, img.height)?.data
  let x0 = img.width
  let x1 = -1
  let y0 = img.height
  let y1 = -1
  if (data) {
    for (let y = Math.floor(img.height / 2); y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        const i = (y * img.width + x) * 4
        if (data[i + 3]! > 200 && data[i]! > 225 && data[i + 1]! > 130 && data[i + 2]! < 110) {
          x0 = Math.min(x0, x)
          x1 = Math.max(x1, x)
          y0 = Math.min(y0, y)
          y1 = Math.max(y1, y)
        }
      }
    }
  }
  const left = F.fireplace.x - img.width / 2
  const top = F.fireplace.y - img.height
  // Without readable pixels, the middle of the lower half is where a hearth's fire burns.
  hearth = x1 < 0 ? { x: F.fireplace.x - 12, y: F.fireplace.y - 34, w: 24, h: 18 } : { x: left + x0, y: top + y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
  return hearth
}

const FLAME = ['#fff4b0', '#ffd84a', '#ff9a30', '#f05a20']

/** The fire alive over the picture's still one: tongues that lick up and sparks that rise. */
const drawFire = (ctx: Ctx, camX: number, camY: number, time: number) => {
  const at = hearthOf()
  if (!at) return
  const baseY = at.y + at.h
  for (let i = 0; i < 7; i++) {
    const x = at.x + 2 + ((at.w - 4) * i) / 6
    const tall = 4 + Math.round((0.5 + 0.5 * Math.sin(time * (7 + i * 1.3) + i * 2.1)) * (at.h * 0.55) * (1 - Math.abs(i - 3) / 5))
    for (let k = 0; k < tall; k++) {
      ctx.fillStyle = FLAME[Math.min(FLAME.length - 1, Math.floor((k / tall) * FLAME.length + (i % 2)))]!
      ctx.fillRect(Math.round(x - camX + Math.sin(time * 9 + i + k * 0.7) * 0.8), Math.round(baseY - 3 - k - camY), k < tall / 2 ? 2 : 1, 1)
    }
  }
  if (detail.lean) return
  ctx.fillStyle = '#ffd84a'
  for (let i = 0; i < 5; i++) {
    const life = (time * 0.7 + i * 0.37) % 1
    ctx.globalAlpha = 1 - life
    ctx.fillRect(Math.round(at.x + at.w * hash2(i, Math.floor(time * 0.7 + i * 0.37), 21) - camX), Math.round(baseY - 6 - life * (at.h + 8) - camY), 1, 1)
  }
  ctx.globalAlpha = 1
}

/* ---------------- The ground layer ---------------- */

/** The snowflakes falling outside each window: where each starts (pane px) and its pace. */
const FLAKES = Array.from({ length: 16 }, (_, i) => ({ x: hash2(i, 1, 61) * PANE.w, phase: hash2(i, 2, 61) * 10, speed: 5 + hash2(i, 3, 61) * 7, big: hash2(i, 4, 61) < 0.3 }))

/** How flat a piece's shadow lies under it. */
const SHADOW = 'rgba(40,20,10,0.28)'

const shade = (ctx: Ctx, x: number, y: number, rx: number, ry = Math.max(2, Math.round(rx / 3))) => {
  ctx.beginPath()
  ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** Under everyone: the painted room, the snow outside its windows, the lights along the beam, the fire's flicker on the boards, the small rug before the hearth and every piece's shadow. */
export const drawChaletGround = (ctx: Ctx, camX: number, camY: number, time: number, view: ChaletView) => {
  load()
  ground ??= paintGround()
  ctx.drawImage(ground, -Math.round(camX), -Math.round(camY))
  // Snow outside, behind the cross bars.
  ctx.fillStyle = '#eef4ff'
  for (const mid of F.windows) {
    const left = mid - PANE.w / 2
    for (const [i, f] of FLAKES.entries()) {
      if (detail.lean && i % 2) continue
      const y = (time * f.speed + f.phase * 9) % PANE.h
      const x = (f.x + Math.sin(time * 0.9 + f.phase) * 3 + mid) % PANE.w
      const bar = Math.abs(x - PANE.w / 2) < 1.5 || Math.abs(y - PANE.h / 2) < 1.5
      if (!bar) ctx.fillRect(Math.round(left + x - camX), Math.round(PANE.y + y - camY), f.big ? 2 : 1, f.big ? 2 : 1)
    }
  }
  // The string of lights along the beam: its wire, then the bulbs, each twinkling on its own beat.
  ctx.fillStyle = '#2a1a10'
  for (let i = 0; i < BULBS.length - 1; i++) {
    const a = BULBS[i]!
    const b = BULBS[i + 1]!
    for (let k = 0; k < 8; k++) ctx.fillRect(Math.round(a.x + ((b.x - a.x) * k) / 8 - camX), Math.round(a.y - 2 + ((b.y - a.y) * k) / 8 + Math.sin((k / 8) * Math.PI) * 2 - camY), 2, 1)
  }
  for (const [i, b] of BULBS.entries()) {
    const lit = (time * 1.2 + i * 0.37) % 2 < 1.5
    const x = Math.round(b.x - camX)
    const y = Math.round(b.y - camY)
    if (lit && !detail.lean) {
      ctx.globalAlpha = 0.22
      ctx.fillStyle = b.color
      ctx.fillRect(x - 2, y - 1, 6, 6)
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = lit ? b.color : '#6a4a3a'
    ctx.fillRect(x, y, 2, 3)
    ctx.fillStyle = lit ? '#ffffff' : '#8a6a5a'
    ctx.fillRect(x, y, 1, 1)
  }
  // The fire breathing on the boards.
  const beat = 0.5 + 0.5 * Math.sin(time * 5.3) * Math.sin(time * 2.1 + 1)
  ctx.globalAlpha = 0.05 + 0.06 * beat
  ctx.fillStyle = '#ffb050'
  shade(ctx, F.fireplace.x - camX, F.wall + 26 - camY, 78, 30)
  ctx.globalAlpha = 1
  stand(ctx, 'rug', F.hearthRug.x - camX, F.hearthRug.y + 17 - camY)
  ctx.fillStyle = SHADOW
  for (const [x, y, rx] of [
    [F.tree.x, F.tree.y, 22],
    [F.sofa.x, F.sofa.y, 32],
    [F.cookies.x, F.cookies.y, 13],
    [F.stand.x, F.stand.y, 21],
    [F.lectern.x, F.lectern.y, 14],
    [F.mailSack.x, F.mailSack.y, 15],
    [F.globe.x, F.globe.y, 10],
    [F.coatRack.x, F.coatRack.y, 9],
    [F.sled.x, F.sled.y, 11],
    [F.armchair.x, F.armchair.y, 19],
    [F.lantern.x, F.lantern.y, 9],
    [F.horse.x, F.horse.y, 20],
    [F.train.x, F.train.y, 21],
    [F.host.x, F.host.y, 8],
    ...F.poinsettias.map((p) => [p.x, p.y, 12] as const),
  ] as const)
    shade(ctx, x - camX, y - camY, rx)
  for (const p of F.presents) {
    const s = presentSprite(p.box as ChaletBoxId, view.opened.has(p.box as ChaletBoxId))
    shade(ctx, p.x - camX, p.y - camY, Math.round(s.width / 2), 2)
  }
  shade(ctx, F.ditto.x - camX, F.ditto.y - camY, 8, 2)
}

/* ---------------- What happens in the room ---------------- */

/** The room's little events, each the room's clock (s) when it started (-Infinity: never): the easter eggs set them. */
const fx = { snores: [] as number[], woke: -Infinity, ditto: -Infinity, kecleon: -Infinity, globe: -Infinity, radio: -Infinity, opened: new Map<ChaletBoxId, number>() }

/** How long Snorlax stays awake once poked enough, the Ditto shows itself and Kecleon steps out (s). */
const AWAKE = 6
const SHOWN = 4.5
/** Pokes that wake Snorlax. */
export const SNORLAX_POKES = 4

/**
 * An easter egg used at the room's clock `time`: Snorlax snores (and, poked
 * `SNORLAX_POKES` times in a row, wakes for a while), the Ditto drops its
 * disguise, Kecleon shows itself, the globe is shaken, the radio plays.
 * Whether it did the big thing (Snorlax woke): what its line says.
 */
export const playChaletEgg = (id: ChaletEggId, time: number): boolean => {
  if (id === 'snorlax') {
    if (time - fx.woke < AWAKE) return true
    fx.snores = [...fx.snores.filter((t) => time - t < 8), time]
    if (fx.snores.length < SNORLAX_POKES) return false
    fx.snores = []
    fx.woke = time
    return true
  }
  if (id === 'ditto') fx.ditto = time
  if (id === 'kecleon') fx.kecleon = time
  if (id === 'globe') fx.globe = time
  if (id === 'radio') fx.radio = time
  return false
}

/** A box was just opened: it bursts where it stands for a moment. */
export const chaletOpenedFx = (box: ChaletBoxId, time: number) => void fx.opened.set(box, time)

/* ---------------- Pieces ---------------- */

/** The cookies' picture with some eaten: the plate's cookie pixels gone left to right as the event goes (`eaten`, 0 to 1), a few crumbs left. Cached per step. */
const plates = new Map<number, HTMLCanvasElement>()

const cookiesArt = (eaten: number) => {
  const img = art('cookies')
  if (!img) return null
  const step = Math.round(Math.min(1, Math.max(0, eaten)) * 8)
  const cached = plates.get(step)
  if (cached) return cached
  const canvas = createCanvas(img.width, img.height)
  const ctx = context2d(canvas)
  ctx.drawImage(img, 0, 0)
  const got = readPixels(ctx, 0, 0, img.width, img.height)
  if (got && step > 0) {
    const d = got.data
    // The cookies: warm browns on the plate, in the picture's top half (the table's own wood is darker and redder).
    const cookie = (i: number) => d[i + 3]! > 200 && d[i]! > 150 && d[i]! < 235 && d[i + 1]! > 95 && d[i + 1]! < 190 && d[i + 2]! < 130 && d[i]! - d[i + 2]! > 60
    const plate: number[] = []
    for (let y = 0; y < Math.floor(img.height / 2); y++) for (let x = 0; x < Math.floor(img.width * 0.62); x++) if (cookie((y * img.width + x) * 4)) plate.push(y * img.width + x)
    plate.sort((a, b) => (a % img.width) - (b % img.width))
    for (const p of plate.slice(0, Math.floor((plate.length * step) / 8))) {
      const crumb = hash2(p, step, 31) < 0.08
      d[p * 4] = crumb ? 190 : 236
      d[p * 4 + 1] = crumb ? 140 : 236
      d[p * 4 + 2] = crumb ? 80 : 244
    }
    ctx.putImageData(got, 0, 0)
  }
  plates.set(step, canvas)
  return canvas
}

const Z = ['111', '..1', '.1.', '1..', '111']

/** A snore's "z" floating up from Snorlax. */
const drawZ = (ctx: Ctx, x: number, y: number, size: number, alpha: number) => {
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#ffffff'
  Z.forEach((row, ry) => [...row].forEach((c, rx) => c === '1' && ctx.fillRect(Math.round(x) + rx * size, Math.round(y) + ry * size, size, size)))
  ctx.globalAlpha = 1
}

/** A burst of sparkles where a box was just opened. */
const drawBurst = (ctx: Ctx, x: number, y: number, age: number) => {
  if (age > 1.2) return
  ctx.fillStyle = age < 0.4 ? '#ffffff' : '#fff088'
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const r = 4 + age * 26
    ctx.globalAlpha = 1 - age / 1.2
    ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 6 + Math.sin(a) * r * 0.6 - age * 8), 2, 2)
  }
  ctx.globalAlpha = 1
}

const at = (ctx: Ctx, draw: (ctx: Ctx) => void, camX: number, camY: number) => {
  ctx.save()
  ctx.translate(-Math.round(camX), -Math.round(camY))
  draw(ctx)
  ctx.restore()
}

/**
 * The room's standing pieces for `view`, each sorted by its feet among the
 * walkers: the furniture, the presents (wrapped, or torn open and empty), the
 * golden one on its stand (its tag hanging while it's locked), the Ditto's
 * box, Kecleon against the tree, Snorlax on the sofa and Delibird by its list.
 */
export const chaletPieces = (view: ChaletView): Piece[] => {
  load()
  const piece = (y: number, draw: (ctx: Ctx, time: number) => void): Piece => ({ y, draw: (ctx, camX, camY, time) => at(ctx, (c) => draw(c, time), camX, camY) })
  const prop = (id: ArtId, p: Point, y = p.y) => piece(y, (ctx) => stand(ctx, id, p.x, p.y))
  const golden = view.opened.has(GOLDEN_BOX)
  return [
    // Against the back wall: sorted behind anyone on the floor.
    prop('fireplace', F.fireplace, F.wall + 1),
    piece(F.wall + 2, (ctx, time) => drawFire(ctx, 0, 0, time)),
    prop('radio', F.radio, F.wall + 2),
    piece(F.wall + 3, (ctx, time) => {
      // The radio playing: notes drifting up.
      const age = time - fx.radio
      if (age < 0 || age > 5) return
      ctx.fillStyle = '#fff6dc'
      for (let i = 0; i < 3; i++) {
        const life = (age * 0.6 + i / 3) % 1
        ctx.globalAlpha = (1 - life) * Math.min(1, 5 - age)
        const x = Math.round(F.radio.x - 6 + i * 6 + Math.sin(age * 3 + i) * 2)
        const y = Math.round(F.radio.y - 40 - life * 14)
        ctx.fillRect(x, y, 1, 4)
        ctx.fillRect(x - 1, y + 3, 2, 2)
        ctx.fillRect(x + 1, y, 2, 1)
      }
      ctx.globalAlpha = 1
    }),
    prop('logs', F.logs, F.wall + 2),
    prop('tree', F.tree),
    piece(F.tree.y + 0.5, (ctx, time) => {
      // Kecleon, the tree's color until it's found: only its stripe gives it away.
      const s = loadedSprites(F.kecleon.dex)
      if (!s) return
      const shown = time - fx.kecleon < SHOWN
      const k = F.kecleon
      if (shown) drawPokemon(ctx, s, 'Idle', k.facing, time, k.x, k.y)
      else drawPokemon(ctx, s, 'Idle', k.facing, 0, k.x, k.y, { alpha: 0.5 + 0.08 * Math.sin(time * 1.3), tint: { color: '#1c4a2c', amount: 0.82 } })
    }),
    prop('sofa', F.sofa),
    piece(F.sofa.y + 0.5, (ctx, time) => {
      // Snorlax asleep on the cushions (SpriteCollab's Sleep sheet: two frames of breathing), or awake and looking round.
      const awake = time - fx.woke < AWAKE
      const { x, y } = F.snorlax
      const s = loadedSprites(F.snorlax.dex)
      if (awake && s) return drawPokemon(ctx, s, 'Idle', 0, time, x, y + 2)
      const img = art('snorlax-sleep')
      if (img) ctx.drawImage(img, Math.floor((time * 0.9) % 2) * 40, 0, 40, 24, x - 20, y - 20, 40, 24)
      if (detail.lean) return
      const snore = fx.snores.length ? Math.max(...fx.snores) : -Infinity
      const loud = time - snore < 1.6
      for (let i = 0; i < (loud ? 3 : 2); i++) {
        const life = (time * (loud ? 0.9 : 0.45) + i / 3) % 1
        drawZ(ctx, x + 12 + life * 10 + i * 2, y - 24 - life * (loud ? 22 : 14), loud && i === 0 ? 2 : 1, 1 - life)
      }
    }),
    piece(F.cookies.y, (ctx) => {
      const img = cookiesArt(view.eaten)
      if (img) ctx.drawImage(img, Math.round(F.cookies.x - img.width / 2), F.cookies.y - img.height)
    }),
    prop('stand', F.stand),
    piece(F.stand.y + 0.5, (ctx, time) => {
      const s = presentSprite(GOLDEN_BOX, golden)
      const x = Math.round(F.stand.x - s.width / 2)
      const y = F.stand.y - 20 - s.height
      ctx.drawImage(s, x, y)
      if (view.locked && !golden) ctx.drawImage(goldenTag(), x + s.width - 6, y + 9 + Math.round(Math.sin(time * 1.6) * 0.6))
      const opened = fx.opened.get(GOLDEN_BOX)
      if (opened !== undefined) drawBurst(ctx, F.stand.x, y + s.height, time - opened)
    }),
    piece(F.globe.y, (ctx, time) => {
      // Shaken, the globe rocks on its table.
      const age = time - fx.globe
      const rock = age >= 0 && age < 1.2 ? Math.round(Math.sin(age * 22) * 2 * (1 - age / 1.2)) : 0
      stand(ctx, 'globe', F.globe.x + rock, F.globe.y)
      if (age < 0 || age > 3.5) return
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 6; i++) {
        const life = (age * 0.8 + i / 6) % 1
        ctx.fillRect(Math.round(F.globe.x - 6 + hash2(i, 3, 17) * 12), Math.round(F.globe.y - 36 + life * 10), 1, 1)
      }
    }),
    prop('list', F.lectern),
    prop('mailSack', F.mailSack),
    prop('coatRack', F.coatRack),
    prop('sled', F.sled),
    prop('armchair', F.armchair),
    prop('lantern', F.lantern),
    prop('horse', F.horse),
    prop('train', F.train, F.train.y - 6),
    ...F.poinsettias.map((p) => prop('poinsettia', p)),
    piece(F.host.y, (ctx, time) => {
      const s = loadedSprites(F.host.dex)
      if (s) drawPokemon(ctx, s, 'Idle', F.host.facing, time, F.host.x, F.host.y)
    }),
    ...F.presents.map((p) =>
      piece(p.y, (ctx, time) => {
        const box = p.box as ChaletBoxId
        const s = presentSprite(box, view.opened.has(box))
        ctx.drawImage(s, Math.round(p.x - s.width / 2), p.y - s.height)
        const opened = fx.opened.get(box)
        if (opened !== undefined) drawBurst(ctx, p.x, p.y, time - opened)
      }),
    ),
    piece(F.ditto.y, (ctx, time) => {
      // The box that blinks: found, it's a Ditto for a while.
      const s = loadedSprites(F.ditto.dex)
      const { x, y } = F.ditto
      if (time - fx.ditto < SHOWN && s) return drawPokemon(ctx, s, 'Idle', 0, time, x, y)
      const box = dittoBoxSprite()
      const left = Math.round(x - box.width / 2)
      const top = y - box.height
      ctx.drawImage(box, left, top)
      // Its face shows for a blink now and then: two dots and a line.
      const beat = time % 5.5
      if (beat > 0.5 || (beat > 0.18 && beat < 0.3)) return
      ctx.fillStyle = '#382058'
      ctx.fillRect(left + 4, top + box.height - 8, 1, 1)
      ctx.fillRect(left + box.width - 6, top + box.height - 8, 1, 1)
      ctx.fillRect(left + 5, top + box.height - 6, box.width - 11, 1)
    }),
  ]
}

/* ---------------- Overhead ---------------- */

/** The tree's own lights, twinkling over the picture's painted ones: where each sits on the tree (from its foot) and its color. */
const TREE_LIGHTS = Array.from({ length: 16 }, (_, i) => {
  const up = 22 + hash2(i, 1, 51) * 74
  const spread = (1 - (up - 16) / 92) * 30
  return { dx: (hash2(i, 2, 51) - 0.5) * 2 * spread, up, color: BULB_COLORS[i % BULB_COLORS.length]!, phase: hash2(i, 3, 51) * 6 }
})

let dusk: HTMLCanvasElement | null = null

/** The room's warm dusk: darker toward the corners, so the fire and the lights carry the room. Painted once. */
const duskOf = () => {
  if (dusk) return dusk
  dusk = createCanvas(F.w, F.h)
  const ctx = context2d(dusk)
  const g = ctx.createRadialGradient(F.w / 2, F.h * 0.45, 60, F.w / 2, F.h * 0.45, 260)
  g.addColorStop(0, 'rgba(40,16,30,0)')
  g.addColorStop(1, 'rgba(40,16,30,0.42)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, F.w, F.h)
  return dusk
}

/** Over everyone: the room's dusk, the tree's twinkling lights and its star, and the golden present's glints while it waits. */
export const drawChaletOverhead = (ctx: Ctx, camX: number, camY: number, time: number, view: ChaletView) => {
  ctx.drawImage(duskOf(), -Math.round(camX), -Math.round(camY))
  if (detail.lean) return
  for (const l of TREE_LIGHTS) {
    const k = (time * 0.8 + l.phase) % 3
    if (k > 1.6) continue
    const x = Math.round(F.tree.x + l.dx - camX)
    const y = Math.round(F.tree.y - l.up - camY)
    ctx.globalAlpha = 0.25
    ctx.fillStyle = l.color
    ctx.fillRect(x - 1, y - 1, 3, 3)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x, y, 1, 1)
  }
  if (view.opened.has(GOLDEN_BOX)) return
  ctx.fillStyle = '#fffbe0'
  for (let i = 0; i < 5; i++) {
    const life = (time * 0.6 + i * 0.2) % 1
    if (life > 0.5) continue
    const x = Math.round(F.stand.x - 12 + hash2(i, Math.floor(time * 0.6 + i * 0.2), 91) * 24 - camX)
    const y = Math.round(F.stand.y - 46 + hash2(i, Math.floor(time * 0.6 + i * 0.2), 92) * 22 - camY)
    const arm = life < 0.25 ? 2 : 1
    ctx.fillRect(x - arm, y, arm * 2 + 1, 1)
    ctx.fillRect(x, y - arm, 1, arm * 2 + 1)
  }
}

/** Where a label over a spot at `at` floats (world px, its bottom): over the piece the spot belongs to. */
export const chaletLabelTop = (at: Point): number => {
  const near = (p: Point, r = 26) => Math.hypot(p.x - at.x, p.y - at.y) < r
  // The door's label sits on the doormat, clear of the boxes on the rug.
  if (at.y > F.h - 24) return F.h - 15
  if (near(F.stand, 20)) return F.stand.y - 56
  if (near(F.fireplace, 30)) return F.fireplace.y - 60
  if (near(F.sofa, 30)) return F.sofa.y - 46
  if (near(F.lectern, 22)) return F.lectern.y - 48
  if (near(F.host, 22)) return F.host.y - 40
  if (near(F.mailSack, 22)) return F.mailSack.y - 30
  if (near(F.radio, 24) || near(F.cookies, 22) || near(F.globe, 24)) return at.y - 54
  return at.y - 32
}

/** Every box id, for whoever draws them all (the opening scene's preload). */
export const CHALET_ART_BOXES = CHALET_BOX_IDS
