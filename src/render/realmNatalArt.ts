import { assetUrl } from '../assets'
import { artImages, canvasCache, context2d, createCanvas, readPixels } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import type { TreeStage } from './natalMeadow'
import type { TownArt } from './realmLayout'

/**
 * Natal 2026's winter on the Poké Realm's town art (`render/realmArt.ts`
 * asks here what each piece shows): while the winter is up, a piece draws its
 * snowy twin in its own place. Three kinds of twin, none of which moves a
 * piece's feet:
 *
 * - `locked`: a PixelLab edit of the piece's own PNG (snow on the roof, a
 *   string of lights), on the same canvas with room added round it (`PAD`), so
 *   every pixel of the building stays where it was;
 * - a piece of the game's own that stands on its feet (the snow biome's pines
 *   for the meadow's trees, a little Christmas tree for the potted plants);
 * - `capped`: the piece's own art with snow lying along its top, made here.
 *
 * `realmWinter` is the town's dress for today, set by the screen
 * (`dressRealm` in `render/realmNatal.ts`). Off, nothing here is asked for and
 * the town is what it was.
 */

/**
 * The town's winter today: whether it's up, how deep its snow lies
 * (`snowDepth`), the device's night, the Christmas Night, the community
 * tree's stage, the event day (0 the opening day: how many ornaments hang),
 * a Nevasca blowing, and where the player's own trainer stands (the tree
 * thins when it hides them).
 */
export const realmWinter: { on: boolean; rest: boolean; depth: number; night: boolean; eve: boolean; stage: TreeStage; day: number; blizzard: boolean; me: { x: number; y: number } | null } = {
  on: false,
  rest: false,
  depth: 0,
  night: false,
  eve: false,
  stage: 0,
  day: 0,
  blizzard: false,
  me: null,
}

/** Room a locked twin's canvas has round the original's: on the left, and at least this much on top and on the right. */
const PAD = 8

type Twin = { file: string; locked?: true }

const locked = (file: string): Twin => ({ file, locked: true })

/** Each piece's twin (a path under `public/assets/`, no extension). */
const TWINS: Partial<Record<TownArt, Twin>> = {
  cafe: locked('realm/cafe-snow'),
  gameCorner: locked('realm/game-corner-snow'),
  arcade: locked('realm/arcade-snow'),
  board: locked('realm/board-snow'),
  lighthouse: locked('realm/lighthouse-snow'),
  mine: locked('realm/mine-snow'),
  safariGate: locked('realm/safari-gate-snow'),
  mural: locked('realm/mural-snow'),
  doorCave: locked('realm/door-cave-snow'),
  doorTree: locked('realm/door-tree-snow'),
  doorBush: locked('realm/door-bush-snow'),
  doorSand: locked('realm/door-sand-snow'),
  palm: locked('realm/palm-snow'),
  palm2: locked('realm/palm-2-snow'),
  boat: locked('realm/boat-snow'),
  // The pier's beach in the winter: the parasol folded under snow, a bow on the surfboards, a castle of snow.
  umbrella: locked('realm/umbrella-snow'),
  surfboards: locked('realm/surfboards-snow'),
  sandcastle: locked('realm/sandcastle-snow'),
  // The fountain's basin, frozen over and full of snow: the community tree stands in it (`render/realmNatalTree.ts`).
  fountain: locked('realm/natal/basin'),
  fountain1: locked('realm/natal/basin'),
  fountain2: locked('realm/natal/basin'),
  // The lobby's own, snowed for the Kecleon plaza (`render/natalDress.ts`): same canvas, same feet.
  carpentry: locked('shop/carpentry-snow'),
  bed: locked('shop/prop-bed-snow'),
  bench: locked('shop/prop-bench-snow'),
  benchW: locked('shop/prop-bench-w-snow'),
  lamp: locked('shop/prop-lantern-snow'),
  flowers: locked('shop/prop-flowers-snow'),
  crates: locked('shop/prop-crates-snow'),
  // The snow biome's pines and rocks, each on its own feet.
  tree0: { file: 'scenery/snow-tree-0' },
  tree1: { file: 'scenery/snow-tree-1' },
  tree2: { file: 'scenery/snow-tree-2' },
  bush: { file: 'scenery/snow-bush-0' },
  bush1: { file: 'scenery/snow-bush-2' },
  rock: { file: 'scenery/snow-rock-0' },
  rock1: { file: 'scenery/snow-rock-1' },
  // Indoors, every potted plant is a little Christmas tree.
  plant: { file: 'furniture/xmasTree' },
}

/** Pieces with no twin of their own that wear snow along their top (the portals' frames each wear theirs). */
const CAPPED: ReadonlySet<TownArt> = new Set<TownArt>(['signpost', 'groveSign', 'rocksRound', 'rocksTall', 'rocksWide', 'rocksFlat'])
const capped = (id: TownArt) => CAPPED.has(id) || id.startsWith('portalCoop') || id.startsWith('portalArena')

/** What `render/realmArt.ts` draws a piece from: an image and the box of its painted pixels. */
export type ArtBox = { img: CanvasImageSource & { width: number; height: number }; minX: number; maxY: number; w: number; h: number; minY: number }

const pictures = artImages((file: string) => assetUrl(`${file}.png`))
const twins = canvasCache<TownArt, { of: ArtBox; twin: ArtBox }>()
/** The pieces whose twin has been made, whether it's kept now or was let go of (`canvasCache`). */
const landed = new Set<TownArt>()

/** How many twins are in, for a cache of pieces to know it's stale (0 outside the winter). */
export const winterArtCount = () => (realmWinter.on ? 1 + landed.size : 0)

/** The painted box of a canvas (pixels over a faint alpha). */
const boxOf = (canvas: HTMLCanvasElement) => {
  const { width: w, height: h } = canvas
  const data = readPixels(context2d(canvas), 0, 0, w, h)?.data
  let [minX, minY, maxX, maxY] = [w, h, -1, -1]
  if (!data) return { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1 }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]! <= 40) continue
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }
  return { minX, minY, maxX, maxY }
}

const SNOW = { top: [255, 255, 255], body: [238, 244, 251], shade: [174, 191, 220] } as const

/** Rows added over a capped piece's art for the snow to stand in. */
const CAP_ROOM = 3

/**
 * A piece's own art with snow lying along its top: wherever its outline runs
 * near level for a few px, a cap three to five px thick that swells and thins
 * along it, lit above and shaded where it ends. Null when the art can't be read.
 */
const capArt = (art: ArtBox): HTMLCanvasElement | null => {
  const w = art.img.width
  const h = art.img.height + CAP_ROOM
  const canvas = createCanvas(w, h)
  const ctx = context2d(canvas)
  ctx.drawImage(art.img, 0, CAP_ROOM)
  const image = readPixels(ctx, 0, 0, w, h)
  if (!image) return null
  const px = image.data
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3]! > 40
  const tops = Array.from({ length: w }, (_, x) => {
    for (let y = 0; y < h; y++) if (solid(x, y)) return y
    return -1
  })
  // Snow lies where the outline runs near level for a stretch, never down a steep side or on a spike.
  const level = (a: number, b: number) => a >= 0 && b >= 0 && Math.abs(a - b) <= 2
  const lies = tops.map((top, x) => top >= 0 && [-2, -1, 1, 2].filter((d) => level(top, tops[x + d] ?? -1)).length >= 3)
  const set = (x: number, y: number, c: readonly number[]) => {
    if (y < 0 || y >= h) return
    const i = (y * w + x) * 4
    px[i] = c[0]!
    px[i + 1] = c[1]!
    px[i + 2] = c[2]!
    px[i + 3] = 255
  }
  for (let x = 0; x < w; x++) {
    if (!lies[x]) continue
    const top = tops[x]!
    // Thinner at a cap's ends, swelling in lumps along it.
    const end = !lies[x - 1] || !lies[x + 1] ? 1 : !lies[x - 2] || !lies[x + 2] ? 2 : 3
    const thick = Math.min(end + 1, 2 + Math.round(hash2(x >> 2, 7, 2512) * 2))
    const up = Math.min(2, thick - 1)
    for (let k = -up; k < thick; k++) {
      // Only over the piece's own pixels below its top: the cap never fills a gap under an overhang.
      if (k >= 0 && !solid(x, top + k)) break
      set(x, top + k, k === -up ? SNOW.top : k === thick - 1 ? SNOW.shade : SNOW.body)
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

/**
 * What piece `id` shows while the winter is up, given the art it has (`art`):
 * its twin once that's in, null meanwhile and outside the winter (the piece
 * draws its own art).
 */
export const winterArt = (id: TownArt, art: ArtBox): ArtBox | null => {
  if (!realmWinter.on) return null
  const held = twins.get(id)
  if (held?.of === art) return held.twin
  const twin = TWINS[id]
  let made: ArtBox | null = null
  if (twin) {
    const canvas = pictures.copy(twin.file)
    if (!canvas) return null
    const box = boxOf(canvas)
    if (twin.locked) {
      // The original sits `PAD` px in from the left (a twin as wide has no room round it) and on the canvas's last rows.
      const dx = canvas.width === art.img.width ? 0 : PAD
      const dy = canvas.height - art.img.height
      made = { img: canvas, minX: art.minX + dx, w: art.w, maxY: art.maxY + dy, minY: box.minY, h: art.maxY + dy - box.minY + 1 }
    } else made = { img: canvas, minX: box.minX, w: box.maxX - box.minX + 1, maxY: box.maxY, minY: box.minY, h: box.maxY - box.minY + 1 }
  } else if (capped(id)) {
    const canvas = capArt(art)
    if (canvas) made = { img: canvas, minX: art.minX, w: art.w, maxY: art.maxY + CAP_ROOM, minY: art.minY + CAP_ROOM - 2, h: art.h + 2 }
  }
  if (!made) return null
  twins.set(id, { of: art, twin: made })
  landed.add(id)
  return made
}

/** Starts the twins loading, so they're in by the time the town shows. */
export const loadWinterTwins = () => {
  for (const twin of Object.values(TWINS)) pictures.get(twin.file)
}
