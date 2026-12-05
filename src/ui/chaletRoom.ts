import { accountHandle } from '../account'
import { boxOpened, chaletBlock, chaletEggsFound, chaletNow, chaletStanding, chaletStep, fetchChalet, foundChaletEgg, onChalet } from '../chalet'
import { CHALET_BOXES, GOLDEN_BOX, chaletPrize, isChaletBox, type ChaletBoxId } from '../data/chaletGifts'
import { CHALET_EGGS, isChaletEgg, type ChaletEggId } from '../data/chaletRoom'
import { CHRISTMAS } from '../data/christmas'
import type { Spot, SpotKind } from '../data/realmMap'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { blizzardHuntShows } from '../game/blizzardHunt'
import { brasiliaDay } from '../game/day'
import { tierRank } from '../game/supporters'
import { formatDay, formatNumber } from '../i18n'
import { bossWords } from '../i18n/natal/bosses'
import { chaletWords } from '../i18n/natal/chalet'
import { economyWords } from '../i18n/natal/economy'
import { linkWords } from '../i18n/natal/links'
import { natalIconUrl, presentIconUrl } from '../natalIcons'
import { playNow } from '../radioRules'
import { radio, setRadio } from '../radio'
import { wireChaletFakes } from '../realm/chaletFakes'
import { chaletView } from '../realm/chaletView'
import { SNORLAX_POKES, chaletOpenedFx, playChaletEgg } from '../render/chaletArt'
import { fetchWall } from '../supporters'
import { openChaletGift } from './chaletOpen'
import { prizeView } from './chaletPrize'
import { dialogue, emotionUrl, type Speaker } from './dialogue'
import { h, later } from './dom'
import { blizzardHuntCount } from './natalBosses'
import { presentWallet, presentsBalance } from './natalEconomy'
import { today } from './save'
import type { Screen } from './screens'
import { toast } from './toasts'
import './chalet.css'

/**
 * The Chalé do Delibird inside the Poké Realm's screen (`ui/realm.ts` hands
 * the chalet's spots over to these): what each spot is called and does (a
 * present opens its scene, an easter egg plays, Delibird talks, his sack
 * opens the Presentes de Natal sheet), and the strip that keeps the player's
 * progress in sight, with its doors to the sack and the Caça da Nevasca.
 */

/** The chalet's own spot kinds. */
export type ChaletSpotKind = 'present' | 'chaletEgg' | 'chaletHost' | 'chaletSack'

export const isChaletKind = (kind: SpotKind): kind is ChaletSpotKind => kind === 'present' || kind === 'chaletEgg' || kind === 'chaletHost' || kind === 'chaletSack'

const boxOf = (spot: Spot): ChaletBoxId | null => (isChaletBox(spot.id) ? spot.id : null)
const eggOf = (spot: Spot): ChaletEggId | null => (isChaletEgg(spot.id) ? spot.id : null)

/** A span of time as the strip counts it down: `5h 12min`, `12min 40s`. */
const span = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  return hours > 0 ? `${hours}h ${String(mins).padStart(2, '0')}min` : `${mins}min ${String(s % 60).padStart(2, '0')}s`
}

/** The golden present's day as the labels write it. */
const goldenDay = () => formatDay(CHRISTMAS.chalet.golden)

/** What a chalet spot's label (and its prompt) says, by what the player's own chalet holds. */
export const chaletSpotLabel = (spot: Spot): string => {
  const w = chaletWords().spots
  if (spot.kind === 'chaletHost') return w.host
  if (spot.kind === 'chaletSack') return economyWords().card.name
  const egg = eggOf(spot)
  if (egg) return w.eggs[egg]
  const box = boxOf(spot)
  if (!box) return w.open
  const blocked = chaletBlock(box)
  if (box === GOLDEN_BOX) return blocked === 'opened' ? w.goldenOpened : blocked === 'locked' ? `${w.golden} · ${w.goldenLocked}` : w.golden
  return blocked === 'opened' ? w.opened : blocked === 'today' ? w.tomorrow : w.open
}

/* ---------------- Delibird ---------------- */

const HOST_DEX = 225
const SEEN = 'ps:chaletSeen'

const hostSpeaker = (): Speaker => ({
  name: chaletWords().spots.host,
  color: '#c83030',
  portrait: (emotion) => h('img', { src: emotionUrl(HOST_DEX, emotion), alt: '', width: 40, height: 40 }),
})

const seen = () => {
  try {
    return localStorage.getItem(SEEN) !== null
  } catch {
    return true
  }
}

const markSeen = () => {
  try {
    localStorage.setItem(SEEN, '1')
  } catch {
    // It explains again next time.
  }
}

const pick = <T>(lines: readonly T[]) => lines[Math.floor(Math.random() * lines.length)]!

/**
 * What the Realm's screen lends the chalet: where sheets open, how they
 * close, the room's clock (s), the way to tell the relay a secret was used
 * (the Estampas hang on what it saw, `natal:egg:<id>`), and the sack's door:
 * the Presentes de Natal sheet.
 */
export type ChaletHost = {
  root: HTMLElement
  input: Input
  openSub: (make: (root: HTMLElement) => Screen) => void
  closeSub: () => void
  clock: () => number
  secret: (id: ChaletEggId) => void
  sack: () => void
}

/** Delibird talks: the house's rules the first time, then where the player's presents stand. */
const hostTalk = (host: ChaletHost) => {
  const w = chaletWords().host
  const s = chaletStanding()
  const first = !seen()
  const found = chaletEggsFound().length
  const now = s.golden === 'ready' ? w.golden : s.today ? w.today : s.left === 0 && s.golden === 'opened' ? w.done : w.tomorrow
  const lines = first ? w.first : [pick(now), ...(found > 0 ? [w.eggs(found, CHALET_EGGS.length)] : [])]
  host.openSub((r) =>
    dialogue(r, host.input, {
      speaker: hostSpeaker(),
      lines: lines.map((text, i) => ({ text, emotion: i === 0 ? 'Happy' : 'Joyous' })),
      onDone: () =>
        later(() => {
          markSeen()
          host.closeSub()
        }),
    }),
  )
}

/**
 * The trainer just walked into the chalet: the API is asked for the day's
 * truth, the funnel hears of it, and the first time Delibird comes over to
 * explain the house (`idle`: nothing else is open over the room).
 */
export const chaletArrived = (host: ChaletHost, idle: () => boolean) => {
  inside = host
  wireChaletFakes()
  void fetchChalet()
  chaletStep('inside')
  if (!seen()) later(() => idle() && hostTalk(host))
}

/* ---------------- Easter eggs ---------------- */

/** The names on the stockings: the wall's biggest supporters (by tier, then the wall's own order), five at most. */
const stockingNames = async () => {
  const wall = await fetchWall()
  const top = [...(wall?.entries ?? [])].sort((a, b) => tierRank(b.tier) - tierRank(a.tier)).slice(0, 5)
  return top.map((e) => (e.handle ? `@${e.handle}` : e.name))
}

const useEgg = (id: ChaletEggId, host: ChaletHost) => {
  const w = chaletWords().eggs
  const say = (text: string, ms = 3600) => toast(host.root, text, ms, 'chaletEgg')
  const big = playChaletEgg(id, host.clock())
  switch (id) {
    case 'snorlax':
      playSfx(big ? 'select' : 'move')
      say(big ? w.snorlaxAwake : pick(w.snorlax), big ? 4200 : 2200)
      // Only waking it counts as finding it.
      if (!big) return
      break
    case 'ditto':
      say(w.ditto)
      break
    case 'kecleon':
      say(w.kecleon)
      break
    case 'globe':
      say(w.globe)
      break
    case 'radio': {
      const state = radio()
      if (state.on) say(w.radioOff)
      else {
        setRadio(state.queue.includes('chalet') || state.queue.length === 0 ? playNow(state, 'chalet') : { ...state, on: true })
        say(w.radio)
      }
      break
    }
    case 'list': {
      const handle = accountHandle()
      say(handle ? w.list(`@${handle}`) : w.listGuest, 4200)
      break
    }
    case 'cookies':
      say(chaletView().eaten >= 1 ? w.cookiesGone : w.cookies)
      break
    case 'stockings':
      void stockingNames().then((names) => say(names.length ? w.stockings(names.join(', ')) : w.stockingsEmpty, 5200))
      break
  }
  // The relay hears of every use, not only the first on this device: it's what vouches for the secret's Estampa.
  host.secret(id)
  if (foundChaletEgg(id)) {
    playSfx('treeBell')
    later(() => toast(host.root, w.found(chaletEggsFound().length, CHALET_EGGS.length), 3000, 'chaletFound', 'shiny'))
  }
}

/** The chalet the trainer last walked into, for the dev console. */
let inside: ChaletHost | null = null

/** Dev (`ps.chalet('egg', id)`): plays an easter egg in the chalet the trainer is in, as using its spot would; whether there's one. */
export const devChaletEgg = (id: ChaletEggId) => (inside ? (useEgg(id, inside), true) : false)

/* ---------------- Using a spot ---------------- */

/** A chalet spot used (E, or a tap on its prompt). */
export const useChaletSpot = (spot: Spot, host: ChaletHost) => {
  if (spot.kind === 'chaletHost') return hostTalk(host)
  if (spot.kind === 'chaletSack') return host.sack()
  const egg = eggOf(spot)
  if (egg) return useEgg(egg, host)
  const box = boxOf(spot)
  if (!box) return
  const w = chaletWords()
  const blocked = chaletBlock(box)
  // A box that can't be opened says why on the spot; the scene is for the ones that can.
  if (blocked === 'opened') return void toast(host.root, w.block.opened(prizeView(chaletPrize(box)).name), 3600, 'chalet')
  if (blocked === 'today') return void toast(host.root, w.block.today(span(chaletNow().nextMs)), 3600, 'chalet')
  if (blocked === 'locked') return void toast(host.root, w.block.locked(goldenDay()), 3600, 'chalet')
  if (blocked === 'closed') return void toast(host.root, w.block.closed, 3600, 'chalet')
  host.openSub((r) => openChaletGift(r, host.input, { box, close: host.closeSub, opened: (b) => chaletOpenedFx(b, host.clock()) }))
}

/** Whether `box` is still wrapped (the room's prompt glows for those). */
export const boxWaits = (spot: Spot) => {
  const box = boxOf(spot)
  return box !== null && !boxOpened(box) && chaletBlock(box) === null
}

/* ---------------- The strip ---------------- */

/**
 * The player's presents, always in sight inside the chalet: how many of the
 * fourteen are open, whether today's waits (or how long until the next), the
 * golden one's day, and the chalet's last days once the event is over. Beside
 * it, its doors: Delibird's sack with the presents left to spend (the event's
 * currency; the Presentes de Natal sheet) and the Caça da Nevasca with how
 * many winter bosses fell (on the days it shows). `sync(inside)` shows it in
 * the chalet only; it counts down on its own.
 */
export const chaletHud = (doors: { sack: () => void; hunt: () => void }) => {
  const count = h('b', { class: 'chalet-hud-count' })
  const line = h('span', { class: 'chalet-hud-line' })
  const golden = h('small', { class: 'chalet-hud-golden' })
  const strip = h('div', { class: 'chalet-hud box', role: 'status' }, h('img', { src: presentIconUrl(), alt: '' }), h('span', { class: 'chalet-hud-text' }, h('span', { class: 'chalet-hud-top' }, count, line), golden))
  const wallet = presentWallet()
  const press = (run: () => void) => () => (playSfx('select'), run())
  const sack = h('button', { class: 'chalet-door box', type: 'button', onclick: press(doors.sack) }, h('img', { class: 'chalet-door-icon', src: natalIconUrl('lootSack'), alt: '' }), wallet.el)
  const huntCount = h('b', {})
  // The level's chip, for the hunt's second lap (hidden until that lap shows).
  const huntLevel = h('small', { class: 'difficulty-tag nightmare chalet-door-level hidden' })
  const hunt = h('button', { class: 'chalet-door hunt box', type: 'button', onclick: press(doors.hunt) }, h('img', { class: 'chalet-door-icon', src: natalIconUrl('neverMeltIce'), alt: '' }), h('span', { class: 'chalet-door-name' }, bossWords().hunt), huntLevel, huntCount)
  const el = h('div', { class: 'chalet-bar hidden' }, strip, h('div', { class: 'chalet-doors' }, sack, hunt))
  let shown = false
  const paint = () => {
    const w = chaletWords().hud
    const now = chaletNow()
    const s = chaletStanding()
    const opened = CHALET_BOXES.length - s.left
    strip.setAttribute('aria-label', w.label)
    count.textContent = w.count(opened, CHALET_BOXES.length)
    const text = !now.known ? w.loading : s.golden === 'ready' ? w.golden : s.today ? w.today : s.left === 0 ? w.done : w.next(span(now.nextMs))
    if (line.textContent !== text) line.textContent = text
    strip.classList.toggle('waits', now.known && (s.today || s.golden === 'ready'))
    const last = s.days <= 7 && s.left > 0 ? w.lastDays(s.days) : null
    const gold = s.golden === 'opened' ? w.goldenDone : s.golden === 'locked' ? w.goldenDay(goldenDay()) : null
    const under = [gold, last].filter((v): v is string => v !== null).join(' · ')
    if (golden.textContent !== under) golden.textContent = under
    golden.classList.toggle('hidden', under === '')
    // The doors: what's left to spend, and how the hunt stands (only on the days it shows).
    wallet.update()
    const sackLabel = linkWords().sack.door(formatNumber(presentsBalance().left))
    if (sack.getAttribute('aria-label') !== sackLabel) (sack.setAttribute('aria-label', sackLabel), (sack.title = sackLabel))
    const hunting = blizzardHuntShows(brasiliaDay(today()))
    hunt.classList.toggle('hidden', !hunting)
    if (hunting) {
      // The second lap's count once it shows, in Nightmare's color.
      const { lap, hunted, total, level } = blizzardHuntCount()
      const tally = bossWords().count(hunted, total)
      const huntLabel = lap === 'nightmare' ? linkWords().hunt.doorNightmare(hunted, total, level) : linkWords().hunt.door(hunted, total)
      if (huntCount.textContent !== tally || hunt.title !== huntLabel) {
        huntCount.textContent = tally
        hunt.setAttribute('aria-label', huntLabel)
        hunt.title = huntLabel
        hunt.classList.toggle('nightmare', lap === 'nightmare')
        huntLevel.textContent = level
        huntLevel.classList.toggle('hidden', lap !== 'nightmare')
      }
    }
  }
  const off = onChalet(() => shown && paint())
  const tick = setInterval(() => shown && paint(), 1000)
  return {
    el,
    sync: (inside: boolean) => {
      if (inside === shown) return
      shown = inside
      el.classList.toggle('hidden', !inside)
      if (inside) paint()
    },
    dispose: () => (off(), clearInterval(tick)),
  }
}

/** Pokes it takes to wake Snorlax, for whoever stages it (`ps.chalet`). */
export const SNORLAX_WAKES = SNORLAX_POKES
