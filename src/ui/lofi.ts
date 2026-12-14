import type { Input } from '../engine/input'
import { context2d } from '../engine/pixelart'
import { locale, t } from '../i18n'
import { lofiPainter, sceneCount } from '../render/lofi'
import { h } from './dom'
import type { Screen } from './screens'
import './lofi.css'

const mixes = [
  { id: '2DVpys50LVE', title: 'Poké & Chill' },
  { id: 'LN3Id0ZkiZo', title: 'Kanto & Johto' },
]

const words = {
  pt: ['Pasto', 'Praia', 'Neve', 'Cidade', 'Janela flutuante', 'Janela indisponível'],
  en: ['Meadow', 'Beach', 'Snow', 'City', 'Picture-in-picture', 'Window unavailable'],
  es: ['Pradera', 'Playa', 'Nieve', 'Ciudad', 'Ventana flotante', 'Ventana no disponible'],
  fr: ['Prairie', 'Plage', 'Neige', 'Ville', 'Fenêtre flottante', 'Fenêtre indisponible'],
  zh: ['草原', '海灘', '雪地', '城市', '子母畫面', '無法開啟視窗'],
  zhHans: ['草原', '海滩', '雪地', '城市', '画中画', '无法打开窗口'],
} as const

let active = false
export const lofiPlaying = () => active

export const openLofi = (root: HTMLElement, input: Input, onClose: () => void): Screen => {
  const labels = words[locale()]
  const canvas = h('canvas', { width: 320, height: 180 })
  const paint = lofiPainter(context2d(canvas))
  const button = (text: string, onclick: () => void) => h('button', { type: 'button', onclick }, text)
  const frame = h('iframe', { title: 'YouTube • Lo-fi', allow: 'autoplay; encrypted-media; fullscreen', referrerpolicy: 'strict-origin-when-cross-origin' })
  const watch = h('a', { target: '_blank', rel: 'noopener noreferrer' }, 'YouTube ↗')
  const stations = mixes.map(({ title }, i) => button(title, () => tune(i)))
  function tune(index: number) {
    const { id } = mixes[index]!
    const playlist = [...mixes.slice(index + 1), ...mixes.slice(0, index)].map(m => m.id).join(',')
    frame.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&loop=1&playsinline=1&playlist=' + playlist
    watch.href = 'https://www.youtube.com/watch?v=' + id
    stations.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)))
  }

  let scene = 0
  let started = performance.now()
  const maps = labels.slice(0, sceneCount).map((name, i) => button(name, () => visit(i)))
  function visit(index: number) {
    scene = index
    started = performance.now()
    canvas.setAttribute('aria-label', labels[index]!)
    maps.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)))
  }

  // Drive the drawing from the visible window even when the game tab is hidden.
  const api = (window as Window & { documentPictureInPicture?: { requestWindow(options: { width: number; height: number }): Promise<Window> } }).documentPictureInPicture
  // Video PiP browsers can mirror the canvas, without capturing the YouTube player.
  const video = h('video', { playsinline: true })
  video.muted = true
  const videoPip = document.pictureInPictureEnabled && typeof canvas.captureStream === 'function'
  let stream: MediaStream | null = null
  function stopVideo() {
    stream?.getTracks().forEach(track => track.stop())
    stream = null
    video.srcObject = null
    pip.disabled = false
  }
  video.addEventListener('leavepictureinpicture', stopVideo)
  let floating: Window | null = null
  let mirror: CanvasRenderingContext2D | null = null
  let timer = 0
  let closed = false
  function draw() {
    const seconds = (performance.now() - started) / 1000
    if (seconds >= 32) visit((scene + 1) % sceneCount)
    paint(scene, seconds % 32)
    mirror?.drawImage(canvas, 0, 0)
  }
  function animate() {
    draw()
    timer = (floating ?? window).setInterval(draw, 1000 / 24)
  }
  const pip = button(labels[4], async () => {
    if (floating) return
    pip.disabled = true
    try {
      if (!api) {
        stream = canvas.captureStream(24)
        video.srcObject = stream
        await video.play()
        if (!closed) await video.requestPictureInPicture()
        return
      }
      const win = await api.requestWindow({ width: 480, height: 270 })
      if (closed) return win.close()
      const copy = win.document.createElement('canvas')
      copy.width = canvas.width
      copy.height = canvas.height
      win.document.body.style.cssText = 'margin:0;background:#16132d'
      copy.style.cssText = 'display:block;width:100vw;height:100vh;object-fit:contain;image-rendering:pixelated'
      win.document.body.append(copy)
      mirror = context2d(copy)
      window.clearInterval(timer)
      floating = win
      animate()
      win.addEventListener('pagehide', () => {
        win.clearInterval(timer)
        floating = mirror = null
        pip.disabled = false
        if (!closed) animate()
      }, { once: true })
    } catch {
      stopVideo()
      pip.textContent = labels[5]
      pip.disabled = false
    }
  })
  const back = button('‹ ' + t().mart.back, close)
  const el = h('dialog', { class: 'lofi', 'aria-label': 'Lo-fi', oncancel: e => { e.preventDefault(); close() } },
    h('header', {}, back, h('strong', {}, 'Lo-fi'), api || videoPip ? pip : null),
    h('div', { class: 'lofi-body' },
      h('section', {}, canvas, h('div', {}, ...maps)),
      h('section', {}, frame, h('div', {}, ...stations), watch),
    ),
  )
  const off = input.onKey(key => {
    if (key === 'Escape' || key === 'Backspace') close()
  })
  function dispose() {
    if (closed) return
    closed = true
    active = false
    off()
    const clock = floating ?? window
    clock.clearInterval(timer)
    if (document.pictureInPictureElement === video) void document.exitPictureInPicture().catch(() => {})
    stopVideo()
    floating?.close()
    el.close()
    el.remove()
  }
  function close() {
    if (closed) return
    dispose()
    onClose()
  }
  active = true
  root.append(el)
  el.showModal()
  visit(0)
  animate()
  tune(0)
  return { el, dispose }
}
