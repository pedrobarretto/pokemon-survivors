import { retain } from '../engine/math'
import { range } from '../engine/rng'
import { circle, lane, type ArenaShape } from '../data/arenas'
import type { ArenaTransform } from '../data/domains'
import { CATHEDRAL, KYUREM_DOMAIN } from '../data/domains/kyurem'
import { onFloor } from './arenaFloor'
import { spawnHazard } from './bosses'
import type { DomainHooks } from './domainHooks'
import { arenaPoint, type DomainState } from './domain'
import { composePlan } from './domainRules'
import { burst, shakeScreen } from './effects'
import { spawnEnemy } from './enemies'
import { harmBy } from './harm'
import { anchorPlayer } from './players'
import type { RiftArena } from './rift'
import type { Enemy, Game } from './types'
import * as dm from '../engine/dmath'

/**
 * Kyurem's Ice Cathedral (`data/domains/kyurem.ts`), what its data can't say.
 *
 * Crossing: stalactites fall from the vault around the players, a big one on
 * their path now and then (the aisles' ice is the floor plan's own, `ice`).
 *
 * Battle: every lance of Glaciate leaves its strip frozen for a while (ice to
 * slide on, laid into the floor plan); in the second phase the glacier grows
 * in from the rim (the floor's circle shrinks) and four ice pillars hold it:
 * breaking one throws the walls back, and another grows in its place after a
 * while; in the last phase the walls burst, the blizzard comes down (drawn by
 * `render/kyurem.ts`: it only hides, no rule reads it) and each Freeze Shock
 * that lands cracks the floor open (a `crumble` transform, warned first).
 * Its state lives in `DomainState.memo`.
 */

const { fall: FALL, frost: FROST, walls: WALLS, pillars: PILLARS, cracks: CRACKS } = CATHEDRAL

const POSTS = PILLARS.posts.length
/** Numbers a frozen strip takes in `memo`: both ends (domain px), its half width, the `now` it thaws at and the lance that froze it (a hazard id). */
const STRIP = 7

/**
 * `memo` slots. Crossing: the stalactites fallen. Battle: the wall's radius
 * and what it still has to open, each post's pillar (its enemy id + 1, 0 none) and the `now` the next
 * one grows there, the crack sets opened and whether a Freeze Shock was
 * charging last tick, what the floor was last laid with (the wall, the strips'
 * version, the transforms landed), the strips' version and count, then the
 * strips themselves.
 */
const FALLEN = 0
const WALL = 1
const OPENING = 2
const PILLAR = 3
const GROWS = PILLAR + POSTS
const CRACKED = GROWS + POSTS
const CHARGING = CRACKED + 1
const LAID_WALL = CHARGING + 1
const LAID_STRIPS = LAID_WALL + 1
const LAID_LANDED = LAID_STRIPS + 1
const VERSION = LAID_LANDED + 1
const STRIPS = VERSION + 1
const FIRST_STRIP = STRIPS + 1
const SLOTS = FIRST_STRIP + FROST.max * STRIP

/** A pillar's HP sits this far above what breaks it, so nothing ever beats it: the hook takes it away once it took its share (`pillarShare`). */
const UNBROKEN = 1e7

/** Fills every `memo` slot (0, as unset reads), so the snapshots never meet a hole (`game/snapshot.ts`). */
const allSlots = (d: DomainState) => {
  while (d.memo.length < SLOTS) d.memo.push(0)
}

const slot = (d: DomainState, i: number) => d.memo[i] ?? 0

const ours = (d: DomainState) => d.legend === 'kyurem' && d.memo.length >= SLOTS

/* ---------------- Crossing ---------------- */

/** Stalactites: one every `every` s near a player (they take turns), every `bigEvery`-th a big one where that player is heading. */
const stalactites = (g: Game, d: DomainState, dt: number) => {
  if (d.age < FALL.first || Math.floor(d.age / FALL.every) === Math.floor((d.age - dt) / FALL.every)) return
  d.memo[FALLEN] = slot(d, FALLEN) + 1
  const p = anchorPlayer(g)
  const big = slot(d, FALLEN) % FALL.bigEvery === 0
  const arena = g.rift.arena
  let x = big ? p.x + p.vx * FALL.delay : p.x + range(g.rng, -84, 84)
  let y = big ? p.y + p.vy * FALL.delay : p.y + range(g.rng, -130, 36)
  // Over the nave's floor only: one that would fall into the dark comes down on the player instead.
  if (arena && !onFloor(arena.layout.floor, x - arena.x, y - arena.y)) {
    x = p.x
    y = p.y
  }
  const r = big ? FALL.bigRadius : FALL.radius
  spawnHazard(g, { kind: 'strike', visual: 'ice', x, y, r, damage: big ? FALL.bigDamage : FALL.damage, armAt: FALL.delay, disarmAt: FALL.delay + 0.15, ttl: FALL.delay + 0.45, by: harmBy('kyurem') })
}

/* ---------------- The floor ---------------- */

/** The frozen strips now, for the look: each as its two ends (world px), its half width and the seconds until it thaws. */
export const frozenStrips = (g: Game, arena: RiftArena, d: DomainState): { x1: number; y1: number; x2: number; y2: number; half: number; left: number }[] => {
  if (!ours(d)) return []
  const out = []
  for (let i = 0; i < slot(d, STRIPS); i++) {
    const at = FIRST_STRIP + i * STRIP
    out.push({ x1: arena.x + slot(d, at), y1: arena.y + slot(d, at + 1), x2: arena.x + slot(d, at + 2), y2: arena.y + slot(d, at + 3), half: slot(d, at + 4), left: slot(d, at + 5) - g.now })
  }
  return out
}

/** The wall's radius now (arena px around the choir's middle); the rim's own while no wall stands. */
export const wallRadius = (d: DomainState) => (ours(d) && d.act === 'battle' && d.phase === WALLS.phase && slot(d, WALL) > 0 ? slot(d, WALL) : WALLS.from)

/** The floor as the Cathedral has it now: the choir inside the walls, the transforms landed, and the frozen strips over it. */
const cathedralPlan = (d: DomainState) => {
  const plan = composePlan(KYUREM_DOMAIN, true, d.landed)
  const [ax, ay] = KYUREM_DOMAIN.arena.at
  const wall = wallRadius(d)
  const ice: ArenaShape[] = []
  for (let i = 0; i < slot(d, STRIPS); i++) {
    const at = FIRST_STRIP + i * STRIP
    ice.push(lane([slot(d, at), slot(d, at + 1)], [slot(d, at + 2), slot(d, at + 3)], slot(d, at + 4) * 2))
  }
  return { ...plan, floor: wall < WALLS.from ? [circle(ax, ay, wall)] : plan.floor, ...(ice.length > 0 ? { ice } : {}) }
}

/** Lays the floor again when the wall moved a px, a strip froze or thawed, or a transform landed (the battle's own tick lays it without ours). */
const layFloor = (arena: RiftArena, d: DomainState) => {
  const wall = dm.round(wallRadius(d))
  if (wall === slot(d, LAID_WALL) && slot(d, VERSION) === slot(d, LAID_STRIPS) && d.landed.length === slot(d, LAID_LANDED)) return
  d.memo[LAID_WALL] = wall
  d.memo[LAID_STRIPS] = slot(d, VERSION)
  d.memo[LAID_LANDED] = d.landed.length
  arena.layout = cathedralPlan(d)
}

/* ---------------- Glaciate's frost ---------------- */

/** Whether a hazard is one of Glaciate's lances: a beam of cold long enough to cross the choir, burning now. */
const isLance = (h: Game['hazards'][number]) => h.kind === 'beam' && h.visual === 'ice' && h.len >= FROST.minLength && h.spin === 0 && h.age >= h.armAt

/** Thaws the strips whose time is up, and freezes the strip of every lance that burns without one yet. */
const frost = (g: Game, arena: RiftArena, d: DomainState) => {
  let count = slot(d, STRIPS)
  let kept = 0
  for (let i = 0; i < count; i++) {
    const at = FIRST_STRIP + i * STRIP
    if (slot(d, at + 5) <= g.now) continue
    if (kept !== i) for (let k = 0; k < STRIP; k++) d.memo[FIRST_STRIP + kept * STRIP + k] = slot(d, at + k)
    kept++
  }
  let changed = kept !== count
  count = kept
  for (const h of g.hazards) {
    if (!isLance(h)) continue
    let known = false
    for (let i = 0; i < count && !known; i++) known = slot(d, FIRST_STRIP + i * STRIP + 6) === h.id
    if (known) continue
    // Full, the oldest strip thaws for the new one.
    if (count === FROST.max) {
      d.memo.copyWithin(FIRST_STRIP, FIRST_STRIP + STRIP, FIRST_STRIP + count * STRIP)
      count--
    }
    const at = FIRST_STRIP + count * STRIP
    d.memo[at] = h.x - arena.x
    d.memo[at + 1] = h.y - arena.y
    d.memo[at + 2] = h.x - arena.x + dm.cos(h.angle) * h.len
    d.memo[at + 3] = h.y - arena.y + dm.sin(h.angle) * h.len
    d.memo[at + 4] = h.r + FROST.widen
    d.memo[at + 5] = g.now + FROST.lasts
    d.memo[at + 6] = h.id
    count++
    changed = true
  }
  d.memo[STRIPS] = count
  if (changed) d.memo[VERSION] = slot(d, VERSION) + 1
}

/* ---------------- The closing walls and their pillars ---------------- */

const isPillar = (e: Enemy) => e.kind === PILLARS.id

/** How much of what breaks it a pillar has taken (0..1); the look cracks with it. */
export const pillarShare = (e: Enemy) => Math.min(1, (e.maxHp - e.hp) / Math.max(1, e.maxHp - UNBROKEN))

/** Post `i`'s spot in world px. */
export const postAt = (arena: RiftArena, d: DomainState, i: number) => arenaPoint(arena, d, PILLARS.posts[i]!)

/** The seconds until a pillar grows on each empty post (0 for one that stands, or with none on its way), for the look. */
export const pillarsGrowing = (g: Game, d: DomainState): number[] =>
  ours(d) && d.act === 'battle' && d.phase === WALLS.phase ? PILLARS.posts.map((_, i) => (slot(d, PILLAR + i) === 0 && slot(d, GROWS + i) > 0 ? Math.max(0, slot(d, GROWS + i) - g.now) : 0)) : PILLARS.posts.map(() => 0)

const ICE_BURST = ['#ffffff', '#d8f0ff', '#88c0e8', '#5c84b0'] as const

const growPillar = (g: Game, arena: RiftArena, d: DomainState, boss: Enemy, i: number) => {
  const at = postAt(arena, d, i)
  // As the Dojo's dummies: a flyby with no speed and no end stands still and is never wrapped around the player.
  const e = spawnEnemy(g, PILLARS.id, at.x, at.y, { kind: 'flyby', vx: 0, vy: 0, ttl: Infinity })
  e.speed = 0
  e.maxHp = e.hp = UNBROKEN + Math.max(1, dm.round(boss.maxHp * PILLARS.hp))
  e.radius = PILLARS.radius
  e.damage = 0
  e.xp = 0
  d.memo[PILLAR + i] = e.id + 1
  d.memo[GROWS + i] = 0
  burst(g, at.x, at.y - 10, { colors: ICE_BURST, count: 16, speed: 80, ttl: 0.45, gravity: 120 })
}

/** Takes every pillar away without a faint: nothing drops, nothing is counted. */
const clearPillars = (g: Game, d: DomainState, shatter: boolean) => {
  for (const e of g.enemies) {
    if (!isPillar(e)) continue
    if (shatter) burst(g, e.x, e.y - 12, { colors: ICE_BURST, count: 22, speed: 130, ttl: 0.5, gravity: 160 })
    e.dying = Infinity
  }
  retain(g.enemies, (e) => !isPillar(e))
  for (let i = 0; i < POSTS; i++) {
    d.memo[PILLAR + i] = 0
    d.memo[GROWS + i] = 0
  }
}

/** The walls close, the pillars stand their posts, and each one broken throws the walls back. */
const walls = (g: Game, arena: RiftArena, d: DomainState, boss: Enemy, dt: number) => {
  const shifting = (boss.fight?.shift ?? 0) > 0
  for (let i = 0; i < POSTS; i++) {
    const id = slot(d, PILLAR + i) - 1
    if (id < 0) {
      if (slot(d, GROWS + i) > 0 && g.now >= slot(d, GROWS + i) && !shifting) growPillar(g, arena, d, boss, i)
      continue
    }
    const e = g.enemies.find((k) => k.id === id)
    const at = postAt(arena, d, i)
    if (e && e.dying < 0 && e.hp > UNBROKEN) {
      // A pillar stands where it grew, whatever shoves or pulls it.
      e.x = at.x
      e.y = at.y
      e.kx = 0
      e.ky = 0
      continue
    }
    // Broken (or beaten some other way): it shatters, the walls open and another grows after a while.
    if (e) e.dying = Infinity
    d.memo[PILLAR + i] = 0
    d.memo[GROWS + i] = g.now + PILLARS.regrow
    d.memo[OPENING] = slot(d, OPENING) + WALLS.open
    burst(g, at.x, at.y - 12, { colors: ICE_BURST, count: 40, speed: 170, ttl: 0.6, size: 2, gravity: 200 })
    shakeScreen(g, 6, 'team')
    g.events.push({ kind: 'domainCue', enemy: 'kyurem', cue: 'pillar' }, { kind: 'quake' })
  }
  retain(g.enemies, (e) => !isPillar(e) || e.dying !== Infinity)
  if (shifting) return
  let wall = slot(d, WALL)
  const opening = slot(d, OPENING)
  if (opening > 0) {
    const step = Math.min(opening, (WALLS.open / WALLS.ease) * dt)
    wall = Math.min(WALLS.from, wall + step)
    d.memo[OPENING] = opening - step
  } else if (d.phaseAge >= WALLS.wait) wall = Math.max(WALLS.min, wall - WALLS.pace * dt)
  d.memo[WALL] = wall
}

/* ---------------- Freeze Shock's cracks ---------------- */

/** A fissure as a transform: the floor shows it for `warn` s (from the phase age it's scheduled at), then lets go of it. */
const crack = (spare: ArenaTransform['spare'], at: number): ArenaTransform => ({ kind: 'crumble', at, warn: CRACKS.warn, area: [], spare })

/** A Freeze Shock that just landed opens the next set of cracks. */
const cracks = (g: Game, d: DomainState, boss: Enemy) => {
  const charging = boss.fight?.blast ? 1 : 0
  const landed = slot(d, CHARGING) === 1 && charging === 0
  d.memo[CHARGING] = charging
  const next = slot(d, CRACKED)
  if (!landed || next >= CRACKS.sets.length || (boss.fight?.shift ?? 0) > 0) return
  d.memo[CRACKED] = next + 1
  for (const fissure of CRACKS.sets[next]!) d.pending.push({ def: crack(fissure, d.phaseAge), landed: false })
  shakeScreen(g, 9, 'team')
  g.events.push({ kind: 'domainCue', enemy: 'kyurem', cue: 'crack' }, { kind: 'quake' })
}

/** How many crack sets Freeze Shock has opened (for the look and the dev console). */
export const cracksOpen = (d: DomainState) => (ours(d) ? slot(d, CRACKED) : 0)

/* ---------------- Hooks ---------------- */

export const KYUREM_HOOKS: DomainHooks = {
  crossing: (g, d, dt) => {
    allSlots(d)
    stalactites(g, d, dt)
  },
  phase: (g, d, boss, phase) => {
    allSlots(d)
    const arena = g.rift.arena
    if (phase === WALLS.phase) {
      d.memo[WALL] = WALLS.from
      d.memo[OPENING] = 0
      // The pillars rise as the phase's opening ends.
      for (let i = 0; i < POSTS; i++) d.memo[GROWS + i] = g.now + (boss.fight?.shift ?? 0) + PILLARS.rise
    } else if (slot(d, WALL) > 0) {
      // The walls burst with their pillars as the blizzard comes down.
      d.memo[WALL] = 0
      d.memo[OPENING] = 0
      clearPillars(g, d, true)
      shakeScreen(g, 10, 'team')
      g.events.push({ kind: 'domainCue', enemy: 'kyurem', cue: 'wallsBreak' }, { kind: 'quake' })
    }
    d.memo[CHARGING] = 0
    if (arena) layFloor(arena, d)
  },
  battle: (g, d, boss, dt) => {
    const arena = g.rift.arena
    if (!arena) return
    allSlots(d)
    frost(g, arena, d)
    if (d.phase === WALLS.phase) walls(g, arena, d, boss, dt)
    if (d.phase === CRACKS.phase) cracks(g, d, boss)
    layFloor(arena, d)
  },
  // The cold lets go: the pillars and the frost go with it, and the aurora comes out over the capture (`render/kyurem.ts`).
  fallen: (g, d) => {
    allSlots(d)
    clearPillars(g, d, false)
    d.memo[WALL] = 0
    d.memo[STRIPS] = 0
    g.events.push({ kind: 'domainCue', enemy: 'kyurem', cue: 'thaw' })
    return false
  },
}
