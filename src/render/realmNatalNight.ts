import { CHALET_LOT } from '../data/chaletRoom'
import { REALM_ROOMS, type TownRoomId } from '../data/realmMap'
import { NATAL_TREE } from '../data/realmNatal'
import type { BaseExterior } from '../data/secretBases'
import { canvasCache, context2d, createCanvas, readPixels } from '../engine/pixelart'
import { detail } from './quality'
import { townArtCount, townArtPlaced } from './realmArt'
import { realmWinter } from './realmNatalArt'
import { trailLights } from './realmNatalGrove'
import { NATAL_LAYOUT, type NatalProp, type Strand } from './realmNatalLayout'
import { pierLights } from './realmNatalPierLayout'
import { plazaLights } from './realmNatalPlaza'
import { treeTie } from './realmNatalTree'
import { TOWN_LAYOUT, type TownArt } from './realmLayout'

/**
 * The Poké Realm's night under Natal 2026's winter, one layer for the whole
 * town outdoors: the dark comes down blue and every light opens a warm pool
 * on the ground (the lamp posts, the buildings' windows with their light
 * lying on the snow before them, the strings of lights, the community tree,
 * and whatever each room's decoration lights). The rooms indoors keep their
 * own night (`render/realmNatalRooms.ts`). A room's night is baked once
 * into a light map (what multiplies the frame, and the glow added over it)
 * and baked again only when its lights change, so a frame blits it twice, or
 * once on a lean frame. Only the canvas darkens: the labels, the trainers'
 * names and the rest of the interface are HTML over it.
 *
 * ## Wiring a room's lights (the one place)
 *
 * Every decoration front exports its room's light sources as plain data,
 * `export const <room>Lights = (): readonly NatalLight[]`, and they are wired
 * in `FRONT_LIGHTS` below, a line per room. Nothing else is needed: the
 * layer bakes them with the town's own (`townLights`) and bakes again when a
 * list's answer changes (it's asked about once a second, never per frame).
 */

type Ctx = CanvasRenderingContext2D

/**
 * A light source in a town room: the middle of the pool it throws (world
 * px), the pool's radius and its color (`#rrggbb`, `#rgb`, `r,g,b` or
 * `rgb(r, g, b)`). `ry` flattens the pool into an oval lying on the ground
 * (a window's light on the snow); `power` dims it (0 to 1, 1 by default).
 */
export type NatalLight = { x: number; y: number; r: number; color: string; ry?: number; power?: number }

/**
 * Each room's lights from its decoration's own front (`<room>Lights`), read
 * with the town's own when the room's night is baked. THE ONE PLACE TO WIRE
 * THEM: add the front's function to its room's list.
 */
const FRONT_LIGHTS: Record<TownRoomId, readonly (() => readonly NatalLight[])[]> = {
  plaza: [plazaLights],
  pier: [() => pierLights(realmWinter.eve)],
  trail: [trailLights],
  // The three rooms indoors light their own night (`drawRoomOverhead` in `render/realmNatalRooms.ts`, from `cafeLights`, `arcadeLights` and `gameCornerLights`): the town's layer stays out of them.
  cafe: [],
  arcade: [],
  gameCorner: [],
  // The chalet lights its own room (`render/chaletArt.ts`): the town's night stays out of it.
  chalet: [],
}

const WARM = '#ffc478'
const HEARTH = '#ffb060'
const TREE = '#ffd68c'

/** What the screen says stands on the plaza's lot now (`ui/realmLife.ts`): the chalet's windows light with the town's. */
export const nightScene: { chalet: boolean; exterior: BaseExterior } = { chalet: false, exterior: 'cave' }

/* ---------------- The town's own lights ---------------- */

/** The town's pieces whose own pixels shine (lit windows, a sign's bulbs): found by color in the piece's art, each cluster a light. */
const SHINING: ReadonlySet<TownArt> = new Set<TownArt>(['cafe', 'arcade', 'gameCorner', 'lamp'])

/** The game screens glowing in a building's round windows, in px of its winter twin's picture (`w`: the twin's width). */
const SCREENS: Partial<Record<TownArt, { w: number; color: string; at: readonly { x: number; y: number }[] }>> = {
  arcade: { w: 140, color: '#8fe4ff', at: [{ x: 30, y: 80 }, { x: 91, y: 84 }] },
  gameCorner: { w: 124, color: '#7fe0c8', at: [{ x: 24, y: 72 }, { x: 82, y: 75 }] },
}

/** A lit pixel: bright and warm (a window's yellow, a bulb's orange), never the snow or the wood. */
const shines = (r: number, g: number, b: number) => r >= 228 && g >= 150 && b <= 150 && r - b >= 90 && g - b >= 40

/** A piece's lit pixels gathered into clusters: each one's box and pixels (px of the picture). */
type Cluster = { x0: number; y0: number; x1: number; y1: number; px: number[] }

const clusterCache = new WeakMap<object, readonly Cluster[]>()

/** The clusters of lit pixels in a picture (at least `MIN_CLUSTER` px each, joined across gaps of a pixel: a window's bars). */
const MIN_CLUSTER = 10
const clustersOf = (img: CanvasImageSource & { width: number; height: number }): readonly Cluster[] => {
  const held = clusterCache.get(img)
  if (held) return held
  const { width: w, height: h } = img
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  ctx.drawImage(img, 0, 0)
  const data = readPixels(ctx, 0, 0, w, h)?.data
  canvas.width = canvas.height = 0
  const out: Cluster[] = []
  if (data) {
    const on = new Uint8Array(w * h)
    for (let i = 0; i < w * h; i++) on[i] = data[i * 4 + 3]! > 200 && shines(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!) ? 1 : 0
    for (let s = 0; s < w * h; s++) {
      if (on[s] !== 1) continue
      const c: Cluster = { x0: w, y0: h, x1: 0, y1: 0, px: [] }
      const queue = [s]
      on[s] = 2
      while (queue.length) {
        const i = queue.pop()!
        const x = i % w
        const y = (i / w) | 0
        c.px.push(i)
        c.x0 = Math.min(c.x0, x)
        c.x1 = Math.max(c.x1, x)
        c.y0 = Math.min(c.y0, y)
        c.y1 = Math.max(c.y1, y)
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx
            const ny = y + dy
            if (nx < 0 || ny < 0 || nx >= w || ny >= h || on[ny * w + nx] !== 1) continue
            on[ny * w + nx] = 2
            queue.push(ny * w + nx)
          }
        }
      }
      if (c.px.length >= MIN_CLUSTER) out.push(c)
    }
  }
  clusterCache.set(img, out)
  return out
}

/** A room's pixels that shine on their own (world px, as indices into the room): the night never dims them. */
type Lit = { lights: NatalLight[]; shining: number[] }

/**
 * The town's own lights in a room: its lamp posts (the lantern and the pool
 * at its foot), each building's lit windows and the light they lay on the
 * snow before it, the portals, the lighthouse, the bases' doorways, the
 * chalet's windows, the strings of lights, the lit pines and the community
 * tree. Indoors, none.
 */
const townLights = (room: TownRoomId): Lit => {
  const { w, h } = REALM_ROOMS[room]
  const lights: NatalLight[] = []
  const shining: number[] = []
  if (TOWN_LAYOUT[room].indoor) return { lights, shining }
  for (const p of townArtPlaced(room, nightScene.exterior)) {
    const mid = p.mid
    if (p.id === 'lamp') lights.push({ x: mid, y: p.foot + 1, r: 46, ry: 20, color: WARM, power: 0.85 })
    else if (p.id === 'portalCoop') lights.push({ x: mid, y: p.foot - 40, r: 34, color: '#ff965a', power: 0.8 }, { x: mid, y: p.foot + 4, r: 30, ry: 10, color: '#ff965a', power: 0.5 })
    else if (p.id === 'portalArena') lights.push({ x: mid, y: p.foot - 44, r: 34, color: '#6eaaff', power: 0.8 }, { x: mid, y: p.foot + 4, r: 30, ry: 10, color: '#6eaaff', power: 0.5 })
    else if (p.id === 'lighthouse') lights.push({ x: mid, y: p.foot - 112, r: 44, color: '#fff0aa' })
    else if (p.id === 'carpentry') lights.push({ x: mid - 8, y: p.foot - 22, r: 30, color: HEARTH, power: 0.85 }, { x: mid - 8, y: p.foot + 5, r: 34, ry: 9, color: HEARTH, power: 0.55 })
    else if (p.id.startsWith('door')) lights.push({ x: mid, y: p.foot - 22, r: 26, color: WARM, power: 0.6 })
    // The screens in the arcade's and the Game Corner's round windows, and the light of their doors on the ground.
    const screens = SCREENS[p.id]
    if (screens && p.img.width === screens.w && !p.flip) {
      for (const at of screens.at) lights.push({ x: p.x + at.x, y: p.y + at.y, r: 15, color: screens.color, power: 0.9 })
      lights.push({ x: mid, y: p.foot + 6, r: 40, ry: 9, color: screens.color, power: 0.45 })
    }
    if (!SHINING.has(p.id)) continue
    for (const c of clustersOf(p.img)) {
      // A mirrored piece's pixels land mirrored.
      const at = (x: number) => p.x + (p.flip ? p.img.width - 1 - x : x)
      const cx = (at(c.x0) + at(c.x1)) / 2
      const cy = p.y + (c.y0 + c.y1) / 2
      const wide = c.x1 - c.x0 + 1
      const tall = c.y1 - c.y0 + 1
      for (const i of c.px) {
        const x = at(i % p.img.width)
        const y = p.y + ((i / p.img.width) | 0)
        if (x >= 0 && y >= 0 && x < w && y < h) shining.push(y * w + x)
      }
      // The Game Corner's golden coin glints rather than shines: a sign, not a lamp.
      lights.push({ x: cx, y: cy, r: Math.max(wide, tall) * 0.9 + 12, color: p.id === 'gameCorner' ? '#ffb45a' : WARM, power: p.id === 'gameCorner' ? 0.5 : 0.85 })
      // A window near the ground lays its light on the snow before the building.
      if (p.id !== 'lamp' && p.foot - (p.y + c.y1) < 44) lights.push({ x: cx, y: p.foot + 6, r: wide + 12, ry: 9, color: WARM, power: 0.6 })
    }
  }
  if (room === 'plaza' && nightScene.chalet) {
    // The chalet stands on its lot as its own art puts it (`render/chaletOutside.ts`): a window each side of the door, and the door's light on the step.
    const { x, y } = CHALET_LOT.at
    for (const dx of [-24, 25]) lights.push({ x: x + dx, y: y - 32, r: 17, color: HEARTH }, { x: x + dx, y: y + 9, r: 20, ry: 8, color: HEARTH, power: 0.6 })
    lights.push({ x: x - 1, y: y - 12, r: 20, color: WARM, power: 0.7 })
  }
  for (const p of NATAL_LAYOUT[room].props as readonly NatalProp[]) if (p.pic === 'pineLights') lights.push({ x: p.x, y: p.y - 24, r: 24, color: '#ffdc96', power: 0.8 }, { x: p.x, y: p.y, r: 26, ry: 9, color: '#ffdc96', power: 0.5 })
  // The strings of lights: a soft run of light along each (their bulbs blink over it, `render/realmNatal.ts`).
  for (const s of NATAL_LAYOUT[room].strands as readonly Strand[]) {
    const to = s.to === 'tree' ? treeTie() : s.to
    if (!to) continue
    const n = Math.max(1, Math.round(Math.hypot(to.x - s.from.x, to.y - s.from.y) / 20))
    for (let i = 0; i <= n; i++) {
      const k = i / n
      lights.push({ x: s.from.x + (to.x - s.from.x) * k, y: s.from.y + (to.y - s.from.y) * k + Math.sin(k * Math.PI) * s.sag + 3, r: 15, color: '#ffe6b4', power: 0.4 })
    }
  }
  if (room === 'plaza' && realmWinter.stage >= 4) {
    // The lit giant: its glow up the branches and the pool it throws round the basin.
    const tie = treeTie()
    const tall = tie ? (NATAL_TREE.foot.y - tie.y) / 0.72 : 150
    lights.push({ x: NATAL_TREE.foot.x, y: NATAL_TREE.foot.y - tall * 0.45, r: tall * 0.5, color: TREE }, { x: NATAL_TREE.foot.x, y: NATAL_TREE.foot.y + 2, r: 84, ry: 34, color: TREE, power: 0.75 })
  }
  return { lights, shining }
}

/**
 * Every light of a room's night: the town's own and its decoration's fronts'
 * (`FRONT_LIGHTS`). The layer's one list.
 */
export const nightLights = (room: TownRoomId): readonly NatalLight[] => [...townLights(room).lights, ...FRONT_LIGHTS[room].flatMap((lights) => lights())]

/* ---------------- The bake ---------------- */

type Rgb = readonly [number, number, number]

/** A light's color as RGB, 0 to 1: `#rrggbb`, `#rgb`, `r,g,b` or `rgb(r, g, b)`; a warm white for anything else. */
export const lightColor = (color: string): Rgb => {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())?.[1]
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
    return [parseInt(full.slice(0, 2), 16) / 255, parseInt(full.slice(2, 4), 16) / 255, parseInt(full.slice(4, 6), 16) / 255]
  }
  const parts = /(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/.exec(color)
  return parts ? [Math.min(1, Number(parts[1]) / 255), Math.min(1, Number(parts[2]) / 255), Math.min(1, Number(parts[3]) / 255)] : [1, 0.84, 0.6]
}

/** The dark each kind of night multiplies the town by: the device's night, and the Festa de Natal by day (a long dusk) and by night. */
const AMBIENT = {
  night: [0.5, 0.57, 0.88],
  eveDay: [0.7, 0.72, 0.94],
  eveNight: [0.43, 0.5, 0.86],
} as const satisfies Record<string, Rgb>

/** How many steps a pool's light falls off in (no gradient), and how strongly its color is added back over the frame. */
const STEPS = 6
const GLOW = 0.3

/**
 * A room's light map for `lights` under `ambient`: `shade` multiplies the
 * frame (the ambient dark, lifted to a warm white inside each pool, in
 * hard steps) and `glow` is added over it (each pool's own color).
 * `shining` pixels are never dimmed. Pure pixels: `w` × `h` RGBA each.
 */
export const lightMap = (w: number, h: number, lights: readonly NatalLight[], shining: readonly number[], ambient: Rgb) => {
  const sum = new Float32Array(w * h)
  const red = new Float32Array(w * h)
  const green = new Float32Array(w * h)
  const blue = new Float32Array(w * h)
  for (const l of lights) {
    const rx = l.r
    const ry = l.ry ?? l.r
    if (!(rx > 0.5 && ry > 0.5)) continue
    const [cr, cg, cb] = lightColor(l.color)
    const power = Math.max(0, Math.min(1, l.power ?? 1))
    for (let y = Math.max(0, Math.floor(l.y - ry)); y <= Math.min(h - 1, Math.ceil(l.y + ry)); y++) {
      for (let x = Math.max(0, Math.floor(l.x - rx)); x <= Math.min(w - 1, Math.ceil(l.x + rx)); x++) {
        const d = ((x - l.x) / rx) ** 2 + ((y - l.y) / ry) ** 2
        if (d >= 1) continue
        const f = (1 - d) * power
        const i = y * w + x
        sum[i]! += f
        red[i]! += f * cr
        green[i]! += f * cg
        blue[i]! += f * cb
      }
    }
  }
  const shade = new Uint8ClampedArray(w * h * 4)
  const glow = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const total = sum[i]!
    const x = i % w
    const y = (i / w) | 0
    const lit = Math.min(1, total) * STEPS
    // Hard steps, with a one-pixel checker where one meets the next: rings of light, never a gradient nor a haze of dots.
    const edge = lit % 1
    const q = Math.min(STEPS, Math.floor(lit) + (edge > 0.82 && ((x + y) & 1) === 0 ? 1 : 0)) / STEPS
    const hr = total > 0 ? red[i]! / total : 1
    const hg = total > 0 ? green[i]! / total : 1
    const hb = total > 0 ? blue[i]! / total : 1
    // Inside a pool the frame comes back to itself, a touch of the light's color in it.
    shade[i * 4] = Math.round((ambient[0] + (0.75 + 0.25 * hr - ambient[0]) * q) * 255)
    shade[i * 4 + 1] = Math.round((ambient[1] + (0.75 + 0.25 * hg - ambient[1]) * q) * 255)
    shade[i * 4 + 2] = Math.round((ambient[2] + (0.75 + 0.25 * hb - ambient[2]) * q) * 255)
    shade[i * 4 + 3] = 255
    glow[i * 4] = Math.round(hr * 255)
    glow[i * 4 + 1] = Math.round(hg * 255)
    glow[i * 4 + 2] = Math.round(hb * 255)
    glow[i * 4 + 3] = Math.round(q * GLOW * 255)
  }
  for (const i of shining) {
    shade[i * 4] = shade[i * 4 + 1] = shade[i * 4 + 2] = 255
    glow[i * 4 + 3] = Math.max(glow[i * 4 + 3]!, Math.round(GLOW * 0.8 * 255))
  }
  return { shade, glow }
}

type Baked = { room: TownRoomId; key: string; shade: HTMLCanvasElement; glow: HTMLCanvasElement }

/** The night of the room on screen: one room's at a time. */
const baked = canvasCache<'night', Baked>()
/** The last look at whether the room's lights changed (s on the drawing clock), and how often it's taken. */
let looked = -1e9
const LOOK_EVERY = 1

/** Which dark is up: null by day outside the Festa de Natal. */
const ambientNow = (): keyof typeof AMBIENT | null => (realmWinter.eve ? (realmWinter.night ? 'eveNight' : 'eveDay') : realmWinter.night ? 'night' : null)

/** Whether the town's night is up in a room now: outdoors, with the lights lit (by night, and all the Festa de Natal long). */
export const nightUp = (room: TownRoomId) => realmWinter.on && !TOWN_LAYOUT[room].indoor && ambientNow() !== null

/** What a room's night depends on, as text: baked again when it changes. */
const keyOf = (room: TownRoomId, ambient: string, lights: readonly NatalLight[]) => {
  let sum = 0
  for (const l of lights) sum = (Math.imul(sum, 31) + Math.round(l.x * 7 + l.y * 13 + l.r * 17 + (l.ry ?? 0) * 19 + (l.power ?? 1) * 23) + l.color.length) | 0
  return `${room}:${ambient}:${townArtCount()}:${lights.length}:${sum}`
}

const bake = (room: TownRoomId, time: number): Baked | null => {
  const ambient = ambientNow()
  if (!ambient) return null
  let held = baked.get('night')
  if (held?.room === room && time - looked < LOOK_EVERY && time >= looked) return held
  looked = time
  const own = townLights(room)
  const lights = [...own.lights, ...FRONT_LIGHTS[room].flatMap((list) => list())]
  const key = keyOf(room, ambient, lights)
  if (held?.key === key) return held
  const { w, h } = REALM_ROOMS[room]
  const map = lightMap(w, h, lights, own.shining, AMBIENT[ambient])
  const canvas = (pixels: Uint8ClampedArray) => {
    const c = createCanvas(w, h)
    const image = context2d(c).createImageData(w, h)
    image.data.set(pixels)
    context2d(c).putImageData(image, 0, 0)
    return c
  }
  if (held) held.shade.width = held.shade.height = held.glow.width = held.glow.height = 0
  held = { room, key, shade: canvas(map.shade), glow: canvas(map.glow) }
  baked.set('night', held)
  return held
}

/**
 * Lays a room's night over the frame (camera at `camX`, `camY`): the baked
 * dark and, unless the frame is lean, the pools' glow added back. Leaves the
 * context adding (`lighter`) for the caller's own blinking lights when it
 * drew, and says so; the caller sets `source-over` back.
 */
export const drawNightLayer = (ctx: Ctx, room: TownRoomId, camX: number, camY: number, time: number) => {
  if (!nightUp(room)) return false
  const night = bake(room, time)
  if (!night) return false
  const x = -Math.round(camX)
  const y = -Math.round(camY)
  ctx.globalCompositeOperation = 'multiply'
  ctx.drawImage(night.shade, x, y)
  ctx.globalCompositeOperation = 'lighter'
  if (!detail.lean) ctx.drawImage(night.glow, x, y)
  return true
}

/** Dev: forgets the baked night, so the next frame bakes it again. */
export const relight = () => {
  looked = -1e9
  const held = baked.get('night')
  if (held) held.key = ''
}

/* ---------------- Lights that move ---------------- */

const haloArt = canvasCache<string, HTMLCanvasElement>()

/** A small pool of light to add over the night for something that moves (a trainer's lantern): three bands, no gradient. */
export const halo = (r: number, color: string) => {
  const key = `${r}:${color}`
  let c = haloArt.get(key)
  if (c) return c
  const [cr, cg, cb] = lightColor(color).map((v) => Math.round(v * 255)) as [number, number, number]
  c = createCanvas(r * 2, r)
  const g = context2d(c)
  for (let y = 0; y < r; y++) {
    for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot((x + 0.5 - r) / r, (y + 0.5 - r / 2) / (r / 2))
      if (d > 1) continue
      g.fillStyle = `rgba(${cr},${cg},${cb},${d < 0.4 ? 0.22 : d < 0.72 ? 0.13 : 0.06})`
      g.fillRect(x, y, 1, 1)
    }
  }
  haloArt.set(key, c)
  return c
}
