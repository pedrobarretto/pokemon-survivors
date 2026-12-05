import { accountState, accountsEnabled, giftInbox } from '../account'
import { assetUrl } from '../assets'
import { GOAL_PRIZES, GOAL_STAGES, SACK, XMAS_ECONOMY } from '../data/christmasEconomy'
import { isCosmeticId } from '../data/cosmetics'
import { isWearableId } from '../data/wearables'
import { HATCHLINGS } from '../data/hatchlings'
import { BAG_ITEMS } from '../data/shop'
import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { isWinterDay } from '../game/christmas'
import { blizzardHuntShows, isBlizzardGift } from '../game/blizzardHunt'
import { finalPrizeOut, goalGiftId, isGoalGift } from '../game/christmasGoal'
import { isSackGift, nextRung, sackFill, sackGiftId } from '../game/christmasSack'
import { presentsLeft } from '../game/christmasSave'
import { brasiliaDay } from '../game/day'
import type { GiftContent } from '../game/gifts'
import { formatDay, formatDecimal, formatNumber, t } from '../i18n'
import { bossWords } from '../i18n/natal/bosses'
import { economyWords } from '../i18n/natal/economy'
import { natalIconUrl, presentIconUrl } from '../natalIcons'
import { loadPresentGoal, onPresentGoal, presentGoal, presentGoalNumbers } from '../presentGoal'
import { loadWearables, wearableIcon } from '../render/wearables'
import { h, later, rich } from './dom'
import { itemName } from './gemBits'
import { contentLine } from './gifts'
import { blizzardHuntPages, huntPageKey, type HuntPages } from './natalBosses'
import { loadSave, today } from './save'
import { hint, type Screen } from './screens'
import './natalEconomy.css'

/**
 * Natal 2026's economy in the lobby (`data/christmasEconomy.ts`): the
 * presents' balance (for whoever shows it: the stall, the lobby's card, the
 * chalet), the Saco do Delibird's Hoje card and the sheet it opens, with the
 * Meta da comunidade, the sack's ladder and the Caça da Nevasca. Switched on
 * by the Brasília day alone; outside the winter nothing here shows.
 */

/* ---------------- The balance ---------------- */

/** The presents the save holds: `left` to spend, and every one `earned` over the event (what the sack and the goal count). */
export const presentsBalance = () => {
  const c = loadSave().christmas
  return { left: presentsLeft(c), earned: c.presents }
}

/**
 * The balance as a small chip, the present's icon and what's left to spend
 * (its label says both sides): for wherever presents are shown or spent (the
 * chalet's counter reads it too). `update` lays it out again from the save.
 */
export const presentWallet = () => {
  const count = h('span')
  const el = h('span', { class: 'present-wallet' }, h('img', { src: presentIconUrl(), alt: '' }), count)
  const update = () => {
    const { left, earned } = presentsBalance()
    count.textContent = formatNumber(left)
    el.setAttribute('aria-label', economyWords().balance.aria(formatNumber(left), formatNumber(earned)))
    el.title = el.getAttribute('aria-label') ?? ''
  }
  update()
  return { el, update }
}

/**
 * Both sides of the balance, spelled out: what's left to spend and what was
 * earned over the event. Two blocks that never break inside: side by side
 * with a dot between them, or one a line (`stacked`, the dot gone) where a
 * language's words don't fit a phone's width.
 */
const balanceLine = () => {
  const w = economyWords()
  const { left, earned } = presentsBalance()
  const spend = h('span', { class: 'natal-eco-side' }, h('img', { src: presentIconUrl(), alt: '' }), rich(w.balance.left(formatNumber(left)), { class: 'natal-eco-left' }))
  const got = rich(w.balance.earned(formatNumber(earned)), { class: 'natal-eco-earned natal-eco-side' })
  const el = h('p', { class: 'natal-eco-balance', 'aria-label': w.balance.aria(formatNumber(left), formatNumber(earned)) }, spend, h('i', { 'aria-hidden': 'true' }, '·'), got)
  // The dot only shows between two blocks on one line (it keeps its place either way, so it never changes the wrap it follows).
  new ResizeObserver(() => el.classList.toggle('stacked', got.offsetTop > spend.offsetTop + 2)).observe(el)
  return el
}

/* ---------------- The lobby's card ---------------- */

/** Whether the lobby shows the sack's card today: from the opening day through the grace. */
export const natalSackCardShows = () => isWinterDay(brasiliaDay(today()))

/**
 * The Hoje card: Delibird's sack over the presents earned and how far the
 * next prize is, with what's left to spend in its corner; once every prize is
 * taken, only the balance.
 */
export const natalSackCard = () => fillSackCard(h('button', { class: 'arc-card lobby-day natal natal-sack', type: 'button' }))

/** Lays the card out again from the save, in place (the lobby keeps the same button: buying at the stall changes what it shows). */
export const fillSackCard = (el: HTMLElement) => {
  const w = economyWords()
  const { left, earned } = presentsBalance()
  const next = nextRung(earned)
  // What's left to spend rides the card's second line, so the name keeps the first to itself.
  const wallet = h('em', { class: 'lobby-badge natal-presents', title: w.balance.left(formatNumber(left)).replaceAll('*', '') }, h('img', { src: presentIconUrl(), alt: '' }), formatNumber(left))
  const line = next
    ? h(
        'span',
        { class: 'lobby-day-progress' },
        h('span', { class: 'lobby-progress natal-sack-bar' }, h('span', { style: `width:${Math.round(sackFill(earned) * 100)}%` })),
        h('b', {}, `${formatNumber(earned)}/${formatNumber(next.presents)}`),
        wallet,
      )
    : h('small', {}, w.card.toSpend(formatNumber(left)))
  el.replaceChildren(h('span', { class: 'lobby-day-icon' }, h('img', { class: 'lobby-natal-sack', src: natalIconUrl('lootSack'), alt: '' })), h('span', { class: 'lobby-day-text' }, h('b', {}, w.card.name), line))
  el.setAttribute('aria-label', w.card.label(formatNumber(earned), formatNumber(left)))
  return el
}

/* ---------------- Prizes as tiles ---------------- */

/** A prize's short name, for its tile. */
const prizeName = (content: GiftContent) => {
  const w = economyWords()
  switch (content.kind) {
    case 'style': {
      const names: Readonly<Record<string, string>> = t().mart.styles[content.style.slot]
      const name = names[content.style.id] ?? content.style.id
      // A frame's name alone ("Natalina") says little on a tile: the Festival's wording names what it is.
      return content.style.slot === 'frame' ? t().festival.frame(name) : name
    }
    case 'egg':
      return t().eggs.tiers[content.tier]
    case 'title':
      return t().achievements.titles[content.title]
    case 'shinyHatch':
      return w.goal.shinyOf(HATCHLINGS[content.family].name)
    case 'family':
      return w.sack.playable(HATCHLINGS[content.family].name)
    case 'bag':
      return content.count > 1 ? `${content.count}× ${BAG_ITEMS[content.item].name}` : BAG_ITEMS[content.item].name
    case 'cosmetic':
      return isCosmeticId(content.id) ? itemName(content.id) : content.id
    case 'shinyPick':
      return w.sack.shinyPick
    default:
      return contentLine({ content }).text.replace(/[*_]/g, '')
  }
}

type TileState = 'done' | 'ready' | 'locked'

/** Where a prize stands: it came (✓), it waits in the gift box, or it's still ahead. */
const stateOf = (ids: readonly string[], waiting: readonly string[], applied: readonly string[]): TileState =>
  ids.every((id) => applied.includes(id)) ? 'done' : ids.some((id) => waiting.includes(id)) ? 'ready' : 'locked'

/** A prize as a tile: `head` over its pictures and name, then where it stands (`ahead` says what it takes). */
const prizeTile = (head: string, prizes: readonly Pictured[], state: TileState, ahead: string) => {
  const w = economyWords()
  return h(
    'li',
    { class: `natal-eco-prize ${state}` },
    h('small', { class: 'natal-eco-prize-head' }, head),
    h(
      'span',
      { class: 'natal-eco-prize-icons' },
      ...prizes.map((p) => {
        const img = h('img', { src: p.src, alt: '' })
        void p.late?.then((src) => src && (img.src = src))
        return img
      }),
    ),
    h('b', { class: 'natal-eco-prize-name' }, prizes.map((p) => p.name).join(' + ')),
    h('small', { class: 'natal-eco-prize-at' }, state === 'done' ? `✓ ${w.sheet.received}` : state === 'ready' ? w.sheet.inGiftBox : ahead),
  )
}

/** A prize's picture and name; `late`, a better picture once it's ready (a worn item's own art, drawn by the wearables' engine). */
type Pictured = { src: string; name: string; late?: Promise<string | null> }

const pictured = (content: GiftContent): Pictured => {
  const base = { src: contentLine({ content }).src, name: prizeName(content) }
  if (content.kind !== 'cosmetic' || !isWearableId(content.id)) return base
  const id = content.id
  return { ...base, late: loadWearables().then(() => wearableIcon(id)?.toDataURL() ?? null, () => null) }
}

/* ---------------- The Meta da comunidade ---------------- */

/** The tree's picture at each stage, with its size (art px): the lobby's own art (`render/natalMeadow.ts`), from the pot to the lit tree. */
const TREE_ART = [
  { file: 'pot', w: 32, h: 32 },
  { file: 'sapling', w: 32, h: 48 },
  { file: 'tree-s2', w: 64, h: 96 },
  { file: 'tree-s3', w: 64, h: 96 },
  { file: 'tree-s4', w: 64, h: 96 },
  { file: 'tree-s5', w: 64, h: 96 },
] as const

/** A count in short ("1,5M", "24M"), for the stages' marks. */
const short = (n: number) => (n >= 1_000_000 ? `${formatDecimal(n / 1_000_000)}M` : n >= 1_000 ? `${formatNumber(Math.round(n / 1_000))}k` : formatNumber(n))

/**
 * The goal's box: the tree at its stage, the presents counted and how far the
 * next stage is, the bar with its five marks, each stage's prize (the last
 * one a surprise until its day) and what this player added. Fills in (and
 * asks the API) as the sheet opens, and follows each answer while it's up.
 */
const goalBox = (waiting: readonly string[]) => {
  const w = economyWords()
  const el = h('section', { class: 'natal-eco-goal' })
  const stages = XMAS_ECONOMY.goal.stages
  const last = stages[stages.length - 1]!
  const paint = () => {
    const n = presentGoalNumbers()
    const goal = presentGoal()
    const applied = loadSave().gifts
    // The last prize shows itself only once its day came on the API's clock; before any answer, the device's stands in.
    const revealed = finalPrizeOut(goal?.day ?? brasiliaDay(today()))
    const finalDay = formatDay(XMAS_ECONOMY.goal.finalFrom)
    const status =
      n.presents === null ? w.goal.waiting : n.next !== null ? w.goal.next(formatNumber(n.left ?? 0), n.stage + 1) : revealed ? w.goal.done : w.goal.secretSoon(finalDay)
    const tree = TREE_ART[n.stage] ?? TREE_ART[0]
    const tiles = GOAL_PRIZES.map((content, i) => {
      const id = goalGiftId(i)
      const state = stateOf([id], waiting, applied)
      const reachedOn = goal?.reached[i]
      const ahead = reachedOn && i < n.stage ? w.goal.reachedOn(formatDay(reachedOn)) : short(stages[i]!)
      const secret = i === GOAL_STAGES - 1 && !revealed
      if (secret) {
        const tile = prizeTile(w.goal.stage(i + 1), [{ src: natalIconUrl('presentGold'), name: w.goal.secret }], 'locked', i < n.stage ? w.goal.secretWhen(finalDay) : `${short(stages[i]!)} · ${w.goal.secretWhen(finalDay)}`)
        tile.classList.add('secret')
        return tile
      }
      return prizeTile(w.goal.stage(i + 1), [pictured(content)], state, ahead)
    })
    tiles.forEach((tile, i) => tile.classList.toggle('reached', i < n.stage))
    const guest = accountsEnabled && accountState().kind !== 'signedIn'
    const mine = guest ? w.goal.guest : n.earned > n.cap ? w.goal.mineCapped(formatNumber(n.cap)) : n.earned > 0 ? w.goal.mine(formatNumber(n.counted)) : null
    el.classList.toggle('done', n.reached)
    el.replaceChildren(
      h(
        'div',
        { class: 'natal-eco-goal-top' },
        h('span', { class: 'natal-eco-tree-plot' }, h('img', { class: 'natal-eco-tree', src: assetUrl(`natal/${tree.file}.png`), style: `--w:${tree.w};--h:${tree.h}`, alt: w.goal.tree(n.stage, GOAL_STAGES) })),
        h(
          'div',
          { class: 'natal-eco-goal-words' },
          h('b', { class: 'natal-eco-count' }, h('img', { src: presentIconUrl(), alt: '' }), n.presents === null ? '…' : rich(w.goal.count(formatNumber(n.presents)))),
          h('p', { class: 'natal-eco-status' }, rich(status)),
          h('p', { class: 'natal-eco-blurb' }, rich(w.goal.blurb(formatNumber(n.cap)))),
        ),
      ),
      h(
        'div',
        { class: 'natal-eco-bar', role: 'img', 'aria-label': w.goal.tree(n.stage, GOAL_STAGES) },
        h('span', { class: 'natal-eco-bar-fill', style: `width:${Math.round(Math.min(1, (n.presents ?? 0) / last) * 1000) / 10}%` }),
        ...stages.map((at, i) => h('i', { class: i < n.stage ? 'on' : '', style: `left:${(at / last) * 100}%` })),
      ),
      h('ul', { class: 'natal-eco-prizes goal' }, ...tiles),
      ...(mine ? [h('p', { class: `natal-eco-mine${guest ? ' guest' : ''}` }, rich(mine))] : []),
    )
  }
  paint()
  const off = onPresentGoal(() => (el.isConnected ? paint() : off()))
  void loadPresentGoal()
  return el
}

/* ---------------- The Saco do Delibird ---------------- */

/** The sack's box: the presents earned, how far the next prize is, its bar and every rung's prizes. */
const sackBox = (waiting: readonly string[]) => {
  const w = economyWords()
  const save = loadSave()
  const earned = save.christmas.presents
  const next = nextRung(earned)
  const tiles = SACK.map((rung, r) => {
    const ids = rung.gifts.map((_, i) => sackGiftId(r, i))
    const tile = prizeTile(formatNumber(rung.presents), rung.gifts.map(pictured), stateOf(ids, waiting, save.gifts), w.sack.at(formatNumber(rung.presents)))
    tile.classList.toggle('reached', earned >= rung.presents)
    return tile
  })
  return h(
    'section',
    { class: 'natal-eco-sack' },
    h(
      'div',
      { class: 'natal-eco-sack-head' },
      h('img', { src: natalIconUrl('lootSack'), alt: '' }),
      h('b', { class: 'natal-eco-count' }, rich(w.sack.count(formatNumber(earned)))),
      h('small', {}, next ? w.sack.next(formatNumber(next.presents - earned)) : w.sack.full),
    ),
    h('span', { class: 'lobby-progress natal-sack-bar' }, h('span', { style: `width:${Math.round(sackFill(earned) * 100)}%` })),
    h('ul', { class: 'natal-eco-prizes sack' }, ...tiles),
    h('p', { class: 'natal-eco-note' }, rich(w.sack.note)),
  )
}

/* ---------------- The sheet ---------------- */

export type NatalEconomyTab = 'goal' | 'sack' | 'hunt'

/** The sheet's tabs today: the sack and the goal, and the Caça da Nevasca on the days it shows (`blizzardHuntShows`). */
const tabsToday = (): readonly NatalEconomyTab[] => ['sack', 'goal', ...(blizzardHuntShows(brasiliaDay(today())) ? (['hunt'] as const) : [])]

export type NatalEconomyActions = {
  /** Opens the gift box (the prizes reached wait there); left out where there's none to go to. */
  gifts?: () => void
  /** Goes to Delibird's stall, where the presents are spent; left out when it isn't up. */
  stall?: () => void
  /** Back to where the sheet was opened from. */
  close: () => void
}

/**
 * The sheet the sack's card opens, over the lobby (and, in the Poké Realm,
 * the chalet's sack and the community tree): the balance always in sight (to
 * spend and earned, apart), then its tabs, the Saco do Delibird's ladder, the
 * Meta da comunidade and the Caça da Nevasca (`blizzardHuntPages`, on the days
 * it shows; 1 and 2 turn between its laps' pages once the second shows). Abrir presentes goes to the gift box when a prize waits there;
 * Ir à barraca to Delibird's stall. ← → switch tabs, Esc or Backspace close
 * it. `first`: the tab it opens on (the sack's when that one isn't there today).
 */
export const natalEconomyScreen = (root: HTMLElement, input: Input, actions: NatalEconomyActions, first: NatalEconomyTab = 'sack'): Screen => {
  const w = economyWords()
  const TABS = tabsToday()
  const waiting = giftInbox().flatMap((g) => (isGoalGift(g.id) || isSackGift(g.id) || isBlizzardGift(g.id) ? [g.id] : []))
  let tab: NatalEconomyTab = TABS.includes(first) ? first : 'sack'
  let closed = false

  const tabName = (id: NatalEconomyTab) => (id === 'hunt' ? bossWords().hunt : w.sheet.tabs[id])
  const tabs = TABS.map((id) => h('button', { class: 'tab', type: 'button', role: 'tab' }, tabName(id)))
  const body = h('div', { class: 'natal-eco-body' })
  const { gifts, stall } = actions
  const buttons = [
    ...(gifts && waiting.length > 0 ? [{ el: h('button', { class: 'btn confirm', type: 'button' }, w.sheet.openGifts(waiting.length)), run: () => (dispose(), later(gifts)) }] : []),
    ...(stall ? [{ el: h('button', { class: 'btn', type: 'button' }, w.sheet.stall), run: () => (dispose(), later(stall)) }] : []),
    { el: h('button', { class: 'btn', type: 'button' }, w.sheet.close), run: () => close() },
  ]
  let index = 0

  /** The hunt's pages while its tab is the one open. */
  let hunt: HuntPages | null = null
  const render = () => {
    hunt = tab === 'hunt' ? blizzardHuntPages() : null
    body.replaceChildren(tab === 'goal' ? goalBox(waiting) : hunt ? h('section', { class: 'natal-eco-hunt' }, hunt.el) : sackBox(waiting))
    body.scrollTop = 0
    tabs.forEach((el, i) => {
      el.classList.toggle('on', TABS[i] === tab)
      el.setAttribute('aria-selected', String(TABS[i] === tab))
    })
  }
  const focus = (i: number, sound = true) => {
    const nextIndex = (i + buttons.length) % buttons.length
    if (sound && nextIndex !== index) playSfx('move')
    index = nextIndex
    buttons.forEach((b, j) => b.el.classList.toggle('selected', j === index))
  }
  const switchTab = (to: NatalEconomyTab | undefined) => {
    if (!to || to === tab) return
    playSfx('move')
    tab = to
    render()
  }

  tabs.forEach((el, i) => el.addEventListener('click', () => switchTab(TABS[i])))
  buttons.forEach((b, i) => {
    b.el.addEventListener('pointerenter', () => focus(i, false))
    b.el.addEventListener('click', () => (playSfx('select'), b.run()))
  })

  const el = h(
    'div',
    { class: 'screen dim natal-eco-screen' },
    h(
      'div',
      { class: `dialog box pop natal-eco-dialog${TABS.length > 2 ? ' tabs3' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': w.sheet.title },
      h('div', { class: 'natal-eco-head' }, h('img', { src: presentIconUrl(), alt: '' }), h('div', { class: 'dialog-title' }, w.sheet.title), h('img', { src: natalIconUrl('presentGreen'), alt: '' })),
      balanceLine(),
      h('div', { class: 'tabs', role: 'tablist' }, ...tabs),
      body,
      h('p', { class: 'natal-eco-how' }, rich(w.sheet.how)),
      h('div', { class: 'buttons' }, ...buttons.map((b) => b.el)),
      hint(w.sheet.hintKeys, w.sheet.hintTouch),
    ),
  )

  const offKeys = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace') close()
    else if (hunt && huntPageKey(hunt, key)) playSfx('move')
    else if (key === 'KeyQ' || key === 'BracketLeft') switchTab(TABS[TABS.indexOf(tab) - 1])
    else if (key === 'KeyE' || key === 'BracketRight' || key === 'Tab') switchTab(TABS[(TABS.indexOf(tab) + 1) % TABS.length])
    else if (key === 'ArrowLeft' || key === 'KeyA') (index === 0 ? switchTab(TABS[TABS.indexOf(tab) - 1]) : focus(index - 1))
    else if (key === 'ArrowRight' || key === 'KeyD') (index === buttons.length - 1 ? switchTab(TABS[TABS.indexOf(tab) + 1]) : focus(index + 1))
    else if (key === 'ArrowUp' || key === 'KeyW') body.scrollBy({ top: -80 })
    else if (key === 'ArrowDown' || key === 'KeyS') body.scrollBy({ top: 80 })
    else if (key === 'Enter' || key === 'Space') (playSfx('select'), buttons[index]?.run())
  })

  function dispose() {
    closed = true
    offKeys()
    el.remove()
  }

  function close() {
    if (closed) return
    playSfx('select')
    dispose()
    later(actions.close)
  }

  root.append(el)
  render()
  focus(0, false)
  return { el, dispose, dim: 0.5 }
}
