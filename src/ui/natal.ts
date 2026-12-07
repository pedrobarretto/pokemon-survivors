import { assetUrl } from '../assets'
import { CHRISTMAS } from '../data/christmas'
import { natalVideo } from '../data/christmasVideo'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { hash2 } from '../engine/rng'
import { daysToChristmas } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { formatDay, t } from '../i18n'
import { teaserWords } from '../i18n/natal/teaser'
import { chaletIcon, drawSnow, flakeIcon, presentIcon, presentSprite, type Wrap } from '../render/natalArt'
import { baubleUrl } from '../render/natalTheater'
import { drawPokemon, loadedSprites, loadSpecies, portraitUrl } from '../render/sprites'
import { h, later } from './dom'
import { channelLink, followFocus, openTheater, videoCover } from './natalVideo'
import { natalToday, today } from './save'
import { hint, menu, type Screen } from './screens'
import './natal.css'

/**
 * Natal 2026 in the lobby before it opens (`game/christmas.ts`): the Hoje
 * card counting down, the present's tag beside the lobby's Pokémon and the
 * preview sheet both open. Switched on by the Brasília day alone, never the
 * network. From the opening day on the card only says the event is open and
 * the teaser's other pieces (the present, the first snow, the Realm's
 * construction site) are gone: the event's own fronts take it from there.
 */

/** Delibird, the event's face. */
const DELIBIRD = 225

/** Whether the lobby shows Natal's card today: counting down, or open. */
export const natalCardShows = () => {
  const standing = natalToday()
  return standing === 'teaser' || standing === 'open'
}

/** Whether today is a countdown day: the present stands in the lobby and the first snow falls on the meadow. */
export const natalTeasing = () => natalToday() === 'teaser'

/** Days until the opening on the missions' clock; null from the opening day on. */
const countdown = () => daysToChristmas(brasiliaDay(today()))

/** The Hoje card: Delibird's face over the days left and the opening day; from that day on, that the event is open. */
export const natalCard = () => {
  const w = teaserWords()
  const days = countdown()
  const el = h(
    'button',
    { class: 'arc-card lobby-day natal', type: 'button' },
    h('span', { class: 'lobby-day-icon' }, h('img', { class: 'lobby-natal-face', src: portraitUrl(DELIBIRD), alt: '' })),
    h('span', { class: 'lobby-day-text' }, h('b', {}, w.name), h('small', {}, days === null ? w.open : w.countdown(days))),
    days === null ? null : h('em', { class: 'lobby-badge natal-date' }, formatDay(CHRISTMAS.from)),
  )
  el.setAttribute('aria-label', days === null ? `${w.name}: ${w.open}` : w.countdownFull(days))
  return el
}

/** The event's video now, on the missions' clock (`NATAL_VIDEO`). */
const videoNow = () => natalVideo(natalToday(), today())

/** Whether the lobby shows the video's card: with the event open, and a video to show. */
export const natalVideoCardShows = () => natalToday() === 'open' && videoNow() !== null

/** The video's Hoje card (the trailer, or the teaser until it's out), which opens the sheet with its cover: the open event's own card goes to the chalet. */
export const natalVideoCard = () => {
  const w = teaserWords()
  const piece = videoNow()?.piece ?? 'trailer'
  return h(
    'button',
    { class: 'arc-card lobby-day natal natal-trailer', type: 'button', 'aria-label': w.video[piece] },
    h('span', { class: 'lobby-day-icon' }, h('img', { class: 'lobby-natal-bauble', src: baubleUrl(), alt: '' })),
    h('span', { class: 'lobby-day-text' }, h('b', {}, w.video.cards[piece]), h('small', {}, w.sheet.openTitle)),
  )
}

/** The present beside the lobby's Pokémon: a button over its art (drawn with the cast, `castPainter`) wearing its tag. */
export const presentButton = () => {
  const w = teaserWords()
  return h('button', { class: 'lobby-present', type: 'button', hidden: true, 'aria-label': w.present }, h('span', { class: 'lobby-present-tag' }, w.tag(formatDay(CHRISTMAS.from))))
}

/* ---------------- The preview sheet ---------------- */

/** The sheet's picture (art px), drawn at 2× or 3× by its CSS. */
const HERO = { w: 176, h: 112 } as const

const SKY = ['#18244f', '#1c2a5e', '#22336c', '#293d7b', '#30478a', '#3a5499'] as const

/** The presents on the snow by the chalet (art px, each one's feet), back to front. */
const PRESENTS: readonly { wrap: Wrap; x: number; y: number }[] = [
  { wrap: 'green', x: 120, y: 101 },
  { wrap: 'blue', x: 153, y: 104 },
  { wrap: 'red', x: 124, y: 110 },
]

/** How far left the presents and Delibird stand once the chalet's site is gone from the picture: its middle. */
const ALONE = -56

/**
 * The picture: a snowy night, presents on the snow and Delibird beside them,
 * by the chalet going up while the lobby counts down (`chalet` null from the
 * opening day on: the site is gone from the plaza too).
 */
const paintHero = (ctx: CanvasRenderingContext2D, chalet: HTMLImageElement | null, time: number) => {
  const { w, h: tall } = HERO
  const dx = chalet ? 0 : ALONE
  SKY.forEach((color, i) => {
    ctx.fillStyle = color
    ctx.fillRect(0, i * 15, w, 15)
  })
  ctx.fillStyle = '#dfeaff'
  for (let i = 0; i < 16; i++) if ((time * 0.6 + i * 1.7) % 5 < 4.2) ctx.fillRect(Math.floor(hash2(i, 1, 77) * w), Math.floor(hash2(i, 2, 77) * 70), 1, 1)
  // The snow on the ground: a far drift, then the near field with a few shaded dips.
  ctx.fillStyle = '#c4d6ee'
  ctx.fillRect(0, 86, w, 5)
  ctx.fillStyle = '#eef4fc'
  ctx.fillRect(0, 90, w, tall - 90)
  ctx.fillStyle = '#d9e6f6'
  for (let i = 0; i < 7; i++) ctx.fillRect(Math.floor(hash2(i, 3, 77) * (w - 14)), 94 + Math.floor(hash2(i, 4, 77) * 16), 8 + Math.floor(hash2(i, 5, 77) * 8), 1)
  if (chalet?.complete && chalet.naturalWidth > 0) ctx.drawImage(chalet, 1, 105 - chalet.naturalHeight)
  ctx.fillStyle = '#c4d6ee'
  for (const p of PRESENTS) ctx.fillRect(p.x + dx - 1, p.y - 1, 17, 2)
  const bird = loadedSprites(DELIBIRD)
  const draws = [
    ...PRESENTS.map((p) => ({ y: p.y, draw: () => ctx.drawImage(presentSprite(p.wrap), p.x + dx, p.y - presentSprite(p.wrap).height) })),
    { y: 106, draw: () => bird && drawPokemon(ctx, bird, 'Idle', 0, time, 145 + dx, 107) },
  ]
  draws.sort((a, b) => a.y - b.y)
  for (const d of draws) d.draw()
  drawSnow(ctx, w, tall, time, 1.8)
}

/** The opening day as the teaser writes it, the same in every language: `12.12`. */
const dayMark = () => {
  const [, month, day] = CHRISTMAS.from.split('-')
  return `${day}.${month}`
}

/**
 * The preview sheet the card and the present open: the event's video
 * (`natalVideo`: its cover, and the channel's button) or, with none, the
 * picture; the days left and three hints of what's coming, with no spoilers.
 * From the opening day on it only says the event is open and until when.
 */
export const natalScreen = (root: HTMLElement, input: Input, close: () => void): Screen => {
  const w = teaserWords()
  const days = countdown()
  const from = formatDay(CHRISTMAS.from)
  const title = days === null ? w.sheet.openTitle : w.sheet.title
  const ok = h('button', { class: 'btn confirm', type: 'button' }, w.sheet.close)
  const x = h('button', { class: 'natal-close', type: 'button', 'aria-label': w.sheet.close, title: w.sheet.close }, '×')
  const lead = days === null ? w.sheet.openLead(from, formatDay(CHRISTMAS.to)) : w.sheet.lead(from)
  const video = videoNow()
  const watch = w.video[video?.piece ?? 'teaser']
  const mark = days === null ? null : dayMark()
  const cover = video && videoCover(watch, mark)
  const channel = video && channelLink()
  const hero = h('canvas', { class: 'natal-hero-art', width: HERO.w, height: HERO.h, 'aria-hidden': 'true' })
  const hintRow = (icon: string, text: string) => h('li', {}, h('img', { src: icon, alt: '' }), h('span', {}, text))
  const el = h(
    'div',
    { class: 'screen dim' },
    h(
      'div',
      { class: 'dialog box pop natal-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      x,
      h(
        'div',
        { class: 'natal-body' },
        cover?.el ?? h('div', { class: 'natal-hero' }, hero, days === null ? null : h('span', { class: 'natal-mark', 'aria-hidden': 'true' }, dayMark())),
        h(
          'div',
          { class: 'natal-words' },
          h('div', { class: 'dialog-title natal-title' }, title),
          days === null ? null : h('p', { class: 'natal-count' }, w.countdownFull(days)),
          h('p', { class: 'natal-lead' }, lead),
          days === null ? null : h('ul', { class: 'natal-hints' }, hintRow(flakeIcon(), w.sheet.snow), hintRow(chaletIcon(), w.sheet.chalet), hintRow(presentIcon(), w.sheet.presents)),
        ),
      ),
      h('div', { class: 'buttons' }, channel?.el, ok),
      hint(t().account.hintKeys, t().account.hintTouch),
    ),
  )
  const chalet = days === null ? null : new Image()
  if (!cover) {
    if (chalet) chalet.src = assetUrl('realm/natal-site.png')
    void loadSpecies(DELIBIRD).catch(() => {})
  }
  const ctx = context2d(hero)
  let closed = false
  const leave = () => {
    if (closed) return
    playSfx('select')
    dispose()
    later(close)
  }
  x.addEventListener('click', leave)
  let theater: ReturnType<typeof openTheater> | null = null
  const play = () => {
    if (!video || theater) return
    playSfx('select')
    const onClose = () => {
      theater = null
      playSfx('select')
      cover?.button.focus({ preventScroll: true })
    }
    theater = openTheater(root, input, { video, label: watch, caption: days === null ? lead : w.countdownFull(days), mark, from: cover?.el, onClose })
  }
  const rows: { el: HTMLElement; run: () => void }[] = [...(cover && channel ? [{ el: cover.button, run: play }, channel] : []), { el: ok, run: leave }]
  const buttons = rows.map((r) => r.el)
  const nav = menu(input, buttons, (i) => rows[i]!.run())
  followFocus(buttons, nav.focus)
  const offKeys = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && leave())
  function dispose() {
    closed = true
    theater?.dispose()
    nav.off()
    offKeys()
    el.remove()
  }
  root.append(el)
  const tick = (time: number) => {
    if (theater) theater.tick(time)
    else if (cover) cover.tick(time)
    else paintHero(ctx, chalet, time)
  }
  tick(0)
  return { el, dispose, tick }
}
