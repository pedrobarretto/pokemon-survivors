import { stageName } from '../arena/gemShop'
import { lineOf, SKINS, type SkinId } from '../data/skinCatalog'
import { context2d } from '../engine/pixelart'
import { LOCALES, locale, t } from '../i18n'
import { drawPokemon, fitSprites, skinSprites } from '../render/sprites'

/* A skin's card as the Boutique's pages show it: its stages walking side by side, and what it dresses. */

/** The cards' preview: px, upscaled by CSS. */
export const SKIN_CARD = { w: 120, h: 56 } as const

/** What a skin dresses, as the card says it: its stages' names. */
export const coversText = (id: SkinId) => {
  const names = SKINS[id].dexes.map((dex) => stageName(lineOf(id), dex))
  return t().gems.skinShop.covers(new Intl.ListFormat(LOCALES[locale()].tag, { type: 'conjunction' }).format(names))
}

/** Whether any of `canvas` is inside the window: a card scrolled off neither draws nor loads its sheets. */
const inWindow = (canvas: HTMLCanvasElement) => {
  const r = canvas.getBoundingClientRect()
  return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth
}

/** Draws a card's skin walking on each stage it covers, side by side, each shrunk to its cell. */
export const drawSkinCard = (canvas: HTMLCanvasElement, id: SkinId, seconds: number, shiny: boolean) => {
  if (!canvas.isConnected || !inWindow(canvas)) return
  const ctx = context2d(canvas)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const dexes = SKINS[id].dexes
  const cell = SKIN_CARD.w / dexes.length
  dexes.forEach((dex, i) => {
    const s = skinSprites(id, dex, shiny)
    if (!s) return
    const fit = fitSprites(s, Math.min(cell - 4, (s.bodyW * (SKIN_CARD.h - 10)) / s.bodyH))
    drawPokemon(ctx, fit, 'Walk', 0, seconds + i * 0.21, Math.round(cell * (i + 0.5)), SKIN_CARD.h - 5)
  })
}
