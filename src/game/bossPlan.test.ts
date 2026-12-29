import { describe, expect, it } from 'vitest'
import { BOSS_PATTERNS, BOSS_PHASES, MIN_TELEGRAPH, type BossPattern } from '../data/bosses'
import { alternatesOf } from '../data/bossRepertoire'
import type { Difficulty } from './difficulty'
import type { EnemyId } from '../data/enemies'
import { createRng } from '../engine/rng'
import { attackWait, createFight, telegraph, variesFights, type BossFight } from './bossFight'
import { COMBO, drawPlan, enterStage, kitOf, openFight, openingOf, pace, plannedPatterns, SPACING, type BossTempo } from './bossPlan'
import { createGame, step } from './game'
import { restore, snapshot, stateHash } from './snapshot'
import { spawnWaveBoss } from './spawner'
import { TICK } from './tick'
import type { Enemy, Game } from './types'

const kinds = [...new Set([...Object.keys(BOSS_PATTERNS), ...Object.keys(BOSS_PHASES)] as EnemyId[])].filter(variesFights)
const stagesOf = (kind: EnemyId) => BOSS_PHASES[kind]?.map((p) => p.patterns) ?? [BOSS_PATTERNS[kind]!, BOSS_PATTERNS[kind]!]

/** A run with `kind` on the field and nobody able to end the fight: a player who stands still, topped up every tick. */
const stage = (kind: EnemyId, seed: number, difficulty: Difficulty = 'normal') => {
  const g = createGame('charmander', { w: 480, h: 270 }, seed, undefined, undefined, { difficulty })
  g.time = 150
  g.nextEvent = 999
  return { g, boss: spawnWaveBoss(g, kind, 150) }
}

const play = (g: Game, boss: Enemy, seconds: number, each: (t: number) => void) => {
  for (let i = 0; i < seconds * 60; i++) {
    g.player.hp = g.player.stats.maxHp
    boss.hp = Math.max(boss.hp, boss.maxHp * 0.9)
    g.player.xp = 0
    step(g, { move: { x: 0, y: 0 }, special: false, mega: false, lunge: false }, TICK)
    each(i * TICK)
  }
}

/** The attacks a boss makes over `seconds` of a fight: what each is and the tenth of a second it starts at. `planSeed` gives it another run's plan. */
const attacksOf = (kind: EnemyId, seed: number, seconds = 30, planSeed = seed) => {
  const { g, boss } = stage(kind, seed)
  boss.fight = openFight(g, boss)
  boss.fight.plan = drawPlan(kind, planSeed, 2)
  const log: string[] = []
  const seen = new Set<number>()
  play(g, boss, seconds, (t) => {
    const fresh = g.hazards.filter((h) => h.by?.foe === kind && !seen.has(h.id))
    for (const h of fresh) seen.add(h.id)
    if (fresh.length > 0) log.push(`${t.toFixed(1)} ${fresh[0]!.kind} x${fresh.length}`)
  })
  return log
}

describe('boss plans', () => {
  it('the same seed draws the same plan, another seed another one', () => {
    for (const kind of kinds) {
      expect(drawPlan(kind, 7, 2)).toEqual(drawPlan(kind, 7, 2))
      const plans = Array.from({ length: 12 }, (_, seed) => JSON.stringify(drawPlan(kind, seed, 2).stages))
      expect(new Set(plans).size).toBe(12)
    }
  })

  it('a fight plays the same with the same seed and differently with another', () => {
    for (const kind of ['onix', 'articuno'] as const) {
      const first = attacksOf(kind, 11)
      expect(first.length).toBeGreaterThan(4)
      expect(attacksOf(kind, 11)).toEqual(first)
      expect(attacksOf(kind, 12)).not.toEqual(first)
    }
  })

  it('the plan alone changes the fight: same run, same dice, another plan, other attacks', () => {
    const logs = [11, 12, 13].map((plan) => attacksOf('onix', 11, 30, plan))
    expect(logs[0]).toEqual(attacksOf('onix', 11))
    expect(new Set(logs.map((log) => log.join())).size).toBe(3)
  })

  it('draws a plan without touching the run\'s rng', () => {
    const { g, boss } = stage('onix', 5)
    g.rng = createRng(9)
    openFight(g, boss)
    const plain = createRng(9)
    createFight(plain, 'normal', { x: boss.x, y: boss.y })
    expect(g.rng()).toBe(plain())
  })

  it('changes rhythm at every stage', () => {
    for (const kind of kinds) for (let seed = 0; seed < 20; seed++) {
      const { stages } = drawPlan(kind, seed, 5)
      for (let i = 1; i < stages.length; i++) expect(stages[i]!.tempo).not.toBe(stages[i - 1]!.tempo)
    }
  })

  it('an alternate keeps the damage and the gates of the attack it replaces, never comes more often and never warns too late', () => {
    const worst: BossFight = { ...createFight(createRng(1), 'nightmare'), enraged: true }
    let count = 0
    for (const kind of kinds) for (const base of stagesOf(kind)) alternatesOf(kind, base).forEach((alternate, i) => {
      if (!alternate) return
      count++
      const p = base[i]!
      const gates = (q: BossPattern) => [q.stance, q.below, q.from, q.far]
      expect(gates(alternate)).toEqual(gates(p))
      expect('damage' in alternate && alternate.damage).toBe('damage' in p && p.damage)
      expect(alternate.every).toBeGreaterThanOrEqual(p.every)
      const warning = 'windup' in alternate ? (alternate.windup ?? MIN_TELEGRAPH) : 'delay' in alternate ? alternate.delay : MIN_TELEGRAPH
      expect(telegraph(warning, worst), `${kind} ${alternate.kind}`).toBeGreaterThanOrEqual(MIN_TELEGRAPH)
    })
    expect(count).toBeGreaterThan(60)
  })

  it('no rhythm attacks more often than the attacks as written', () => {
    const fight: BossFight = { ...createFight(createRng(1), 'normal'), stance: 'close' }
    const patterns: BossPattern[] = [
      { kind: 'ring', every: 4, count: 8, speed: 60, radius: 5, damage: 10, visual: 'rock' },
      { kind: 'ring', every: 5.5, count: 8, speed: 60, radius: 5, damage: 10, visual: 'ice' },
    ]
    const shots = (tempo: BossTempo) => {
      const plan = { stages: [{ kit: 0, tempo, open: [1, 1] }], stage: 0, beats: [], owed: [], cue: null }
      enterStage(plan, 0)
      const cooldowns = patterns.map((p) => p.every * 0.5)
      const starts: number[] = []
      for (let i = 0; i < 60 * 600; i++) patterns.forEach((p, k) => {
        cooldowns[k]! -= TICK
        if (cooldowns[k]! > 0) return
        starts.push(i * TICK)
        pace(plan, patterns, fight, cooldowns, k, attackWait(p, fight))
      })
      return starts
    }
    const usual = 600 / 4 + 600 / 5.5
    for (const tempo of ['steady', 'combo', 'surge'] as const) {
      const starts = shots(tempo)
      expect(starts.length / usual, tempo).toBeLessThan(1.02)
      expect(starts.length / usual, tempo).toBeGreaterThan(0.85)
      const gaps = starts.slice(1).map((t, i) => t - starts[i]!)
      expect(Math.min(...gaps), tempo).toBeGreaterThanOrEqual(SPACING - TICK * 1.5)
      if (tempo === 'combo') expect(gaps.filter((d) => d < COMBO.gap + 0.05).length / starts.length).toBeGreaterThan(0.3)
    }
  })

  it('opens each stage in the order its plan drew', () => {
    const plan = drawPlan('onix', 3, 2)
    plan.stages[0]!.open.forEach((share, i) => expect(openingOf(plan, i)).toBe(share))
    expect(openingOf(null, 0)).toBe(1)
    expect(plannedPatterns('onix', plan)).toEqual(kitOf('onix', 0, plan.stages[0]!.kit))
    enterStage(plan, 1)
    expect(plan.beats).toEqual(plan.stages[1]!.open.map(() => 0))
  })

  it('every shot and strike of a wave boss shows before it can hurt, even on Nightmare', () => {
    for (const kind of ['onix', 'snorlax', 'froslassBoss', 'regice'] as const) {
      const { g, boss } = stage(kind, 21, 'nightmare')
      const seen = new Set<number>()
      play(g, boss, 25, () => {
        for (const h of g.hazards) {
          if (h.by?.foe !== kind || seen.has(h.id) || h.damage <= 0 || (h.kind !== 'shot' && h.kind !== 'strike')) continue
          seen.add(h.id)
          expect(h.armAt, `${kind} ${h.kind} ${h.visual}`).toBeGreaterThanOrEqual(MIN_TELEGRAPH - 1e-9)
        }
      })
      expect(seen.size).toBeGreaterThan(0)
    }
  })

  it('a fight under way survives a snapshot and goes on the same', () => {
    const { g, boss } = stage('snorlax', 4)
    play(g, boss, 12, () => {})
    expect(boss.fight?.plan).not.toBeNull()
    const copy = restore(snapshot(g))
    expect(stateHash(copy)).toBe(stateHash(g))
    play(g, boss, 6, () => {})
    play(copy, copy.enemies.find((e) => e.id === boss.id)!, 6, () => {})
    expect(stateHash(copy)).toBe(stateHash(g))
  })
})
