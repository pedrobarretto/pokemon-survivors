import { chaletBlock, chaletNow, chaletStanding, chaletStep, fetchChalet, onChalet } from '../chalet'
import { CHALET_BOXES, GOLDEN_BOX, chaletPrize, isChaletBox, type ChaletBoxId } from '../data/chaletGifts'
import { CHALET_ROOM } from '../data/chaletRoom'
import { CHRISTMAS } from '../data/christmas'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { formatDay, t } from '../i18n'
import { chaletWords } from '../i18n/natal/chalet'
import { presentIconUrl } from '../natalIcons'
import { chaletView } from '../realm/chaletView'
import { chaletOpenedFx, chaletPieces, drawChaletGround, drawChaletOverhead } from '../render/chaletArt'
import { openChaletGift } from './chaletOpen'
import { prizeView } from './chaletPrize'
import { h, later } from './dom'
import { hint, menu, type Screen } from './screens'
import { toast } from './toasts'
import './chalet.css'

/**
 * The Chalé do Delibird seen through its window, from the lobby: the room as
 * it is inside (the same painter as the Realm's room), still and with nobody
 * walking. A guest peeks (`guest`): the presents in sight and the invitation
 * to create the account that opens the first one. An account that can't walk
 * in (no relay in this build, or every city full) opens its presents right
 * here (`account`): a tap on a box opens its scene, the API deciding as ever.
 */

/** The part of the room the window shows (room px): the hearth, the tree and every present. */
const VIEW = { x: 16, y: 40, w: 288, h: 248 } as const
/** How near (room px) a tap must land to a box to pick it. */
const TAP = 16

export type ChaletWindowMode = 'guest' | 'account'

export const openChaletWindow = (
  root: HTMLElement,
  input: Input,
  opts: { mode: ChaletWindowMode; close: () => void; signIn?: () => void; enter?: () => void; note?: string },
): Screen => {
  const w = chaletWords()
  const guest = opts.mode === 'guest'
  if (guest) chaletStep('window')
  else void fetchChalet()
  const canvas = h('canvas', { class: 'chalet-window-art', width: VIEW.w, height: VIEW.h, role: 'img', 'aria-label': w.window.canvas })
  const ctx = context2d(canvas)
  const progress = h('p', { class: 'chalet-window-progress' })
  const x = h('button', { class: 'natal-close', type: 'button', 'aria-label': w.window.back, title: w.window.back }, '×')
  const actions: { label: string; run: () => void; confirm?: boolean }[] = [
    ...(guest && opts.signIn ? [{ label: w.window.create, run: opts.signIn, confirm: true }] : []),
    ...(!guest && opts.enter ? [{ label: w.window.enter, run: () => (dispose(), later(opts.enter!)), confirm: true }] : []),
    { label: w.window.back, run: () => leave() },
  ]
  const buttons = actions.map((a) => h('button', { class: a.confirm ? 'btn confirm' : 'btn', type: 'button' }, a.label))
  const el = h(
    'div',
    { class: 'screen dim chalet-window' },
    h(
      'div',
      { class: 'dialog box pop chalet-window-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': w.window.title },
      x,
      h(
        'div',
        { class: 'chalet-window-body' },
        h('div', { class: 'chalet-window-frame' }, canvas, h('span', { class: 'chalet-window-peek' }, guest ? w.window.peek : w.window.tap)),
        h(
          'div',
          { class: 'chalet-window-words' },
          h('div', { class: 'dialog-title' }, w.window.title),
          opts.note ? h('p', { class: 'chalet-window-note' }, opts.note) : null,
          h('p', { class: 'chalet-window-lead' }, w.window.lead),
          guest ? h('p', { class: 'chalet-window-invite' }, h('img', { src: presentIconUrl(), alt: '' }), w.window.invite) : progress,
          h('div', { class: 'buttons' }, ...buttons),
        ),
      ),
      hint(t().account.hintKeys, t().account.hintTouch),
    ),
  )

  let closed = false
  let clock = 0
  let last = performance.now()
  let raf = 0
  let over: Screen | null = null

  /** The account's presents in a line, as the room's strip says them. */
  const paint = () => {
    if (guest) return
    const hud = w.hud
    const s = chaletStanding()
    const now = chaletNow()
    const day = formatDay(CHRISTMAS.chalet.golden)
    const line = !now.known ? hud.loading : s.golden === 'ready' ? hud.golden : s.today ? hud.today : s.left === 0 ? hud.done : w.spots.tomorrow
    progress.replaceChildren(h('img', { src: presentIconUrl(), alt: '' }), h('b', {}, hud.count(CHALET_BOXES.length - s.left, CHALET_BOXES.length)), ` ${line}`, ...(s.golden === 'locked' ? [h('small', {}, ` · ${hud.goldenDay(day)}`)] : []))
  }
  const offChalet = onChalet(paint)
  paint()

  /** The box under a tap (canvas CSS px to room px): the nearest whose spot is in reach. */
  const boxAt = (e: PointerEvent): ChaletBoxId | null => {
    const r = canvas.getBoundingClientRect()
    const px = VIEW.x + ((e.clientX - r.left) / r.width) * VIEW.w
    const py = VIEW.y + ((e.clientY - r.top) / r.height) * VIEW.h
    let best: { box: ChaletBoxId; d: number } | null = null
    for (const s of CHALET_ROOM.spots) {
      if (s.kind !== 'present' || !isChaletBox(s.id)) continue
      const d = Math.hypot(s.at.x - px, s.at.y - 10 - py)
      if (d <= TAP && (!best || d < best.d)) best = { box: s.id, d }
    }
    return best?.box ?? null
  }

  canvas.addEventListener('pointerup', (e) => {
    if (over) return
    const box = boxAt(e)
    if (!box) return
    playSfx('select')
    // A guest's tap on a present is the invitation's cue.
    if (guest) return void buttons[0]?.focus()
    const blocked = chaletBlock(box)
    const b = w.block
    if (blocked === 'opened') return void toast(root, b.opened(prizeView(chaletPrize(box)).name), 3600, 'chalet')
    if (blocked === 'locked') return void toast(root, b.locked(formatDay(CHRISTMAS.chalet.golden)), 3600, 'chalet')
    if (blocked === 'today') return void toast(root, box === GOLDEN_BOX ? b.closed : w.spots.tomorrow, 3600, 'chalet')
    if (blocked === 'closed') return void toast(root, b.closed, 3600, 'chalet')
    nav.off()
    over = openChaletGift(root, input, {
      box,
      close: () => {
        over = null
        nav = menu(input, buttons, (i) => (playSfx('select'), actions[i]!.run()))
      },
      opened: (bx) => chaletOpenedFx(bx, clock),
    })
  })

  const frame = (now: number) => {
    if (closed) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    clock += dt
    const view = chaletView()
    ctx.imageSmoothingEnabled = false
    drawChaletGround(ctx, VIEW.x, VIEW.y, clock, view)
    const pieces = [...chaletPieces(view)].sort((a, b) => a.y - b.y)
    for (const p of pieces) p.draw(ctx, VIEW.x, VIEW.y, clock)
    drawChaletOverhead(ctx, VIEW.x, VIEW.y, clock, view)
    raf = requestAnimationFrame(frame)
  }

  /** Whole device pixels per art pixel, as big as the sheet has room for. */
  const fit = () => {
    const dpr = window.devicePixelRatio || 1
    const wide = window.innerWidth > window.innerHeight && window.innerHeight < 520
    const roomW = wide ? window.innerWidth * 0.5 : Math.min(window.innerWidth - 56, 640)
    const roomH = wide ? window.innerHeight - 96 : window.innerHeight * 0.46
    const k = Math.max(1, Math.floor(Math.min((roomW * dpr) / VIEW.w, (roomH * dpr) / VIEW.h))) / dpr
    canvas.style.width = `${VIEW.w * k}px`
    canvas.style.height = `${VIEW.h * k}px`
  }

  const leave = () => {
    if (closed) return
    dispose()
    later(opts.close)
  }
  x.addEventListener('click', () => (playSfx('select'), leave()))
  let nav = menu(input, buttons, (i) => (playSfx('select'), actions[i]!.run()))
  const offKeys = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && !over && (playSfx('select'), leave()))
  window.addEventListener('resize', fit)

  function dispose() {
    closed = true
    cancelAnimationFrame(raf)
    over?.dispose()
    offChalet()
    nav.off()
    offKeys()
    window.removeEventListener('resize', fit)
    el.remove()
  }

  root.append(el)
  fit()
  raf = requestAnimationFrame(frame)
  return { el, dispose }
}
