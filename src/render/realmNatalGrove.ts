import { assetUrl } from '../assets'
import type { BaseExterior } from '../data/secretBases'
import type { Dir8 } from '../engine/math'
import { artImages, canvasCache, context2d, createCanvas, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { presentSprite } from './chaletPresents'
import type { Piece } from './plaza'
import { detail, safeShare } from './quality'
import { ENTRANCE_ART, GROVE_HOST, TOWN_LAYOUT } from './realmLayout'
import { realmWinter } from './realmNatalArt'
import {
  ENTRANCE_DRESS,
  EVE_GUESTS,
  GROVE_ART,
  GROVE_FIRE,
  GROVE_IGLOO,
  GROVE_PIECES,
  GROVE_PRESENTS,
  IGLOO_DOOR,
  IGLOO_GUEST,
  WREATHS,
  groveLights,
  type GroveArt,
  type GroveLight,
  type GrovePiece,
} from './realmNatalGroveLayout'
import { drawPokemon, loadSpecies, loadedSprites, placeFrame, type FramePlace } from './sprites'

/**
 * Natal 2026's Christmas grove on the Poké Realm's trail, drawn
 * (`render/realmNatalGroveLayout.ts` says where everything stands;
 * `render/realmNatal.ts` calls here for the trail by a line each): the
 * PixelLab pieces standing among the walkers, the campfire burning, Spheal
 * peeking out of the igloo, the chalet's presents, the wreath on your base's
 * entrance, Sudowoodo dressed as a Christmas tree, and over everyone the
 * night's motes of light and the Festa de Natal's sky lanterns.
 *
 * Everything reads `realmWinter` (`dressRealm` sets it once a frame): off,
 * nothing here is asked for. What never moves (shadows, the fire's thawed
 * ring, hay and sawdust on the snow) is baked into one layer per day's dress;
 * what moves is a function of the clock. A lean frame sheds the sparks and
 * thins the motes and the lanterns.
 */

type Ctx = CanvasRenderingContext2D

/* ---------------- Art ---------------- */

type Pic = GroveArt | 'fire' | 'wreath'

const pictures = artImages((id: Pic) => assetUrl(id === 'wreath' ? 'furniture/xmasWreath.png' : `realm/natal/grove/${id}.png`))
const canvases = canvasCache<Pic, HTMLCanvasElement>()
const flipped = canvasCache<Pic, HTMLCanvasElement>()

/** A picture ready to draw, or null while it's on its way. */
const art = (id: Pic) => {
  let c = canvases.get(id)
  if (!c) {
    const copy = pictures.copy(id)
    if (copy) canvases.set(id, (c = copy))
  }
  return c ?? null
}

const mirrored = (id: Pic) => {
  let c = flipped.get(id)
  if (c) return c
  const src = art(id)
  if (!src) return null
  c = createCanvas(src.width, src.height)
  const g = context2d(c)
  g.scale(-1, 1)
  g.drawImage(src, -src.width, 0)
  flipped.set(id, c)
  return c
}

/** The campfire's loop: frames side by side in one strip. */
const FIRE = { w: 46, h: 54, frames: 9, fps: 10 } as const

/** The species the grove draws itself (the room's own figures load with `dressRealm`). */
const OWN_DEX = [IGLOO_GUEST.dex, ...EVE_GUESTS.map((g) => g.dex)]

let loading = false

/** Starts the grove's pictures and Pokémon loading (once). */
const load = () => {
  if (loading) return
  loading = true
  for (const p of GROVE_PIECES) pictures.get(p.art)
  pictures.get('fire')
  pictures.get('wreath')
  pictures.get('swag')
  pictures.get('skyLanternA')
  pictures.get('skyLanternB')
  for (const dex of OWN_DEX) void loadSpecies(dex).catch(() => {})
}

/** Whether the lights are lit: by night, and all the Christmas Night long. */
const lit = () => realmWinter.night || realmWinter.eve

/** Whether a piece stands today: the Festa's only then, the deep snow's once it lies. */
const stands = (p: { eve?: true; deep?: number }) => (!p.eve || realmWinter.eve) && (p.deep === undefined || realmWinter.depth >= p.deep)

/** The exterior your base wears (the entrance's wreath hangs where its opening is). */
let exterior: BaseExterior = 'cave'
/** Tells the grove which exterior your base's entrance wears. */
export const groveWears = (e: BaseExterior) => void (exterior = e)
/** The exterior the entrance's wreath follows now (the dev console prints it). */
export const groveWorn = () => exterior

/* ---------------- Under everyone ---------------- */

/** The meadow's grass under the snow, where the fire thawed it (`render/realmArt.ts`'s shades), and the wet rim. */
const THAW = ['#74b452', '#6eac4e', '#67a448', '#8fd068'] as const
const THAW_RIM = '#c9d8c2'
const HAY = ['#e8c860', '#d0a840', '#f4dc88'] as const
const DUST = ['#e0c090', '#c8a068', '#f0d8a8'] as const
const SHADOW_ALPHA = 0.3
const SQUASH = 0.28

/** How far the fire's thaw reaches round it (px), across and down. */
const THAW_REACH = { rx: 36, ry: 15 } as const

const ROOM = { w: 640, h: 480 } as const

/** Sprinkles `n` one-pixel flecks of `colors` in an oval, the same every time. */
const sprinkle = (g: Ctx, x: number, y: number, rx: number, ry: number, n: number, colors: readonly string[], seed: number) => {
  for (let i = 0; i < n; i++) {
    const a = hash2(i, 1, seed) * Math.PI * 2
    const d = Math.sqrt(hash2(i, 2, seed))
    g.fillStyle = colors[Math.floor(hash2(i, 3, seed) * colors.length)]!
    g.fillRect(Math.round(x + Math.cos(a) * d * rx), Math.round(y + Math.sin(a) * d * ry), hash2(i, 4, seed) < 0.3 ? 2 : 1, 1)
  }
}

/** The layer that never moves: the thawed ring, hay and sawdust on the snow, and every piece's shadow. */
const bake = () => {
  const layer = createCanvas(ROOM.w, ROOM.h)
  const g = context2d(layer)
  // Round the fire the snow is gone: grass, dithered out into the white, a wet rim where they meet.
  const { x: fx, y: fy } = GROVE_FIRE
  for (let y = -THAW_REACH.ry - 2; y <= THAW_REACH.ry + 2; y++) {
    for (let x = -THAW_REACH.rx - 2; x <= THAW_REACH.rx + 2; x++) {
      const d = Math.hypot(x / THAW_REACH.rx, y / THAW_REACH.ry) + (hash2(x + 900, y + 900, 2531) - 0.5) * 0.24
      if (d > 1.06) continue
      const r = hash2(x + 900, y + 900, 2532)
      g.fillStyle = d > 0.94 ? THAW_RIM : THAW[r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.93 ? 2 : 3]!
      if (d > 0.8 && d <= 0.94 && r < (d - 0.8) * 5) continue
      g.fillRect(fx + x, fy - 8 + y, 1, 1)
    }
  }
  // Hay fallen round the trough, sawdust under the sawhorse.
  for (const p of GROVE_PIECES) {
    if (p.art === 'trough') sprinkle(g, p.x - 4, p.y + 4, 30, 10, 46, HAY, 2533)
    if (p.art === 'sawhorse') sprinkle(g, p.x - 6, p.y + 1, 30, 7, 60, DUST, 2534)
  }
  // The shadows, cut as one mask so two lying over each other don't darken twice.
  const mask = createCanvas(ROOM.w, ROOM.h)
  const m = context2d(mask)
  for (const p of GROVE_PIECES) {
    if (p.flat || !stands(p)) continue
    const src = p.flip ? mirrored(p.art) : art(p.art)
    if (!src) continue
    const h = Math.max(1, Math.round(src.height * SQUASH))
    m.drawImage(src, 0, 0, src.width, src.height, p.x - (src.width >> 1) + 2, p.y - h + 2, src.width, h)
  }
  m.fillStyle = '#000'
  for (const p of GROVE_PRESENTS) {
    if (!stands(p)) continue
    const s = presentSprite(p.box)
    m.beginPath()
    m.ellipse(p.x + 1, p.y, (s.width >> 1) + 1, 2, 0, 0, Math.PI * 2)
    m.fill()
  }
  m.globalCompositeOperation = 'source-in'
  m.fillStyle = 'rgb(30,40,30)'
  m.fillRect(0, 0, ROOM.w, ROOM.h)
  g.globalAlpha = SHADOW_ALPHA
  g.drawImage(mask, 0, 0)
  g.globalAlpha = 1
  return layer
}

const layers = canvasCache<'ground', { key: string; canvas: HTMLCanvasElement }>()

/** Under everyone: the grove's baked layer (made again as its pictures land and when the day's dress changes). */
export const drawGroveGround = (ctx: Ctx, camX: number, camY: number) => {
  load()
  // Made again as the pictures land (a few at a time), and once more when all are in.
  const landed = GROVE_PIECES.every((p) => canvases.has(p.art)) ? 'all' : canvases.size >> 3
  const key = `${landed}:${realmWinter.eve}:${Math.round(realmWinter.depth * 10)}`
  let layer = layers.get('ground')
  if (layer?.key !== key) layers.set('ground', (layer = { key, canvas: bake() }))
  ctx.drawImage(layer.canvas, -Math.round(camX), -Math.round(camY))
}

/* ---------------- Sudowoodo, the Christmas tree ---------------- */

/** Room round a frame for what hangs past it (the star over the head). */
const PAD = 8

const STAR = ['...1...', '..121..', '1112111', '.12321.', '..121..', '.11.11.', '.1...1.']
const STAR_INK: Record<string, string> = { 1: '#e0a020', 2: '#ffd84a', 3: '#fff6b0' }
const STAR_LINE = '#6a3c08'
const TINSEL = ['#2a9a4c', '#17542c'] as const
const BULB = [
  { lit: '#ff5a4a', rest: '#b8303a' },
  { lit: '#ffe04a', rest: '#c8962a' },
  { lit: '#5ab4ff', rest: '#3468c8' },
  { lit: '#ffffff', rest: '#c6d5ea' },
] as const
const BAUBLE = [
  { body: '#e03a3a', hi: '#ff9a8a', lo: '#8a1c28' },
  { body: '#ffd84a', hi: '#fff6b0', lo: '#b07818' },
  { body: '#5ab4ff', hi: '#c8ecff', lo: '#2a58a8' },
] as const

type Dress = { canvas: HTMLCanvasElement; bulbs: readonly { x: number; y: number; c: number }[]; star: { x: number; y: number } }

/**
 * What Sudowoodo wears facing `dir`, read off its own idle frame so it fits
 * whichever way it stands: a gold star on the tip of its head, a garland of
 * tinsel and bulbs zigzagging down its trunk, and a bauble hanging under each
 * of its green hands. `canvas` is the frame's size plus `PAD` all round and
 * holds what doesn't blink; `bulbs` blink live, and `star` is the star's middle (it twinkles).
 */
const dress = (img: CanvasImageSource, fw: number, fh: number, dir: Dir8): Dress | null => {
  const frame = createCanvas(fw, fh)
  const fctx = context2d(frame)
  fctx.drawImage(img, 0, dir * fh, fw, fh, 0, 0, fw, fh)
  const px = readPixels(fctx, 0, 0, fw, fh)?.data
  if (!px) return null
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= fw || y >= fh ? 0 : (y * fw + x) * 4)
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < fw && y < fh && px[at(x, y) + 3]! > 128
  const green = (x: number, y: number) => solid(x, y) && px[at(x, y) + 1]! > px[at(x, y)]! + 24 && px[at(x, y) + 1]! > px[at(x, y) + 2]! + 24
  const line = (x: number, y: number) => solid(x, y) && px[at(x, y)]! + px[at(x, y) + 1]! + px[at(x, y) + 2]! < 60
  const wood = (x: number, y: number) => solid(x, y) && !green(x, y) && !line(x, y)
  const canvas = createCanvas(fw + PAD * 2, fh + PAD * 2)
  const g = context2d(canvas)
  const dot = (x: number, y: number, color: string) => ((g.fillStyle = color), g.fillRect(x + PAD, y + PAD, 1, 1))

  let top = -1
  let bottom = -1
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (solid(x, y)) (top < 0 && (top = y), (bottom = y))
  if (top < 0) return null

  // The trunk: each row's longest run of wood, below the head's fork and above the feet.
  const bulbs: { x: number; y: number; c: number }[] = []
  const from = top + Math.round((bottom - top) * 0.42)
  const to = bottom - Math.max(3, Math.round((bottom - top) * 0.2))
  let step = 0
  for (let y = from; y <= to; y++) {
    let best = { x: 0, n: 0 }
    for (let x = 0, run = 0; x <= fw; x++) {
      if (wood(x, y)) run++
      else {
        if (run > best.n) best = { x: x - run, n: run }
        run = 0
      }
    }
    if (best.n < 3) continue
    // A zigzag: across the trunk and back every few rows.
    const span = best.n - 1
    const k = (step * 2) % (span * 2 || 1)
    const x = best.x + (k <= span ? k : span * 2 - k)
    dot(x, y, TINSEL[0])
    if (wood(x + 1, y)) dot(x + 1, y, TINSEL[1])
    if (step % 2 === 0) bulbs.push({ x, y, c: (step >> 1) % BULB.length })
    step++
  }

  // A bauble under each green hand: its lowest pixel's column.
  const seen = new Uint8Array(fw * fh)
  let hung = 0
  for (let y0 = 0; y0 < fh; y0++) {
    for (let x0 = 0; x0 < fw; x0++) {
      if (!green(x0, y0) || seen[y0 * fw + x0]) continue
      const stack = [[x0, y0] as const]
      seen[y0 * fw + x0] = 1
      let low = { x: x0, y: y0 }
      let size = 0
      while (stack.length) {
        const [x, y] = stack.pop()!
        size++
        if (y > low.y) low = { x, y }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
          const nx = x + dx
          const ny = y + dy
          if (green(nx, ny) && !seen[ny * fw + nx]) (seen[ny * fw + nx] = 1), stack.push([nx, ny])
        }
      }
      if (size < 4) continue
      const b = BAUBLE[hung++ % BAUBLE.length]!
      // Hung by a thread under the hand's outline: a round bead with a glint.
      const by = low.y + 2
      dot(low.x, by, STAR_LINE)
      g.fillStyle = b.lo
      g.fillRect(low.x - 1 + PAD, by + 1 + PAD, 3, 3)
      g.fillStyle = b.body
      g.fillRect(low.x - 1 + PAD, by + 1 + PAD, 2, 2)
      dot(low.x - 1, by + 1, b.hi)
    }
  }

  // The star, on the highest tip of the head.
  let tipX = 0
  let tips = 0
  for (let x = 0; x < fw; x++) if (solid(x, top)) (tipX += x), tips++
  const cx = Math.round(tipX / tips)
  const sy = top - STAR.length + 1
  STAR.forEach((row, y) => [...row].forEach((ch, x) => STAR_INK[ch] && dot(cx - 3 + x, sy + y, STAR_INK[ch]!)))
  // Its outline: the empty pixels touching it, above the head.
  const star = (x: number, y: number) => y >= 0 && y < STAR.length && x >= 0 && x < 7 && STAR[y]![x] !== '.'
  for (let y = -1; y < STAR.length - 1; y++) {
    for (let x = -1; x <= 7; x++) {
      if (star(x, y) || !(star(x + 1, y) || star(x - 1, y) || star(x, y + 1) || star(x, y - 1))) continue
      if (!solid(cx - 3 + x, sy + y)) dot(cx - 3 + x, sy + y, STAR_LINE)
    }
  }
  return { canvas, bulbs, star: { x: cx, y: sy + 3 } }
}

const dresses = canvasCache<Dir8, Dress>()
const place: FramePlace = { anim: 'Idle', fw: 0, fh: 0, frames: 0, frame: 0, dx: 0, dy: 0 }

/** Draws Sudowoodo's dress over it where `drawPokemon` put it (the same arguments). */
export const drawSudowoodoDress = (ctx: Ctx, dir: Dir8, x: number, y: number, time: number) => {
  const s = loadedSprites(GROVE_HOST.dex)
  if (!s || !placeFrame(s, 'Idle', time, x, y, 1, true, place)) return
  let d = dresses.get(dir)
  if (!d) {
    const made = dress(s.anims.Idle.img, place.fw, place.fh, dir)
    if (!made) return
    dresses.set(dir, (d = made))
  }
  ctx.drawImage(d.canvas, place.dx - PAD, place.dy - PAD)
  const on = lit()
  const beat = Math.floor(time * 2.4)
  for (const [i, b] of d.bulbs.entries()) {
    const shining = on ? detail.lean || (i + beat) % 3 !== 0 : (i + beat) % 4 === 0
    ctx.fillStyle = shining ? BULB[b.c]!.lit : BULB[b.c]!.rest
    ctx.fillRect(place.dx + b.x, place.dy + b.y, 1, 1)
  }
  // The star twinkles.
  if (!detail.lean && (time * 0.8) % 2.2 < 0.22) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(place.dx + d.star.x - 1, place.dy + d.star.y, 3, 1)
    ctx.fillRect(place.dx + d.star.x, place.dy + d.star.y - 1, 1, 3)
  }
}

/* ---------------- Among the walkers ---------------- */

/** Draws a picture with its feet at (x, y) in the room, unless it's out of view. */
const stand = (ctx: Ctx, src: HTMLCanvasElement, x: number, y: number, camX: number, camY: number) => {
  const left = Math.round(x - camX) - (src.width >> 1)
  const top = Math.round(y - camY) - src.height
  if (left > ctx.canvas.width || top > ctx.canvas.height || left + src.width < 0 || top + src.height < 0) return
  ctx.drawImage(src, left, top)
}

const HEAP_INK = { top: '#ffffff', snow: '#f2f6fc', shade: '#c6d5ea', line: '#8ea6c8' } as const
const heaps = canvasCache<number, HTMLCanvasElement>()

/** A heap of snow `rx` px to each side: what stands where a snowman or a fort is yet to be built (the snow isn't deep enough). */
const heap = (rx: number) => {
  let c = heaps.get(rx)
  if (c) return c
  const h = Math.max(5, Math.round(rx * 0.6))
  c = createCanvas(rx * 2 + 2, h + 1)
  const g = context2d(c)
  for (let x = -rx; x <= rx; x++) {
    const top = h - Math.round(Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * (h - 1) + (hash2(x + 40, rx, 2545) < 0.3 ? 1 : 0))
    for (let y = top; y <= h; y++) {
      g.fillStyle = y === top ? (Math.abs(x) === rx ? HEAP_INK.line : HEAP_INK.top) : y === h ? HEAP_INK.line : y >= h - 2 || x > rx * 0.55 ? HEAP_INK.shade : HEAP_INK.snow
      g.fillRect(x + rx + 1, y, 1, 1)
    }
  }
  heaps.set(rx, c)
  return c
}

const pieceOf = (p: GrovePiece): Piece => ({
  y: p.flat ? -1 : p.y,
  draw: (ctx, camX, camY) => {
    if (p.eve && !realmWinter.eve) return
    // Until the snow lies deep enough to build it, a heap waits in its place.
    if (p.deep !== undefined && realmWinter.depth < p.deep) return stand(ctx, heap((GROVE_ART[p.art] as { foot?: readonly [number, number] }).foot?.[0] ?? 8), p.x, p.y, camX, camY)
    const src = p.flip ? mirrored(p.art) : art(p.art)
    if (src) stand(ctx, src, p.x, p.y, camX, camY)
  },
})

/** Sparks off the fire: how many, how high they climb (px) and how long one lives (s). */
const SPARKS = { n: 7, rise: 38, life: 1.7 } as const
const SPARK_INK = ['#fff6b0', '#ffd84a', '#ff9a3a', '#e0542a'] as const

const firePiece: Piece = {
  y: GROVE_FIRE.y,
  draw: (ctx, camX, camY, time) => {
    const strip = art('fire')
    if (!strip) return
    const left = Math.round(GROVE_FIRE.x - camX) - (FIRE.w >> 1)
    const top = Math.round(GROVE_FIRE.y - camY) - FIRE.h
    ctx.drawImage(strip, (Math.floor(time * FIRE.fps) % FIRE.frames) * FIRE.w, 0, FIRE.w, FIRE.h, left, top, FIRE.w, FIRE.h)
    if (detail.lean) return
    for (let i = 0; i < SPARKS.n; i++) {
      const t = (time / SPARKS.life + hash2(i, 1, 2540)) % 1
      const sway = Math.sin(time * 2.1 + i * 1.9) * (2 + t * 5)
      ctx.fillStyle = SPARK_INK[Math.min(SPARK_INK.length - 1, Math.floor(t * SPARK_INK.length))]!
      ctx.fillRect(left + (FIRE.w >> 1) + Math.round((hash2(i, 2, 2540) - 0.5) * 12 + sway), top + 18 - Math.round(t * SPARKS.rise), 1, 1)
    }
  },
}

/** How long Spheal's round takes (s): it waits inside, comes to the door, looks out and goes back. */
const PEEK = { every: 11, out: 6.5, slide: 0.7, back: 15 } as const

/** How far back in the igloo Spheal is now (px): 0 at the door. */
const peek = (time: number) => {
  const t = time % PEEK.every
  if (t < PEEK.slide) return Math.round((1 - t / PEEK.slide) * PEEK.back)
  if (t < PEEK.out) return 0
  if (t < PEEK.out + PEEK.slide) return Math.round(((t - PEEK.out) / PEEK.slide) * PEEK.back)
  return PEEK.back
}

/** Spheal in the igloo's doorway: drawn through the opening only, sliding in from the dark. */
const guestPiece: Piece = {
  y: GROVE_IGLOO.y + 0.01,
  draw: (ctx, camX, camY, time) => {
    const s = loadedSprites(IGLOO_GUEST.dex)
    if (!s || !art('igloo')) return
    const back = peek(time)
    if (back >= PEEK.back) return
    const left = Math.round(GROVE_IGLOO.x - camX) - (GROVE_ART.igloo.w >> 1) + IGLOO_DOOR.x
    const top = Math.round(GROVE_IGLOO.y - camY) - GROVE_ART.igloo.h + IGLOO_DOOR.y
    ctx.save()
    ctx.beginPath()
    // The doorway's arch: narrower at the top.
    ctx.rect(left + 2, top, IGLOO_DOOR.w - 4, 3)
    ctx.rect(left, top + 3, IGLOO_DOOR.w, IGLOO_DOOR.h - 3)
    ctx.clip()
    drawPokemon(ctx, s, 'Idle', IGLOO_GUEST.facing, time, Math.round(IGLOO_GUEST.x - camX), Math.round(IGLOO_GUEST.y - camY) - back)
    ctx.restore()
  },
}

const presentPieces = (): Piece[] =>
  GROVE_PRESENTS.map((p) => ({
    y: p.y,
    draw: (ctx, camX, camY) => {
      if (stands(p)) stand(ctx, presentSprite(p.box), p.x, p.y, camX, camY)
    },
  }))

/** What hangs on the town's own pieces, each drawn right after its piece: the wreath on your entrance, on the board and on the workshop. */
const hungPieces = (): Piece[] => {
  const entrance = TOWN_LAYOUT.trail.props.find((p) => p.mine)!
  const hang = (id: 'wreath' | 'swag', ctx: Ctx, x: number, y: number, camX: number, camY: number) => {
    const src = art(id)
    if (src) ctx.drawImage(src, Math.round(x - camX) - (src.width >> 1), Math.round(y - camY) - (src.height >> 1))
  }
  return [
    {
      y: entrance.y + 0.01,
      draw: (ctx, camX, camY) => {
        const d = ENTRANCE_DRESS[exterior]
        hang(d.art, ctx, entrance.x + ENTRANCE_ART[exterior].dx + d.dx, entrance.y + d.dy, camX, camY)
      },
    },
    ...WREATHS.map((w, i): Piece => ({ y: [206, 404][i]! + 0.01, draw: (ctx, camX, camY) => hang('wreath', ctx, w.x, w.y, camX, camY) })),
    { y: GROVE_HOST.y + 0.01, draw: (ctx, camX, camY, time) => drawSudowoodoDress(ctx, GROVE_HOST.facing, Math.round(GROVE_HOST.x - camX), Math.round(GROVE_HOST.y - camY), time) },
  ]
}

const guestPieces = (): Piece[] =>
  EVE_GUESTS.map((f) => ({
    y: f.y,
    draw: (ctx, camX, camY, time) => {
      const s = realmWinter.eve ? loadedSprites(f.dex) : undefined
      if (s) drawPokemon(ctx, s, 'Idle', f.facing, time, Math.round(f.x - camX), Math.round(f.y - camY) - f.lift)
    },
  }))

let pieces: readonly Piece[] | null = null

/** The grove's standing pieces, sorted by their feet among the walkers like the town's. */
export const grovePieces = (): readonly Piece[] => {
  load()
  return (pieces ??= [...GROVE_PIECES.map(pieceOf), firePiece, guestPiece, ...presentPieces(), ...hungPieces(), ...guestPieces()])
}

/* ---------------- Over everyone ---------------- */

/** Motes of light adrift among the trees by night: how many in the room, how far from its tree each starts and how far it wanders (px). */
const MOTES = { n: 40, spread: 30, wander: 14 } as const
const MOTE_INK = ['#fff2a8', '#ffe07a', '#ffd0a0'] as const

/** The trees the motes keep to: the room's own and the grove's pines (their middles, a little above the feet). */
const TREES = [
  ...TOWN_LAYOUT.trail.props.filter((p) => p.art.startsWith('tree')).map((p) => ({ x: p.x, y: p.y - 22 })),
  ...GROVE_PIECES.filter((p) => p.art.startsWith('pine')).map((p) => ({ x: p.x, y: p.y - 20 })),
]

const drawMotes = (ctx: Ctx, camX: number, camY: number, w: number, h: number, time: number) => {
  const n = Math.round(MOTES.n * (detail.lean ? 0.5 : 1) * safeShare(detail.safe))
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < n; i++) {
    // Each breathes: lit for a while, then dark.
    const glow = Math.sin(time * (0.5 + hash2(i, 5, 2550) * 0.6) + hash2(i, 6, 2550) * 6.3)
    if (glow < 0.05) continue
    const tree = TREES[Math.floor(hash2(i, 7, 2550) * TREES.length)]!
    const x = Math.round(tree.x + (hash2(i, 1, 2550) - 0.5) * 2 * MOTES.spread + Math.sin(time * 0.31 + i * 1.7) * MOTES.wander - camX)
    const y = Math.round(tree.y + (hash2(i, 2, 2550) - 0.5) * 2 * MOTES.spread + Math.cos(time * 0.23 + i * 2.3) * MOTES.wander * 0.6 - camY)
    if (x < -2 || y < -2 || x > w + 2 || y > h + 2) continue
    ctx.fillStyle = MOTE_INK[i % MOTE_INK.length]!
    ctx.fillRect(x, y, 1, 1)
    if (glow > 0.4) {
      ctx.globalAlpha = glow > 0.8 ? 0.6 : 0.3
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
      ctx.globalAlpha = 1
    }
  }
  ctx.globalCompositeOperation = 'source-over'
}

/** The Festa de Natal's sky lanterns: how many, how long one takes to rise out of the grove (s), and where they're let go. */
const SKY = { n: 7, time: 30, from: { x: 150, y: 250, w: 340, h: 170 } } as const

/** A sky lantern's own light: a round glow in three bands, no gradient (the night's halos are made the same way). */
const HALO = 20
const halos = canvasCache<'sky', HTMLCanvasElement>()
const halo = () => {
  let c = halos.get('sky')
  if (c) return c
  c = createCanvas(HALO * 2, HALO * 2)
  const g = context2d(c)
  for (let y = 0; y < HALO * 2; y++) {
    for (let x = 0; x < HALO * 2; x++) {
      const d = Math.hypot(x + 0.5 - HALO, y + 0.5 - HALO) / HALO
      if (d > 1) continue
      g.fillStyle = `rgba(255,176,96,${d < 0.4 ? 0.26 : d < 0.7 ? 0.15 : 0.07})`
      g.fillRect(x, y, 1, 1)
    }
  }
  halos.set('sky', c)
  return c
}

const drawSkyLanterns = (ctx: Ctx, camX: number, camY: number, w: number, h: number, time: number) => {
  const n = detail.lean ? 3 : SKY.n
  for (let i = 0; i < n; i++) {
    const t = (time / SKY.time + i / n + hash2(i, 3, 2560) * 0.1) % 1
    const src = art(i % 2 ? 'skyLanternA' : 'skyLanternB')
    if (!src) continue
    const x0 = SKY.from.x + hash2(i, 1, 2560) * SKY.from.w
    const y0 = SKY.from.y + hash2(i, 2, 2560) * SKY.from.h
    const x = Math.round(x0 + Math.sin(time * 0.4 + i * 2.1) * 10 + t * 60 - camX)
    const y = Math.round(y0 - t * (y0 + 60) - camY)
    if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue
    // They fade in as they're let go and out as they leave the room's top.
    ctx.globalAlpha = Math.min(1, t * 12, (1 - t) * 6)
    ctx.drawImage(src, x - 12, y - 27)
    if (!detail.lean) {
      // Its own light round it, breathing with the flame.
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha *= 0.75 + 0.25 * Math.sin(time * 5 + i)
      ctx.drawImage(halo(), x - HALO, y - 13 - HALO)
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.globalAlpha = 1
  }
}

/** Over everyone, after the night's tint: the motes among the trees by night, and the Festa's sky lanterns rising. */
export const drawGroveOverhead = (ctx: Ctx, camX: number, camY: number, w: number, h: number, time: number) => {
  if (lit()) drawMotes(ctx, camX, camY, w, h, time)
  if (realmWinter.eve) drawSkyLanterns(ctx, camX, camY, w, h, time)
}

/* ---------------- The night's halos ---------------- */

/**
 * The trail's sources of light, for the night's halos: world px, the halo's
 * radius and its color as `r,g,b` (the lanterns, the campfire, the lit pines,
 * the crystals' cold glow, the igloo's door, the workshop, Sudowoodo; the
 * Festa de Natal's extras on its days). Pure data: whoever draws the night
 * reads it.
 */
export const trailLights = (): readonly GroveLight[] => groveLights(realmWinter.eve)
