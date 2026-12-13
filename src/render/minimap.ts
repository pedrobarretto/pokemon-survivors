import { context2d, createCanvas, drawPacked, fromStrings, lazy, lazySheet, blitPacked, packed3, textSprite, type Packed, type Palette, type PixelSprite } from '../engine/pixelart'
import type { RoamerId } from '../data/legends'
import { roamerShown } from '../game/roamers'
import { hash2 } from '../engine/rng'
import type { BiomeId } from '../data/biomes'
import { biomeAt } from '../game/biomeMap'
import type { ArenaShape, FloorPlan } from '../data/arenas'
import type { LandmarkId } from '../data/landmarks'
import type { PlaceId } from '../data/places'
import { caveLight } from '../game/cave'
import { TERRAIN } from '../data/terrain'
import { isMission } from '../game/fieldMissions'
import { shareToFind } from './expShare'
import type { DungeonFloor } from '../game/dungeon'
import { MAP_EVENTS, type MapEventKind } from '../game/mapEvents'
import { entranceShown } from '../game/place'
import { localPlayer } from '../game/players'
import { roomOf, type Room } from '../game/room'
import { featureAt, type Feature } from '../game/terrain'
import { treasureOpen } from '../game/landmarks'
import type { Game, Pickup } from '../game/types'
import { missionSpot } from './fieldMissions'
import { slotColor } from './team'
import { goalOpen, mapOf } from '../game/versusRules'
import type { VersusState } from '../game/versus'
import { TEAM_COLORS } from './vale'
import { laneYAt, type MapTheme } from '../data/versusMaps'
import { concealed } from './valeGrass'
import { PING_COLORS, seesPing } from './valePings'
import { PING_KINDS, type PingKind } from '../game/versusSocial'

/**
 * The HUD's mini map (`ui/minimap.ts`): a pixel-art map around the local
 * player, north up, drawn at `MINIMAP.size` px a side. On the map it shows
 * the terrain (lakes, cliffs, groves, rocks), the landmarks, the map events,
 * a place's entrance, a rift's portal, the important drops, the teammates,
 * the Alphas, the boss and the wild shinies (so a shiny can be hunted down); the ones worth walking to stay pinned to the rim
 * when they're out of range. In a room (a rift's arena, a place's inside) it
 * shows the room's floor up close; a cave's floors only as far as the team
 * has lit them, stairs included (`caveFog`). The wild horde never shows. Presentation
 * only: it reads the game and builds terrain with the pure `featureAt`, so the
 * simulation's caches stay untouched.
 */

type Ctx = CanvasRenderingContext2D

/** The map's outline (Settings → Jogo also turns it off, `MINIMAP_MODES` in `ui/save.ts`). */
export type MinimapShape = 'square' | 'round'

/** Map px a side; world px per map px on the map and in a room. */
export const MINIMAP = { size: 64, scale: 26, roomScale: 14 } as const

const S = MINIMAP.size
const C = S / 2
/** Where pinned markers sit, in map px from the rim. */
const PIN = 5

const DARK = '#101018'

/* ---------------- Palettes ---------------- */

type Look = { ground: string; dither: string; bush: string; tree: string; rock: string; cliff: string; cliffTop: string; water: string; shore: string }

/** Each biome's map colors: darker than the world, so the markers pop. */
const LOOKS: Record<BiomeId, Look> = {
  meadow: { ground: '#4f8c3e', dither: '#5a9846', bush: '#3f7a32', tree: '#2a5a26', rock: '#a0a090', cliff: '#7a5c40', cliffTop: '#9a7a54', water: '#3070c0', shore: '#78b0e8' },
  forest: { ground: '#30602c', dither: '#386a32', bush: '#285424', tree: '#163c18', rock: '#8a8c80', cliff: '#6a5038', cliffTop: '#8a6c4c', water: '#2a64a8', shore: '#6aa0d8' },
  cave: { ground: '#5a4c4e', dither: '#625456', bush: '#504446', tree: '#3e3436', rock: '#9a8e8a', cliff: '#3a2e2e', cliffTop: '#7a6a62', water: '#3a6aa0', shore: '#7aa0c8' },
  snow: { ground: '#a8b8cc', dither: '#b4c4d6', bush: '#8aa0b4', tree: '#4a6a62', rock: '#6a7480', cliff: '#5a6474', cliffTop: '#8a96a6', water: '#5a90d0', shore: '#c8e8f8' },
  tower: { ground: '#4c4460', dither: '#544c68', bush: '#423a56', tree: '#2e2840', rock: '#8a84a0', cliff: '#2a2438', cliffTop: '#6a6284', water: '#40508c', shore: '#8a98d0' },
  beach: { ground: '#c8b07c', dither: '#d4bc88', bush: '#7ca050', tree: '#3c7c34', rock: '#a09080', cliff: '#9c7850', cliffTop: '#8cb860', water: '#2c90c8', shore: '#88d8f0' },
  plant: { ground: '#6c7078', dither: '#747880', bush: '#a08848', tree: '#4c5058', rock: '#9ca4b0', cliff: '#3c4048', cliffTop: '#7c8490', water: '#18807a', shore: '#60d0c0' },
  desert: { ground: '#c49460', dither: '#cc9c68', bush: '#7c7c38', tree: '#3c7834', rock: '#a87c50', cliff: '#8c4c2c', cliffTop: '#c89458', water: '#2c8cc0', shore: '#78c8e8' },
  volcano: { ground: '#3c3234', dither: '#443a3c', bush: '#2c2224', tree: '#1c1416', rock: '#7c6c6c', cliff: '#2a2022', cliffTop: '#6a6262', water: '#3c9cac', shore: '#e0a868' },
}

const ROOM_LOOK = { void: '#141020', floor: '#5a5270', dither: '#625a7a', edge: '#8a82a8', water: '#2c4c90', shallow: '#4a74b8', lava: '#e05020' } as const

/* ---------------- Glyphs ---------------- */

/** A glyph drawn from string rows, with a 1 px dark outline added around it. */
const glyph = (rows: readonly string[], palette: Palette): PixelSprite => {
  const w = Math.max(...rows.map((r) => r.length)) + 2
  const h = rows.length + 2
  const filled = (x: number, y: number) => palette[rows[y - 1]?.[x - 1] ?? '.'] !== undefined
  const grid = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      if (filled(x, y)) return rows[y - 1]![x - 1]!
      const near = filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)
      return near ? '#' : '.'
    }).join(''),
  )
  return fromStrings(grid, { ...palette, '#': DARK })
}

const SKULL = ['.www.', 'wwwww', 'wkwkw', 'wwwww', '.w.w.']
const DIAMOND = ['..c..', '.cwc.', 'cwwwc', '.cwc.', '..c..']
const PORTAL = ['.ppp.', 'plllp', 'plwlp', 'plllp', '.ppp.']
const DOOR = ['.ccc.', 'ckkkc', 'ckkkc', 'ckkkc']
const DOT = ['ccc', 'cwc', 'ccc']
const DROP = ['..b..', '.bbb.', 'bbwbb', 'bbbbb', '.bbb.']
const COIN = ['.yyy.', 'yyoyy', 'yoyoy', 'yyoyy', '.yyy.']
const CHEST = ['bbbbb', 'kkykk', 'bbbbb', 'bbbbb']
const GEM = ['.y.', 'yey', '.y.']
const DISC = ['.bbb.', 'bbwbb', 'bw.wb', 'bbwbb', '.bbb.']
const FLAG = ['gg..', 'gggg', 'gg..', 'k...', 'k...']
const CROSS = ['r.r', '.r.', 'r.r']
const BALL = ['rrr', 'kwk', 'www']
const HOUSE = ['..r..', '.rrr.', 'rrrrr', '.wkw.', '.wkw.']
const TUNNEL = ['.sss.', 'sssss', 'skkks', 'skkks']
const MAZE = ['mmmmm', 'm...m', 'm.m.m', 'm.m..', 'mmmmm']
const RUINS = ['sssss', '.s.s.', '.s.s.', 'sssss']
const TENT = ['..o..', '.ooo.', 'oo.oo', 'oo.oo']
const STAR = ['..y..', '.yyy.', 'yywyy', '.yyy.', '.y.y.']
const ORB = ['.kkk.', 'kwcck', 'kccdk', 'kcddk', '.kkk.']
const BLADE = ['....w', '...w.', 'w.w..', '.y...', 'y.y..']

const GLYPHS = lazySheet(() => ({
  boss: [glyph(SKULL, { w: '#f8f0e0', k: DARK }), glyph(SKULL, { w: '#f86858', k: DARK })],
  alpha: [glyph(DIAMOND, { c: '#e02838', w: '#f8e0b0' }), glyph(DIAMOND, { c: '#f8a020', w: '#f8f0d0' })],
  shiny: [glyph(STAR, { y: '#f8d030', w: '#ffffff' }), glyph(STAR, { y: '#fff4a8', w: '#f8d030' })],
  portal: [glyph(PORTAL, { p: '#7850c8', l: '#c8a8f8', w: '#ffffff' }), glyph(PORTAL, { p: '#c8a8f8', l: '#7850c8', w: '#ffffff' })],
  /** A Tera Raid's den (`game/teraRaid.ts`): the portal's shape in Tera crystal pink and cyan. */
  den: [glyph(PORTAL, { p: '#e058c0', l: '#98f0f8', w: '#ffffff' }), glyph(PORTAL, { p: '#98f0f8', l: '#e058c0', w: '#ffffff' })],
  place: {
    cave: glyph(DOOR, { c: '#a87848', k: '#281810' }),
    graveyard: glyph(DOOR, { c: '#9888b0', k: '#201830' }),
    sky: glyph(DOOR, { c: '#a8d8f8', k: '#f8f8f8' }),
    grotto: glyph(DOOR, { c: '#68b048', k: '#102808' }),
    underground: glyph(DOOR, { c: '#b89470', k: '#281808' }),
    hideout: glyph(DOOR, { c: '#d83030', k: '#181018' }),
  } satisfies Record<PlaceId, PixelSprite>,
  landmark: {
    cottage: glyph(HOUSE, { r: '#d05838', w: '#f0e0b8', k: '#583018' }),
    tunnel: glyph(TUNNEL, { s: '#a09890', k: '#201818' }),
    maze: glyph(MAZE, { m: '#c8b078' }),
    ruins: glyph(RUINS, { s: '#d8d0c0' }),
    camp: glyph(TENT, { o: '#e89838' }),
  } satisfies Record<LandmarkId, PixelSprite>,
  events: {
    altar: glyph(GEM, { y: '#f8d048', e: '#ffffff' }),
    fountain: glyph(DROP, { b: '#58a8f8', w: '#e0f4ff' }),
    chest: glyph(CHEST, { b: '#b07838', k: '#583818', y: '#f8d048' }),
    spikes: glyph(CROSS, { r: '#e8e8e8' }),
    bomb: glyph(DOT, { c: '#383848', w: '#f84838' }),
    meowth: glyph(COIN, { y: '#f8d030', o: '#c89018' }),
    castform: glyph(DROP, { b: '#c8e0f8', w: '#ffffff' }),
    zygardeCell: glyph(DOT, { c: '#4cc068', w: '#b8f8c8' }),
    zygardeCore: glyph(DOT, { c: '#4cc068', w: '#e84830' }),
    regiTemple: glyph(RUINS, { s: '#c8bca0' }),
    splitRuins: glyph(RUINS, { s: '#e0d878' }),
    tutor: glyph(DISC, { b: '#78c0f8', w: '#ffffff' }),
    defense: glyph(FLAG, { g: '#58d878', k: '#e8e8e8' }),
    collect: glyph(FLAG, { g: '#58d878', k: '#e8e8e8' }),
    escort: glyph(FLAG, { g: '#f878a8', k: '#e8e8e8' }),
    // A Christmas run's own: the Pinheiro de luzes and the Delibird viajante's present.
    lightPine: glyph(['.y.', '.g.', 'ggg', '.b.'], { y: '#f8d048', g: '#58d878', b: '#a8743c' }),
    courier: glyph(['y.y', 'rrr', 'ryr', 'rrr'], { y: '#f8d048', r: '#f04838' }),
  } satisfies Record<MapEventKind, PixelSprite>,
  stairs: glyph(['yyy.', 'yyyy', '.yyy'], { y: '#f8e070' }),
  keystone: glyph(DIAMOND, { c: '#9878e8', w: '#e8d8ff' }),
  ball: glyph(BALL, { r: '#f04838', k: DARK, w: '#f8f8f8' }),
  tm: glyph(['bbb', 'bwb', 'bbb'], { b: '#58a0f0', w: '#ffffff' }),
  gold: glyph(['bbb', 'bwb', 'bbb'], { b: '#f8c030', w: '#ffffff' }),
  stone: glyph(['.p.', 'pwp', '.p.'], { p: '#f070d0', w: '#ffffff' }),
  evo: glyph(['.g.', 'gwg', '.g.'], { g: '#68d858', w: '#ffffff' }),
  prize: glyph(['.c.', 'cwc', '.c.'], { c: '#e02838', w: '#f8e0b0' }),
  /** An Exp. Share on the ground (`shareToFind`): its own red box with the white lens. */
  share: glyph(['kkkkk', 'krrrk', 'krwrk', 'krrrk', 'kkkkk'], { k: DARK, r: '#e84848', w: '#f0f0f8' }),
  /** A roaming legend (a lake legend's gem's color, a Force's weather's) and a Sword waiting for its duel (`game/quests.ts`). */
  roamer: {
    uxie: glyph(ORB, { c: '#f8d048', d: '#c09018', w: '#ffffff', k: DARK }),
    mesprit: glyph(ORB, { c: '#f878b0', d: '#c04880', w: '#ffffff', k: DARK }),
    azelf: glyph(ORB, { c: '#58a0f8', d: '#2860c0', w: '#ffffff', k: DARK }),
    tornadus: glyph(ORB, { c: '#98e0f0', d: '#3c8aa8', w: '#ffffff', k: DARK }),
    thundurus: glyph(ORB, { c: '#f8e048', d: '#4868c0', w: '#ffffff', k: DARK }),
    landorus: glyph(ORB, { c: '#f0b050', d: '#a06020', w: '#ffffff', k: DARK }),
    enamorus: glyph(ORB, { c: '#f8a0c8', d: '#c05890', w: '#ffffff', k: DARK }),
  } satisfies Record<RoamerId, PixelSprite>,
  sword: glyph(BLADE, { w: '#f0f4ff', y: '#f8d048' }),
}))

/**
 * The local player's arrow for each of 8 headings (0 = east, clockwise), rasterized
 * from a notched arrowhead so the diagonals stay as crisp as the straight ones.
 */
const ARROWS = lazySheet(() =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    const pts = [[3.6, 0], [-3, 2.8], [-1.4, 0], [-3, -2.8]].map(([x, y]) => [x! * Math.cos(a) - y! * Math.sin(a), x! * Math.sin(a) + y! * Math.cos(a)] as const)
    const N = 9
    const inside = (px: number, py: number) => {
      let odd = false
      for (let j = 0, k = pts.length - 1; j < pts.length; k = j++) {
        const [xj, yj] = pts[j]!
        const [xk, yk] = pts[k]!
        if (yj > py !== yk > py && px < ((xk - xj) * (py - yj)) / (yk - yj) + xj) odd = !odd
      }
      return odd
    }
    const fill = Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => inside(x - 4, y - 4)))
    const rows = fill.map((row, y) =>
      row.map((on, x) => (on ? 'w' : fill[y]?.[x - 1] || fill[y]?.[x + 1] || fill[y - 1]?.[x] || fill[y + 1]?.[x] ? '#' : '.')).join(''),
    )
    return fromStrings(rows, { w: '#ffffff', '#': DARK })
  }),
)

/** The map's window: opaque where the map shows, for clipping it to its shape. */
const MASKS = lazy(() => {
  const mask = (shape: MinimapShape) => {
    const c = createCanvas(S, S)
    const ctx = context2d(c)
    ctx.fillStyle = '#ffffff'
    for (let y = 0; y < S; y++) {
      const [x0, x1] = span(shape, y, 0)
      if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1)
    }
    return c
  }
  return { square: mask('square'), round: mask('round') }
})

/** Columns [x0, x1) of row `y` inside the map's shape, `inset` px in from its edge. */
const span = (shape: MinimapShape, y: number, inset: number): readonly [number, number] => {
  if (shape === 'square') {
    // Corners clipped by 2 px, like the UI's boxes.
    const edge = Math.min(y, S - 1 - y) - inset
    if (edge < 0) return [0, 0]
    const cut = Math.max(0, 2 - edge)
    return [inset + cut, S - inset - cut]
  }
  const r = C - inset
  const dy = y + 0.5 - C
  if (Math.abs(dy) >= r) return [0, 0]
  const half = Math.sqrt(r * r - dy * dy)
  return [Math.round(C - half), Math.round(C + half)]
}

/** The frame: dark rim, a paper line and the inner shadow, then the north tick on top. */
const FRAMES = lazy(() => {
  const frame = (shape: MinimapShape) => {
    const c = createCanvas(S, S)
    const ctx = context2d(c)
    const rings = ['#101018', '#e8e0c8', '#283040'] as const
    rings.forEach((color, inset) => {
      ctx.fillStyle = color
      for (let y = 0; y < S; y++) {
        const [o0, o1] = span(shape, y, inset)
        const [i0, i1] = span(shape, y, inset + 1)
        if (o1 <= o0) continue
        if (i1 <= i0) ctx.fillRect(o0, y, o1 - o0, 1)
        else {
          ctx.fillRect(o0, y, i0 - o0, 1)
          ctx.fillRect(i1, y, o1 - i1, 1)
        }
      }
    })
    return c
  }
  return { square: frame('square'), round: frame('round') }
})

/* ---------------- Terrain ---------------- */

/** Terrain cells built for the map, apart from the simulation's own cache (`featureAt` is pure). */
const cells = new Map<number, Feature | null>()
let cellsSeed = -1
let cellsArchetype = ''

const featureFor = (terrain: Game['terrain'], cx: number, cy: number) => {
  if (terrain.seed !== cellsSeed || terrain.archetype !== cellsArchetype || cells.size > 900) {
    cells.clear()
    cellsSeed = terrain.seed
    cellsArchetype = terrain.archetype
  }
  const key = (cx & 0xffff) * 0x10000 + (cy & 0xffff)
  let f = cells.get(key)
  if (f === undefined) cells.set(key, (f = featureAt(terrain.seed, cx, cy, terrain.archetype)))
  return f
}

/** Draws on the map: world coordinates in, whole map px out, through the frame's origin and scale. */
type View = { ox: number; oy: number; scale: number }

const mapX = (v: View, x: number) => Math.floor(x / v.scale) - v.ox
const mapY = (v: View, y: number) => Math.floor(y / v.scale) - v.oy

/** An ellipse in world px, filled on the map (at least one pixel). */
const fillEllipse = (ctx: Ctx, v: View, x: number, y: number, rx: number, ry: number) => {
  const cx = x / v.scale - v.ox
  const cy = y / v.scale - v.oy
  const a = rx / v.scale
  const b = ry / v.scale
  if (a < 0.75 || b < 0.75) {
    ctx.fillRect(Math.floor(cx), Math.floor(cy), 1, 1)
    return
  }
  for (let py = Math.ceil(cy - b - 0.5); py <= Math.floor(cy + b - 0.5); py++) {
    const dy = (py + 0.5 - cy) / b
    const half = a * Math.sqrt(Math.max(0, 1 - dy * dy))
    const x0 = Math.round(cx - half)
    const x1 = Math.round(cx + half)
    if (x1 > x0) ctx.fillRect(x0, py, x1 - x0, 1)
  }
}

const drawFeature = (ctx: Ctx, v: View, f: Feature, look: Look) => {
  if (f.lake) {
    ctx.fillStyle = look.shore
    for (const e of f.lake.foot) fillEllipse(ctx, v, e.x, e.y, e.rx + v.scale * 0.7, e.ry + v.scale * 0.7)
    ctx.fillStyle = look.water
    for (const e of f.lake.foot) fillEllipse(ctx, v, e.x, e.y, e.rx, e.ry)
  }
  // A landmark shows as its glyph (`drawLandmarks`); its walls would only smudge it.
  if (f.landmark) return
  for (const s of f.solids) {
    switch (s.kind) {
      case 'cliff':
        ctx.fillStyle = look.cliff
        for (const e of s.foot) fillEllipse(ctx, v, e.x, e.y, e.rx, e.ry)
        ctx.fillStyle = look.cliffTop
        for (const e of s.foot) fillEllipse(ctx, v, e.x, e.y - e.ry * 0.35, e.rx * 0.7, e.ry * 0.45)
        break
      case 'tree':
        ctx.fillStyle = look.tree
        ctx.fillRect(mapX(v, s.x), mapY(v, s.y) - 1, 2, 2)
        break
      case 'rock':
      case 'tower':
      case 'column':
      case 'menhir':
        ctx.fillStyle = look.rock
        ctx.fillRect(mapX(v, s.x), mapY(v, s.y), s.kind === 'tower' ? 2 : 1, s.kind === 'tower' ? 2 : 1)
        break
      case 'log':
        ctx.fillStyle = look.cliff
        ctx.fillRect(mapX(v, s.x), mapY(v, s.y), 2, 1)
        break
      case 'bush':
        ctx.fillStyle = look.bush
        ctx.fillRect(mapX(v, s.x), mapY(v, s.y), 1, 1)
        break
    }
  }
}

/* ---------------- Ground ---------------- */

/** The ground drawn last and where (`key`): painted again only when the map scrolls a pixel, since `putImageData` is slow on phones. */
const GROUND = lazy(() => {
  const canvas = createCanvas(S, S)
  const ctx = context2d(canvas)
  return { canvas, ctx, img: ctx.createImageData(S, S), key: '' }
})

const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)] as const

/** Each biome's two ground colors on the map. */
const groundRgb = new Map<BiomeId, readonly [ReturnType<typeof rgb>, ReturnType<typeof rgb>]>()
const colorsOf = (biome: BiomeId) => {
  let c = groundRgb.get(biome)
  if (!c) groundRgb.set(biome, (c = [rgb(LOOKS[biome].ground), rgb(LOOKS[biome].dither)]))
  return c
}

/** The biome under each map px, by its place on the world's map grid: scrolling a px only looks up the new row or column. */
const pixelBiomes = new Map<number, BiomeId>()
let pixelSeed = -1

const biomeOfPixel = (seed: number, scale: number, gx: number, gy: number) => {
  if (seed !== pixelSeed || pixelBiomes.size > 16000) {
    pixelBiomes.clear()
    pixelSeed = seed
  }
  const key = (gx & 0xffff) * 0x10000 + (gy & 0xffff)
  let b = pixelBiomes.get(key)
  if (!b) pixelBiomes.set(key, (b = biomeAt(seed, (gx + 0.5) * scale, (gy + 0.5) * scale)))
  return b
}

/** The ground, each map px in its biome's colors with a sparse dither fixed to the world, so it scrolls with the player. */
const drawGround = (ctx: Ctx, v: View, seed: number) => {
  const ground = GROUND()
  const key = `${v.ox},${v.oy},${v.scale},${seed}`
  if (ground.key !== key) {
    ground.key = key
    const data = ground.img.data
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const [a, b] = colorsOf(biomeOfPixel(seed, v.scale, x + v.ox, y + v.oy))
        const c = hash2(x + v.ox, y + v.oy, seed) < 0.12 ? b : a
        const i = (y * S + x) * 4
        data[i] = c[0]
        data[i + 1] = c[1]
        data[i + 2] = c[2]
        data[i + 3] = 255
      }
    }
    ground.ctx.putImageData(ground.img, 0, 0)
  }
  ctx.drawImage(ground.canvas, 0, 0)
}

/* ---------------- Rooms ---------------- */

const fillShape = (ctx: Ctx, v: View, room: Room, s: ArenaShape, grow = 0) => {
  if (s.kind === 'circle') return fillEllipse(ctx, v, room.x + s.x, room.y + s.y, s.r + grow, s.r + grow)
  // A convex polygon, a row at a time.
  const pts = s.pts.map(([x, y]) => [(room.x + x) / v.scale - v.ox, (room.y + y) / v.scale - v.oy] as const)
  const ys = pts.map((p) => p[1])
  for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
    const yc = py + 0.5
    let x0 = Infinity
    let x1 = -Infinity
    for (let j = 0, k = pts.length - 1; j < pts.length; k = j++) {
      const [ax, ay] = pts[k]!
      const [bx, by] = pts[j]!
      if (ay > yc === by > yc) continue
      const x = ax + ((yc - ay) / (by - ay)) * (bx - ax)
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
    }
    if (x1 > x0) ctx.fillRect(Math.round(x0 - grow / v.scale), py, Math.round(x1 - x0 + (2 * grow) / v.scale), 1)
  }
}

/** A room's floor: its rim, the floor, then deep and shallow water and lava. */
const drawRoom = (ctx: Ctx, v: View, room: Room) => {
  ctx.fillStyle = ROOM_LOOK.void
  ctx.fillRect(0, 0, S, S)
  const plan: FloorPlan = room.layout
  ctx.fillStyle = ROOM_LOOK.edge
  for (const s of plan.floor) fillShape(ctx, v, room, s, v.scale)
  ctx.fillStyle = ROOM_LOOK.floor
  for (const s of plan.floor) fillShape(ctx, v, room, s)
  ctx.fillStyle = ROOM_LOOK.shallow
  for (const s of plan.shallow ?? []) fillShape(ctx, v, room, s)
  ctx.fillStyle = ROOM_LOOK.floor
  for (const s of plan.islands ?? []) fillShape(ctx, v, room, s)
  ctx.fillStyle = ROOM_LOOK.water
  for (const s of plan.holes ?? []) fillShape(ctx, v, room, s)
  ctx.fillStyle = ROOM_LOOK.lava
  for (const s of plan.lavaFields ?? []) fillShape(ctx, v, room, s)
  for (const river of plan.lava ?? []) for (const [x, y] of river.pts) fillEllipse(ctx, v, room.x + x, room.y + y, river.w / 2, river.w / 2)
}

/* ---------------- Cave fog ---------------- */

/** Map px each cave floor's team has lit so far, by the floor's layout (a new floor starts dark). */
const caveSeen = new WeakMap<DungeonFloor, Set<number>>()

const fogKey = (mx: number, my: number) => (mx & 0xffff) * 0x10000 + (my & 0xffff)

/**
 * The map px of the cave floor `plan` the team has seen: grows each draw by the
 * light around every player (`caveLight`, as the screen draws it), kept here so the simulation never knows.
 */
const caveFog = (g: Game, plan: DungeonFloor, scale: number) => {
  let seen = caveSeen.get(plan)
  if (!seen) caveSeen.set(plan, (seen = new Set()))
  const r = Math.ceil(caveLight(g) / scale)
  for (const p of g.players) {
    if (p.gone) continue
    const px = Math.floor(p.x / scale)
    const py = Math.floor(p.y / scale)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) seen.add(fogKey(px + dx, py + dy))
  }
  return seen
}

/** Covers every map px the team hasn't seen with the dark around the room. */
const drawFog = (ctx: Ctx, v: View, seen: Set<number>) => {
  ctx.fillStyle = ROOM_LOOK.void
  for (let y = 0; y < S; y++) {
    let from = -1
    for (let x = 0; x <= S; x++) {
      const dark = x < S && !seen.has(fogKey(x + v.ox, y + v.oy))
      if (dark && from < 0) from = x
      else if (!dark && from >= 0) (ctx.fillRect(from, y, x - from, 1), (from = -1))
    }
  }
}

/* ---------------- Markers ---------------- */

/**
 * Draws `sprite` at world (x, y) when it's on the map; out of range, `pin`
 * puts it on the rim in its direction instead.
 */
const marker = (ctx: Ctx, v: View, shape: MinimapShape, sprite: Packed, x: number, y: number, pin: boolean) => {
  let mx = x / v.scale - v.ox
  let my = y / v.scale - v.oy
  const dx = mx - C
  const dy = my - C
  const reach = C - PIN
  const out = shape === 'round' ? dx * dx + dy * dy > reach * reach : Math.abs(dx) > reach || Math.abs(dy) > reach
  if (out) {
    if (!pin) return
    const k = shape === 'round' ? reach / Math.hypot(dx, dy) : reach / Math.max(Math.abs(dx), Math.abs(dy))
    mx = C + dx * k
    my = C + dy * k
  }
  drawPacked(ctx, sprite, Math.round(mx - sprite.w / 2), Math.round(my - sprite.h / 2))
}

const pickupGlyph = (p: Pickup) => {
  const g = GLYPHS()
  switch (p.kind) {
    case 'pokeball': return g.ball
    case 'tm': return p.source === 'legendary' ? g.gold : g.tm
    case 'megaStone': return g.stone
    case 'evoItem': return g.evo
    case 'alphaPrize': return g.prize
    default: return null
  }
}

/**
 * Every Exp. Share left for this player (`shareToFind`), pinned to the rim when far; drawn before the other
 * markers, so a place's door, a boss or a portal stays on top of it.
 */
const drawSharePins = (ctx: Ctx, v: View, shape: MinimapShape, g: Game) => {
  for (const p of g.pickups) if (shareToFind(g, p)) marker(ctx, v, shape, GLYPHS().share, p.x, p.y, true)
}

/** The camera's view as a faint box, so the map reads against the screen. */
const drawViewBox = (ctx: Ctx, v: View, g: Game) => {
  const x0 = mapX(v, g.camera.x)
  const y0 = mapY(v, g.camera.y)
  const x1 = mapX(v, g.camera.x + g.view.w)
  const y1 = mapY(v, g.camera.y + g.view.h)
  ctx.globalAlpha = 0.35
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x0, y0, x1 - x0, 1)
  ctx.fillRect(x0, y1, x1 - x0 + 1, 1)
  ctx.fillRect(x0, y0, 1, y1 - y0)
  ctx.fillRect(x1, y0, 1, y1 - y0)
  ctx.globalAlpha = 1
}

const heading = (fx: number, fy: number) => (Math.round(Math.atan2(fy, fx) / (Math.PI / 4)) + 8) % 8

/**
 * Draws the mini map of `g` into `ctx` (a `MINIMAP.size` px square canvas),
 * clipped to `shape`. `t` is a clock in seconds, for the blinking.
 */
export const drawMinimap = (ctx: Ctx, g: Game, shape: MinimapShape, t: number) => {
  if (g.versus) {
    drawValeMap(ctx, g, shape, t)
    return frame(ctx, shape)
  }
  const me = localPlayer(g)
  const room = roomOf(g)
  const scale = room ? MINIMAP.roomScale : MINIMAP.scale
  const v: View = { ox: Math.floor(me.x / scale) - C, oy: Math.floor(me.y / scale) - C, scale }
  const art = GLYPHS()
  const blink = Math.floor(t * 4) % 2
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1

  if (room) {
    drawRoom(ctx, v, room)
    const inside = g.place.inside
    // A cave floor is a maze to find the way through: only what the team has lit shows, the stairs once seen.
    const seen = inside?.id === 'cave' && inside.state.plan ? caveFog(g, inside.state.plan, scale) : null
    if (seen) drawFog(ctx, v, seen)
    drawSharePins(ctx, v, shape, g)
    const stairs = inside?.id === 'cave' ? inside.state.stairs : null
    if (inside && stairs) {
      const sx = inside.x + stairs[0]
      const sy = inside.y + stairs[1]
      if (!seen || seen.has(fogKey(Math.floor(sx / scale), Math.floor(sy / scale)))) marker(ctx, v, shape, art.stairs, sx, sy, true)
    }
    if (inside?.id === 'cave' && inside.state.chest && !inside.state.chest.open) marker(ctx, v, shape, art.events.chest, inside.x + inside.state.chest.x, inside.y + inside.state.chest.y, true)
    if (inside?.id === 'graveyard') marker(ctx, v, shape, art.keystone, inside.x + inside.state.keystone[0], inside.y + inside.state.keystone[1], true)
    if (inside?.id === 'underground') for (const gl of inside.state.glints) if (!gl.dug) marker(ctx, v, shape, art.events.altar, inside.x + gl.x, inside.y + gl.y, false)
  } else {
    drawGround(ctx, v, g.terrain.seed)
    const cell = TERRAIN.cell
    const x0 = Math.floor((v.ox * scale) / cell)
    const y0 = Math.floor((v.oy * scale) / cell)
    const x1 = Math.floor(((v.ox + S) * scale) / cell)
    const y1 = Math.floor(((v.oy + S) * scale) / cell)
    const marks: Feature[] = []
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const f = featureFor(g.terrain, cx, cy)
        if (!f) continue
        drawFeature(ctx, v, f, LOOKS[f.biome ?? localPlayer(g).biome])
        if (f.landmark) marks.push(f)
      }
    }
    // A hidden zone's entrance stays off the map until found: its trees and rocks would give it away.
    if (g.place.entrance && entranceShown(g.place.entrance)) drawFeature(ctx, v, g.place.entrance.terrain, LOOKS[g.place.entrance.terrain.biome ?? localPlayer(g).biome])
    drawViewBox(ctx, v, g)
    drawSharePins(ctx, v, shape, g)
    for (const f of marks) {
      const lm = f.landmark!
      const spent = lm.treasure !== null && treasureOpen(g, lm.cell)
      ctx.globalAlpha = spent ? 0.5 : 1
      marker(ctx, v, shape, art.landmark[lm.id], lm.x, lm.y, false)
    }
    ctx.globalAlpha = 1
    for (const ev of g.mapEvents.list) {
      if (ev.gone >= 0) continue
      const at = isMission(ev) ? missionSpot(g, ev) : ev
      marker(ctx, v, shape, art.events[ev.kind], at.x, at.y, MAP_EVENTS[ev.kind].marker)
    }
    const door = g.place.entrance
    if (door?.open && entranceShown(door)) marker(ctx, v, shape, art.place[door.id], door.x, door.y, true)
    const portal = g.rift.portal
    if (portal) marker(ctx, v, shape, art.portal[blink]!, portal.x, portal.y, true)
    const den = g.raid.den
    if (den) marker(ctx, v, shape, art.den[blink]!, den.x, den.y, true)
    const duel = g.quests.duel
    if (duel?.stage === 'waiting') marker(ctx, v, shape, art.sword, duel.x, duel.y, true)
  }

  for (const p of g.pickups) {
    const sprite = pickupGlyph(p)
    if (sprite && (p.owner === undefined || p.owner === me.slot)) marker(ctx, v, shape, sprite, p.x, p.y, false)
  }
  for (const e of g.enemies) {
    if (e.dying >= 0) continue
    // A roaming lake legend shows as its gem, unless it just wiped the player's memory (Uxie).
    if (e.behavior.kind === 'roam') {
      const roam = g.quests.roam
      if (roam && roamerShown(g)) marker(ctx, v, shape, art.roamer[roam.legend], e.x, e.y, true)
      continue
    }
    if (e.alpha) marker(ctx, v, shape, art.alpha[e.alpha.enraged ? blink : 0]!, e.x, e.y, true)
    else if (e.boss) marker(ctx, v, shape, art.boss[blink]!, e.x, e.y, true)
    else if (e.shiny) marker(ctx, v, shape, art.shiny[blink]!, e.x, e.y, true)
  }
  // Teammates, in their slot's color; a fainted one greyed.
  for (const p of g.players) {
    if (p === me || p.gone) continue
    marker(ctx, v, shape, teammate(p.hp > 0 ? slotColor(p.slot) : '#808080'), p.x, p.y, true)
  }
  drawPacked(ctx, ARROWS()[heading(me.facing.x, me.facing.y)]!, C - 4, C - 4)
  frame(ctx, shape)
}

/** Clips the map to its shape and puts the frame and the north mark over it. */
const frame = (ctx: Ctx, shape: MinimapShape) => {
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(MASKS()[shape], 0, 0)
  ctx.globalCompositeOperation = 'source-over'
  ctx.drawImage(FRAMES()[shape], 0, 0)
  // North, on the top rim.
  blitPacked(ctx, textSprite('N', '#f8f8f8', DARK), C, 3)
}

/* ---------------- Versus ---------------- */

/** An Arena map's colors by its theme (its scale is the map's own, `look.minimap`: the whole map fits the round window). */
const VALE_LOOKS = {
  meadow: { wall: '#143820', edge: '#7ab060', ground: '#4f8c3e', jungle: '#356a32', path: '#a88258', tall: '#1e4a20', base: ['#3e5c88', '#884048'] },
  coast: { wall: '#1d5f82', edge: '#d8f0ec', ground: '#d8c08c', jungle: '#a89470', path: '#8a5e3a', tall: '#3e6a48', base: ['#3e5c88', '#884048'] },
} as const satisfies Record<MapTheme, { wall: string; edge: string; ground: string; jungle: string; path: string; tall: string; base: readonly [string, string] }>

const VALE_GLYPHS = lazySheet(() => ({
  goal: [0, 1].map((team) => glyph(['.c.', 'cwc', '.c.'], { c: TEAM_COLORS[team as 0 | 1], w: '#ffffff' })),
  locked: [0, 1].map((team) => glyph(['.c.', 'ckc', '.c.'], { c: TEAM_COLORS[team as 0 | 1], k: DARK })),
  broken: glyph(['.c.', 'c.c', '.c.'], { c: '#707078' }),
}))

/**
 * A match's map: the whole of it at once, north up (its floor, the jungle, the
 * lanes' paths, the bases in their team's color, the tall grass), the goals
 * by team (shut ones dark, broken ones grey), every Pokémon on its feet as its
 * team's dot (but rivals hidden in the grass),
 * the objective in the center, and the local player as the arrow.
 */
const drawValeMap = (ctx: Ctx, g: Game, shape: MinimapShape, t: number) => {
  const s = g.versus!
  const map = mapOf(s)
  const look = map.look
  const v: View = { ox: -C, oy: -C, scale: look.minimap }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
  const rect = (x0: number, y0: number, x1: number, y1: number, grow = 0) => {
    const a = mapX(v, x0) - grow
    const b = mapY(v, y0) - grow
    ctx.fillRect(a, b, mapX(v, x1) - a + grow, mapY(v, y1) - b + grow)
  }
  const colors = VALE_LOOKS[look.theme]
  ctx.fillStyle = colors.wall
  ctx.fillRect(0, 0, S, S)
  ctx.fillStyle = colors.edge
  for (const r of map.rects) rect(r.x0, r.y0, r.x1, r.y1, 1)
  ctx.fillStyle = colors.ground
  for (const r of map.rects) rect(r.x0, r.y0, r.x1, r.y1)
  ctx.fillStyle = colors.jungle
  for (const j of look.jungles) rect(j.x0, j.y0, j.x1, j.y1)
  // The lanes' paths, a map pixel's column at a time (they may bend).
  ctx.fillStyle = colors.path
  const step = look.minimap
  for (let x = -look.baseX; x < look.baseX; x += step) {
    const y = laneYAt(look.lane, Math.abs(x + step / 2))
    for (const sy of [-1, 1]) rect(x, sy * y - 14, x + step, sy * y + 14)
  }
  map.rects.forEach((r) => {
    if (r.x1 <= -look.baseX || r.x0 >= look.baseX) {
      ctx.fillStyle = colors.base[r.x0 < 0 ? 0 : 1]
      rect(r.x0, r.y0, r.x1, r.y1)
    }
  })
  ctx.fillStyle = colors.tall
  for (const r of map.grass) rect(r.x0, r.y0, r.x1, r.y1)
  drawViewBox(ctx, v, g)
  const art = VALE_GLYPHS()
  for (const goal of s.goals) marker(ctx, v, shape, goal.broken ? art.broken : goalOpen(s, goal) ? art.goal[goal.team]! : art.locked[goal.team]!, goal.x, goal.y, true)
  const objective = s.objective && g.enemies.find((e) => e.id === s.objective!.id && e.dying < 0)
  if (objective) marker(ctx, v, shape, GLYPHS().boss[Math.floor(t * 4) % 2]!, objective.x, objective.y, true)
  const me = localPlayer(g)
  for (const p of g.players) {
    if (p === me || p.gone || p.hp <= 0 || !p.versus || concealed(me, p)) continue
    marker(ctx, v, shape, teammate(TEAM_COLORS[p.versus.team]), p.x, p.y, true)
  }
  if (me.hp > 0) drawPacked(ctx, ARROWS()[heading(me.facing.x, me.facing.y)]!, mapX(v, me.x) - 4, mapY(v, me.y) - 4)
  // The team's pings over everything, blinking as they land.
  for (const ping of s.pings) {
    if (!seesPing(g, ping) || (g.now - ping.at < 1.5 && Math.floor(t * 6) % 2 === 1)) continue
    marker(ctx, v, shape, pingGlyph(ping.kind), ping.x, ping.y, true)
  }
}

const PING_GLYPHS = lazySheet(() => Object.fromEntries(PING_KINDS.map((kind) => [kind, glyph(['.c.', 'cwc', 'cwc', '.c.'], { c: PING_COLORS[kind], w: '#ffffff' })])) as Record<PingKind, PixelSprite>)
const pingGlyph = (kind: PingKind) => PING_GLYPHS()[kind]

/**
 * The world spot under a point of the Arena's mini map (map px, 0 to
 * `MINIMAP.size`) for match `s`: the middle of the map pixel's patch of its
 * map (`look.minimap` world px each). The shell pings there (`ui/versusTalk.ts`).
 */
export const arenaMapAt = (s: VersusState, mx: number, my: number) => {
  const scale = mapOf(s).look.minimap
  return { x: (Math.floor(mx) - C) * scale + scale / 2, y: (Math.floor(my) - C) * scale + scale / 2 }
}

const teammateGlyph = packed3((color: string, _b: 0, _c: 0) => glyph(DOT, { c: color, w: '#ffffff' }))
const teammate = (color: string) => teammateGlyph(color, 0, 0)
