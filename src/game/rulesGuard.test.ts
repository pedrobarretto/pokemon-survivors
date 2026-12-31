import { describe, expect, it } from 'vitest'
import { createRng } from '../engine/rng'
import { grantAbility } from './abilities'
import { pickAlpha, spawnAlpha } from './alphas'
import { spawnHazard } from './bosses'
import { advancePhase, chooseOffer, pairDuo, step } from './game'
import { applyOffer, gainXp, recomputeStats } from './leveling'
import { createDuel } from './duels'
import { duoPairs } from './duoRules'
import { legendSignature } from '../data/legends'
import { grantStone } from './mega'
import { NO_RANKS } from './meta'
import { maxMoveLevel, withBranch } from './moves'
import { useConsumable } from './consumables'
import { ITEMS } from '../data/items'
import { OUTBREAK_SPECIES } from './outbreak'
import { moveOf, recordEvent, recordStep, resimulate, RULES_VERSION, startGame, startRecording, TICK, type Replay, type ReplayStart } from './replay'
import { descendHideout } from './hideout'
import { enterPlace } from './placeInterior'
import { startEndless } from './endless'
import { enterArena } from './riftArena'
import { spawnWaveBoss } from './spawner'
import { EVENTS, stageIndexAt } from '../data/waves'
import type { Game } from './types'

/**
 * The guard for missed `RULES_VERSION` bumps. A few short scripted runs are
 * recorded, re-simulated from their replays and boiled down to a digest of how
 * they played and where they ended. The digests are pinned per
 * `RULES_VERSION`: when the simulation changes (the same inputs play out
 * otherwise), a digest moves, and the fix is to bump `RULES_VERSION` and pin
 * the new ones, so the API never judges an older game's replays with new
 * rules. Refactors and presentation keep every digest.
 */

const START: ReplayStart = { seed: 11, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** A run set up by hand before its first tick (the same on the recording and the re-simulation). */
type Scenario = { start: ReplayStart; seconds: number; stage: (g: Game) => void }

const SCENARIOS = {
  /** Many level-ups in a row, each card picked by the script, and a screen rotation. */
  levelUps: { start: START, seconds: 45, stage: (g) => gainXp(g, 600) },
  /** Charizard with the Charizardite Y, pressing the Mega button: the transformation, Drought and the Mega's special. */
  mega: {
    start: { ...START, starter: 'charmander' },
    seconds: 30,
    stage: (g) => {
      g.player.stage = 2
      recomputeStats(g)
      grantStone(g, 'charizardY')
    },
  },
  /**
   * A fall in a rift arena with a Revive held: the rift throws the player out
   * and keeps the Revive (PR #94), then the Nightmare horde of minute 10 spends
   * it and lands the faint.
   */
  riftFall: {
    start: { ...START, difficulty: 'nightmare', starter: 'charmander' },
    seconds: 40,
    stage: (g) => {
      g.time = 600
      g.nextEvent = 99
      g.player.revives = 1
      enterArena(g, 'groudon', g.player.x, g.player.y)
      g.player.hp = 1
    },
  },
  /** Nightmare at 6:00: an Alpha charging in, the world's next attack due, and levels and Revives so the run lasts a while. */
  alphaHazards: {
    start: { ...START, difficulty: 'nightmare', starter: 'treecko' },
    seconds: 12,
    stage: (g) => {
      g.time = 360
      g.nextEvent = 99
      g.worldHazards.charge = 0.99
      g.player.revives = 3
      gainXp(g, 1500)
      spawnAlpha(g, pickAlpha(g.rng, g.roster.stages[0]!)!, g.player.x + 120, g.player.y)
    },
  },
  /** A haunted run (Noite das Bruxas) at 4:59: the 5:00 slot brings the night boss the seed drew, and its fight plays out. */
  nightBoss: {
    start: { ...START, halloween: true, starter: 'gastly' },
    seconds: 30,
    stage: (g) => {
      g.time = 299
      g.nextEvent = EVENTS.findIndex((e) => e.kind === 'boss' && 'enemy' in e && e.enemy === 'snorlax')
      g.player.revives = 2
      gainXp(g, 1200)
    },
  },
  /** Four Bag items on Nightmare at 6:00 with the day's outbreak: a Rare Candy's level-ups, X Attack, Honey's swarm and a Max Revive that saves the first faint. */
  bag: {
    start: { ...START, difficulty: 'nightmare', outbreak: OUTBREAK_SPECIES[0]!, bag: ['rareCandy', 'honey', 'xAttack', 'maxRevive'] },
    seconds: 20,
    stage: (g) => {
      g.time = 360
      g.nextEvent = 99
      g.player.revives = 2
      g.player.hp = 1
    },
  },
  /**
   * The Kecleon Shop's run inputs on Nightmare at 6:00: an Everstone and three
   * Bottle Caps (+24% to every stat, no evolution, the Ability pick at Lv 16),
   * an armed TM, and the shop-exclusive TMs learned (Pay Day's coins, Thief on
   * an Alpha, Protect's bubble, Hyper Beam).
   */
  shop: {
    start: { ...START, difficulty: 'nightmare', starter: 'charmander', bag: ['everstone'], tms: ['iceBeam'], evo: ['fireStone'], caps: 3 },
    seconds: 25,
    stage: (g) => {
      g.time = 360
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 1500)
      g.player.moves.push(
        { id: 'payDay', level: 5, cooldown: 0.2, path: 0 },
        { id: 'thief', level: 5, cooldown: 0.4, path: 0 },
        { id: 'protect', level: 3, cooldown: 0.6, path: 0 },
        { id: 'hyperBeam', level: 3, cooldown: 0.8, path: 0 },
      )
      spawnAlpha(g, pickAlpha(g.rng, g.roster.stages[0]!)!, g.player.x + 60, g.player.y)
    },
  },
  /**
   * The shop-exclusive TMs' second batch at 2:30: Rain Dance's rain over the
   * run's sky (Soothing Rain) and Sunny Day's sun called over it, Swords
   * Dance's stacks, Drain Punch, Thunder Wave's paralysis and Fly's take-offs
   * and landings, against the horde and an Alpha.
   */
  shopTms2: {
    start: { ...START, starter: 'pichu' },
    seconds: 25,
    stage: (g) => {
      g.time = 150
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 1200)
      g.player.moves.push(
        { id: 'rainDance', level: 5, cooldown: 0.2, path: withBranch(0, 4, 1) },
        { id: 'sunnyDay', level: 4, cooldown: 12, path: withBranch(0, 4, 1) },
        { id: 'swordsDance', level: 5, cooldown: 0.4, path: 0 },
        { id: 'drainPunch', level: 4, cooldown: 0.6, path: withBranch(0, 4, 1) },
        { id: 'thunderWave', level: 5, cooldown: 0.8, path: 0 },
        { id: 'fly', level: 5, cooldown: 1, path: 0 },
      )
      spawnAlpha(g, pickAlpha(g.rng, g.roster.stages[0]!)!, g.player.x - 70, g.player.y)
    },
  },
  /**
   * Sandstorm's and Snow's called skies (`shopTmMoves2.ts`): one called
   * over the other and both over the run's sky, their rocks and hail (Ice
   * Body's freeze), their wear (Sand Veil spares the player) and the
   * world's attacks in both.
   */
  skyTms: {
    start: { ...START, starter: 'pichu' },
    seconds: 25,
    stage: (g) => {
      g.time = 150
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 1200)
      g.player.moves.push(
        { id: 'sandstorm', level: 5, cooldown: 0.2, path: withBranch(0, 4, 1) },
        { id: 'snow', level: 4, cooldown: 12, path: withBranch(0, 4, 1) },
      )
      g.worldHazards.charge = 0.95
    },
  },
  /**
   * Evolution items as keys (`evoGate.ts`): Scyther levelled past its
   * evolution with no item waits in its form, an Everstone's 15% stronger,
   * while a wave boss falls next to it and rolls its item drop; a Metal Coat
   * lying close by, as a boss leaves one, lets it evolve on the spot.
   */
  evoGate: {
    start: { ...START, starter: 'scyther' },
    seconds: 20,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 2500)
      const boss = spawnWaveBoss(g, 'onix', g.time)
      Object.assign(boss, { x: g.player.x + 30, y: g.player.y, hp: 1 })
      g.pickups.push({ id: g.nextId++, x: g.player.x - 20, y: g.player.y, vx: 0, vy: 0, attracted: false, age: 0, kind: 'evoItem', item: 'metalCoat' })
    },
  },
  /**
   * A line step that needs its item (`EvolutionStage.item`): Porygon past
   * Lv 28 with neither item holds its form, 15% stronger, while a wave boss
   * falls next to it and rolls its drop (only the Up-Grade can come); an
   * Up-Grade close by evolves it to Porygon2, which holds again for the
   * Dubious Disc lying a little farther, then evolves into Porygon-Z.
   */
  porygonGate: {
    start: { ...START, starter: 'porygon' },
    seconds: 25,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 6000)
      const boss = spawnWaveBoss(g, 'onix', g.time)
      Object.assign(boss, { x: g.player.x + 30, y: g.player.y, hp: 1 })
      g.pickups.push({ id: g.nextId++, x: g.player.x - 20, y: g.player.y, vx: 0, vy: 0, attracted: false, age: 0, kind: 'evoItem', item: 'upgrade' })
      g.pickups.push({ id: g.nextId++, x: g.player.x, y: g.player.y + 26, vx: 0, vy: 0, attracted: false, age: 0, kind: 'evoItem', item: 'dubiousDisc' })
    },
  },
  /** Smeargle's Sketch at Lv 5 with a wave boss close by and the horde around: it paints off the boss first, then off whoever is nearest. */
  sketch: {
    start: { ...START, starter: 'smeargle' },
    seconds: 20,
    stage: (g) => {
      g.time = 150
      g.nextEvent = 99
      g.player.revives = 2
      for (const m of g.player.moves) if (m.id === 'sketch') m.level = 5
      const boss = spawnWaveBoss(g, 'onix', g.time)
      Object.assign(boss, { x: g.player.x + 60, y: g.player.y })
    },
  },
  /** Kyogre on Nightmare at 3:00, a few levels in: the Legend mode's own horde (`LEGEND_HORDE`) and Pressure. */
  legend: {
    start: { ...START, difficulty: 'nightmare', starter: 'kyogre' },
    seconds: 20,
    stage: (g) => {
      g.time = 180
      g.nextEvent = 99
      gainXp(g, 800)
    },
  },
  /** Zapdos arriving at 5:00 a few levels in: a wave legendary's entrance (its HP, its shiny roll), then its first phase against the player. */
  waveLegend: {
    start: { ...START, starter: 'pichu' },
    seconds: 25,
    stage: (g) => {
      g.time = 300
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 1200)
      const boss = spawnWaveBoss(g, 'zapdos', g.time)
      Object.assign(boss, { x: g.player.x + 90, y: g.player.y })
    },
  },
  /** Down in the cave with Protect's echo fork (its bubbles overlap): walking the rooms through the corridor mouths (`MOUTH` in `dungeon.ts`). */
  cave: {
    start: { ...START, starter: 'charmander' },
    seconds: 30,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 600)
      g.player.moves.push({ id: 'protect', level: 4, cooldown: 0, path: withBranch(0, 4, 1) })
      enterPlace(g, 'cave', g.player.x, g.player.y)
    },
  },
  /** A Shadow Mewtwo-hunting Shadow Absol in the Rocket Hideout's lair at 4:00 (`hideout.ts`, `shadow.ts`, `rocketKitSystem.ts`): its Omen, Persian, then Shadow Mewtwo's phases. */
  hideout: {
    start: { ...START, starter: 'absol', variant: 'shadow' },
    seconds: 40,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 900)
      enterPlace(g, 'hideout', g.player.x, g.player.y)
      const inside = g.place.inside
      if (inside?.id === 'hideout') while (inside.state.floor < 2) descendHideout(g, inside)
    },
  },
  /** The Hidden Grotto at 5:00 (`hidden.ts`, `grotto.ts`): a patch sparkling early, Audino popping out of the shaking grass, the item in the grass. */
  grotto: {
    start: { ...START, starter: 'charmander' },
    seconds: 40,
    stage: (g) => {
      g.time = 300
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 1200)
      enterPlace(g, 'grotto', g.player.x, g.player.y)
      if (g.place.inside?.id === 'grotto') g.place.inside.state.dwellers.sparkle.at = 3
    },
  },
  /** The Underground at 8:00 (`underground.ts`): a glint under the player's feet dug up, the walls cracking, Diglett in their holes and a hole sparkling early. */
  underground: {
    start: { ...START, starter: 'geodude' },
    seconds: 40,
    stage: (g) => {
      g.time = 480
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 2000)
      enterPlace(g, 'underground', g.player.x, g.player.y)
      const inside = g.place.inside
      if (inside?.id !== 'underground') return
      inside.state.dwellers.sparkle.at = 4
      const glint = inside.state.glints[0]!
      Object.assign(g.player, { x: inside.x + glint.x, y: inside.y + glint.y })
    },
  },
  /** Alakazam's Magic Guard on Nightmare at 6:00 with a Life Orb: poison puddles under it and the world's next attack due, only direct hits counting. */
  magicGuard: {
    start: { ...START, difficulty: 'nightmare', starter: 'abra' },
    seconds: 15,
    stage: (g) => {
      g.time = 360
      g.nextEvent = 99
      g.worldHazards.charge = 0.99
      g.player.revives = 2
      gainXp(g, 1500)
      grantAbility(g, 'magicGuard')
      g.player.curses.held.push('lifeOrb')
      recomputeStats(g)
      for (let i = 0; i < 3; i++) {
        spawnHazard(g, { kind: 'zone', visual: 'sludge', x: g.player.x + 20 * i, y: g.player.y, r: 11, damage: 6, ttl: 10 })
      }
    },
  },
  /** Endless mode at 120:00, past the horde's ceiling (`ENDLESS_HORDE`): fewer, heavier regular spawns and an endless ring of them. */
  endlessCeiling: {
    start: { ...START, starter: 'charmander' },
    seconds: 12,
    stage: (g) => {
      g.time = 120 * 60
      g.nextEvent = 99
      g.endless = { ...startEndless(g.time), nextEvent: g.time + 2 }
      g.player.revives = 3
      gainXp(g, 3000)
    },
  },
  /** Endless mode at 120:00, its event a swarm: only a species fit for a flyby leads it (`fitsFlyby`), never the stage's slow walker. */
  endlessSwarm: {
    start: { ...START, starter: 'charmander' },
    seconds: 12,
    stage: (g) => {
      g.time = 120 * 60
      g.nextEvent = 99
      g.endless = { ...startEndless(g.time), nextEvent: g.time + 2, events: 1 }
      // A slow walker beside a flyer: only the flyer may lead the swarm.
      const stage = stageIndexAt(g.time)
      g.roster = { ...g.roster, stages: g.roster.stages.map((pool, i) => (i === stage ? [['slowpoke', 4], ['pidgeotto', 1]] : pool)) }
      g.player.revives = 3
      gainXp(g, 3000)
    },
  },
  /**
   * A caught Cobalion back for its shiny (`WildStart.again`, WAV-152) waiting
   * where the player stands, with Flame Charge carrying them: the lunge holds
   * in the Sword's circle (`atDuel` in `holdsCarry`, WAV-159), so standing
   * there starts the duel.
   */
  swordDuel: {
    start: { ...START, starter: 'charmander' },
    seconds: 20,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      g.player.moves.push({ id: 'flameCharge', level: 5, cooldown: 0, path: 0 })
      const p = g.player
      g.quests.duel = { ...createDuel('cobalion', START.seed, true), stage: 'waiting', x: Math.round(p.x), y: Math.round(p.y), left: 40, stand: 1 }
      spawnAlpha(g, pickAlpha(g.rng, g.roster.stages[0]!)!, p.x + 50, p.y)
    },
  },
  /** Stone Axe at Lv 5 against the 2:30 horde: its splinters last the 6 s the card shows, more than 16 at once, none crumbling early (WAV-158). */
  stoneAxe: {
    start: { ...START, starter: 'geodude' },
    seconds: 20,
    stage: (g) => {
      g.time = 150
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 900)
      g.player.moves.push({ id: 'stoneAxe', level: 5, cooldown: 0, path: 0 })
    },
  },
  /**
   * Heal on hit carried over (WAV-39) and the duo's pair picked (WAV-10): a
   * Whirlpool with its Drain fork evolves into Surf, which keeps its heal;
   * then the level-up's Fire Pledge card, which two pairs could make, is taken
   * with its second pair (Eruption and Vine Whip, Vine Whip's Drain fork
   * carried into the duo), leaving Flame Charge. At half HP, the heals show.
   */
  healInherit: {
    start: { ...START, starter: 'charmander' },
    seconds: 25,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 900)
      g.player.moves = [
        { id: 'whirlpool', level: 8, cooldown: 0, path: withBranch(0, 4, 1) },
        { id: 'flameCharge', level: 8, cooldown: 0.3, path: 0 },
        { id: 'eruption', level: 8, cooldown: 0.6, path: 0 },
        { id: 'vineWhip', level: 8, cooldown: 0.9, path: withBranch(0, 7, 1) },
      ]
      applyOffer(g, { kind: 'evolution', from: 'whirlpool', to: 'surf' })
      g.player.hp = Math.round(g.player.stats.maxHp / 2)
      g.player.level++
      g.player.pendingLevelUps++
      advancePhase(g)
    },
  },
  /** Mega Dragalge's line at Venom Drench Lv 5 with its Split fork: the split shots carry Split's share, never growing as the spat globs do (#667). */
  venomSplit: {
    start: { ...START, starter: 'skrelp' },
    seconds: 20,
    stage: (g) => {
      g.time = 150
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 900)
      for (const m of g.player.moves) if (m.id === 'venomDrench') Object.assign(m, { level: 5, path: withBranch(0, 4, 1) })
      if (!g.player.moves.some((m) => m.id === 'venomDrench')) g.player.moves.push({ id: 'venomDrench', level: 5, cooldown: 0, path: withBranch(0, 4, 1) })
    },
  },
  /** Galarian Slowpoke past Lv 20: both Galarian Slowbro and Galarian Slowking offered, never drawn (#642), the script picking one. */
  slowpokeGalar: {
    start: { ...START, starter: 'slowpokeGalar' },
    seconds: 15,
    stage: (g) => {
      g.time = 240
      g.nextEvent = 99
      g.player.revives = 2
      gainXp(g, 6000)
    },
  },
  /**
   * The XP items on a maxed build (WAV-52): Squirtle with six moves and six
   * items at their max, a Lucky Egg among them (its damage comes on top of its
   * EXP at the first tick's watch), an Exp. Share picked up (an X Attack too),
   * and the level-ups after them only bringing the Oran Berry.
   */
  maxedBuild: {
    start: START,
    seconds: 25,
    stage: (g) => {
      g.time = 300
      g.nextEvent = 99
      g.player.revives = 2
      g.player.moves = (['rapidSpin', 'waterGun', 'razorShell', 'whirlpool', 'brine', 'waterShuriken'] as const).map((id, i) => ({ id, level: maxMoveLevel(id), cooldown: 0.2 * i, path: 0 }))
      g.player.items = (['luckyEgg', 'muscleBand', 'wideLens', 'lightClay', 'leftovers', 'assaultVest'] as const).map((id) => ({ id, level: ITEMS[id].levels.length }))
      useConsumable(g, 'expShare')
      gainXp(g, 400)
    },
  },
  /** The items moves react to (`itemKitRules.ts`), all four at their max with a move of each family, in the Nightmare horde of 6:00 that lands its blows. */
  reactions: {
    start: { ...START, difficulty: 'nightmare', starter: 'totodile' },
    seconds: 20,
    stage: (g) => {
      g.time = 360
      g.nextEvent = 99
      g.player.revives = 3
      gainXp(g, 1200)
      g.player.items.push({ id: 'scopeLens', level: 3 }, { id: 'rockyHelmet', level: 3 }, { id: 'razorFang', level: 3 }, { id: 'shellBell', level: 3 })
      g.player.moves.push(
        { id: 'leafBlade', level: 5, cooldown: 0.2, path: 0 },
        { id: 'machPunch', level: 5, cooldown: 0.4, path: 0 },
        { id: 'crunch', level: 5, cooldown: 0.6, path: 0 },
        { id: 'hyperVoice', level: 5, cooldown: 0.8, path: 0 },
      )
      recomputeStats(g)
    },
  },
} as const satisfies Record<string, Scenario>

type ScenarioId = keyof typeof SCENARIOS

/**
 * Digests of each scenario's ending, by the `RULES_VERSION` they were taken
 * under. When the version moves, replace the entry with the new digests the
 * failing test prints.
 */
const PINNED: Partial<Record<number, Partial<Record<ScenarioId, string>>>> = {
  61: {
    levelUps: '2998·47·12·d8d795a2',
    mega: '1892·32·2·4007bb5c',
    riftFall: '765·0·1·9fa6c9be',
    alphaHazards: '1002·9·20·205636c6',
    nightBoss: '2093·27·17·1d5dee96',
    bag: '1012·5·3·a18f962d',
    shop: '1516·108·20·852c794e',
    shopTms2: '1787·54·18·626535ee',
    skyTms: '1792·52·17·d7a8ad97',
    evoGate: '1487·55·25·ff774c04',
    porygonGate: '2069·60·37·9e83a142',
    sketch: '1210·23·2·a2a66551',
    legend: '1323·78·14·3d914204',
    waveLegend: '1993·20·17·ace15113',
    cave: '2188·17·12·c8bd7e7e',
    hideout: '2633·67·15·0de33b90',
    grotto: '2782·22·19·227835b1',
    underground: '2807·22·23·708c2f57',
    magicGuard: '1095·20·19·5c241075',
    endlessCeiling: '837·0·26·6bc0a593',
    endlessSwarm: '880·9·26·7a7f6eee',
    swordDuel: '1210·17·3·9d1c3e27',
    stoneAxe: '1487·41·15·e3bb6af6',
    healInherit: '1787·67·16·4bc875ac',
    venomSplit: '1210·41·15·02f3f60b',
    slowpokeGalar: '1182·38·35·94b943f0',
    maxedBuild: '1788·94·12·bfa8e0b5',
    reactions: '1488·80·18·ede83e12',
  },
}

/** Phases that wait on a pick, made by the script like a player's tap. */
const PICKS: ReadonlySet<Game['phase']> = new Set(['levelup', 'branch', 'ability', 'tm', 'curse', 'pokeball'])

/** What a run looks like at a moment: the clock, the player, every enemy and pickup, bit for bit. */
const snapshot = (g: Game): Array<number | string> => {
  const p = g.player
  const values: Array<number | string> = [g.phase, g.time, g.kills, g.coins, g.player.revives, p.level, p.xp, p.hp, p.x, p.y, p.stage, g.enemies.length, g.pickups.length]
  for (const e of g.enemies) values.push(e.kind, e.x, e.y, e.hp)
  for (const k of g.pickups) values.push(k.kind, k.x, k.y)
  return values
}

/** Ticks between the snapshots of a recording's trail: a change that moves the run for a while and then settles still shows. */
const TRAIL_EVERY = 30

/**
 * Plays a scenario with a scripted player, recording it: the stick wanders
 * through the 32 directions at full speed, the special every 4 s, the Mega
 * button and the lunge on their own beats, a card at every pick and a
 * rotation at 10 s. All from a seeded rng, so the replay is the same every
 * time. `trail` is a snapshot every `TRAIL_EVERY` ticks.
 */
const record = ({ start, seconds, stage }: Scenario) => {
  const view = { ...start.view }
  const g = startGame(start, view)
  stage(g)
  const end = g.time + seconds
  const rec = startRecording(start)
  const bot = createRng(5)
  const trail: Array<number | string> = []
  let dir = 0
  while (g.time < end && g.phase !== 'gameover' && g.phase !== 'victory') {
    if (PICKS.has(g.phase)) {
      // A duo card two pairs could make is taken with its second (`pairDuo`), as a player choosing which moves it spends.
      const duo = g.player.offers.findIndex((o) => o.kind === 'duo' && duoPairs(g.player.moves, o.to, legendSignature(g.player.starter)).length > 1)
      if (duo >= 0) {
        recordEvent(rec, ['offer', duo, 1])
        pairDuo(g, duo, 1)
        chooseOffer(g, g.player.offers[duo]!)
        continue
      }
      const i = Math.floor(bot() * g.player.offers.length)
      recordEvent(rec, ['offer', i])
      chooseOffer(g, g.player.offers[i]!)
      continue
    }
    if (rec.tick % TRAIL_EVERY === 0) trail.push(...snapshot(g))
    if (rec.tick === 600) Object.assign(view, { w: 300, h: 520 })
    dir = (dir + Math.floor(bot() * 3) + 31) % 32
    const special = rec.tick % 240 === 0
    const mega = rec.tick % 400 === 100
    const lunge = rec.tick % 120 === 60
    if (special) recordEvent(rec, ['special'])
    if (mega) recordEvent(rec, ['mega'])
    if (lunge) recordEvent(rec, ['lunge'])
    step(g, { move: recordStep(rec, view, moveOf(1 + 6 * 32 + dir)), special, mega, lunge }, TICK)
  }
  return { live: g, trail, replay: JSON.parse(JSON.stringify(rec.replay)) as Replay }
}

/** FNV-1a over the bytes of each number's float64 bits and of each string's char codes: the same on every engine. */
const fnv = (values: ReadonlyArray<number | string>) => {
  const view = new DataView(new ArrayBuffer(8))
  let h = 0x811c9dc5
  const byte = (b: number) => (h = Math.imul(h ^ b, 0x01000193) >>> 0)
  for (const v of values) {
    if (typeof v === 'string') for (let i = 0; i < v.length; i++) byte(v.charCodeAt(i) & 0xff)
    else {
      view.setFloat64(0, v)
      for (let i = 0; i < 8; i++) byte(view.getUint8(i))
    }
  }
  return h.toString(16).padStart(8, '0')
}

/** Where a run ended, the rng's next draw included (taken last, so it changes nothing). */
const endOf = (g: Game) => [...snapshot(g), g.rng()]

/**
 * Plays a scenario and re-simulates its replay from a freshly staged start.
 * `digest` is `ticks·kills·level·hash`: the readable part says what moved at
 * a glance, the hash covers the recording's trail and where the replay ended.
 */
const ending = (scenario: Scenario) => {
  const { live, trail, replay } = record(scenario)
  const g = startGame(replay.start)
  scenario.stage(g)
  resimulate(replay, g)
  const end = endOf(g)
  const ticks = replay.moves.reduce((sum, n, i) => (i % 2 === 1 ? sum + n : sum), 0)
  return { live, sameEnd: fnv(endOf(live)) === fnv(end), digest: `${ticks}·${g.kills}·${g.player.level}·${fnv([...trail, ...end])}` }
}

describe(`the simulation under RULES_VERSION ${RULES_VERSION}`, () => {
  const endings = Object.fromEntries(Object.entries(SCENARIOS).map(([id, s]) => [id, ending(s)])) as Record<ScenarioId, ReturnType<typeof ending>>

  it('plays each scenario through what it covers, and its replay lands on the same ending', () => {
    const { levelUps, mega, riftFall, alphaHazards, bag, shopTms2, evoGate, porygonGate, sketch } = endings
    expect(levelUps.live.player.level).toBeGreaterThan(10)
    expect(mega.live.player.mega.count).toBe(1)
    expect(riftFall.live.events.map((e) => e.kind)).toEqual(expect.arrayContaining(['riftFall', 'riftExit', 'revive', 'gameover']))
    expect(alphaHazards.live.worldHazards.fired).toBeGreaterThan(0)
    expect(alphaHazards.live.events.some((e) => e.kind === 'alpha' && e.moment === 'charge')).toBe(true)
    expect(bag.live.events.some((e) => e.kind === 'maxRevive')).toBe(true)
    expect(shopTms2.live.weather.held).not.toBeNull()
    expect(shopTms2.live.player.moves.find((m) => m.id === 'swordsDance')?.stacks).toBeGreaterThan(1)
    // The sand called first, the snow over it: the run's own sky (the sun) still waits for both.
    expect([endings.skyTms.live.weather.id, endings.skyTms.live.weather.held?.id]).toEqual(['snow', 'sun'])
    expect([evoGate.live.player.stage, evoGate.live.player.evoFound.length, evoGate.live.player.evoHeld]).toEqual([1, 1, false])
    expect([porygonGate.live.player.stage, porygonGate.live.player.evoFound.slice().sort(), porygonGate.live.player.evoHeld]).toEqual([2, ['dubiousDisc', 'upgrade'], false])
    expect(sketch.live.player.moves.find((m) => m.id === 'sketch')?.sketch).toBeDefined()
    expect(sketch.live.kills).toBeGreaterThan(0)
    const { swordDuel, stoneAxe, healInherit, venomSplit, slowpokeGalar } = endings
    expect(swordDuel.live.quests.duel?.stage).not.toBe('waiting')
    expect(swordDuel.live.quests.duel?.again).toBe(true)
    expect(stoneAxe.live.attacks.filter((a) => a.visual === 'axeSplinter').length).toBeGreaterThan(16)
    const heal = (id: string) => healInherit.live.player.moves.find((m) => m.id === id)?.drain
    expect([heal('surf'), heal('firePledge')]).toEqual([0.2, 0.2])
    expect(healInherit.live.player.moves.some((m) => m.id === 'flameCharge')).toBe(true)
    expect(venomSplit.live.player.moves.find((m) => m.id === 'venomDrench')?.path).toBe(withBranch(0, 4, 1))
    expect(venomSplit.live.kills).toBeGreaterThan(0)
    expect([slowpokeGalar.live.player.stage, ['slowbroGalar', 'slowkingGalar'].includes(slowpokeGalar.live.player.branch ?? '')]).toEqual([1, true])
    const { maxedBuild } = endings
    expect([maxedBuild.live.player.moves.length, maxedBuild.live.player.maxedBuild]).toEqual([6, true])
    expect(maxedBuild.live.player.level).toBeGreaterThan(5)
    const { reactions } = endings
    expect(reactions.live.player.itemKit?.lit).toHaveLength(4)
    expect(reactions.live.player.damageByMove.item).toBeGreaterThan(0)
    expect(reactions.live.events.map((e) => e.kind)).toEqual(expect.arrayContaining(['reaction', 'bellToll']))
    for (const e of Object.values(endings)) expect(e.sameEnd).toBe(true)
  })

  it('ends every scenario where it did when RULES_VERSION was pinned (else bump RULES_VERSION)', () => {
    const got = Object.fromEntries(Object.entries(endings).map(([id, e]) => [id, e.digest])) as Record<ScenarioId, string>
    const pinned = PINNED[RULES_VERSION]
    const table = JSON.stringify(got, null, 2)
    if (!pinned) expect.fail(`No digests pinned for RULES_VERSION ${RULES_VERSION}: in src/game/rulesGuard.test.ts, set PINNED to { ${RULES_VERSION}: ${table} }`)
    const moved = (Object.keys(got) as ScenarioId[]).filter((id) => got[id] !== pinned[id])
    if (moved.length > 0) {
      expect.fail(
        `The simulation changed (${moved.join(', ')}) but RULES_VERSION is still ${RULES_VERSION}. ` +
          `The API would judge older games' replays with the new rules. Bump RULES_VERSION in src/game/replay.ts, ` +
          `then pin the new digests in src/game/rulesGuard.test.ts: PINNED = { ${RULES_VERSION + 1}: ${table} }`,
      )
    }
  })
})
