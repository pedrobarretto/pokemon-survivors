import { track } from '../analytics'
import type { PromoCopy, PromoSite } from '../data/xmasPromo'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { formatNumber, locale, t } from '../i18n'
import { promoWords } from '../i18n/natal/promo'
import { drawSanta, drawSantaRoom, SANTA, SANTA_ROOM, SANTA_STILL, santaShadow } from '../render/santaArt'
import { SLEIGH_KEEPER } from '../render/sleighStop'
import { drawPokemon, loadedSprites, loadSpecies } from '../render/sprites'
import { h, later } from './dom'
import { today } from './save'
import { hint, type Screen } from './screens'
import { uiDpr } from './uiScale'
import {
  mergePromoSeen,
  nextPromoCopy,
  parsePromoSeen,
  parseTraceCountry,
  promoAutoDue,
  promoClicked,
  promoCoupon,
  promoForeign,
  promoLeftMs,
  promoLive,
  promoOpened,
  promoSeenNow,
  promoSite,
  promoUrl,
  type Country,
  type PromoOrigin,
  type PromoSeen,
} from './xmasPromoRules'
import './xmasPromo.css'

/**
 * The lobby's Christmas advertisement (switches and dates in
 * `data/xmasPromo.ts`, rules in `xmasPromoRules.ts`), with a Santa of its own
 * (`render/santaArt.ts`). `promoButton` is its place in the lobby, where
 * Delibird helps him call the player over, `xmasPromoScreen` its sheet, `promoAutoOpen` what opens
 * the sheet by itself in a lobby at rest. Everything goes by the missions'
 * clock (`today()`) and leaves on its own the moment its days end.
 */

/** Whether the lobby shows it now. */
export const promoShows = () => promoLive(today())

/**
 * Calls `gone` once the advertisement's days are over, however the page got
 * there: a timer (never trusted for long: a sleeping device stops it), or the
 * page coming back into view. Returns the way to stop watching.
 */
const onPromoOver = (gone: () => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const check = () => {
    clearTimeout(timer)
    if (promoShows()) timer = setTimeout(check, Math.min(promoLeftMs(today()), 30_000))
    else {
      stop()
      gone()
    }
  }
  const stop = () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', check)
    window.removeEventListener('pageshow', check)
    window.removeEventListener('focus', check)
  }
  document.addEventListener('visibilitychange', check)
  window.addEventListener('pageshow', check)
  window.addEventListener('focus', check)
  timer = setTimeout(check, Math.min(promoLeftMs(today()), 30_000))
  return stop
}

/* ---------------- What the browser remembers ---------------- */

const SEEN_KEY = 'ps:xmasPromo'

/** What this page knows, beside storage: with storage blocked it's all there is. */
let pageSeen: PromoSeen = parsePromoSeen(null)
/** The sheet opened by itself on this page load. */
let openedHere = false

const readStored = () => {
  try {
    return localStorage.getItem(SEEN_KEY)
  } catch {
    return null
  }
}

/** Storage first (another tab may have written), the page's own beside it. */
const readSeen = () => mergePromoSeen(parsePromoSeen(readStored()), pageSeen)

/** Writes the state; false when the browser didn't keep it. */
const writeSeen = (s: PromoSeen) => {
  pageSeen = s
  const text = JSON.stringify(s)
  try {
    localStorage.setItem(SEEN_KEY, text)
  } catch {
    return false
  }
  return readStored() === text
}

const COPY_KEY = 'ps:xmasPromoCopy'
/** The last copy this page showed, for a browser that keeps nothing. */
let pageCopy: PromoCopy | null = null

/** The copy this opening shows, the one after the last (`nextPromoCopy`). */
const takeCopy = () => {
  let last: string | null = pageCopy
  try {
    last = localStorage.getItem(COPY_KEY) ?? last
  } catch {
    // The page's own, then.
  }
  pageCopy = nextPromoCopy(last, Math.random())
  try {
    localStorage.setItem(COPY_KEY, pageCopy)
  } catch {
    // Kept on the page alone.
  }
  return pageCopy
}

/** Dev (`ps.xmasPromo('reset')`): as a browser that never saw it. */
export const forgetPromo = () => {
  pageSeen = parsePromoSeen(null)
  openedHere = false
  picked = null
  pageCopy = null
  try {
    localStorage.removeItem(SEEN_KEY)
    localStorage.removeItem(COPY_KEY)
  } catch {
    // Nothing kept there anyway.
  }
}

/* ---------------- Where the player is ---------------- */

/** The country of access, once asked: `undefined` until the first answer. Only on this page, never kept nor sent. */
let country: Country | undefined
let asking: Promise<Country> | null = null
/** What the player answered when nobody could tell. */
let picked: PromoSite | null = null

const TRACE_WAIT = 2500

/**
 * The country the page is reached from, by Cloudflare's own trace on this
 * origin (`/cdn-cgi/trace`): of everything it answers only `loc` is read.
 * Null when it can't be told; the next lobby asks again then.
 */
const askCountry = () => {
  if (country || asking || picked) return
  const ask = async (): Promise<Country> => {
    const stop = new AbortController()
    const timer = setTimeout(() => stop.abort(), TRACE_WAIT)
    try {
      const res = await fetch('/cdn-cgi/trace', { cache: 'no-store', credentials: 'omit', signal: stop.signal })
      return res.ok ? parseTraceCountry(await res.text()) : null
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }
  asking = ask().then((found) => {
    asking = null
    return (country = found)
  })
}

/** Where the link leads, or null while the player has to say it. */
const destination = (): PromoSite | null => picked ?? (country ? promoSite(country) : null)

/* ---------------- Drawing ---------------- */

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

/** Santa moves on twelfths of a second: between them there's nothing to draw. */
const FPS = 12

/** Sizes a pixel-art canvas to about `scale` CSS px per art px, whole device px, so its pixels stay square. */
const sizeArt = (canvas: HTMLCanvasElement, scale: number) => {
  const dpr = uiDpr()
  const k = Math.max(1, Math.floor(scale * dpr + 0.01)) / dpr
  const [width, height] = [`${canvas.width * k}px`, `${canvas.height * k}px`]
  if (canvas.style.width !== width) canvas.style.width = width
  if (canvas.style.height !== height) canvas.style.height = height
}

/** Redraws `canvas` with `draw` at `FPS` from the screen's own ticks (none while the page or the lobby is hidden), its clock starting at the first one. */
const animated = (canvas: HTMLCanvasElement, scale: () => number, draw: (ctx: CanvasRenderingContext2D, time: number, still: boolean) => void) => {
  const ctx = context2d(canvas)
  let start: number | null = null
  let shown = 0
  const paint = () => {
    sizeArt(canvas, scale())
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    draw(ctx, shown / FPS, reducedMotion.matches)
  }
  // Its size and first picture before any tick: nothing around it jumps.
  paint()
  return (time: number) => {
    start ??= time
    const frame = Math.floor((time - start) * FPS)
    if (frame === shown) return
    shown = frame
    paint()
  }
}

/* ---------------- The lobby's button ---------------- */

/** The two in the lobby (art px): Delibird on the left, Santa's middle on the right. */
const PAIR = { w: 54, h: SANTA.h + 4, bird: 13, santa: 38 } as const

/** How long each call stays up (s), and Delibird's two hops as it changes: how long each takes and how high (art px). */
const CALL = { stay: 3.6, hop: 0.34, lift: 6 } as const

/**
 * Santa and Delibird standing in the lobby's snow, calling the player over in
 * a bubble that changes its line, Delibird hopping at each: a press (`open`,
 * the lobby's own) brings the sheet back any time. `gone` hears that its days
 * ended, once it took itself away.
 */
export const promoButton = (wide: boolean, gone: () => void) => {
  const w = promoWords()
  void loadSpecies(SLEIGH_KEEPER.dex).catch(() => {})
  const canvas = h('canvas', { width: PAIR.w, height: PAIR.h, 'aria-hidden': 'true' })
  // Every line is laid out, one on top of the other, so the bubble keeps its size as they take turns.
  const calls = w.calls.map((line, i) => h('span', { class: i === 0 ? 'on' : '' }, line))
  const el = h('button', { class: 'xmas-ad', type: 'button', 'aria-label': `${w.calls[0]} ${w.copies.surprise.bubble}` }, h('span', { class: 'xmas-ad-call', 'aria-hidden': 'true' }, ...calls), canvas)
  askCountry()
  const stop = onPromoOver(() => {
    if (!el.isConnected) return
    el.hidden = true
    gone()
    el.remove()
  })
  // On a short phone the stage has no room under the arrow: upright they stand beside it at their smallest (`.tight`), the shortest with no room for the bubble (`.tiny`).
  let scale = wide ? 2 : 1.5
  let looks = 0
  const fit = () => {
    const stage = el.parentElement
    if (wide || !stage || looks++ % FPS !== 0) return
    const tight = stage.clientHeight < 200
    el.classList.toggle('tight', tight)
    el.classList.toggle('tiny', stage.clientHeight < 140)
    scale = tight && el.closest('.lobby-narrow') ? 1 : 1.5
  }
  const tick = animated(canvas, () => (fit(), scale), (ctx, time, still) => {
    const turn = still ? 0 : Math.floor(time / CALL.stay)
    calls.forEach((line, i) => line.classList.toggle('on', i === turn % calls.length))
    const feet = SANTA.h + 2
    ctx.drawImage(santaShadow(), PAIR.bird - 10, SANTA.h)
    ctx.drawImage(santaShadow(), PAIR.santa - 10, SANTA.h)
    drawSanta(ctx, PAIR.santa, feet, still ? SANTA_STILL : time)
    const bird = loadedSprites(SLEIGH_KEEPER.dex)
    if (!bird) return
    const hop = (time % CALL.stay) / CALL.hop
    const lift = still || hop >= 2 ? 0 : Math.round(Math.sin(Math.PI * (hop % 1)) * CALL.lift)
    drawPokemon(ctx, bird, 'Idle', 0, still ? 0 : time, PAIR.bird, feet - lift)
  })
  return { el, tick, stop }
}

/* ---------------- Opening by itself ---------------- */

/** Seconds between two looks at whether the lobby is at rest; two in a row open it. */
const LOOK = 0.5

/** Something over (or beside) the lobby has the player's attention: another screen or notice in `root`, a dialog anywhere on the page. */
const busy = (root: HTMLElement, lobby: HTMLElement) => {
  const showing = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
  if ([...root.children].some((el) => el !== lobby && el.childElementCount > 0 && showing(el))) return true
  return [...document.querySelectorAll('[role="dialog"], dialog[open], .crash-prompt, .cl-modalBackdrop')].some(showing)
}

/**
 * Opens the sheet by itself (`open`) in a lobby at rest, when it's due
 * (`promoAutoDue`): `idle` says the lobby itself has nothing open or under way.
 * Returns the lobby's ticker. Tabs take turns (a Web Lock) to read, check, write
 * and open, so two lobbies never count the same opening.
 */
export const promoAutoOpen = (root: HTMLElement, lobby: HTMLElement, idle: () => boolean, open: () => void) => {
  let next = 0
  let calm = 0
  let done = false
  const rest = () => idle() && document.visibilityState === 'visible' && !busy(root, lobby)
  const take = () => {
    if (done || !lobby.isConnected || !rest()) return
    const now = today()
    if (!promoAutoDue(readSeen(), now)) return
    // A browser that keeps nothing: once a page load.
    if (!writeSeen(promoOpened(readSeen(), now)) && openedHere) return void (done = true)
    done = openedHere = true
    open()
  }
  return (time: number) => {
    if (done || time < next) return
    next = time + LOOK
    // The country first: the sheet opens knowing where it leads, or that it has to ask.
    if (country === undefined && picked === null) return
    if (!promoAutoDue(readSeen(), today()) || !rest()) return void (calm = 0)
    if (++calm < 2) return
    calm = 0
    if (!navigator.locks) return take()
    navigator.locks.request(SEEN_KEY, take).catch(take)
  }
}

/* ---------------- The sheet ---------------- */

/** The link takes no press this soon (ms): a finger already on its way to the lobby never follows an ad. */
const GUARD = 500

/** Copies `text`: the clipboard, or the old way where it's refused. */
const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = h('textarea', { readonly: true, 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;opacity:0' })
    field.value = text
    document.body.append(field)
    field.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
    }
  }
}

/** The coupon's card: the discount, the code (selectable) with its Copy button, and where to paste it. */
const couponCard = (coupon: { code: string; percent: number; field: string }) => {
  const w = promoWords()
  const code = h('code', { class: 'xmas-promo-code' }, coupon.code)
  const said = h('span', { class: 'xmas-promo-said', role: 'status' })
  const copy = h('button', { class: 'btn xmas-promo-copy', type: 'button' }, w.copy)
  const pickCode = () => {
    const range = document.createRange()
    range.selectNodeContents(code)
    const selection = getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }
  copy.addEventListener('click', () => {
    playSfx('select')
    void copyText(coupon.code).then((ok) => {
      if (!copy.isConnected) return
      said.textContent = ok ? w.copied : w.copyFailed
      said.classList.toggle('bad', !ok)
      // The old way took the focus; refused, the code is left selected, ready to be copied by hand.
      copy.focus({ preventScroll: true })
      if (!ok) pickCode()
    })
  })
  const el = h('section', { class: 'xmas-promo-coupon' }, h('b', {}, w.off(formatNumber(coupon.percent))), h('div', { class: 'xmas-promo-code-row' }, code, copy, said), h('p', {}, w.paste(coupon.field, coupon.code)))
  return { el, copy }
}

/**
 * The advertisement's sheet over the lobby, with the next of its copies. Its button is a real link
 * to the site for where the player is, in a new tab (when nobody can tell, the
 * player says it first); the sheet stays, for the coupon. The ×, Agora não,
 * Esc, Backspace and the backdrop close it, and so does the end of its days.
 */
export const xmasPromoScreen = (root: HTMLElement, input: Input, origin: PromoOrigin, close: () => void): Screen => {
  const w = promoWords()
  const copyId = takeCopy()
  const said = w.copies[copyId]
  const born = performance.now()
  askCountry()

  const canvas = h('canvas', { width: SANTA_ROOM.w, height: SANTA_ROOM.h, 'aria-hidden': 'true' })
  const x = h('button', { class: 'xmas-promo-close', type: 'button', 'aria-label': w.close, title: w.close }, '×')
  const inBrazil = h('button', { class: 'btn', type: 'button' }, w.inBrazil)
  const elsewhere = h('button', { class: 'btn', type: 'button' }, w.elsewhere)
  const where = h('section', { class: 'xmas-promo-where', role: 'group', 'aria-label': w.where }, h('b', {}, w.where), h('div', {}, inBrazil, elsewhere))
  const offer = h('div', { class: 'xmas-promo-offer' })
  const go = h('a', { class: 'btn confirm xmas-promo-go', target: '_blank', rel: 'noopener noreferrer' }, said.go, h('span', { class: 'sr-only' }, ` (${w.newTab})`))
  const site = h('small', { class: 'xmas-promo-site' })
  const no = h('button', { class: 'btn', type: 'button' }, w.later)
  const body = h('div', { class: 'xmas-promo-body' }, h('div', { class: 'xmas-promo-scene' }, canvas, h('p', { class: 'xmas-promo-bubble' }, said.bubble)), h('p', { class: 'xmas-promo-text' }, said.body), where, offer)
  const box = h(
    'div',
    { class: 'dialog box pop xmas-promo', role: 'dialog', 'aria-modal': 'true', 'aria-label': said.bubble },
    x,
    body,
    site,
    h('div', { class: 'buttons xmas-promo-buttons' }, go, no),
    hint(t().account.hintKeys, t().account.hintTouch),
  )
  const el = h('div', { class: 'screen dim xmas-promo-screen' }, box)

  /* The keys and the pad move the page's own focus; Enter, Space and A press what has it, once. */
  let copy: HTMLElement | null = null
  const stops = (): HTMLElement[] => [x, ...(where.hidden ? [] : [inBrazil, elsewhere]), ...(copy ? [copy] : []), ...(go.hidden ? [] : [go]), no]
  const mark = (on: Element | null) => stops().forEach((s) => s.classList.toggle('selected', s === on))
  const step = (by: number) => {
    const list = stops()
    const at = list.findIndex((s) => s === document.activeElement)
    const next = list[at < 0 ? list.length - 1 : (at + by + list.length) % list.length]!
    next.focus()
    next.scrollIntoView({ block: 'nearest' })
    playSfx('move')
  }
  box.addEventListener('focusin', (e) => mark(e.target instanceof Element ? e.target : null))
  // The browser's own press would come on top of the one `onKey` makes; Tab stays in the sheet.
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') e.preventDefault()
    if (e.key !== 'Tab') return
    e.preventDefault()
    step(e.shiftKey ? -1 : 1)
  })
  box.addEventListener('keyup', (e) => e.key === ' ' && e.preventDefault())
  const offKeys = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace') return shut('key')
    if (key === 'ArrowDown' || key === 'ArrowRight') return step(1)
    if (key === 'ArrowUp' || key === 'ArrowLeft') return step(-1)
    if (key !== 'Enter' && key !== 'Space') return
    const on = stops().find((s) => s === document.activeElement)
    if (on) on.click()
    else no.focus()
  })

  /** Lays out what depends on where the player is: the question, the coupon, the link. */
  const paint = () => {
    const to = destination()
    where.hidden = picked === null && country !== null
    inBrazil.setAttribute('aria-pressed', String(picked === 'br'))
    elsewhere.setAttribute('aria-pressed', String(picked === 'intl'))
    const coupon = to && promoCoupon(to)
    const card = coupon && couponCard(coupon)
    copy = card?.copy ?? null
    offer.replaceChildren(...(card ? [card.el] : []))
    offer.hidden = card === null
    // On a phone on its side they stand beside the picture.
    body.classList.toggle('split', !where.hidden || !offer.hidden)
    go.hidden = to === null
    if (to) go.href = promoUrl(to, origin)
    else go.removeAttribute('href')
    const foreign = to && promoForeign(to, locale())
    site.hidden = !foreign
    site.textContent = foreign ? w.site[foreign] : ''
  }
  const pick = (to: PromoSite) => () => {
    playSfx('select')
    picked = to
    paint()
    go.focus({ preventScroll: true })
    offer.scrollIntoView({ block: 'nearest' })
  }
  inBrazil.addEventListener('click', pick('br'))
  elsewhere.addEventListener('click', pick('intl'))

  type How = 'x' | 'later' | 'key' | 'backdrop' | 'expired' | 'other'
  const say = (action: 'shown' | 'closed' | 'cta', how?: How) => track('xmas_promo', { action, origin, copy: copyId, destination: destination() ?? 'unknown', ...(how ? { how } : {}) })

  /* The link: a press right as the sheet came up, or after its last day, goes nowhere. */
  const follow = (e: MouseEvent) => {
    if (e.type === 'auxclick' && e.button !== 1) return
    if (closed || !promoShows()) {
      e.preventDefault()
      return shut('expired')
    }
    if (performance.now() - born < GUARD) return e.preventDefault()
    writeSeen(promoClicked(readSeen(), today()))
    say('cta')
  }
  go.addEventListener('click', follow)
  go.addEventListener('auxclick', follow)

  x.addEventListener('click', () => shut('x'))
  no.addEventListener('click', () => shut('later'))
  // Only a press that began on the backdrop: text selected out of the sheet doesn't close it.
  let onBackdrop = false
  el.addEventListener('pointerdown', (e) => (onBackdrop = e.target === el))
  el.addEventListener('click', (e) => e.target === el && onBackdrop && performance.now() - born >= GUARD && shut('backdrop'))

  /* While it's open the browser keeps the time, so a tab closed on it counts from its last minute. */
  const beat = () => void writeSeen(promoSeenNow(readSeen(), today()))
  const beats = setInterval(beat, 60_000)
  window.addEventListener('pagehide', beat)

  let closed = false
  const end = (how: How) => {
    if (closed) return
    closed = true
    beat()
    say('closed', how)
    clearInterval(beats)
    window.removeEventListener('pagehide', beat)
    stopWatch()
    offKeys()
    el.remove()
  }
  function shut(how: How) {
    if (closed) return
    if (how !== 'expired') playSfx('select')
    end(how)
    later(close)
  }
  const stopWatch = onPromoOver(() => shut('expired'))

  paint()
  // Opened from the button before the answer came: the sheet fills in as it does.
  const waiting = asking
  void waiting?.then(() => !closed && paint())
  root.append(el)
  no.focus({ preventScroll: true })
  say('shown')
  const draw = animated(canvas, () => (Math.min(root.clientWidth, root.clientHeight) < 340 ? 1.5 : 2), drawSantaRoom)
  return { el, tick: draw, dispose: () => end('other'), dim: 0.5 }
}
