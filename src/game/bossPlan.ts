import { createRng, range, seedFrom, type Rng } from '../engine/rng'
import { BOSS_PATTERNS, BOSS_RAGE, type BossPattern } from '../data/bosses'
import { alternatesOf } from '../data/bossRepertoire'
import type { EnemyId } from '../data/enemies'
import { createFight, patternLive, phasesOf, variesFights, type BossFight } from './bossFight'
import type { Enemy, Game } from './types'

/**
 * What makes two fights with the same wave boss differ (WAV-55): its plan,
 * drawn as the fight begins from the run's seed, apart from the run's rng, so
 * the same seed always brings the same fight (a replay, a co-op teammate, the
 * Desafio do dia for everyone) and another seed another one. A plan has a
 * stage for each of the boss's phases (calm and enraged for one without), and
 * each stage its own kit (`BOSS_ALTERNATES`), rhythm and opening order.
 *
 * It never makes a boss hit harder or more often: an alternate keeps the
 * weight of the attack it replaces, a rhythm only moves attacks around within
 * the same average pause, and every pair it brings together keeps
 * `COMBO.gap` s between them.
 */

/**
 * How a stage paces its attacks: `steady`, evenly; `combo`, in pairs with a
 * longer rest after; `surge`, each pause shorter than the last, then a long one.
 */
export type BossTempo = 'steady' | 'combo' | 'surge'
export const BOSS_TEMPOS = ['steady', 'combo', 'surge'] as const satisfies readonly BossTempo[]

/** `kit`: a bit for each pattern whose alternate plays; `open`: a share of each pattern's usual first wait. */
export type PlanStage = { kit: number; tempo: BossTempo; open: number[] }

/**
 * A fight's plan and where it stands in it: `stage`, how many times each
 * pattern fired in it (`beats`), the seconds each owes for having come early
 * in a pair (`owed`), and the warning over the boss's head (`cue`: `more`
 * when a second attack follows).
 */
export type BossPlan = { stages: PlanStage[]; stage: number; beats: number[]; owed: number[]; cue: { left: number; more: boolean } | null }

/** `gap`: seconds between a pair's two attacks, so the first one's warning has all but landed when the second shows. */
export const COMBO = { gap: 1.1 } as const
/** The pauses of a `surge`, by turns; they average 1. */
export const SURGE = [1.3, 1, 0.7] as const
/** The first wait of an attack, as shares of its usual one; they average 1. */
export const OPENING = [0.5, 1.5] as const
/** The least time between two of a planned boss's attacks, seconds: two warnings never show at once. */
export const SPACING = BOSS_RAGE.gap
/** How long the warning over the boss's head shows, seconds. */
export const CUE = 0.7

/** The patterns a boss's stage draws from, as written: its phase's, or its flat list. */
const written = (kind: EnemyId, stage: number): readonly BossPattern[] => phasesOf(kind)?.[stage]?.patterns ?? BOSS_PATTERNS[kind] ?? []

/** Every kit asked for so far, by boss, stage and mask: worked out once, never state. */
const KITS = new Map<string, readonly BossPattern[]>()

/** The patterns of a boss's stage with the alternates of `mask` in their places. */
export const kitOf = (kind: EnemyId, stage: number, mask: number): readonly BossPattern[] => {
  const base = written(kind, stage)
  if (mask === 0) return base
  const key = `${kind}:${stage}:${mask}`
  let kit = KITS.get(key)
  if (!kit) {
    const alternates = alternatesOf(kind, base)
    kit = base.map((p, i) => ((mask >> i) & 1 ? (alternates[i] ?? p) : p))
    KITS.set(key, kit)
  }
  return kit
}

const drawStage = (rng: Rng, kind: EnemyId, stage: number, before: PlanStage | undefined): PlanStage => {
  const base = written(kind, stage)
  const alternates = alternatesOf(kind, base)
  let kit = 0
  for (let i = 0; i < base.length; i++) if (alternates[i] && rng() < 0.5) kit |= 1 << i
  // A new stage never keeps the last one's rhythm: the change is part of what it announces.
  const tempos = BOSS_TEMPOS.filter((t) => t !== before?.tempo)
  return { kit, tempo: tempos[Math.floor(rng() * tempos.length)]!, open: base.map(() => range(rng, OPENING[0], OPENING[1])) }
}

/** The plan of a fight with `kind` for a `seed` (the run's) and `at`, the minute it begins (a boss met twice in a run fights otherwise the second time). */
export const drawPlan = (kind: EnemyId, seed: number, at: number): BossPlan => {
  const rng = createRng(seedFrom(`boss:${seed}:${kind}:${at}`))
  const stages: PlanStage[] = []
  const count = phasesOf(kind)?.length ?? 2
  for (let i = 0; i < count; i++) stages.push(drawStage(rng, kind, i, stages[i - 1]))
  const plan: BossPlan = { stages, stage: 0, beats: [], owed: [], cue: null }
  enterStage(plan, 0)
  return plan
}

/** Starts a boss's fight where it stands, with its plan if it's one that varies (`variesFights`). */
export const openFight = (g: Game, e: Enemy): BossFight => {
  const fight = createFight(g.rng, g.difficulty, { x: e.x, y: e.y })
  if (variesFights(e.kind)) fight.plan = drawPlan(e.kind, g.terrain.seed, Math.floor(g.time / 60))
  return fight
}

/** The patterns a planned fight plays now. */
export const plannedPatterns = (kind: EnemyId, plan: BossPlan) => kitOf(kind, plan.stage, plan.stages[plan.stage]!.kit)

/** Moves a plan on to `stage` (a phase, or the enrage): its rhythm starts over. */
export const enterStage = (plan: BossPlan, stage: number) => {
  plan.stage = Math.min(stage, plan.stages.length - 1)
  const { open } = plan.stages[plan.stage]!
  plan.beats = open.map(() => 0)
  plan.owed = open.map(() => 0)
}

/** The share of its usual first wait pattern `i` opens the plan's stage with. */
export const openingOf = (plan: BossPlan | null, i: number) => plan?.stages[plan.stage]?.open[i] ?? 1

/** Attacks that keep their own drip whatever the rhythm: trails, pins and what only calls for help. */
const paced = (p: BossPattern) => p.kind !== 'trail' && p.kind !== 'summon' && p.kind !== 'guard' && !(p.kind === 'strikes' && (p.share !== undefined || p.damage <= 0))

/** The attack that comes right behind `fired` in a pair: the live one due soonest, never one already owing, nor one that waits for the player to be far. */
const partnerOf = (plan: BossPlan, patterns: readonly BossPattern[], fight: BossFight, cooldowns: readonly number[], fired: number) => {
  let best = -1
  for (let i = 0; i < patterns.length; i++) {
    const p = patterns[i]!
    if (i === fired || !paced(p) || p.far !== undefined || plan.owed[i]! > 0 || cooldowns[i]! > p.every || !patternLive(p, fight)) continue
    if (best < 0 || cooldowns[i]! < cooldowns[best]!) best = i
  }
  return best
}

/**
 * Pattern `fired` just fired and rests `wait` s as written: sets its next
 * wait, and its partner's, by the stage's rhythm. A pair is paid back in full
 * (what comes early rests that much longer after), so the rhythm never adds
 * an attack. Warns of it over the boss's head, and keeps `SPACING` to the next one.
 */
export const pace = (plan: BossPlan, patterns: readonly BossPattern[], fight: BossFight, cooldowns: number[], fired: number, wait: number) => {
  if (!paced(patterns[fired]!)) {
    cooldowns[fired]! += wait
    return
  }
  const tempo = plan.stages[plan.stage]!.tempo
  const owed = plan.owed[fired]!
  const beat = plan.beats[fired]!
  plan.beats[fired] = beat + 1
  plan.owed[fired] = 0
  let more = false
  if (tempo === 'combo' && owed === 0) {
    more = true
    const partner = partnerOf(plan, patterns, fight, cooldowns, fired)
    const next = partner >= 0 ? partner : fired
    if (partner >= 0) cooldowns[fired]! += wait
    const due = partner >= 0 ? cooldowns[partner]! : wait
    plan.owed[next] = Math.max(0, due - COMBO.gap)
    cooldowns[next] = Math.min(due, COMBO.gap)
  } else {
    cooldowns[fired]! += wait * (tempo === 'surge' ? SURGE[beat % SURGE.length]! : 1) + owed
  }
  plan.cue = { left: CUE, more }
  for (let i = 0; i < patterns.length; i++) if (i !== fired && paced(patterns[i]!)) cooldowns[i] = Math.max(cooldowns[i]!, SPACING)
}

/** An enraged boss chains pattern `next` on top of its rhythm (`BOSS_RAGE.chain`): it comes `gap` s later, and what it owed for a pair is forgiven, since the extra attack takes its place. */
export const chainOn = (plan: BossPlan, next: number) => {
  plan.owed[next] = 0
  if (plan.cue) plan.cue.more = true
}
