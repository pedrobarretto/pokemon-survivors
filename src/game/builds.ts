import { ABILITY_IDS, type AbilityId } from '../data/abilities'
import { BRANCHES, isBranch, type BranchId } from '../data/branches'
import { evolvedFrom } from '../data/evolutions'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { ITEMS, type ItemId } from '../data/items'
import { AWAKEN_AT, isLegend } from '../data/legends'
import { MAX_ITEMS, MAX_MOVES } from './leveling'
import { branchAt, maxMoveLevel, MOVES, type MoveId } from './moves'
import { isRecord, wholeNumber } from './parse'
import { isPlayable } from './ranking'
import type { Offer, Player } from './types'

/**
 * Builds planned at the Dojo (`game/training.ts`): per Pokémon family, the
 * moves (with their level and the branch taken at each fork), the held
 * items, the ability and the form it was tried in. They never change a run:
 * the level-up screen only marks the cards that follow the plan (`planned`).
 */

export type BuildMove = { id: MoveId; level: number; path: number }
export type BuildItem = { id: ItemId; level: number }

export type Build = {
  moves: readonly BuildMove[]
  items: readonly BuildItem[]
  ability: AbilityId | null
  /** The stage the build was tried at, and the branch when the family branches there. */
  stage: number
  branch: BranchId | null
  /** A legend's awakenings (0 to 2; a legend has one stage): 0 for everyone else. */
  awakened: number
}

/** The save's builds, one per family. Synced whole, the newer device's winning per family (`mergeSaves`). */
export type Builds = Partial<Record<PlayableId, Build>>

/** What the player carries now, as a build of their family. */
export const buildOf = (p: Player): Build => ({
  moves: p.moves.map((m) => ({ id: m.id, level: m.level, path: m.path ?? 0 })),
  items: p.items.map((i) => ({ id: i.id, level: i.level })),
  ability: p.ability.id,
  stage: p.stage,
  branch: p.branch,
  awakened: p.legend?.awakened ?? 0,
})

/** Whether a build holds nothing worth marking. */
export const emptyBuild = (b: Build) => b.moves.length === 0 && b.items.length === 0 && b.ability === null && b.branch === null

/** The level a build plans for a move (an evolved move counts its base at max level), or 0. */
const plannedLevel = (b: Build, id: MoveId) => {
  for (const m of b.moves) {
    if (m.id === id) return m.level
    if (evolvedFrom(m.id)?.from === id) return maxMoveLevel(id)
  }
  return 0
}

/**
 * Whether a level-up (or TM, ability, form) card follows the build: a move or
 * item up to its planned level, a fork's planned branch, the planned move
 * evolution, duo move, ability or form.
 */
export const planned = (b: Build | undefined, offer: Offer): boolean => {
  if (!b) return false
  switch (offer.kind) {
    case 'move':
    case 'tm':
      return offer.level <= plannedLevel(b, offer.id)
    case 'branch': {
      const m = b.moves.find((x) => x.id === offer.id)
      return m !== undefined && offer.level <= m.level && branchAt(m.path, offer.level - 2) === offer.branch
    }
    case 'item':
      return b.items.some((i) => i.id === offer.id && offer.level <= i.level)
    case 'evolution':
    case 'duo':
      return b.moves.some((m) => m.id === offer.to)
    case 'ability':
      return b.ability === offer.id
    case 'form':
      return b.branch === offer.id
    default:
      return false
  }
}

/* ---------------- Save ---------------- */

const parseMoves = (raw: unknown): BuildMove[] => {
  if (!Array.isArray(raw)) return []
  const out: BuildMove[] = []
  for (const m of raw) {
    if (!isRecord(m) || typeof m.id !== 'string' || !Object.hasOwn(MOVES, m.id) || out.some((o) => o.id === m.id)) continue
    const id = m.id as MoveId
    out.push({ id, level: Math.max(1, wholeNumber(m.level, maxMoveLevel(id))), path: wholeNumber(m.path, 255) })
  }
  return out.slice(0, MAX_MOVES)
}

const parseItems = (raw: unknown): BuildItem[] => {
  if (!Array.isArray(raw)) return []
  const out: BuildItem[] = []
  for (const i of raw) {
    if (!isRecord(i) || typeof i.id !== 'string' || !Object.hasOwn(ITEMS, i.id) || out.some((o) => o.id === i.id)) continue
    const id = i.id as ItemId
    out.push({ id, level: Math.max(1, wholeNumber(i.level, ITEMS[id].levels.length)) })
  }
  return out.slice(0, MAX_ITEMS)
}

/** A saved build of `family`, or null when it isn't one; a branch of another family is dropped. */
const parseBuild = (family: PlayableId, raw: unknown): Build | null => {
  if (!isRecord(raw)) return null
  const ability = ABILITY_IDS.find((id) => id === raw.ability) ?? null
  const branch = isBranch(raw.branch) && BRANCHES[raw.branch].line === family ? raw.branch : null
  const awakened = isLegend(family) ? wholeNumber(raw.awakened, AWAKEN_AT.length) : 0
  return { moves: parseMoves(raw.moves), items: parseItems(raw.items), ability, stage: wholeNumber(raw.stage, PLAYABLE[family].line.length - 1), branch, awakened }
}

/** Saved builds, keeping only real families and what parses. */
export const parseBuilds = (raw: unknown): Builds => {
  if (!isRecord(raw)) return {}
  const out: Builds = {}
  for (const [id, b] of Object.entries(raw)) {
    if (!isPlayable(id)) continue
    const build = parseBuild(id, b)
    if (build) out[id] = build
  }
  return out
}

/* ---------------- Several builds per family ---------------- */

/**
 * How many builds a family holds: `cap` to save a new one at the Dojo; a merge
 * of two devices that saved apart may hold up to `keep` (none is dropped
 * until then). `name` is a name's length, `gone` how many deleted ids a
 * family remembers, so a merge doesn't bring a deleted build back.
 */
export const BUILDS = { cap: 5, keep: 10, name: 24, gone: 20 } as const

/** A build saved at the Dojo: its id, the name the player gave it ('' for none) and when it was last saved (ms). */
export type SavedBuild = Build & { id: string; name: string; at: number }

/**
 * A family's builds: the list in the order they were made, the one `picked`
 * for runs (the ★ BUILD mark, Hoopa's Rings; null only with an empty list) and
 * the ids deleted (`gone`).
 */
export type BuildSet = { list: readonly SavedBuild[]; picked: string | null; gone: readonly string[] }

/**
 * The save's builds (`Save.buildSets`), per family. `Save.builds` stays beside
 * it as each family's picked build in the old shape (`legacyBuilds`), so a
 * game from before several builds reads the one it marks and never loses the
 * rest: the API merges what it pushes back (`mergeSaves`).
 */
export type BuildSets = Partial<Record<PlayableId, BuildSet>>

/** A build without its id, name and date. */
export const bareBuild = (b: Build): Build => ({ moves: b.moves, items: b.items, ability: b.ability, stage: b.stage, branch: b.branch, awakened: b.awakened })

/** What a build plans, as a key: two builds with the same key are the same build. */
const buildKey = (b: Build) => JSON.stringify([b.moves.map((m) => [m.id, m.level, m.path]), b.items.map((i) => [i.id, i.level]), b.ability, b.stage, b.branch, b.awakened])

/** A build's id from what it plans (FNV-1a), for a build that comes from the old shape: every device gives it the same. */
const legacyId = (b: Build) => {
  let h = 0x811c9dc5
  for (const c of buildKey(b)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0
  return `l${h.toString(36)}`
}

/** The build `family` plays in runs, if it has one. */
export const pickedBuild = (sets: BuildSets, family: PlayableId): Build | undefined => {
  const set = sets[family]
  const b = set?.list.find((x) => x.id === set.picked)
  return b && bareBuild(b)
}

/** Each family's picked build, in the old shape (`Save.builds`). */
export const legacyBuilds = (sets: BuildSets): Builds => {
  const out: Builds = {}
  for (const id of Object.keys(sets) as PlayableId[]) {
    const b = pickedBuild(sets, id)
    if (b) out[id] = b
  }
  return out
}

/** A save from before several builds: each family's one build becomes its only one, picked. */
export const fromLegacy = (builds: Builds): BuildSets => {
  const out: BuildSets = {}
  for (const [family, b] of Object.entries(builds) as [PlayableId, Build][]) {
    const id = legacyId(b)
    out[family] = { list: [{ ...bareBuild(b), id, name: '', at: 0 }], picked: id, gone: [] }
  }
  return out
}

/** The set with its picked build one of its list (the first when it isn't). */
const repick = (list: readonly SavedBuild[], picked: string | null, gone: readonly string[]): BuildSet => ({
  list,
  picked: list.some((b) => b.id === picked) ? picked : (list[0]?.id ?? null),
  gone: gone.slice(-BUILDS.gone),
})

/**
 * Saves `build` as `family`'s build `id` (made at `at` ms): over it if the
 * family has it (keeping its name unless `name` is given), else as a new one,
 * picked if it's the family's first. Null when a new one would pass `cap`.
 */
export const saveBuild = (sets: BuildSets, family: PlayableId, build: Build, id: string, at: number, name?: string): BuildSets | null => {
  const set = sets[family] ?? { list: [], picked: null, gone: [] }
  const old = set.list.find((b) => b.id === id)
  if (!old && set.list.length >= BUILDS.cap) return null
  const saved: SavedBuild = { ...bareBuild(build), id, name: cleanName(name ?? old?.name ?? ''), at }
  const list = old ? set.list.map((b) => (b.id === id ? saved : b)) : [...set.list, saved]
  return { ...sets, [family]: repick(list, set.picked, set.gone) }
}

/** Renames `family`'s build `id` (an empty name goes back to its number). */
export const renameBuild = (sets: BuildSets, family: PlayableId, id: string, name: string, at: number): BuildSets => {
  const set = sets[family]
  if (!set?.list.some((b) => b.id === id)) return sets
  return { ...sets, [family]: { ...set, list: set.list.map((b) => (b.id === id ? { ...b, name: cleanName(name), at } : b)) } }
}

/** Makes `family`'s build `id` the one its runs follow. */
export const pickBuild = (sets: BuildSets, family: PlayableId, id: string): BuildSets => {
  const set = sets[family]
  if (!set?.list.some((b) => b.id === id)) return sets
  return { ...sets, [family]: { ...set, picked: id } }
}

/** Deletes `family`'s build `id`, remembering it gone; the first left is picked if it was. */
export const deleteBuild = (sets: BuildSets, family: PlayableId, id: string): BuildSets => {
  const set = sets[family]
  if (!set?.list.some((b) => b.id === id)) return sets
  return { ...sets, [family]: repick(set.list.filter((b) => b.id !== id), set.picked, [...set.gone.filter((g) => g !== id), id]) }
}

/** The newest `keep` of a list, in its order. */
const newest = (list: readonly SavedBuild[]) => {
  if (list.length <= BUILDS.keep) return list
  const cut = [...list].sort((a, b) => b.at - a.at)[BUILDS.keep - 1]!.at
  let room = list.filter((b) => b.at > cut).length
  return list.filter((b) => b.at > cut || (b.at === cut && room++ < BUILDS.keep))
}

/**
 * One family's builds from two devices: every build either side has that
 * neither deleted, the later save of each (`incoming`'s on a tie), and one
 * build where both plan the same (a build an older game pushed back in the
 * old shape is the same as the one it came from: the dated one stays). The
 * pick is `incoming`'s, as a setting, else `base`'s.
 */
const mergeSet = (base: BuildSet, incoming: BuildSet): BuildSet => {
  const gone = [...base.gone.filter((id) => !incoming.gone.includes(id)), ...incoming.gone]
  const byId = new Map<string, SavedBuild>()
  for (const b of [...base.list, ...incoming.list]) {
    if (gone.includes(b.id)) continue
    const had = byId.get(b.id)
    if (!had || b.at >= had.at) byId.set(b.id, b)
  }
  const byKey = new Map<string, SavedBuild>()
  for (const b of byId.values()) {
    const key = buildKey(b)
    const had = byKey.get(key)
    if (!had || b.at > had.at) byKey.set(key, b)
  }
  const list = newest([...byId.values()].filter((b) => byKey.get(buildKey(b)) === b))
  /** A side's pick in the merged list: the same build, or the one that plans the same. */
  const pickOf = (set: BuildSet) => {
    const b = set.list.find((x) => x.id === set.picked)
    if (!b) return null
    return (list.find((x) => x.id === b.id) ?? list.find((x) => buildKey(x) === buildKey(b)))?.id ?? null
  }
  return repick(list, pickOf(incoming) ?? pickOf(base), gone)
}

/** Two saves' builds in one (`mergeSaves`): per family, `mergeSet`. */
export const mergeBuildSets = (base: BuildSets, incoming: BuildSets): BuildSets => {
  const out: BuildSets = { ...base }
  for (const [family, set] of Object.entries(incoming) as [PlayableId, BuildSet][]) {
    const had = base[family]
    out[family] = had ? mergeSet(had, set) : set
  }
  return out
}

/** A build's name as saved: control characters out, trimmed, up to `BUILDS.name` characters. */
export const cleanName = (raw: unknown) =>
  typeof raw === 'string'
    ? Array.from(raw.replace(/[\p{Cc}\p{Cf}]/gu, '').trim())
        .slice(0, BUILDS.name)
        .join('')
        .trim()
    : ''

const BUILD_ID = /^[a-z0-9]{1,16}$/

/** Saved build sets, keeping only real families, ids and what parses. */
export const parseBuildSets = (raw: unknown): BuildSets => {
  if (!isRecord(raw)) return {}
  const out: BuildSets = {}
  for (const [family, s] of Object.entries(raw)) {
    if (!isPlayable(family) || !isRecord(s)) continue
    const gone = Array.isArray(s.gone) ? [...new Set(s.gone.filter((id): id is string => typeof id === 'string' && BUILD_ID.test(id)))] : []
    const list: SavedBuild[] = []
    for (const b of Array.isArray(s.list) ? s.list : []) {
      const build = parseBuild(family, b)
      if (!build || !isRecord(b) || typeof b.id !== 'string' || !BUILD_ID.test(b.id) || gone.includes(b.id) || list.some((x) => x.id === b.id)) continue
      list.push({ ...build, id: b.id, name: cleanName(b.name), at: wholeNumber(b.at) })
    }
    out[family] = repick(newest(list), typeof s.picked === 'string' ? s.picked : null, gone)
  }
  return out
}

/**
 * Whether `have` lacks a build of `need`'s that it never deleted: a device
 * whose game was too old to keep several builds kept only the picked one, so
 * its push must merge (`behind` in `sync.ts`) instead of replacing the rest.
 */
export const buildsBehind = (have: BuildSets, need: BuildSets) =>
  (Object.entries(need) as [PlayableId, BuildSet][]).some(([family, set]) => {
    const mine = have[family]
    return set.list.some((b) => !mine?.gone.includes(b.id) && !mine?.list.some((x) => x.id === b.id || buildKey(x) === buildKey(b)))
  })

/** A save with `sets` as its builds, the old shape's mirror kept in step. */
export const withBuildSets = <S extends { buildSets: BuildSets; builds: Builds }>(save: S, sets: BuildSets): S => ({ ...save, buildSets: sets, builds: legacyBuilds(sets) })
