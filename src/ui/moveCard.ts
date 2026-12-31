import { ABILITIES } from '../data/abilities'
import { evolutionOf, evolvedFrom } from '../data/evolutions'
import { abilityBoosting } from '../game/abilities'
import { abilityIcon } from '../render/abilityArt'
import { ITEMS } from '../data/items'
import { branchAt, forkAt, isManual, maxMoveLevel, MOVES, type MoveDef, type MoveId } from '../game/moves'
import { moveSheet, type SheetRow } from '../game/moveSheet'
import type { Game, Player } from '../game/types'
import { formatDecimal, t } from '../i18n'
import { itemIcon, moveIcon } from '../render/art'
import { modIcon } from '../render/modFx'
import { h } from './dom'
import { typeBadge } from './screens'
import { withoutLead } from './moveText'
import { uiViewport, uiZoom } from './uiScale'
import { localPlayer } from '../game/players'
import { shownInherited } from '../game/healInherit'
import { itemMaxed, reactsTo } from '../game/itemKitRules'

/** How long a finger rests on a move before its card opens. */
const HOLD_MS = 280
/** A finger that drifts further than this (px) is scrolling, not holding. */
const HOLD_SLOP = 10
/** Gap (px) between the card and what it describes, and from the screen edges. */
const GAP = 8
/** Room (px) kept around a fingertip, so it doesn't hide the card. */
const FINGER_GAP = 32

type CardOptions = {
  /** Level the card describes (a level-up offer shows the level it grants). */
  level: number
  /** Level the stats are compared with (a level-up upgrade shows what it adds). */
  from?: number
  /** The fork branches taken (`OwnedMove.path`); a fork offer passes the branch it adds. */
  path?: number
  /** Adds the move's description (the level-up cards already show it). */
  describe?: boolean
  /** Whose move it is (a co-op teammate's build): their stats and items. The local player by default. */
  owner?: Player
  /** The heal on hit it inherits (`healInherit.ts`): an evolution's or a duo's offer passes it; an owned move's comes from its slot. */
  heal?: number
}

const formatRow = ({ stat, value }: Pick<SheetRow, 'stat' | 'value'>) => {
  const c = t().moveCard
  switch (stat) {
    case 'damage':
      return formatDecimal(value)
    case 'cooldown':
    case 'duration':
      return c.seconds(formatDecimal(value, 2))
    case 'area':
      return `×${formatDecimal(value, 2)}`
    case 'status':
      return `${Math.round(value * 100)}%`
    case 'amount':
    case 'pierce':
      return String(value)
  }
}

const rowLabel = (row: SheetRow, def: MoveDef) => {
  const m = t()
  if (row.stat === 'status') return def.status ? m.moveCard.status[def.status.kind] : ''
  return row.stat === 'pierce' ? m.moveCard.pierce : m.stats[row.stat]
}

/** "[Ember] Lv 8 + [Charcoal] → [Flamethrower]", each requirement lit once met. */
const evolutionLine = (owner: Player, id: MoveId, level: number) => {
  const m = t()
  const from = evolvedFrom(id)
  if (from) {
    return h(
      'div',
      { class: 'card-evo' },
      h('span', { class: 'card-evo-label' }, m.moveCard.evolvedFrom),
      h('span', { class: 'card-req met' }, h('img', { src: moveIcon(from.from), alt: '' }), MOVES[from.from].name),
      '+',
      h('span', { class: 'card-req met' }, h('img', { src: itemIcon(from.item), alt: '' }), ITEMS[from.item].name),
    )
  }
  const evo = evolutionOf(id)
  if (!evo) return null
  const maxed = level >= maxMoveLevel(id)
  const held = owner.items.some((i) => i.id === evo.item)
  return h(
    'div',
    { class: 'card-evo' },
    h('span', { class: 'card-evo-label' }, m.moveCard.evolves, maxed && held && h('b', {}, m.levelUp.ready)),
    h('span', { class: maxed ? 'card-req met' : 'card-req' }, m.level(maxMoveLevel(id))),
    '+',
    h('span', { class: held ? 'card-req met' : 'card-req' }, h('img', { src: itemIcon(evo.item), alt: '' }), ITEMS[evo.item].name),
    h('span', { class: 'card-evo-to' }, '→', h('span', { class: 'card-req to' }, h('img', { src: moveIcon(evo.to), alt: '' }), MOVES[evo.to].name)),
  )
}

/**
 * "Path: Lv 4 [mod] Seed Bed · Lv 7 [mod] Burst Pod", the branch taken at each
 * fork the move reached (`OwnedMove.path`), or null before its first fork.
 */
const pathLine = (id: MoveId, level: number, path: number) => {
  const m = t()
  const taken = Array.from({ length: level - 1 }, (_, i) => i + 2).flatMap((at) => {
    const fork = forkAt(id, at)
    const text = m.moves[id].upgrades[at - 2]
    if (!fork || typeof text !== 'object') return []
    const branch = branchAt(path, at - 2)
    return [
      h(
        'span',
        { class: `card-path-step branch-${branch === 0 ? 'a' : 'b'}` },
        h('small', {}, m.level(at)),
        ...(fork[branch]?.mods ?? []).map((mod) => h('img', { src: modIcon(mod), alt: '' })),
        text.fork[branch].name,
      ),
    ]
  })
  return taken.length > 0 ? h('div', { class: 'card-path' }, h('span', { class: 'card-evo-label' }, m.moveCard.path), ...taken) : null
}

/** "[Sharpness] Sharpness boosts this move", when the owner's ability does (`abilityBoosting`). */
const boostLine = (g: Game, owner: Player, id: MoveId) => {
  const ability = abilityBoosting(g, owner, id)
  return ability && h('div', { class: 'card-boost' }, h('img', { src: abilityIcon(ability), alt: '' }), t().moveCard.boosted(ABILITIES[ability].name))
}

/**
 * "Reacts to [Scope Lens] MAX" and what the item then does to the move
 * (`game/itemKitRules.ts`), lit while it's on. Not in the Arena, which has none of these items.
 */
const reactionLine = (owner: Player, id: MoveId) => {
  const item = reactsTo(id)
  if (!item || owner.versus) return null
  const m = t()
  const on = itemMaxed(owner, item)
  return h(
    'div',
    { class: on ? 'card-react on' : 'card-react' },
    h('span', { class: 'card-evo-label' }, m.reactions.reacts, on && h('b', {}, m.reactions.on)),
    h('span', { class: on ? 'card-req met' : 'card-req' }, h('img', { src: itemIcon(item), alt: '' }), ITEMS[item].name, h('small', {}, m.max)),
    h('p', {}, m.reactions.effects[item]),
  )
}

/** "+ heals 20% of damage": the heal an evolved or duo move inherited, when it beats the move's own. */
const healLine = (id: MoveId, level: number, path: number, share: number) => {
  const shown = shownInherited(id, level, path, share)
  return shown > 0 && h('div', { class: 'card-heal' }, t().moveCard.inheritedHeal(Math.round(shown * 100)))
}

/** The card's content: name, type, level, the stats with the player's modifiers and how the move evolves. */
export const moveCard = (g: Game, id: MoveId, { level, from, path, describe = false, owner = localPlayer(g), heal }: CardOptions) => {
  const m = t()
  const def: MoveDef = MOVES[id]
  const evolved = evolvedFrom(id) !== undefined
  const inherited = heal ?? owner.moves.find((o) => o.id === id)?.drain ?? 0
  return h(
    'div',
    { class: 'move-card box' },
    h(
      'div',
      { class: 'card-head' },
      h('img', { src: moveIcon(id), alt: '' }),
      h(
        'div',
        { class: 'card-title' },
        h('b', {}, def.name),
        // Evolved moves keep leveling: the star says where they came from.
        h('span', { class: 'tag' }, evolved && `${m.moveCard.evolved} · `, m.moveCard.level(level, maxMoveLevel(id))),
      ),
      typeBadge(def.type),
    ),
    describe && h('p', { class: 'card-desc' }, g.versus && isManual(id) ? withoutLead(m.moves[id].description) : m.moves[id].description),
    h(
      'div',
      { class: 'card-stats' },
      ...moveSheet(id, level, owner.stats, from, path).flatMap((row) => [
        h('span', {}, rowLabel(row, def)),
        h(
          'b',
          { class: row.before !== undefined ? 'up' : undefined },
          row.before !== undefined && h('s', {}, formatRow({ stat: row.stat, value: row.before })),
          row.before !== undefined && ' → ',
          formatRow(row),
        ),
      ]),
    ),
    // A move as it stands (not an upgrade compared with it) says which way each fork went.
    from === undefined && pathLine(id, level, path ?? 0),
    healLine(id, level, path ?? 0, inherited),
    boostLine(g, owner, id),
    reactionLine(owner, id),
    evolutionLine(owner, id, level),
  )
}

/* ---------------- The floating card ---------------- */

/** The one card on screen, if any, and the element it points at. */
let open: { card: HTMLElement; anchor: HTMLElement; frame: number } | null = null

/** Closes the card on screen. */
export const hideMoveCard = () => {
  if (!open) return
  cancelAnimationFrame(open.frame)
  open.card.remove()
  open = null
}

/** Where the card points: the anchor's box, or the fingertip on a touch hold (`below` is how far clear of it the card must stay), in the UI's zoomed px. */
type Target = { top: number; bottom: number; left: number; right: number; below: number }

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(min, v), max)

/** Above the target, else below it, else beside it (landscape phones have no room either way), clamped to the screen. */
const place = (card: HTMLElement, t: Target) => {
  const w = card.offsetWidth
  const hgt = card.offsetHeight
  const { w: vw, h: vh } = uiViewport()
  const centered = clamp((t.left + t.right) / 2 - w / 2, GAP, vw - GAP - w)
  // A card taller than the screen keeps its head in view.
  const at = (x: number, y: number) => (card.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(GAP, clamp(y, GAP, vh - GAP - hgt)))}px)`)
  if (t.top - GAP - hgt >= GAP) return at(centered, t.top - GAP - hgt)
  if (t.bottom + t.below + hgt <= vh - GAP) return at(centered, t.bottom + t.below)
  const middle = (t.top + t.bottom) / 2 - hgt / 2
  if (t.right + t.below + w <= vw - GAP) return at(t.right + t.below, middle)
  if (t.left - t.below - w >= GAP) return at(t.left - t.below - w, middle)
  at(centered, t.bottom + t.below)
}

/**
 * Shows `card` by `anchor` (or by the fingertip at `finger`), until `hideMoveCard`
 * or the anchor leaves the screen (a menu closing, the HUD redrawing its slots).
 */
const show = (anchor: HTMLElement, card: HTMLElement, finger?: { x: number; y: number }) => {
  hideMoveCard()
  card.classList.add('floating')
  document.body.append(card)
  // Screen px to the card's zoomed px (it's zoomed like #ui, see `.move-card.floating`).
  const z = uiZoom()
  const r = anchor.getBoundingClientRect()
  place(
    card,
    finger
      ? { top: finger.y / z - FINGER_GAP, bottom: finger.y / z, left: finger.x / z, right: finger.x / z, below: FINGER_GAP }
      : { top: r.top / z, bottom: r.bottom / z, left: r.left / z, right: r.right / z, below: GAP },
  )
  const watch = () => {
    if (!open) return
    if (!anchor.isConnected || anchor.getClientRects().length === 0) return hideMoveCard()
    open.frame = requestAnimationFrame(watch)
  }
  open = { card, anchor, frame: requestAnimationFrame(watch) }
}

/** Shows `card` by `anchor` until `hideMoveCard`: a keyboard or pad cursor resting on a move. */
export const pinMoveCard = (anchor: HTMLElement, card: HTMLElement) => show(anchor, card)

/** Whether the card on screen is `el`'s. */
export const showsCardOf = (el: HTMLElement) => open?.anchor === el

/** Opens the card from `build` while the mouse is over `el`. */
export const hoverMoveCard = (el: HTMLElement, build: () => HTMLElement) => {
  el.classList.add('has-card')
  el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(el, build()))
  el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && open?.anchor === el && hideMoveCard())
}

/**
 * Opens the card from `build` while a finger holds `el` (nothing opens when it
 * returns null). A hold never counts as a tap: the click it ends with is
 * swallowed before the menu sees it, so attach this before `menu()` binds its clicks.
 */
export const holdMoveCard = (el: HTMLElement, build: () => HTMLElement | null) => {
  let timer = 0
  let start = { x: 0, y: 0 }
  let held = false
  const release = () => {
    clearTimeout(timer)
    if (open?.anchor === el) hideMoveCard()
  }
  el.addEventListener('pointerdown', (e) => {
    held = false
    if (e.pointerType === 'mouse') return
    start = { x: e.clientX, y: e.clientY }
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      // The screen may have closed under the finger (a pick made another way): nothing to open.
      if (!el.isConnected) return
      const card = build()
      if (!card) return
      held = true
      show(el, card, start)
    }, HOLD_MS)
  })
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && !held && Math.hypot(e.clientX - start.x, e.clientY - start.y) > HOLD_SLOP) clearTimeout(timer)
  })
  el.addEventListener('pointerup', release)
  el.addEventListener('pointercancel', release)
  el.addEventListener(
    'click',
    (e) => {
      if (!held) return
      held = false
      e.preventDefault()
      e.stopImmediatePropagation()
    },
    { capture: true },
  )
  // Android opens a context menu on a long press.
  el.addEventListener('contextmenu', (e) => e.preventDefault())
}

/** Hover and hold on the same element: a HUD slot, a pause loadout row. */
export const withMoveCard = (el: HTMLElement, build: () => HTMLElement) => {
  hoverMoveCard(el, build)
  holdMoveCard(el, build)
}
