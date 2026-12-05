import { stageGifts } from '../account'
import { stageWardrobe } from '../gems'
import { effectIn } from '../data/arenaEffects'
import { XMAS_LOOKS, XMAS_STYLES, xmasOrigin, type XmasStyle } from '../data/christmasLooks'
import type { StyleRef } from '../game/gifts'
import { cosmeticPrice, isCosmeticId, slotOf, type CosmeticId, type Look } from '../data/cosmetics'
import { LOOK_BUNDLES } from '../data/lookBundles'
import { rarityOf } from '../arena/gemShop'
import { context2d, createCanvas } from '../engine/pixelart'
import { BURST_LIFE, createFxPreview } from '../render/arenaFx'
import { drawPokemon, loadSpecies } from '../render/sprites'
import { equipStyle, grantStyle } from '../game/style'
import { updateSave } from './save'

/**
 * Dev: Natal 2026's looks (`data/christmasLooks.ts`), `ps.xmas(…)`:
 *
 * - `ps.xmas()` prints the collection: every piece's kind, rarity and price or where it comes from, and the pack.
 * - `ps.xmas('strip', id, { dex, frames, scale })` resolves a PNG data URL of a trail's, a spawn, KO or goal effect's
 *   or an emote's frames side by side on a Pokémon (what a PR shows; `dex` 25 by default).
 * - `ps.xmas('gift', id)` puts a piece in the lobby's gift box as its present would (`cosmetic` or `style`).
 * - `ps.xmas('wardrobe', ids?)` fakes the gems (`ps.gems('fake')`) with a wardrobe of exactly those looks (none without
 *   them): the collection as a new account sees it, every present still to earn.
 * - `ps.xmas('styles')` owns the collection's Trainer Card styles and wears the Christmas frame, sky and
 *   wallpaper (`'blizzard'`: the Blizzard frame; `'nightmare'`: the Blizzard frame over the hunt's second lap's sky); `ps.card()` then shows the card.
 *
 * With `ps.natal('2026-12-20')`, `ps.gems('fake', 1250)` and `ps.gems('shop')` the Boutique shows the collection.
 */

type StripOptions = { dex?: number; frames?: number; scale?: number }

/** One frame's size: room for a chimney, a firework and a blizzard's width. */
const CELL = { w: 132, h: 124 } as const

/** A look's effect `id` in `frames` frames side by side on species `dex`, as a PNG data URL. */
const strip = async (id: CosmeticId, { dex = 25, frames = 10, scale = 3 }: StripOptions) => {
  const slot = slotOf(id)
  const s = await loadSpecies(dex)
  const fx = createFxPreview()
  const look: Look = slot === 'skin' ? {} : { [slot]: id }
  const cell = createCanvas(CELL.w, CELL.h)
  const out = createCanvas(CELL.w * scale * frames, CELL.h * scale)
  const octx = context2d(out)
  octx.imageSmoothingEnabled = false
  const burst = effectIn('spawn', id) ?? effectIn('ko', id) ?? effectIn('goal', id)
  const emote = slot === 'emote'
  // An emote's sheet loads on its first ask: wait for it (a species without one plays the flourish alone).
  for (let i = 0; emote && i < 40 && !fx.emote(look, dex, 0); i++) await new Promise((done) => setTimeout(done, 50))
  const seconds = burst ? BURST_LIFE[burst.burst] * 0.97 : emote ? 2 : 1.4
  const walks = slot === 'trail'
  const [gx, gy] = [CELL.w / 2, CELL.h - 22]
  let t = 0
  let x = 0
  let shot = 0
  const step = 1 / 60
  // A trail's walker is already a second into its walk as the strip starts, so its trail is behind it.
  for (let i = 0; walks && i < 70; i++, t += step, x += 60 * step) fx.step(look, dex, x, 0, true, false, t)
  if (burst) fx.burst(id, x, 0)
  for (let f = 0; f < frames; f++) {
    const until = t + seconds / frames
    for (; t < until; t += step) {
      if (walks) x += 60 * step
      fx.step(look, dex, x, 0, walks, emote, t)
    }
    const ctx = context2d(cell)
    ctx.fillStyle = f % 2 === 0 ? '#4a8a4c' : '#468448'
    ctx.fillRect(0, 0, CELL.w, CELL.h)
    ctx.save()
    ctx.translate(gx - Math.round(x), gy)
    fx.drawGround(ctx, look, Math.round(x), 0, emote ? t : null)
    const playing = emote ? fx.emote(look, dex, t) : null
    if (playing) drawPokemon(ctx, s, 'Idle', 0, playing.seconds, Math.round(x), 0, { sheet: playing.sheet, loop: playing.loop })
    else drawPokemon(ctx, s, walks ? 'Walk' : 'Idle', walks ? 2 : 0, t, Math.round(x), 0)
    fx.drawAir(ctx, t)
    ctx.restore()
    octx.drawImage(cell, shot++ * CELL.w * scale, 0, CELL.w * scale, CELL.h * scale)
  }
  fx.dispose()
  return out.toDataURL()
}

/** A style of the collection as a gift carries it (each slot with its own id, for the type checker). */
const refOf = (s: XmasStyle): StyleRef => (s.slot === 'frame' ? { slot: s.slot, id: s.id } : s.slot === 'background' ? { slot: s.slot, id: s.id } : { slot: s.slot, id: s.id })

/** The collection as a table: what every front that gives or sells a piece reads its ids from. */
const table = () => ({
  looks: XMAS_LOOKS.map((id) => ({ id, kind: slotOf(id), rarity: rarityOf(id), price: cosmeticPrice(id), origin: xmasOrigin(id) ?? 'shop' })),
  styles: XMAS_STYLES.map((s) => ({ id: s.id, kind: s.slot, origin: s.origin, from: s.from })),
  bundles: LOOK_BUNDLES,
  usage: "ps.xmas('strip', id, { dex, frames, scale }) · ('gift', id) · ('wardrobe', ids?) · ('styles' | 'styles', 'blizzard' | 'nightmare')",
})

export const devXmas = async (cmd?: string, arg?: unknown, opts?: unknown) => {
  if (cmd === 'strip') return isCosmeticId(arg) ? strip(arg, (opts ?? {}) as StripOptions) : `ps.xmas('strip', id): one of ${XMAS_LOOKS.join(', ')}`
  if (cmd === 'gift') {
    const style = XMAS_STYLES.find((s) => s.id === arg || `${s.slot}:${s.id}` === arg)
    if (isCosmeticId(arg)) return stageGifts([{ id: `dev-xmas-${arg}-${Date.now()}`, content: { kind: 'cosmetic', id: arg }, reason: null }])
    if (style) return stageGifts([{ id: `dev-xmas-${style.slot}-${style.id}-${Date.now()}`, content: { kind: 'style', style: refOf(style) }, reason: null }])
    return `ps.xmas('gift', id): a look (${XMAS_LOOKS.join(', ')}) or a style (${XMAS_STYLES.map((s) => `${s.slot}:${s.id}`).join(', ')})`
  }
  if (cmd === 'wardrobe') {
    const ids = Array.isArray(arg) ? arg.filter(isCosmeticId) : []
    stageWardrobe(ids)
    return ids
  }
  if (cmd === 'styles') {
    updateSave((save) => {
      let style = save.style
      const hunt = arg === 'blizzard' || arg === 'nightmare'
      style = grantStyle(grantStyle(grantStyle(grantStyle(grantStyle(style, 'frame', 'christmas'), 'frame', 'blizzard'), 'background', 'christmasSnow'), 'background', 'blizzardNight'), 'wallpaper', 'christmas')
      style = equipStyle(equipStyle(equipStyle(style, 'frame', hunt ? 'blizzard' : 'christmas'), 'background', arg === 'nightmare' ? 'blizzardNight' : arg === 'blizzard' ? 'snow' : 'christmasSnow'), 'wallpaper', 'christmas')
      return { ...save, style }
    })
    return 'ps.card() shows the card; the Caixa do PC (ps.pc()) the wallpaper'
  }
  return table()
}
