import { chaletBlock, openChaletBox, type ChaletOpening } from '../chalet'
import { GOLDEN_BOX, chaletPrize, type ChaletBoxId, type ChaletPrize } from '../data/chaletGifts'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { chaletWords } from '../i18n/natal/chalet'
import { presentColors, presentSprite } from '../render/chaletPresents'
import { detail } from '../render/quality'
import { prizeView } from './chaletPrize'
import { h, later } from './dom'
import { menu, type Screen } from './screens'
import './chalet.css'

/**
 * Opening a present of the Chalé do Delibird: the box up close, "open this
 * one?" (the day's choice is for good), then the scene: it shakes while the
 * API answers, the paper tears off in scraps, and what was inside jumps out
 * with its name. Drawn on a small canvas of its own (art px, upscaled whole
 * by CSS), over the room or the window.
 */

/** The scene's canvas (art px) and how many times bigger the box is drawn than in the room. */
const ART = { w: 144, h: 128 } as const
const ZOOM = 3
/** Where the box stands (its feet) and where the prize ends its jump. */
const FLOOR = { x: ART.w / 2, y: 96 }
const PRIZE_Y = 60

/** How long the box shakes at least before it tears (s), how long the tearing takes and the prize's jump. */
const SHAKE = 1.1
const TEAR = 0.45
const JUMP = 0.7

type Phase = { kind: 'ask' } | { kind: 'shake'; from: number; result: ChaletOpening | null } | { kind: 'tear'; from: number; prize: ChaletPrize } | { kind: 'show'; from: number; prize: ChaletPrize } | { kind: 'failed' }

type Scrap = { x: number; y: number; vx: number; vy: number; color: string; size: number; spin: number }

export const openChaletGift = (root: HTMLElement, input: Input, opts: { box: ChaletBoxId; close: () => void; opened?: (box: ChaletBoxId) => void }): Screen => {
  const w = chaletWords()
  const { box } = opts
  const golden = box === GOLDEN_BOX
  const canvas = h('canvas', { class: 'chalet-open-art', width: ART.w, height: ART.h, 'aria-hidden': 'true' })
  const ctx = context2d(canvas)
  const title = h('div', { class: 'dialog-title chalet-open-title' }, golden ? w.open.golden : w.open.title)
  const note = h('p', { class: 'chalet-open-note' }, golden ? w.open.goldenNote : w.open.note)
  const buttons = h('div', { class: 'buttons chalet-open-buttons' })
  const el = h('div', { class: 'screen dim chalet-open' }, h('div', { class: `dialog box pop chalet-open-sheet${golden ? ' golden' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title.textContent ?? '' }, title, canvas, note, buttons))

  let phase: Phase = { kind: 'ask' }
  let clock = 0
  let last = performance.now()
  let raf = 0
  let nav: { off: () => void } | null = null
  let closed = false
  let scraps: Scrap[] = []
  let icon: HTMLImageElement | null = null
  /** A prize with a drawing of its own (a piece of furniture, a plush): asked for as the box starts to shake, drawn once it's in. */
  let art: HTMLCanvasElement | null = null
  let artAsked = false

  const leave = () => {
    if (closed) return
    dispose()
    later(opts.close)
  }

  /** The buttons for what's on show now (none while the box shakes and tears). */
  const setButtons = (items: { label: string; run: () => void; confirm?: boolean }[]) => {
    nav?.off()
    const els = items.map((b) => h('button', { class: b.confirm ? 'btn confirm' : 'btn', type: 'button' }, b.label))
    buttons.replaceChildren(...els)
    nav = els.length ? menu(input, els, (i) => (playSfx('select'), items[i]!.run()), { horizontal: true }) : null
  }

  const start = () => {
    phase = { kind: 'shake', from: clock, result: null }
    title.textContent = w.open.opening
    note.textContent = ''
    setButtons([])
    // The box's prize is the same for everyone, so its drawing can be on its way while the API answers.
    const ahead = prizeView(chaletPrize(box)).art
    if (ahead && !artAsked) {
      artAsked = true
      void ahead().then((canvas) => void (art = canvas))
    }
    const mine = phase
    void openChaletBox(box).then((result) => {
      if (!closed) mine.result = result
    })
  }

  const fail = (error: Exclude<ChaletOpening, { ok: true }>['error']) => {
    phase = { kind: 'failed' }
    const b = w.block
    title.textContent = golden ? w.spots.golden : w.spots.open
    note.textContent = error === 'offline' ? b.offline : error === 'closed' ? b.closed : error === 'locked' ? w.spots.goldenLocked : error === 'opened' ? w.spots.opened : w.spots.tomorrow
    setButtons([{ label: w.open.back, run: leave }])
  }

  /** The paper comes off: a scrap for every few pixels of the box, thrown outward. */
  const tear = (prize: ChaletPrize) => {
    phase = { kind: 'tear', from: clock, prize }
    playSfx('giftOpen')
    const sprite = presentSprite(box)
    const colors = presentColors(box)
    const left = FLOOR.x - (sprite.width * ZOOM) / 2
    const top = FLOOR.y - sprite.height * ZOOM
    scraps = []
    const stride = detail.lean ? 4 : 2
    for (let y = 0; y < sprite.height; y += stride) {
      for (let x = 0; x < sprite.width; x += stride) {
        const k = scraps.length
        const dx = x - sprite.width / 2
        scraps.push({
          x: left + x * ZOOM,
          y: top + y * ZOOM,
          vx: dx * 9 + (hash2(k, 1, 13) - 0.5) * 90,
          vy: -60 - hash2(k, 2, 13) * 150,
          color: colors[Math.floor(hash2(k, 3, 13) * colors.length)]!,
          size: 2 + Math.floor(hash2(k, 4, 13) * 3),
          spin: hash2(k, 5, 13) * 6,
        })
      }
    }
    const view = prizeView(prize)
    // A prize with its own drawing shows that alone (nothing until it lands, rather than a stand-in that flickers away).
    if (!view.art) {
      icon = new Image()
      icon.src = view.src
    }
    opts.opened?.(box)
  }

  const show = (prize: ChaletPrize) => {
    phase = { kind: 'show', from: clock, prize }
    const view = prizeView(prize)
    title.textContent = w.open.got
    note.replaceChildren(h('b', { class: 'chalet-open-prize' }, view.name), h('small', {}, view.note))
    setButtons([{ label: w.open.ok, run: leave, confirm: true }])
  }

  /** The prize's picture, as big as whole pixels allow in its place. */
  const drawIcon = (x: number, y: number, squash: number) => {
    const img = art ?? (icon && icon.complete && icon.naturalWidth > 0 ? icon : null)
    if (!img) return
    const [nw, nh] = img instanceof HTMLCanvasElement ? [img.width, img.height] : [img.naturalWidth, img.naturalHeight]
    // A piece of furniture is drawn at the base's own size, small beside the icons: it gets a little more room to grow whole.
    const scale = Math.max(1, Math.min(4, Math.floor((img instanceof HTMLCanvasElement ? 68 : 44) / Math.max(nw, nh))))
    const iw = nw * scale
    const ih = Math.round(nh * scale * squash)
    ctx.drawImage(img, Math.round(x - iw / 2), Math.round(y - ih / 2), iw, ih)
  }

  const draw = (dt: number) => {
    ctx.imageSmoothingEnabled = false
    // The stage: the chalet's dusk, warm where the box stands, its boards underfoot.
    const dusk = ctx.createRadialGradient(FLOOR.x, PRIZE_Y + 8, 6, FLOOR.x, PRIZE_Y + 8, 104)
    dusk.addColorStop(0, golden ? '#8a5c1c' : '#7a3c30')
    dusk.addColorStop(0.55, golden ? '#4a2c1a' : '#3a2030')
    dusk.addColorStop(1, '#1a1226')
    ctx.fillStyle = dusk
    ctx.fillRect(0, 0, ART.w, ART.h)
    ctx.fillStyle = 'rgba(20,10,8,0.35)'
    ctx.fillRect(0, FLOOR.y + 8, ART.w, ART.h - FLOOR.y - 8)
    ctx.fillStyle = 'rgba(255,200,130,0.10)'
    for (let y = FLOOR.y + 8; y < ART.h; y += 8) ctx.fillRect(0, y, ART.w, 1)
    ctx.fillStyle = golden ? 'rgba(255,220,120,0.30)' : 'rgba(255,190,110,0.24)'
    ctx.beginPath()
    ctx.ellipse(FLOOR.x, FLOOR.y + 2, 46, 9, 0, 0, Math.PI * 2)
    ctx.fill()
    const p = phase
    if (p.kind === 'ask' || p.kind === 'shake' || p.kind === 'failed') {
      const sprite = presentSprite(box)
      const age = p.kind === 'shake' ? clock - p.from : 0
      // Shaking: harder and harder, with a hop now and then.
      const power = p.kind === 'shake' ? Math.min(1, 0.25 + age / SHAKE) : 0
      const dx = p.kind === 'shake' ? Math.round(Math.sin(age * 38) * 3 * power) : 0
      const hop = p.kind === 'shake' ? Math.abs(Math.sin(age * 9)) * 5 * power : Math.abs(Math.sin(clock * 2.2)) * 2
      const sw = sprite.width * ZOOM
      const sh = sprite.height * ZOOM
      ctx.drawImage(sprite, Math.round(FLOOR.x - sw / 2 + dx), Math.round(FLOOR.y - sh - hop), sw, sh)
      if (p.kind === 'shake' && !detail.lean) {
        // Light leaking out as it's about to burst.
        ctx.fillStyle = '#fff6c0'
        for (let i = 0; i < 6; i++) {
          const life = (age * 1.6 + i / 6) % 1
          const a = (i / 6) * Math.PI * 2 + age
          ctx.globalAlpha = (1 - life) * power
          ctx.fillRect(Math.round(FLOOR.x + Math.cos(a) * (14 + life * 30)), Math.round(FLOOR.y - sh / 2 + Math.sin(a) * (10 + life * 24)), 2, 2)
        }
        ctx.globalAlpha = 1
      }
      if (p.kind === 'shake' && p.result && age >= SHAKE) {
        if (p.result.ok) tear(p.result.prize)
        else fail(p.result.error)
      }
      return
    }
    const age = clock - p.from
    // Rays turning behind the prize.
    const glow = p.kind === 'tear' ? Math.min(1, age / TEAR) : 1
    ctx.save()
    ctx.translate(FLOOR.x, PRIZE_Y)
    ctx.rotate(clock * 0.5)
    ctx.fillStyle = golden ? 'rgba(255,224,120,0.34)' : 'rgba(255,236,170,0.26)'
    for (let i = 0; i < 10; i++) {
      ctx.rotate((Math.PI * 2) / 10)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-7, -70 * glow)
      ctx.lineTo(7, -70 * glow)
      ctx.fill()
    }
    ctx.restore()
    if (p.kind === 'tear') {
      // A white flash as the paper goes.
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.8 - age * 3)})`
      ctx.fillRect(0, 0, ART.w, ART.h)
    }
    // The torn box stays on the floor, the prize jumps out of it and settles above.
    const torn = presentSprite(box, true)
    ctx.drawImage(torn, Math.round(FLOOR.x - (torn.width * ZOOM) / 2), FLOOR.y - torn.height * ZOOM, torn.width * ZOOM, torn.height * ZOOM)
    const jump = p.kind === 'tear' ? 0 : Math.min(1, age / JUMP)
    const rise = p.kind === 'tear' ? age / TEAR : 1
    const arc = Math.sin(jump * Math.PI) * 22 * (1 - jump)
    const y = FLOOR.y - 18 - (FLOOR.y - 18 - PRIZE_Y) * Math.min(1, rise) - arc + (p.kind === 'show' ? Math.sin(clock * 2.4) * 1.5 : 0)
    drawIcon(FLOOR.x, y, p.kind === 'show' && jump < 0.35 ? 1 + (0.35 - jump) * 0.5 : 1)
    for (const s of scraps) {
      s.vy += 380 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (s.y > ART.h + 4) continue
      ctx.fillStyle = s.color
      const flat = Math.abs(Math.sin(clock * 9 + s.spin)) > 0.5
      ctx.fillRect(Math.round(s.x), Math.round(s.y), flat ? s.size : s.size + 1, flat ? s.size : Math.max(1, s.size - 1))
    }
    if (!detail.lean) {
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 8; i++) {
        const life = (clock * 0.9 + i / 8) % 1
        if (life > 0.6) continue
        const x = Math.round(FLOOR.x - 40 + hash2(i, Math.floor(clock * 0.9 + i / 8), 5) * 80)
        const yy = Math.round(PRIZE_Y - 36 + hash2(i, Math.floor(clock * 0.9 + i / 8), 6) * 64)
        const arm = life < 0.3 ? 2 : 1
        ctx.fillRect(x - arm, yy, arm * 2 + 1, 1)
        ctx.fillRect(x, yy - arm, 1, arm * 2 + 1)
      }
    }
    if (p.kind === 'tear' && age >= TEAR) show(p.prize)
  }

  const frame = (now: number) => {
    if (closed) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    clock += dt
    draw(dt)
    raf = requestAnimationFrame(frame)
  }

  const offKeys = input.onKey((key) => {
    if (key !== 'Escape' && key !== 'Backspace') return
    // Mid-opening there's nothing to go back on: the box is being opened.
    if (phase.kind === 'ask' || phase.kind === 'failed' || phase.kind === 'show') (playSfx('select'), leave())
  })

  function dispose() {
    closed = true
    cancelAnimationFrame(raf)
    nav?.off()
    offKeys()
    el.remove()
  }

  root.append(el)
  // What the device knows may already say no (an old tap, a day that turned): say why instead of asking.
  const blocked = chaletBlock(box)
  if (blocked) fail(blocked)
  else setButtons([{ label: w.open.confirm, run: start, confirm: true }, { label: w.open.back, run: leave }])
  raf = requestAnimationFrame(frame)
  return { el, dispose }
}
