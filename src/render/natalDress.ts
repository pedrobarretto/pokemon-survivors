import { drawable } from '../engine/pixelart'

/**
 * Natal 2026's winter on the lobby's places (the Kecleon plaza, the Dojo, the
 * Estádio): each PNG has a snowy twin on the same canvas and the same feet
 * (PixelLab edits of the originals: snow on the roofs, a string of lights), so
 * a place draws the twin where it drew the plain one and nothing else moves.
 * `winterLook.on` is set by the shell from the Brasília day (`dressMeadow` in
 * `ui/natalLobby.ts`); off, no twin is ever asked for.
 */
export const winterLook = { on: false }

const twins = new Map<string, HTMLImageElement>()

/**
 * The snowy twin at `url` while the winter is on: asked for on first use,
 * null until it's in (the plain art shows meanwhile) and outside the winter.
 */
export const snowyArt = (url: string): HTMLImageElement | null => {
  if (!winterLook.on) return null
  let img = twins.get(url)
  if (!img) {
    img = new Image()
    img.src = url
    twins.set(url, img)
  }
  return drawable(img) ? img : null
}
