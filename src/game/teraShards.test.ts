import { describe, expect, it } from 'vitest'
import { TERA, type TeraType } from '../data/tera'
import { killEnemy } from './combat'
import { chooseOffer, createCoopGame, step, type CoopLoadout } from './game'
import { NO_RANKS } from './meta'
import { setPhase } from './players'
import { recordEvent, recordStep, resimulate, startGame, startRecording, TICK, type ReplayStart } from './replay'
import { stateHash } from './snapshot'
import { spawnWaveBoss } from './spawner'
import { dropBossShards, dropShard, onShard } from './tera'
import type { Game, Pickup, Player } from './types'
import type { Vec } from '../engine/math'

const START: ReplayStart = { seed: 11, starter: 'charmander', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }
const STILL: Vec = { x: 0, y: 0 }

type Shard = Extract<Pickup, { kind: 'teraShard' }>

/** Picks the first card of every screen that waits on one (the opening draft, a boss's Poké Ball or TM), until the run plays on. */
const settle = (g: Game) => {
  for (let i = 0; i < 20 && g.phase !== 'playing'; i++) chooseOffer(g, g.player.offers[0]!)
}

/** A Charmander run past its draft, its Tera type `type` (Stellar: the case that hurts most to lose), nothing around it. */
const run = (type: TeraType | null = 'stellar') => {
  const g = startGame(START)
  settle(g)
  g.enemies.length = 0
  g.player.tera.type = type
  return g
}

const shards = (g: Game) => g.pickups.filter((k): k is Shard => k.kind === 'teraShard')

/** Steps `seconds` with the stick at `move`, settling any screen a pickup opens on the way. */
const walk = (g: Game, move: Vec, seconds: number, extra: { lunge?: boolean } = {}) => {
  for (let n = Math.round(seconds / TICK); n > 0; n--) {
    settle(g)
    step(g, { move, special: false, ...extra }, TICK)
    extra = {}
  }
  settle(g)
}

/** Stands the player still on `k` (its reach's middle, as every pickup's: 6 px over the feet). */
const standOn = (p: Player, k: Pick<Pickup, 'x' | 'y'>) => Object.assign(p, { x: k.x, y: k.y + 6, vx: 0, vy: 0 })

/** A wave boss knocked out at (x, y), as a hit would: its loot falls there. */
const beatBoss = (g: Game, x: number, y: number) => {
  const boss = spawnWaveBoss(g, 'onix', g.time)
  Object.assign(boss, { x, y })
  killEnemy(g, boss)
}

describe('Tera Shards', () => {
  it("don't change the Tera type when the boss falls at the player's feet, however long they stay", () => {
    const g = run()
    const p = g.player
    // A boss beaten up close: one of its shards lands right under the player.
    beatBoss(g, p.x - TERA.shardGap / 2, p.y - 18)
    const under = shards(g).find((k) => onShard(p, k))
    expect(under).toBeDefined()
    walk(g, STILL, 5)
    expect(p.tera.type).toBe('stellar')
    expect(shards(g)).toHaveLength(2)
    expect(under!.armed).toBe(false)
  })

  it('take the shard after stepping off it and standing on it again for a moment, its choice crumbling', () => {
    const g = run()
    const p = g.player
    beatBoss(g, p.x - TERA.shardGap / 2, p.y - 18)
    const under = shards(g).find((k) => onShard(p, k))!
    const at = { x: p.x, y: p.y }
    walk(g, { x: 0, y: 1 }, 0.6)
    expect(under.armed).toBe(true)
    Object.assign(p, at)
    walk(g, STILL, TERA.hold * 0.75)
    expect(p.tera.type).toBe('stellar')
    expect(under.hold).toBeGreaterThan(0)
    walk(g, STILL, TERA.hold * 0.5)
    expect(p.tera.type).toBe(under.tera)
    expect(shards(g)).toHaveLength(0)
  })

  it('never change the type for a walk or a dash over them', () => {
    const g = run()
    const p = g.player
    dropShard(g, p.x + 30, p.y - 6, 'water', 1)
    dropShard(g, p.x + 64, p.y - 6, 'fire', 1)
    walk(g, STILL, 0.1)
    expect(shards(g).every((k) => k.armed)).toBe(true)
    // Walking straight across both, at the Pokémon's own pace.
    walk(g, { x: 1, y: 0 }, 2)
    expect(p.x).toBeGreaterThan(shards(g)[1]!.x + 20)
    // And a knockback or a dash: the body across them in a few frames.
    p.x = shards(g)[0]!.x - 30
    for (let i = 0; i < 12; i++) {
      p.x += 10
      walk(g, STILL, TICK)
    }
    expect(p.tera.type).toBe('stellar')
    expect(shards(g)).toHaveLength(2)
    expect(shards(g).every((k) => k.hold === 0)).toBe(true)
  })

  it('stay on the ground through a U-turn that knocks the boss out and comes back over them', () => {
    const g = run()
    const p = g.player
    p.moves = [{ id: 'uTurn', level: 1, cooldown: 0 }]
    p.iframes = 999
    // The boss just ahead, a hit from down: the loot falls across the dash's way back.
    const boss = spawnWaveBoss(g, 'onix', g.time)
    Object.assign(boss, { x: p.x + 40, y: p.y - 18, hp: 1 })
    const from = { x: p.x, y: p.y }
    walk(g, STILL, TICK, { lunge: true })
    walk(g, STILL, 1)
    expect(boss.hp).toBeLessThanOrEqual(0)
    expect(Math.hypot(p.x - from.x, p.y - from.y)).toBeLessThan(4)
    expect(shards(g)).toHaveLength(2)
    expect(p.tera.type).toBe('stellar')
  })

  it('count only the nearest of two under the player', () => {
    const g = run()
    const p = g.player
    dropShard(g, p.x - 3, p.y - 6, 'water', 1)
    dropShard(g, p.x + 6, p.y - 6, 'fire', 1)
    // Both armed (dropped away from the player), then the player steps between them, nearer the water one.
    const at = { x: p.x, y: p.y }
    p.x += 200
    walk(g, STILL, TICK)
    Object.assign(p, at)
    expect(shards(g).every((k) => onShard(p, k))).toBe(true)
    walk(g, STILL, TERA.hold * 0.5)
    expect(shards(g).map((k) => k.hold > 0)).toEqual([true, false])
    walk(g, STILL, TERA.hold)
    expect(p.tera.type).toBe('water')
    expect(shards(g)).toHaveLength(0)
  })

  it("take one of the player's own Tera type on touch, keeping it (and crumble the other)", () => {
    const g = run('rock')
    const p = g.player
    dropShard(g, p.x + 60, p.y - 6, 'rock', 1)
    dropShard(g, p.x + 94, p.y - 6, 'fire', 1)
    walk(g, STILL, TICK)
    standOn(p, shards(g)[0]!)
    walk(g, STILL, TICK)
    expect(p.tera.type).toBe('rock')
    expect(shards(g)).toHaveLength(0)
  })

  it('give the first Tera type of a run the same moment of standing', () => {
    const g = run(null)
    const p = g.player
    dropShard(g, p.x + 60, p.y - 6, 'grass', 1)
    walk(g, STILL, TICK)
    standOn(p, shards(g)[0]!)
    walk(g, STILL, TERA.hold * 0.5)
    expect(p.tera.type).toBeNull()
    walk(g, STILL, TERA.hold * 0.6)
    expect(p.tera.type).toBe('grass')
  })

  it("leave Terapagos's Stellar as it is", () => {
    const g = run()
    g.player.legend = { id: 'terapagos', awakened: 0 } as Player['legend']
    // No choice for it after a boss…
    dropBossShards(g, g.player.x + 80, g.player.y, 'rock')
    expect(shards(g)).toHaveLength(0)
    // …and a raid's shard (any type) is taken on touch, changing nothing.
    dropShard(g, g.player.x + 60, g.player.y - 6, 'ice', 1)
    walk(g, STILL, TICK)
    standOn(g.player, shards(g)[0]!)
    walk(g, STILL, TICK)
    expect(shards(g)).toHaveLength(0)
    expect(g.player.tera.type).toBe('stellar')
  })
})

describe('Tera Shards under a pick screen', () => {
  /** The stick unread this long after a screen closes: the hand going from the card back to the keys. */
  const REACT = 0.6

  /** Walks onto a shard until its ring is `share` full, then opens a level-up there, as the EXP of a candy on the way would. */
  const crossing = (share: number) => {
    const g = run()
    const p = g.player
    p.iframes = 999
    dropShard(g, p.x + 30, p.y - 6, 'water', 1)
    const shard = shards(g)[0]!
    for (let i = 0; i < 300 && shard.hold < TERA.hold * share; i++) step(g, { move: { x: 1, y: 0 }, special: false }, TICK)
    expect(onShard(p, shard)).toBe(true)
    p.pendingLevelUps = 1
    step(g, { move: { x: 1, y: 0 }, special: false }, TICK)
    expect(g.phase).toBe('levelup')
    return { g, p, shard }
  }

  it("don't count the time it's open, nor what was walked before it: passing by keeps the type", () => {
    // Opened as the player steps on it, and halfway over it.
    for (const share of [0.05, 0.3]) {
      const { g, p } = crossing(share)
      for (let i = 0; i < 300; i++) step(g, { move: STILL, special: false }, TICK)
      expect(p.tera.type).toBe('stellar')
      walk(g, STILL, REACT)
      walk(g, { x: 1, y: 0 }, 1)
      expect(p.tera.type).toBe('stellar')
      expect(shards(g)).toHaveLength(1)
      expect(shards(g)[0]!.hold).toBe(0)
    }
  })

  it('still take the shard when the player stays on it once the screen closes', () => {
    const { g, p } = crossing(0.3)
    walk(g, STILL, TERA.settle + TERA.hold + 0.1)
    expect(p.tera.type).toBe('water')
    expect(shards(g)).toHaveLength(0)
  })

  it('are not taken on the tick a pickup opens a screen', () => {
    const g = run()
    const p = g.player
    dropShard(g, p.x + 60, p.y - 6, 'water', 1)
    walk(g, STILL, TICK)
    const shard = shards(g)[0]!
    standOn(p, shard)
    // One tick short of taken, with a TM landing on the player.
    shard.hold = TERA.hold - TICK / 2
    g.pickups.unshift({ id: g.nextId++, x: p.x, y: p.y - 6, vx: 0, vy: 0, attracted: true, age: 1, kind: 'tm', move: 'iceBeam', source: 'boss' })
    step(g, { move: STILL, special: false }, TICK)
    expect(g.phase).toBe('tm')
    expect(p.tera.type).toBe('stellar')
  })
})

describe('Tera Shards in co-op', () => {
  const TEAM: CoopLoadout[] = [
    { starter: 'charmander', ranks: NO_RANKS, shiny: false, name: 'Ash' },
    { starter: 'squirtle', ranks: NO_RANKS, shiny: false, name: 'Misty' },
  ]

  /** Steps the team `seconds`, everyone standing still. */
  const wait = (g: Game, seconds: number) => {
    for (let n = Math.round(seconds / TICK); n > 0; n--) step(g, { move: STILL, special: false }, TICK)
  }

  it("arm and fill for each player on their own: nobody else's feet, nobody else's shards", () => {
    const g = createCoopGame(42, TEAM, { draft: false })
    g.enemies.length = 0
    const [a, b] = g.players as [Player, Player]
    a.tera.type = 'stellar'
    b.tera.type = 'water'
    Object.assign(b, { x: a.x + 200, y: a.y })
    // The boss falls at Ash's feet: each player gets a pair there.
    beatBoss(g, a.x - TERA.shardGap / 2, a.y - 18)
    // Only the shards: the boss's Poké Ball and TM would open their screens and hold the team.
    g.pickups = shards(g)
    const mine = shards(g).filter((k) => k.owner === a.slot)
    const theirs = shards(g).filter((k) => k.owner === b.slot)
    expect([mine.length, theirs.length]).toEqual([2, 2])
    wait(g, 2)
    // Ash stands on one of each pair: theirs isn't Ash's, and Ash's own waits for Ash to step off.
    expect(a.tera.type).toBe('stellar')
    expect(mine.find((k) => onShard(a, k))!.armed).toBe(false)
    expect(theirs.every((k) => k.armed)).toBe(true)
    // Misty walks over to her own and stands on it.
    const want = theirs.find((k) => k.tera !== 'water')!
    standOn(b, want)
    wait(g, TERA.hold + 0.1)
    expect(b.tera.type).toBe(want.tera)
    expect(shards(g).filter((k) => k.owner === b.slot)).toHaveLength(0)
    expect(shards(g).filter((k) => k.owner === a.slot)).toHaveLength(2)
    expect(a.tera.type).toBe('stellar')
  })

  it("start over after a screen, the team's (a level-up) or the player's own (a TM), which the world plays on around", () => {
    for (const phase of ['levelup', 'tm'] as const) {
      const g = createCoopGame(42, TEAM, { draft: false })
      g.enemies.length = 0
      const [a, b] = g.players as [Player, Player]
      a.tera.type = 'stellar'
      Object.assign(b, { x: a.x + 200, y: a.y })
      dropShard(g, a.x + 60, a.y - 6, 'water', 1)
      const shard = shards(g)[0]!
      shard.owner = a.slot
      wait(g, TICK)
      standOn(a, shard)
      wait(g, TERA.hold * 0.8)
      expect(shard.hold).toBeGreaterThan(0)
      setPhase(g, phase, a)
      expect(g.phase).toBe(phase === 'levelup' ? 'levelup' : 'playing')
      wait(g, 0.05)
      setPhase(g, 'playing', a)
      // The key pressed again only now: still the type they had.
      wait(g, TERA.hold)
      expect(a.tera.type).toBe('stellar')
      wait(g, TERA.settle + 0.1)
      expect(a.tera.type).toBe('water')
    }
  })
})

describe('Tera Shards in a replay', () => {
  it('re-simulate to the same choice and the same state', () => {
    /** A boss beaten at the player's feet, then a step off and back onto the far shard, recorded as the shell would. */
    const stage = (g: Game) => {
      settle(g)
      g.enemies.length = 0
      g.player.tera.type = 'stellar'
      beatBoss(g, g.player.x - TERA.shardGap / 2, g.player.y - 18)
    }
    const g = startGame(START)
    stage(g)
    const rec = startRecording(START)
    const view = { ...START.view }
    const play = (move: Vec, seconds: number) => {
      for (let n = Math.round(seconds / TICK); n > 0; n--) {
        while (g.phase !== 'playing') {
          recordEvent(rec, ['offer', 0])
          chooseOffer(g, g.player.offers[0]!)
        }
        step(g, { move: recordStep(rec, view, move), special: false }, TICK)
        g.events.length = 0
      }
    }
    play(STILL, 2)
    play({ x: 0, y: 1 }, 0.5)
    play({ x: 0, y: -1 }, 0.5)
    play(STILL, 2)
    const changed = g.player.tera.type
    expect(changed).not.toBe('stellar')
    const again = startGame(START)
    stage(again)
    resimulate(rec.replay, again)
    expect(again.player.tera.type).toBe(changed)
    expect(stateHash(again)).toBe(stateHash(g))
  })
})
