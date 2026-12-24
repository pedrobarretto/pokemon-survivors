import { track } from '../analytics'
import { assetUrl } from '../assets'
import { XMAS_PROMO_SITES, type PromoCopy, type PromoSite } from '../data/xmasPromo'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { formatNumber, locale, t } from '../i18n'
import { promoWords } from '../i18n/natal/promo'
import { detail } from '../render/quality'
import { drawSanta, SANTA, SANTA_STILL, santaShadow } from '../render/santaArt'
import { SLEIGH_KEEPER } from '../render/sleighStop'
import { drawPokemon, loadedSprites, loadSpecies } from '../render/sprites'
import { h, later } from './dom'
import { today } from './save'
import { hint, type Screen } from './screens'
import { settings } from './settings'
import { uiDpr } from './uiScale'
import {
  mergePromoSeen,
  nextPromoCopy,
  parsePromoSeen,
  parseTraceCountry,
  promoAutoDue,
  promoClicked,
  promoCoupon,
  promoFit,
  promoForeign,
  promoLeftMs,
  promoLive,
  promoOpened,
  promoSeenNow,
  promoSite,
  promoUrl,
  promoVideo,
  type Country,
  type PromoFit,
  type PromoOrigin,
  type PromoSeen,
} from './xmasPromoRules'
import './xmasPromo.css'

/**
 * The lobby's Christmas advertisement (switches and dates in
 * `data/xmasPromo.ts`, rules in `xmasPromoRules.ts`). `promoButton` is its
 * banner in the lobby: a living room's camera that caught Santa, who types to
 * the player beside it. `xmasPromoScreen` is its sheet, with the ad's video for
 * where the player is (Portuguese in Brazil, English anywhere else), and
 * `promoAutoOpen` what opens the sheet by itself in a lobby at rest. Everything goes by the missions'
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

/** The two move on twelfths of a second: between them there's nothing to draw. */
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

/** Santa and Delibird side by side (art px): Delibird on the left, Santa's middle on the right. */
const PAIR = { w: 54, h: SANTA.h + 4, bird: 13, santa: 38 } as const

/** How long each of Santa's lines stays up (s), and Delibird's two hops as it changes: how long each takes and how high (art px). */
const CALL = { stay: 5, hop: 0.34, lift: 6 } as const

/** The two of them, breathing and hopping, at `scale`. */
const pairArt = (scale: () => number) => {
  void loadSpecies(SLEIGH_KEEPER.dex).catch(() => {})
  const canvas = h('canvas', { class: 'xmas-pair', width: PAIR.w, height: PAIR.h, 'aria-hidden': 'true' })
  const tick = animated(canvas, scale, (ctx, time, still) => {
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
  return { canvas, tick }
}

/** Letters a second Santa types. */
const CPS = 32

/** A line typed out letter by letter from when `say` gave it, with a block cursor while it goes. The rest keeps its room, so nothing moves; all at once with reduced motion. */
const typedLine = (cls: string) => {
  const typed = h('span')
  const cursor = h('i', { class: 'xmas-cursor' })
  const rest = h('span', { class: 'xmas-rest' })
  const el = h('p', { class: cls, 'aria-hidden': 'true' }, typed, cursor, rest)
  let letters: string[] = []
  let start: number | null = null
  let shown = -1
  const put = (n: number) => {
    if (n === shown) return
    shown = n
    typed.textContent = letters.slice(0, n).join('')
    rest.textContent = letters.slice(n).join('')
    el.classList.toggle('done', n === letters.length)
  }
  const say = (text: string) => {
    letters = [...text]
    start = null
    shown = -1
    put(reducedMotion.matches ? letters.length : 0)
  }
  /** Types up to `time`; whether it's all there. */
  const tick = (time: number) => {
    start ??= time
    if (shown < letters.length) put(Math.min(letters.length, Math.floor((time - start) * CPS)))
    return shown === letters.length
  }
  return { el, say, tick }
}

/* ---------------- The videos ---------------- */

/** The files in `public/assets/promo`: the lobby's silent loop, and the ad of each site. Each has a still (`.jpg`) of its name. */
type Clip = 'cam' | `ad-${PromoSite}`

const clips = new Map<Clip, Promise<string>>()

/**
 * A clip as an address of this page's own. Safari only plays a file from a
 * server that answers a part of it, which the site's doesn't, so it's
 * downloaded whole (they're small) and played from memory.
 */
const clipUrl = (name: Clip) => {
  const known = clips.get(name)
  if (known) return known
  const loading = fetch(assetUrl(`promo/${name}.mp4`)).then(async (res) => {
    if (!res.ok) throw new Error(`Failed to load the ad's ${name} (${res.status})`)
    return URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'video/mp4' }))
  })
  clips.set(name, loading)
  loading.catch(() => clips.delete(name))
  return loading
}

/** The player asked their browser to spare data. */
const sparing = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true

/** A video that loops with no controls, silent until told otherwise: its still shows until it plays, and for good where it can't. */
const looping = (cls: string) => {
  const el = h('video', { class: cls, muted: true, loop: true, playsinline: true, disablepictureinpicture: true, tabindex: -1, 'aria-hidden': 'true' })
  el.muted = true
  let now: Clip | null = null
  /** Shows `name`'s still, and plays it when `play`. */
  const show = (name: Clip, play: boolean) => {
    if (now === name) return
    now = name
    el.poster = assetUrl(`promo/${name}.jpg`)
    if (play) load(name)
  }
  const load = (name: Clip) =>
    void clipUrl(name).then(
      (url) => {
        if (now !== name) return
        el.src = url
        run()
      },
      () => {},
    )
  /** Plays; refused with sound (no press behind it), goes on without. */
  const run = () => {
    if (!el.src) return
    el.play().catch(() => {
      if (el.muted) return
      el.muted = true
      el.play().catch(() => {})
    })
  }
  /** Asked to by hand: fetches it too, where only its still was showing. */
  const play = () => (el.src || now === null ? run() : load(now))
  const drop = () => {
    now = null
    el.pause()
    el.removeAttribute('src')
    el.load()
  }
  return { el, show, run, play, drop }
}

/** What the camera writes over its picture: the red dot, the room and its clock, which runs from the ad's hour. */
const camera = () => {
  const clock = h('span', { class: 'xmas-clock' })
  const el = h('span', { class: 'xmas-osd', 'aria-hidden': 'true' }, h('span', { class: 'xmas-rec' }, 'REC'), h('span', { class: 'xmas-room' }, promoWords().cam), h('i', { class: 'xmas-aim' }), clock)
  let shown = -1
  const tick = (time: number) => {
    const second = 41 + (Math.floor(time) % 19)
    if (second !== shown) clock.textContent = `03:07:${(shown = second)}`
  }
  tick(0)
  return { el, tick }
}

/* ---------------- The lobby's banner ---------------- */

/** What the full banner leaves between itself and the cast's heads (CSS px). */
const UNDER = 8

/**
 * The banner over the lobby's cast: the camera that caught Santa, playing, and
 * his lines typed beside it one after the other. A press (`open`, the lobby's
 * own) brings the sheet. `headroom` is what the cast leaves it at the top of
 * the stage; `gone` hears that its days ended, once it took itself away.
 */
export const promoButton = (layout: 'wide' | 'narrow' | 'landscape', gone: () => void) => {
  const w = promoWords()
  const cam = looping('xmas-cam-video')
  const osd = camera()
  const line = typedLine('xmas-line')
  const pair = layout === 'wide' ? pairArt(() => 2) : null
  const el = h(
    'button',
    { class: 'xmas-ad', type: 'button', 'aria-label': `${w.calls.join(' ')} ${w.watch}` },
    h('span', { class: 'xmas-cam' }, cam.el, osd.el),
    h('span', { class: 'xmas-talk' }, line.el),
    pair?.canvas,
    h('span', { class: 'xmas-go', 'aria-hidden': 'true' }, h('i', { class: 'xmas-play' }), h('b', {}, w.watch)),
  )
  askCountry()
  cam.show('cam', !sparing() && !detail.lean && detail.safe === 0 && !reducedMotion.matches)
  // Out of sight (a sheet over the lobby, a trip) the camera stops.
  const seen = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? cam.run() : cam.el.pause()))
  seen.observe(cam.el)

  let fit: PromoFit = { shape: 'strip', height: 0 }
  let stage: HTMLElement | null = null
  let measured = -1
  const measure = () => {
    stage = el.parentElement
    if (!stage || stage.clientHeight === measured || stage.clientHeight === 0) return
    measured = stage.clientHeight
    fit = promoFit(layout, measured)
    el.dataset.shape = fit.shape
    el.classList.toggle('roomy', fit.height >= 112)
    el.style.setProperty('--ad-h', `${fit.height}px`)
    stage.style.setProperty('--ad-room', `${room()}px`)
    stage.classList.toggle('with-ad', fit.shape !== 'strip')
    stage.classList.toggle('ad-mini', fit.shape === 'mini')
  }
  const room = () => (fit.height > 0 ? fit.height + UNDER : 0)
  // On the shortest phones the cast stands lower (`ad-mini`), and what it leaves over its heads goes under the banner.
  const headroom = () => (fit.shape === 'mini' ? room() - 32 : room())

  const end = onPromoOver(() => {
    if (!el.isConnected) return
    fit = { shape: 'strip', height: 0 }
    stage?.classList.remove('with-ad', 'ad-mini')
    el.hidden = true
    gone()
    stop()
    el.remove()
  })
  const stop = () => {
    end()
    seen.disconnect()
    cam.drop()
  }

  let turn = -1
  let since = 0
  const tick = (time: number) => {
    measure()
    pair?.tick(time)
    osd.tick(time)
    if (turn < 0 || (!reducedMotion.matches && time - since >= CALL.stay)) {
      since = time
      line.say(w.calls[++turn % w.calls.length]!)
    }
    line.tick(time)
  }
  return { el, tick, stop, headroom }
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

/** The sheet's video is playing with its sound: the game's music waits (`main.ts`). */
export const promoVideoLoud = () => onAir !== null && !onAir.muted && !onAir.paused
let onAir: HTMLVideoElement | null = null

/**
 * The advertisement's sheet over the lobby: the ad's video for where the
 * player is, Santa typing the next of its copies, the coupon. Its button and
 * its video are real links to that site, in a new tab (when nobody can tell
 * the country, the player says it first); the sheet stays, for the coupon.
 * Opened by a press, the video starts with its sound (the game's music waits)
 * unless the game is muted; by itself, silent. The ×, Agora não,
 * Esc, Backspace and the backdrop close it, and so does the end of its days.
 */
export const xmasPromoScreen = (root: HTMLElement, input: Input, origin: PromoOrigin, close: () => void): Screen => {
  const w = promoWords()
  const copyId = takeCopy()
  const said = w.copies[copyId]
  const born = performance.now()
  askCountry()

  const film = looping('xmas-film')
  const domain = h('span', { class: 'xmas-domain' })
  const watch = h('a', { class: 'xmas-hero', target: '_blank', rel: 'noopener noreferrer', tabindex: -1, 'aria-hidden': 'true' }, film.el, domain)
  const sound = h('button', { class: 'xmas-sound', type: 'button' }, h('i'), h('span'))
  const pair = pairArt(() => (Math.min(root.clientWidth, root.clientHeight) < 340 ? 1 : 1.5))
  const bubble = typedLine('xmas-promo-bubble')
  bubble.say(said.bubble)
  const x = h('button', { class: 'xmas-promo-close', type: 'button', 'aria-label': w.close, title: w.close }, '×')
  const inBrazil = h('button', { class: 'btn', type: 'button' }, w.inBrazil)
  const elsewhere = h('button', { class: 'btn', type: 'button' }, w.elsewhere)
  const where = h('section', { class: 'xmas-promo-where', role: 'group', 'aria-label': w.where }, h('b', {}, w.where), h('div', {}, inBrazil, elsewhere))
  const offer = h('div', { class: 'xmas-promo-offer' })
  const go = h('a', { class: 'btn confirm xmas-promo-go', target: '_blank', rel: 'noopener noreferrer' }, h('span', { class: 'xmas-promo-go-text' }, said.go), h('span', { class: 'sr-only' }, ` (${w.newTab})`))
  const site = h('small', { class: 'xmas-promo-site' })
  const no = h('button', { class: 'btn', type: 'button' }, w.later)
  const body = h('div', { class: 'xmas-promo-body' }, h('div', { class: 'xmas-promo-scene' }, pair.canvas, bubble.el), h('p', { class: 'xmas-promo-text' }, said.body), where, offer)
  const box = h(
    'div',
    { class: 'dialog box pop xmas-promo', role: 'dialog', 'aria-modal': 'true', 'aria-label': said.bubble },
    h('div', { class: 'xmas-tv' }, watch, sound),
    body,
    h('div', { class: 'xmas-promo-foot' }, h('div', { class: 'buttons xmas-promo-buttons' }, go, no), site),
    hint(t().account.hintKeys, t().account.hintTouch),
    x,
  )
  const el = h('div', { class: 'screen dim xmas-promo-screen' }, box)

  /* The keys and the pad move the page's own focus; Enter, Space and A press what has it, once. */
  let copy: HTMLElement | null = null
  const stops = (): HTMLElement[] => [x, sound, ...(where.hidden ? [] : [inBrazil, elsewhere]), ...(copy ? [copy] : []), ...(go.hidden ? [] : [go]), no]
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
    go.hidden = to === null
    for (const link of [go, watch]) {
      if (to) link.href = promoUrl(to, origin)
      else link.removeAttribute('href')
    }
    domain.hidden = to === null
    domain.textContent = to ? new URL(XMAS_PROMO_SITES[to].url).host : ''
    // While the country is on its way there's no choosing the video yet.
    if (to || !asking) film.show(`ad-${promoVideo(to, locale())}`, (origin === 'banner' || !sparing()) && !reducedMotion.matches)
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
  const say = (action: 'shown' | 'closed' | 'cta', more: { how?: How; spot?: 'button' | 'video' } = {}) => track('xmas_promo', { action, origin, copy: copyId, destination: destination() ?? 'unknown', ...more })

  /* The link: a press right as the sheet came up, or after its last day, goes nowhere. */
  const follow = (spot: 'button' | 'video') => (e: MouseEvent) => {
    if (e.type === 'auxclick' && e.button !== 1) return
    if (closed || !promoShows()) {
      e.preventDefault()
      return shut('expired')
    }
    if (performance.now() - born < GUARD || !destination()) return e.preventDefault()
    writeSeen(promoClicked(readSeen(), today()))
    // They're off to the site: its own sound shouldn't fight the ad's.
    setLoud(false)
    say('cta', { spot })
  }
  for (const [link, spot] of [[go, 'button'], [watch, 'video']] as const) {
    link.addEventListener('click', follow(spot))
    link.addEventListener('auxclick', follow(spot))
  }

  /* The video's sound. The browser may still refuse it (`looping`), which `volumechange` tells. */
  const paintSound = () => {
    const loud = !film.el.muted
    sound.classList.toggle('on', loud)
    sound.setAttribute('aria-label', loud ? w.soundOff : w.soundOn)
    sound.lastElementChild!.textContent = loud ? w.soundOff : w.soundOn
  }
  const setLoud = (on: boolean) => {
    film.el.muted = !on
    paintSound()
  }
  film.el.addEventListener('volumechange', paintSound)
  sound.addEventListener('click', () => {
    setLoud(film.el.muted)
    film.play()
  })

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
    say('closed', { how })
    clearInterval(beats)
    window.removeEventListener('pagehide', beat)
    stopWatch()
    offKeys()
    film.drop()
    onAir = null
    el.remove()
  }
  function shut(how: How) {
    if (closed) return
    if (how !== 'expired') playSfx('select')
    end(how)
    later(close)
  }
  const stopWatch = onPromoOver(() => shut('expired'))

  onAir = film.el
  setLoud(origin === 'banner' && !settings().muted && !reducedMotion.matches)
  paint()
  // Opened from the button before the answer came: the sheet fills in as it does.
  const waiting = asking
  void waiting?.then(() => !closed && paint())
  root.append(el)
  no.focus({ preventScroll: true })
  say('shown')
  const tick = (time: number) => {
    pair.tick(time)
    bubble.tick(time)
  }
  return { el, tick, dispose: () => end('other'), dim: 0.5 }
}
