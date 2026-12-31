import { assetUrl } from '../assets'
import type { Point, Shape, TownRoomId } from '../data/realmMap'
import { REALM_ROOMS } from '../data/realmMap'
import { NATAL_TREE } from '../data/realmNatal'
import { artImages, canvasCache, context2d, createCanvas } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { drawNatalPic, drawSleighTeam, loadSleighArt, loadWinterArt, type TreeStage } from './natalMeadow'
import type { Piece } from './plaza'
import { detail, safeShare } from './quality'
import { loadWinterTwins, realmWinter } from './realmNatalArt'
import { drawGroveGround, drawGroveOverhead, grovePieces } from './realmNatalGrove'
import { NATAL_LAYOUT, type NatalRoom, type Strand } from './realmNatalLayout'
import { drawLifeGround, drawLifeOverhead, drawLifeSnow } from './realmNatalLife'
import { drawStaff } from './realmNatalStaff'
import { pierPieces } from './realmNatalPier'
import { drawRestPiece, loadRestArt, restOf } from './realmNatalRest'
import { drawRoomGround, drawRoomOverhead, loadRoomArt, roomPieces } from './realmNatalRooms'
import { drawVillageGround, loadVillageArt, villagePieces } from './realmNatalPlaza'
import { loadTreeArt, treeGlows, treePiece, treeTie } from './realmNatalTree'
import { TOWN_LAYOUT } from './realmLayout'
import { loadedSprites, loadSpecies } from './sprites'

/**
 * Natal 2026 in the Poké Realm's town, drawn over and among what the town
 * already draws (`ui/realm.ts` calls here beside `render/realmArt.ts`): the
 * decoration standing in each room (`render/realmNatalLayout.ts`), the
 * community tree on the plaza (`render/realmNatalTree.ts`), strings of lights,
 * the walls dressed indoors, the lights that blink by night, the Hora do
 * Realm's Nevasca and, on the Christmas Night, Delibird's sleigh crossing the
 * sky. The snow on the ground and on the roofs is the town's own art's
 * (`realmNatalGround.ts`, `realmNatalArt.ts`); what lives in every room
 * alike (footprints, breath, smoke, the hour's weather, the night's dark and
 * its pools of light, the staff's hats) is `render/realmNatalLife.ts`, called
 * from the three passes here.
 *
 * Everything reads `realmWinter`, set once a frame by `dressRealm`: off, every
 * function here returns at once and the town is what it was, but for the few
 * pieces left standing through the grace (`realmWinter.rest`,
 * `render/realmNatalRest.ts`). A lean frame
 * (`render/quality.ts`) sheds the glows and thins what falls.
 */

type Ctx = CanvasRenderingContext2D

/** What the screen knows of today, for the town's dress. */
export type RealmDress = {
  /** The winter is up (the opening day through `NATAL_DECOR.to`). */
  winter: boolean
  /** The decoration is down but the event's last pieces still stand (the grace). */
  rest: boolean
  /** How deep the snow lies (`snowDepth`). */
  depth: number
  /** The device's night: the lights are lit. */
  night: boolean
  /** The Christmas Night. */
  eve: boolean
  stage: TreeStage
  /** The event day, 0 the opening day. */
  day: number
  /** The Nevasca blows in this room now. */
  blizzard: boolean
  me: Point | null
}

let loaded = false
let loadedRest = false

/** Dresses the town for this frame; with `winter` off nothing of Natal draws. */
export const dressRealm = (d: RealmDress) => {
  realmWinter.on = d.winter
  realmWinter.rest = d.rest && !d.winter
  realmWinter.depth = d.depth
  realmWinter.night = d.winter && d.night
  realmWinter.eve = d.winter && d.eve
  realmWinter.stage = d.stage
  realmWinter.day = d.day
  realmWinter.blizzard = d.winter && d.blizzard
  realmWinter.me = d.me
  if (d.winter && !loaded) {
    loaded = true
    loadWinterTwins()
    loadWinterArt()
    loadTreeArt()
    loadRoomArt()
    loadVillageArt()
    for (const room of Object.values(NATAL_LAYOUT)) for (const f of room.figures) void loadSpecies(f.dex).catch(() => {})
  }
  if (realmWinter.rest && !loadedRest) {
    loadedRest = true
    loadRestArt()
    loadSleighArt()
    for (const f of restOf('trail').figures) void loadSpecies(f.dex).catch(() => {})
  }
}

/** What the decoration adds to a room's solid ground while the winter is up. */
export const winterSolids = (room: TownRoomId): readonly Shape[] => NATAL_LAYOUT[room].solids

/** What the pieces left standing through the grace add to it. */
export const restSolids = (room: TownRoomId): readonly Shape[] => restOf(room).solids

/* ---------------- Strings of lights ---------------- */

const BULBS = [
  { lit: '#ff5a4a', rest: '#b8303a', glow: '255,90,74' },
  { lit: '#ffd84a', rest: '#c8962a', glow: '255,216,74' },
  { lit: '#5fe07a', rest: '#2a9a4c', glow: '95,224,122' },
  { lit: '#5ab4ff', rest: '#3468c8', glow: '90,180,255' },
] as const
const WIRE = '#174428'

/** Where a string runs: its far end (the tree's tie for the maypole's; null before the giant is lit). */
const endOf = (s: Strand): Point | null => (s.to === 'tree' ? treeTie() : s.to)

/** A string's points a bulb hangs at, every `every` px along it, each with the wire's height there. */
const along = (from: Point, to: Point, sag: number, every: number) => {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const n = Math.max(2, Math.round(length / every))
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n
    return { x: Math.round(from.x + (to.x - from.x) * k), y: Math.round(from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * sag) }
  })
}

/** Whether the lights are lit: by night, and all the Christmas Night long. */
const lit = () => realmWinter.night || realmWinter.eve

const drawStrand = (ctx: Ctx, s: Strand, seed: number, camX: number, camY: number, time: number) => {
  const to = endOf(s)
  if (!to) return
  ctx.fillStyle = WIRE
  for (const p of along(s.from, to, s.sag, 1)) ctx.fillRect(p.x - camX, p.y - camY, 1, 1)
  const on = lit()
  const beat = Math.floor(time * 2.2)
  for (const [i, p] of along(s.from, to, s.sag, 9).entries()) {
    if (i === 0) continue
    const color = BULBS[(i + seed) % BULBS.length]!
    const shining = on ? detail.lean || (i + seed + beat) % 3 !== 0 : (i * 5 + seed + beat) % 9 === 0
    ctx.fillStyle = shining ? color.lit : color.rest
    ctx.fillRect(p.x - camX - 1, p.y - camY + 1, 2, 3)
    if (shining && on) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(p.x - camX - 1, p.y - camY + 1, 1, 1)
    }
  }
}

/* ---------------- The walls, indoors ---------------- */

const wreaths = artImages<'wreath'>(() => assetUrl('furniture/xmasWreath.png'))
const wreathArt = canvasCache<'wreath', HTMLCanvasElement>()
const wreath = () => {
  let c = wreathArt.get('wreath')
  if (!c) {
    const copy = wreaths.copy('wreath')
    if (copy) wreathArt.set('wreath', (c = copy))
  }
  return c ?? null
}

/** A garland's pine, light to dark, and its bows. */
const PINE = ['#3f9a52', '#2a7a40', '#17542c'] as const
const BOW = { red: '#d83a3a', dark: '#8a1c28' } as const

/** One swag of garland is this wide (px) and hangs this low in its middle. */
const SWAG = { w: 48, sag: 6 } as const

const garlandArt = canvasCache<number, HTMLCanvasElement>()

/** A garland `w` px long: swags of pine tied up with red bows (its bulbs are drawn live, they blink). */
const garland = (w: number) => {
  let c = garlandArt.get(w)
  if (c) return c
  c = createCanvas(w, SWAG.sag + 9)
  const g = context2d(c)
  const swags = Math.max(1, Math.round(w / SWAG.w))
  const span = w / swags
  for (let x = 0; x < w; x++) {
    const y = Math.round(Math.sin(((x % span) / span) * Math.PI) * SWAG.sag)
    const r = hash2(x, 3, 1226)
    g.fillStyle = PINE[2]
    g.fillRect(x, y, 1, 5)
    g.fillStyle = PINE[1]
    g.fillRect(x, y + 1, 1, 3)
    if (r < 0.5) {
      g.fillStyle = PINE[0]
      g.fillRect(x, y + 1 + Math.floor(r * 4), 1, 1)
    }
    // A needle's tip sticking out, above or below.
    if (r > 0.72) {
      g.fillStyle = PINE[1]
      g.fillRect(x, r > 0.86 ? y - 1 : y + 5, 1, 1)
    }
  }
  for (let i = 0; i <= swags; i++) {
    const x = Math.min(w - 4, Math.max(3, Math.round(i * span)))
    g.fillStyle = BOW.dark
    g.fillRect(x - 3, 0, 7, 4)
    g.fillRect(x - 1, 4, 3, 3)
    g.fillStyle = BOW.red
    g.fillRect(x - 2, 1, 2, 2)
    g.fillRect(x + 1, 1, 2, 2)
    g.fillRect(x, 4, 1, 2)
  }
  garlandArt.set(w, c)
  return c
}

/** Snow on a café window's sill and frost in its corners; by night the panes go dark, with a few stars. */
const drawWindow = (ctx: Ctx, wx: number, camX: number, camY: number, time: number) => {
  const left = wx - 18 - camX
  const top = 12 - camY
  if (realmWinter.night) {
    ctx.fillStyle = '#1e2a5a'
    for (const [dx, dy] of [[2, 2], [18, 2], [2, 13], [18, 13]] as const) ctx.fillRect(left + dx, top + dy, 15, 10)
    ctx.fillStyle = '#fff4c0'
    ctx.fillRect(left + 7, top + 5, 1, 1)
    ctx.fillRect(left + 26, top + 8, 1, 1)
    ctx.fillRect(left + 22, top + 16, 1, 1)
  }
  // Flakes drifting down past the glass.
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 5; i++) {
    const x = 3 + Math.floor(hash2(i, wx, 1227) * 28)
    const y = 3 + Math.floor((hash2(i, wx, 1228) * 19 + time * (5 + i)) % 19)
    if (x !== 17 && y !== 12) ctx.fillRect(left + x, top + y, 1, 1)
  }
  // Frost in the corners and snow piled on the sill.
  ctx.fillStyle = '#e4f0fb'
  for (const [dx, dy, w] of [[2, 2, 3], [2, 3, 1], [31, 2, 3], [33, 3, 1], [2, 21, 4], [29, 21, 5]] as const) ctx.fillRect(left + dx, top + dy, w, 1)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(left - 1, top + 23, 38, 2)
  ctx.fillRect(left + 3, top + 22, 9, 1)
  ctx.fillRect(left + 20, top + 22, 12, 1)
  ctx.fillStyle = '#c6d5ea'
  ctx.fillRect(left - 1, top + 25, 38, 1)
}

const drawWall = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  const wall = (NATAL_LAYOUT[room] as NatalRoom).wall
  if (!wall) return
  for (const wx of wall.windows) drawWindow(ctx, wx, camX, camY, time)
  const beat = Math.floor(time * 2.2)
  for (const g of wall.garlands) {
    const w = g.x1 - g.x0
    ctx.drawImage(garland(w), g.x0 - camX, g.y - camY)
    const swags = Math.max(1, Math.round(w / SWAG.w))
    const span = w / swags
    for (let x = 8, i = 0; x < w - 4; x += 12, i++) {
      const color = BULBS[i % BULBS.length]!
      const shining = detail.lean || (i + beat) % 3 !== 0
      const y = Math.round(Math.sin(((x % span) / span) * Math.PI) * SWAG.sag) + 4
      ctx.fillStyle = shining ? color.lit : color.rest
      ctx.fillRect(g.x0 + x - camX, g.y + y - camY, 2, 3)
      if (shining) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(g.x0 + x - camX, g.y + y - camY, 1, 1)
      }
    }
  }
  const art = wreath()
  if (art) for (const p of wall.wreaths) ctx.drawImage(art, Math.round(p.x - camX - art.width / 2), Math.round(p.y - camY - art.height / 2))
}

/* ---------------- Under everyone ---------------- */

const SHADOW = 'rgba(30,40,30,0.3)'

const shade = (ctx: Ctx, x: number, y: number, rx: number, ry: number) => {
  ctx.beginPath()
  ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

/** The shadows of a room's standing pictures and Pokémon. */
const shadeFeet = (ctx: Ctx, { props, figures }: Pick<NatalRoom, 'props' | 'figures'>, camX: number, camY: number) => {
  ctx.fillStyle = SHADOW
  for (const p of props) {
    if (p.pic === 'team') {
      shade(ctx, p.x - camX + 2, p.y - camY, 20, 4)
      shade(ctx, p.x - camX + 36, p.y - camY - 1, 9, 3)
      shade(ctx, p.x - camX + 60, p.y - camY - 1, 9, 3)
    } else shade(ctx, p.x - camX, p.y - camY, p.pic === 'snowman' ? 9 : 12, 3)
  }
  for (const f of figures) shade(ctx, f.x - camX, f.y - camY, 7, 3)
}

/** Under everyone: the decoration's shadows, and indoors the wall's dress. */
export const drawNatalGround = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  if (realmWinter.rest) {
    const rest = restOf(room)
    shadeFeet(ctx, rest, camX, camY)
    for (const p of rest.pieces) shade(ctx, p.x - camX, p.y - camY - 2, p.art === 'tree' ? 15 : 12, 4)
    return
  }
  if (!realmWinter.on) return
  drawWall(ctx, room, camX, camY, time)
  drawRoomGround(ctx, room, camX, camY, time)
  if (room === 'trail') drawGroveGround(ctx, camX, camY)
  shadeFeet(ctx, NATAL_LAYOUT[room], camX, camY)
  if (room === 'plaza') drawVillageGround(ctx, camX, camY, time, REALM_ROOMS.plaza.w, REALM_ROOMS.plaza.h)
  drawLifeGround(ctx, room, camX, camY, time)
}

/* ---------------- Among the walkers ---------------- */

/** A mound of snow a buried Pokémon peeks out of: 1 the light, 2 the snow, 3 its shade. */
const BURIED = ['....1111....', '..11222211..', '.1222222221.', '122222222223', '.3333333333.']
const mound = canvasCache<'mound', HTMLCanvasElement>()
const moundArt = () => {
  let c = mound.get('mound')
  if (!c) {
    c = createCanvas(12, BURIED.length)
    const g = context2d(c)
    const ink: Record<string, string> = { 1: '#ffffff', 2: '#f2f6fc', 3: '#c6d5ea' }
    BURIED.forEach((row, y) => [...row].forEach((ch, x) => ink[ch] && ((g.fillStyle = ink[ch]!), g.fillRect(x, y, 1, 1))))
    mound.set('mound', c)
  }
  return c
}

const pieceLists = new Map<TownRoomId, readonly Piece[]>()
const restLists = new Map<TownRoomId, readonly Piece[]>()

/** A room's pieces left standing through the grace. */
const restPieces = (room: TownRoomId): readonly Piece[] => {
  let list = restLists.get(room)
  if (!list) {
    const rest = restOf(room)
    restLists.set(room, (list = [...standing(rest), ...rest.pieces.map((p): Piece => ({ y: p.y, draw: (ctx, camX, camY) => drawRestPiece(ctx, p, camX, camY) }))]))
  }
  return list
}

/** The lobby's pictures and the Pokémon standing in a room. */
const standing = ({ props, figures }: Pick<NatalRoom, 'props' | 'figures'>): Piece[] => [
  ...props.map(
    (p): Piece => ({
      y: p.y,
      draw: (ctx, camX, camY, time) => {
        if (p.pic === 'team') drawSleighTeam(ctx, Math.round(p.x - camX), Math.round(p.y - camY), time, false, false)
        else drawNatalPic(ctx, p.pic, p.x - camX, p.y - camY, time, 1, p.x)
      },
    }),
  ),
  ...figures.map(
    (f): Piece => ({
      y: f.y,
      draw: (ctx, camX, camY, time) => {
        const s = loadedSprites(f.dex)
        if (!s) return
        drawStaff(ctx, s, f, time, Math.round(f.x - camX), Math.round(f.y - camY))
        if (f.buried) ctx.drawImage(moundArt(), Math.round(f.x - camX) - 6, Math.round(f.y - camY) - 3)
      },
    }),
  ),
]

/** A room's standing decoration, sorted by its feet among the walkers like the town's pieces; empty outside the winter but for what the grace leaves. */
export const natalPieces = (room: TownRoomId): readonly Piece[] => {
  if (realmWinter.rest) return restPieces(room)
  if (!realmWinter.on) return NONE
  let list = pieceLists.get(room)
  if (list) return list
  const { strands } = NATAL_LAYOUT[room]
  list = [
    ...(room === 'plaza' ? [treePiece(), ...villagePieces()] : []),
    ...(room === 'pier' ? pierPieces(drawStrand) : []),
    ...standing(NATAL_LAYOUT[room]),
    ...(strands as readonly Strand[]).map((s, i): Piece => ({ y: s.y, draw: (ctx, camX, camY, time) => drawStrand(ctx, s, i * 2, camX, camY, time) })),
    ...roomPieces(room),
    ...(room === 'trail' ? grovePieces() : []),
  ]
  pieceLists.set(room, list)
  return list
}

const NONE: readonly Piece[] = []

/* ---------------- Over everyone ---------------- */

const glowArt = canvasCache<string, HTMLCanvasElement>()

/** A pool of light for the night to add back: three bands of a round glow, no gradient. */
const glow = (r: number, color: string) => {
  const key = `${r}:${color}`
  let c = glowArt.get(key)
  if (c) return c
  c = createCanvas(r * 2, r * 2)
  const g = context2d(c)
  for (let y = 0; y < r * 2; y++) {
    for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r
      if (d > 1) continue
      g.fillStyle = `rgba(${color},${d < 0.35 ? 0.3 : d < 0.68 ? 0.17 : 0.08})`
      g.fillRect(x, y, 1, 1)
    }
  }
  glowArt.set(key, c)
  return c
}

/** Pools this wide and wider are the night's own, baked steady (`render/realmNatalNight.ts`): only the small ones blink here. */
const STEADY = 20

/**
 * The lights that blink over the town's night, added over it (the dark and
 * every steady pool are `render/realmNatalNight.ts`'s, which leaves the
 * context adding): the community tree's bulbs and star, and the strings'.
 */
const drawNightBlink = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, w: number, h: number, time: number) => {
  const put = (x: number, y: number, r: number, color: string) => {
    if (x + r < 0 || y + r < 0 || x - r > w || y - r > h) return
    ctx.drawImage(glow(r, color), Math.round(x - r), Math.round(y - r))
  }
  if (room === 'plaza') for (const g of treeGlows(camX, camY, time)) if (g.r < STEADY) put(g.x, g.y, g.r, g.color)
  if (!detail.lean) {
    const beat = Math.floor(time * 2.2)
    for (const [n, s] of (NATAL_LAYOUT[room].strands as readonly Strand[]).entries()) {
      const to = endOf(s)
      if (!to) continue
      for (const [i, p] of along(s.from, to, s.sag, 9).entries()) if (i > 0 && (i + n * 2 + beat) % 3 === 0) put(p.x - camX, p.y - camY + 2, 5, BULBS[(i + n * 2) % BULBS.length]!.glow)
    }
  }
}

/** The Nevasca: the air goes white, gusts sweep across in bands and the snow drives by on the wind. */
const drawBlizzard = (ctx: Ctx, w: number, h: number, time: number) => {
  ctx.fillStyle = 'rgba(236,243,252,0.26)'
  ctx.fillRect(0, 0, w, h)
  const share = (detail.lean ? 0.5 : 1) * safeShare(detail.safe)
  // Gusts: long pale streaks crossing the view, each on its own row and pace.
  if (!detail.lean) {
    ctx.fillStyle = 'rgba(255,255,255,0.32)'
    for (let i = 0; i < 9; i++) {
      const speed = 150 + hash2(i, 1, 1230) * 110
      const long = 50 + Math.round(hash2(i, 2, 1230) * 70)
      const x = Math.round(((hash2(i, 3, 1230) * (w + 400) + time * speed) % (w + 400)) - 200)
      const y = Math.round(hash2(i, 4, 1230) * h + Math.sin(time * 0.9 + i) * 6)
      ctx.fillRect(x, y, long, 1)
      ctx.fillRect(x + 12, y + 2, Math.round(long * 0.6), 1)
    }
  }
  const count = Math.round(((w * h) / 210) * share)
  const span = h + 24
  const wide = w + 60
  for (const big of [false, true]) {
    ctx.fillStyle = big ? '#ffffff' : '#e4f0fb'
    for (let i = 0; i < count; i++) {
      if (hash2(i, 2, 1229) < 0.45 !== big) continue
      const speed = 80 + hash2(i, 1, 1229) * 70
      const gust = Math.sin(time * 0.7 + hash2(i, 6, 1229) * 6) * 12
      const y = Math.round(((hash2(i, 3, 1229) * span + time * speed * 0.5) % span) - 12)
      const x = Math.round(((hash2(i, 4, 1229) * wide + time * speed + gust) % wide) - 30)
      ctx.fillRect(x, y, big ? 4 : 2, 1)
      if (big) ctx.fillRect(x + 2, y + 1, 3, 1)
    }
  }
}

/** How often the sleigh crosses on the Christmas Night (s), how long a crossing takes, and when the first one comes. */
const FLIGHT = { every: 34, time: 10, first: 4 } as const

let flyAt = -1e9
/** Dev: sends the sleigh across now. */
export const flySleigh = (time: number) => void (flyAt = time)

const drawFlight = (ctx: Ctx, w: number, h: number, time: number) => {
  const asked = (time - flyAt) / FLIGHT.time
  const k = asked >= 0 && asked <= 1 ? asked : time < FLIGHT.first ? -1 : ((time - FLIGHT.first) % FLIGHT.every) / FLIGHT.time
  if (k < 0 || k > 1) return
  const x = Math.round(-150 + k * (w + 300))
  const y = Math.round(Math.min(h * 0.3, 70) - Math.sin(k * Math.PI) * 10 + Math.sin(time * 2.4) * 2)
  if (!detail.lean) {
    // Stardust behind the runners.
    for (let i = 0; i < 18; i++) {
      const back = 18 + i * 7 + hash2(i, 3, 1224) * 6
      if ((time * 5 + i * 0.7) % 1 > 0.75) continue
      ctx.fillStyle = i % 3 === 0 ? '#ffe98a' : '#ffffff'
      const size = i < 6 ? 2 : 1
      ctx.fillRect(Math.round(x - back), Math.round(y - 6 + Math.sin(time * 3 + i * 1.3) * 3 + i * 0.5), size, size)
    }
  }
  drawSleighTeam(ctx, x, y, time, true)
}

/** Whether Delibird's sleigh is in the air right now (the screen rings its bells as it comes). */
export const sleighFlying = (time: number) => realmWinter.eve && ((time - flyAt >= 0 && time - flyAt <= FLIGHT.time) || (time >= FLIGHT.first && (time - FLIGHT.first) % FLIGHT.every <= FLIGHT.time))

/**
 * Over everyone, last. Outdoors: the winter's life (`drawLifeOverhead`: smoke
 * over the roofs and the night with every light's pool) with the lights that
 * blink added over it, the sleigh on the Christmas Night, then the Nevasca or
 * the snow of the hour. Indoors nothing falls: only the night's lamplight.
 */
export const drawNatalOverhead = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, w: number, h: number, time: number) => {
  if (!realmWinter.on) return
  // Indoors nothing falls: the three rooms have their own layer (`render/realmNatalRooms.ts`), their night's dark included.
  if (TOWN_LAYOUT[room].indoor) return drawRoomOverhead(ctx, room, camX, camY, time)
  // A small room sits centered on a dark screen: keep to it.
  const { w: rw, h: rh } = REALM_ROOMS[room]
  ctx.save()
  ctx.beginPath()
  ctx.rect(-camX, -camY, rw, rh)
  ctx.clip()
  if (drawLifeOverhead(ctx, room, camX, camY, w, h, time)) {
    drawNightBlink(ctx, room, camX, camY, w, h, time)
    ctx.globalCompositeOperation = 'source-over'
  }
  if (room === 'trail') drawGroveOverhead(ctx, camX, camY, w, h, time)
  if (realmWinter.eve) drawFlight(ctx, w, h, time)
  if (realmWinter.blizzard) drawBlizzard(ctx, w, h, time)
  else drawLifeSnow(ctx, camX, camY, w, h, time)
  ctx.restore()
}

/** Where the community tree's label floats (world px, its bottom): just over the tree as tall as its stage stands. */
export const treeLabelTop = () => NATAL_TREE.foot.y - [52, 74, 108, 180, 180, 188][realmWinter.stage]!
