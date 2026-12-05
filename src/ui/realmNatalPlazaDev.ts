import { CHALET_LOT } from '../data/chaletRoom'
import { REALM_ROOMS } from '../data/realmMap'
import { context2d } from '../engine/pixelart'
import { chaletOutsidePieces, drawChaletOutsideGround } from '../render/chaletOutside'
import { detail } from '../render/quality'
import { drawTownGround, townPieces } from '../render/realmArt'
import { drawNatalGround, drawNatalOverhead, natalPieces, winterSolids } from '../render/realmNatal'
import { realmWinter } from '../render/realmNatalArt'
import { drawVillageGround, plazaLights, villagePieces } from '../render/realmNatalPlaza'
import { VILLAGE_SOLIDS } from '../render/realmNatalPlazaLayout'
import { natalFrame, realmNatalDev } from './realmNatal'

/**
 * Dev only (`ps.natalVila`): Natal's Christmas village on the Poké Realm's
 * plaza, seen whole. `ps.natalVila()` prints what it holds (pieces, solids,
 * lights, and how long a frame of the whole plaza takes to draw, and the
 * village's share of it, full and lean);
 * `ps.natalVila('view')` opens the whole plaza over the page, as the town
 * draws it today (`ps.natal('2026-12-14')` first, or `ps.realmNatal('winter',
 * true)`): `n` the night, `e` the Festa de Natal, `0` to `5` the community
 * tree's stage, `l` a lean frame, `g` what blocks walking and the lights'
 * reach, `+`/`-` the zoom, Esc closes. `('view', { scale: 2, time: 3 })` pins
 * the zoom and the clock (a still, for captures).
 */

const ROOM = REALM_ROOMS.plaza

/** Draws the whole plaza on `ctx` at `time`, as the Realm's screen would with the camera at its top left. */
const drawPlaza = (ctx: CanvasRenderingContext2D, time: number) => {
  drawTownGround(ctx, 'plaza', 0, 0, ROOM.w, ROOM.h, time)
  drawNatalGround(ctx, 'plaza', 0, 0, time)
  if (realmWinter.on) drawChaletOutsideGround(ctx, 0, 0, time)
  const pieces = [...townPieces('plaza'), ...(realmWinter.on ? chaletOutsidePieces() : []), ...natalPieces('plaza')].map((p) => ({ y: p.y, draw: () => p.draw(ctx, 0, 0, time) }))
  pieces.sort((a, b) => a.y - b.y)
  for (const p of pieces) p.draw()
  drawNatalOverhead(ctx, 'plaza', 0, 0, ROOM.w, ROOM.h, time)
}

/** How long (ms) a frame of the whole plaza takes to draw, averaged over `frames`, with the detail the frame has now. */
const timeFrame = (frames = 60) => {
  const canvas = document.createElement('canvas')
  canvas.width = ROOM.w
  canvas.height = ROOM.h
  const ctx = context2d(canvas)
  const from = performance.now()
  for (let i = 0; i < frames; i++) drawPlaza(ctx, i / 30)
  return Math.round(((performance.now() - from) / frames) * 100) / 100
}

/** How long (ms) the village alone takes in a frame of the whole plaza (its layer under everyone and every piece of it, none culled). */
const timeVillage = (frames = 60) => {
  const canvas = document.createElement('canvas')
  canvas.width = ROOM.w
  canvas.height = ROOM.h
  const ctx = context2d(canvas)
  const from = performance.now()
  for (let i = 0; i < frames; i++) {
    drawVillageGround(ctx, 0, 0, i / 30, ROOM.w, ROOM.h)
    for (const p of villagePieces()) p.draw(ctx, 0, 0, i / 30)
  }
  return Math.round(((performance.now() - from) / frames) * 100) / 100
}

export const villageDev = (what?: 'view', opts: { scale?: number; time?: number } = {}) => {
  natalFrame('plaza', null, null, opts.time ?? 0)
  if (what !== 'view') {
    const lean = detail.lean
    const timed = (isLean: boolean) => {
      detail.lean = isLean
      return { plaza: timeFrame(), village: timeVillage() }
    }
    const frameMs = { full: timed(false), lean: timed(true) }
    detail.lean = lean
    return { winter: realmWinter.on, night: realmWinter.night, eve: realmWinter.eve, pieces: villagePieces().length, solids: VILLAGE_SOLIDS.length, lights: plazaLights().length, frameMs }
  }
  document.getElementById('natal-vila-dev')?.remove()
  const canvas = document.createElement('canvas')
  canvas.id = 'natal-vila-dev'
  canvas.width = ROOM.w
  canvas.height = ROOM.h
  let scale = opts.scale ?? Math.max(1, Math.floor(Math.min(innerWidth / ROOM.w, innerHeight / ROOM.h)))
  const size = () => Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: `${ROOM.w * scale}px`, height: `${ROOM.h * scale}px`, zIndex: '9999', imageRendering: 'pixelated', background: '#000' })
  size()
  document.body.append(canvas)
  const ctx = context2d(canvas)
  let geometry = false
  let live = true
  const held = { night: realmWinter.night, eve: realmWinter.eve }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      live = false
      canvas.remove()
      removeEventListener('keydown', keys, true)
    }
    if (e.key === 'n') realmNatalDev('night', (held.night = !held.night))
    if (e.key === 'e') realmNatalDev('eve', (held.eve = !held.eve))
    if (e.key >= '0' && e.key <= '5') realmNatalDev('stage', Number(e.key))
    if (e.key === 'l') detail.lean = !detail.lean
    if (e.key === 'g') geometry = !geometry
    if (e.key === '+' || e.key === '=') scale++
    if (e.key === '-') scale = Math.max(1, scale - 1)
    size()
    e.stopPropagation()
  }
  addEventListener('keydown', keys, true)
  const started = performance.now()
  const frame = () => {
    if (!live) return
    const time = opts.time ?? (performance.now() - started) / 1000
    natalFrame('plaza', null, null, time)
    drawPlaza(ctx, time)
    if (geometry) {
      ctx.lineWidth = 1
      const stroke = (s: (typeof ROOM.solid)[number]) => {
        ctx.beginPath()
        if (s.kind === 'rect') ctx.rect(s.x + 0.5, s.y + 0.5, s.w, s.h)
        else ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(255,0,80,0.9)'
      for (const s of [...ROOM.solid, ...CHALET_LOT.solids]) stroke(s)
      ctx.strokeStyle = 'rgba(255,0,255,1)'
      for (const s of winterSolids('plaza')) stroke(s)
      ctx.strokeStyle = 'rgba(0,200,255,0.9)'
      for (const d of ROOM.doors) ctx.strokeRect(d.at.x + 0.5, d.at.y + 0.5, d.at.w, d.at.h)
      ctx.strokeStyle = 'rgba(255,220,0,0.9)'
      for (const s of ROOM.spots) stroke({ kind: 'oval', x: s.at.x, y: s.at.y, rx: s.reach, ry: s.reach })
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      for (const l of plazaLights()) stroke({ kind: 'oval', x: l.x, y: l.y, rx: l.r, ry: l.r })
    }
    requestAnimationFrame(frame)
  }
  frame()
  return canvas
}
