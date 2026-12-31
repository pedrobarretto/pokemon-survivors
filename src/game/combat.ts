import { dirTo } from '../engine/math'
import { rushDown, rushHarm } from './rush'
import { chance, range } from '../engine/rng'
import { effectiveness, TYPE_COLORS, type PokeType } from '../data/types'
import { ENEMY_BERRY_CHANCE } from '../data/consumables'
import { ENEMIES, type EnemyDef } from '../data/enemies'
import { harmBy, NO_ONE, noteHit, type HarmBy } from './harm'
import type { HitKind } from '../data/abilities'
import { abilityHolds, abilityHurt, abilityImmune, abilityKill, abilityTakes, strikeBonus } from './abilities'
import { enemyDrop, isRepelled, tryMaxRevive, tryRevive } from './consumables'
import { logDefeat } from './dex'
import { runMods } from './legend'
import { burst, damageText, floatText, setScreenShake, shakeScreen } from './effects'
import { bossEggSource } from './eggs'
import { dropBossTm } from './tms'
import { dropEvoItem } from './evoGate'
import { coinDrops } from './meta'
import { modKill } from './mods'
import { awardEgg, dropCoins, dropPickup, dropXp } from './pickups'
import { bustDisguise, faintCandies, nightBossDown } from './halloween'
import { faintPresents } from './christmasRun'
import { winterBossDown } from './winterBosses'
import { faintNuts } from './hexNuts'
import { trialHit } from './towerTrial'
import { applyStatus, breakOnHit, hitTakenMult, STATUS_RULES, type StatusKind } from './status'
import { venomJump, VENOM, VENOM_MOVE } from './seasonOneEggRules'
import { toxicSpreads } from './regionalRules'
import { bonusMult, DRAIN, drainAmount, drainCap, drainLabel, drainRefill, executes, nearestFoes, SEED_DECAY, SEED_JUMPS, SEED_MIN_TIME, SEED_REACH } from './kitRules'
import { guardHit, moveEvent, moveHit } from './moveHooks'
import { fallInArena } from './riftArena'
import { domainHarm } from './rift'
import { fallInPlace } from './placeKit'
import { FORGET_BOSSES } from './runChoices'
import { countKill, countLegend } from './tally'
import { noteHarm, noteKill } from './tensionSystem'
import { absorb } from './traits'
import { alphaDown } from './alphas'
import { disguiseTakes, holdsOn, phaseTaken } from './bossFight'
import { legendFell } from './legendScene'
import { hordeGrit } from './horde'
import type { Attack, DamageSource, Enemy, Game, Player } from './types'
import { playerWeatherBoost, weatherHere, weatherPower } from './weather'
import { dropForEach, faint, winRun } from './coop'
import { inPlay } from './players'
import { lootSpot } from './terrain'
import { knockOut, strikeAvatar, tickAvatar, wildDown } from './versusCombat'
import { seasonKitBlocks, seasonKitHolds, seasonKitHurt, seasonKitKill } from './seasonOneKitSystem'
import { kitBBlocks, kitBHurt, kitBKill } from './gaKitBSystem'
import { winterKitBHurt } from './winterKitBSystem'
import { winterKitABlocks, winterKitAKill } from './winterKitASystem'
import { kitMAHit } from './gaKitMASystem'
import { kitSCHurt, kitSCKill } from './scKitSystem'
import { kitHHurt, kitHKill } from './gaHookSystem'
import { gaKitAHolds, gaKitAHurt, gaKitAKill, gaKitATaken } from './gaKitASystem'
import { dropBossShards, stellarBurst, teraGuard, teraKill, teraPower } from './tera'
import { fallInRaid, isRaidBoss, raidHarm, shieldTakes } from './teraRaid'
import { TERA } from '../data/tera'
import { rocketKitKill } from './rocketKitSystem'
import * as dm from '../engine/dmath'
import { inheritedDrain } from './healInherit'
import { ITEM_KIT } from './itemKitRules'
import { fangSnap, itemKitCrit, itemKitHurt, itemKitKill, rollCrit } from './itemKitSystem'
import { tutorialHp } from './tutorial'

const TEXT_COLORS = { super: '#ffd830', normal: '#ffffff', weak: '#a8a8b8', warded: '#88b8f8', heal: '#78f878', crit: '#f87848' } as const

export const damageEnemy = (g: Game, e: Enemy, attack: Attack) => {
  // Versus: a rival's body passes the hit on to its player; a camp's wild Pokémon turns on whoever hit it.
  if (e.behavior.kind === 'avatar') return strikeAvatar(g, e, attack)
  if (e.behavior.kind === 'camp' && e.behavior.target < 0) e.behavior.target = g.player.slot
  const crit = rollCrit(g, attack)
  // A sure hit (Sacred Sword) or a critical one (Scope Lens) lands resisted matchups as neutral and cuts through wards.
  const eff = attack.sure || crit ? Math.max(1, effectiveness(attack.type, e.types)) : effectiveness(attack.type, e.types)
  // Conditional bonuses (Hex), a mark and a freeze multiply the hit; without them it's exactly ×1.
  const base = attack.damage * (bonusMult(attack.bonus, e) * hitTakenMult(e.status) * phaseTaken(e))
  // Terastallized, the Tera type's moves hit harder (Stellar: each type's first hit, big).
  const tera = teraPower(g, attack.type)
  if (tera === TERA.stellarFirst) stellarBurst(g, e.x, e.y - e.radius)
  const raw = Math.max(1, dm.round(base * eff * tera * playerWeatherBoost(g, attack.type, attack.move) * strikeBonus(g, e) * (crit ? ITEM_KIT.crit.mult : 1) * range(g.rng, 0.9, 1.1)))
  // A Bronzong ward soaks the hit first, unless the move or the ability (Infiltrator) goes through wards; a raid boss's Tera shield next (`shieldTakes`).
  const dmg = shieldTakes(g, e, attack.sure || crit || attack.ignoreWards || abilityImmune(g, 'wards') ? raw : absorb(e.trait, raw), eff, attack.type)
  // Mimikyu's Disguise takes the first big hit whole.
  if (disguiseTakes(e, dmg)) return bustDisguise(g, e)
  // A first strike: the foe had all its HP (Bolt Beak's and Fishious Rend's hooks read it, `moveHit`).
  const unhurt = e.hp >= e.maxHp
  e.hp -= dmg
  e.flash = 0.16
  g.player.damageByMove[attack.move] = (g.player.damageByMove[attack.move] ?? 0) + dmg
  if (g.training !== null) trialHit(g)
  if (breakOnHit(e.status)) shatter(g, e, 'freeze')

  // Vines push sideways; everything else pushes away from the hitbox center.
  const p = g.player
  const away = attack.shape.kind === 'rect' ? { x: Math.sign(e.x - p.x) || 1, y: 0 } : dirTo(attack.x, attack.y, e.x, e.y, p.facing)
  // The regular horde stiffens with the minutes (`hordeGrit`), so late crowds press through an aura.
  const kb = attack.knockback / (e.boss ? e.mass : e.mass * hordeGrit(g.time, g.difficulty))
  e.kx += away.x * kb
  e.ky += away.y * kb

  const status = attack.status
  if (status && chance(g.rng, status.chance)) {
    const fresh = e.status[status.kind].time <= 0
    applyStatus(e.status, status, base, e.boss, attack.move, g.player.slot)
    if (fresh && status.kind !== 'slow') burst(g, e.x, e.y - e.radius, { colors: [STATUS_RULES[status.kind].color, '#ffffff'], count: 5, speed: 50, ttl: 0.3 })
  }

  const color = dmg < raw ? TEXT_COLORS.warded : crit ? TEXT_COLORS.crit : eff > 1 ? TEXT_COLORS.super : eff < 1 ? TEXT_COLORS.weak : TEXT_COLORS.normal
  damageText(g, e, dmg, color, eff > 1 || crit)
  burst(g, e.x, e.y - e.radius, { colors: [TYPE_COLORS[attack.type], '#ffffff'], count: eff > 1 ? 6 : 3, speed: 70, ttl: 0.25 })
  g.events.push({ kind: 'hit', effective: eff })
  // An evolved or duo move also heals what the move it came from healed (`healInherit.ts`), the greater share.
  const drain = Math.max(attack.drain, inheritedDrain(g.player, attack.move))
  if (drain > 0) drainHeal(g, dmg, drain, attack.move)
  if (attack.move !== 'special' && attack.move !== 'ability' && attack.move !== 'item') {
    moveEvent(g, attack.move, 'hit')
    moveHit(g, attack, e, unhurt)
  }
  kitMAHit(g, attack, e)
  if (crit) itemKitCrit(g, attack, e)

  if (e.hp > 0 && executes(attack.execute, e.hp, e.maxHp, e.boss)) {
    shatter(g, e, 'execute')
    e.hp = 0
  } else if (executes(g.player.stats.finish, e.hp, e.maxHp, e.boss)) {
    // The Razor Fang finishes what a hit left standing.
    fangSnap(g, e)
    e.hp = 0
  }
  if (e.hp <= 0) {
    killEnemy(g, e, attack.move)
    if (attack.mod) modKill(g, e, attack)
  }
}

/** Ice shards flying off a foe: a frozen foe's ice broken, or an execute. */
const shatter = (g: Game, e: Enemy, cause: 'execute' | 'freeze') => {
  const colors = cause === 'freeze' ? ['#ffffff', '#c8f0f8', '#78c8f0'] : ['#ffffff', '#f8f8c8', '#f85868']
  burst(g, e.x, e.y - e.radius, { colors, count: 14, speed: 120, ttl: 0.4, gravity: 160, size: 2 })
  g.events.push({ kind: 'shatter', cause })
}

/**
 * Heals `fraction` of `damage` through `source`'s drain budget (`DRAIN` in
 * `kitRules.ts`; a fresh one starts full). Returns the HP restored. What it
 * heals adds up into a green "+N" over the player (`showDrain`).
 */
export const drainHeal = (g: Game, damage: number, fraction: number, source: DamageSource) => {
  const p = g.player
  const maxHp = p.stats.maxHp
  let d = p.drain.by.get(source)
  if (d === undefined) {
    d = { left: drainCap(maxHp), at: g.now }
    p.drain.by.set(source, d)
  }
  d.left = drainRefill(d.left, g.now - d.at, maxHp)
  d.at = g.now
  const amount = drainAmount(damage, fraction, d.left)
  if (amount <= 0) return 0
  d.left -= amount
  const healed = healPlayer(g, amount)
  p.drain.unshown += healed
  showDrain(g)
  if (healed >= 1 && chance(g.rng, 0.35)) burst(g, p.x, p.y - 12, { colors: ['#78f878', '#d8f8c8'], count: 2, speed: 25, ttl: 0.45, gravity: -50 })
  return healed
}

/** Pops the acting player's drained HP as one green "+N" at most every `DRAIN.show` s (`drainLabel`: under 1 it waits to add up). */
export const showDrain = (g: Game) => {
  const p = g.player
  const d = p.drain
  if (d.unshown <= 0 || g.now - d.shownAt < DRAIN.show) return
  const label = drainLabel(d.unshown)
  if (label === null) return
  floatText(g, p.x, p.y - 30, label, TEXT_COLORS.heal)
  d.unshown = 0
  d.shownAt = g.now
}

/**
 * A body blow from the world rather than a hitbox (a thrown foe, a confused
 * one bumping a neighbor): flash, white number, a hit sound, kill credit to `move`.
 */
export const bumpDamage = (g: Game, e: Enemy, amount: number, move: DamageSource | null) => {
  if (e.behavior.kind === 'avatar') return tickAvatar(g, e, amount, move, TEXT_COLORS.normal)
  const dmg = shieldTakes(g, e, Math.max(1, dm.round(amount)), 1, null)
  e.hp -= dmg
  e.flash = 0.16
  if (move) g.player.damageByMove[move] = (g.player.damageByMove[move] ?? 0) + dmg
  damageText(g, e, dmg, TEXT_COLORS.normal)
  g.events.push({ kind: 'hit', effective: 1 })
  if (e.hp <= 0) killEnemy(g, e, move)
}

/** A fainting seeded foe passes its seed to its nearest neighbors, a little weaker, with a hop of green specks. */
const spreadSeed = (g: Game, e: Enemy) => {
  const seed = e.status.seed
  const spec = { kind: 'seed', chance: 1, duration: Math.max(seed.time, SEED_MIN_TIME), power: seed.power * SEED_DECAY } as const
  for (const o of nearestFoes(g.enemies, e, SEED_JUMPS, SEED_REACH, (f) => f.status.seed.time > 0)) {
    applyStatus(o.status, spec, 1, o.boss, seed.move, seed.by)
    const dx = o.x - e.x
    const dy = o.y - o.radius - (e.y - e.radius)
    for (let i = 0; i < 3; i++) {
      const k = 2.2 - i * 0.35
      g.particles.push({ x: e.x, y: e.y - e.radius, vx: dx * k, vy: dy * k - 40, life: 0, ttl: 0.45, color: i ? '#78c850' : '#e0f8a0', size: i ? 1 : 2, gravity: 180, drag: 0 })
    }
  }
}

/** A fainting foe poisoned by Corrosive Gas (`VENOM_MOVE`), or badly poisoned by Toxic (`toxicSpreads`), passes the poison on to its nearest neighbors, a little weaker, while it's strong enough (`venomJump`). */
const spreadVenom = (g: Game, e: Enemy) => {
  const poison = e.status.poison
  const spec = venomJump(poison)
  if (!spec) return
  for (const o of nearestFoes(g.enemies, e, VENOM.jumps, VENOM.reach, (f) => f.status.poison.time > 0)) {
    applyStatus(o.status, spec, 1, o.boss, poison.move, poison.by)
    burst(g, o.x, o.y - o.radius, { colors: ['#c878f0', '#f0c0ff'], count: 5, speed: 60, ttl: 0.3 })
  }
}

/** Damage-over-time tick: no knockback or hit sound, number in the status color. */
export const dotDamage = (g: Game, e: Enemy, amount: number, move: DamageSource | null, kind: StatusKind) => {
  if (e.behavior.kind === 'avatar') return tickAvatar(g, e, amount, move, STATUS_RULES[kind].color)
  const dmg = shieldTakes(g, e, Math.max(1, dm.round(amount)), 1, null)
  e.hp -= dmg
  if (move) g.player.damageByMove[move] = (g.player.damageByMove[move] ?? 0) + dmg
  damageText(g, e, dmg, STATUS_RULES[kind].color)
  if (e.hp <= 0) killEnemy(g, e, move)
}

/** Faints an enemy. `source` (when known) lets a kill by the special, or any kill mid-chain, feed Power Herb. */
export const killEnemy = (g: Game, e: Enemy, source?: DamageSource | null) => {
  // A boss with phases still to go doesn't faint: it stays up and moves on to its next phase.
  if (holdsOn(e)) {
    e.hp = 1
    return
  }
  // A Versus match rewards with Energy and EXP for the team, nothing else (`wildDown`).
  if (g.versus) return wildDown(g, e)
  // Hoopa's Rings: a ring's legend down opens the next ring (`rushDown`); nothing drops.
  if (g.rush) return rushDown(g, e)
  if (e.status.seed.time > 0) spreadSeed(g, e)
  if (e.status.poison.time > 0 && (e.status.poison.move === VENOM_MOVE || toxicSpreads(e.status.poison))) spreadVenom(g, e)
  e.dying = 0
  e.hp = 0
  g.kills++
  g.player.record.kills++
  teraKill(g, e.boss)
  noteKill(g, e)
  if (source === 'special' || g.player.special.chaining) g.player.special.kills++
  countKill(g.tally, e, weatherHere(g), g.player.biome, g.outbreak)
  // Co-op: the killer's own count too, for their missions (`coopPayout`).
  if (g.coop !== null) countKill(g.player.record.tally, e, weatherHere(g), g.player.biome, g.outbreak)
  abilityKill(g, e)
  seasonKitKill(g, e)
  kitBKill(g, source)
  kitSCKill(g)
  gaKitAKill(g, e)
  rocketKitKill(g, e)
  kitHKill(g)
  winterKitAKill(g, source)
  itemKitKill(g, e, source)
  const big = e.boss || e.shiny
  burst(g, e.x, e.y - e.radius, { colors: ['#ffffff', '#f8f8c8', '#c8d8f8'], count: big ? 60 : 8, speed: big ? 160 : 70, ttl: 0.45 })
  g.events.push({ kind: 'kill', boss: e.boss })
  // A defeated shiny is caught: it joins the player's Pokédex as their own.
  // Announced once per species per run; the shell skips ones the save already has.
  const dex = ENEMIES[e.kind].dex
  const fresh = e.shiny && !g.dexLog.shinies.has(dex)
  logDefeat(g.dexLog, dex, e.shiny)
  if (fresh) g.events.push({ kind: 'caught', enemy: e.kind })

  // Under tension a regular's faint gives a share of its loot (`tension.ts`); a boss's never shrinks.
  // Past the endless ceiling a foe pays as the ones it stands for (`weighSpawn`): their EXP, its rolls that many times as likely.
  const share = e.boss ? 1 : g.tension.share
  const odds = share * e.weight
  if (e.xp > 0) dropXp(g, e.x, e.y, e.xp * odds)
  if (e.weight > 1) g.player.record.folded += e.weight - 1
  dropCoins(g, e.x, e.y, coinDrops(g.rng, e, g.endless !== null))
  faintCandies(g, e, odds)
  faintPresents(g, e, odds)
  faintNuts(g, e)
  if (e.shiny) dropPickup(g, e.x + 6, e.y, 'pokeball')
  if (e.alpha) {
    alphaDown(g, e)
  } else if (e.boss) {
    // The run's first boss earns everyone an Esquecer charge (`banishOffer`); `countKill` counted this one already.
    if (g.tally.bossKills <= FORGET_BOSSES) for (const p of g.players) p.banishes++
    // A legendary's defeat counts toward capturing it (the save's side, `legendBeaten`).
    const def: EnemyDef = ENEMIES[e.kind]
    if (def.legendary) {
      countLegend(g.tally, e.kind, e.shiny)
      g.events.push({ kind: 'legendBeaten', legend: e.kind, shiny: e.shiny })
    }
    nightBossDown(g, e)
    winterBossDown(g, e)
    // The loot lands where a player can walk to it, not over the water or the hole the boss flew over (`lootSpot`).
    const at = lootSpot(g, e.x, e.y)
    // A choice of two Tera Shards for each player (`tera.ts`); a raid pays its own type's (`teraRaid.ts`).
    if (!isRaidBoss(g, e)) dropBossShards(g, at.x, at.y, e.types[0] ?? 'normal')
    // Co-op: a Poké Ball, the TM and an evolution item for each player (`dropForEach`); the egg is everyone's.
    dropForEach(g, () => dropPickup(g, at.x, at.y, 'pokeball'))
    awardEgg(g, bossEggSource(e.kind), at.x, at.y)
    dropForEach(g, () => dropBossTm(g, e, at.x, at.y))
    dropForEach(g, () => dropEvoItem(g, at.x + 10, at.y + 2))
    if (g.bossId === e.id) g.bossId = null
    setScreenShake(g, 6, e)
    // A wave legendary's capture plays where it fell; Mewtwo's victory waits for it.
    const captured = legendFell(g, e)
    // A faint earlier in the tick stands: the run is over, not won.
    if (e.kind === 'mewtwo' && g.phase !== 'gameover') {
      if (captured && g.legendScene) g.legendScene.then = 'victory'
      else winRun(g)
    }
  } else if (chance(g.rng, ENEMY_BERRY_CHANCE * odds)) {
    dropPickup(g, e.x + 6, e.y, 'berry')
  } else {
    enemyDrop(g, e, odds)
  }
}

/** The most of a hit armor takes off: past it, more armor stops paying, so late hits never shrink to 1. */
export const ARMOR_CAP = 0.5

/** A `raw` hit on the player after `armor`: each point takes 1 off (a negative one adds 1), up to `ARMOR_CAP` of the hit. At least 1. */
export const armored = (raw: number, armor: number) => Math.max(1, dm.round(raw - Math.min(armor, raw * ARMOR_CAP)))

/**
 * Damages the player. `from` (a body that touched them) gets shoved back; hazards pass none.
 * `types` is the attack's typing for the weather (a body attacks with its own types), and
 * `hit` what kind of harm it is, for the abilities (`abilityTakes`): a body, a boss's strike, lava…
 * `by` names who dealt it for the end screen (`Player.hits`; a body names itself); it never changes the outcome.
 */
export const hurtPlayer = (
  g: Game,
  amount: number,
  from?: Enemy,
  types: readonly PokeType[] = from?.types ?? [],
  hit: HitKind = from ? 'body' : 'hazard',
  by: HarmBy | null = null,
) => {
  const p = g.player
  // The Dojo never hurts (`training.ts`); the training run does, down to its floor (`tutorialHp`).
  if (p.iframes > 0 || p.hidden || isRepelled(g) || g.phase !== 'playing' || (g.training !== null && g.training.tutorial === null)) return
  // Co-op: fainted, away, gone or mid-evolution players can't be hurt.
  if (g.coop !== null && !inPlay(p)) return
  if (p.guard) return guardHit(g, p.guard, from)
  if (seasonKitBlocks(g) || kitBBlocks(g)) return
  if (winterKitABlocks(g)) return
  if (from && blinded(g, from)) return
  const taken = abilityTakes(g, amount, types, hit, from)
  if (taken === null) return
  const mods = runMods(g)
  // Air Lock: the weather boosts no foe's hit.
  const weather = abilityImmune(g, 'weather') ? 1 : weatherPower(weatherHere(g), types)
  // Terastallized, the player defends as its Tera type (`teraGuard`).
  const dmg = armored(gaKitATaken(g, taken, types) * mods.enemyDamage * weather * teraGuard(g, types) * domainHarm(g, from !== undefined) * raidHarm(g, from !== undefined) * rushHarm(g) * p.stats.damageTaken, p.stats.armor)
  p.hp -= dmg
  if (g.training !== null) p.hp = tutorialHp(p.hp, p.stats.maxHp)
  p.record.taken += dmg
  p.record.hits++
  noteHit(p, by ?? (from ? harmBy(from) : NO_ONE), hit, dmg)
  p.iframes = mods.iframes
  noteHarm(g, dmg)
  p.hurt = 0.3
  shakeScreen(g, 3)
  floatText(g, p.x, p.y - 28, String(dmg), '#ff5040', true)
  burst(g, p.x, p.y - 10, { colors: ['#ff5040', '#ffffff'], count: 6, speed: 80, ttl: 0.3 })
  g.events.push({ kind: 'hurt' })
  abilityHurt(g)
  moveEvent(g, null, 'hurt')
  seasonKitHurt(g, dmg)
  kitBHurt(g)
  kitSCHurt(g)
  gaKitAHurt(g)
  kitHHurt(g, from)
  winterKitBHurt(g, from)
  itemKitHurt(g)
  // A small shove keeps the player from being body-blocked into a death spiral.
  if (from) {
    const away = dirTo(from.x, from.y, p.x, p.y)
    from.kx -= away.x * 60
    from.ky -= away.y * 60
  }

  if (p.hp > 0) return
  // Falling in a rift arena or a place isn't the end: the rift throws the player back out, a rescue brings them back
  // (in co-op once the last one standing falls; until then they faint).
  if (g.rift.arena && (g.coop === null || !teammateStanding(g))) return fallInArena(g)
  if (g.place.inside && (g.coop === null || !teammateStanding(g))) return fallInPlace(g)
  if (g.raid.arena && (g.coop === null || !teammateStanding(g))) return fallInRaid(g)
  // Sturdy holds before a Max Revive (the Bag's), which goes before a held Revive.
  if (!seasonKitHolds(g) && !gaKitAHolds(g) && !abilityHolds(g) && !tryMaxRevive(g) && !tryRevive(g)) {
    // Versus: knocked out until the respawn, by nobody (the wild, a boss's shot).
    if (p.versus) return knockOut(g, p, -1)
    if (g.coop !== null) return faint(g, from?.kind ?? null, hit)
    p.hp = 0
    g.phase = 'gameover'
    g.events.push({ kind: 'gameover', foe: from?.kind ?? null, hit })
  }
}

/** Co-op: someone besides the acting player still stands. */
const teammateStanding = (g: Game) => g.players.some((q) => q !== g.player && inPlay(q))

/**
 * Whether `from`'s contact hit misses: it stands in a hitbox with `blind`
 * (Sand Tomb) and the seeded roll says so. A puff of sand marks the miss and
 * a short i-frame keeps the same crowd from rolling again every tick.
 */
const blinded = (g: Game, from: Enemy) => {
  for (const a of g.attacks) {
    if (a.blind <= 0 || a.age < 0 || a.shape.kind !== 'circle') continue
    if (dm.sq(a.x - from.x) + dm.sq(a.y - (from.y - from.radius)) > dm.sq(a.shape.r + from.radius)) continue
    if (!chance(g.rng, a.blind)) return false
    const p = g.player
    p.iframes = Math.max(p.iframes, BLIND_IFRAMES)
    burst(g, (p.x + from.x) / 2, p.y - 8, { colors: ['#e8d098', '#c0a060', '#ffffff'], count: 6, speed: 50, ttl: 0.35, gravity: 40 })
    return true
  }
  return false
}

/** I-frames after a foe's blinded contact misses, so a crowd in the sand rolls once in a while, not every tick. */
const BLIND_IFRAMES = 0.4

/**
 * Heals the player by `amount`, cut or not by the difficulty, up to max HP.
 * Returns the HP actually restored. A fainted co-op player takes no heal: only
 * a teammate gets them back up (`coop.ts`). In the Arena the heal goes on
 * `credit`'s scoreboard (`VersusSeat.healed`): the healed player's own by
 * default, the Supporter's for its aura, nobody's for the map's (null).
 */
export const healPlayer = (g: Game, amount: number, credit: Player | null = g.player) => {
  const p = g.player
  if (g.coop !== null && p.hp <= 0) return 0
  const healed = Math.max(0, Math.min(amount * runMods(g).healing, p.stats.maxHp - p.hp))
  p.hp += healed
  if (credit?.versus) credit.versus.healed += healed
  return healed
}
