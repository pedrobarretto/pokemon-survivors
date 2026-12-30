import { assetUrl } from '../assets'
import type { Point, Shape, TownRoomId } from '../data/realmMap'
import { NATAL_TREE } from '../data/realmNatal'
import { artImages, drawable } from '../engine/pixelart'
import type { NatalRoom } from './realmNatalLayout'
import { SNOM } from './realmNatalGroveLayout'

/**
 * What is left of Natal 2026 in the Poké Realm once its decoration is down
 * (`isLeftoverDay` in `data/natalDecor.ts`, through the grace): no snow, no
 * night lights, no village, just a few pieces round what goes on until then.
 * A little Christmas tree with its presents by the fountain (the community
 * goal's sheet still opens there), Delibird's sleigh in its place and a pair
 * of poinsettias at the chalet's door, with Snom still hiding on the trail.
 * The relay counts a visit to the tree, the sleigh and Snom by where a trainer
 * stands (`data/realmNatal.ts`, their Estampas last the grace too), so each
 * of them stays where it looks. Plain data drawn by `render/realmNatal.ts`;
 * held to the rooms' geometry by `realmNatalRest.test.ts`.
 */

const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })
const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })

const REST_ART = {
  tree: 'realm/natal/rooms/cafe-tree',
  gifts: 'furniture/xmasGifts',
  poinsettia: 'realm/chalet/poinsettia',
} as const satisfies Record<string, string>

export type RestArt = keyof typeof REST_ART

/** A piece standing with its art's bottom middle at (x, y), world px. */
export type RestPiece = { art: RestArt; x: number; y: number }

const TREE = { art: 'tree', x: 374, y: 330 } as const satisfies RestPiece

type RestRoom = Pick<NatalRoom, 'props' | 'figures' | 'solids'> & { pieces: readonly RestPiece[] }

const BARE: RestRoom = { props: [], figures: [], solids: [], pieces: [] }

/** The rooms with something left standing; every other one is as in the rest of the year. */
const ROOMS: Partial<Record<TownRoomId, RestRoom>> = {
  plaza: {
    props: [{ pic: 'team', x: 548, y: 182 }],
    figures: [],
    pieces: [TREE, { art: 'gifts', x: 396, y: 333 }, { art: 'poinsettia', x: 178, y: 130 }, { art: 'poinsettia', x: 230, y: 130 }],
    solids: [rect(534, 170, 82, 12), oval(TREE.x, TREE.y - 4, 13, 5), oval(396, 329, 11, 5), oval(178, 126, 10, 5), oval(230, 126, 10, 5)],
  },
  trail: { ...BARE, figures: [SNOM], solids: [oval(SNOM.x, SNOM.y - 2, 5, 3)] },
}

export const restOf = (room: TownRoomId): RestRoom => ROOMS[room] ?? BARE

/** Where the tree spot's label floats while only the leftovers stand: over the little tree, a step east of the spot. */
export const REST_TREE_LABEL: Point = { x: (NATAL_TREE.spot.at.x + TREE.x) / 2 + 8, y: TREE.y - 68 }

const art = artImages((id: RestArt) => assetUrl(`${REST_ART[id]}.png`))

export const loadRestArt = () => {
  for (const id of Object.keys(REST_ART) as RestArt[]) art.get(id)
}

export const drawRestPiece = (ctx: CanvasRenderingContext2D, p: RestPiece, camX: number, camY: number) => {
  const img = art.get(p.art)
  if (img && drawable(img)) ctx.drawImage(img, Math.round(p.x - camX) - (img.width >> 1), Math.round(p.y - camY) - img.height)
}
