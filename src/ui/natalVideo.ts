import { assetUrl } from '../assets'
import type { NatalVideo } from '../data/christmasVideo'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { LOCALES, locale } from '../i18n'
import { teaserWords } from '../i18n/natal/teaser'
import { socialIcon } from '../render/art'
import { drawSnow } from '../render/natalArt'
import { BOW_SIZE, bowUrl, LIGHTS_TILE, lightsTileUrl, SNOW_CAP, snowCapUrl } from '../render/natalDecorArt'
import { BAUBLE, baubleUrl, createTheater } from '../render/natalTheater'
import { SOCIALS } from '../site/routes'
import { h } from './dom'
import { askUnpublished, HELLO, playerSays } from './natalPlayer'
import { menu } from './screens'
import { settings } from './settings'
import './natalVideo.css'

/**
 * Natal's video (`data/christmasVideo.ts`): its cover, a moonlit night in a
 * candy-cane frame with a bauble to press, and the theater the press opens
 * over the whole screen. Nothing of the video, and nothing of YouTube's, is
 * asked for before that press; closing the theater stops it.
 *
 * YouTube's player waits for a press of its own play button: a view counts
 * only when the viewer starts it, never on `autoplay`.
 */

/** The teaser's stills: the cover's, and the files' posters. */
const STILLS = { wide: 'natal/teaser-wide.webp', tall: 'natal/teaser-tall.webp' } as const
/** How long YouTube's player has to answer before the theater says it didn't load. */
const PLAYER_WAIT_MS = 15_000
/** How long after YouTube's player is up the cover waits for its word on the video, before it lifts without one. */
const WORD_WAIT_MS = 1500
/** CSS px per art px of the theater's night. */
const NIGHT_PX = 3

const calm = matchMedia('(prefers-reduced-motion: reduce)')

let theaters = 0

/** Whether a video is up: the game's music waits (`main.ts`). */
export const natalVideoPlaying = () => theaters > 0

/** The decoration's pictures, drawn in code, for `natalVideo.css`. */
const decoration = () =>
  [
    `--nv-lights:url(${lightsTileUrl()})`,
    `--nv-lights-w:${LIGHTS_TILE.w}`,
    `--nv-lights-h:${LIGHTS_TILE.h}`,
    `--nv-cap:url(${snowCapUrl()})`,
    `--nv-cap-end:${SNOW_CAP.end}`,
    `--nv-cap-h:${SNOW_CAP.h}`,
    `--nv-cap-lap:${SNOW_CAP.lap}`,
    `--nv-bow:url(${bowUrl()})`,
    `--nv-bow-w:${BOW_SIZE.w}`,
    `--nv-bow-h:${BOW_SIZE.h}`,
    `--nv-bauble:url(${baubleUrl()})`,
    `--nv-bauble-w:${BAUBLE.w}`,
    `--nv-bauble-h:${BAUBLE.h}`,
  ].join(';')

/** The candy-cane frame, snow on top and a bow on its corner, round `screen`. */
const frameOf = (screen: HTMLElement) => h('div', { class: 'nv-frame', style: decoration() }, h('div', { class: 'nv-candy' }, screen), h('i', { class: 'nv-bow', 'aria-hidden': 'true' }))

/** A link shown as a button, which the menu holding it opens (`openTab`): its own click would open it twice. */
const linkButton = (href: string, cls: string, ...inside: (Node | string)[]) => h('a', { class: `btn nv-link ${cls}`, href, target: '_blank', rel: 'noopener', onclick: (e: Event) => e.preventDefault() }, ...inside)

const openTab = (a: HTMLAnchorElement) => () => void window.open(a.href, '_blank', 'noopener')

/** The game's YouTube channel, as a button and what pressing it does. */
export const channelLink = () => {
  const el = linkButton(SOCIALS.youtube.url, 'nv-channel', h('img', { src: socialIcon('youtube'), alt: '' }), teaserWords().video.channel)
  return { el, run: openTab(el) }
}

/** A menu's selection follows the page's own focus (Tab, a screen reader), so Enter presses what's focused. */
export const followFocus = (buttons: readonly HTMLElement[], focus: (i: number, sound?: boolean) => void) =>
  buttons.forEach((b, i) => b.addEventListener('focus', () => focus(i, false)))

/** The cover's snow (art px), drawn at 2× or more by its CSS. */
const FLURRY = { w: 176, h: 99 } as const

/** The cover: the frame, the button in it, and its snowfall (call `tick` each frame). `mark` is written big over the sky. */
export const videoCover = (label: string, mark: string | null) => {
  const snow = h('canvas', { class: 'nv-flurry', width: FLURRY.w, height: FLURRY.h, 'aria-hidden': 'true' })
  const button = h(
    'button',
    { class: 'nv-cover', type: 'button', 'aria-label': label },
    h('img', { class: 'nv-still', src: assetUrl(STILLS.wide), alt: '' }),
    snow,
    h('i', { class: 'nv-lights', 'aria-hidden': 'true' }),
    mark && h('span', { class: 'nv-mark', 'aria-hidden': 'true' }, mark),
    h('i', { class: 'nv-bauble', 'aria-hidden': 'true' }),
    h('span', { class: 'nv-label', 'aria-hidden': 'true' }, label),
  )
  const ctx = context2d(snow)
  const tick = (time: number) => {
    ctx.clearRect(0, 0, FLURRY.w, FLURRY.h)
    drawSnow(ctx, FLURRY.w, FLURRY.h, calm.matches ? 0 : time, 1.2)
  }
  tick(0)
  return { el: frameOf(button), button, tick }
}

export type Theater = {
  video: NatalVideo
  /** What plays, for screen readers. */
  label: string
  /** A line under the screen. */
  caption: string
  /** Written big over the screen, where an upright phone has the sky to spare. */
  mark?: string | null
  /** The cover's frame, which the theater's grows out of. */
  from?: HTMLElement
  onClose: () => void
}

/**
 * The theater, over the whole of `root`: call it inside the press that asks
 * for it, which is what lets our own files start with sound. YouTube's player
 * plays lying down however the phone is held; our files turn with it. A video
 * that doesn't load leaves a line, a way to try again and the links; one that
 * isn't public yet, a "coming soon" in the winter night, never YouTube's own
 * error. Esc, Backspace and the × close it, Space pauses a file.
 */
export const openTheater = (root: HTMLElement, under: Input, { video, label, caption, mark, from, onClose }: Theater) => {
  const w = teaserWords().video
  const { input, close: closeLayer } = under.layer()
  const portrait = matchMedia('(orientation: portrait)')
  const x = h('button', { class: 'nv-close', type: 'button', 'aria-label': w.close, title: w.close }, '×')
  const channel = channelLink()
  const watch = video.kind === 'youtube' ? linkButton(`https://www.youtube.com/watch?v=${video.id}`, 'nv-watch', w.onYoutube) : null
  const again = h('button', { class: 'btn', type: 'button' }, w.retry)
  const screen = h('div', { class: 'nv-screen' })
  const frame = frameOf(screen)
  const night = h('canvas', { class: 'nv-night', 'aria-hidden': 'true' })
  const el = h(
    'div',
    { class: 'screen nv-theater', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, style: decoration() },
    night,
    h('i', { class: 'nv-lights', 'aria-hidden': 'true' }),
    h('div', { class: 'nv-show' }, mark && h('span', { class: 'nv-sky-mark', 'aria-hidden': 'true' }, mark), frame, h('div', { class: 'nv-under' }, h('p', { class: 'nv-caption' }, caption), h('div', { class: 'nv-links' }, watch, channel.el))),
    x,
  )
  const ctx = context2d(night)
  const scene = createTheater()
  let file: HTMLVideoElement | null = null
  let nav: ReturnType<typeof menu> | null = null
  /** Lets go of the player on screen: its listeners, its download. */
  let drop = () => {}
  let closed = false

  /** The buttons on screen, the × selected first; `again` only once the video failed, YouTube's link only to a video that's out. */
  const bind = (state: 'playing' | 'failed' | 'soon') => {
    nav?.off()
    const failed = state === 'failed'
    if (watch) watch.hidden = state === 'soon'
    const rows = [...(failed ? [{ el: again, run: start }] : []), ...(watch && state !== 'soon' ? [{ el: watch, run: openTab(watch) }] : []), channel, { el: x, run: close }]
    const buttons: HTMLElement[] = rows.map((r) => r.el)
    nav = menu(input, buttons, (i) => (playSfx('select'), rows[i]!.run()), { space: false, initial: failed ? 0 : rows.length - 1 })
    followFocus(buttons, nav.focus)
  }

  const fail = () => {
    drop()
    screen.replaceChildren(h('div', { class: 'nv-failed', role: 'status' }, h('p', {}, w.failed), again))
    bind('failed')
  }

  /** The video isn't public yet: opening the theater again asks again. */
  const soon = () => {
    drop()
    const still = h('img', { class: 'nv-still', src: assetUrl(STILLS.wide), alt: '' })
    screen.replaceChildren(still, h('i', { class: 'nv-lights', 'aria-hidden': 'true' }), h('div', { class: 'nv-soon', role: 'status' }, h('b', {}, w.soon), h('span', {}, w.soonLead)))
    bind('soon')
  }

  /** The cover's still over the player until it has something to show, so the screen never blinks. */
  const curtain = (side: keyof typeof STILLS) => {
    const still = h('img', { class: 'nv-still nv-curtain', src: assetUrl(STILLS[side]), alt: '' })
    return { still, lift: () => still.classList.add('up') }
  }

  const playYoutube = (id: string) => {
    const { still, lift } = curtain('wide')
    const query = new URLSearchParams({ playsinline: '1', rel: '0', hl: LOCALES[locale()].tag, enablejsapi: '1', origin: location.origin })
    const player = h('iframe', {
      class: 'nv-player',
      src: `https://www.youtube.com/embed/${id}?${query}`,
      title: label,
      allow: 'encrypted-media; picture-in-picture',
      allowfullscreen: true,
      // YouTube refuses to play without knowing the site it's on (its error 153).
      referrerpolicy: 'strict-origin-when-cross-origin',
    })
    // A frame that fails to load looks loaded from outside: only an answer from the player says it's there.
    const call = setInterval(() => HELLO.forEach((line) => player.contentWindow?.postMessage(line, 'https://www.youtube.com')), 300)
    const late = setTimeout(fail, PLAYER_WAIT_MS)
    let word: ReturnType<typeof setTimeout> | undefined
    let refused = false
    /** The player won't play it: its error stays under the cover until we know whether the video is out. */
    const refuse = () => {
      refused = true
      clearTimeout(word)
      still.classList.remove('up')
      void askUnpublished(id).then((unpublished) => {
        // Closed, or started over, while YouTube answered.
        if (player.isConnected) (unpublished ? soon : fail)()
      })
    }
    const hear = (e: MessageEvent) => {
      if (e.source !== player.contentWindow || e.origin !== 'https://www.youtube.com') return
      const says = playerSays(e.data)
      if (says === null || refused) return
      clearInterval(call)
      clearTimeout(late)
      if (says === 'plays') lift()
      else if (says === 'up') word = setTimeout(lift, WORD_WAIT_MS)
      else refuse()
    }
    window.addEventListener('message', hear)
    drop = () => {
      clearInterval(call)
      clearTimeout(late)
      clearTimeout(word)
      window.removeEventListener('message', hear)
      player.remove()
      drop = () => {}
    }
    screen.replaceChildren(player, still)
  }

  /** Points a file at the cut for how the screen is held. */
  const aim = (to: HTMLVideoElement, files: { wide: string; tall: string }) => {
    const side = portrait.matches ? 'tall' : 'wide'
    el.classList.toggle('nv-tall', side === 'tall')
    to.poster = assetUrl(STILLS[side])
    to.src = files[side]
  }

  const playFile = (files: { wide: string; tall: string }) => {
    const player = h('video', { class: 'nv-player', controls: true, playsinline: true, 'aria-label': label })
    player.muted = settings().muted
    player.onerror = fail
    file = player
    drop = () => {
      player.onerror = null
      player.pause()
      player.removeAttribute('src')
      player.load()
      file = null
      drop = () => {}
    }
    aim(player, files)
    screen.replaceChildren(player)
    // Refused (a phone saving power): it waits on its own controls. A file that can't play says so through `error`.
    player.play().catch(() => {})
  }

  function start() {
    drop()
    if (video.kind === 'youtube') playYoutube(video.id)
    else playFile(video)
    bind('playing')
  }

  /** The phone turned: our file's other cut, from where this one was. The browser's own full screen keeps its file. */
  const turn = () => {
    if (!file || video.kind !== 'files' || document.fullscreenElement === file) return
    const turned = file
    const at = turned.ended ? 0 : turned.currentTime
    const playing = !turned.paused && !turned.ended
    aim(turned, video)
    turned.addEventListener('loadedmetadata', () => (turned.currentTime = at), { once: true })
    if (playing) turned.play().catch(() => {})
  }
  portrait.addEventListener('change', turn)

  const offKeys = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace') close()
    // A focused video takes Space by itself.
    else if (key === 'Space' && file && document.activeElement !== file) void (file.paused ? file.play().catch(() => {}) : file.pause())
  })

  const dispose = () => {
    if (closed) return
    closed = true
    theaters--
    drop()
    portrait.removeEventListener('change', turn)
    nav?.off()
    offKeys()
    closeLayer()
    scene.dispose()
    el.remove()
  }

  function close() {
    if (closed) return
    dispose()
    onClose()
  }

  /** The frame grows out of the cover's. */
  const grow = () => {
    const a = from?.getBoundingClientRect()
    const b = frame.getBoundingClientRect()
    if (!a || calm.matches || b.width === 0) return
    const dx = ((a.left + a.width / 2 - b.left - b.width / 2) / b.width) * 100
    const dy = ((a.top + a.height / 2 - b.top - b.height / 2) / b.height) * 100
    frame.animate([{ transform: `translate(${dx}%, ${dy}%) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
  }

  const tick = (time: number) => {
    const wide = Math.ceil(el.clientWidth / NIGHT_PX)
    const tall = Math.ceil(el.clientHeight / NIGHT_PX)
    if (wide === 0 || tall === 0) return
    if (night.width !== wide || night.height !== tall) {
      night.width = wide
      night.height = tall
    }
    scene.paint(ctx, wide, tall, calm.matches ? 0 : time)
  }

  theaters++
  root.append(el)
  tick(0)
  start()
  grow()
  x.focus({ preventScroll: true })
  return { dispose, tick }
}
