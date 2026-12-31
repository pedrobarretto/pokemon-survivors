import { playSfx } from '../engine/audio'
import { ABILITIES } from '../data/abilities'
import { ENEMIES } from '../data/enemies'
import { evolutionOf, evolvedFrom } from '../data/evolutions'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { ITEM_IDS, ITEMS, type ItemDef, type ItemId } from '../data/items'
import { TRAINING, TRAINING_TARGETS, type TrainingTarget } from '../data/training'
import type { PokeType } from '../data/types'
import { abilitySet } from '../game/abilities'
import { formAt } from '../game/branch'
import { BUILDS, type BuildSet } from '../game/builds'
import { MAX_ITEMS, MAX_MOVES } from '../game/leveling'
import { branchAt, forkAt, maxMoveLevel, MOVES, type MoveId } from '../game/moves'
import { localPlayer } from '../game/players'
import { resolveSpecial } from '../game/special'
import { shownLegends } from '../game/festival'
import { brasiliaDay } from '../game/day'
import {
  createMeter,
  METER,
  MOVE_SHELVES,
  moveBlock,
  readMeter,
  sampleMeter,
  setAbility,
  setFork,
  setForm,
  setItem,
  setMega,
  setMove,
  shelfMoves,
  trainingForms,
  type DpsMeter,
  type MoveShelf,
  type TrainingForm,
} from '../game/training'
import { formAfter } from '../game/legend'
import { innateText } from './innateText'
import type { PathFormId } from '../data/legendPaths'
import { MEGAS } from '../data/megas'
import { atMegaBase, runMegas } from '../game/mega'
import { megaIcon } from '../render/megaFx'
import { inFamily } from '../game/itemKitRules'
import { formLocked } from '../game/communityGoal'
import { AWAKEN_AT, isLegend, LEGENDS } from '../data/legends'
import type { DamageSource, Game } from '../game/types'
import { formatNumber, t } from '../i18n'
import { abilityIcon } from '../render/abilityArt'
import { itemIcon, moveIcon } from '../render/art'
import { formPortraitUrl, portraitUrl } from '../render/sprites'
import { specialIcon } from '../render/specialFx'
import { h, rich, setText } from './dom'
import { today } from './save'
import { holdMoveCard, hoverMoveCard, moveCard } from './moveCard'
import { itemSource, typeBadge, type Screen } from './screens'

/**
 * The Dojo's panel, over a training run (`game/training.ts`): the damage meter
 * on top, then four tabs to set the run as the player likes (moves with their
 * levels and forks, held items, the form and ability, the dummies), a fifth
 * with the family's saved builds (up to `BUILDS.cap`: load, pick for runs,
 * rename, delete), and the save button. The moves tab has three shelves: the family's own moves,
 * every TM and the legendaries' capstones. Every change goes straight into the
 * running game, so the moves play out on the dummies at once. The panel slides
 * to the right on wide screens and up from the bottom on a phone held upright,
 * and folds down to the meter alone to see the whole field; the camera keeps
 * the player in the middle of the field it leaves open (`actions.lens`).
 */

type Tab = 'moves' | 'items' | 'form' | 'targets' | 'builds'
/** What a tab lays out (`h` children: a part a tab doesn't have is null or false). */
type Part = Node | null | false
const TABS: readonly Tab[] = ['moves', 'items', 'form', 'targets', 'builds']

export type TrainingActions = {
  /** Brings `count` dummies of `target` (the shell loads the species' sprites first). */
  dummies: (target: TrainingTarget, count: number) => void
  /** The family's saved builds (`game/builds.ts`): the Builds tab and the Salvar build button. */
  builds: DojoBuilds
  /** Leaves the Dojo, back to the lobby. */
  leave: () => void
  /** Opens Machoke's Torre (`ui/legendPaths.ts`), whose trials play here. */
  tower: () => void
  /** Where the player should stand on screen: the middle of the field the panel leaves open, from the screen's center (CSS px). */
  lens: (x: number, y: number) => void
}

/** What the panel does with the family's builds; the shell writes the save and redraws the panel (`refresh`). */
export type DojoBuilds = {
  /** The family's builds as saved now. */
  set: () => BuildSet | undefined
  /** The id of the build loaded or saved last in this session (the picked one to begin with), null for none. */
  current: () => string | null
  /** Saves what the player carries now over the current build, or as a new one when there's none. */
  save: () => void
  /** Saves what the player carries now as a new build. */
  saveNew: () => void
  /** Puts a build on the player. */
  load: (id: string) => void
  /** Makes a build the one runs follow (the ★ BUILD mark). */
  pick: (id: string) => void
  rename: (id: string, name: string) => void
  remove: (id: string) => void
}

/** The damage source's name and icon: a move, the special, the ability or the Rocky Helmet. */
const sourceView = (g: Game, source: DamageSource) => {
  const p = localPlayer(g)
  if (source === 'special') {
    const special = resolveSpecial(p.starter, p.stage, p.mega.active > 0 ? p.mega.stone : null, p.branch)
    return { name: special.tier.name, icon: specialIcon(special.id) }
  }
  if (source === 'ability') return { name: p.ability.id ? ABILITIES[p.ability.id].name : t().training.ability, icon: p.ability.id ? abilityIcon(p.ability.id) : '' }
  if (source === 'item') return itemSource()
  return { name: MOVES[source].name, icon: moveIcon(source) }
}

const whole = (n: number) => formatNumber(Math.round(n))

/** A form's portrait and name: a legend's awakened form where it has one (and the community goal opened it), else the line's stage. */
const lookOf = (starter: PlayableId, shiny: boolean, f: TrainingForm, forms: readonly PathFormId[]) => {
  if (isLegend(starter)) {
    const own = LEGENDS[starter].line[0]
    const form = formAfter(starter, f.awakened, forms)
    if (!form || formLocked(form)) return { src: portraitUrl(own.dex, shiny), name: own.name }
    return { src: form.key ? formPortraitUrl(form.dex, form.key) : portraitUrl(form.dex, shiny), name: form.name }
  }
  const form = formAt(starter, f.branch, f.stage)
  return { src: portraitUrl(form.dex, shiny), name: form.name }
}

/** A − n + stepper: `set` gets the next level (0 forgets), the label says where it stands. */
const stepper = (level: number, max: number, set: (level: number) => void, labelOf: (level: number) => string) =>
  h(
    'div',
    { class: 'dojo-step' },
    h('button', { class: 'dojo-step-btn', type: 'button', 'aria-label': '−', disabled: level <= 0, onclick: () => set(level - 1) }, '−'),
    h('span', { class: 'dojo-step-level' }, labelOf(level)),
    h('button', { class: 'dojo-step-btn', type: 'button', 'aria-label': '+', disabled: level >= max, onclick: () => set(level + 1) }, '+'),
  )

export const trainingPanel = (root: HTMLElement, g: Game, actions: TrainingActions): Screen & { refresh: () => void } => {
  const m = () => t().training
  let tab: Tab = 'moves'
  let shelf: MoveShelf = 'family'
  const legends = shownLegends(brasiliaDay(today()))
  // A phone held upright opens on the field: the panel folds to the meter until asked for.
  let folded = matchMedia('(orientation: portrait) and (max-width: 700px)').matches
  let meter: DpsMeter = createMeter(g.now)
  let count: number = TRAINING.counts[0]
  let shownAt = -Infinity
  /** The build whose Apagar was pressed once: the second press deletes it. */
  let arming: string | null = null

  const me = () => localPlayer(g)

  /* ---------- The meter ---------- */

  const dpsEl = h('b', { class: 'dojo-dps-value' }, '0')
  const averageEl = h('span', {}, '')
  const totalEl = h('span', {}, '')
  const sourcesEl = h('div', { class: 'dojo-sources' })
  const meterEl = h(
    'section',
    { class: 'dojo-meter', 'aria-live': 'off' },
    h('div', { class: 'dojo-dps' }, h('span', { class: 'dojo-dps-label' }, m().dps), dpsEl, h('small', {}, m().dpsHint(METER.window))),
    h('div', { class: 'dojo-meter-row' }, averageEl, totalEl),
    sourcesEl,
  )

  const paintMeter = () => {
    const r = readMeter(meter)
    setText(dpsEl, whole(r.dps))
    setText(averageEl, `${m().average}: ${whole(r.average)}`)
    setText(totalEl, `${m().total}: ${whole(r.total)}`)
    const top = r.bySource[0]?.dps ?? 0
    sourcesEl.replaceChildren(
      ...(r.bySource.length === 0
        ? [h('p', { class: 'dojo-empty' }, m().noDamage)]
        : r.bySource.slice(0, MAX_MOVES + 2).map(({ source, dps }) => {
            const v = sourceView(g, source)
            return h(
              'div',
              { class: 'dojo-source', style: `--share:${top > 0 ? dps / top : 0}` },
              v.icon ? h('img', { src: v.icon, alt: '' }) : h('span'),
              h('span', { class: 'dojo-source-name' }, v.name),
              h('span', { class: 'dojo-source-dps' }, whole(dps)),
            )
          })),
    )
  }

  /* ---------- The tabs ---------- */

  const changed = () => {
    playSfx('move')
    render()
  }

  const movesTab = (): Part[] => {
    const p = me()
    const owned = (id: MoveId) => p.moves.find((x) => x.id === id)
    const rows = shelfMoves(shelf, p.starter, p.branch, legends).map((id) => {
      const o = owned(id)
      const level = o?.level ?? 0
      const max = maxMoveLevel(id)
      const base = evolvedFrom(id)?.from
      const set = (lv: number) => {
        if (!setMove(g, id, lv)) return void playSfx('denied')
        changed()
      }
      // A new move needs a free slot (unless it takes its base's or evolution's), and a run teaches one manual and one legendary move.
      const blocked = o ? null : moveBlock(g, id)
      const forks = o
        ? [4, 7].flatMap((at) => {
            const fork = forkAt(id, at)
            const text = t().moves[id].upgrades[at - 2]
            if (!fork || level < at || typeof text !== 'object') return []
            const pick = branchAt(o.path ?? 0, at - 2)
            return [
              h(
                'div',
                { class: 'dojo-fork' },
                h('span', { class: 'dojo-fork-at' }, m().forkAt(at)),
                ...([0, 1] as const).map((b) =>
                  h(
                    'button',
                    { class: pick === b ? 'dojo-chip on' : 'dojo-chip', type: 'button', title: text.fork[b].desc, onclick: () => (setFork(g, id, at, b), changed()) },
                    `${b === 0 ? 'A' : 'B'} · ${text.fork[b].name}`,
                  ),
                ),
              ),
            ]
          })
        : []
      const icon = h('img', { class: 'dojo-row-icon', src: moveIcon(id), alt: '' })
      hoverMoveCard(icon, () => moveCard(g, id, { level: Math.max(1, level), path: o?.path ?? 0 }))
      const row = h(
        'div',
        { class: ['dojo-row', o && 'on', base && 'evolved'].filter(Boolean).join(' ') },
        icon,
        h(
          'div',
          { class: 'dojo-row-body' },
          h('div', { class: 'dojo-row-name' }, MOVES[id].name, typeBadge(MOVES[id].type)),
          base && h('small', { class: 'dojo-row-note' }, m().evolvedFrom(MOVES[base].name, evolutionOf(base) ? ITEMS[evolutionOf(base)!.item].name : '')),
          ...forks,
        ),
        blocked
          ? h('small', { class: 'dojo-row-full' }, { full: m().movesFull, manual: m().manualFull, legendary: m().legendaryFull, duo: m().duoFull }[blocked])
          : o
            ? stepper(level, max, set, (lv) => (lv === 0 ? m().forget : m().level(lv)))
            : h('button', { class: 'dojo-learn', type: 'button', onclick: () => set(1) }, m().learn),
      )
      holdMoveCard(row, () => moveCard(g, id, { level: Math.max(1, level), path: o?.path ?? 0 }))
      return row
    })
    return [
      h(
        'div',
        { class: 'dojo-shelves', role: 'tablist' },
        ...MOVE_SHELVES.map((k) => h('button', { class: k === shelf ? 'dojo-chip on' : 'dojo-chip', type: 'button', role: 'tab', 'aria-selected': String(k === shelf), onclick: () => ((shelf = k), (body.scrollTop = 0), changed()) }, m().shelves[k])),
        h('span', { class: 'dojo-slots' }, m().slots(p.moves.length, MAX_MOVES)),
      ),
      shelf !== 'family' && h('p', { class: 'dojo-shelf-note' }, m().shelfNote[shelf]),
      ...rows,
    ]
  }

  const itemsTab = (): Part[] => {
    const p = me()
    // Type items only for the types the family's moves (and the TMs carried) have, as the level-ups offer them.
    const known = [...shelfMoves('family', p.starter, p.branch, legends), ...p.moves.map((o) => o.id)]
    const types = new Set<PokeType>(known.map((id) => MOVES[id].type))
    const full = p.items.length >= MAX_ITEMS
    const rows = ITEM_IDS.filter((id) => {
      const def: ItemDef = ITEMS[id]
      if (def.family) return known.some((move) => inFamily(id, move))
      return !def.boosts || types.has(def.boosts)
    }).map((id: ItemId) => {
      const o = p.items.find((i) => i.id === id)
      const level = o?.level ?? 0
      const set = (lv: number) => {
        if (!setItem(g, id, lv)) return void playSfx('denied')
        changed()
      }
      return h(
        'div',
        { class: o ? 'dojo-row on' : 'dojo-row' },
        h('img', { class: 'dojo-row-icon', src: itemIcon(id), alt: '' }),
        h('div', { class: 'dojo-row-body' }, h('div', { class: 'dojo-row-name' }, ITEMS[id].name), h('small', { class: 'dojo-row-note' }, t().items[id])),
        !o && full
          ? h('small', { class: 'dojo-row-full' }, m().itemsFull)
          : o
            ? stepper(level, ITEMS[id].levels.length, set, (lv) => (lv === 0 ? m().remove : m().level(lv)))
            : h('button', { class: 'dojo-learn', type: 'button', onclick: () => set(1) }, m().hold),
      )
    })
    return [h('p', { class: 'dojo-slots' }, m().slots(p.items.length, MAX_ITEMS)), ...rows]
  }

  const formTab = (): Part[] => {
    const p = me()
    const forms = trainingForms(p.starter).map((f) => {
      const look = lookOf(p.starter, p.shiny, f, p.legend?.forms ?? [])
      const on = p.stage === f.stage && (f.branch === null || p.branch === f.branch) && (p.legend?.awakened ?? 0) === f.awakened
      return h(
        'button',
        { class: on ? 'dojo-form on' : 'dojo-form', type: 'button', onclick: () => (setForm(g, f.stage, f.branch, f.awakened), changed()) },
        h('img', { src: look.src, alt: '' }),
        h('span', {}, look.name),
        // A legend's awakenings look alike until the last: each says the level a run reaches it at.
        p.legend && h('small', { class: 'dojo-form-at' }, m().level(f.awakened === 0 ? 1 : AWAKEN_AT[f.awakened - 1]!)),
      )
    })
    const set = abilitySet(p.starter, p.branch)
    const innate = isLegend(p.starter) ? innateText(t(), p.starter) : null
    const abilities =
      p.legend?.awakened === 0
        ? [h('p', { class: 'dojo-empty' }, m().abilityAwaken)]
        : p.stage === 0 && PLAYABLE[p.starter].line.length > 1
        ? [h('p', { class: 'dojo-empty' }, m().abilityLater)]
        : [
            h('button', { class: p.ability.id === null ? 'dojo-chip on' : 'dojo-chip', type: 'button', onclick: () => (setAbility(g, null), changed()) }, m().noAbility),
            ...set.map((id) =>
              h(
                'button',
                { class: p.ability.id === id ? 'dojo-chip dojo-ability on' : 'dojo-chip dojo-ability', type: 'button', title: t().abilities[id], onclick: () => (setAbility(g, id), changed()) },
                h('img', { src: abilityIcon(id), alt: '' }),
                ABILITIES[id].name,
              ),
            ),
          ]
    const ability = p.ability.id
    const megas = runMegas(g)
    const mega = megas.length === 0 ? [] : [
      h('h3', { class: 'dojo-label' }, t().mega.section),
      h(
        'div',
        { class: 'dojo-chips' },
        h('button', { class: p.mega.stone === null ? 'dojo-chip on' : 'dojo-chip', type: 'button', onclick: () => (setMega(g, null), changed()) }, m().noMega),
        ...megas.map((id) =>
          h(
            'button',
            { class: p.mega.stone === id ? 'dojo-chip dojo-ability on' : 'dojo-chip dojo-ability', type: 'button', title: MEGAS[id].stone, onclick: () => (setMega(g, id), changed()) },
            h('img', { src: megaIcon(), alt: '' }),
            MEGAS[id].name,
          ),
        ),
      ),
      p.mega.stone !== null && h('p', { class: 'dojo-row-note' }, rich(atMegaBase(p) ? m().megaReady : m().megaLocked)),
    ]
    return [
      h('h3', { class: 'dojo-label' }, m().form),
      h('div', { class: 'dojo-forms' }, ...forms),
      h('h3', { class: 'dojo-label' }, m().ability),
      // A legend's innate is always on, besides the ability picked.
      innate && h('p', { class: 'dojo-innate' }, h('img', { src: abilityIcon(innate.ability), alt: '' }), `${t().legend.innate}: ${innate.name}`),
      innate && h('p', { class: 'dojo-row-note' }, innate.text),
      h('div', { class: 'dojo-chips' }, ...abilities),
      ability && h('p', { class: 'dojo-row-note' }, t().abilities[ability]),
      ...mega,
    ]
  }

  const targetsTab = (): Part[] => {
    const target = g.training?.target ?? TRAINING.target
    return [
      h('h3', { class: 'dojo-label' }, m().count),
      h(
        'div',
        { class: 'dojo-chips' },
        ...TRAINING.counts.map((n) =>
          h('button', { class: n === count ? 'dojo-chip on' : 'dojo-chip', type: 'button', onclick: () => ((count = n), actions.dummies(target, n), changed()) }, m().countOf(n)),
        ),
      ),
      h('h3', { class: 'dojo-label' }, m().target),
      h(
        'div',
        { class: 'dojo-targets' },
        ...TRAINING_TARGETS.map((id) => {
          const def = ENEMIES[id]
          return h(
            'button',
            { class: id === target ? 'dojo-target on' : 'dojo-target', type: 'button', onclick: () => (actions.dummies(id, count), changed()) },
            h('img', { src: portraitUrl(def.dex), alt: '' }),
            h('span', { class: 'dojo-target-name' }, def.name, 'boss' in def && h('em', {}, m().boss)),
            h('span', { class: 'types' }, ...def.types.map(typeBadge)),
          )
        }),
      ),
    ]
  }

  const buildsTab = (): Part[] => {
    const p = me()
    const set = actions.builds.set()
    const list = set?.list ?? []
    const current = actions.builds.current()
    const full = list.length >= BUILDS.cap
    const rows = list.map((b, i) => {
      const picked = set?.picked === b.id
      const look = lookOf(p.starter, p.shiny, b, p.legend?.forms ?? [])
      const name = h('input', {
        class: 'dojo-build-name',
        type: 'text',
        value: b.name,
        maxlength: BUILDS.name,
        placeholder: m().buildName(i + 1),
        'aria-label': m().rename,
        autocomplete: 'off',
        spellcheck: 'false',
        enterkeyhint: 'done',
      })
      name.addEventListener('change', () => actions.builds.rename(b.id, name.value))
      name.addEventListener('keydown', (e) => e.key === 'Enter' && name.blur())
      return h(
        'div',
        { class: ['dojo-row', 'dojo-build', b.id === current && 'on'].filter(Boolean).join(' ') },
        h('img', { class: 'dojo-row-icon', src: look.src, alt: look.name, title: look.name }),
        h(
          'div',
          { class: 'dojo-row-body' },
          name,
          h(
            'div',
            { class: 'dojo-build-loadout' },
            ...b.moves.map((x) => h('img', { src: moveIcon(x.id), alt: MOVES[x.id].name, title: `${MOVES[x.id].name} · ${m().level(x.level)}` })),
            b.items.length > 0 && h('span', { class: 'dojo-build-sep' }),
            ...b.items.map((x) => h('img', { src: itemIcon(x.id), alt: ITEMS[x.id].name, title: `${ITEMS[x.id].name} · ${m().level(x.level)}` })),
            b.ability && h('img', { src: abilityIcon(b.ability), alt: ABILITIES[b.ability].name, title: ABILITIES[b.ability].name }),
          ),
          h(
            'div',
            { class: 'dojo-build-acts' },
            h(
              'button',
              { class: picked ? 'dojo-chip dojo-build-pick on' : 'dojo-chip dojo-build-pick', type: 'button', 'aria-pressed': String(picked), onclick: () => ((arming = null), picked ? playSfx('move') : actions.builds.pick(b.id)) },
              picked ? m().pickedTag : m().pick,
            ),
            h('button', { class: 'dojo-chip', type: 'button', onclick: () => ((arming = null), actions.builds.load(b.id)) }, m().load),
            h(
              'button',
              {
                class: arming === b.id ? 'dojo-chip dojo-build-del armed' : 'dojo-chip dojo-build-del',
                type: 'button',
                onclick: () => {
                  if (arming !== b.id) return void ((arming = b.id), playSfx('move'), render())
                  arming = null
                  actions.builds.remove(b.id)
                },
              },
              arming === b.id ? m().confirmClear : m().clear,
            ),
          ),
        ),
      )
    })
    return [
      h('p', { class: 'dojo-slots' }, m().buildsCount(list.length, BUILDS.cap)),
      list.length === 0 && h('p', { class: 'dojo-empty' }, rich(m().noBuilds)),
      ...rows,
      h('button', { class: 'btn dojo-save-new', type: 'button', disabled: full, onclick: () => ((arming = null), actions.builds.saveNew()) }, full ? m().buildsFull(BUILDS.cap) : m().saveNew),
      h('p', { class: 'dojo-shelf-note' }, rich(m().buildsNote)),
    ]
  }

  const TAB_VIEWS = { moves: movesTab, items: itemsTab, form: formTab, targets: targetsTab, builds: buildsTab } as const satisfies Record<Tab, () => Part[]>

  /* ---------- The frame ---------- */

  const tabButtons = TABS.map((k) => h('button', { class: 'shop-tab', type: 'button', onclick: () => ((tab = k), (arming = null), playSfx('move'), render()) }, t().training.tabs[k]))
  const body = h('div', { class: 'dojo-body' })
  const head = h('div', { class: 'dojo-who' })
  const saveBtn = h('button', { class: 'btn dojo-save', type: 'button', onclick: () => ((arming = null), actions.builds.save()) }, m().save)
  const foldBtn = h('button', { class: 'btn dojo-fold', type: 'button', onclick: () => ((folded = !folded), playSfx('move'), render()) })
  const el = h(
    'aside',
    { class: 'dojo-panel box', 'aria-label': m().title },
    h(
      'div',
      { class: 'dojo-head' },
      head,
      h('button', { class: 'btn dojo-reset', type: 'button', onclick: () => ((meter = createMeter(g.now)), (me().damageByMove = {}), playSfx('move'), paintMeter()) }, m().reset),
      foldBtn,
    ),
    meterEl,
    h('div', { class: 'shop-tabs dojo-tabs' }, ...tabButtons),
    body,
    h('div', { class: 'dojo-actions' }, saveBtn, h('button', { class: 'btn dojo-tower', type: 'button', onclick: () => actions.tower() }, t().paths.names.kubfu), h('button', { class: 'btn dojo-leave', type: 'button', onclick: () => actions.leave() }, m().leave)),
  )

  /** Rebuilds the panel around what the player carries now (the meter keeps going). */
  function render() {
    const p = me()
    const look = lookOf(p.starter, p.shiny, { stage: p.stage, branch: p.branch, awakened: p.legend?.awakened ?? 0 }, p.legend?.forms ?? [])
    head.replaceChildren(h('img', { src: look.src, alt: '' }), h('b', {}, look.name), h('small', {}, m().title))
    TABS.forEach((k, i) => tabButtons[i]!.classList.toggle('on', k === tab))
    const scroll = body.scrollTop
    body.replaceChildren(...TAB_VIEWS[tab]().filter((n) => n instanceof Node))
    body.scrollTop = scroll
    requestAnimationFrame(aimLens)
    el.classList.toggle('folded', folded)
    setText(foldBtn, folded ? m().show : m().hide)
    // A press leaves the focus on its button, and Space or Enter would press it again instead of firing the special.
    if (document.activeElement instanceof HTMLElement && el.contains(document.activeElement)) document.activeElement.blur()
  }

  /** Tells the shell the middle of the widest field around the panel (its layout box, so the slide-in doesn't count). */
  function aimLens() {
    if (!el.isConnected) return
    const w = root.clientWidth
    const hh = root.clientHeight
    const left = el.offsetLeft
    const top = el.offsetTop
    const right = left + el.offsetWidth
    const bottom = top + el.offsetHeight
    const open = [
      { x: left / 2, y: hh / 2, area: left * hh },
      { x: (right + w) / 2, y: hh / 2, area: (w - right) * hh },
      { x: w / 2, y: top / 2, area: top * w },
      { x: w / 2, y: (bottom + hh) / 2, area: (hh - bottom) * w },
    ].reduce((a, b) => (b.area > a.area ? b : a))
    actions.lens(open.x - w / 2, open.y - hh / 2)
  }

  root.append(el)
  render()
  paintMeter()
  addEventListener('resize', aimLens)

  return {
    el,
    tick: () => {
      sampleMeter(meter, g.now, me().damageByMove)
      if (g.now - shownAt < METER.every) return
      shownAt = g.now
      paintMeter()
    },
    refresh: () => render(),
    dispose: () => {
      removeEventListener('resize', aimLens)
      el.remove()
    },
  }
}
