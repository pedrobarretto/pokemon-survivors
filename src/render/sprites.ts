import { assetUrl, canDecodeBitmaps, loadAssetBitmap, loadAssetImage } from '../assets'
import { bodyOf, type Body } from '../data/bodies'
import type { MegaForm } from '../data/megas'
import type { LegendForm } from '../data/legends'
import manifest from '../data/sprites.generated.json'
import { canvasRoom, createCanvas, context2d, drawable, fromStrings, onCanvasLoss, onCanvasPressure, onCanvasReset, readPixels } from '../engine/pixelart'
import { sheetsLocked } from '../game/communityGoal'
import type { Dir8 } from '../engine/math'
import { detail, type SafeLevel } from './quality'

/**
 * Loader/renderer for PMD SpriteCollab sheets. Each sheet has 8 rows (one per
 * direction) and N columns (frames). Durations are in 1/60s ticks. `Fly` is a
 * flyer's wingbeat up in the sky, for the species SpriteCollab has one for.
 */
export type AnimName = 'Walk' | 'Idle' | 'Hurt' | 'Fly'
export type Dex = number

/**
 * A sheet's pixels: a downloaded sheet's own decoded bitmap (`loadImage`), or the image itself where the
 * browser can't make one, or a canvas (a sheet shrunk to fit, recolored).
 */
export type SheetImage = HTMLImageElement | HTMLCanvasElement | ImageBitmap

export type Sheet = {
  img: SheetImage
  /** The URL it was downloaded from (the wearables' worker fetches it again); none for a canvas. */
  src?: string
  fw: number
  fh: number
  durations: readonly number[]
  totalTicks: number
  /** The sweep (`sweepSprites`) it was last drawn or asked for in; `GONE` once its species was dropped, and then it draws nothing. */
  seen: number
  /** Its frames' silhouettes (`overlay`), by `overlayKey`; null until the first one. */
  overlays: Map<number, Overlay> | null
  /** Each frame's opaque box (x, y, w, h; `frameBoxes`), read once its first silhouette is packed. */
  boxes?: Int16Array
}

export type SpeciesSprites = {
  dex: Dex
  anims: Record<Exclude<AnimName, 'Fly'>, Sheet> & { Fly?: Sheet }
  /** The portrait's URL, for DOM art (an <img>); never downloaded with the sheets. */
  portrait: string
  cry: string
  /** Distance from frame center down to the feet, in px. */
  footY: number
  /** Opaque body size on the first Walk frame (`bodyOf`). */
  bodyW: number
  bodyH: number
  /** The variant these sheets were downloaded for (absent on a stand-in): the wearables (`render/wearables.ts`) find their anchors by it. */
  variant?: { shiny: boolean; form?: FormKey }
  /** Set on sprites `fitSprites` shrank: the downloaded ones and the scale, so the wearables pin to the anchors they measured and shrink with the sprite. */
  fitted?: { from: SpeciesSprites; scale: number }
  /** The skin these sheets are (`skinSprites`): the wearables dress them apart from the species' own. */
  skin?: string
}

type ManifestAnims = Partial<Record<AnimName, { frameWidth: number; frameHeight: number; durations: number[] }>>
type ManifestVariant = { anims: ManifestAnims; portrait?: boolean; body?: Body }
type ManifestEntry = ManifestVariant & {
  shiny?: ManifestVariant
  forms?: Record<string, ManifestVariant & { shiny?: ManifestVariant }>
  /** Forms with a cry of their own in `<form>/cry.ogg` (`FORM_CRIES`), with or without sheets. */
  formCries?: string[]
}
const MANIFEST = manifest as Record<string, ManifestEntry>

type Manifest = typeof manifest
/** An alternate form with its own sheets (`FORMS` in scripts/dex.mjs), like Aegislash's `blade`. Inferred from the manifest. */
export type Form = { [K in keyof Manifest]: Manifest[K] extends { forms: infer F } ? keyof F : never }[keyof Manifest]

/**
 * A form the game may ask for: one with sheets, or a Mega's or a legend's (Primal Kyogre, Deoxys's
 * formes), whose sheets may not be downloaded yet (then the normal ones stand in).
 */
export type FormKey = Form | MegaForm | LegendForm

/** A species' folder under `public/assets/` (`assetUrl`). */
const base = (dex: Dex) => `pokemon/${dex}`
/** Alternate forms live in a `<form>/` subfolder, shinies in a `shiny/` one below the form's, each with their own sheets. */
const variantBase = (dex: Dex, shiny: boolean, form?: FormKey) => `${base(dex)}${form ? `/${form}` : ''}${shiny ? '/shiny' : ''}`
/**
 * A loaded variant's key: a number for a species' normal and shiny colors (the hot path: `sprites` runs for every
 * Pokémon on screen every frame, so no string is built there), a string for an alternate form.
 */
type Key = number | string
const cacheKey = (dex: Dex, shiny: boolean, form?: FormKey): Key => (form ? `${dex}:${form}${shiny ? 's' : ''}` : dex * 2 + (shiny ? 1 : 0))

/** A variant's manifest entry, or undefined when it has none. A form still behind the community goal (`sheetsLocked`) has none yet: it draws as the species' own. */
const manifestVariant = (dex: Dex, shiny: boolean, form?: FormKey) => {
  if (form && sheetsLocked(dex, form)) return undefined
  const entry = MANIFEST[String(dex)]
  const variant = form ? entry?.forms?.[form] : entry
  return shiny ? variant?.shiny : variant
}

const SHINIES = new Set(Object.entries(MANIFEST).flatMap(([dex, entry]) => (entry.shiny ? [Number(dex)] : [])))
export const hasShiny = (dex: Dex) => SHINIES.has(dex)

/**
 * How soon a sheet is wanted: `now` holds a loading screen, `shown` is on
 * screen as a stand-in (a puff, the normal colors, the base form) until it
 * lands, `ahead` is loaded before anything needs it.
 */
export type Urgency = 'now' | 'shown' | 'ahead'
const RANK: Record<Urgency, number> = { now: 0, shown: 1, ahead: 2 }

/**
 * Images downloading and decoding at most at once. Phones killed the tab on
 * bursts of them (a rift's legendary in every form at its crossing, a run's
 * cast while the lobby's was still held), so the rest wait their turn in
 * `waiting`, the most urgent first, and a burst lands as a trickle.
 */
const DECODES = 2

/** An image waiting its turn: the variant it belongs to (`cacheKey`), its rank (`RANK`), how to start it and how to give it up. */
type Job = { key: Key; rank: number; start: () => void; drop: () => void }
const waiting: Job[] = []
let decoding = 0

/** Starts the most urgent waiting images (the oldest among equals) while there's room. */
const pump = () => {
  while (decoding < DECODES && waiting.length > 0) {
    let at = 0
    for (let i = 1; i < waiting.length; i++) if (waiting[i]!.rank < waiting[at]!.rank) at = i
    const job = waiting.splice(at, 1)[0]!
    decoding++
    job.start()
  }
}

/**
 * Downloads a sheet and decodes it off the main thread, so its first draw (mid-run)
 * doesn't stall a frame, once its turn comes (`DECODES`). Into a bitmap of the game's
 * own (`loadAssetBitmap`) where the browser makes one: drawn from an `<img>`, a sheet's
 * decoded pixels stay in the browser's image cache after the sweeps let the sheet go
 * (in Chrome, 33 MB after half a minute of a run and 80 MB six minutes in, most of it
 * sheets of species long gone), while a bitmap's go the moment it's closed (`freeImage`).
 * A bitmap that fails falls back to the `<img>` (a browser that refuses to decode one).
 */
const loadImage = (src: string, key: Key, rank: number) =>
  new Promise<HTMLImageElement | ImageBitmap>((resolve, reject) => {
    const start = () => {
      // Loaded first (`loadAssetImage`: a rejection rather than a wait forever),
      // then decoded. A browser that can't decode ahead (a rejected `decode` on an image that did load) still gets the image,
      // but never a broken or empty one, which would throw on every frame that draws it (`drawable`).
      const fail = () => Promise.reject(new Error(`Failed to load ${src}`))
      const asImage = () =>
        loadAssetImage(src).then((img) =>
          img.decode().then(
            () => (img.naturalWidth > 0 && img.naturalHeight > 0 ? img : fail()),
            () => (drawable(img) ? img : fail()),
          ),
        )
      const load: Promise<HTMLImageElement | ImageBitmap> = canDecodeBitmaps() ? loadAssetBitmap(src).catch(asImage) : asImage()
      load.then(resolve, reject).finally(() => {
        decoding--
        pump()
      })
    }
    waiting.push({ key, rank, start, drop: () => reject(new Error(`Dropped ${src}`)) })
    pump()
  })

/* ---------------- Silhouettes ---------------- */

/**
 * One frame's silhouette in one color: the white of a hit flash (and the
 * evolution's), a status tint, an elite's or enraged boss's outline. Each is
 * made the first time it's drawn, from that frame alone (fw×fh, about a
 * twentieth of its sheet), and packed into an atlas page shared by all: a
 * frame draws slower the more distinct images it draws from, and a crowd of
 * flashing enemies would draw from hundreds. One made mid-frame draws from its
 * own `loose` canvas until the next task packs it (writing into a page the
 * frame already drew from makes the browser copy the whole page). Past
 * `OVERLAY_PAGES` the least recently drawn silhouette gives its spot to the
 * new one. Whole-sheet silhouettes per color, kept for good, grew past 100 MB
 * of canvases over a run (every species, sheet and status color) until phones
 * killed the tab. A page keeps only each silhouette's opaque box: a frame's
 * cell is mostly clear (Bulbasaur's body is a fifth of its 40×40 walk cell).
 */
type Overlay = {
  sheet: Sheet
  key: number
  /** Its frame in the sheet, and whether it's the frame's outline (`overlay`'s `ring`). */
  col: number
  row: number
  ring: boolean
  /** Where it's packed; null while it's `loose`. */
  shelf: Shelf | null
  x: number
  /** The part of the frame it keeps on the page (its opaque box), from the frame's top-left; 0×0 draws nothing. */
  ox: number
  oy: number
  w: number
  h: number
  loose: HTMLCanvasElement | null
  /** The sweep it was last drawn in. */
  seen: number
  /** Neighbors in the list of packed silhouettes, least recently drawn first. */
  older: Overlay | null
  newer: Overlay | null
}

/** A row of a page's silhouettes, as tall as its tallest: filled left to right, then its freed spots reused. */
type Shelf = { page: Page; y: number; h: number; end: number; free: { x: number; w: number }[] }

/** An atlas page: shelves of silhouettes, stacked top to bottom, `count` of them packed there now. */
type Page = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; shelves: Shelf[]; top: number; count: number }

/** A page's side, in px: 1 MB of pixels, room for about 180 frames of a common species (the biggest frame is 144 px). */
const PAGE = 512
/** Clear px between silhouettes, so no sampling ever bleeds a neighbor in. */
const GAP = 1
/** A shelf takes frames up to this many px shorter than itself, so tall and short frames don't share one. */
const SHELF_SLACK = 6

/**
 * Pages kept at most: 8 MB, a fixed, small slice of a phone's canvas memory
 * (the whole-sheet ones passed 100 MB). A crowded late screen (a dozen species
 * in 8 directions, white-flashed, burning, poisoned, outlined) filled 16 pages
 * of whole frame cells and still redid a couple dozen silhouettes a second;
 * trimmed to their opaque boxes, 8 pages hold more of them than that did.
 */
export const OVERLAY_PAGES = 8
/** Pages kept at most at each safe mode level (`detail.safe`): half the memory, then a quarter, for some silhouettes redone on a crowded screen. */
const SAFE_OVERLAY_PAGES = [OVERLAY_PAGES, 4, 2] as const satisfies Record<SafeLevel, number>
/** Pages kept at most on a phone or an iPad, and under the canvas budget's pressure (`canvasRoom`). */
const COMPACT_OVERLAY_PAGES = 5
const PRESSED_OVERLAY_PAGES = 3

/** The pages silhouettes may take now: the least of the safe mode's, the device's and the canvas budget's. */
const overlayCap = () =>
  Math.min(SAFE_OVERLAY_PAGES[detail.safe], canvasRoom.pressed ? PRESSED_OVERLAY_PAGES : canvasRoom.compact ? COMPACT_OVERLAY_PAGES : OVERLAY_PAGES)

/** Sweeps (`sweepSprites`) a silhouette stays undrawn before it's dropped; a page left empty is freed. */
const OVERLAY_IDLE = 10

const pages: Page[] = []
let oldest: Overlay | null = null
let newest: Overlay | null = null
const toPack: Overlay[] = []
let packing = false
/** Silhouettes made so far, for the dev console. */
let made = 0

const unlink = (o: Overlay) => {
  if (o.older) o.older.newer = o.newer
  else if (oldest === o) oldest = o.newer
  if (o.newer) o.newer.older = o.older
  else if (newest === o) newest = o.older
  o.older = null
  o.newer = null
}

const pushNewest = (o: Overlay) => {
  o.older = newest
  if (newest) newest.newer = o
  else oldest = o
  newest = o
}

/** Small ids for the few colors silhouettes come in, so a frame's key stays a small integer. */
const COLOR_IDS = new Map<string, number>()
const colorId = (color: string) => {
  let id = COLOR_IDS.get(color)
  if (id === undefined) COLOR_IDS.set(color, (id = COLOR_IDS.size))
  return id
}

/** `col`, `row` (< 1024, < 8) and the color in one integer, unique within a sheet. */
const overlayKey = (col: number, row: number, color: string) => colorId(color) * 8192 + row * 1024 + col

/** Forgets a silhouette: it's made again when next drawn, and its spot on the page waits for another. */
const evict = (o: Overlay) => {
  unlink(o)
  if (o.sheet.overlays?.get(o.key) === o) o.sheet.overlays.delete(o.key)
  if (o.shelf) {
    o.shelf.free.push({ x: o.x, w: o.w })
    o.shelf.page.count--
  }
  o.shelf = null
  if (o.loose) o.loose.width = o.loose.height = 0
  o.loose = null
}

/** Drops a page and frees its pixels right away, without waiting for the garbage collector. */
const freePage = (page: Page) => {
  for (let o = oldest; o; ) {
    const next = o.newer
    if (o.shelf?.page === page) evict(o)
    o = next
  }
  pages.splice(pages.indexOf(page), 1)
  page.canvas.width = 0
  page.canvas.height = 0
}

/** The shelves a `w`×`h` silhouette fits, by height. */
const holds = (s: Shelf, h: number) => s.h >= h && s.h - h <= SHELF_SLACK

/** A free spot for a `w`×`h` silhouette: a freed one, the end of a shelf, a new shelf, or a new page. Null when all is taken. */
const spot = (w: number, h: number): { shelf: Shelf; x: number } | null => {
  for (const page of pages) {
    for (const shelf of page.shelves) {
      if (!holds(shelf, h)) continue
      const i = shelf.free.findIndex((f) => f.w >= w)
      if (i >= 0) return { shelf, x: shelf.free.splice(i, 1)[0]!.x }
      if (shelf.end + w <= PAGE) {
        const x = shelf.end
        shelf.end += w + GAP
        return { shelf, x }
      }
    }
  }
  let page = pages.find((p) => p.top + h <= PAGE)
  if (!page && pages.length < overlayCap()) {
    const canvas = createCanvas(PAGE, PAGE)
    page = { canvas, ctx: context2d(canvas), shelves: [], top: 0, count: 0 }
    pages.push(page)
  }
  if (!page) return null
  const shelf: Shelf = { page, y: page.top, h, end: w + GAP, free: [] }
  page.shelves.push(shelf)
  page.top += h + GAP
  return { shelf, x: 0 }
}

/**
 * A spot for a `w`×`h` silhouette, freeing the least recently drawn ones that
 * could give theirs (a few hundred looked at, at most); failing that, the
 * least recently drawn pages whole, as many as it takes: safe mode turning on
 * mid-session lowers the cap below the pages already made. Null only for a
 * frame no page can hold.
 */
const claim = (w: number, h: number) => {
  const free = spot(w, h)
  if (free) return free
  let looked = 0
  for (let o = oldest; o && looked < 256; o = o.newer, looked++) {
    if (o.shelf && holds(o.shelf, h) && o.w >= w) {
      const shelf = o.shelf
      const x = o.x
      evict(o)
      shelf.free.pop()
      return { shelf, x }
    }
  }
  while (pages.length > 0) {
    freePage(oldest?.shelf?.page ?? pages[0]!)
    const freed = spot(w, h)
    if (freed) return freed
  }
  return spot(w, h)
}

/**
 * The opaque box of every frame of `sheet` (x, y, w, h; 0×0 for a clear one), read from its
 * pixels once on a scratch canvas kept in memory for the reading. All full frames if it can't read.
 */
const frameBoxes = (sheet: Sheet) => {
  const { img, fw, fh } = sheet
  const cols = Math.max(1, Math.round(img.width / fw))
  const rows = Math.max(1, Math.round(img.height / fh))
  const boxes = new Int16Array(cols * rows * 4)
  for (let i = 0; i < cols * rows; i++) boxes.set([0, 0, fw, fh], i * 4)
  const scratch = createCanvas(cols * fw, rows * fh)
  try {
    const read = scratch.getContext('2d', { willReadFrequently: true })
    if (!read) return boxes
    read.drawImage(img, 0, 0)
    const { data } = read.getImageData(0, 0, scratch.width, scratch.height)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let x0 = fw
        let y0 = fh
        let x1 = -1
        let y1 = -1
        for (let y = 0; y < fh; y++) {
          let i = ((r * fh + y) * scratch.width + c * fw) * 4 + 3
          for (let x = 0; x < fw; x++, i += 4) {
            if (data[i] === 0) continue
            if (x < x0) x0 = x
            if (x > x1) x1 = x
            if (y < y0) y0 = y
            y1 = y
          }
        }
        boxes.set(x1 < 0 ? [0, 0, 0, 0] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1], (r * cols + c) * 4)
      }
    }
  } catch {
    // A tainted or broken image: whole frames, as before boxes.
  } finally {
    scratch.width = scratch.height = 0
  }
  return boxes
}

/** Where a silhouette's pixels sit in its frame: the frame's opaque box, a pixel wider each way for an outline (`RING`). */
const boxOf = (o: Overlay) => {
  const { sheet } = o
  const boxes = (sheet.boxes ??= frameBoxes(sheet))
  const cols = Math.max(1, Math.round(sheet.img.width / sheet.fw))
  const i = (o.row * cols + o.col) * 4
  let x = boxes[i] ?? 0
  let y = boxes[i + 1] ?? 0
  let w = boxes[i + 2] ?? sheet.fw
  let h = boxes[i + 3] ?? sheet.fh
  if (w > 0 && o.ring) {
    const x1 = Math.min(sheet.fw, x + w + 1)
    const y1 = Math.min(sheet.fh, y + h + 1)
    x = Math.max(0, x - 1)
    y = Math.max(0, y - 1)
    w = x1 - x
    h = y1 - y
  }
  return { x, y, w, h }
}

/**
 * Silhouettes made in one frame past which those made so far are packed at once rather than after
 * it (half as many under the canvas budget's pressure, `canvasRoom.pressed`): a crowd flashing white
 * all at once is a canvas each until then. The one just made is drawn from its own canvas first.
 */
const LOOSE_MAX = 12

/** Packs the silhouettes made since the last task into pages, which no frame is drawing from now (past `LOOSE_MAX`, at once), and frees their loose canvases. */
const pack = () => {
  packing = false
  for (const o of toPack) {
    const loose = o.loose
    if (!loose) continue
    o.loose = null
    const live = o.sheet.overlays?.get(o.key) === o
    const box = live ? boxOf(o) : null
    // A clear frame keeps nothing and draws nothing.
    const place = box !== null && box.w > 0 && claim(box.w, box.h)
    // Left unpacked, it's forgotten and made again when next drawn.
    if (place === null) evict(o)
    else if (place && box) {
      const { shelf, x } = place
      shelf.page.ctx.clearRect(x, shelf.y, box.w, shelf.h)
      shelf.page.ctx.drawImage(loose, box.x, box.y, box.w, box.h, x, shelf.y, box.w, box.h)
      o.shelf = shelf
      o.x = x
      o.ox = box.x
      o.oy = box.y
      o.w = box.w
      o.h = box.h
      shelf.page.count++
      pushNewest(o)
    } else if (box) o.w = o.h = 0
    loose.width = 0
    loose.height = 0
  }
  toPack.length = 0
}

/** Prefix of an outline's color key (`overlay`'s `ring`), so a color's ring and its silhouette keep apart. */
const RING = 'ring:'
/** The four one-pixel nudges an outline is made of. */
const NUDGES = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const

/**
 * The silhouette of the frame at `col`, `row` of `sheet` in `color`, from its page or made now.
 * `ring`: the frame's 1 px outline instead (the silhouette nudged a pixel each way, the frame
 * itself drawn over it later), one image where a crowd of elites drew four each.
 */
const overlay = (sheet: Sheet, col: number, row: number, color: string, ring = false) => {
  const key = overlayKey(col, row, ring ? RING + color : color)
  const o = sheet.overlays?.get(key)
  if (o) {
    o.seen = epoch
    if (o.shelf && o !== newest) {
      unlink(o)
      pushNewest(o)
    }
    return o
  }
  const { fw, fh } = sheet
  made++
  const loose = createCanvas(fw, fh)
  const ctx = context2d(loose)
  if (ring) for (const [x, y] of NUDGES) ctx.drawImage(sheet.img, col * fw, row * fh, fw, fh, x, y, fw, fh)
  else ctx.drawImage(sheet.img, col * fw, row * fh, fw, fh, 0, 0, fw, fh)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, fw, fh)
  const fresh: Overlay = { sheet, key, col, row, ring, shelf: null, x: 0, ox: 0, oy: 0, w: fw, h: fh, loose, seen: epoch, older: null, newer: null }
  ;(sheet.overlays ??= new Map()).set(key, fresh)
  if (toPack.length >= (canvasRoom.pressed ? LOOSE_MAX / 2 : LOOSE_MAX)) pack()
  toPack.push(fresh)
  if (!packing) {
    packing = true
    setTimeout(pack, 0)
  }
  return fresh
}

/** Draws a silhouette (`overlay`) of a `fw`×`fh` frame into (dx, dy, dw, dh). */
const blit = (ctx: CanvasRenderingContext2D, o: Overlay, fw: number, fh: number, dx: number, dy: number, dw: number, dh: number) => {
  if (o.shelf) {
    const kx = dw / fw
    const ky = dh / fh
    ctx.drawImage(o.shelf.page.canvas, o.x, o.shelf.y, o.w, o.h, dx + o.ox * kx, dy + o.oy * ky, o.w * kx, o.h * ky)
  } else if (o.loose) ctx.drawImage(o.loose, dx, dy, dw, dh)
}

/** Forgets a dropped sheet's silhouettes. */
const releaseOverlays = (sheet: Sheet) => {
  if (sheet.overlays) for (const o of [...sheet.overlays.values()]) evict(o)
  sheet.overlays = null
}

/** Drops the silhouettes not drawn in the last `OVERLAY_IDLE` sweeps and frees the pages that leaves empty, so calm moments and the menus hold few. */
const sweepOverlays = () => {
  while (oldest && oldest.seen < epoch - OVERLAY_IDLE) evict(oldest)
  for (const page of [...pages]) if (page.count === 0) freePage(page)
}

// Under the canvas budget's pressure the least recently drawn pages go, down to the pressed cap:
// a silhouette asked for again is made then and there, so nothing on screen blinks.
onCanvasPressure(() => {
  while (pages.length > overlayCap()) freePage(oldest?.shelf?.page ?? pages[0]!)
})

/** The silhouette pages right now, for the dev console. */
export const overlayStats = () => {
  let silhouettes = 0
  for (let o = oldest; o; o = o.newer) silhouettes++
  return { pages: pages.length, max: OVERLAY_PAGES, MB: (pages.length * PAGE * PAGE * 4) / 1048576, silhouettes, made }
}

/* ---------------- Loading and freeing ---------------- */

/** A dropped sheet's `seen`. */
const GONE = -1

/** Counts sweeps (`sweepSprites`); a sheet drawn or asked for takes the current one as its `seen`. */
let epoch = 0

const sheetOf = (img: SheetImage, fw: number, fh: number, durations: readonly number[], src?: string): Sheet => ({
  img,
  ...(src !== undefined && { src }),
  fw,
  fh,
  durations,
  totalTicks: durations.reduce((a, b) => a + b, 0),
  seen: epoch,
  overlays: null,
})

const cache = new Map<Key, SpeciesSprites>()

/** Decoded bytes of the loaded sheets (a missing animation shares the walk's image), and the most since `spriteMemory(true)`. */
let resident = 0
let peak = 0
const bytesOf = (s: SpeciesSprites) => {
  let n = 0
  for (const sheet of new Set(Object.values(s.anims))) n += sheet.img.width * sheet.img.height * 4
  return n
}

/** The loaded sheets' decoded size now and at its peak (MB), for the dev console; `reset` starts a new peak. */
export const spriteMemory = (reset = false) => {
  if (reset) peak = resident
  return { variants: cache.size, MB: +(resident / 1048576).toFixed(1), peakMB: +(peak / 1048576).toFixed(1) }
}

const pending = new Map<Key, Promise<SpeciesSprites>>()
/** Variants whose download failed since the last sweep: not asked for again until then (a flaky connection gets retried, a frame loop doesn't). */
const failed = new Set<Key>()

/**
 * Loads (once) every sheet and the cry URL of a species variant. Concurrent calls share one request;
 * a more urgent one moves its images up the queue (`Urgency`).
 */
export const loadSpecies = (dex: Dex, shiny = false, form?: FormKey, urgency: Urgency = 'shown'): Promise<SpeciesSprites> =>
  loadKeyed(cacheKey(dex, shiny, form), urgency, (key, rank) => fetchSpecies(dex, shiny, form, key, rank))

/** Loads (once) the sprites cached under `key` with `fetch`, sharing a request in flight and moving it up for a more urgent ask. */
const loadKeyed = (key: Key, urgency: Urgency, fetch: (key: Key, rank: number) => Promise<SpeciesSprites>): Promise<SpeciesSprites> => {
  const cached = cache.get(key)
  if (cached) return Promise.resolve(cached)
  const rank = RANK[urgency]
  const inFlight = pending.get(key)
  if (inFlight) {
    for (const job of waiting) if (job.key === key) job.rank = Math.min(job.rank, rank)
    return inFlight
  }
  const fresh = fetch(key, rank)
    .then(
      (s) => {
        cache.set(key, s)
        resident += bytesOf(s)
        peak = Math.max(peak, resident)
        return s
      },
      (error: unknown) => {
        failed.add(key)
        throw error
      },
    )
    .finally(() => pending.delete(key))
  pending.set(key, fresh)
  return fresh
}

/** Starts loading a variant in the background unless it's loaded, on its way or just failed. Cheap enough to call every frame. */
const ask = (dex: Dex, shiny: boolean, form?: FormKey) => {
  const key = cacheKey(dex, shiny, form)
  if (!cache.has(key) && !pending.has(key) && !failed.has(key)) void loadSpecies(dex, shiny, form).catch(() => {})
}

/** Frees a dropped image's decoded pixels right away, without waiting for the garbage collector. */
const freeImage = (img: SheetImage) => {
  if (img instanceof HTMLImageElement) img.removeAttribute('src')
  else if (isBitmap(img)) img.close()
}

const isBitmap = (img: SheetImage): img is ImageBitmap => typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap

const fetchSpecies = async (dex: Dex, shiny: boolean, form: FormKey | undefined, key: Key, rank: number): Promise<SpeciesSprites> => {
  const variant = manifestVariant(dex, shiny, form)
  const anims = variant?.anims
  const walkMeta = anims?.Walk
  if (!anims || !walkMeta) throw new Error(`Missing ${shiny ? 'shiny ' : ''}${form ?? ''} sprites for #${dex}. Run npm run assets.`)
  const dir = variantBase(dex, shiny, form)
  const loadSheet = async (name: AnimName, meta: { frameWidth: number; frameHeight: number; durations: number[] }) => {
    const src = assetUrl(`${dir}/${name}.png`)
    return sheetOf(await loadImage(src, key, rank), meta.frameWidth, meta.frameHeight, meta.durations, src)
  }
  // A missing animation plays the walk: the same sheet, not a second copy of its image.
  const walk = loadSheet('Walk', walkMeta)
  const [Walk, Idle, Hurt, Fly] = await Promise.allSettled([
    walk,
    anims.Idle ? loadSheet('Idle', anims.Idle) : walk,
    anims.Hurt ? loadSheet('Hurt', anims.Hurt) : walk,
    anims.Fly ? loadSheet('Fly', anims.Fly) : null,
  ])
  if (Walk.status === 'rejected' || Idle.status === 'rejected' || Hurt.status === 'rejected' || Fly.status === 'rejected') {
    // Half a species is no use: the sheets that did land go too.
    for (const r of [Walk, Idle, Hurt, Fly]) if (r.status === 'fulfilled' && r.value) freeImage(r.value.img)
    throw new Error(`Failed to load ${dir}`)
  }
  return {
    dex,
    anims: { Walk: Walk.value, Idle: Idle.value, Hurt: Hurt.value, ...(Fly.value && { Fly: Fly.value }) },
    portrait: portraitUrl(dex, shiny),
    cry: cryUrl(dex, form),
    variant: { shiny, ...(form && { form }) },
    // A form's own body only places its sheets; hitboxes keep the species' `bodyOf`.
    ...((form && variant.body) || bodyOf(dex, shiny)),
  }
}

/* ---------------- Skins ---------------- */

const skinKey = (skin: string, dex: Dex, shiny: boolean): Key => `skin:${skin}:${dex}${shiny ? 's' : ''}`

/**
 * A skin's sheets for species `dex` (`public/assets/skins/<skin>/<dex>/`, the
 * shiny's in `shiny/` below), laid out as the species' own (`npm run skins`
 * bakes them so): its Walk, Idle and Hurt, and the species' own Fly (the sky
 * draws it bare). Its body and portrait are the species'; `variant` too, so
 * the wearables dress it on the species' rig.
 */
const fetchSkin = async (skin: string, dex: Dex, shiny: boolean, key: Key, rank: number): Promise<SpeciesSprites> => {
  const anims = manifestVariant(dex, false)?.anims
  const walkMeta = anims?.Walk
  if (!anims || !walkMeta) throw new Error(`Missing sprites for #${dex}`)
  const dir = `skins/${skin}/${dex}${shiny ? '/shiny' : ''}`
  // A skin's own sheets say their frame size themselves: one with a prop (a sleigh) is padded past the species'.
  const load = async (path: string, meta: { frameWidth: number; frameHeight: number; durations: number[] }, own = true) => {
    const src = assetUrl(path)
    const img = await loadImage(src, key, rank)
    return own ? sheetOf(img, img.width / meta.durations.length, img.height / 8, meta.durations, src) : sheetOf(img, meta.frameWidth, meta.frameHeight, meta.durations, src)
  }
  // The sky's Fly is the species' own: the shiny's when SpriteCollab has it, else the normal colors'.
  const shinyFly = shiny ? manifestVariant(dex, true)?.anims.Fly : undefined
  const fly = shinyFly ?? anims.Fly
  const [Walk, Idle, Hurt, Fly] = await Promise.allSettled([
    load(`${dir}/Walk.png`, walkMeta),
    load(`${dir}/Idle.png`, anims.Idle ?? walkMeta),
    load(`${dir}/Hurt.png`, anims.Hurt ?? walkMeta),
    fly ? load(`${variantBase(dex, shinyFly !== undefined)}/Fly.png`, fly, false) : null,
  ])
  if (Walk.status === 'rejected' || Idle.status === 'rejected' || Hurt.status === 'rejected' || Fly.status === 'rejected') {
    for (const r of [Walk, Idle, Hurt, Fly]) if (r.status === 'fulfilled' && r.value) freeImage(r.value.img)
    throw new Error(`Failed to load ${dir}`)
  }
  return {
    dex,
    anims: { Walk: Walk.value, Idle: Idle.value, Hurt: Hurt.value, ...(Fly.value && { Fly: Fly.value }) },
    portrait: portraitUrl(dex, shiny),
    cry: cryUrl(dex),
    variant: { shiny },
    skin,
    ...bodyOf(dex, shiny),
  }
}

/** Loads (once) skin `skin`'s sheets for `dex` (`fetchSkin`). */
export const loadSkin = (skin: string, dex: Dex, shiny = false, urgency: Urgency = 'shown') =>
  loadKeyed(skinKey(skin, dex, shiny), urgency, (key, rank) => fetchSkin(skin, dex, shiny, key, rank))

/**
 * A skin's sprites for `dex` if loaded (asking keeps them, as `sprites` does);
 * otherwise starts (once) loading them and returns undefined, so the species'
 * own draw meanwhile. Cheap enough to call every frame.
 */
export const skinSprites = (skin: string, dex: Dex, shiny = false): SpeciesSprites | undefined => {
  const key = skinKey(skin, dex, shiny)
  const s = cache.get(key)
  if (s) s.anims.Walk.seen = epoch
  else if (!pending.has(key) && !failed.has(key)) void loadSkin(skin, dex, shiny).catch(() => {})
  return s
}

/**
 * A species' sheets a run may want: its normal or shiny colors, in its own look or an
 * alternate form's (any key: one the manifest lacks loads nothing, `streamSprites`).
 */
export type Variant = { dex: Dex; shiny: boolean; form?: string }

/**
 * One extra sheet of a species, outside its variant's set (an Arena emote's
 * front row, `render/arenaFx.ts`): loaded in the same queue, as `shown`. The
 * caller keeps it and lets it go with `freeSheet`; sweeps never see it.
 */
export const loadSheet = async (src: string, meta: { frameWidth: number; frameHeight: number; durations: readonly number[] }) =>
  sheetOf(await loadImage(src, src, RANK.shown), meta.frameWidth, meta.frameHeight, meta.durations, src)

/** Frees a sheet from `loadSheet`: it draws nothing from then on. */
export const freeSheet = (sheet: Sheet) => {
  sheet.seen = GONE
  releaseOverlays(sheet)
  freeImage(sheet.img)
}

/** A variant as it loads: a form the manifest lacks (a Mega SpriteCollab hasn't drawn) as nothing, shiny colors it lacks as the normal ones, as `sprites` would draw it. */
type Loadable = { dex: Dex; shiny: boolean; form: Form | undefined }
const loadable = (v: Variant): Loadable[] => {
  const form = v.form === undefined ? undefined : formOf(v.dex, v.form)
  if ((v.form !== undefined && !form) || !manifestVariant(v.dex, false, form)) return []
  return [{ dex: v.dex, shiny: v.shiny && manifestVariant(v.dex, true, form) !== undefined, form }]
}

/** Loads these variants first in the queue, for a loading screen; one that fails is left to its stand-in (a puff), never holding the run back. `progress` hears each one land. */
export const loadAll = async (variants: readonly Variant[], progress?: (done: number, total: number) => void) => {
  const all = variants.flatMap(loadable)
  let done = 0
  progress?.(0, all.length)
  await Promise.allSettled(all.map((v) => loadSpecies(v.dex, v.shiny, v.form, 'now').finally(() => progress?.(++done, all.length))))
}

/** Loads shiny forms in the background. Until one is ready, `sprites` falls back to the normal form. */
export const preloadShinies = (dexes: readonly Dex[]) =>
  Promise.allSettled(dexes.filter(hasShiny).map((dex) => loadSpecies(dex, true, undefined, 'ahead')))

/** What the background stream loads next, soonest needed first (`streamSprites`). */
let queue: readonly Loadable[] = []
let streaming = false

const missing = (v: Loadable) => {
  const key = cacheKey(v.dex, v.shiny, v.form)
  return !cache.has(key) && !failed.has(key)
}

/**
 * Loads these variants one after another in the background, in this order,
 * so they don't hog the network or decode all at once. A new call replaces
 * the list: the shell hands over what's needed now and next, every few
 * seconds, and what's no longer needed is never fetched.
 */
export const streamSprites = (variants: readonly Variant[]) => {
  queue = variants.flatMap(loadable)
  if (streaming) return
  streaming = true
  void (async () => {
    for (let next = queue.find(missing); next !== undefined; next = queue.find(missing)) await loadSpecies(next.dex, next.shiny, next.form, 'ahead').catch(() => {})
    streaming = false
  })()
}

/** What a sweep keeps however long since it was drawn: species whose normal colors stay, and species whose every loaded variant (shiny, forms) stays. */
export type KeepSprites = { species: ReadonlySet<Dex>; variants: ReadonlySet<Dex> }

/**
 * Frees every loaded species variant not drawn nor asked for (`sprites`) in the
 * last `idle` sweeps and not in `keep`: its silhouettes, and its images, whose
 * decoded pixels go right away. Anything still holding one draws nothing with
 * it (`GONE`), and asking again (`sprites`, `loadSpecies`) reloads it from the
 * HTTP cache, with the dust puff standing in meanwhile. The shell sweeps every
 * few seconds, so a run holds its current and next stages, not all it met.
 */
export const sweepSprites = (keep: KeepSprites, idle: number) => {
  epoch++
  failed.clear()
  for (const [key, s] of cache) {
    const variant = typeof key === 'string' || key % 2 === 1
    if (keep.variants.has(s.dex) || (!variant && keep.species.has(s.dex))) continue
    const { Walk, Idle, Hurt, Fly } = s.anims
    if (Math.max(Walk.seen, Idle.seen, Hurt.seen, Fly?.seen ?? GONE) >= epoch - idle) continue
    cache.delete(key)
    resident -= bytesOf(s)
    for (const sheet of new Set([Walk, Idle, Hurt, Fly])) {
      if (!sheet) continue
      sheet.seen = GONE
      releaseOverlays(sheet)
      freeImage(sheet.img)
    }
  }
  // After the sheets, so the pages their silhouettes leave empty go now.
  sweepOverlays()
}

/**
 * Drops the variant a sheet that threw on drawing belongs to, as a sweep would, so it draws its stand-in
 * (a puff, the normal colors) instead of throwing every frame, and is asked for again after the next sweep.
 */
const forgetBroken = (broken: Sheet) => {
  broken.seen = GONE
  for (const [key, s] of cache) {
    const sheets = new Set(Object.values(s.anims))
    if (!sheets.has(broken)) continue
    cache.delete(key)
    failed.add(key)
    resident -= bytesOf(s)
    for (const sheet of sheets) {
      sheet.seen = GONE
      releaseOverlays(sheet)
      freeImage(sheet.img)
    }
  }
}

/**
 * Lets go of every sheet but `keep`'s at once and of the loads still waiting
 * their turn, once the images already decoding land: a run frees the lobby's
 * art before it loads its own, so a phone never holds both. Whatever asks
 * again reloads it (back from the run, the lobby streams its own again).
 */
export const releaseSprites = async (keep: KeepSprites) => {
  queue = []
  for (const job of waiting.splice(0)) job.drop()
  await Promise.allSettled([...pending.values()])
  sweepSprites(keep, 0)
}

/** The images (or shrunk canvases) behind a species' sheets. */
const sheetImages = (s: SpeciesSprites | undefined) => (s ? Object.values(s.anims).map((sheet) => sheet?.img) : [])

/**
 * The downloaded sheets held right now (each image once: a missing animation shares the walk's)
 * and their decoded pixels in bytes (w×h×4), for the crash watch and `run_end`.
 */
export const sheetStats = () => {
  const seen = new Set<HTMLImageElement | ImageBitmap>()
  let bytes = 0
  for (const s of cache.values()) {
    for (const img of sheetImages(s)) {
      if (!img || img instanceof HTMLCanvasElement || seen.has(img)) continue
      seen.add(img)
      bytes += img.width * img.height * 4
    }
  }
  return { sheets: seen.size, bytes }
}

/** A puff of dust, drawn in place of a species that hasn't finished downloading. */
const PUFF = [
  '...1111.....',
  '..122221.11.',
  '.12233321221',
  '123333333321',
  '123333333331',
  '.1233333321.',
  '..11222211..',
  '....1111....',
]

let puff: Sheet | null = null
const standIns = new Map<Dex, SpeciesSprites>()

// A GPU reset blanks the silhouettes and the puff, all canvases. The sheets are images and
// survive, so the silhouettes are made again from them when next drawn.
onCanvasReset(
  () => {
    for (const page of [...pages]) freePage(page)
    for (const o of toPack) evict(o)
    puff = null
    standIns.clear()
  },
  () => [pages.map((p) => p.canvas), toPack.map((o) => o.loose), puff?.img],
)

/**
 * Whether a decoded sheet's pixels went blank: its first frame (the Walk's, the Idle's, every
 * sheet's opens on the Pokémon) drawn alone onto `probe` and read back clear, or not read at all.
 * WebKit keeps a decoded bitmap on the GPU like a canvas, and when its GPU process gives way the
 * bitmap draws nothing from then on: the canvas watch dropped the caches, but the player's own
 * sheet stayed blank (an invisible Pokémon on iPads that reported the canvases wiped).
 */
export const sheetBlank = (probe: Pick<CanvasRenderingContext2D, 'clearRect' | 'drawImage' | 'getImageData'>, sheet: Pick<Sheet, 'img' | 'fw' | 'fh'>) => {
  const { fw, fh } = sheet
  probe.clearRect(0, 0, fw, fh)
  try {
    probe.drawImage(sheet.img, 0, 0, fw, fh, 0, 0, fw, fh)
  } catch {
    return true
  }
  const px = readPixels(probe, 0, 0, fw, fh)
  if (!px) return true
  for (let i = 3; i < px.data.length; i += 4) if (px.data[i] !== 0) return false
  return true
}

/**
 * Drops the variants whose decoded sheets went blank with the canvases (`sheetBlank`), as a sweep
 * would but with no wait: the next frame that draws one asks for it again (the HTTP cache has it),
 * with the dust puff standing in meanwhile. Only the bitmaps: an `<img>`'s pixels are the
 * browser's to decode again, and the canvases (a shrunk sheet, the puff) went with the caches.
 */
export const checkSheets = () => {
  let side = 1
  for (const s of cache.values()) for (const sheet of Object.values(s.anims)) if (sheet && isBitmap(sheet.img)) side = Math.max(side, sheet.fw, sheet.fh)
  if (side === 1) return 0
  const probe = context2d(createCanvas(side, side))
  let dropped = 0
  for (const [key, s] of [...cache]) {
    const sheets = new Set(Object.values(s.anims))
    if (![...sheets].some((sheet) => sheet && isBitmap(sheet.img) && sheetBlank(probe, sheet))) continue
    cache.delete(key)
    resident -= bytesOf(s)
    dropped++
    for (const sheet of sheets) {
      if (!sheet) continue
      sheet.seen = GONE
      releaseOverlays(sheet)
      freeImage(sheet.img)
    }
  }
  probe.canvas.width = probe.canvas.height = 0
  return dropped
}
onCanvasLoss(checkSheets)

/**
 * Swaps every decoded sheet's bitmap for a blank one of its size, as WebKit leaves them when its
 * GPU process gives way (dev: `ps.wipeCanvases(true)`, to see `checkSheets` bring them back).
 */
export const blankSheets = async () => {
  const sheets = [...cache.values()].flatMap((s) => Object.values(s.anims)).filter((sheet): sheet is Sheet => sheet !== undefined && isBitmap(sheet.img))
  for (const sheet of new Set(sheets)) {
    const { width, height } = sheet.img
    freeImage(sheet.img)
    sheet.img = await createImageBitmap(createCanvas(width, height))
  }
  return sheets.length
}

/* ---------------- Fitting big sprites ---------------- */

/**
 * One frame of a sheet shrunk by `k` (< 1) the pixel-art way: each pixel of
 * the smaller frame takes the commonest opaque color of the block it covers
 * (the darker one on a tie, so outlines hold), or stays clear when most of the
 * block is. Hard-edged, no blending.
 */
const shrinkFrame = (src: ImageData, sx: number, sy: number, fw: number, fh: number, out: ImageData, ox: number, oy: number, w: number, h: number) => {
  const counts = new Map<number, number>()
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x0 = sx + Math.floor((x * fw) / w)
      const x1 = sx + Math.max(Math.floor((x * fw) / w) + 1, Math.floor(((x + 1) * fw) / w))
      const y0 = sy + Math.floor((y * fh) / h)
      const y1 = sy + Math.max(Math.floor((y * fh) / h) + 1, Math.floor(((y + 1) * fh) / h))
      counts.clear()
      let opaque = 0
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * src.width + xx) * 4
          if (src.data[i + 3]! < 128) continue
          opaque++
          const rgb = (src.data[i]! << 16) | (src.data[i + 1]! << 8) | src.data[i + 2]!
          counts.set(rgb, (counts.get(rgb) ?? 0) + 1)
        }
      }
      if (opaque * 2 < (x1 - x0) * (y1 - y0)) continue
      let best = 0
      let most = 0
      for (const [rgb, n] of counts) {
        const darker = ((rgb >> 16) & 255) + ((rgb >> 8) & 255) + (rgb & 255) < ((best >> 16) & 255) + ((best >> 8) & 255) + (best & 255)
        if (n > most || (n === most && darker)) [best, most] = [rgb, n]
      }
      const o = ((oy + y) * out.width + ox + x) * 4
      out.data[o] = (best >> 16) & 255
      out.data[o + 1] = (best >> 8) & 255
      out.data[o + 2] = best & 255
      out.data[o + 3] = 255
    }
  }
}

/** A whole sheet shrunk frame by frame (`shrinkFrame`). */
const shrinkSheet = (sheet: Sheet, k: number): Sheet => {
  const cols = Math.round(sheet.img.width / sheet.fw)
  const rows = Math.round(sheet.img.height / sheet.fh)
  const fw = Math.max(1, Math.round(sheet.fw * k))
  const fh = Math.max(1, Math.round(sheet.fh * k))
  const scratch = createCanvas(sheet.img.width, sheet.img.height)
  const read = context2d(scratch)
  read.drawImage(sheet.img, 0, 0)
  const src = read.getImageData(0, 0, sheet.img.width, sheet.img.height)
  scratch.width = 0
  scratch.height = 0
  const canvas = createCanvas(cols * fw, rows * fh)
  const ctx = context2d(canvas)
  const out = ctx.createImageData(canvas.width, canvas.height)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) shrinkFrame(src, c * sheet.fw, r * sheet.fh, sheet.fw, sheet.fh, out, c * fw, r * fh, fw, fh)
  ctx.putImageData(out, 0, 0)
  return sheetOf(canvas, fw, fh, sheet.durations)
}

let fits = new WeakMap<SpeciesSprites, SpeciesSprites>()
onCanvasReset(
  () => {
    fits = new WeakMap()
  },
  () => [...cache.values()].map((s) => sheetImages(fits.get(s))),
)

/**
 * Sprites no wider than `maxW` px of body: a bigger species (Lugia's wings
 * span 79 px) is shrunk once, the pixel-art way, and cached. A wide, flat one
 * (Moltres's flaming wings) only shrinks down to `minH` px of body height, so
 * a wingspan doesn't leave it smaller than its peers. Smaller ones and the
 * dust puff of a species still downloading come back as they are.
 */
export const fitSprites = (s: SpeciesSprites, maxW: number, minH = 0): SpeciesSprites => {
  const k = Math.min(1, Math.max(maxW / s.bodyW, minH / s.bodyH))
  if (k >= 1 || standIns.get(s.dex) === s) return s
  let fit = fits.get(s)
  if (!fit) {
    const { Walk, Idle, Hurt, Fly } = s.anims
    try {
      fit = {
        ...s,
        anims: { Walk: shrinkSheet(Walk, k), Idle: shrinkSheet(Idle, k), Hurt: shrinkSheet(Hurt, k), ...(Fly && { Fly: shrinkSheet(Fly, k) }) },
        footY: Math.round(s.footY * k),
        bodyW: Math.round(s.bodyW * k),
        bodyH: Math.round(s.bodyH * k),
        fitted: { from: s, scale: k },
      }
    } catch {
      // A broken sheet: dropped for its stand-in, like one that throws as it's drawn.
      forgetBroken(Walk)
      return s
    }
    fits.set(s, fit)
  }
  return fit
}

/** Stand-in sprites for `dex`, which also starts (once) downloading the real ones. */
const pendingSprites = (dex: Dex): SpeciesSprites => {
  ask(dex, false)
  let s = standIns.get(dex)
  if (!s) {
    if (!puff) {
      const frame = fromStrings(PUFF, { 1: '#6c7058', 2: '#b0b098', 3: '#e0e0c8' })
      const img = createCanvas(frame.width, frame.height * 8)
      for (let row = 0; row < 8; row++) context2d(img).drawImage(frame, 0, row * frame.height)
      puff = sheetOf(img, frame.width, frame.height, [60])
    }
    // The puff stands where the Pokémon will: same feet and body as its real sprite.
    s = { dex, anims: { Walk: puff, Idle: puff, Hurt: puff }, portrait: portraitUrl(dex), cry: cryUrl(dex), ...bodyOf(dex) }
    standIns.set(dex, s)
  }
  return s
}

/** An alternate form's sprites if loaded; otherwise starts (once) loading them and returns undefined. */
/** A species' form sheets once loaded (asking for them when the manifest has them), else undefined: menus that show a form (Shadow Mewtwo). */
export const loadedFormSprites = (dex: Dex, form: FormKey) => formSprites(dex, false, form)

const formSprites = (dex: Dex, shiny: boolean, form: FormKey) => {
  const s = cache.get(cacheKey(dex, shiny, form))
  if (!s && manifestVariant(dex, shiny, form)) ask(dex, shiny, form)
  return s
}

/** A shiny's sprites if loaded; otherwise starts loading them (when SpriteCollab has the colors) and returns undefined. */
const shinySprites = (dex: Dex) => {
  const s = cache.get(dex * 2 + 1)
  if (!s && hasShiny(dex)) ask(dex, true)
  return s
}

/**
 * Sprites of a species variant: a shiny form SpriteCollab lacks (Mega Tyranitar) wears the form's
 * normal colors, an alternate form falls back to the species' own colors, a shiny to the normal
 * colors (until its own download, started here, lands), then to a dust puff while it downloads.
 * Asking keeps them loaded (`sweepSprites`). Never throws.
 */
export const sprites = (dex: Dex, shiny = false, form?: FormKey) => {
  const s =
    (form && (formSprites(dex, shiny, form) || (shiny && !manifestVariant(dex, true, form) && formSprites(dex, false, form)))) ||
    (shiny && shinySprites(dex)) ||
    cache.get(dex * 2) ||
    pendingSprites(dex)
  s.anims.Walk.seen = epoch
  return s
}

export const portraitUrl = (dex: Dex, shiny = false) =>
  assetUrl(`${variantBase(dex, shiny && MANIFEST[String(dex)]?.shiny?.portrait === true)}/portrait.png`)

/** A form's own portrait (`FORM_PORTRAITS` in `scripts/dex.mjs`), else the species'. Shown whether or not the form is open: screens tease a locked one. */
export const formPortraitUrl = (dex: Dex, form: FormKey) => {
  const v = MANIFEST[String(dex)]?.forms?.[form]
  return v && 'portrait' in v && v.portrait === true ? assetUrl(`${variantBase(dex, false, form)}/portrait.png`) : portraitUrl(dex)
}

/** A species' Walk sheet and frame size, for DOM art drawn from its first frame (facing down). */
export const walkSheet = (dex: Dex) => {
  const walk = MANIFEST[String(dex)]?.anims.Walk
  return walk && { url: assetUrl(`${base(dex)}/Walk.png`), fw: walk.frameWidth, fh: walk.frameHeight }
}

/** Sprites if already loaded, without throwing (menus draw progressively). Unlike `sprites`, asking doesn't keep them: drawing does. */
export const loadedSprites = (dex: Dex, shiny = false): SpeciesSprites | undefined => cache.get(cacheKey(dex, shiny))

/** A species' cry, or its form's own (Megas) when PokeAPI has one. */
export const cryUrl = (dex: Dex, form?: FormKey) =>
  form && !sheetsLocked(dex, form) && MANIFEST[String(dex)]?.formCries?.includes(form) ? assetUrl(`${base(dex)}/${form}/cry.ogg`) : assetUrl(`${base(dex)}/cry.ogg`)

/** True when a form has sheets of its own; without them `sprites` draws the normal form. */
export const hasSheets = (dex: Dex, form: FormKey) => manifestVariant(dex, false, form) !== undefined

const frameIndex = (sheet: Sheet, seconds: number, loop: boolean) => {
  let tick = Math.floor(seconds * 60)
  tick = loop ? tick % sheet.totalTicks : Math.min(tick, sheet.totalTicks - 1)
  for (let i = 0; i < sheet.durations.length; i++) {
    tick -= sheet.durations[i]!
    if (tick < 0) return i
  }
  return sheet.durations.length - 1
}

/** A frame's left edge on the canvas, for a sprite drawn centered on `x` at `k` times. */
const frameLeft = (x: number, fw: number, k: number) => Math.round(x - (fw * k) / 2)
/** A frame's top edge on the canvas, for a sprite drawn with its feet at `y` at `k` times. */
const frameTop = (s: SpeciesSprites, y: number, fh: number, k: number) => Math.round(y - (s.footY + fh / 2) * k)

/** Where `drawPokemon` puts a frame (`placeFrame`): its sheet (which anim it is, its frame size and count), the frame and its top-left corner. */
export type FramePlace = { anim: AnimName; fw: number; fh: number; frames: number; frame: number; dx: number; dy: number }

/**
 * Where `drawPokemon` would draw `s` with the same arguments, written into
 * `out` (things drawn on the sprite, the Arena's wearables, follow it pixel
 * for pixel). False when it would draw nothing (a dropped sheet).
 */
export const placeFrame = (s: SpeciesSprites, anim: AnimName, seconds: number, x: number, y: number, scale: number, loop: boolean, out: FramePlace) => {
  const sheet = s.anims[anim] ?? s.anims.Walk
  if (sheet.seen === GONE) return false
  out.anim = s.anims[anim] ? anim : 'Walk'
  out.fw = sheet.fw
  out.fh = sheet.fh
  out.frames = sheet.durations.length
  out.frame = frameIndex(sheet, seconds, loop)
  out.dx = frameLeft(x, sheet.fw, scale)
  out.dy = frameTop(s, y, sheet.fh, scale)
  return true
}

/** A frame's opaque outline: each column's top opaque row (-1: none) and each row's leftmost and rightmost opaque column (-1: none). */
export type FrameEdges = { fw: number; fh: number; top: Int16Array; left: Int16Array; right: Int16Array }

const edgeCache = new WeakMap<Sheet, Map<number, FrameEdges>>()

/** Reads a frame's opaque outline once (`FrameEdges`); a sheet that won't read (a broken image) gives none. */
const edgesOf = (sheet: Sheet, frame: number, dir: number): FrameEdges | null => {
  let byFrame = edgeCache.get(sheet)
  if (!byFrame) edgeCache.set(sheet, (byFrame = new Map()))
  const key = frame * 8 + dir
  const known = byFrame.get(key)
  if (known) return known
  const { fw, fh } = sheet
  const c = createCanvas(fw, fh)
  const cx = context2d(c)
  try {
    cx.drawImage(sheet.img, frame * fw, dir * fh, fw, fh, 0, 0, fw, fh)
    const data = cx.getImageData(0, 0, fw, fh).data
    const top = new Int16Array(fw).fill(-1)
    const left = new Int16Array(fh).fill(-1)
    const right = new Int16Array(fh).fill(-1)
    for (let y = 0; y < fh; y++)
      for (let x = 0; x < fw; x++) {
        if (data[(y * fw + x) * 4 + 3]! < 128) continue
        if (top[x] === -1) top[x] = y
        if (left[y] === -1) left[y] = x
        right[y] = x
      }
    const edges = { fw, fh, top, left, right }
    byFrame.set(key, edges)
    return edges
  } catch {
    return null
  } finally {
    c.width = c.height = 0
  }
}

/**
 * The opaque outline of the frame `drawPokemon` would draw with the same
 * arguments (at scale 1) and where its top-left lands, for effects that hug
 * the silhouette pixel for pixel (the Shadow aura). Null when it would draw
 * nothing.
 */
export const frameEdges = (s: SpeciesSprites, anim: AnimName, dir: Dir8, seconds: number, x: number, y: number, loop = true) => {
  const sheet = s.anims[anim] ?? s.anims.Walk
  if (sheet.seen === GONE) return null
  const edges = edgesOf(sheet, frameIndex(sheet, seconds, loop), dir)
  return edges && { edges, dx: frameLeft(x, sheet.fw, 1), dy: frameTop(s, y, sheet.fh, 1) }
}

export type DrawOpts = {
  /** 0..1 white overlay strength (hit flash). 1 = full silhouette. */
  flash?: number
  alpha?: number
  loop?: boolean
  /** Integer upscale (evolution scene, menus). */
  scale?: number
  /** Colored overlay (status conditions); `amount` is 0..1 opacity. */
  tint?: { color: string; amount: number }
  /** A hard 1 px outline in this color around the silhouette (elites, enraged bosses). */
  outline?: string
  /** The outline's own 0..1 opacity: a throb in one color keeps a crowd to one silhouette per frame. */
  outlineAlpha?: number
  /** A sheet of the species' own loaded apart (`loadSheet`: an Arena emote), drawn instead of `anim`'s, centered the same way. */
  sheet?: Sheet
  /**
   * The frame dressed in a look (`render/wearables.ts`), drawn in its place:
   * its cell in `img` and where the frame's top-left is in it. Flashes,
   * tints and outlines stay the bare frame's.
   */
  body?: { img: CanvasImageSource; sx: number; sy: number; w: number; h: number; ox: number; oy: number }
}

/** The hit flash's color. */
const WHITE = '#fff'

/**
 * Draws a species at its feet position (x, y). Its flash, tint and outline are
 * the frame's silhouettes (`overlay`). Sprites dropped by a sweep draw nothing, and a
 * sheet that throws (a broken image) drops its variant for its stand-in (`forgetBroken`).
 */
export const drawPokemon = (
  ctx: CanvasRenderingContext2D,
  s: SpeciesSprites,
  anim: AnimName,
  dir: Dir8,
  seconds: number,
  x: number,
  y: number,
  opts: DrawOpts = {},
) => {
  const sheet = opts.sheet ?? s.anims[anim] ?? s.anims.Walk
  if (sheet.seen === GONE) return
  sheet.seen = epoch
  const frame = frameIndex(sheet, seconds, opts.loop ?? true)
  const k = opts.scale ?? 1
  const dw = sheet.fw * k
  const dh = sheet.fh * k
  const dx = frameLeft(x, sheet.fw, k)
  const dy = frameTop(s, y, sheet.fh, k)
  const alpha = opts.alpha ?? 1
  const flash = opts.flash ?? 0
  if (alpha !== 1) ctx.globalAlpha = alpha
  const { fw, fh } = sheet
  try {
    if (opts.outline) {
      ctx.globalAlpha = alpha * (opts.outlineAlpha ?? 1)
      if (k === 1) blit(ctx, overlay(sheet, frame, dir, opts.outline, true), fw, fh, dx, dy, dw, dh)
      else {
        // Scaled (bosses, Alphas), the outline stays one screen pixel wide: the silhouette nudged each way.
        const edge = overlay(sheet, frame, dir, opts.outline)
        for (const [x, y] of NUDGES) blit(ctx, edge, fw, fh, dx + x, dy + y, dw, dh)
      }
      ctx.globalAlpha = alpha
    }
    const body = opts.body
    if (flash < 1 && body) ctx.drawImage(body.img, body.sx, body.sy, body.w, body.h, dx - body.ox * k, dy - body.oy * k, body.w * k, body.h * k)
    else if (flash < 1) ctx.drawImage(sheet.img, frame * fw, dir * fh, fw, fh, dx, dy, dw, dh)
    const tint = opts.tint
    if (tint && tint.amount > 0 && flash < 1) {
      ctx.globalAlpha = alpha * Math.min(1, tint.amount)
      blit(ctx, overlay(sheet, frame, dir, tint.color), fw, fh, dx, dy, dw, dh)
    }
    if (flash > 0) {
      ctx.globalAlpha = alpha * Math.min(1, flash)
      blit(ctx, overlay(sheet, frame, dir, WHITE), fw, fh, dx, dy, dw, dh)
    }
  } catch {
    forgetBroken(sheet)
  }
  ctx.globalAlpha = 1
}

/** The sheets a form is drawn from: Terapagos's Stellar Form has none of its own and wears its Terastal Form's, in Stellar crystal (`render/teraFx.ts`). */
export const sheetForm = (form: FormKey | undefined): FormKey | undefined => (form === 'stellar' ? 'terastal' : form)

/** `key` as one of `dex`'s alternate forms (a boss phase's `form`), if the manifest has it. */
export const formOf = (dex: Dex, key: string | undefined): Form | undefined =>
  key !== undefined && MANIFEST[String(dex)]?.forms?.[key] ? (key as Form) : undefined
