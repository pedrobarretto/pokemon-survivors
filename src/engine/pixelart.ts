/**
 * Code-authored pixel art. Sprites are written as string rows where each
 * character maps to a palette color ('.' or ' ' = transparent).
 */
import { clearShelves, place, shelves, type Shelves } from './shelves'

export type Palette = Readonly<Record<string, string>>
export type PixelSprite = HTMLCanvasElement

export const createCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(w))
  c.height = Math.max(1, Math.ceil(h))
  // A cache's canvas may come back blank on its own (a GPU reset need not reach the game's canvas): it redraws them all.
  c.addEventListener('contextrestored', canvasRestored)
  noteCanvasMade()
  return c
}

/** This session's blank canvases, for bug reports: times `canvasWatch` found them all wiped, contexts `context2d` was refused, and viewport readings the game wouldn't fit or had to repair late (`main.ts`). */
export const canvasLosses = { wiped: 0, refused: 0, badViewport: 0 }

/** A 1×1 context made with the first one, for when a canvas gets none. */
let spare: CanvasRenderingContext2D | null = null

/**
 * A canvas' 2D context, unsmoothed for hard pixels. iOS hands out no context once the page's
 * canvases pass its memory budget: that canvas' drawing then lands on the spare and its art
 * comes out blank, instead of the game crashing mid-run.
 */
export const context2d = (canvas: HTMLCanvasElement) => {
  spare ??= createCanvas(1, 1).getContext('2d')
  const own = canvas.getContext('2d', { willReadFrequently: false })
  if (!own) canvasLosses.refused++
  const ctx = own ?? spare
  if (!ctx) throw new Error('No 2D canvas context')
  ctx.imageSmoothingEnabled = false
  return ctx
}

/**
 * A canvas' pixels, or null when the browser won't read them back: WebKit throws `InvalidStateError`
 * from `getImageData` on a canvas it gave no pixels to (past iOS' canvas memory budget, or after
 * its GPU process let them go), and Chrome `SecurityError` on one it counts as tainted. Callers go
 * on without the readback instead of failing every frame.
 */
export const readPixels = (ctx: Pick<CanvasRenderingContext2D, 'getImageData'>, x: number, y: number, w: number, h: number) => {
  try {
    return ctx.getImageData(x, y, w, h)
  } catch {
    return null
  }
}

let probe: CanvasRenderingContext2D | null = null
const checked = new WeakMap<HTMLImageElement, boolean>()

/**
 * Whether a loaded image can be drawn (and read). A download cut short or
 * corrupt can end `complete` with its size known from the header yet throw on
 * every `drawImage` ("broken"), and some browsers settle `decode()` with a 0×0
 * image; both draw nothing instead. Tried once per image, on a 1×1 canvas.
 */
export const drawable = (img: HTMLImageElement) => {
  if (!img.complete) return false
  let ok = checked.get(img)
  if (ok === undefined) {
    ok = img.naturalWidth > 0 && img.naturalHeight > 0
    if (ok) {
      try {
        ;(probe ??= context2d(createCanvas(1, 1))).drawImage(img, 0, 0, 1, 1)
      } catch {
        ok = false
      }
    }
    checked.set(img, ok)
  }
  return ok
}

/**
 * Draws a loaded image (`draw`), or says false when the browser calls it broken now: Chrome threw
 * "The HTMLImageElement provided is in the 'broken' state" every frame from lobby art that had
 * passed `drawable` as it loaded. Only that error is taken; any other still throws.
 */
export const drawLoaded = (draw: () => void) => {
  try {
    draw()
    return true
  } catch (e) {
    if (e instanceof DOMException && e.name === 'InvalidStateError') return false
    throw e
  }
}

/** A canvas copy of a loaded picture, or null when the browser calls it broken (`drawLoaded`). The copy can't go broken later. */
const copyLoaded = (img: HTMLImageElement) => {
  const copy = createCanvas(img.naturalWidth, img.naturalHeight)
  const ctx = context2d(copy)
  return drawLoaded(() => ctx.drawImage(img, 0, 0)) ? copy : null
}

/** After each failure, how long a picture waits before it's fetched again; past the last, its stand-in stays for the session. */
const ART_RETRY_MS = [3_000, 15_000, 60_000] as const

/**
 * Asset pictures (`assetUrl`) loaded by key, once each, that a cache copies to canvases as they land (`copy`). One that
 * fails to load, or that the browser calls broken even after it loaded, is fetched again a few times
 * (`?retry=n`, past the HTTP cache, which may hold the bad copy); the caller's stand-in shows meanwhile.
 * Asked for with CORS (`/assets/` answers `Access-Control-Allow-Origin: *`; a same-origin picture
 * loads the same, from the HTTP cache too): Chrome on Android tablets refused to read back canvases
 * drawn from these pictures (`SecurityError`, "tainted by cross-origin data") on the site's own
 * origin, for reasons not known, and a picture fetched with CORS is readable wherever it comes from.
 */
export const artImages = <K>(src: (key: K) => string) => {
  const images = new Map<K, HTMLImageElement>()
  const failures = new Map<K, { tries: number; at: number }>()
  /** The picture, started if need be; null while a failed one waits for its next try, or after its last. */
  const get = (key: K) => {
    const held = images.get(key)
    if (held) return held
    const failed = failures.get(key)
    if (failed && (failed.tries > ART_RETRY_MS.length || performance.now() - failed.at < ART_RETRY_MS[failed.tries - 1]!)) return null
    const url = src(key)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = failed ? `${url}${url.includes('?') ? '&' : '?'}retry=${failed.tries}` : url
    images.set(key, img)
    return img
  }
  return {
    get,
    /** A fresh canvas copy of the picture, or null while it's on its way or failed. Never throws. */
    copy: (key: K) => {
      const img = get(key)
      if (!img?.complete) return null
      const copy = drawable(img) ? copyLoaded(img) : null
      if (copy) {
        failures.delete(key)
        return copy
      }
      images.delete(key)
      failures.set(key, { tries: (failures.get(key)?.tries ?? 0) + 1, at: performance.now() })
      return null
    },
    /** Lets go of a picture, and of its failures: asking again starts over. */
    forget: (key: K) => {
      images.delete(key)
      failures.delete(key)
    },
    keys: () => images.keys(),
  }
}

/** More `save`s than any drawing nests. A `restore` with none left does nothing. */
const MAX_SAVES = 64

/** Errors `drawThrew` already passed on: a throw repeated every frame is told once. */
const toldDraws = new Set<string>()

/** Sends an error to the page's error report (`analytics.ts`), as if nothing had caught it. */
const rethrowLater = (error: unknown) => queueMicrotask(() => { throw error })

/**
 * Cleans up after a throw while drawing a frame, and reports it once. Without this the `save` and
 * `translate` the frame had made stay on the context, which lives as long as the page: from then on
 * the world draws off the screen, in every run, while the simulation and the HUD carry on.
 * The rest of that frame is lost; the next one starts clean.
 */
export const drawThrew = (ctx: Pick<CanvasRenderingContext2D, 'restore' | 'setTransform' | 'globalAlpha' | 'globalCompositeOperation'>, error: unknown, report: (error: unknown) => void = rethrowLater) => {
  for (let i = 0; i < MAX_SAVES; i++) ctx.restore()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  const key = String(error)
  if (toldDraws.has(key)) return
  toldDraws.add(key)
  report(error)
}

export const fromStrings = (rows: readonly string[], palette: Palette, opts: { mirror?: boolean } = {}): PixelSprite => {
  const width = Math.max(...rows.map((r) => r.length))
  const canvas = createCanvas(width, rows.length)
  const ctx = context2d(canvas)
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]!]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(opts.mirror ? width - 1 - x : x, y, 1, 1)
    }
  })
  return canvas
}

/** Swaps palette colors of a string sprite – handy for item/candy tiers. */
export const recolor = (rows: readonly string[], palette: Palette) => fromStrings(rows, palette)

/* ---------- GPU resets ---------- */

const resets: Array<() => void> = []
/** The resets of the caches only the lobby draws from (`ArtScope`), for `dropLobbyArt`. */
const lobbyResets: Array<() => void> = []
/** The resets of the caches only a fight draws from (`ArtScope`), for `dropFightArt`. */
const fightResets: Array<() => void> = []
const holders: Array<() => unknown> = []
/** Where each holder was registered (dev builds only), for `heldCanvasesBy`. */
const holderSites: string[] = []

/**
 * Registers how to drop a cache of drawn canvases. When the browser loses its GPU context
 * (memory pressure on phones, a driver reset), every 2D canvas comes back blank, so a cache
 * kept past that would silently draw nothing: no ground under the horde, which then smears.
 * `holds` returns what the cache keeps right now (a canvas, or Maps, arrays and plain objects
 * of them), so `heldCanvases` can weigh it. A `lobby` cache is also dropped as a run starts (`dropLobbyArt`).
 */
export const onCanvasReset = (reset: () => void, holds?: () => unknown, scope: ArtScope = 'shared', site?: string) => {
  resets.push(reset)
  if (scope === 'lobby') lobbyResets.push(reset)
  if (scope === 'fight') fightResets.push(reset)
  if (!holds) return
  holders.push(holds)
  if (import.meta.env.DEV) holderSites.push(site ?? new Error().stack?.split('\n').find((l, i) => i > 1 && !l.includes('pixelart.ts'))?.trim() ?? '?')
}

/**
 * Who draws from a cache: `shared` (a run, or both), only the `lobby` (the plaza, the Estádio,
 * the Dojo, the title's logo), whose art a run never shows and lets go of as it starts, or only
 * a `fight` (a boss with its HP bar, a Tera Raid, a rift), let go of as the fight ends.
 */
export type ArtScope = 'shared' | 'lobby' | 'fight'

/**
 * Drops the lobby's caches (`ArtScope`) as a run starts loading, so a phone doesn't hold them
 * through the run (nor through its first seconds, when it decodes its own): back in the lobby,
 * each is drawn again on first use.
 */
export const dropLobbyArt = () => {
  for (const reset of lobbyResets) reset()
}

/**
 * Drops the fights' caches (`ArtScope`) and the big shapes (`bigShape`) once a boss wave, a raid
 * or a rift is over: each fight filled them with its own telegraphs, shockwaves and arenas, which
 * the next one (another boss, other sizes) wouldn't draw again. Phones' tabs died at the boss
 * waves with hundreds of canvases held; the next fight draws its own again on first use.
 */
export const dropFightArt = () => {
  for (const reset of fightResets) reset()
}

/** Frees a canvas now (sized to 0×0) rather than whenever the collector comes by. Anything else is left as it is. */
const freeIfCanvas = (v: unknown) => {
  if (typeof v === 'object' && v !== null && isCanvas(v)) v.width = v.height = 0
}

/**
 * `cache`'s value for `key`, made by `make` the first time, in a cache that keeps at most `most`
 * values (half of them, at least 2, under the canvas budget's pressure, `canvasRoom.pressed`):
 * the one asked for least recently goes (a canvas freed now). For caches keyed by sizes
 * that change from cast to cast (a beam's width, a patch's radius): without a cap a late run
 * kept a canvas for every width it ever drew. Only for values drawn at once and never kept.
 */
export const remember = <K, V>(cache: Map<K, V>, key: K, most: number, make: () => V): V => {
  const max = canvasRoom.pressed ? Math.max(2, Math.ceil(most / 2)) : most
  if (cache.has(key)) {
    const hit = cache.get(key) as V
    cache.delete(key)
    cache.set(key, hit)
    return hit
  }
  const made = make()
  cache.set(key, made)
  for (const [old, value] of cache) {
    if (cache.size <= max) break
    cache.delete(old)
    freeIfCanvas(value)
  }
  return made
}

/** Drops every registered cache so it redraws. Called when a canvas gets its context back (`canvasRestored`). */
export const resetCanvases = () => {
  for (const reset of resets) reset()
}

/** What runs once the browser blanked the canvases (`canvasRestored`), after the caches dropped: checks on art no cache rebuilds by itself. */
const losses: Array<() => void> = []

/**
 * Registers a check for after the browser blanked the canvases (a GPU reset, iOS' silent wipe,
 * `canvasRestored`), once the caches dropped: art that isn't a cache's canvas (the sprite sheets'
 * decoded bitmaps, `render/sprites.ts`) may have gone blank with them, and nothing draws it again.
 */
export const onCanvasLoss = (check: () => void) => {
  losses.push(check)
}

let resetQueued = false

/**
 * The `contextrestored` listener of every canvas the game draws on (`createCanvas`'s, and the
 * game canvas'). One GPU reset restores them all in a burst: the caches drop once for it, and
 * under a budget the art is drawn again under its pressure (`canvasRoom.pressed`): a browser
 * that wiped the canvases was short of memory for them (Firefox wiped them 94 times in a row
 * before running out), and building it all back at full size asks for that memory again.
 */
export const canvasRestored = () => {
  if (resetQueued) return
  resetQueued = true
  queueMicrotask(() => {
    resetQueued = false
    if (budget) {
      canvasRoom.pressed = true
      pressedAt = performance.now()
    }
    resetCanvases()
    for (const check of losses) check()
  })
}

/** What `canvasWatch` paints and reads back: a 2D context, or a stand-in for one. */
export type Probe = {
  fillStyle: string | CanvasGradient | CanvasPattern
  fillRect: (x: number, y: number, w: number, h: number) => void
  getImageData: (x: number, y: number, w: number, h: number) => { data: ArrayLike<number> }
}

/**
 * Watches for the browser dropping every canvas' pixels without a word. iOS Safari fires no
 * `contextrestored`: after the GPU process gives way under memory pressure, or the pixels of a
 * tab left in the background are purged, the caches' canvases come back blank and the ground
 * draws nothing (a black screen). `check` reads back one pixel of a canvas it painted opaque;
 * gone, it drops the caches as a restore would, on a new probe in case this one stays lost.
 * True if it found them blank (or the probe unreadable). A read every few seconds costs little.
 */
export const canvasWatch = (make: () => Probe | null) => {
  let probe: Probe | null = null
  const paint = () => {
    probe = make()
    if (!probe) return
    probe.fillStyle = '#f0f'
    probe.fillRect(0, 0, 1, 1)
  }
  /** The last probe couldn't be read either: the caches were dropped for it already. */
  let unreadable = false
  const read = (p: Probe) => {
    try {
      return p.getImageData(0, 0, 1, 1).data[3] ?? 0
    } catch {
      return null
    }
  }
  return () => {
    if (!probe) {
      paint()
      return false
    }
    // WebKit throws on a canvas whose pixels it let go (`readPixels`): lost like a blank one, but
    // only the first time in a row, so a page held past its memory budget doesn't redraw every check.
    const alpha = read(probe)
    if (alpha === 255) {
      unreadable = false
      return false
    }
    const again = alpha === null && unreadable
    unreadable = alpha === null
    paint()
    if (again) return false
    canvasLosses.wiped++
    canvasRestored()
    return true
  }
}

/** Side of the watched canvas: big enough that WebKit keeps it on the GPU like the caches' (small ones may stay in memory). */
const WATCHED = 256

/** The canvas `checkCanvases` watches. */
let watched: HTMLCanvasElement | null = null

/** `canvasWatch` over the game's canvases. Call it every few seconds and when the page comes back into view. */
export const checkCanvases = canvasWatch(() => (watched = createCanvas(WATCHED, WATCHED)).getContext('2d'))

/** Blanks every canvas the caches hold and the watched one, as iOS does unannounced (`ps.wipeCanvases`, to see the game recover). */
export const wipeCanvases = () => {
  for (const c of [...reachableCanvases(holders.map((holds) => holds())), watched]) {
    if (c instanceof HTMLCanvasElement) c.getContext('2d')?.clearRect(0, 0, c.width, c.height)
  }
}

/** Canvases (anything with `getContext` and a size), told apart from the images and patterns caches also keep. */
type Sized = { width: number; height: number; getContext: unknown }
const isCanvas = (v: object): v is Sized => 'getContext' in v && 'width' in v && typeof v.width === 'number' && 'height' in v && typeof v.height === 'number'

/** How deep `weighCanvases` looks: three nested Maps, then a value holding sheets holding canvases. */
const WEIGH_DEPTH = 6

/**
 * The distinct canvases reachable from `roots` (through Maps, Sets, arrays, plain objects and 2D
 * contexts, `WEIGH_DEPTH` deep) and their pixels in bytes (w×h×4). A canvas freed by sizing it to
 * 0×0 weighs nothing and doesn't count.
 */
export const weighCanvases = (roots: Iterable<unknown>) => {
  const canvases = reachableCanvases(roots)
  return { canvases: canvases.length, bytes: canvases.reduce((sum, c) => sum + c.width * c.height * 4, 0) }
}

/** The distinct canvases (not freed to 0×0) reachable from `roots`, as `weighCanvases` counts them. */
const reachableCanvases = (roots: Iterable<unknown>) => {
  const seen = new Set<object>()
  const out: Sized[] = []
  const visit = (v: unknown, depth: number): void => {
    if (typeof v !== 'object' || v === null || seen.has(v)) return
    seen.add(v)
    if (isCanvas(v)) {
      if (v.width * v.height > 0) out.push(v)
      return
    }
    if (depth === 0) return
    if ('canvas' in v && 'drawImage' in v) return visit(v.canvas, depth)
    if (v instanceof Map) for (const x of v.values()) visit(x, depth - 1)
    else if (Array.isArray(v) || v instanceof Set) for (const x of v) visit(x, depth - 1)
    else if (Object.getPrototypeOf(v) === Object.prototype) for (const x of Object.values(v)) visit(x, depth - 1)
  }
  for (const root of roots) visit(root, WEIGH_DEPTH)
  return out
}

/**
 * The canvases the game's caches hold right now (`onCanvasReset`'s `holds`) and their pixels in bytes:
 * what the page keeps for good, unlike a count of canvases made, which includes the garbage
 * the collector hasn't got to yet. Walks every cache, so it's for a sample every few seconds, not a frame.
 */
export const heldCanvases = () => weighCanvases(holders.map((holds) => holds()))

/** `heldCanvases` per cache, heaviest first, named by where it registered (dev builds: `ps.canvases()`). */
export const heldCanvasesBy = () =>
  holders
    .map((holds, i) => ({ at: holderSites[i] ?? '?', ...weighCanvases([holds()]) }))
    .filter((h) => h.canvases > 0)
    .sort((a, b) => b.bytes - a.bytes)

/** Sweeps so far (`sweepArt`): the clock `lazy` art is stamped with when asked for. */
let artSweeps = 0
const idleArt: Array<(before: number) => void> = []
/** Frames drawn so far (`tickArt`): when `lazy` art was last asked for, finer than the sweeps. */
let artFrames = 0

/** Counts a frame drawn, for the canvas budget to tell the art on screen (asked for every frame) from the rest. The shell calls it as it draws one: a paused run's held frame asks for nothing, and still shows its art. */
export const tickArt = () => {
  artFrames++
}

/** The `lazy` art and the caches' entries the canvas budget may let go of early (`holdCanvasBudget`), all but the `spared`: each drops if last asked for before sweep `sweep` or frame `frame`. */
const budgetedArt: Array<(sweep: number, frame: number) => void> = []

/**
 * When a cache's own entries may go (`canvasCache`), besides all of them at once on a GPU reset or at its scope's end:
 * - `idle`: each one on its own, as `lazy` art does: nobody asked for it lately (`sweepArt`), or the canvas budget needs the room (`holdCanvasBudget`);
 * - `spared`: only once nobody asked for it lately, never early for the budget: what a player paid for, art slow to make again, a cache that keeps to a size of its own;
 * - `owned`: never: its owner drops them (the terrain's, which point into pages kept with their biome, `keepPacked`).
 */
export type ArtHold = 'idle' | 'spared' | 'owned'

/**
 * A Map holding drawn canvases, emptied on a GPU reset (and, the lobby's, as a run starts; a fight's, as it ends).
 * Its entries are let go of one by one once nobody asks for them (`hold`): a Map that only ever grew held every
 * place a session went through (the Poké Realm's rooms, its mini games, the Arena) all through the runs after it.
 * So ask for an entry (`get`) each time it's drawn instead of keeping what it gave, and expect to build it again.
 */
export const canvasCache = <K, V>(scope: ArtScope = 'shared', hold: ArtHold = 'idle') => {
  const cache = new Map<K, V>()
  onCanvasReset(
    () => cache.clear(),
    () => cache,
    scope,
  )
  if (hold === 'owned') return cache
  /** When each entry was last asked for: the sweep and the frame. */
  const asked = new Map<K, { sweep: number; frame: number }>()
  const stamp = (key: K) => {
    const at = asked.get(key)
    if (!at) return void asked.set(key, { sweep: artSweeps, frame: artFrames })
    at.sweep = artSweeps
    at.frame = artFrames
  }
  // The Map's own methods, stamping on the way: whoever holds the cache uses it as any Map.
  const read = cache.get.bind(cache)
  const holds = cache.has.bind(cache)
  const write = cache.set.bind(cache)
  const drop = cache.delete.bind(cache)
  const empty = cache.clear.bind(cache)
  cache.get = (key) => {
    const value = read(key)
    if (value !== undefined) stamp(key)
    return value
  }
  cache.has = (key) => {
    if (!holds(key)) return false
    stamp(key)
    return true
  }
  cache.set = (key, value) => {
    stamp(key)
    return write(key, value)
  }
  cache.delete = (key) => {
    asked.delete(key)
    return drop(key)
  }
  cache.clear = () => {
    asked.clear()
    empty()
  }
  // Only forgotten, never sized to 0×0: a frame may be drawing from it still, and the collector frees it after.
  idleArt.push((before) => {
    for (const [key, at] of asked) if (at.sweep < before) cache.delete(key)
  })
  if (hold === 'idle')
    budgetedArt.push((sweep, frame) => {
      // Never what the last half second drew, whichever way it's asked: a room's ground or a tile costs far more to make again than a move's sprite.
      const unseen = artFrames - UNSEEN_FRAMES
      for (const [key, at] of asked) if (at.frame < unseen && (at.sweep < sweep || at.frame < frame)) cache.delete(key)
    })
  return cache
}

/**
 * Builds a value holding canvases on first use, and again after a GPU reset, once `sweepArt` let it go or (the lobby's) as a run starts (a fight's, as it ends).
 * `spared` art is never let go of early by the canvas budget (`holdCanvasBudget`), only by the sweeps: the
 * cosmetics a player paid for (a trail, an emote, the Boutique's preview) are never made again to make room.
 */
export const lazy = <T>(build: () => T, scope: ArtScope = 'shared', spared = false) => {
  let value: T | undefined
  let used = 0
  let usedFrame = 0
  onCanvasReset(
    () => (value = undefined),
    () => value,
    scope,
  )
  idleArt.push((before) => {
    if (used < before) value = undefined
  })
  if (!spared)
    budgetedArt.push((sweep, frame) => {
      if (used < sweep || usedFrame < frame) value = undefined
    })
  return () => {
    used = artSweeps
    usedFrame = artFrames
    return (value ??= build())
  }
}

/**
 * Lets go of the `lazy` art and the caches' entries (`canvasCache`) not asked for in the last `idle` sweeps: the
 * moves of runs gone by, the lobby's art during a run, the Poké Realm's rooms. A session would otherwise keep every sprite it ever drew, a
 * canvas each. Whatever asks again builds it again; the collector frees the old one meanwhile.
 */
export const sweepArt = (idle: number) => {
  artSweeps++
  for (const drop of idleArt) drop(artSweeps - idle)
}

/** Lets go of the budgeted `lazy` art (not `spared`) last asked for before sweep `sweep` or before frame `frame`, without moving the sweeps' clock. */
const dropIdleArt = (sweep: number, frame = -Infinity) => {
  for (const drop of budgetedArt) drop(sweep, frame)
}

/**
 * Frames since it was last asked for past which art the budget finds at its cap goes: half a
 * second. What's on screen is asked for every frame and stays; what left it a moment ago goes.
 */
const UNSEEN_FRAMES = 30

/* ---------- The canvas budget ---------- */

/** How many canvases the caches may hold (`heldCanvases`), and their pixels in bytes. */
export type CanvasBudget = { canvases: number; bytes: number }

const MB = 1024 * 1024

/**
 * The caps the caches are held under (`holdCanvasBudget`). iPads' and phones' tabs died in
 * nightmare boss waves with 200 shots on screen, holding 190-odd canvases (29 MB, peaks of 227
 * and 36 MB): `compact` is theirs. Its bytes leave room for what can't go while it's on screen:
 * two biomes' terrain where regions meet and the ground under the view. `full` is a computer's,
 * whose bigger screen keeps more ground around it: Firefox on Windows ran out of memory at 239.
 */
export const CANVAS_BUDGETS = {
  compact: { canvases: 150, bytes: 24 * MB },
  full: { canvases: 200, bytes: 40 * MB },
} as const satisfies Record<string, CanvasBudget>

/**
 * Shares of the caps: past `shed` of either the caches start letting go (a check only comes every
 * so often, so it acts before the cap, not on it); the pressure lifts once both are back under
 * `relief`, and not before `hold` ms since it last shed, so it doesn't flicker on and off at the line.
 */
export const BUDGET = { shed: 0.8, relief: 0.65, hold: 30_000 } as const

/**
 * What the caches read to size themselves. `compact` (phones and iPads, `setCanvasBudget`): fewer
 * atlas pages, big shapes and silhouette pages, the ground built less far ahead and no spare
 * chunks. `pressed` (the held canvases near the budget, `holdCanvasBudget`): fewer big shapes and
 * silhouette pages again, and terrain built and kept only close to the screen. `tight` (still past
 * the bytes' shed share once pressed: the terrain where regions meet, which is most of them): the
 * terrain kept and built ahead only for what's on screen.
 */
export const canvasRoom = { compact: false, pressed: false, tight: false }

/** Whether `held` is past the budget's `shed` share (`near`), past the cap itself (`over`), and back under its `relief` share (`relieved`). */
export const budgetVerdict = (held: CanvasBudget, budget: CanvasBudget) => ({
  near: held.canvases > budget.canvases * BUDGET.shed || held.bytes > budget.bytes * BUDGET.shed,
  over: held.canvases >= budget.canvases || held.bytes >= budget.bytes,
  relieved: held.canvases <= budget.canvases * BUDGET.relief && held.bytes <= budget.bytes * BUDGET.relief,
})

/** How each cache trims itself down to its pressed size (`onCanvasPressure`). */
const pressureSheds: Array<() => void> = []

/**
 * Registers how a cache trims itself to what it may hold while `canvasRoom.pressed`, run as the
 * pressure comes on (and on each check under it). Only for art drawn again within the frame that
 * asks for it, or kept off the screen: what's on screen must never blink out to make room.
 */
export const onCanvasPressure = (shed: () => void) => {
  pressureSheds.push(shed)
}

let budget: CanvasBudget | null = null
/** Canvases made since the last check, and when it ran (`performance.now()` ms). */
let madeSince = 0
let checkedAt = -Infinity
let pressedAt = -Infinity
let checkQueued = false

/**
 * Canvases made since the last check that bring the next one forward: a burst of new art (a boss's
 * telegraphs, a new biome's). Most canvases made are short-lived (a shape or a silhouette drawn from a
 * canvas of its own until the next task packs it), so it takes more than a frame's worth of those.
 */
const BURST = 64
/** Least ms between two checks a burst brings. */
const CHECK_GAP = 1000

/** What the checks found so far, for `ps.canvases()`: how many ran, shed, turned the pressure on and found the caps crossed, their ms in all, and the last one's canvases before and after. */
export const budgetStats = { checks: 0, sheds: 0, pressures: 0, overs: 0, ms: 0, before: { canvases: 0, bytes: 0 }, after: { canvases: 0, bytes: 0 } }

/**
 * Whether a device draws `compact` (`canvasRoom`, `CANVAS_BUDGETS.compact`): a coarse pointer, iOS
 * (iPadOS' Safari says Macintosh, `ios`), or a browser that tells of 4 GB or less. Their tabs
 * died in boss waves past 190 canvases.
 */
export const compactDevice = (device: { coarse: boolean; ios: boolean; memoryGb: number | null }) => device.coarse || device.ios || (device.memoryGb ?? 8) <= 4

/** Sets the budget the caches are held under (null: none, as in tests) and whether this device draws `compact` (`canvasRoom`). */
export const setCanvasBudget = (cap: CanvasBudget | null, compact: boolean) => {
  budget = cap
  canvasRoom.compact = compact
}

/** The budget in force, for the dev console. */
export const canvasBudget = () => budget

function noteCanvasMade() {
  if (!budget || ++madeSince < BURST || checkQueued) return
  checkQueued = true
  setTimeout(() => {
    checkQueued = false
    holdCanvasBudget()
  }, Math.max(0, checkedAt + CHECK_GAP - performance.now()))
}

/**
 * Holds the caches under the budget: weighs what they hold and, near either cap (`BUDGET.shed`),
 * first lets go of the `lazy` art not asked for since the sweep before last (cheap to draw again:
 * a move's sprites, a pickup's), then, if that's not enough, turns the pressure on
 * (`canvasRoom.pressed`) and has every cache trim itself to its pressed size (`onCanvasPressure`),
 * then lets go of the `lazy` art not asked for since the latest sweep. Still at the cap itself, it
 * lets go of what no frame asked for in the last `UNSEEN_FRAMES` (the art on screen stays: dropping
 * it would only make the next frame build it again).
 * The shell runs it every couple of seconds, and a burst of new canvases brings it forward.
 * Returns what the caches hold after it.
 */
export const holdCanvasBudget = (cap: CanvasBudget | null = budget) => {
  madeSince = 0
  const now = performance.now()
  checkedAt = now
  if (!cap) return null
  budgetStats.checks++
  let held = heldCanvases()
  budgetStats.before = held
  const verdict = budgetVerdict(held, cap)
  if (!verdict.near) {
    if (canvasRoom.pressed && verdict.relieved && now - pressedAt > BUDGET.hold) canvasRoom.pressed = canvasRoom.tight = false
    budgetStats.after = held
    budgetStats.ms += performance.now() - now
    return held
  }
  budgetStats.sheds++
  if (verdict.over) budgetStats.overs++
  dropIdleArt(artSweeps - 1)
  held = heldCanvases()
  if (budgetVerdict(held, cap).near) {
    if (!canvasRoom.pressed) budgetStats.pressures++
    canvasRoom.pressed = true
    pressedAt = now
    for (const shed of pressureSheds) shed()
    held = heldCanvases()
    if (budgetVerdict(held, cap).near) {
      dropIdleArt(artSweeps)
      held = heldCanvases()
    }
    if (budgetVerdict(held, cap).over) {
      dropIdleArt(-Infinity, artFrames - UNSEEN_FRAMES)
      held = heldCanvases()
    }
    if (held.bytes > cap.bytes * BUDGET.shed) canvasRoom.tight = true
  }
  budgetStats.after = held
  budgetStats.ms += performance.now() - now
  return held
}

/** `T` with each canvas in it turned into where it's packed (`lazySheet`). */
export type Sheeted<T> = T extends HTMLCanvasElement ? Packed : T extends readonly unknown[] ? { [K in keyof T]: Sheeted<T[K]> } : T extends object ? { [K in keyof T]: Sheeted<T[K]> } : T

/** The pages of a `lazySheet`: 128 px wide (up to 128 KB), a set of small sprites taking one. */
const SHEET_PAGE = 128

/** Sheets made so far, for each one's own group name. */
let sheets = 0

/**
 * `lazy` for a set of small sprites made at once (the minimap's glyphs, the props' skins): every
 * canvas in what `build` returns (in arrays and plain objects) is packed on the set's own pages
 * and comes back as where it's packed, drawn with `drawPacked`. The set holds a page or two instead
 * of a canvas per sprite, and is let go of, pages and all, as `lazy` art is (`spared` too).
 */
export const lazySheet = <T>(build: () => T, scope: ArtScope = 'shared', spared = false) => {
  const group = `sheet:${sheets++}`
  let value: Sheeted<T> | undefined
  let used = 0
  let usedFrame = 0
  const drop = () => {
    value = undefined
    dropKept(group)
  }
  onCanvasReset(drop, () => value, scope)
  idleArt.push((before) => {
    if (used < before && value !== undefined) drop()
  })
  if (!spared)
    budgetedArt.push((sweep, frame) => {
      if ((used < sweep || usedFrame < frame) && value !== undefined) drop()
    })
  const pack = (v: unknown): unknown => {
    if (typeof v !== 'object' || v === null) return v
    if (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) return keepPacked(group, v, SHEET_PAGE)
    if (Array.isArray(v)) return v.map(pack)
    if (Object.getPrototypeOf(v) !== Object.prototype) return v
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]))
  }
  return (): Sheeted<T> => {
    used = artSweeps
    usedFrame = artFrames
    // `pack` keeps the shape of what it walks, canvases turned into where they're packed: `Sheeted<T>`.
    return (value ??= pack(build()) as Sheeted<T>)
  }
}

/* ---------- The shape atlas ---------- */

/**
 * Where a packed shape sits: a spot on a page of the shape atlas or, until the task after the
 * frame packs it, a canvas of its own. Draw it with `drawPacked` or `blitPacked`, and don't keep
 * it past the frame: its page gets reused for other shapes (an evicted one is 0×0 and draws nothing).
 */
export type Packed = { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }

type AtlasEntry = { packed: Packed; loose: HTMLCanvasElement | null; forget: () => void }
type AtlasPage = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; shelves: Shelves; entries: AtlasEntry[]; loose: number }

/**
 * The atlas' pages: 256×512 px (512 KB each), made as shapes need them, `ATLAS_PAGES` at most
 * (3 MB). Once the last fills, the oldest is wiped and filled again: what's still drawn is made
 * again on its next use, the rest goes. The pages stand for the thousand-odd small canvases (every
 * shadow, ring and damage number of a crowded fight) that killed phones' tabs mid-run.
 */
const ATLAS_PAGE = 256
const ATLAS_TALL = 512
const ATLAS_PAGES = 6
/**
 * The atlas' pages on a phone or an iPad (`canvasRoom.compact`): 2 MB. Not fewer under the canvas
 * budget's pressure: with 3 a boss wave turned its pages over every few frames, and each turn
 * made dozens of shapes again at once, a canvas each until the next task packed them.
 */
const ATLAS_COMPACT = 4

/** The pages the atlas may hold (`canvasRoom`). */
const atlasCap = () => (canvasRoom.compact ? ATLAS_COMPACT : ATLAS_PAGES)
/** Shapes too big for a page keep a canvas of their own, a few per page, and go with it. */
const LOOSE_PER_PAGE = 8
/**
 * Shapes made in one frame past which they're packed at once rather than after it (half as many
 * under the canvas budget's pressure): a crowded boss wave's new damage numbers and rings came 30
 * to 50 at a time, a canvas each until then. Packed mid-frame only where the page in use has room:
 * turning a page over would wipe shapes the frame may still draw.
 */
const UNPACKED_MAX = 12

let atlasPages: AtlasPage[] = []
let atlasAt = 0
let unpacked: AtlasEntry[] = []
let packing = false
const atlasForgets: Array<() => void> = []
onCanvasReset(
  () => {
    atlasPages = []
    atlasAt = 0
    unpacked = []
    for (const forget of atlasForgets) forget()
  },
  () => [atlasPages.map((p) => p.canvas), atlasPages.map((p) => p.entries.map((e) => e.loose)), unpacked.map((e) => e.loose)],
  'shared',
  'pixelart: shape atlas',
)

/** Drops a packed shape: its cache forgets it, it draws nothing, and a canvas of its own is freed now. */
const evictPacked = (e: AtlasEntry) => {
  e.forget()
  e.packed.w = e.packed.h = 0
  if (e.loose) e.loose.width = e.loose.height = 0
  e.loose = null
}

/** A page `width`×`tall` px, its canvas `height` px tall to begin with (a kept group's grows as its shelves fill, `growPage`). */
const newPage = (width: number, tall: number, height = tall): AtlasPage => {
  const canvas = createCanvas(width, height)
  return { canvas, ctx: context2d(canvas), shelves: shelves(width, tall), entries: [], loose: 0 }
}

/** Rows a kept group's page grows by as its shelves fill. */
const KEPT_GROW = 64

/**
 * Makes `page`'s canvas at least `h` px tall (in `KEPT_GROW` steps, up to the page's height), copying
 * what it holds onto the taller one: the sprites packed on it follow. A group's last page is then
 * only as tall as what's on it, not a mostly empty one (2 MB at `KEPT_PAGE`).
 */
const growPage = (page: AtlasPage, h: number) => {
  if (page.canvas.height >= h) return
  const canvas = createCanvas(page.canvas.width, Math.min(page.shelves.height, Math.ceil(h / KEPT_GROW) * KEPT_GROW))
  const ctx = context2d(canvas)
  ctx.drawImage(page.canvas, 0, 0)
  page.canvas.width = page.canvas.height = 0
  page.canvas = canvas
  page.ctx = ctx
  for (const e of page.entries) e.packed.canvas = canvas
}

/** Copies an entry's own canvas to `spot` on `page` and frees it: from now on it draws from the page. */
const settle = (e: AtlasEntry, loose: HTMLCanvasElement, page: AtlasPage, spot: { x: number; y: number }) => {
  page.ctx.drawImage(loose, spot.x, spot.y)
  e.packed.canvas = page.canvas
  e.packed.x = spot.x
  e.packed.y = spot.y
  e.loose = null
  loose.width = loose.height = 0
}

/** Packs what was made since the last task (`packShapes`, `packKept`), once per task. */
const schedulePack = () => {
  if (packing) return
  packing = true
  setTimeout(() => {
    packing = false
    packShapes()
    packKept()
  }, 0)
}

/** Frees the atlas' pages past `cap` (the device turned `compact`): their shapes are made again on their next use. */
const trimAtlas = (cap: number) => {
  while (atlasPages.length > cap) {
    const page = atlasPages.pop()!
    for (const e of page.entries) evictPacked(e)
    page.canvas.width = page.canvas.height = 0
  }
  atlasAt = Math.min(atlasAt, Math.max(0, atlasPages.length - 1))
}

/** The page shapes go to next: a new one while there's room for it, else the oldest, wiped. */
const turnPage = (): AtlasPage => {
  const cap = atlasCap()
  trimAtlas(cap)
  if (atlasPages.length > 0) atlasAt = (atlasAt + 1) % cap
  const old = atlasPages[atlasAt]
  if (!old) return (atlasPages[atlasAt] = newPage(ATLAS_PAGE, ATLAS_TALL))
  for (const e of old.entries) evictPacked(e)
  old.entries.length = 0
  old.loose = 0
  clearShelves(old.shelves)
  old.ctx.clearRect(0, 0, ATLAS_PAGE, ATLAS_TALL)
  return old
}

/**
 * Copies the shapes made since the last task onto the atlas and frees their own canvases. It runs
 * after the frame, so writing a page doesn't make the browser copy it under a frame drawing from it.
 * `midFrame` (a burst past `UNPACKED_MAX`) packs only what fits the page in use, never turning one
 * over: the rest waits for the task after the frame.
 */
const packShapes = (midFrame = false) => {
  let at = 0
  for (; at < unpacked.length; at++) {
    const e = unpacked[at]!
    const loose = e.loose
    // Evicted (or dropped by a GPU reset) before it was packed.
    if (!loose || e.packed.w === 0) continue
    const current = atlasPages[atlasAt]
    if (midFrame && !current) break
    let page = current ?? turnPage()
    let spot = place(page.shelves, loose.width, loose.height)
    if (!spot && midFrame) break
    if (!spot && loose.width <= ATLAS_PAGE && loose.height <= ATLAS_TALL) {
      page = turnPage()
      spot = place(page.shelves, loose.width, loose.height)
    }
    page.entries.push(e)
    if (!spot) {
      if (++page.loose >= LOOSE_PER_PAGE) turnPage()
      continue
    }
    settle(e, loose, page, spot)
  }
  unpacked = unpacked.slice(at)
}

/* ---------- Kept sprites ---------- */

/**
 * Sprites kept a while in named groups (a biome's terrain), packed on the group's own pages so a
 * biome's hundred sculpted pieces take a few canvases, and freed together (`dropKept`) when the
 * run leaves the biome.
 */
type KeptGroup = { pages: AtlasPage[]; loose: AtlasEntry[]; dropped: boolean; size: number; tall: number }
const keptGroups = new Map<string, KeptGroup>()
let unkept: { group: KeptGroup; e: AtlasEntry }[] = []
onCanvasReset(
  () => {
    keptGroups.clear()
    unkept = []
  },
  () => [[...keptGroups.values()].map((g) => [g.pages.map((p) => p.canvas), g.loose.map((e) => e.loose)]), unkept.map((u) => u.e.loose)],
  'shared',
  'pixelart: kept groups',
)

const noop = () => {}

/**
 * The kept groups' pages: 512 px wide and up to twice as tall (2 MB at most, a group's last one
 * only as tall as what's on it, `growPage`). A biome's terrain is a few MB of sprites either way,
 * and on 256 px squares, with every sprite past 128×128 px a canvas of its own, the two or three
 * biomes kept around the screen held about a hundred canvases between them.
 */
const KEPT_PAGE = 512

/**
 * Pixels from which a kept sprite stays a canvas of its own: the few really big ones (a mountain,
 * a lake) would leave pages half empty.
 */
const KEPT_OWN = 256 * 256

/**
 * Hands `sprite` (a canvas no one else draws to or keeps) over to `group`: it's drawn from the
 * returned `Packed`, which keeps pointing at it until the task after the frame copies it onto
 * the group's pages (`page` px wide and up to twice as tall, set by the group's first sprite) and
 * frees it. A big one (`KEPT_OWN`, or past a page) stays as it is, freed with the group.
 */
export const keepPacked = (group: string, sprite: HTMLCanvasElement, page = KEPT_PAGE): Packed => {
  let g = keptGroups.get(group)
  if (!g) keptGroups.set(group, (g = { pages: [], loose: [], dropped: false, size: page, tall: page * 2 }))
  const e: AtlasEntry = { packed: { canvas: sprite, x: 0, y: 0, w: sprite.width, h: sprite.height }, loose: sprite, forget: noop }
  unkept.push({ group: g, e })
  schedulePack()
  return e.packed
}

/** Frees a group's pages (and its sprites too big for one) now: what it packed draws nothing from here on. */
export const dropKept = (group: string) => {
  const g = keptGroups.get(group)
  if (!g) return
  keptGroups.delete(group)
  g.dropped = true
  for (const page of g.pages) {
    for (const e of page.entries) evictPacked(e)
    page.canvas.width = page.canvas.height = 0
  }
  for (const e of g.loose) evictPacked(e)
}

/** Copies the kept sprites made since the last task onto their groups' pages, first fit. */
const packKept = () => {
  for (const { group, e } of unkept) {
    const loose = e.loose
    if (!loose) continue
    // Its group was dropped before it was packed.
    if (group.dropped) {
      evictPacked(e)
      continue
    }
    if (loose.width * loose.height >= KEPT_OWN || loose.width > group.size || loose.height > group.tall) {
      group.loose.push(e)
      continue
    }
    let page: AtlasPage | null = null
    let spot: { x: number; y: number } | null = null
    for (const p of group.pages) {
      spot = place(p.shelves, loose.width, loose.height)
      if (spot) {
        page = p
        break
      }
    }
    if (!page || !spot) {
      group.pages.push((page = newPage(group.size, group.tall, KEPT_GROW)))
      spot = place(page.shelves, loose.width, loose.height)!
    }
    growPage(page, spot.y + loose.height)
    page.entries.push(e)
    settle(e, loose, page, spot)
  }
  unkept = []
}

/**
 * Caches a three-argument shape painter on the shape atlas: a hit (hundreds per frame: every
 * shadow, every damage number) allocates nothing, and the shapes share a few page canvases
 * instead of holding a canvas each. `make` paints the shape on a fresh canvas, which the atlas
 * takes over. Put the argument with the most values last: its Map drops evicted entries, the
 * outer ones only empty on a GPU reset.
 */
export const packed3 = <A, B, C>(make: (a: A, b: B, c: C) => HTMLCanvasElement) => {
  let root = new Map<A, Map<B, Map<C, AtlasEntry>>>()
  atlasForgets.push(() => (root = new Map()))
  return (a: A, b: B, c: C): Packed => {
    let byB = root.get(a)
    if (!byB) root.set(a, (byB = new Map()))
    let byC = byB.get(b)
    if (!byC) byB.set(b, (byC = new Map()))
    const hit = byC.get(c)
    if (hit) return hit.packed
    const loose = make(a, b, c)
    const home = byC
    const e: AtlasEntry = {
      packed: { canvas: loose, x: 0, y: 0, w: loose.width, h: loose.height },
      loose,
      forget: () => {
        if (home.get(c) === e) home.delete(c)
      },
    }
    home.set(c, e)
    unpacked.push(e)
    if (unpacked.length >= (canvasRoom.pressed ? UNPACKED_MAX / 2 : UNPACKED_MAX)) packShapes(true)
    schedulePack()
    return e.packed
  }
}

/** Draws a packed shape with its top-left corner at (x, y). */
export const drawPacked = (ctx: CanvasRenderingContext2D, p: Packed, x: number, y: number) => {
  if (p.w > 0) ctx.drawImage(p.canvas, p.x, p.y, p.w, p.h, x, y, p.w, p.h)
}

/** Draws a packed shape centered at (x, y), snapped to whole pixels, as `blitCentered` draws a canvas. */
export const blitPacked = (ctx: CanvasRenderingContext2D, p: Packed, x: number, y: number) =>
  drawPacked(ctx, p, Math.round(x - p.w / 2), Math.round(y - p.h / 2))

/** Paints a hard-edged filled ellipse whose bounding box starts at (left, top). */
const paintEllipse = (ctx: CanvasRenderingContext2D, left: number, top: number, rx: number, ry: number, color: string) => {
  beginRects(ctx, color)
  traceEllipse(ctx, left, top, rx, ry)
  ctx.fill()
}

/**
 * Adds a hard-edged ellipse's rows to the current path, its bounding box at (left, top): many
 * small ones (the loot's shadows) fill as one path (`beginRects`) instead of a sprite drawn each.
 */
const traceEllipse = (ctx: CanvasRenderingContext2D, left: number, top: number, rx: number, ry: number) => {
  const w = Math.round(rx) * 2 + 1
  const h = Math.round(ry) * 2 + 1
  const cx = (w - 1) / 2
  const cy = (h - 1) / 2
  for (let y = 0; y < h; y++) {
    const dy = (y - cy) / (ry + 0.5)
    const span = Math.sqrt(Math.max(0, 1 - dy * dy)) * (rx + 0.5)
    const x0 = Math.round(cx - span)
    const x1 = Math.round(cx + span)
    if (x1 > x0) ctx.rect(left + x0, top + y, x1 - x0, 1)
  }
}

/** Adds `ellipse(rx, ry)` centered at (x, y) to the current path, where `blitEllipse` would draw it. */
export const traceEllipseAt = (ctx: CanvasRenderingContext2D, rx: number, ry: number, x: number, y: number) =>
  traceEllipse(ctx, Math.round(x - (Math.round(rx) * 2 + 1) / 2), Math.round(y - (Math.round(ry) * 2 + 1) / 2), rx, ry)

/** The rightmost x ≥ 0 on row `y` with `Math.hypot(x, y) <= lim` (-1 if none): the same test a pixel-by-pixel scan makes. */
const reach = (lim: number, y: number) => {
  if (!(Math.abs(y) <= lim)) return -1
  let x = Math.floor(Math.sqrt(Math.max(0, lim * lim - y * y)))
  while (x > 0 && Math.hypot(x, y) > lim) x--
  while (Math.hypot(x + 1, y) <= lim) x++
  return x
}

/**
 * Paints a hard-edged ring of radius `r` (whole px) and `thickness`, its bounding box starting at
 * (left, top): every pixel whose center lies within r + 0.5 of the middle but past r + 0.5 - thickness,
 * filled a row span at a time.
 */
const paintRing = (ctx: CanvasRenderingContext2D, left: number, top: number, r: number, thickness: number, color: string) => {
  ctx.fillStyle = color
  eachRingSpan(r, thickness, (x, y, w) => ctx.fillRect(left + x, top + y, w, 1))
}

/** Each row's outer and inner reach of a ring, `[xo, xi]` from its top row down, by radius and thickness. */
const ringRows = new Map<string, Int16Array>()

/** How many radii and thicknesses `ringRows` keeps: a ripple sweeping the screen goes through a few hundred, and each is small. */
const RING_ROWS = 512

const rowsOf = (r: number, thickness: number) =>
  remember(ringRows, `${r},${thickness}`, RING_ROWS, () => {
    const rows = new Int16Array((r * 2 + 1) * 2)
    const outer = r + 0.5
    const inner = outer - thickness
    for (let y = -r; y <= r; y++) {
      rows[(y + r) * 2] = reach(outer, y)
      rows[(y + r) * 2 + 1] = reach(inner, y)
    }
    return rows
  })

/**
 * Calls `span(x, y, w)` for each row span of a ring of radius `r` (whole px) and `thickness`, (x, y) from
 * its bounding box's corner: every pixel whose center lies within r + 0.5 of the middle but past r + 0.5 - thickness.
 */
export const eachRingSpan = (r: number, thickness: number, span: (x: number, y: number, w: number) => void) => {
  const rows = rowsOf(r, thickness)
  for (let y = 0; y <= r * 2; y++) {
    const xo = rows[y * 2]!
    if (xo < 0) continue
    const xi = rows[y * 2 + 1]!
    if (xi < 0) span(r - xo, y, xo * 2 + 1)
    else if (xo > xi) {
      span(r - xo, y, xo - xi)
      span(r + xi + 1, y, xo - xi)
    }
  }
}

/** Hard-edged filled ellipse (no antialiasing), on the shape atlas. */
export const ellipse = packed3((rx: number, ry: number, color: string) => {
  const canvas = createCanvas(Math.round(rx) * 2 + 1, Math.round(ry) * 2 + 1)
  paintEllipse(context2d(canvas), 0, 0, rx, ry, color)
  return canvas
})

/** A soft round light in hard rings, brightest in the middle (pixel art: no gradients). */
export const glow = (radius: number, color: string, alpha: number) => {
  const canvas = createCanvas(radius * 2 + 1, radius * 2 + 1)
  const ctx = context2d(canvas)
  for (const [k, a] of [[1, 0.35], [0.7, 0.6], [0.42, 1]] as const) {
    ctx.globalAlpha = alpha * a
    paintEllipse(ctx, Math.round(radius - radius * k), Math.round(radius - radius * k * 0.75), Math.round(radius * k), Math.round(radius * k * 0.75), color)
  }
  return canvas
}

/** Hard-edged ring (circle outline) of a given thickness, on the shape atlas like `ellipse`. */
export const ring = packed3((radius: number, thickness: number, color: string) => {
  const r = Math.round(radius)
  const canvas = createCanvas(r * 2 + 1, r * 2 + 1)
  paintRing(context2d(canvas), 0, 0, r, thickness, color)
  return canvas
})

/** Shapes past this many pixels stay off the atlas (`bigShape`): a shockwave or a telegraph grows through every size. */
const BIG_SHAPE = 64 * 64

let stage: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null
onCanvasReset(
  () => (stage = null),
  () => stage,
  'shared',
  'pixelart: stage',
)

/**
 * Paints a `w`×`h` shape on a shared staging canvas and draws it centered at (x, y) the way
 * `blitCentered` draws a cached one: same pixels, composited the same way, without keeping
 * a canvas per size (a ripple across the screen would leave megabytes of them each second).
 */
const stamp = (ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, paint: (s: CanvasRenderingContext2D) => void) => {
  if (!stage || stage.canvas.width < w || stage.canvas.height < h) {
    // Grown in 64 px steps, so a shape swelling a pixel a frame doesn't make a canvas a frame.
    const grow = (need: number, had = 0) => Math.max(had, Math.ceil(need / 64) * 64)
    const canvas = createCanvas(grow(w, stage?.canvas.width), grow(h, stage?.canvas.height))
    stage = { canvas, ctx: context2d(canvas) }
  }
  stage.ctx.clearRect(0, 0, w, h)
  paint(stage.ctx)
  ctx.drawImage(stage.canvas, 0, 0, w, h, Math.round(x - w / 2), Math.round(y - h / 2), w, h)
}

/** Pixels the big shapes kept (`bigShape`) may hold in all (about 2 MB); the least recently drawn go first. */
const KEEP_BIG = 512 * 1024
/**
 * How many big shapes may be kept at once, whatever their size: a boss wave's telegraphs and
 * shockwaves come in every size, and the pixel cap alone let a fight keep a hundred-odd canvases.
 */
const KEEP_BIG_COUNT = 12

/** The pixels and the count of big shapes kept now: a half, then a quarter of the pixels on a phone or an iPad, and under the budget's pressure (`canvasRoom`). */
const bigRoom = () =>
  canvasRoom.pressed ? { px: KEEP_BIG / 4, count: 4 } : canvasRoom.compact ? { px: KEEP_BIG / 2, count: 6 } : { px: KEEP_BIG, count: KEEP_BIG_COUNT }

/** Big shapes drawn more than once (a comet's scorch mark, a field holding its size), by key, least recently drawn first. */
const keptBig = new Map<string, HTMLCanvasElement>()
let keptBigPx = 0
/** Keys of big shapes drawn once so far: only a second draw keeps one, so a shockwave growing every frame keeps none. */
const seenBig = new Set<string>()
/**
 * Lets go of `cache`'s least recently drawn canvases (Map order: the first) while it holds more
 * than `count` of them or more than `px` pixels, freeing each now: they're drawn only from the
 * cache, within the frame. `held` is its pixels; returns what's left of them.
 */
export const trimCanvases = <K>(cache: Map<K, { width: number; height: number }>, held: number, px: number, count: number) => {
  for (const [old, kept] of cache) {
    if (held <= px && cache.size <= count) break
    cache.delete(old)
    held -= kept.width * kept.height
    kept.width = kept.height = 0
  }
  return held
}

const dropBig = () => {
  for (const c of keptBig.values()) freeIfCanvas(c)
  keptBig.clear()
  keptBigPx = 0
}
onCanvasReset(dropBig, () => keptBig, 'shared', 'pixelart: big shapes')
fightResets.push(dropBig)
// Under the budget's pressure the least recently drawn go: one drawn again is painted fresh (`stamp`) or kept anew.
onCanvasPressure(() => {
  const room = bigRoom()
  keptBigPx = trimCanvases(keptBig, keptBigPx, room.px, room.count)
})

/**
 * Draws a big shape (`key` names its kind, size and color) centered at (x, y) as `stamp`
 * does. One drawn again comes from a canvas of its own, kept while it fits `KEEP_BIG`:
 * a late-game screen holds dozens of scorch marks and fields, and painting each one row
 * by row every frame cost more than the rest of the moves together.
 */
const bigShape = (ctx: CanvasRenderingContext2D, key: string, w: number, h: number, x: number, y: number, paint: (s: CanvasRenderingContext2D) => void) => {
  let canvas = keptShape(key)
  if (!canvas) {
    if (!seenBig.has(key) || w * h > KEEP_BIG / 8) {
      if (seenBig.size >= 512) seenBig.clear()
      seenBig.add(key)
      return stamp(ctx, w, h, x, y, paint)
    }
    canvas = keepShape(key, w, h, paint)
  }
  ctx.drawImage(canvas, Math.round(x - w / 2), Math.round(y - h / 2))
}

/** The big shape kept under `key`, now the most recently drawn, if any. */
const keptShape = (key: string) => {
  const canvas = keptBig.get(key)
  if (canvas) {
    keptBig.delete(key)
    keptBig.set(key, canvas)
  }
  return canvas
}

/** Paints a big shape on a canvas of its own and keeps it under `key`, letting go of the least recently drawn past the caps. */
const keepShape = (key: string, w: number, h: number, paint: (s: CanvasRenderingContext2D) => void) => {
  const canvas = createCanvas(w, h)
  paint(context2d(canvas))
  keptBig.set(key, canvas)
  const room = bigRoom()
  keptBigPx = trimCanvases(keptBig, keptBigPx + w * h, room.px, room.count)
  return canvas
}

/** `blitCentered(ctx, ellipse(rx, ry, color), x, y)`, with big ellipses painted fresh until one is drawn again (`bigShape`). */
export const blitEllipse = (ctx: CanvasRenderingContext2D, rx: number, ry: number, color: string, x: number, y: number) => {
  const w = Math.round(rx) * 2 + 1
  const h = Math.round(ry) * 2 + 1
  if (w * h <= BIG_SHAPE) return blitPacked(ctx, ellipse(rx, ry, color), x, y)
  bigShape(ctx, `e${rx},${ry},${color}`, w, h, x, y, (s) => paintEllipse(s, 0, 0, rx, ry, color))
}

/** Big rings drawn lately, by key: when each was last drawn (ms) and how many draws in a row held that size. */
const ringRuns = new Map<string, { at: number; run: number }>()
/** Draws in a row at one size, each within `RING_GAP` ms of the last, that earn a big ring a canvas of its own (`keepShape`). */
const RING_RUN = 3
const RING_GAP = 100

/**
 * `blitCentered(ctx, ring(radius, thickness, color), x, y)`. A big ring is traced row span by row
 * span straight onto `ctx`, one fill (`beginRects`): the same pixels, at a few rects per row. A
 * ripple or a clock ring sweeping the screen (Dialga's time, a shockwave) changes size every
 * frame, and painting it on a staging canvas the size of the screen and compositing that, or
 * making a canvas each time a size came back, made a weak phone drop frames all through a rift.
 * Only a ring that holds its size frame after frame (`RING_RUN`) gets a canvas, drawn in one go.
 */
export const blitRing = (ctx: CanvasRenderingContext2D, radius: number, thickness: number, color: string, x: number, y: number) => {
  const r = Math.round(radius)
  const size = r * 2 + 1
  if (size * size <= BIG_SHAPE) return blitPacked(ctx, ring(radius, thickness, color), x, y)
  const left = Math.round(x - size / 2)
  const top = Math.round(y - size / 2)
  const key = `r${r},${thickness},${color}`
  let canvas = keptShape(key)
  if (!canvas && size * size <= KEEP_BIG / 8 && holdsSize(key)) canvas = keepShape(key, size, size, (s) => paintRing(s, 0, 0, r, thickness, color))
  if (canvas) ctx.drawImage(canvas, left, top)
  else traceRing(ctx, left, top, r, thickness, color)
}

/** Counts a draw of the big ring `key`: true once it has been drawn `RING_RUN` times in a row at that size. */
const holdsSize = (key: string) => {
  const now = performance.now()
  const last = ringRuns.get(key)
  if (last && now - last.at <= RING_GAP) {
    last.at = now
    return ++last.run >= RING_RUN
  }
  if (!last && ringRuns.size >= 512) ringRuns.clear()
  ringRuns.set(key, { at: now, run: 1 })
  return false
}

/** Fills a big ring's row spans as one path, its bounding box at (left, top). */
const traceRing = (ctx: CanvasRenderingContext2D, left: number, top: number, r: number, thickness: number, color: string) => {
  beginRects(ctx, color)
  eachRingSpan(r, thickness, (x, y, w) => ctx.rect(left + x, top + y, w, 1))
  ctx.fill()
}

/** What filling rects as paths needs of a 2D context. */
export type RectSink = Pick<CanvasRenderingContext2D, 'fillStyle' | 'beginPath' | 'rect' | 'fill'>

/**
 * Starts a batch of whole-pixel rects in one color: `ctx.rect(x, y, w, h)` each, then one
 * `ctx.fill()`. A late run's moves plot ten thousand single pixels a frame (rings, beams,
 * waves): one fill per color instead of a `fillRect` (and often a `fillStyle`) per pixel is
 * less work for the page and far fewer draw calls for the GPU process. On whole pixels (the
 * camera's translation is whole) the path covers exactly what `fillRect` would; rects that
 * overlap fill once, so a see-through color doesn't darken where they cross.
 */
export const beginRects = (ctx: RectSink, color: string) => {
  ctx.fillStyle = color
  ctx.beginPath()
}

/** The rects `plot` holds for one color until `fillPlotted`: x, y, w, h each, in a buffer kept from frame to frame. */
type Plotted = { rects: Int32Array; n: number }
const plotted = new Map<string, Plotted>()
/** Colors plotted since the last fill, in the order they were first plotted. */
const plotOrder: Plotted[] = []
const plotColors: string[] = []

/**
 * Queues a whole-pixel rect in `color`, where a `fillStyle` + `fillRect` pair would draw it,
 * for `fillPlotted` to fill. A move's art that plots its pixels in a loop of mixed colors
 * (a ring's rim and its glints, a crescent's bands) goes from a draw call per pixel to one
 * per color. Colors fill in the order they were first plotted, so a loop that draws its dark
 * edge before its bright core still layers the same way; same-color rects that overlap
 * fill once (see `beginRects`).
 */
export const plot = (color: string, x: number, y: number, w = 1, h = 1) => {
  let p = plotted.get(color)
  if (!p) {
    p = { rects: new Int32Array(256), n: 0 }
    plotted.set(color, p)
  }
  if (p.n === 0) {
    plotOrder.push(p)
    plotColors.push(color)
  }
  if (p.n + 4 > p.rects.length) {
    const grown = new Int32Array(p.rects.length * 2)
    grown.set(p.rects)
    p.rects = grown
  }
  const r = p.rects
  r[p.n] = Math.round(x)
  r[p.n + 1] = Math.round(y)
  r[p.n + 2] = w
  r[p.n + 3] = h
  p.n += 4
}

/** Fills everything `plot` queued, one path per color, at the context's current alpha, and empties the queue. */
export const fillPlotted = (ctx: RectSink) => {
  for (let c = 0; c < plotOrder.length; c++) {
    const p = plotOrder[c]!
    const r = p.rects
    beginRects(ctx, plotColors[c]!)
    for (let i = 0; i < p.n; i += 4) ctx.rect(r[i]!, r[i + 1]!, r[i + 2]!, r[i + 3]!)
    ctx.fill()
    p.n = 0
  }
  plotOrder.length = 0
  plotColors.length = 0
  // Colors made up on the fly (an rgba per alpha) would pile up: start over now and then.
  if (plotted.size > 256) plotted.clear()
}

/** Draws a sprite centered at (x, y), snapped to whole pixels. */
export const blitCentered = (ctx: CanvasRenderingContext2D, sprite: CanvasImageSource & { width: number; height: number }, x: number, y: number) =>
  ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2))

/** Draws a sprite centered at (x, y) rotated by `angle`. Rotation keeps the chunky pixel look at low res. */
export const blitRotated = (ctx: CanvasRenderingContext2D, sprite: PixelSprite, x: number, y: number, angle: number, scale = 1) => {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(angle)
  if (scale !== 1) ctx.scale(scale, scale)
  ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2)
  ctx.restore()
}

/* ---------- Bitmap font for in-world numbers (3x5 glyphs, outlined) ---------- */

const GLYPHS: Record<string, readonly string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '011', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '!': ['1', '1', '1', '0', '1'],
  '+': ['000', '010', '111', '010', '000'],
  '₽': ['0110', '0101', '0110', '1110', '0100'],
  // For co-op name tags (`render/team.ts`).
  ' ': ['00', '00', '00', '00', '00'], '.': ['0', '0', '0', '0', '1'], '-': ['000', '000', '111', '000', '000'], '_': ['000', '000', '000', '000', '111'],
  // Capitals, for short in-world tags (an Alpha's "ALFA").
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'], W: ['10001', '10001', '10101', '11011', '10001'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
}

/** Where the in-world font's outline is stamped around each glyph. */
const OUTLINE_NUDGES = [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]] as const

/**
 * Renders text with a 1px dark outline, on the shape atlas: a damage total changes with every
 * merged hit, so a canvas per text would pile up thousands of them. The text goes last (`packed3`).
 */
const outlinedText = packed3((color: string, outline: string, text: string) => {
  const chars = [...text].map((c) => GLYPHS[c] ?? GLYPHS['0']!)
  const width = chars.reduce((w, g) => w + g[0]!.length + 1, 1)
  const canvas = createCanvas(width + 1, 7)
  const ctx = context2d(canvas)
  // Painted as one path per color (`beginRects`): a late run's merged totals make dozens of new numbers a frame.
  const plot = (dx: number, dy: number) => {
    let ox = 1
    for (const g of chars) {
      for (let y = 0; y < g.length; y++) {
        const row = g[y]!
        for (let x = 0; x < row.length; x++) if (row[x] === '1') ctx.rect(ox + x + dx, 1 + y + dy, 1, 1)
      }
      ox += g[0]!.length + 1
    }
  }
  beginRects(ctx, outline)
  for (const [dx, dy] of OUTLINE_NUDGES) plot(dx, dy)
  ctx.fill()
  beginRects(ctx, color)
  plot(0, 0)
  ctx.fill()
  return canvas
})

/** A number or short word in the in-world font, with the usual dark outline unless told otherwise. Packed: draw it with `blitPacked`. */
export const textSprite = (text: string, color: string, outline = '#181010') => outlinedText(color, outline, text)
