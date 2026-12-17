import type { VersusPick } from '../data/versus'
import { PLAYABLE } from '../data/hatchlings'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { gemsSignedIn, onGems, type CheckoutReturn } from '../gems'
import { t } from '../i18n'
import { gemIconUrl, slotIconUrl } from '../render/gemArt'
import { wearsLooks } from '../render/wearables'
import { dialogue } from './dialogue'
import { h, later } from './dom'
import { markGemsLooked } from './gemBits'
import { gemChip, lockerTab, pickWearer, shopTab, type GemTab, type GemTabsContext, type Wearer } from './gemShop'
import { skinsTab, type SkinsTab } from './skinShop'
import { loadSave, today } from './save'
import { hint, type Screen } from './screens'
import { tailorSpeaker } from './visitors'
import { isSkinId, type SkinId } from '../data/skinCatalog'
import { xmasFeatured } from '../data/christmasLooks'
import { brasiliaDay } from '../game/day'
import type { CosmeticId } from '../data/cosmetics'
import { BOUTIQUE_TABS, markBoutiqueSeen, type BoutiqueTab } from './boutiqueSeen'

/**
 * `close`: Voltar (the lobby pans home). `signIn`: the way to an account
 * (`askSignIn`, told the tab on show to come back to; null in a build without accounts). `pick`: the Arena's Pokémon, who wears
 * the previews when the partner can't (no anchors), and `keepPick` saves the
 * one Visual's picker takes. `checkout`: what the page came back from a gem
 * pack's checkout with (`?gems=<ref>`, `&cancel=<pack>`), so Loja opens on its
 * return sheet (or, given up, on "Não deu certo?").
 * `item`: the skin Skins opens on (the partner select's skins row), or
 * any other item the Loja opens with chosen (the results' gem line), or null.
 */
export type BoutiqueOpts = {
  close: () => void
  tab: BoutiqueTab
  signIn: ((tab: BoutiqueTab) => void) | null
  pick: VersusPick
  keepPick: (id: VersusPick) => void
  checkout: CheckoutReturn | null
  item: CosmeticId | null
}

/**
 * Leavanny's Boutique over the plaza (`TitleActions.boutique`): the gem shop
 * as a standalone sheet laid out as the Kecleon shop's (`.shop-sheet`), with
 * its Loja and Visual tabs (`ui/gemShop.ts`, the same pages the Arena hub
 * leads to) and Skins between them (`ui/skinShop.ts`), the gem chip in its head, and Leavanny's passive box beside it.
 * The previews dress the lobby's partner when it can wear looks, the Arena
 * pick otherwise; picking a Pokémon in Visual dresses that one instead.
 * Guests browse and try things on; buying or wearing asks them to sign in.
 * Q E (or ← →) switch tabs, ↑ ↓ scroll, Esc goes back.
 */
export const openBoutique = (root: HTMLElement, input: Input, opts: BoutiqueOpts): Screen => {
  const m = t().boutique
  markBoutiqueSeen()
  // The lobby's gem chip stops glowing until the balance grows again (`markGemsLooked`).
  markGemsLooked()
  // While Natal's collection is featured, an upright phone's sheet takes the plaza's room (style.css).
  const el = h('div', { class: `shop-layer boutique-layer${xmasFeatured(brasiliaDay(today())) ? ' xmas' : ''}` })
  root.append(el)
  const talk = dialogue(root, input, { speaker: tailorSpeaker(), lines: [{ text: gemsSignedIn() ? m.browse : m.guest, emotion: 'Happy' }], onDone: () => {}, className: 'shop-talk boutique-talk', passive: true })

  const form = PLAYABLE[loadSave().partner].line[0]
  const partner: Wearer = { dex: form.dex, name: form.name }
  /** The roster Pokémon Visual's picker took, which then wears the previews; null: the partner (or the Arena pick) does. */
  let chosen: VersusPick | null = null
  let tab: BoutiqueTab = opts.tab
  let closed = false

  const ask = opts.signIn
  const ctx: GemTabsContext = {
    root,
    input,
    // Back from a provider's round trip, the Boutique opens on the tab it was on.
    signIn: ask && (() => ask(tab)),
    // The partner tries things on (every player species has anchors but a few), the Arena pick only when its species has none.
    wearer: () => (chosen ? pickWearer(chosen) : wearsLooks(partner.dex) === false ? pickWearer(opts.pick) : partner),
    pick: () => chosen,
    setPick: (id) => {
      chosen = id
      opts.keepPick(id)
    },
    goTab: (id) => switchTab(id),
    skins: (id) => goSkins(id),
  }
  // Each page is made the first time it shows and kept (with its preview) across tab switches.
  const pages: { shop?: GemTab; skins?: SkinsTab; locker?: GemTab } = {}
  const skins = () => (pages.skins ??= skinsTab(ctx, isSkinId(opts.item) ? opts.item : null))
  const page = (id: BoutiqueTab): GemTab => (id === 'skins' ? skins() : (pages[id] ??= id === 'shop' ? shopTab(ctx, opts.checkout, isSkinId(opts.item) ? null : opts.item) : lockerTab(ctx)))
  const busy = () => BOUTIQUE_TABS.some((id) => pages[id]?.busy() === true)
  /** Where each page was scrolled when it was left, so coming back finds it there (the Skins page's chosen card included). */
  const scrolls: Partial<Record<BoutiqueTab, number>> = {}

  const icons = { shop: gemIconUrl(), skins: slotIconUrl('skin'), locker: slotIconUrl('head') } as const satisfies Record<BoutiqueTab, string>
  const tabs = BOUTIQUE_TABS.map((id) =>
    h(
      'button',
      { class: `shop-tab boutique-page ${id}`, type: 'button', role: 'tab', onclick: () => !busy() && switchTab(id) },
      h('img', { src: icons[id], alt: '' }),
      m.tabs[id],
    ),
  )
  const body = h('div', { class: 'boutique-body', tabIndex: -1 })
  const back = h('button', { class: 'btn shop-back', type: 'button', 'aria-label': t().mart.back, onclick: () => !busy() && leave() }, '◀', h('span', { class: 'shop-back-label' }, ` ${t().mart.back}`))
  const chip = gemChip(() => switchTab('shop'))
  el.append(
    h(
      'section',
      { class: 'shop-sheet box boutique-sheet', 'aria-label': m.title },
      // The tabs sit in the head: on their own row in a narrow sheet, between the title and the gems in a wide one.
      h('header', { class: 'shop-head' }, back, h('h2', { class: 'shop-title' }, m.title), h('nav', { class: 'shop-tabs', role: 'tablist' }, ...tabs), ...(chip ? [chip] : [])),
      body,
      h('footer', { class: 'shop-foot' }, hint(m.hintKeys, m.hintTouch)),
    ),
  )

  const paint = () => {
    tabs.forEach((b, i) => {
      const on = BOUTIQUE_TABS[i] === tab
      b.classList.toggle('on', on)
      b.setAttribute('aria-selected', String(on))
    })
    const shown = page(tab)
    if (body.firstChild !== shown.el || body.childNodes.length !== 1) body.replaceChildren(shown.el)
    // Back where it was before the page repaints, which keeps the scroll it finds (and may bring a chosen card into view from there).
    body.scrollTop = scrolls[tab] ?? 0
    shown.enter()
  }

  function switchTab(id: BoutiqueTab) {
    if (id === tab || closed) return
    playSfx('move')
    scrolls[tab] = body.scrollTop
    tab = id
    paint()
  }

  /** Skins, on a skin or (null) on its first group: the Loja's Christmas skins lead here. */
  function goSkins(id: SkinId | null) {
    if (closed || busy()) return
    skins().show(id)
    // A new group starts at its top; a skin comes into view on its own.
    if (id === null) scrolls.skins = 0
    switchTab('skins')
  }

  function leave() {
    if (closed) return
    closed = true
    playSfx('select')
    later(opts.close)
  }

  const off = input.onKey((key) => {
    // A page's sheet or dialog (a checkout, a confirm) has the keys meanwhile.
    if (closed || busy()) return
    const at = BOUTIQUE_TABS.indexOf(tab)
    if (key === 'KeyQ' || key === 'PageUp' || key === 'ArrowLeft') switchTab(BOUTIQUE_TABS[(at + BOUTIQUE_TABS.length - 1) % BOUTIQUE_TABS.length]!)
    else if (key === 'KeyE' || key === 'PageDown' || key === 'ArrowRight') switchTab(BOUTIQUE_TABS[(at + 1) % BOUTIQUE_TABS.length]!)
    else if (key === 'ArrowUp' || key === 'ArrowDown') body.scrollBy({ top: key === 'ArrowUp' ? -80 : 80 })
    else if (key === 'Escape' || key === 'Backspace') leave()
  })
  // Signing in (or out) meanwhile: Leavanny says the line for it.
  let signedIn = gemsSignedIn()
  const offGems = onGems((s) => {
    // Gems landing while it's open were seen too.
    markGemsLooked(s)
    if (gemsSignedIn() === signedIn) return
    signedIn = gemsSignedIn()
    talk.say([{ text: signedIn ? m.browse : m.guest, emotion: 'Happy' }], tailorSpeaker())
  })

  paint()
  return {
    el,
    tick: (time) => talk.tick?.(time),
    dispose: () => {
      closed = true
      off()
      offGems()
      for (const id of BOUTIQUE_TABS) pages[id]?.dispose()
      talk.dispose()
      el.remove()
    },
  }
}
