import { syncSave } from '../account'
import { track } from '../analytics'
import type { CatalogSlot } from '../data/cosmetics'
import { packGems, promoCovers, type GemPromo } from '../data/gems'
import { PROMO_CAMPAIGNS } from '../data/promoCampaigns'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { campaignDue, mergePromosSeen, parsePromosSeen } from '../game/promoSeen'
import { livePromo, promoLeft } from '../gems'
import { formatNumber, t } from '../i18n'
import { slotIconUrl } from '../render/gemArt'
import { h, later, setText } from './dom'
import { promoLeftText } from './gemBits'
import { kecleonSpeaker } from './kecleon'
import { openPatreon, patreonTiers } from './patreonCard'
import { loadSave, updateSave } from './save'
import { hint, menu, type Screen } from './screens'

/**
 * A gem promotion's campaign in the lobby (`PROMO_CAMPAIGNS`): while a
 * promotion runs (`livePromo`, the same dates the shop's tag and countdown
 * read), the lobby opens its sheet by itself once per player (`takeCampaign`:
 * seen in the save, synced with the account, and on the device) and shows its
 * Hoje card (`campaignCard`), which opens the sheet again. The sheet: the
 * speaker's line, the deal and its time left, what gems buy, Patreon's gems a
 * month (`patreonTiers`), and Ver ofertas, Conhecer o Patreon, Agora não.
 */

/** The device's own list of the campaigns shown (a sign out or another save on the device never shows one again). */
const DEVICE_KEY = 'ps:promoSeen'

/** Shown on this page: with storage blocked, still once per page load. */
const shownHere = new Set<string>()

const readDevice = (): string[] => {
  try {
    return parsePromosSeen(JSON.parse(localStorage.getItem(DEVICE_KEY) ?? '[]'))
  } catch {
    return []
  }
}

const writeDevice = (seen: readonly string[]) => {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(seen))
  } catch {}
}

/** Marks `promo`'s campaign shown: on the page, the device and the save (which goes up to the account). */
const markSeen = (promo: GemPromo) => {
  shownHere.add(promo.id)
  writeDevice(mergePromosSeen(readDevice(), [promo.id]))
  if (loadSave().promos.includes(promo.id)) return
  updateSave((s) => ({ ...s, promos: mergePromosSeen(s.promos, [promo.id]) }))
  void syncSave()
}

/** The running promotion whose campaign the lobby opens by itself now, marked seen as it's taken; null when none is due. */
export const takeCampaign = (): GemPromo | null => {
  const promo = livePromo()
  if (!campaignDue(promo, loadSave().promos, readDevice(), [...shownHere])) return null
  markSeen(promo)
  return promo
}

/** Whether this page load already opened a campaign by itself: the lobby's other asks (surveys, install, support) wait for another visit. */
export const campaignShownHere = () => shownHere.size > 0

/** Dev (`ps.campaign('reset')`): forgets every campaign shown, on the device and in the save. */
export const forgetCampaigns = () => {
  shownHere.clear()
  writeDevice([])
  updateSave((s) => ({ ...s, promos: [] }))
}

/** The promotion's share and time left, short (`+50% gemas · 5 h`). */
const cardLine = (promo: GemPromo) => {
  const { days, hours } = promoLeft(promo)
  return t().promoCampaign.card(formatNumber(promo.extra), t().gems.promo.short(days, hours))
}

const portrait = (promo: GemPromo, emotion: 'hello' | 'card' | 'wink', cls: string) => {
  const art = PROMO_CAMPAIGNS[promo.name]
  const el = kecleonSpeaker().portrait(art[emotion])
  el.classList.add(cls)
  return el
}

/** Every minute while `el` is on screen: `paint`, or `gone` once the promotion is over (the page outlived its last day). */
const everyMinute = (el: HTMLElement, paint: () => void, gone: () => void) => {
  const timer = setInterval(() => {
    if (!el.isConnected) return clearInterval(timer)
    if (!livePromo()) {
      clearInterval(timer)
      return gone()
    }
    paint()
  }, 30_000)
}

/**
 * The Hoje card while `promo` runs: the speaker's face (winking now and then),
 * the promotion's own title for the card (`cards`: beside an event's card of
 * the same name it says what it is), its share and time left, and a shine
 * across it. It leaves the lobby on its own once the promotion ends.
 */
export const campaignCard = (promo: GemPromo) => {
  const m = t().gems.promo
  const title = h('b', {}, m.cards[promo.name])
  const line = h('small', {}, cardLine(promo))
  const el = h(
    'button',
    { class: `arc-card lobby-day campaign campaign-${promo.name}`, type: 'button', 'aria-label': `${m.cards[promo.name]}: ${t().promoCampaign.deal(formatNumber(promo.extra))} ${promoLeftText() ?? ''}` },
    h('span', { class: 'lobby-day-icon campaign-face' }, portrait(promo, 'card', 'campaign-face-art'), portrait(promo, 'wink', 'campaign-face-wink')),
    h('span', { class: 'lobby-day-text' }, title, line),
    h('em', { class: 'lobby-badge campaign-pct' }, `+${formatNumber(promo.extra)}%`),
    h('span', { class: 'campaign-shine', 'aria-hidden': 'true' }),
  )
  // A title or a countdown too long for its column (a longer language) takes the badge's room: the line under it says the share too.
  const tighten = () => {
    if (title.scrollWidth > title.clientWidth + 1 || line.scrollWidth > line.clientWidth + 1) el.classList.add('tight')
  }
  const sized = new ResizeObserver(tighten)
  sized.observe(el)
  everyMinute(
    el,
    () => {
      setText(line, cardLine(promo))
      tighten()
    },
    () => {
      sized.disconnect()
      el.remove()
    },
  )
  return el
}

/** What gems buy, a row each: the shop's slot icon, its name, and a tag on the Arena-only ones. */
const BUYS = [
  { slot: 'skin', name: 'skins', line: true },
  { slot: 'head', name: 'hats' },
  { slot: 'trail', name: 'trails' },
  { slot: 'title', name: 'titles' },
  { slot: 'plate', name: 'plates' },
  { slot: 'spawn', name: 'effects', arena: true },
  { slot: 'emote', name: 'emotes', arena: true },
] as const satisfies readonly { slot: CatalogSlot; name: keyof ReturnType<typeof t>['promoCampaign']['items']; line?: true; arena?: true }[]

/** How many times the Punhado's gems the welcome pack gives, when a whole multiple (the shop's Vitrine says the same). */
const welcomeTimes = () => {
  const ratio = packGems('welcome') / packGems('pouch')
  return ratio > 1 && Number.isInteger(ratio) ? formatNumber(ratio) : null
}

/**
 * The campaign's sheet over the lobby. `how` is how it opened (by itself, or
 * from the Hoje card). Ver ofertas closes it into the Boutique's Loja
 * (`offers`); Conhecer o Patreon opens Patreon's page in a new tab as the
 * shop's card does and leaves the sheet open; Agora não, the ×, Esc and
 * Backspace close it (`close`).
 */
export const campaignScreen = (root: HTMLElement, input: Input, promo: GemPromo, how: 'auto' | 'card', o: { offers: () => void; close: () => void }): Screen => {
  const w = t().promoCampaign
  const offers = h('button', { class: 'btn confirm campaign-offers', type: 'button' }, w.offers)
  const patreon = h('button', { class: 'btn campaign-patreon-btn', type: 'button' }, w.patreonButton)
  const no = h('button', { class: 'btn', type: 'button' }, w.later)
  const x = h('button', { class: 'campaign-close', type: 'button', 'aria-label': w.later, title: w.later }, '×')
  const left = h('small', { class: 'campaign-left' }, promoLeftText() ?? '')
  const pct = formatNumber(promo.extra)
  const el = h(
    'div',
    { class: 'screen dim' },
    h(
      'div',
      { class: `dialog box pop campaign campaign-${promo.name}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': w.title[promo.name] },
      x,
      h(
        'div',
        { class: 'campaign-body' },
        h('div', { class: 'campaign-speaker' }, portrait(promo, 'hello', 'campaign-portrait'), h('p', { class: 'campaign-hello' }, h('b', {}, kecleonSpeaker().name), w.hello[promo.name])),
        h('div', { class: 'dialog-title campaign-title' }, w.title[promo.name]),
        h(
          'section',
          { class: 'campaign-deal' },
          h('span', { class: 'campaign-deal-pct', 'aria-hidden': 'true' }, `+${pct}%`),
          h('span', { class: 'campaign-deal-text' }, h('b', {}, w.deal(pct)), left, promoCovers(promo, 'welcome') ? null : h('small', {}, w.welcomeOut(welcomeTimes()))),
        ),
        h('h3', { class: 'campaign-head' }, w.buys),
        h(
          'ul',
          { class: 'campaign-buys' },
          ...BUYS.map((b) =>
            h(
              'li',
              { class: `campaign-buy${'line' in b ? ' wide' : ''}` },
              h('img', { src: slotIconUrl(b.slot), alt: '' }),
              h('span', {}, h('b', {}, w.items[b.name]), 'line' in b ? h('small', {}, w.items.skinsLine) : null),
              'arena' in b ? h('em', { class: 'campaign-arena' }, w.arena) : null,
            ),
          ),
        ),
        h('p', { class: 'campaign-looks' }, w.looksOnly),
        h('h3', { class: 'campaign-head' }, w.patreon),
        patreonTiers(),
      ),
      h('div', { class: 'buttons campaign-buttons' }, offers, patreon, no),
      hint(t().account.hintKeys, t().account.hintTouch),
    ),
  )
  let closed = false
  const choose = (choice: 'offers' | 'patreon' | 'later') => {
    if (closed) return
    track('promo_campaign', { promo: promo.id, how, choice })
    // Straight from the press: a new tab opens only for a user gesture. The sheet stays, for the deals after.
    if (choice === 'patreon') return openPatreon('join')
    playSfx('select')
    dispose()
    later(choice === 'offers' ? o.offers : o.close)
  }
  x.addEventListener('click', () => choose('later'))
  const nav = menu(input, [offers, patreon, no], (i) => choose(i === 0 ? 'offers' : i === 1 ? 'patreon' : 'later'))
  const offKeys = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && choose('later'))
  everyMinute(el, () => setText(left, promoLeftText() ?? ''), () => setText(left, ''))
  function dispose() {
    closed = true
    nav.off()
    offKeys()
    el.remove()
  }
  root.append(el)
  return { el, dispose }
}
