import { RAID, RAID_BOSSES } from '../data/tera'
import manifest from '../data/sprites.generated.json'
import { isForceLegend, isLakeLegend, isRuinsRegi, SWORDS, type ForceId, type SwordId } from '../data/legends'
import { FORCE_ROAM, RUINS } from '../data/forces'
import { DUEL, ROAM } from '../data/quests'
import { RUSH_ORDER } from '../data/rush'

const isSword = (id: string): id is SwordId => SWORDS.some((s) => s === id)
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies'
import { BRANCHES, branchesOf, branchStage, type BranchId } from '../data/branches'
import { HATCHLING_IDS, PLAYABLE, type HatchlingId, type PlayableId } from '../data/hatchlings'
import { STARTER_IDS, type Region, type StarterId } from '../data/starters'
import { dexRegionOf, NATIONAL_LAST, regionOf, SHEETLESS, type DexRegion } from '../data/nationalDex'
import { inDexGoal } from '../game/dexRegions'
import { brasiliaDay, type DayKey } from '../game/day'
import { familySecret, secretFamilyDex } from '../game/eventFamilies'
import type { PokeType } from '../data/types'
import { isRiftLegend, RIFT, type RiftLegend } from '../data/rifts'
import { DOMAINS } from '../data/domains'
import { HIDEOUT, HIDEOUT_BOSSES } from '../data/rocketHideout'
import { GRAVEYARD, HIDDEN, hiddenOf, PLACE, PLACE_IDS, PLACES, type PlaceId } from '../data/places'
import { SUMMONS } from '../data/traits'
import { bossCandidates, EVENTS, nightCandidates, RUN_LENGTH, STAGES, TRIO_IDS, TRIOS, winterCandidates, type TrioId } from '../data/waves'
import { NIGHT_BOSSES } from '../data/halloween'
import { ENDLESS, REAPER } from '../game/endless'
import { MEOWTH_DEX } from '../game/mapEventRules'
import { LISTED_ENEMIES } from '../data/species'
import { WINTER_BOSS } from '../data/winterBosses'
import { SPECIAL_COMPANION_IDS, SPECIAL_COMPANIONS, type SpecialCompanionId } from '../data/companions'
import { TAILOR } from '../data/visitors'
import { isUltraBeast, WORMHOLE } from '../data/ultraBeasts'
import { eventRevealed, secretDex } from '../game/eventLegends'
import { EVENT_LEGENDS, eggLegend, giftLegend, LEGEND_IDS, legendEvent, LEGENDS, legendFestival, PATH_LEGENDS, type LegendEvent, type LegendId, type LegendUnlock } from '../data/legends'
import { ZERAORA } from '../data/mythicals'
import { COSMOG_DEX, PATH_FORMS, REGIGIGAS } from '../data/legendPaths'
import { nationalDex } from '../data/regionalForms'

/**
 * The site's Pokédex model: every species the game uses, derived from
 * `data/*` (never written by hand), so a new starter or boss shows up here on
 * the next build.
 */

export const ROLES = ['starter', 'egg', 'enemy', 'boss', 'legendary', 'event'] as const

export type Role = (typeof ROLES)[number]

export type Sheet = { frameWidth: number; frameHeight: number; durations: readonly number[] }

type ManifestAnims = { Idle?: Sheet; Walk?: Sheet }
type ManifestEntry = { anims: ManifestAnims; portrait?: boolean; shiny?: { anims: ManifestAnims; portrait: boolean } }

const MANIFEST: Record<string, ManifestEntry> = manifest

export type SpriteSet = { idle: Sheet; walk: Sheet }

export type Sprites = { normal: SpriteSet; shiny: SpriteSet | null; portrait: boolean; shinyPortrait: boolean }

export type DexEntry = {
  /** Anchor id, e.g. `charizard`. */
  slug: string
  dex: number
  name: string
  types: readonly PokeType[]
  role: Role
  region: Region
  sprites: Sprites
  /**
   * `starter`: playable, a starter or an egg family (`role: 'egg'`); `wild` set when the species also roams the horde,
   * `branch` when it's a stage a branching evolution can go to (`data/branches.ts`).
   * `event`: met at a map event (the fleeing Meowth), not in the horde.
   * `companion`: a gift-only companion (`data/companions.ts`), listed as an event Pokémon.
   */
  source:
    | { kind: 'starter'; id: PlayableId; stage: number; wild?: EnemyId; branch?: BranchId }
    | { kind: 'wild'; id: EnemyId }
    | { kind: 'event' }
    | { kind: 'companion'; id: SpecialCompanionId }
    /** `cameo`: seen only in a domain's scene (Cresselia breaking Darkrai's nightmare, `LegendDomain.cameo`), never fought. */
    | { kind: 'cameo'; by: RiftLegend }
    /** `lobby`: lives only in the lobby (Leavanny, the Boutique's tailor, `TAILOR`). */
    | { kind: 'lobby' }
    /** `cards`: seen only on the cards of the Poké Realm café's card game (Unown's letters, `realm/games/unown.ts`). */
    | { kind: 'cards' }
    /** `summon`: called in by a playable family's mechanic, never fought (Tatsugiri's Dondozo, `data/seasonOneKits.ts`). */
    | { kind: 'summon' }
    /** `gift`: a legend that's never fought, only given (Poipole, for capturing the Ultra Beasts, `game/ultraGifts.ts`). */
    | { kind: 'gift'; id: LegendId }
    /**
     * `path`: a path legend (`data/legendPaths.ts`) or its form of another species (Urshifu, Melmetal), never
     * fought; `legend` null for Cosmog's line, which lives in the lobby and grows into Solgaleo or Lunala.
     */
    | { kind: 'path'; legend: LegendId | null }
}

/** Main-series region a species debuted in, from its national dex number (`data/nationalDex.ts`). */
export { regionOf } from '../data/nationalDex'

export const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace('♀', '-f')
    .replace('♂', '-m')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const spriteSet = (anims: ManifestAnims | undefined): SpriteSet | null =>
  anims?.Idle && anims.Walk ? { idle: anims.Idle, walk: anims.Walk } : null

/** Sprite sheets of a species; every species the game loads ships Idle and Walk (see `scripts/fetch-assets.mjs`). */
export const spritesOf = (dex: number): Sprites => {
  const entry = MANIFEST[String(dex)]
  const normal = spriteSet(entry?.anims)
  if (!entry || !normal) throw new Error(`No Idle/Walk sprites for dex ${dex}`)
  return {
    normal,
    shiny: spriteSet(entry.shiny?.anims),
    portrait: entry.portrait === true,
    shinyPortrait: entry.shiny?.portrait === true,
  }
}

const base = (dex: number, name: string, types: readonly PokeType[]) => ({
  slug: slugOf(name),
  dex,
  name,
  types,
  region: regionOf(dex),
  sprites: spritesOf(dex),
})

/** The first enemy of each species: the horde's own, ahead of a night boss of the same species (`HALLOWEEN.bosses`), which shares its card. A secret enemy has none (`LISTED_ENEMIES`). */
const wildByDex = LISTED_ENEMIES.reduce((byDex, id) => (byDex.has(ENEMIES[id].dex) ? byDex : byDex.set(ENEMIES[id].dex, id)), new Map<number, EnemyId>())

/** The Noite das Bruxas night boss of a species, if it has one: its card shows that boss's attacks. */
export const nightBossOf = (dex: number): EnemyId | null => NIGHT_BOSSES.find((id) => ENEMIES[id].dex === dex) ?? null

/** A playable line's stages, then the branches its evolution can take (Eevee's eight, Gallade…), each at the stage it replaces. */
const playableEntries = (id: PlayableId, role: Role): DexEntry[] => {
  const branchOf = new Map<number, BranchId>(branchesOf(id).map((b) => [BRANCHES[b].dex, b]))
  const stages = PLAYABLE[id].line.map((stage, i) => ({ stage, i }))
  const branches = [...branchOf.values()].map((b) => ({ stage: branchStage(b), i: BRANCHES[b].stage }))
  const seen = new Set<number>()
  return [...stages, ...branches].flatMap(({ stage, i }) => {
    if (seen.has(stage.dex)) return []
    seen.add(stage.dex)
    const branch = branchOf.get(stage.dex)
    const source = { kind: 'starter', id, stage: i, wild: wildByDex.get(stage.dex), ...(branch ? { branch } : {}) } as const
    return [{ ...base(stage.dex, stage.name, stage.types), role, source } satisfies DexEntry]
  })
}

const wildEntry = (id: EnemyId): DexEntry => {
  const e = ENEMIES[id]
  const role: Role = 'legendary' in e ? 'legendary' : 'boss' in e ? 'boss' : 'enemy'
  return { ...base(e.dex, e.name, e.types), role, source: { kind: 'wild', id } }
}

const eventEntry = (): DexEntry => ({ ...base(MEOWTH_DEX, 'Meowth', ['normal']), role: 'event', source: { kind: 'event' } })

const companionEntry = (id: SpecialCompanionId): DexEntry => {
  const c = SPECIAL_COMPANIONS[id]
  return { ...base(c.dex, c.name, c.types), role: 'event', source: { kind: 'companion', id } }
}

/** The domains' cameos (`LegendDomain.cameo`), listed as event Pokémon. */
const cameoEntries = (): DexEntry[] =>
  (Object.keys(DOMAINS) as RiftLegend[]).flatMap((by) => {
    const c = DOMAINS[by]?.cameo
    return c ? [{ ...base(c.dex, c.name, c.types), role: 'event' as const, source: { kind: 'cameo' as const, by } }] : []
  })

/** Who lives only in the lobby (Leavanny at the Boutique), as event Pokémon. */
const lobbyEntries = (): DexEntry[] => [{ ...base(TAILOR.dex, TAILOR.name, TAILOR.types), role: 'event', source: { kind: 'lobby' } }]

/** Who's only on the café's Unown cards, as an event Pokémon. */
const cardEntries = (): DexEntry[] => [{ ...base(201, 'Unown', ['psychic']), role: 'event', source: { kind: 'cards' } }]

/** The path legends that are never fought, and their forms of other species (Urshifu, Melmetal), as legendaries. */
const pathEntries = (): DexEntry[] =>
  PATH_LEGENDS.filter((id) => !wildByDex.has(LEGENDS[id].line[0].dex)).flatMap((id): DexEntry[] => {
    const own = LEGENDS[id].line[0]
    const forms = Object.values(PATH_FORMS).flatMap((f): DexEntry[] => (f.legend === id && 'dex' in f && f.dex !== own.dex ? [{ ...base(f.dex, f.name, 'types' in f ? f.types : own.types), role: 'legendary', source: { kind: 'path', legend: id } }] : []))
    const unique = forms.filter((f, i) => forms.findIndex((o) => o.dex === f.dex) === i)
    return [{ ...base(own.dex, own.name, own.types), role: 'legendary', source: { kind: 'path', legend: id } }, ...unique]
  })

/** Cosmog's line, which lives in the lobby (`COSMOG_DEX`), as legendaries of a path. */
const cosmogEntries = (): DexEntry[] => [
  { ...base(COSMOG_DEX.cosmog, 'Cosmog', ['psychic']), role: 'legendary', source: { kind: 'path', legend: null } },
  { ...base(COSMOG_DEX.cosmoem, 'Cosmoem', ['psychic']), role: 'legendary', source: { kind: 'path', legend: null } },
]

/** Who a family's mechanic calls in (Tatsugiri's Dondozo), as event Pokémon. */
const summonEntries = (): DexEntry[] => [{ ...base(977, 'Dondozo', ['water']), role: 'event', source: { kind: 'summon' } }]

/** Whether a legend only ever comes out of the Escavação (Diancie). */
const dugUp = (id: LegendId) => {
  const unlock: LegendUnlock = LEGENDS[id].unlock
  return unlock.dig === true
}

/** The legends only ever given, never fought (Poipole, Manaphy from its egg, Diancie out of the Escavação): no wild entry stands for them. */
const giftEntries = (): DexEntry[] =>
  LEGEND_IDS.filter((id) => giftLegend(id) || eggLegend(id) || dugUp(id)).map((id) => {
    const own = LEGENDS[id].line[0]
    return { ...base(own.dex, own.name, own.types), role: 'legendary', source: { kind: 'gift', id } }
  })

/** National order, a regional form right after its species. */
const byDex = (a: DexEntry, b: DexEntry) => nationalDex(a.dex) - nationalDex(b.dex) || a.dex - b.dex

/**
 * The in-game Pokédex, in national dex order: every species a run can bring,
 * so exactly what the save may hold (`GAME_SPECIES`). The Pokédex screen, the
 * Caixa do PC, the Trainer Card and the profile count these. Egg families that
 * also roam the horde get one card, the playable one; a night boss shares its
 * species' card. `secret` species have no card yet (`secretSpecies`: an event
 * legend before its reveal, a secret event family before the day it comes
 * out): today's by the clock when not given, which is the build's day for the
 * site; the game passes its own day's (`ui/dexToday.ts`).
 */
export const gameDex = (secret: ReadonlySet<number> = secretToday()): DexEntry[] => {
  const playable = [...STARTER_IDS.flatMap((id) => playableEntries(id, 'starter')), ...HATCHLING_IDS.flatMap((id) => playableEntries(id, 'egg'))]
  const listed = new Set(playable.map((e) => e.dex))
  const wild = [...wildByDex].filter(([dex]) => !listed.has(dex)).map(([, id]) => wildEntry(id))
  return [...playable, ...wild, ...giftEntries(), ...pathEntries(), eventEntry()].filter((e) => !secret.has(e.dex)).sort(byDex)
}

/** The species still secret on `day`: a secret event legend's before its reveal (`secretDex`) and a secret event family's before the day it comes out (`secretFamilyDex`). */
export const secretSpecies = (day: DayKey): ReadonlySet<number> => new Set([...secretDex(day), ...secretFamilyDex(day)])

/** The species still secret today, by the clock (`secretSpecies`). */
export const secretToday = () => secretSpecies(brasiliaDay(new Date()))

/** The legends the site may name today, by the clock (the build's day): every one but an event legend still secret (`eventRevealed`). */
export const siteLegends = (): readonly LegendId[] => {
  const today = brasiliaDay(new Date())
  return LEGEND_IDS.filter((id) => eventRevealed(id, today))
}

/** The families the site may name today, by the clock (the build's day): every one but a secret one not out yet (`familySecret`). */
export const siteFamilies = (): ReadonlyArray<StarterId | HatchlingId> => {
  const today = brasiliaDay(new Date())
  return [...STARTER_IDS, ...HATCHLING_IDS.filter((id) => !familySecret(id, today))]
}

/** The signature moves of the families and the legends still secret today: the site's lists of moves leave them out too. */
export const secretMoves = (): ReadonlySet<string> => {
  const today = brasiliaDay(new Date())
  return new Set([
    ...HATCHLING_IDS.filter((id) => familySecret(id, today)).map((id) => PLAYABLE[id].signature),
    ...LEGEND_IDS.filter((id) => !eventRevealed(id, today)).map((id) => LEGENDS[id].signature),
  ])
}

/**
 * Whether a run can knock the species out, so the Pokédex counts its defeats:
 * the horde's (wild, or a playable family that also roams it) and the fleeing
 * Meowth. The families only played or hatched and the legends only given or
 * walked (`gift`, `path`) are seen but never fought.
 */
export const defeatable = (e: DexEntry) => e.source.kind === 'wild' || e.source.kind === 'event' || (e.source.kind === 'starter' && e.source.wild !== undefined)

/**
 * What the in-game Pokédex's counters count, the numbers its copy states
 * (the changelog, the static pages, `llms.txt`): its `entries` (seen ones'
 * total), the National Dex `species` among them and the `forms` on top (a
 * regional form or another form with its own card, Eternal Floette), and how
 * many are `defeatable`. `entries` is `gameDex()`, passed in when it's at hand.
 */
export const dexTotals = (entries: readonly DexEntry[] = gameDex()) => {
  const species = new Set(entries.map((e) => nationalDex(e.dex))).size
  return { entries: entries.length, species, forms: entries.length - species, defeatable: entries.filter(defeatable).length }
}

/**
 * A region's numbers as the game's Pokédex and the site both show them,
 * counted the same way as the in-game grid's cells (a regional form is its
 * own, in its form's region): the species the game has (`inGame`) of all the
 * region's (`total`, adding each National Dex number it still lacks), how
 * many of them its title asks for (`goal`, `game/dexRegions.ts`), the ones
 * that don't count (`left`: the mythicals and the event legends, by name)
 * and how many SpriteCollab's artists are still drawing (`drawing`).
 * `entries` is `gameDex()`, passed in when it's already at hand.
 */
export const regionCounts = (region: DexRegion, entries: readonly DexEntry[] = gameDex()) => {
  const game = entries.filter((e) => dexRegionOf(e.dex) === region)
  const have = new Set(game.map((e) => nationalDex(e.dex)))
  const missing = Array.from({ length: NATIONAL_LAST }, (_, i) => i + 1).filter((n) => dexRegionOf(n) === region && !have.has(n))
  const left = game.filter((e) => !inDexGoal(e.dex)).map((e) => e.name)
  return { inGame: game.length, total: game.length + missing.length, goal: game.length - left.length, left, drawing: missing.filter((n) => SHEETLESS.has(n)).length }
}

/**
 * The site's Pokédex: every species the game loads, `gameDex()` plus the
 * gift-only companions, the domains' cameos, the lobby's Leavanny and the
 * café cards' Unown (never met in a run, so never counted in game).
 */
export const pokedex = (secret: ReadonlySet<number> = secretToday()): DexEntry[] => {
  const game = gameDex(secret)
  const listed = new Set(game.map((e) => e.dex))
  // Leavanny roams the horde too: its wild card stands for the tailor's.
  const extras = [...SPECIAL_COMPANION_IDS.map(companionEntry), ...cameoEntries(), ...lobbyEntries(), ...cardEntries(), ...summonEntries(), ...cosmogEntries()].filter((e) => !listed.has(e.dex))
  return [...game, ...extras].sort(byDex)
}

/* ---------------- When a wild Pokémon shows up ---------------- */

export type Appearance =
  /** May be drawn into the regular spawn pool between two run times (seconds). */
  | { kind: 'horde'; from: number; until: number }
  /** May lead a swarm or ring (each run draws its own). */
  /** `fixed`: the event always brings this species instead of drawing one from the run's horde. */
  | { kind: 'swarm' | 'ring'; at: number; count: number; fixed?: boolean }
  /** `chance` is 1 for bosses that always come (a rare slot drawn among several splits its chance). */
  | { kind: 'boss'; at: number; chance: number }
  /** A Noite das Bruxas night boss (`HALLOWEEN.bosses`): takes the boss slot at `at` in haunted runs, drawn among its pool (`chance` each). */
  | { kind: 'night'; at: number; chance: number }
  /**
   * One of Natal 2026's bosses (`data/winterBosses.ts`), in a Christmas run: a winter boss
   * in the slot at `at`, Delibird Noel or the Christmas Night's guest around `at`. Only the boss's own entry has it, which
   * has no card (its species' card is the horde's): the site's copy doesn't tell of the event's bosses yet, so no page says them.
   */
  | { kind: 'winter'; at: number }
  /** A trio slot's boss, in the runs that draw `trio`. */
  | { kind: 'trio'; at: number; trio: TrioId }
  /** Waits behind a legendary rift, which first opens at `from`. */
  | { kind: 'rift'; from: number }
  /** An event legend (`EVENT_LEGENDS`): its event's rift may take a rift's place in a run of that `event` (a haunted run, a Christmas run), from `from`. */
  | { kind: 'eventRift'; from: number; event: LegendEvent }
  /** A Tera Raid's giant (`RAID_BOSSES`), in a den from `from`; `stellar` for Terapagos, the weekends' 7★ raid of the day. */
  | { kind: 'raid'; from: number; stellar: boolean }
  /** An Ultra Beast (`data/ultraBeasts.ts`): its Ultra Wormhole opens once a solo run, at `at`. */
  | { kind: 'wormhole'; at: number }
  /** Hunts the player in endless mode from `at`. */
  | { kind: 'reaper'; at: number }
  /** Wakes in its temple (`REGIGIGAS`), which rises between `from` and `until` in the runs of the Regi trio's captor. */
  | { kind: 'temple'; from: number; until: number }
  /** Lives in a place (`data/places.ts`), coming out from `from`; `boss` for the place's own boss. */
  | { kind: 'place'; place: PlaceId; from: number; boss: boolean }
  /** Pops out of a hidden zone's spots (its lucky ones), from `from`. */
  | { kind: 'hidden'; place: PlaceId; from: number }
  /** Called in by a summoner (Nidoqueen's Nidoran). */
  | { kind: 'summoned'; by: EnemyId }
  /** Comes at the player in a legendary's domain (`by`'s rift): its crossing's retinue, adds it calls in or keepers of its barrier. */
  | { kind: 'retinue'; by: EnemyId }
  /** A roaming lake legend (`game/roamers.ts`): some runs bring it, from about `from`. */
  | { kind: 'roam'; from: number }
  /** Wakes in one of the Ruínas da Decisão (`RUINS`), which rise between `from` and `until` in the runs of Regigigas's captor. */
  | { kind: 'ruins'; from: number; until: number }
  /** A Force of Nature roaming the map with its weather (`data/forces.ts`): some runs bring it, from about `from`. */
  | { kind: 'force'; from: number; force: ForceId }
  /** A Sword of Justice waiting for its duel in its biomes (`game/duels.ts`), from `from`. */
  | { kind: 'duel'; from: number; sword: SwordId }
  /** Brought back by Hoopa's Rings once captured (`game/rush.ts`), or (`last`) Hoopa itself, the last ring. */
  | { kind: 'rush'; last: boolean }
  /** Zeraora out of the Power Plant's storm (`game/zeraora.ts`): some runs bring it, from `from`, when it rains there. */
  | { kind: 'storm'; from: number }
  /** Ogerpon's own Tera Raid (`OGERPON`): some runs' first den, from `from`, in the mask of the run's Tera type. */
  | { kind: 'maskRaid'; from: number }

/**
 * When an enemy can show up: the spawn-pool windows of the stages with a slot
 * of its tier (contiguous stages merged), the swarms (flyers only) and rings of
 * its tier or naming it, its boss events (a night boss's haunted slot too), rifts, the reaper, places and summons.
 */
export const appearances = (id: EnemyId, secret: ReadonlySet<number> = secretToday()): Appearance[] => {
  const def: EnemyDef = ENEMIES[id]
  const windows = STAGES.reduce<Array<{ kind: 'horde'; from: number; until: number }>>((acc, stage, i) => {
    if (def.tier === undefined || !stage.cast.includes(def.tier)) return acc
    const from = STAGES[i - 1]?.until ?? 0
    const until = Math.min(stage.until, RUN_LENGTH)
    const last = acc[acc.length - 1]
    if (last && last.until === from) last.until = until
    else acc.push({ kind: 'horde', from, until })
    return acc
  }, [])
  const events = EVENTS.flatMap((e): Appearance[] => {
    if (e.kind === 'boss') {
      // A night boss, and the horde's own of its species, show its haunted slot.
      const night = nightCandidates(e)
      const haunted: Appearance[] = night.some((n) => ENEMIES[n].dex === def.dex) ? [{ kind: 'night', at: e.at, chance: 1 / night.length }] : []
      const candidates = bossCandidates(e)
      if (!candidates.includes(id)) return haunted
      const trio = 'trio' in e ? TRIO_IDS.find((t) => TRIOS[t][e.trio] === id) : undefined
      return trio ? [{ kind: 'trio', at: e.at, trio }] : [{ kind: 'boss', at: e.at, chance: (e.chance ?? 1) / candidates.length }]
    }
    if ('enemy' in e) return e.enemy === id ? [{ kind: e.kind, at: e.at, count: e.count, fixed: true }] : []
    if (e.tier !== def.tier || (e.kind === 'swarm' && !def.types.includes('flying'))) return []
    return [{ kind: e.kind, at: e.at, count: e.count }]
  })
  const event = EVENT_LEGENDS.find((l) => l === id)
  const rift: Appearance[] = event
    ? [{ kind: 'eventRift', from: RIFT.slots[0], event: legendEvent(event) ?? 'halloween' }]
    : isUltraBeast(id)
      ? [{ kind: 'wormhole', at: WORMHOLE.at + RIFT.omenTime }]
      : isRiftLegend(id)
        ? [{ kind: 'rift', from: RIFT.slots[0] }]
        : []
  const reaper: Appearance[] = id === REAPER ? [{ kind: 'reaper', at: ENDLESS.reaperAt }] : []
  const raid: Appearance[] =
    id === 'terapagos' ? [{ kind: 'raid', from: RAID.slots[1], stellar: true }]
      : id === 'ogerpon' ? [{ kind: 'maskRaid', from: RAID.slots[0] }]
        : RAID_BOSSES.some((b) => b === id) ? [{ kind: 'raid', from: RAID.slots[0], stellar: false }] : []
  const temple: Appearance[] = id === 'regigigas' ? [{ kind: 'temple', from: REGIGIGAS.at[0], until: REGIGIGAS.at[1] }] : []
  // A place's dwellers come out once the run's stage has their tier (never before the first entrance; a hidden zone's, never before it can open).
  const placed = PLACE_IDS.flatMap((place): Appearance[] => {
    if (place === 'graveyard' && id === GRAVEYARD.boss) return [{ kind: 'place', place, from: PLACE.firstAt, boss: true }]
    if (place === 'hideout' && Object.hasOwn(HIDEOUT_BOSSES, id)) return [{ kind: 'place', place, from: HIDEOUT.at, boss: true }]
    const hidden = hiddenOf(place)
    const first = hidden ? HIDDEN.from : PLACE.firstAt
    const own: Appearance[] = hidden?.lucky.some(([e]) => e === id) ? [{ kind: 'hidden', place, from: first }] : []
    const species: readonly EnemyId[] = PLACES[place].species
    if (!species.includes(id)) return own
    const stage = STAGES.findIndex((s) => s.cast.includes(def.tier ?? 1))
    return [...own, { kind: 'place', place, from: Math.max(first, STAGES[stage - 1]?.until ?? 0), boss: false }]
  })
  const summoned = (Object.keys(SUMMONS) as Array<keyof typeof SUMMONS>)
    .filter((by) => SUMMONS[by].includes(id))
    .map((by): Appearance => ({ kind: 'summoned', by }))
  // A secret legend's domain (Kyurem's, before its reveal) names nobody yet.
  const retinue = (Object.keys(DOMAINS) as RiftLegend[])
    .filter((by) => !secret.has(ENEMIES[by].dex) && domainCast(by).includes(id))
    .map((by): Appearance => ({ kind: 'retinue', by }))
  // The legends met on the open map, and the ones Hoopa's rings bring back.
  const quest: Appearance[] = [
    ...(isLakeLegend(id) ? [{ kind: 'roam' as const, from: ROAM.first[0] }] : []),
    ...(isForceLegend(id) ? [{ kind: 'force' as const, from: FORCE_ROAM.first[0], force: id }] : []),
    ...(isRuinsRegi(id) ? [{ kind: 'ruins' as const, from: RUINS.at[0], until: RUINS.at[1] }] : []),
    ...(isSword(id) ? [{ kind: 'duel' as const, from: DUEL.from, sword: id }] : []),
    ...(id === 'hoopa' || RUSH_ORDER.some((l) => l === id) ? [{ kind: 'rush' as const, last: id === 'hoopa' }] : []),
    ...(id === 'zeraora' ? [{ kind: 'storm' as const, from: ZERAORA.from }] : []),
  ]
  const slot = EVENTS.find((e) => e.kind === 'boss' && winterCandidates(e).includes(id))
  const winter: Appearance[] = slot ? [{ kind: 'winter', at: slot.at }] : id === WINTER_BOSS.santa.enemy ? [{ kind: 'winter', at: WINTER_BOSS.santa.at }] : id === WINTER_BOSS.bundle.enemy ? [{ kind: 'winter', at: WINTER_BOSS.bundle.at }] : []
  return [...windows, ...events, ...rift, ...raid, ...reaper, ...temple, ...placed, ...summoned, ...retinue, ...quest, ...winter]
}

/** Everyone a legendary's domain brings besides its legendaries: the crossing's retinue, its adds and its barrier's keepers. */
const domainCast = (legend: RiftLegend): readonly EnemyId[] => {
  const d = DOMAINS[legend]
  if (!d) return []
  const phases = [...d.phases, ...(d.partner?.phases ?? [])]
  const patterns = phases.flatMap((ph) => ph.patterns)
  return [
    ...d.crossing.retinue.members.map((m) => m.id),
    ...patterns.flatMap((p) => (p.kind === 'summon' || p.kind === 'guard' ? p.enemies : [])),
    ...(d.cast ?? []),
  ]
}

/** `m:ss` run clock, as shown on the HUD. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

/* ---------------- Pokémon pages ---------------- */

/**
 * A Pokémon with a page of its own (`/pokedex/<slug>/`): each playable family,
 * its stages and branches together, and each legend. One big Pokédex can't rank
 * for one Pokémon ("garchomp pokemon survivors") or be quoted by an AI chat; these can.
 */
export type DexPage =
  | { kind: 'family'; id: StarterId | HatchlingId; slug: string; entries: readonly DexEntry[] }
  | { kind: 'legend'; id: LegendId; slug: string; entries: readonly DexEntry[] }

let pages: readonly DexPage[] | null = null

/** Every Pokémon page: the starters, then the egg families, then the legends, in the game's order. */
export const dexPages = (): readonly DexPage[] => {
  if (pages) return pages
  const entries = pokedex()
  // A secret event family's page (Iron Bundle's) comes with the first build on or after the day it comes out.
  const families = siteFamilies().map((id): DexPage => {
    const own = entries.filter((e) => e.source.kind === 'starter' && e.source.id === id)
    const stage = (e: DexEntry) => (e.source.kind === 'starter' ? e.source.stage : 0)
    return { kind: 'family', id, slug: slugOf(PLAYABLE[id].line[0].name), entries: own.sort((a, b) => stage(a) - stage(b) || a.dex - b.dex) }
  })
  // A festival legend (Cresselia) is a surprise for now: its page comes with its festival's announcement. A secret event legend's (Kyurem) comes with the first build on or after its reveal.
  const today = brasiliaDay(new Date())
  const legends = LEGEND_IDS.filter((id) => !legendFestival(id) && eventRevealed(id, today)).map((id): DexPage => {
    const entry = entries.find((e) => ((e.source.kind === 'wild' || e.source.kind === 'gift') && e.source.id === id) || (e.source.kind === 'path' && e.source.legend === id && e.dex === LEGENDS[id].line[0].dex))
    if (!entry) throw new Error(`No Pokédex entry for legend ${id}`)
    // A path legend's page shows its forms of other species too (Urshifu, Melmetal).
    const forms = entries.filter((e) => e !== entry && e.source.kind === 'path' && e.source.legend === id)
    return { kind: 'legend', id, slug: entry.slug, entries: [entry, ...forms] }
  })
  return (pages = [...families, ...legends])
}

/** The page a Pokédex entry belongs to, by species: its family's or its own (a legend). */
export const pageOf = (entry: DexEntry): DexPage | undefined =>
  dexPages().find((p) => p.entries.some((e) => e.dex === entry.dex))
