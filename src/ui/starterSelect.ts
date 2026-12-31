import { blitCentered, context2d } from '../engine/pixelart'
import { glyphText, padLabel, printedKeys } from './inputLabels'
import { drawRandom, randomPool } from './partnerRandom'
import { settings } from './settings'
import { playCry, playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { HATCHLING_IDS, HATCHLINGS, isHatchling, isStarter, PLAYABLE, type HatchlingId, type PlayableId } from '../data/hatchlings'
import { REGIONS, type StarterId } from '../data/starters'
import { TYPE_COLORS } from '../data/types'
import { megasOf } from '../data/megas'
import { bodyOf } from '../data/bodies'
import { DIFFICULTY_IDS, type Difficulty } from '../game/difficulty'
import { incubatorSlots, isReady } from '../game/eggs'
import { eggLegend, giftLegend, isRoamer, isLegend, isUltraLegend, LEGEND_IDS, legendEvent, legendFestival, legendPath, LEGENDS, REGULAR_LEGENDS, SWORDS, type LegendEvent, type LegendId, type SwordId } from '../data/legends'
import { ULTRA_BEASTS } from '../data/ultraBeasts'
import { SWORD_DUELS } from '../data/quests'
import { ULTRA_SHINY, ultraCaptured, ultraShinies } from '../game/ultraGifts'
import { beastBallIcon } from '../render/ultraArt'
import { rushOpen } from '../game/rush'
import { openRushSheet, rushBanner, rushPool } from './rush'
import { brasiliaDay } from '../game/day'
import { familyShown } from '../game/eventFamilies'
import { claimOpen, festivalById, festivalEnd, shownLegends } from '../game/festival'
import { eventStanding as legendEventStanding, LEGEND_EVENTS } from '../game/eventLegends'
import { kyuremWords } from '../i18n/natal/kyurem'
import { christmasLegendIcon } from '../render/kyurem'
import { festivalIcon } from './festival'
import { eventLegendIcon } from '../render/halloweenArt'
import { innateText } from './innateText'
import { canPlay, capturedCount, isCaptured, legendSource, questSource, stillMissing, winsNeeded } from '../game/capture'
import { armBlock, armedItems, armItem, BAG_ITEM_IDS, bagCount, type BagItem } from '../game/bag'
import { SHOP_LEVELS } from '../data/shop'
import { capLevel } from '../game/evoItems'
import { MOVES } from '../game/moves'
import { ARMED_DRAW } from '../game/runChoices'
import { armedTms, armTm, tmLimit, type ShelfTm } from '../game/tmShelf'
import { ownsShiny, pickShinyForm, playsShiny } from '../game/shinyPicks'
import { dieIcon, eggIcon, moveIcon, PICKUPS, sparkleIcon, toIconUrl, trophyIcon } from '../render/art'
import { capPips, shopIcon } from './shopIcons'
import { lockedWhere } from './research'
import { cryUrl, drawPokemon, fitSprites, loadedFormSprites, loadedSprites, loadSpecies, portraitUrl, skinSprites, sprites, walkSheet } from '../render/sprites'
import { VIVILLON_DEX, VIVILLON_PATTERNS } from '../data/vivillon'
import { devicePattern } from '../vivillonRegion'
import { pathOfLegend, pathSheet } from './legendPaths'
import type { PathId } from '../data/legendPaths'
import { isOwnWayShiny, OWN_WAY_SHINIES } from '../data/ownWayShinies'
import type { ShinyStarters } from '../game/shinyStarters'
import type { Roamers } from '../game/questSave'
import { WAVE_LEGEND_SHINY } from '../data/legendBosses'
import { equip, shownOn, skinsOf, takeOff, wearing } from '../arena/gemShop'
import { cosmeticPrice, skinFor } from '../data/cosmetics'
import { SKIN_LINES, SKINS, type SkinId, type SkinLine } from '../data/skinCatalog'
import { fetchGems, gemsEnabled, gemsFaked, gemsSignedIn, knownGems, onGems, ownedSet, saveLook, wearableSet } from '../gems'
import { localLook } from '../render/looks'
import { gemAmount, itemName } from './gemBits'
import { formatDay, formatPokeDollarsShort, inLanguage, t } from '../i18n'
import { WINTER_FAMILIES_C_WORDS } from '../i18n/winterFamiliesC'
import { isParadox } from '../data/paradox'
import { paradoxMark } from '../render/winterKitCArt'
import { h, later, rich } from './dom'
import { loadSave, today, ultraToday, updateSave } from './save'
import { typeBadge, type Screen } from './screens'
import { actionBar, backButton, gearButton, segmented, shellScreen, topBar, walletChip } from './shell'
import { detailsSheet, evoLine, shinyPicker, statBars, type SheetTab } from './partnerDetails'
import { masteryRow } from './mastery'
import { purifyDialog, shadowRow } from './shadowPick'
import { runVariant, SHADOW_SHEETS } from '../game/shadow'
import { drawShadowAura } from '../render/shadowAura'
import { isRegion, nationalDex, REGION_IDS, REGIONS as FORM_REGIONS, type RegionId } from '../data/regionalForms'
import { stepGrid, stepSections, type Step } from './gridNav'

/**
 * Phones held upright get the transposed roster (a row per region, three
 * named cells each). Keep in sync with the partner select's media queries
 * in style.css: arrows read it to know which way is a row.
 */
const PHONE = '(orientation: portrait) and (max-width: 700px)'

/** How the shiny of a legend never fought shiny comes (`OWN_WAY_SHINIES`: Zygarde's Cores, Meltan's box, Diancie's diamond), until it's owned. */
const ownWayShiny = (id: PlayableId, owned: ShinyStarters) =>
  isOwnWayShiny(id) && !(id in owned) && h('p', { class: 'partner-blurb locked-blurb' }, rich(t().paths.shiny[id](OWN_WAY_SHINIES[id])))

/** A caught roamer's shiny hunt (`stillRoams` in `game/questSave.ts`): how its shiny comes, and the HP its hunt has left, until the shiny is owned. */
const roamerShiny = (id: PlayableId, save: { shinyStarters: ShinyStarters; roamers: Roamers }) => {
  if (!isRoamer(id) || id in save.shinyStarters) return null
  const left = save.roamers[id] ?? 1
  return [
    h('p', { class: 'partner-blurb locked-blurb' }, rich(t().quests.roam.shinyHunt(Math.round(1 / WAVE_LEGEND_SHINY)))),
    left < 1 && h('p', { class: 'partner-legend-wins' }, t().quests.roam.hpLeft(Math.max(1, Math.round(left * 100)))),
  ]
}

/** The 27 starters, region by region (Grass, Fire, Water each): the roster's DOM order. */
const STARTER_IDS: readonly StarterId[] = REGIONS.flatMap((r) => r.starters)

/** The three types a region's trio covers, in roster order (the desktop rows). */
const ROW_TYPES = STARTER_IDS.slice(0, 3).map((id) => PLAYABLE[id].line[0].types[0]!)

/** Keys that flip the first bag items (the rest are a tap or click away). */
const BAG_KEYS: Partial<Record<BagItem, string>> = { lure: 'KeyC', incense: 'KeyV' }

/** How many hatched families the desktop's "Hatched" teaser row shows before "+n". */
const TEASER = 7

/**
 * The Eggs tab's sections, each starting a new row: the families of the
 * regular eggs, then each region's forms under its header (the families its
 * Ovo de Viagem hatches; most have no playable base form to sit beside), then
 * the Paradox Pokémon under theirs (`data/paradox.ts`).
 */
const EGG_SECTIONS: readonly { region: RegionId | null; paradox?: true; ids: readonly HatchlingId[] }[] = [
  { region: null, ids: HATCHLING_IDS.filter((id) => !isRegion(HATCHLINGS[id].egg) && !isParadox(id)) },
  ...REGION_IDS.map((region) => ({ region, ids: HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === region) })),
  { region: null, paradox: true as const, ids: HATCHLING_IDS.filter(isParadox) },
].filter((section) => section.ids.length > 0)

/** The roster's tabs, in Tab / E order: the starters, the egg families and the legends (Legend mode). */
const TABS = ['starters', 'eggs', 'legends'] as const

type Tab = (typeof TABS)[number]

const tabOf = (id: PlayableId): Tab => (isHatchling(id) ? 'eggs' : isLegend(id) ? 'legends' : 'starters')

type SelectActions = {
  pick: (id: PlayableId) => void
  back: () => void
  /** The Poké Mart; co-op has none (the Bag stays home). */
  mart?: () => void
  settings: () => void
  incubator: () => void
  /** The Boutique's Skins on a skin not owned yet (the skins row); without it (co-op, the Dojo) the row doesn't show. */
  boutique?: (skin: SkinId) => void
  /** Hoopa's Rings with the Pokémon selected, at a level (the Lendários tab's banner, H); without it (co-op, the Dojo) the banner doesn't show. */
  rush?: (id: PlayableId, difficulty: Difficulty) => void
}

/**
 * The partner select: the roster (Starters: 9 regions × Grass/Fire/Water,
 * Eggs: the hatched families, the rest still in their egg, or Legendaries:
 * the legends captured for the Legend mode, the rest a silhouette with their
 * wins so far and where to beat them), the selected
 * partner's panel, the details sheet behind its button, and one action bar
 * (Bag, difficulty, Start, colored by the difficulty).
 *
 * Keyboard: arrows move in the grid (↓ past the starters' last row reaches the eggs, then the legends), Tab/E and Q switch tabs,
 * 1-9 jump to a region, R picks a random unlocked Pokémon from the shown tab, I opens the details, Z flips Normal/Shiny,
 * X cycles the difficulty, C and V arm a Lure and an Incense, O opens the incubator, L the Poké Mart, Enter starts,
 * Esc/Backspace go back.
 * Pointer: a tap selects; only Start starts (a second tap on the selected cell started runs players only meant to pick).
 * Selecting an unlocked Pokémon makes it the lobby's partner (`save.partner`) right away, so Back shows it there.
 * `selected` reads the selected Pokémon, so a rebuilt screen (language switch, back from a sub-screen) keeps it.
 * `tab`: opens on that tab (the lobby's Lendas). `coop`: picking the Pokémon for a co-op room, which plays the normal mode (`COOP_LOCKS`): no
 * Lendários tab, no Bag or Bottle Caps, no Poké Mart, and the host sets the difficulty, so the
 * bar is the armed TMs (they play for the seat, as solo) and "Escolher"; with `coopLegends` (a room with the Modo Lendário on) it's the other way round:
 * only the Lendários tab, only the legends this save captured. `dojo`: picking who trains at the Dojo, the same plain bar ("Treinar"),
 * the captured legends included (they train with their awakenings).
 */
export const starterSelect = (root: HTMLElement, input: Input, actions: SelectActions, initial: PlayableId = 'charmander', opts: { coop?: boolean; coopLegends?: boolean; dojo?: boolean; tab?: 'legends' } = {}): Screen & { selected: () => PlayableId } => {
  const m = t()
  /** Co-op and the Dojo only pick a Pokémon: no Legend mode, Bag, difficulty or Poké Mart, and the partner stays. */
  const plain = opts.coop === true || opts.dojo === true
  const pickLabel = opts.dojo ? m.training.pickGo : m.coop.lobby.pick
  const save = loadSave()
  const unlocked = (id: PlayableId) => canPlay(save, id)
  /** The save with the Normal/Shiny picks made on this screen; any shiny owned (rolled once, a ticket, a shiny hatch) can be picked. */
  let forms = save
  const canPick = (id: PlayableId) => ownsShiny(save, id)
  const shinyOf = (id: PlayableId) => playsShiny(forms, id)

  /** A co-op Legend room picks among the captured legends only. */
  const legendRoom = opts.coop === true && opts.coopLegends === true
  /** Co-op leaves the Legend mode home (no Lendários tab, a legend partner opens on the starters), but for a Legend room, which has only that tab. */
  const tabs: readonly Tab[] = legendRoom ? ['legends'] : opts.coop ? TABS.filter((k) => k !== 'legends') : TABS
  let tab: Tab = legendRoom ? 'legends' : (opts.tab ?? (tabs.includes(tabOf(initial)) ? tabOf(initial) : 'starters'))
  /** Each tab remembers its own cursor, so switching back lands where it was. */
  const firstHatched = HATCHLING_IDS.find((id) => save.hatched[id]) ?? HATCHLING_IDS[0]!
  // An event's families show locked only on its days (`familyShown`): the tab's sections, order and count leave the others out.
  const eggDay = brasiliaDay(today())
  const eggSections = EGG_SECTIONS.map((s) => ({ ...s, ids: s.ids.filter((id) => familyShown(id, save.hatched[id] !== undefined, eggDay)) })).filter((s) => s.ids.length > 0)
  const eggOrder = eggSections.flatMap((s) => s.ids)
  // A festival legend stays out of the tab until its festival is announced (`legendShown`).
  const legendIds = shownLegends(brasiliaDay(today())).filter((id) => !legendRoom || unlocked(id))
  /** The legends' grid and, under their own heading, the Ultra Beasts' (`ULTRA_LEGENDS`). */
  const regularLegendIds = legendIds.filter((id) => !isUltraLegend(id))
  const ultraLegendIds = legendIds.filter(isUltraLegend)
  /** The beast of the week (`game/ultraWeek.ts`) wears a ring of prism light on its cell. */
  const weekBeast = ultraToday()
  const firstCaptured = legendIds.find((id) => isCaptured(save.legends, id)) ?? REGULAR_LEGENDS[0]
  const cursor: { starters: StarterId; eggs: HatchlingId; legends: LegendId } = {
    starters: isStarter(initial) ? initial : 'charmander',
    eggs: isHatchling(initial) ? initial : firstHatched,
    legends: isLegend(initial) ? initial : firstCaptured,
  }
  const current = (): PlayableId => cursor[tab]
  let stage = 0
  let picked = false
  let cryTimer = 0
  let difficulty: Difficulty = save.difficulty
  let bag = save.bag
  let sheet: ReturnType<typeof detailsSheet> | null = null

  /* ---------- Roster ---------- */


  const cellPortrait = (id: PlayableId) => h('img', { class: 'partner-cell-portrait', src: portraitUrl(PLAYABLE[id].line[0].dex, shinyOf(id)), alt: '' })
  /** A family still in its egg (a legend not captured yet): its first stage's silhouette at 2× (a big legend's at 1×), centered on the body (`bodyOf`) and cropped by the cell like a portrait. */
  const cellSilhouette = (id: HatchlingId | LegendId) => {
    const dex = PLAYABLE[id].line[0].dex
    const sheet = walkSheet(dex)
    if (!sheet) return isHatchling(id) ? h('img', { class: 'partner-cell-egg', src: eggIcon(HATCHLINGS[id].egg), alt: '' }) : h('span', { class: 'partner-cell-silhouette' })
    const { bodyH, footY } = bodyOf(dex)
    // A big legend (Lugia's 79 px wings) stays at 1×, or the cell would only show a black blob.
    const scale = isLegend(id) && bodyH > 26 ? 1 : 2
    return h(
      'span',
      { class: 'partner-cell-silhouette' },
      h('i', { style: `width:${sheet.fw}px;height:${sheet.fh}px;background-image:url(${sheet.url});transform:translateY(${((bodyH - 2 * footY) * scale) / 2}px) scale(${scale})` }),
    )
  }
  const shinyTag = () => h('img', { class: 'partner-cell-shiny', src: sparkleIcon(), alt: 'Shiny' })
  /** What an event says of its legend (`LegendUnlock.event`): the Noite das Bruxas' lines are the table's, Natal's its own file's. */
  const eventWords = (event: LegendEvent) => (event === 'christmas' ? kyuremWords() : m.legend.event)
  /** A legend's event badge: Darkrai's Noite das Bruxas 2026, Kyurem's Natal 2026, Cresselia's Festival das Lanternas 2026; null for a regular one. */
  const legendBadge = (id: LegendId) => {
    const f = festivalById(legendFestival(id) ?? '')
    if (f) return { src: festivalIcon(f.id), text: `${m.festival.names[f.id]} ${f.start.slice(0, 4)}` }
    const event = legendEvent(id)
    return event ? { src: event === 'christmas' ? christmasLegendIcon() : eventLegendIcon(), text: eventWords(event).badge } : null
  }
  const eventTag = (id: LegendId) => {
    const badge = legendBadge(id)
    return badge && h('img', { class: 'partner-cell-event', src: badge.src, alt: badge.text, title: badge.text })
  }
  /**
   * Where a legend's event stands today: coming, on (until its last day), or
   * over. A festival legend's is on until its milestone gifts can no longer be opened.
   */
  const eventStanding = (id: LegendId) => {
    const day = brasiliaDay(today())
    const f = festivalById(legendFestival(id) ?? '')
    if (f) return day < f.start ? 'before' : claimOpen(f, day) ? 'on' : 'after'
    const event = legendEvent(id)
    return event ? legendEventStanding(event, day) : null
  }
  /** What the locked card says of the legend's event: Darkrai's dates, or the festival pot that brings Cresselia. */
  const eventText = (id: LegendId, standing: 'before' | 'on' | 'after') => {
    const f = festivalById(legendFestival(id) ?? '')
    const milestone = f?.milestones.find((ms) => ms.reward.kind === 'legend' && ms.reward.legend === id)
    if (f && milestone) {
      const name = m.festival.names[f.id]
      return standing === 'after' ? m.legend.festival.gone(name) : m.legend.festival.prize(name, formatPokeDollarsShort(milestone.pot), formatDay(f.start), formatDay(festivalEnd(f)))
    }
    const event = legendEvent(id) ?? 'halloween'
    const ev = eventWords(event)
    const { from, to } = LEGEND_EVENTS[event]
    return standing === 'before' ? ev.soon(formatDay(from), formatDay(to)) : standing === 'on' ? ev.live(formatDay(to)) : ev.gone
  }
  /** A path legend's locked line (`paths.where`). */
  const pathWhere = (id: LegendId) => {
    const where: Partial<Record<LegendId, string>> = m.paths.where
    return where[id] ?? ''
  }
  /** A Sword of Justice's locked line: the biomes it waits in and its test, read from `SWORD_DUELS` so it follows the numbers. */
  const swordWhere = (id: LegendId) => {
    const sword = SWORDS.find((s) => s === id)
    // Natal's legend says its own place (the table's event line is the Noite das Bruxas').
    if (!sword) return legendEvent(id) === 'christmas' ? kyuremWords().where : m.legend.where[legendSource(id)]
    const { biomes, test }: (typeof SWORD_DUELS)[SwordId] = SWORD_DUELS[sword]
    const d = t().quests.duel
    const rule = test.kind === 'endure' ? d.rules.endure(Math.round(test.floor * 100), test.time) : test.kind === 'power' ? d.rules.power(test.time) : d.rules.speed(test.marks, test.time)
    return d.where(biomes.map((b) => t().world.biomes[b]).join(d.or), d.tests[test.kind], rule)
  }
  /** Opens a path's sheet over the select (its keys wait until it closes). */
  let pathOpen: Screen | null = null
  const pathButton = (path: PathId) =>
    h('button', { class: 'arc-chip partner-path', type: 'button', onclick: () => (playSfx('select'), (pathOpen = pathSheet(root, input, path, { close: () => (pathOpen = null) }))) }, m.paths.open, ' ▸')
  /** A captured path legend with forms still ahead (Zygarde, Kubfu, Meltan): the way to see where its path stands. */
  const pathAfter = (id: PlayableId) => {
    const path = isLegend(id) ? pathOfLegend(id) : null
    return path === 'zygarde' || path === 'kubfu' || path === 'meltan' ? pathButton(path) : null
  }
  const eventLine = (id: LegendId, withText: boolean) => {
    const badge = legendBadge(id)
    const standing = eventStanding(id)
    if (!badge || !standing) return null
    return h('p', { class: 'partner-legend-event' }, h('img', { src: badge.src, alt: '' }), h('b', {}, badge.text), ...(withText ? [' · ', rich(eventText(id, standing))] : []))
  }
  /** What a family's clear says (`game/clears.ts`): the hardest difficulty it beat Mewtwo on. */
  const clearText = (id: PlayableId) => {
    const level = save.clears[id]
    return level ? m.dex.clearedOn(m.difficulty.names[level]) : null
  }
  /** The trophy in a cleared family's corner, in the metal of its hardest clear. */
  const clearTag = (id: PlayableId) => {
    const level = save.clears[id]
    return level ? h('img', { class: 'partner-cell-clear', src: trophyIcon(level), alt: clearText(id) ?? '' }) : null
  }
  /** A Pokémon's Bottle Caps (`game/evoItems.ts`) as pips at the cell's foot, when it has any. */
  const capTag = (id: PlayableId) => (!plain && capLevel(save.caps, id) > 0 ? capPips(capLevel(save.caps, id)) : null)
  const cellTitle = (id: PlayableId, name: string) => [name, clearText(id)].filter((s) => s !== null).join(' · ')

  const cells = new Map<PlayableId, HTMLElement>()
  const starterCell = (id: StarterId) => {
    const el = h(
      'button',
      { class: 'partner-cell', type: 'button', title: cellTitle(id, PLAYABLE[id].name), style: `--t:${PLAYABLE[id].color}`, onclick: () => select(id) },
      cellPortrait(id),
      h('span', { class: 'partner-cell-name' }, PLAYABLE[id].name),
      shinyOf(id) && shinyTag(),
      clearTag(id),
      capTag(id),
    )
    cells.set(id, el)
    return el
  }
  const eggCell = (id: HatchlingId) => {
    const open = unlocked(id)
    const el = h(
      'button',
      {
        class: open ? 'partner-cell egg' : 'partner-cell egg locked',
        type: 'button',
        title: cellTitle(id, open ? PLAYABLE[id].name : m.eggs.locked),
        style: `--t:${open ? PLAYABLE[id].color : '#8890b0'}`,
        onclick: () => select(id),
      },
      open ? cellPortrait(id) : cellSilhouette(id),
      shinyOf(id) && shinyTag(),
      clearTag(id),
      capTag(id),
    )
    cells.set(id, el)
    return el
  }

  /** A legend: its portrait once captured, else its silhouette with the wins it has toward capturing it. */
  const legendCell = (id: LegendId) => {
    const open = unlocked(id)
    const name = PLAYABLE[id].name
    const wins = `${Math.min(save.legends[id] ?? 0, winsNeeded(id))}/${winsNeeded(id)}`
    const week = id === weekBeast
    const el = h(
      'button',
      {
        class: `${open ? 'partner-cell legend' : 'partner-cell legend locked'}${week ? ' ultra-week' : ''}`,
        type: 'button',
        title: [open ? cellTitle(id, name) : legendFestival(id) || giftLegend(id) || eggLegend(id) ? name : `${name} · ${m.legend.wins(wins)}`, week ? m.ultra.week.title : null].filter((s) => s !== null).join(' · '),
        style: `--t:${open ? PLAYABLE[id].color : '#8890b0'}`,
        onclick: () => select(id),
      },
      open ? cellPortrait(id) : cellSilhouette(id),
      !open && !legendFestival(id) && !giftLegend(id) && !eggLegend(id) && !legendPath(id) && h('b', { class: 'partner-cell-count' }, wins),
      eventTag(id),
      isUltraLegend(id) && h('img', { class: 'partner-cell-ultra', src: beastBallIcon(), alt: '' }),
      shinyOf(id) && shinyTag(),
      clearTag(id),
      capTag(id),
    )
    cells.set(id, el)
    return el
  }

  const owned = HATCHLING_IDS.filter((id) => save.hatched[id])
  const tabButtons = {
    starters: h('button', { class: 'partner-tab', type: 'button', role: 'tab', onclick: () => setTab('starters') }, m.partner.starters, h('small', {}, `${STARTER_IDS.length}`)),
    eggs: h('button', { class: 'partner-tab', type: 'button', role: 'tab', onclick: () => setTab('eggs') }, m.eggs.tab, h('small', {}, `${owned.length}/${eggOrder.length}`)),
    legends: h('button', { class: 'partner-tab', type: 'button', role: 'tab', onclick: () => setTab('legends') }, m.legend.tab, h('small', {}, `${capturedCount(save.legends, legendIds)}/${legendIds.length}`)),
  } satisfies Record<Tab, HTMLElement>

  const starterGrid = h(
    'div',
    { class: 'partner-grid' },
    h('div', { class: 'partner-types', 'aria-hidden': 'true' }, h('span'), ...ROW_TYPES.map((type) => h('i', { style: `--t:${TYPE_COLORS[type]}`, title: type.toUpperCase() }))),
    ...REGIONS.map((r) =>
      h('div', { class: 'partner-region' }, h('small', { class: 'partner-reg', title: r.name }, h('span', { class: 'short' }, r.name.slice(0, 3)), h('span', { class: 'long' }, r.name)), ...r.starters.map(starterCell)),
    ),
  )

  /** The teaser's portraits, so a Normal/Shiny pick repaints them too. */
  const teaserPortraits = new Map<PlayableId, HTMLImageElement>()
  const teaserPortrait = (id: PlayableId) => {
    const img = h('img', { src: portraitUrl(PLAYABLE[id].line[0].dex, shinyOf(id)), alt: '' })
    teaserPortraits.set(id, img)
    return img
  }
  /** Desktop only: the hatched families under the grid, a shortcut into the Eggs tab. */
  const teaser = h(
    'div',
    { class: 'partner-teaser' },
    h('small', { class: 'partner-teaser-label' }, m.partner.hatched),
    ...(owned.length > 0
      ? owned.slice(0, TEASER).map((id) =>
          h('button', { class: 'partner-teaser-cell', type: 'button', title: PLAYABLE[id].name, onclick: () => (setTab('eggs'), select(id)) }, teaserPortrait(id)),
        )
      : [h('span', { class: 'partner-teaser-empty' }, m.partner.noneHatched)]),
    h('button', { class: 'partner-teaser-more', type: 'button', onclick: () => setTab('eggs') }, owned.length > TEASER ? `+${owned.length - TEASER} ▸` : '▸'),
  )

  /** A region's header over its forms in the Eggs grid: its Ovo de Viagem, its name in its color and how many of them are hatched. */
  const regionHead = (region: RegionId, ids: readonly HatchlingId[]) =>
    h(
      'h3',
      { class: 'partner-egg-head', style: `--rc:${FORM_REGIONS[region].color}` },
      h('img', { src: eggIcon(region), alt: '', width: 32, height: 32 }),
      h('span', {}, t().travel.forms(t().travel.regions[region])),
      h('small', {}, `${ids.filter((id) => save.hatched[id]).length}/${ids.length}`),
    )
  /** The Paradox Pokémon's header over theirs: an hourglass, their name and how many of them the save has. */
  const paradoxHead = (ids: readonly HatchlingId[]) =>
    h(
      'h3',
      { class: 'partner-egg-head', style: '--rc:#48b8e8' },
      h('img', { src: toIconUrl('paradox', paradoxMark), alt: '', width: 32, height: 32 }),
      h('span', {}, inLanguage(WINTER_FAMILIES_C_WORDS).paradox),
      h('small', {}, `${ids.filter((id) => save.hatched[id]).length}/${ids.length}`),
    )
  const eggGrid = h('div', { class: 'partner-egg-grid' }, ...eggSections.flatMap((s) => [s.region ? regionHead(s.region, s.ids) : s.paradox ? paradoxHead(s.ids) : null, ...s.ids.map(eggCell)]))
  const ready = save.eggs.filter(isReady).length
  const openIncubator = () => (playSfx('select'), later(actions.incubator))
  const eggsPane = h(
    'div',
    { class: 'partner-eggs' },
    eggGrid,
    h(
      'button',
      { class: 'incubator-entry box', type: 'button', onclick: openIncubator },
      h('img', { src: eggIcon('common'), alt: '' }),
      h('span', {}, m.eggs.incubator(save.eggs.length, incubatorSlots(save))),
      ready > 0 && h('b', { class: 'blink' }, m.eggs.readyBadge(ready)),
      h('span', { class: 'key-hint' }, 'O'),
    ),
  )

  /**
   * Lendários: every legend, captured or not, then the Ultra Beasts under their
   * own heading, in one scroller, and what the mode is about. ↑ ↓ read the
   * column count from each grid and cross between the two.
   */
  const legendGrid = h('div', { class: 'partner-egg-grid partner-legend-grid' }, ...regularLegendIds.map(legendCell))
  const ultraGrid = h('div', { class: 'partner-egg-grid partner-legend-grid' }, ...ultraLegendIds.map(legendCell))
  const ultraHead = h(
    'h4',
    { class: 'partner-legend-head' },
    h('img', { src: beastBallIcon(), alt: '' }),
    m.ultra.heading,
    h('small', {}, `${capturedCount(save.legends, ultraLegendIds)}/${ultraLegendIds.length}`),
  )
  /** Hoopa's Rings (`ui/rush.ts`): its level sheet over this screen, which holds its keys while it's open. */
  let rushSheet: Screen | null = null
  /** The purify dialog, open over the select (`purifyDialog`): the select's keys wait for it. */
  let purifyAsk: Screen | null = null
  const askPurify = (run: () => void) => {
    if (purifyAsk) return
    playSfx('select')
    purifyAsk = purifyDialog(root, input, current(), (yes) => {
      purifyAsk?.dispose()
      purifyAsk = null
      if (yes) run()
      else playSfx('move')
    })
  }
  const captured = LEGEND_IDS.filter((id) => isCaptured(save.legends, id))
  const openRush = () => {
    const start = actions.rush
    if (!start || rushSheet || !rushOpen(rushPool(captured).length, 'normal')) return playSfx('denied')
    playSfx('select')
    rushSheet = openRushSheet(root, input, {
      captured,
      best: save.rush,
      start: (difficulty) => {
        const id = current()
        if (!unlocked(id)) return playSfx('denied')
        picked = true
        start(id, difficulty)
      },
      close: () => (rushSheet = null),
    })
  }
  const rushRow = actions.rush && !plain ? rushBanner(rushPool(captured).length, openRush) : null
  // Hoopa's banner and the mode's note scroll with the legends: pinned outside the scroller, they left a phone a sliver of it to swipe.
  const legendsPane = h(
    'div',
    { class: 'partner-legends' },
    h(
      'div',
      { class: 'partner-legend-scroll' },
      rushRow,
      legendGrid,
      ultraLegendIds.length > 0 && ultraHead,
      ultraLegendIds.length > 0 && ultraGrid,
      h('p', { class: 'partner-legend-note' }, rich(opts.dojo ? m.training.legendNote : legendRoom ? (legendIds.length > 0 ? m.coop.lobby.legendNote : m.coop.lobby.noLegend) : m.legend.selectNote)),
    ),
  )

  /** The pad's button for it (Y by default, `random` in the bindings), in the key hint's place while a pad is in use. */
  const { random: padRandom, details: padDetails } = settings().controls.pad
  const randomPad = padRandom === null ? null : h('span', { class: 'pad-only partner-random-pad' }, ...glyphText(padLabel(padRandom)))
  const randomButton = h(
    'button',
    { class: 'partner-random', type: 'button', title: m.partner.randomHint, 'aria-label': m.partner.randomHint, onclick: () => pickRandom() },
    h('img', { src: dieIcon(), alt: '' }),
    h('span', { class: 'partner-random-label' }, m.partner.random),
    h('span', { class: 'key-hint' }, 'R'),
    randomPad,
  )

  const roster = h(
    'section',
    { class: 'partner-roster box' },
    h('div', { class: 'partner-tabs', role: 'tablist' }, ...tabs.map((k) => tabButtons[k]), h('span', { class: 'key-hint' }, 'TAB'), randomButton),
    h('div', { class: 'partner-pane starters' }, starterGrid, teaser),
    eggsPane,
    (!opts.coop || legendRoom) && legendsPane,
  )

  /* ---------- Skins ---------- */

  /**
   * The line's skins (`data/skinCatalog.ts`) under the partner's name, when it
   * has any on sale or owned: Normal and each skin, drawn on the stage shown.
   * One owned is worn (or taken off) here, through the account's look
   * (`saveLook`), and the pedestal wears it; one not owned shows its price and
   * opens the Boutique on it.
   */
  const skinChips = new Map<HTMLCanvasElement, SkinId>()
  const isLine = (id: PlayableId): id is SkinLine => (SKIN_LINES as readonly string[]).includes(id)
  const lineSkins = (id: PlayableId): SkinId[] => {
    if (!actions.boutique || !(gemsEnabled || gemsFaked()) || !isLine(id)) return []
    const owned = ownedSet(knownGems())
    return skinsOf(id).filter((skin) => shownOn(skin, brasiliaDay(today()), owned))
  }
  const skinsRow = (id: PlayableId) => {
    skinChips.clear()
    const skins = lineSkins(id)
    const toBoutique = actions.boutique
    if (skins.length === 0 || !toBoutique) return null
    const g = t().gems.partner
    const status = knownGems()
    const look = status?.look ?? {}
    const wearable = wearableSet(status)
    const worn = skins.find((skin) => wearing(look, skin) && wearable.has(skin)) ?? null
    const chip = (skin: SkinId | null) => {
      const mine = skin === null || wearable.has(skin)
      const on = skin === worn
      const name = skin ? itemName(skin) : g.normal
      const canvas = skin ? h('canvas', { class: 'partner-skin-art', width: 32, height: 32 }) : null
      if (canvas && skin) skinChips.set(canvas, skin)
      const price = skin && !mine ? cosmeticPrice(skin) : null
      return h(
        'button',
        {
          class: `partner-skin${on ? ' on' : ''}${mine ? '' : ' locked'}${skin ? '' : ' normal'}`,
          type: 'button',
          'aria-pressed': String(on),
          'aria-label': skin === null || mine ? (on ? name : g.wear(name)) : g.see(name),
          title: skin === null || mine ? name : g.see(name),
          onclick: () => {
            if (skin && !mine) return leave(() => toBoutique(skin))
            if (on || !status) return
            playSfx('select')
            void saveLook(skin ? equip(look, skin) : worn ? takeOff(look, worn) : look)
          },
        },
        canvas ?? h('span', { class: 'partner-skin-normal' }, g.normal),
        price !== null ? h('small', { class: 'partner-skin-price' }, gemAmount(price)) : null,
      )
    }
    return h('div', { class: 'partner-skins', role: 'group', 'aria-label': g.label }, h('small', { class: 'partner-skins-label' }, g.label), h('div', { class: 'partner-skins-list' }, chip(null), ...skins.map(chip)))
  }
  /** The skin the pedestal wears for `dex`: the account's look, owned and unlocked (`localLook`). */
  const wornSkin = (dex: number) => skinFor(localLook(), dex)
  // The row follows the account (a buy in the Boutique, a sign in, a wear here).
  const offGems = onGems(() => renderHero())

  /* ---------- Partner panel ---------- */

  const sprite = h('canvas', { width: 72, height: 72, class: 'partner-sprite' })
  const hero = h('section', { class: 'partner-hero box' })

  const renderHero = () => {
    const id = current()
    const open = unlocked(id)
    const form = PLAYABLE[id].line[stage]!
    void loadSpecies(form.dex, shinyOf(id)).catch(() => {})
    hero.style.setProperty('--accent', open ? PLAYABLE[id].color : '#8890b0')
    const level = save.clears[id]
    const pedestal = h('div', { class: 'partner-pedestal' }, sprite)
    if (isLegend(id) && !open) {
      const need = winsNeeded(id)
      // Once its event is over, an event legend can't be caught: only the line saying it's gone stays.
      const over = eventStanding(id) === 'after'
      // A festival legend is never fought: no wins to count, only its festival's line. Poipole neither: its line counts the Ultra Beasts captured. Manaphy hatches from its egg.
      const gift = legendFestival(id) !== null || giftLegend(id) || eggLegend(id)
      // A path legend comes from its path (Regigigas by its temple): its sheet says where it stands.
      const path = pathOfLegend(id)
      // The last legend (Arceus) names the regular ones it still waits for.
      const missing = legendSource(id) === 'endless' ? stillMissing(save.legends, id) : []
      // A legend caught its own way (`questSource`) says how instead of counting wins; a roamer shows the HP it has left.
      const quest = questSource(id)
      const roamLeft = isRoamer(id) ? (save.roamers[id] ?? 1) : null
      hero.replaceChildren(
        h(
          'div',
          { class: 'partner-hero-top' },
          pedestal,
          h(
            'div',
            { class: 'partner-id' },
            h('small', { class: 'partner-dex' }, `#${String(nationalDex(form.dex)).padStart(3, '0')}`),
            h('h3', { class: 'partner-name' }, form.name),
            !gift && !path && !quest && h('p', { class: 'partner-legend-wins' }, m.legend.wins(`${Math.min(save.legends[id] ?? 0, need)}/${need}`)),
            roamLeft !== null && h('p', { class: 'partner-legend-wins' }, t().quests.roam.hpLeft(Math.max(1, Math.round(roamLeft * 100)))),
            !over && !gift && !path && h('p', { class: 'partner-blurb locked-blurb' }, rich(swordWhere(id))),
            path && h('p', { class: 'partner-blurb locked-blurb' }, rich(pathWhere(id))),
            path && pathButton(path),
            missing.length > 0 && h('p', { class: 'partner-blurb locked-blurb' }, m.legend.stillMissing(missing.map((other) => LEGENDS[other].line[0].name))),
            giftLegend(id) && h('p', { class: 'partner-blurb locked-blurb' }, rich(m.legend.where.ultraGift)),
            eggLegend(id) && h('p', { class: 'partner-blurb locked-blurb' }, rich(m.legend.where.egg)),
            giftLegend(id) && h('p', { class: 'partner-legend-wins' }, m.ultra.progress(ultraCaptured(save), ULTRA_BEASTS.length)),
            giftLegend(id) && h('p', { class: 'partner-legend-wins' }, m.ultra.shiny.progress(Math.min(ultraShinies(save), ULTRA_SHINY.need), ULTRA_SHINY.need)),
            id === weekBeast && h('p', { class: 'partner-legend-event' }, h('img', { class: 'ultra-ball-icon', src: beastBallIcon(), alt: '' }), h('b', {}, m.ultra.week.title)),
            eventLine(id, true),
            ownWayShiny(id, save.shinyStarters),
          ),
        ),
        ...(over || gift || quest || (path && path !== 'regigigas') ? [] : [h('p', { class: 'partner-blurb partner-intro' }, m.legend.rule(need), ' ', m.legend.shinyRule)]),
      )
      return
    }
    if (isHatchling(id) && !open) {
      const tier = HATCHLINGS[id].egg
      hero.replaceChildren(
        h(
          'div',
          { class: 'partner-hero-top' },
          pedestal,
          h(
            'div',
            { class: 'partner-id' },
            h('h3', { class: 'partner-name' }, m.eggs.locked),
            h('p', { class: 'partner-blurb locked-blurb' }, tier !== 'found' && h('img', { src: eggIcon(tier), alt: '' }), rich(lockedWhere(id) ?? (tier === 'friend' ? m.eggs.friendBlurb : tier === 'haunted' ? m.eggs.hauntedBlurb : tier === 'kecleon' ? m.eggs.kecleonBlurb : m.eggs.lockedBlurb(m.eggs.tiers[tier])))),
          ),
        ),
        // No egg to walk for a family found another way.
        ...(tier === 'found' ? [] : [h('p', { class: 'partner-blurb partner-intro' }, m.eggs.intro)]),
      )
      return
    }
    const onStage = (i: number) => {
      if (i === stage) return
      stage = i
      playSfx('move')
      renderHero()
    }
    /** The way into the details: the wide panel's button at the bottom, and the compact panel's (phones, landscape) beside the shiny pick. */
    const more = (compact: boolean) =>
      h(
        'button',
        { class: compact ? 'partner-more compact' : 'partner-more', type: 'button', onclick: () => openDetails() },
        compact ? m.partner.detailsShort : m.partner.details(megasOf(id).length > 0),
        ' ▸',
        !compact && h('span', { class: 'key-hint' }, printedKeys('I')),
        !compact && padDetails !== null && h('span', { class: 'pad-only partner-random-pad' }, ...glyphText(padLabel(padDetails))),
      )
    hero.replaceChildren(
      h(
        'div',
        { class: 'partner-hero-top' },
        pedestal,
        h(
          'div',
          { class: 'partner-id' },
          // The compact panel (phones) shows the clear as the trophy beside the number, not as its own line.
          h('small', { class: 'partner-dex' }, `#${String(nationalDex(form.dex)).padStart(3, '0')}`, level && h('img', { class: 'partner-dex-clear', src: trophyIcon(level), alt: clearText(id) ?? '', title: clearText(id) ?? '' })),
          h('h3', { class: 'partner-name' }, form.name),
          h('div', { class: 'types' }, ...form.types.map(typeBadge)),
          level && h('p', { class: 'partner-clear' }, h('img', { src: trophyIcon(level), alt: '' }), m.dex.clearedOn(m.difficulty.names[level])),
          // Kept to a line on phones: the details sheet (`more`) spells the innate out; a mouse reads it on hover.
          isLegend(id) && h('p', { class: 'partner-legend-mode', title: innateText(m, id).text }, m.legend.mode, ' · ', `${m.legend.innate}: ${innateText(m, id).name}`),
          isLegend(id) && eventLine(id, false),
          // Poipole's shiny comes from the beasts' shinies (`game/ultraGifts.ts`): the count until it's owned.
          isLegend(id) && giftLegend(id) && !(id in save.shinyStarters) && h('p', { class: 'partner-legend-wins' }, m.ultra.shiny.progress(Math.min(ultraShinies(save), ULTRA_SHINY.need), ULTRA_SHINY.need)),
          // Zygarde's, Meltan's and Diancie's shinies come their own way (`OWN_WAY_SHINIES`): how, until it's owned.
          ownWayShiny(id, save.shinyStarters),
          // A caught roamer keeps roaming until its shiny comes: how, until it's owned.
          ...(roamerShiny(id, save) ?? []),
          h('p', { class: 'partner-blurb' }, m.blurbs[id]),
          // Scatterbug's line names the pattern its Vivillon wears here (the device's region).
          id === 'scatterbug' && h('p', { class: 'partner-blurb' }, h('b', {}, m.gaHook.vivillon.pattern(VIVILLON_PATTERNS[devicePattern()].name)), ' · ', m.gaHook.vivillon.why),
          h('div', { class: 'partner-hero-actions' }, canPick(id) && shinyPicker(shinyOf(id), setShiny), more(true), pathAfter(id)),
          !opts.coop && shadowRow(id, () => renderHero(), askPurify),
        ),
      ),
      masteryRow(id, () => openDetails('mastery')),
      ...[skinsRow(id)].filter((row) => row !== null),
      h('div', { class: 'partner-stats' }, statBars(id, 4)),
      h('div', { class: 'partner-evo' }, evoLine(id, stage, onStage)),
      more(false),
    )
  }

  /* ---------- Action bar ---------- */

  const blurb = h('p', { class: 'partner-blurb-line' })
  const go = h('button', { class: 'partner-go', type: 'button', onclick: () => confirm() }, h('span', { class: 'partner-go-label' }), h('span', { class: 'key-hint' }, 'ENTER'))
  /** Start buttons on screen (the bar's, and the open sheet's): they follow the difficulty's color. */
  const goButtons = () => [go, ...(sheet ? [sheet.go] : [])]
  const paintGo = () =>
    goButtons().forEach((b) => {
      DIFFICULTY_IDS.forEach((d) => b.classList.toggle(d, d === difficulty))
      b.classList.toggle('locked', !unlocked(current()))
    })

  const seg = segmented(
    DIFFICULTY_IDS.map((id) => ({ id, label: m.difficulty.names[id] })),
    difficulty,
    (id) => setDifficulty(id),
  )
  DIFFICULTY_IDS.forEach((id, i) => seg.el.children[i]!.classList.add(id))
  seg.el.setAttribute('role', 'radiogroup')
  seg.el.setAttribute('aria-label', m.difficulty.label)

  /** Picks a level, saved right away so the next run (and the next visit) plays it. */
  const setDifficulty = (id: Difficulty) => {
    if (id === difficulty) return
    difficulty = id
    playSfx('move')
    updateSave((s) => ({ ...s, difficulty: id }))
    seg.set(id)
    blurb.textContent = m.difficulty.blurbs[id]
    paintGo()
  }

  const slots = BAG_ITEM_IDS.map((id) => {
    const key = BAG_KEYS[id]
    return h(
      'button',
      { class: 'partner-slot', type: 'button', role: 'switch', title: m.bag.descriptions[id], onclick: () => toggleBag(id) },
      shopIcon(id),
      h('em', {}),
      key && h('span', { class: 'key-hint' }, key.slice(3)),
    )
  })
  /** The TMs owned at the shop, armed or not for the next runs (`game/tmShelf.ts`), like the Bag's slots. */
  let tms = save.tms
  const tmLimitNow = () => tmLimit(loadSave().shop.level)
  const tmLabel = h('small', { class: 'partner-bag-label' })
  const tmSlots = h('div', { class: 'partner-tms' })
  const renderTms = () => {
    const armed = armedTms(tms, tmLimitNow())
    tmSlots.replaceChildren(
      tmLabel,
      ...tms.owned.map((id) =>
        h(
          'button',
          { class: armed.includes(id) ? 'partner-slot tm on' : 'partner-slot tm', type: 'button', role: 'switch', 'aria-checked': String(armed.includes(id)), 'aria-label': m.bag.tmToggle(MOVES[id].name), title: m.bag.tmToggle(MOVES[id].name), onclick: () => toggleTm(id) },
          h('img', { src: moveIcon(id), alt: '' }),
        ),
      ),
    )
    tmLabel.textContent = `${m.bag.tmsLabel} ${m.bag.armed(armed.length, tmLimitNow())}`
    tmSlots.classList.toggle('hidden', tms.owned.length === 0)
  }
  /** Arms or disarms an owned TM; past the limit, the oldest armed one makes room. */
  const toggleTm = (id: ShelfTm) => {
    const on = !armedTms(tms, tmLimitNow()).includes(id)
    tms = armTm(tms, id, on, tmLimitNow())
    updateSave((s) => ({ ...s, tms: armTm(s.tms, id, on, tmLimitNow()) }))
    playSfx(on ? 'shiny' : 'move')
    blurb.textContent = on ? `${MOVES[id].name}: ${armedTms(tms, tmLimitNow()).length > 1 ? m.runChoices.drawn(ARMED_DRAW.level) : m.shop.tms.text}` : m.difficulty.blurbs[difficulty]
    renderTms()
  }

  /** Different items a run may take: the shop's level says (`SHOP_LEVELS`). */
  const bagLimit = () => SHOP_LEVELS[loadSave().shop.level].bagSlots
  const bagLabel = h('small', { class: 'partner-bag-label' })
  /** Shows the items the player has (or the first two, empty, when the Bag is), and how many are armed of the limit. */
  const renderBag = () => {
    const held = BAG_ITEM_IDS.filter((id) => bagCount(bag, id) > 0)
    const shown = held.length > 0 ? held : BAG_ITEM_IDS.slice(0, 2)
    BAG_ITEM_IDS.forEach((id, i) => {
      const n = bagCount(bag, id)
      const slot = slots[i]!
      slot.classList.toggle('hidden', !shown.includes(id))
      slot.classList.toggle('empty', n === 0)
      slot.classList.toggle('on', bag.armed[id])
      slot.setAttribute('aria-checked', String(bag.armed[id]))
      slot.setAttribute('aria-label', m.bag.toggle(m.bag.descriptions[id], n))
      slot.querySelector('em')!.textContent = `${n}`
    })
    bagLabel.textContent = `${m.bag.label} ${m.bag.armed(armedItems(bag).length, bagLimit())}`
  }
  /**
   * Arms or disarms a bag item for the next run (the run uses it up as it
   * starts), up to the shop level's limit of different items; the line under
   * the difficulty says what it does, or why it can't.
   */
  const toggleBag = (id: BagItem) => {
    const on = !bag.armed[id]
    const block = on ? armBlock(bag, id, bagLimit()) : null
    if (block) {
      if (block === 'full') blurb.textContent = m.bag.full(bagLimit())
      return playSfx('denied')
    }
    bag = armItem(bag, id, on, bagLimit())
    updateSave((s) => ({ ...s, bag: armItem(s.bag, id, on, bagLimit()) }))
    playSfx(on ? 'shiny' : 'move')
    blurb.textContent = on ? m.bag.descriptions[id] : m.difficulty.blurbs[difficulty]
    renderBag()
  renderTms()
  }

  // A co-op room's select keeps the TMs: armed ones play for this seat as they do solo (`coopLoadout` in `main.ts`).
  const bar = plain
    ? opts.coop
      ? actionBar(h('div', { class: 'partner-bag' }, tmSlots), go)
      : actionBar(go)
    : actionBar(
        h('div', { class: 'partner-bag' }, bagLabel, ...slots, tmSlots),
        h('div', { class: 'partner-diff' }, h('div', { class: 'partner-diff-row' }, seg.el, h('span', { class: 'key-hint' }, 'X')), blurb),
        go,
      )
  bar.classList.add('partner-bar')
  if (plain) bar.classList.add('coop')

  /* ---------- State ---------- */

  const renderGo = () => {
    const id = current()
    go.querySelector('.partner-go-label')!.textContent = unlocked(id) ? `${plain ? pickLabel : m.partner.start} ▶` : isLegend(id) ? m.legend.lockedButton : m.eggs.lockedButton
    paintGo()
  }

  const render = () => {
    for (const k of TABS) {
      tabButtons[k].classList.toggle('on', k === tab)
      tabButtons[k].setAttribute('aria-selected', String(k === tab))
    }
    roster.classList.toggle('eggs', tab === 'eggs')
    roster.classList.toggle('legends', tab === 'legends')
    cells.forEach((c, id) => c.classList.toggle('selected', id === current()))
    randomButton.disabled = pool().length === 0
    renderHero()
    renderGo()
  }

  /** Keeps the selected cell in sight inside its scrolling roster. */
  const reveal = () => cells.get(current())?.scrollIntoView({ block: 'nearest', inline: 'nearest' })

  /** Selects a Pokémon (switching to its tab), with a step sound and, once it settles, its cry. */
  const select = (id: PlayableId) => {
    if (id === current()) return
    if (isHatchling(id)) cursor.eggs = id
    else if (isLegend(id)) cursor.legends = id
    else cursor.starters = id
    tab = tabOf(id)
    stage = 0
    if (!plain && unlocked(id)) updateSave((s) => ({ ...s, partner: id }))
    render()
    reveal()
    playSfx('move')
    clearTimeout(cryTimer)
    if (!unlocked(id)) return
    cryTimer = window.setTimeout(() => playCry(cryUrl(PLAYABLE[id].line[0].dex), 0.25), 260)
  }

  /** The Pokémon of the shown tab this mode lets the player pick, but the selected one: what Random draws from (`ui/partnerRandom.ts`). */
  const randomShown = (): readonly PlayableId[] => (tab === 'eggs' ? eggOrder : tab === 'legends' ? legendIds : STARTER_IDS)
  const pool = () => randomPool(randomShown(), current(), unlocked)

  /** Random: selects one of the tab's unlocked Pokémon (never the one already selected); it doesn't start the run. */
  const pickRandom = () => {
    const id = drawRandom(pool(), Math.random())
    if (id === null) return playSfx('denied')
    select(id)
  }

  const setTab = (next: Tab) => {
    if (next === tab) return
    select(cursor[next])
  }

  /** Picks Normal or Shiny for the selected Pokémon, saved for its next run. */
  function setShiny(shiny: boolean) {
    const id = current()
    if (!canPick(id) || shinyOf(id) === shiny) return
    forms = pickShinyForm(forms, id, shiny)
    updateSave((s) => pickShinyForm(s, id, shiny))
    playSfx(shiny ? 'shiny' : 'move')
    const cell = cells.get(id)!
    const portrait = portraitUrl(PLAYABLE[id].line[0].dex, shiny)
    cell.querySelector<HTMLImageElement>('.partner-cell-portrait')!.src = portrait
    const teased = teaserPortraits.get(id)
    if (teased) teased.src = portrait
    cell.querySelector('.partner-cell-shiny')?.remove()
    if (shiny) cell.append(shinyTag())
    renderHero()
  }

  /** An arrow: a step in the shown grid (the starters' columns are regions on wide screens, rows on phones). */
  const step = (dir: Step) => {
    if (tab === 'eggs') {
      const cols = getComputedStyle(eggGrid).gridTemplateColumns.split(' ').length || 1
      const next = stepSections(eggOrder.indexOf(cursor.eggs), dir, cols, eggSections.map((section) => section.ids.length))
      if (next === 'above') return setTab('starters')
      if (next === 'below') return tabs.includes('legends') ? setTab('legends') : undefined
      return select(eggOrder[next]!)
    }
    if (tab === 'legends') {
      // The Ultra Beasts' grid sits under the legends': ↓ off the legends' last row goes into it, ↑ off its first comes back.
      const ultra = ultraLegendIds.includes(cursor.legends)
      const list = ultra ? ultraLegendIds : regularLegendIds
      // A co-op Legend room's grid holds only the captured legends: none, no step.
      if (list.length === 0) return
      const cols = getComputedStyle(ultra ? ultraGrid : legendGrid).gridTemplateColumns.split(' ').length || 1
      const at = list.indexOf(cursor.legends)
      const next = stepGrid(at, dir, cols, list.length)
      if (next === 'above') return ultra ? select(regularLegendIds[Math.min(regularLegendIds.length - 1, (Math.ceil(regularLegendIds.length / cols) - 1) * cols + (at % cols))]!) : tabs.includes('eggs') ? setTab('eggs') : undefined
      if (next === 'below') return !ultra && ultraLegendIds.length > 0 ? select(ultraLegendIds[Math.min(ultraLegendIds.length - 1, at % cols)]!) : undefined
      select(list[next]!)
      return
    }
    const i = STARTER_IDS.indexOf(cursor.starters)
    const [region, type] = [Math.floor(i / 3), i % 3]
    const phone = matchMedia(PHONE).matches
    const next = phone ? stepGrid(i, dir, 3, STARTER_IDS.length) : stepGrid(type * REGIONS.length + region, dir, REGIONS.length, STARTER_IDS.length)
    if (next === 'below') return setTab('eggs')
    if (next === 'above') return
    select(phone ? STARTER_IDS[next]! : STARTER_IDS[(next % REGIONS.length) * 3 + Math.floor(next / REGIONS.length)]!)
  }

  const confirm = () => {
    if (picked) return
    const id = current()
    if (!unlocked(id)) return playSfx('denied')
    picked = true
    clearTimeout(cryTimer)
    playSfx('select')
    playCry(cryUrl(PLAYABLE[id].line[0].dex))
    actions.pick(id)
  }

  const closeDetails = () => {
    if (!sheet) return
    sheet.el.remove()
    sheet = null
    playSfx('move')
  }

  function openDetails(at: SheetTab = 'status') {
    const id = current()
    if (sheet || !unlocked(id)) return
    playSfx('select')
    sheet = detailsSheet({
      id,
      stage,
      shiny: shinyOf(id),
      tab: at,
      go: h('button', { class: 'partner-go', type: 'button', onclick: () => confirm() }, plain ? pickLabel : m.partner.startWith(PLAYABLE[id].name)),
      onStage: (i) => ((stage = i), renderHero()),
      onClose: closeDetails,
    })
    el.append(sheet.el)
    paintGo()
  }

  /** Leaves for another screen after this press is done. */
  const leave = (fn: () => void) => (playSfx('select'), later(fn))
  const mart = plain ? undefined : actions.mart
  const back = () => (playSfx('move'), later(actions.back))

  const off = input.onKey((key) => {
    if (pathOpen) return
    if (rushSheet) return
    if (purifyAsk) return
    if (key === 'KeyH' && rushRow) return openRush()
    if (sheet?.onKey(key)) return
    if (key === 'KeyX' && !plain) return setDifficulty(DIFFICULTY_IDS[(DIFFICULTY_IDS.indexOf(difficulty) + 1) % DIFFICULTY_IDS.length]!)
    if (key === 'KeyZ') return setShiny(!shinyOf(current()))
    const item = plain ? undefined : BAG_ITEM_IDS.find((i) => BAG_KEYS[i] === key)
    if (item) return toggleBag(item)
    if (sheet) return
    if (key === 'ArrowLeft' || key === 'KeyA') step('left')
    else if (key === 'ArrowRight' || key === 'KeyD') step('right')
    else if (key === 'ArrowUp' || key === 'KeyW') step('up')
    else if (key === 'ArrowDown' || key === 'KeyS') step('down')
    else if (key === 'Tab' || key === 'KeyE' || key === 'PageDown') setTab(tabs[(tabs.indexOf(tab) + 1) % tabs.length]!)
    else if (key === 'KeyQ' || key === 'PageUp') setTab(tabs[(tabs.indexOf(tab) + tabs.length - 1) % tabs.length]!)
    else if (/^Digit[1-9]$/.test(key)) select(STARTER_IDS[(Number(key.slice(5)) - 1) * 3 + (STARTER_IDS.indexOf(cursor.starters) % 3)]!)
    else if (key === 'KeyR') pickRandom()
    else if (key === 'KeyI') openDetails()
    else if (key === 'KeyM') openDetails('mastery')
    else if (key === 'KeyO') openIncubator()
    else if (key === 'KeyL' && mart) leave(mart)
    else if (key === 'Escape' || key === 'Backspace') back()
    else if (key === 'Enter' || key === 'Space') confirm()
  })
  /** Tab switches the roster's tabs here, not the browser's focus. */
  const holdTab = (e: KeyboardEvent) => e.code === 'Tab' && e.preventDefault()
  window.addEventListener('keydown', holdTab)

  const el = shellScreen({
    class: 'partner-screen',
    top: topBar({
      left: backButton(back),
      title: h('span', {}, h('span', { class: 'partner-title-long' }, m.partner.title), h('span', { class: 'partner-title-short' }, m.partner.titleShort)),
      right: [mart && walletChip(save.wallet, { label: m.mart.open, onClick: () => leave(mart), key: 'L' }), gearButton(() => leave(actions.settings))],
    }),
    body: [h('div', { class: 'partner-layout' }, hero, roster)],
    bottom: bar,
  })
  root.append(el)
  blurb.textContent = m.difficulty.blurbs[difficulty]
  renderBag()
  renderTms()
  render()
  requestAnimationFrame(reveal)
  if (gemsSignedIn() && lineSkins(current()).length > 0) void fetchGems()

  /** Draws the selected Pokémon idling on its pedestal: a bobbing Poké Ball while it loads, a dark silhouette while still in its egg. */
  const tick = (time: number) => {
    const id = current()
    const dex = PLAYABLE[id].line[stage]!.dex
    const locked = !unlocked(id)
    const ctx = context2d(sprite)
    ctx.clearRect(0, 0, sprite.width, sprite.height)
    const skin = locked ? null : wornSkin(dex)
    // Vivillon wears the device's pattern on the pedestal too (Meadow is its own sheets).
    const own = devicePattern()
    const pattern = !locked && dex === VIVILLON_DEX && own !== 'meadow' ? own : null
    const s = (skin && skinSprites(skin, dex, shinyOf(id))) || (pattern && sprites(dex, shinyOf(id), pattern)) || (shinyOf(id) && loadedSprites(dex, true)) || loadedSprites(dex)
    // Each skin chip idles on the stage shown (or the skin's first one, when it doesn't dress that stage).
    for (const [canvas, chipSkin] of skinChips) {
      const ctx = context2d(canvas)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const covers = SKINS[chipSkin].dexes as readonly number[]
      const art = skinSprites(chipSkin, covers.includes(dex) ? dex : covers[0]!, shinyOf(id))
      if (art) drawPokemon(ctx, fitSprites(art, canvas.width - 4, 0), 'Idle', 0, time, canvas.width / 2, canvas.height - 3)
    }
    // A Shadow played as one burns in its aura on the pedestal too (SpriteCollab's Shadow Mewtwo wears its own sheets).
    const variant = locked ? null : runVariant(loadSave().shadows, id)
    const shadowSheets = variant === 'shadow' ? SHADOW_SHEETS[dex] : undefined
    const look = (shadowSheets && loadedFormSprites(dex, shadowSheets)) || s
    if (look && variant === 'shadow' && !shadowSheets) drawShadowAura(ctx, look, 'Idle', 0, time, sprite.width / 2, sprite.height - 6, time)
    if (look) drawPokemon(ctx, look, 'Idle', 0, locked ? 0 : time, sprite.width / 2, sprite.height - 6, { tint: locked ? { color: '#283048', amount: 1 } : undefined })
    else blitCentered(ctx, PICKUPS.pokeball(), sprite.width / 2, sprite.height / 2 + Math.round(Math.sin(time * 6) * 2))
  }

  return { el, tick, selected: current, dispose: () => (off(), offGems(), pathOpen?.dispose(), clearTimeout(cryTimer), window.removeEventListener('keydown', holdTab), rushSheet?.dispose(), purifyAsk?.dispose(), el.remove()) }
}
