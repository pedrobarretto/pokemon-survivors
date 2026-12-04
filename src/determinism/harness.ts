import { decodeSnapshot, deflate, restore, snapshot, stateHash } from '../game/snapshot'
import { diffStates } from '../game/stateDiff'
import { PLAYABLE_IDS } from '../data/hatchlings'
import { LEGEND_IDS } from '../data/legends'
import { forkDriver, startScenario, tickScenario, type Driver, type Scenario } from './scenario'
import { startCoopScenario, tickCoopScenario, type CoopScenario } from './coopScenario'
import { createVersusGame, type VersusLoadout } from '../game/versus'
import type { ArenaFormat } from '../data/arenaFormats'
import type { MapId } from '../data/versusMaps'
import { stepTick } from '../game/lockstep'
import type { Game } from '../game/types'
import { exitArena } from '../game/riftArena'

/** An Arena match: the humans' seats (standing still: no entries come for them, so the match is the bots' and the PvP's), in a format (the 4v4 without one), on a map (drawn from the seed without one). */
export type VersusScenario = { seed: number; versus: readonly VersusLoadout[]; format?: ArenaFormat; map?: MapId }

/** A solo run (`scenario.ts`), a co-op one (`coopScenario.ts`, a `team`) or an Arena match (`versus`). */
export type AnyScenario = Scenario | CoopScenario | VersusScenario

/** Either driver, as the harness steps it: the game, the tick, one more tick. */
type Run = { g: Game; tick: number; step: () => boolean }

const start = (s: AnyScenario): Run => {
  if ('versus' in s) {
    const g = createVersusGame(s.seed, s.versus, s.format, s.map)
    let tick = 0
    const step = () => {
      if (g.phase === 'gameover') return false
      stepTick(g, [])
      g.events.length = 0
      tick++
      return true
    }
    return { g, get tick() { return tick }, step }
  }
  if ('team' in s) {
    const d = startCoopScenario(s)
    return { get g() { return d.g }, get tick() { return d.tick }, step: () => tickCoopScenario(d) }
  }
  const d = startScenario(s)
  return { get g() { return d.g }, get tick() { return d.tick }, step: () => tickScenario(d) }
}

/**
 * The cross-engine determinism harness's entry (`scripts/determinism.mjs`
 * bundles it once and loads the same bundle in Node, Chromium, Firefox and
 * WebKit). Every function here is pure and plain-data in, plain-data out, so
 * it crosses `page.evaluate` as is.
 */

export { decodeSnapshot, diffStates, restore, snapshot, stateHash }

/**
 * The runs the harness plays: long, busy ones (bosses, rifts, evolutions, a
 * Mega line, a branching one, endless mode, every difficulty, Natal's Christmas runs, a haunted
 * Legend-mode run, a run with Bag items, armed shop TMs and Bottle Caps, one
 * with a Force of Nature and the Ruínas da Decisão), then
 * every playable (legends too) for a few minutes, so each family's own moves
 * get played too.
 */
export const HARNESS_SCENARIOS: ReadonlyArray<{ name: string; scenario: AnyScenario; minutes: number }> = [
  // Co-op (the lockstep's tick entries, as the relay stamps them): a long team of four and a pair on each difficulty.
  { name: 'coop-4-normal-20min', scenario: { seed: 9001, team: ['charmander', 'squirtle', 'pichu', 'gible'], difficulty: 'normal', maxRanks: true }, minutes: 20 },
  { name: 'coop-2-hard-12min', scenario: { seed: 9002, team: ['eevee', 'bulbasaur'], difficulty: 'hard', maxRanks: true }, minutes: 12 },
  // Arena: whole matches of bots on every map (PvP through the avatars, camps, Drednaw and Zapdos), one with a human seat standing in its base.
  { name: 'versus-bots-7min', scenario: { seed: 7001, versus: [], map: 'vale' }, minutes: 7.2 },
  { name: 'versus-human-7min', scenario: { seed: 7002, versus: [{ starter: 'froakie', name: 'p1', team: 1 }], map: 'cove' }, minutes: 7.2 },
  { name: 'versus-quick-3min', scenario: { seed: 7003, versus: [], format: 'quick', map: 'glade' }, minutes: 3.2 },
  { name: 'versus-reef-3min', scenario: { seed: 7004, versus: [], format: 'quick', map: 'reef' }, minutes: 3.2 },
  // A co-op Legend run (the Modo Lendário): every seat a legend, the lifted horde and Pressure once for the team, no seat's legend among the bosses.
  { name: 'coop-3-legend-hard-12min', scenario: { seed: 9004, team: ['kyogre', 'raikou', 'mewtwo'], difficulty: 'hard', maxRanks: true }, minutes: 12 },
  { name: 'coop-3-nightmare-10min', scenario: { seed: 9003, team: ['riolu', 'scyther', 'porygon'], difficulty: 'nightmare', maxRanks: false }, minutes: 10 },
  { name: 'squirtle-normal-25min', scenario: { seed: 2, starter: 'squirtle', difficulty: 'normal', maxRanks: true }, minutes: 25 },
  { name: 'charmander-hard-mega-15min', scenario: { seed: 31, starter: 'charmander', difficulty: 'hard', maxRanks: true }, minutes: 15 },
  { name: 'eevee-nightmare-12min', scenario: { seed: 977, starter: 'eevee', difficulty: 'nightmare', maxRanks: true }, minutes: 12 },
  { name: 'gible-normal-10min', scenario: { seed: 4242, starter: 'gible', difficulty: 'normal', maxRanks: false }, minutes: 10 },
  { name: 'kyogre-legend-haunted-12min', scenario: { seed: 5150, starter: 'kyogre', difficulty: 'normal', maxRanks: true, halloween: true }, minutes: 12 },
  // Natal 2026's Christmas runs: presents, snowmen, the Nevasca de presentes, frozen lakes and the event's map events, solo on the Christmas Night
  // (from the second week on with the winter bosses in the 2:30 and 5:00 slots, and the night's guest around 6:05), a legend's from before
  // the second week (the bosses everyone has) and a co-op team's; then a second-week run whose seed brings Delibird Noel around 3:15.
  { name: 'pichu-christmas-night-14min', scenario: { seed: 2512, starter: 'pichu', difficulty: 'normal', maxRanks: true, christmas: '2026-12-24' }, minutes: 14 },
  { name: 'kyogre-legend-christmas-8min', scenario: { seed: 2513, starter: 'kyogre', difficulty: 'hard', maxRanks: true, christmas: '2026-12-13' }, minutes: 8 },
  { name: 'coop-3-christmas-10min', scenario: { seed: 9012, team: ['squirtle', 'snorunt', 'gible'], difficulty: 'normal', maxRanks: true, christmas: '2026-12-20' }, minutes: 10 },
  // Natal's event rift in a second-week run: the first rift of this seed is Kyurem's Ice Cathedral, and the bot crosses it, fights its three phases (the frost, the closing walls and their pillars, the cracks) and captures it.
  { name: 'squirtle-christmas-kyurem-9min', scenario: { seed: 2526, starter: 'squirtle', difficulty: 'normal', maxRanks: true, christmas: '2026-12-20' }, minutes: 9 },
  { name: 'squirtle-christmas-santa-8min', scenario: { seed: 2514, starter: 'squirtle', difficulty: 'normal', maxRanks: true, christmas: '2026-12-20' }, minutes: 8 },
  {
    name: 'bulbasaur-bag-tms-caps-10min',
    scenario: { seed: 777, starter: 'bulbasaur', difficulty: 'hard', maxRanks: true, bag: ['rareCandy', 'luckyEgg', 'xAttack', 'maxRevive'], tms: ['payDay', 'thief', 'rainDance', 'swordsDance'], caps: 3 },
    minutes: 10,
  },
  // A Force of Nature roaming with its weather (its visits, entrance and phases) and the Ruínas da Decisão rising.
  {
    name: 'charmander-force-ruins-9min',
    scenario: { seed: 6000, starter: 'charmander', difficulty: 'normal', maxRanks: true, wild: { lake: {}, swords: [], forces: { tornadus: 0.6, thundurus: 1 } }, ruins: ['regieleki', 'regidrago'] },
    minutes: 9,
  },
  ...[...PLAYABLE_IDS, ...LEGEND_IDS].map((starter, i) => ({
    name: `${starter}-3min`,
    scenario: { seed: 100 + i, starter, difficulty: (['normal', 'hard', 'nightmare'] as const)[i % 3]!, maxRanks: true },
    minutes: 3,
  })),
]

/** Where a run stood when it stopped, for the summary. */
export type RunEnd = {
  tick: number
  time: number
  phase: string
  level: number
  stage: number
  branch: string | null
  megas: number
  kills: number
  biome: string
  rifts: number
  endless: boolean
}

const end = (d: Run): RunEnd => ({
  tick: d.tick,
  time: d.g.time,
  phase: d.g.phase,
  level: d.g.player.level,
  stage: d.g.player.stage,
  branch: d.g.player.branch,
  megas: d.g.player.mega.count,
  kills: d.g.kills,
  biome: d.g.players[0]!.biome,
  rifts: d.g.rift.cleared.length,
  endless: d.g.endless !== null,
})

/** Plays `s` up to `ticks` (or its end), hashing the state every `every` ticks (and at the last one). */
export const runHashes = (s: AnyScenario, ticks: number, every = 60) => {
  const d = start(s)
  const hashes: Array<[tick: number, hash: string]> = []
  let busiest = 0
  while (d.tick < ticks && d.step()) {
    if (d.tick % every === 0) hashes.push([d.tick, stateHash(d.g)])
    busiest = Math.max(busiest, d.g.enemies.length)
  }
  if (hashes.at(-1)?.[0] !== d.tick) hashes.push([d.tick, stateHash(d.g)])
  return { hashes, end: end(d), busiest }
}

/** The hash after each tick in (`from`, `to`]: where in a window two engines part. */
export const hashesBetween = (s: AnyScenario, from: number, to: number) => {
  const d = start(s)
  const hashes: Array<[tick: number, hash: string]> = []
  while (d.tick < to && d.step()) if (d.tick > from) hashes.push([d.tick, stateHash(d.g)])
  return hashes
}

const toBase64 = (bytes: Uint8Array) => {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

/** The run's snapshot after `tick` ticks, as base64 (so it crosses into Node). */
export const snapshotAt = (s: AnyScenario, tick: number) => {
  const d = start(s)
  while (d.tick < tick && d.step());
  return toBase64(snapshot(d.g))
}

/** Where two snapshots differ, one line each. */
export const diffSnapshots = (a: Uint8Array, b: Uint8Array, limit = 60) => diffStates(decodeSnapshot(a).state, decodeSnapshot(b).state, { limit })

const median = (f: () => unknown, n: number) => {
  for (let i = 0; i < 5; i++) f()
  const times: number[] = []
  for (let i = 0; i < n; i++) {
    const t = performance.now()
    f()
    times.push(performance.now() - t)
  }
  return times.sort((a, b) => a - b)[n >> 1]!
}

/** Snapshot size and the cost of a snapshot, a restore and a hash (median ms) at each of `minutes` of `s`. */
export const bench = async (s: Scenario, minutes: readonly number[], n = 30) => {
  const d = startScenario(s)
  const rows = []
  for (const m of minutes) {
    while (d.g.time < m * 60 && tickScenario(d));
    const bytes = snapshot(d.g)
    const small = await deflate(bytes)
    rows.push({
      minute: m,
      enemies: d.g.enemies.length,
      attacks: d.g.attacks.length,
      pickups: d.g.pickups.length,
      particles: d.g.particles.length,
      raw: bytes.length,
      deflated: small.length,
      snapshotMs: median(() => snapshot(d.g), n),
      restoreMs: median(() => restore(bytes), n),
      hashMs: median(() => stateHash(d.g), n),
    })
  }
  return rows
}

/**
 * Seconds the late bench lets its bot stay inside a rift before the rift
 * collapses by the harness's hand (`exitArena`): the bot can't win every rift
 * nor walk out of a domain, and stuck in one (the run clock stopped) it would
 * never reach the late game. The harness's hand, like the scenario's
 * guardian, never a rule.
 */
const RIFT_HAND = 180

/** The late-game run `npm run determinism -- late` plays: one that reaches deep into endless mode without stalling in a rift. */
export const LATE_SCENARIO: Scenario = { seed: 4242, starter: 'charmander', difficulty: 'normal', maxRanks: true }

/** One more tick of `d` as the late bench plays it: a rift the bot stays in past `RIFT_HAND` collapses. */
const lateTicker = (d: Driver) => {
  let riftAt = -1
  return () => {
    if (!d.g.rift.arena) riftAt = -1
    else if (riftAt < 0) riftAt = d.g.now
    else if (d.g.now - riftAt > RIFT_HAND) exitArena(d.g, 'collapse')
    return tickScenario(d)
  }
}

/**
 * What a long endless run costs to simulate: plays `s` on into endless mode
 * and, at each of `minutes` (run clock), the mean ms per tick over the minute
 * before it and what the state holds then. A tick past 500 ms is the machine
 * (a busy host), not the run: it's left out and counted (`stalls`).
 */
export const lateBench = (s: Scenario, minutes: readonly number[]) => {
  const d = startScenario(s)
  const last = Math.max(...minutes)
  // Inside a rift the run clock stops: past `RIFT_HAND`, the cap keeps a bot stuck elsewhere from playing forever.
  const cap = (last * 1.5 + 10) * 60
  const rows = []
  const tick = lateTicker(d)
  for (const m of [...minutes].sort((a, b) => a - b)) {
    while (d.g.time < (m - 1) * 60 && d.g.now < cap && tick());
    let spent = 0
    let ticks = 0
    let stalls = 0
    let worst = 0
    while (d.g.time < m * 60 && d.g.now < cap) {
      const t = performance.now()
      if (!tick()) break
      const ms = performance.now() - t
      if (ms > 500) stalls++
      else {
        spent += ms
        ticks++
        worst = Math.max(worst, ms)
      }
    }
    const g = d.g
    rows.push({
      minute: m,
      reached: +(g.time / 60).toFixed(1),
      msTick: +(spent / Math.max(1, ticks)).toFixed(3),
      worstMs: +worst.toFixed(1),
      stalls,
      level: g.player.level,
      kills: g.kills,
      enemies: g.enemies.length,
      attacks: g.attacks.length,
      hitEntries: g.attacks.reduce((n, a) => n + a.hits.size, 0),
      pickups: g.pickups.length,
      particles: g.particles.length,
      texts: g.texts.length,
    })
    if (d.over || d.g.now >= cap) break
  }
  return rows
}

/**
 * A game restored from a snapshot against the one it came from: plays `s` to
 * `minute`, restores a copy (the co-op join's path) and steps both on for
 * `ticks`, one tick each in turn (so a busy host slows both alike), timing
 * each and counting the ticks where their hashes agree (all of them, or the
 * restore broke co-op).
 */
export const restoreBench = (s: Scenario, minute: number, ticks: number) => {
  const d = startScenario(s)
  const tickD = lateTicker(d)
  // Out of any rift first, so both copies' rift hands start alike.
  while ((d.g.time < minute * 60 || d.g.rift.arena) && tickD());
  const r = forkDriver(d, restore(snapshot(d.g)))
  const tickR = lateTicker(r)
  let original = 0
  let restored = 0
  let same = 0
  for (let i = 0; i < ticks; i++) {
    let t = performance.now()
    tickD()
    original += performance.now() - t
    t = performance.now()
    tickR()
    restored += performance.now() - t
    if (stateHash(d.g) === stateHash(r.g)) same++
  }
  return { minute, enemies: d.g.enemies.length, originalMs: +(original / ticks).toFixed(3), restoredMs: +(restored / ticks).toFixed(3), sameHash: `${same}/${ticks}` }
}
