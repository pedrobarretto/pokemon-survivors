import { describe, expect, it } from 'vitest'
import { ITEMS, type ItemId } from '../data/items'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { damageEnemy, hurtPlayer, killEnemy } from './combat'
import { spawnEnemy } from './enemies'
import { createCoopGame, createGame } from './game'
import { FAMILY_ITEMS, inFamily, ITEM_KIT, reactsTo } from './itemKitRules'
import { watchReactions } from './itemKitSystem'
import { runLearnset } from './learnsets'
import { applyOffer, offerPool, recomputeStats, type Loadout } from './leveling'
import { stepTick } from './lockstep'
import { NO_RANKS } from './meta'
import { MOVE_IDS, type MoveId } from './moves'
import { actAs } from './players'
import { TICK } from './replay'
import { restore, snapshot, stateHash } from './snapshot'
import { spawnAttack } from './spawn'
import type { Enemy, Game } from './types'

const START = { ranks: NO_RANKS, shiny: false } as const

const max = (id: ItemId) => ITEMS[id].levels.length

/** Puts items and moves on the acting player, no screen open and no foe around. */
const equip = (g: Game, items: ReadonlyArray<readonly [ItemId, number]>, moves: readonly MoveId[]) => {
  g.phase = 'playing'
  Object.assign(g.player, {
    phase: 'playing', offers: [], pendingLevelUps: 0,
    items: items.map(([id, level]) => ({ id, level })),
    moves: moves.map((id) => ({ id, level: 1, cooldown: 5, path: 0 })),
  })
  g.enemies.length = 0
  recomputeStats(g)
  return g
}

const solo = (items: ReadonlyArray<readonly [ItemId, number]>, moves: readonly MoveId[] = ['ember']) =>
  equip(createGame('charmander', { w: 480, h: 270 }, 7, NO_RANKS), items, moves)

/** A foe with `hp`, standing `dx` px from the player. */
const foe = (g: Game, dx: number, hp = 1000, boss = false): Enemy => {
  const e = spawnEnemy(g, 'rattata', g.player.x + dx, g.player.y)
  return Object.assign(e, { hp, maxHp: hp, boss })
}

/** A hit of `move` on `e`, as `collide` lands it. */
const strike = (g: Game, e: Enemy, move: MoveId, damage: number) =>
  damageEnemy(g, e, spawnAttack(g, { move, type: 'normal', visual: 'modBurst', x: e.x, y: e.y, shape: { kind: 'circle', r: 5 }, motion: { kind: 'static' }, damage, ttl: 0.1, mod: null }))

describe('the items moves react to', () => {
  it('pairs each of the four with one family of moves, and no move with two', () => {
    expect(FAMILY_ITEMS).toEqual(['scopeLens', 'rockyHelmet', 'razorFang', 'shellBell'])
    for (const move of MOVE_IDS) expect(FAMILY_ITEMS.filter((id) => inFamily(id, move)).length).toBeLessThanOrEqual(1)
    expect([reactsTo('leafBlade'), reactsTo('machPunch'), reactsTo('crunch'), reactsTo('hyperVoice'), reactsTo('ember')]).toEqual(['scopeLens', 'rockyHelmet', 'razorFang', 'shellBell', null])
  })

  it('offers one only to a Pokémon that learns or holds a move of its family, and never in the Arena', () => {
    const offered = (l: Partial<Loadout> & Pick<Loadout, 'starter'>) =>
      offerPool({ moves: [], items: [], ...l }).flatMap(([o]) => (o.kind === 'item' && FAMILY_ITEMS.some((id) => id === o.id) ? [o.id] : []))
    for (const starter of Object.keys(PLAYABLE) as PlayableId[]) {
      const line = runLearnset(starter, null)
      expect(offered({ starter }), starter).toEqual(FAMILY_ITEMS.filter((id) => line.some((move) => inFamily(id, move))))
      expect(offered({ starter, kit: true })).toEqual([])
    }
    const none = (Object.keys(PLAYABLE) as PlayableId[]).find((id) => offered({ starter: id }).length === 0)!
    // A TM of the family brings its item into the offers.
    expect(offered({ starter: none, moves: [{ id: 'drainPunch', level: 1, cooldown: 0 }] })).toEqual(['rockyHelmet'])
  })

  it('leaves a run without them as it was: no state and no draw of the rng', () => {
    const g = solo([['muscleBand', 5]], ['leafBlade', 'machPunch', 'crunch', 'hyperVoice'])
    const twin = solo([['muscleBand', 5]], ['leafBlade', 'machPunch', 'crunch', 'hyperVoice'])
    strike(g, foe(g, 40), 'leafBlade', 10)
    strike(twin, foe(twin, 40), 'ember', 10)
    expect(g.rng()).toBe(twin.rng())
    hurtPlayer(g, 5)
    watchReactions(g)
    expect(g.player.itemKit).toBeUndefined()
  })
})

describe('Scope Lens', () => {
  /** Hits a fresh foe over and over and splits the damage into plain and critical hits. */
  const hits = (g: Game, move: MoveId, times: number) => {
    const out: number[] = []
    for (let i = 0; i < times; i++) {
      g.enemies.length = 0
      const e = foe(g, 40, 1e6)
      strike(g, e, move, 100)
      out.push(1e6 - e.hp)
    }
    return out
  }

  it('lands critical hits for twice the damage at its odds', () => {
    const dealt = hits(solo([['scopeLens', 3]]), 'ember', 2000)
    const crits = dealt.filter((d) => d > 150)
    expect(crits.length / dealt.length).toBeCloseTo(0.18, 1)
    expect(Math.min(...crits)).toBeGreaterThanOrEqual(179)
    expect(Math.max(...dealt.filter((d) => d <= 150))).toBeLessThanOrEqual(111)
  })

  it('at its max, only a slicing critical cuts the foes beside it, and the cut never cuts on', () => {
    const cuts = (level: number, move: MoveId) => {
      const g = solo([['scopeLens', level]], [move])
      g.player.stats.critChance = 1
      const e = foe(g, 40)
      foe(g, 60)
      foe(g, 80)
      foe(g, 300)
      strike(g, e, move, 100)
      const made = g.attacks.filter((a) => a.visual === 'lensCut')
      for (const a of made) damageEnemy(g, g.enemies[1]!, a)
      return { made: made.length, after: g.attacks.filter((a) => a.visual === 'lensCut').length, damage: made[0]?.damage }
    }
    expect(cuts(3, 'leafBlade')).toEqual({ made: 2, after: 2, damage: 100 * ITEM_KIT.crit.cleave.share })
    expect(cuts(2, 'leafBlade').made).toBe(0)
    expect(cuts(3, 'ember').made).toBe(0)
  })
})

describe('Rocky Helmet', () => {
  it('strikes back everything in reach when hit, credited to the item, harder with each level', () => {
    const back = (level: number) => {
      const g = solo([['rockyHelmet', level]])
      const [near, far] = [foe(g, 30), foe(g, 200)]
      hurtPlayer(g, 5)
      expect(far.hp).toBe(1000)
      expect(near.kx).toBeGreaterThan(0)
      expect(g.player.damageByMove.item).toBe(1000 - near.hp)
      return 1000 - near.hp
    }
    expect(back(1)).toBeGreaterThan(0)
    expect(back(3)).toBeGreaterThan(back(1) * 2)
  })

  it('at its max, recharges the punches held, and rests before doing it again', () => {
    const g = solo([['rockyHelmet', 3]], ['machPunch', 'ember'])
    const cooldowns = () => g.player.moves.map((m) => m.cooldown)
    const blow = () => {
      g.player.iframes = 0
      hurtPlayer(g, 1)
    }
    blow()
    expect(cooldowns()).toEqual([0, 5])
    g.player.moves[0]!.cooldown = 5
    blow()
    expect(cooldowns()).toEqual([5, 5])
    g.now += ITEM_KIT.helmet.rest
    blow()
    expect(cooldowns()).toEqual([0, 5])
    const low = solo([['rockyHelmet', 2]], ['machPunch'])
    hurtPlayer(low, 1)
    expect(low.player.moves[0]!.cooldown).toBe(5)
  })
})

describe('Razor Fang', () => {
  it('finishes a regular foe left under its share of HP, never a boss', () => {
    const left = (level: number, hp: number, boss = false) => {
      const g = solo([['razorFang', level]])
      const e = foe(g, 40, 1000, boss)
      e.hp = hp
      strike(g, e, 'ember', 10)
      return e.dying >= 0
    }
    expect(left(3, 200)).toBe(true)
    expect(left(1, 200)).toBe(false)
    expect(left(3, 300)).toBe(false)
    expect(left(3, 200, true)).toBe(false)
  })

  it('at its max, a bite’s KO makes the regular foes beside it flinch', () => {
    const flinched = (level: number, move: MoveId) => {
      const g = solo([['razorFang', level]], [move])
      const e = foe(g, 40, 5)
      const [near, boss, far] = [foe(g, 60), foe(g, 60, 1000, true), foe(g, 300)]
      strike(g, e, move, 100)
      return [near, boss, far].map((f) => f.status.stun)
    }
    expect(flinched(3, 'crunch')).toEqual([ITEM_KIT.fang.stun, 0, 0])
    expect(flinched(2, 'crunch')).toEqual([0, 0, 0])
    expect(flinched(3, 'ember')).toEqual([0, 0, 0])
  })
})

describe('Shell Bell', () => {
  const knockOut = (g: Game, n: number) => {
    for (let i = 0; i < n; i++) killEnemy(g, foe(g, 200), 'ember')
  }

  it('tolls every so many KOs, heals its share and rests in between', () => {
    const g = solo([['shellBell', 3]])
    const p = g.player
    p.hp = 10
    knockOut(g, ITEM_KIT.bell.kos - 1)
    expect(p.hp).toBe(10)
    knockOut(g, 1)
    const healed = p.hp - 10
    expect(healed).toBeCloseTo(p.stats.maxHp * 0.03)
    knockOut(g, ITEM_KIT.bell.kos * 2)
    expect(p.hp - 10).toBe(healed)
    g.now += ITEM_KIT.bell.rest
    knockOut(g, 1)
    expect(p.hp - 10).toBeCloseTo(healed * 2)
    expect(g.events.filter((e) => e.kind === 'bellToll')).toHaveLength(2)
  })

  it('at its max, the sound moves held echo as it tolls', () => {
    const echoes = (level: number) => {
      const g = solo([['shellBell', level]], ['hyperVoice', 'ember'])
      knockOut(g, ITEM_KIT.bell.kos)
      return g.player.moves.map((m) => m.echo ?? 0)
    }
    expect(echoes(3)).toEqual([ITEM_KIT.bell.echo, 0])
    expect(echoes(2)).toEqual([0, 0])
  })
})

describe('a reaction coming on', () => {
  const told = (g: Game) => g.events.flatMap((e) => (e.kind === 'reaction' ? [e.item] : []))

  it('is told once, whichever of the item and the move came last', () => {
    const item = solo([['scopeLens', 2]], ['leafBlade'])
    watchReactions(item)
    expect(told(item)).toEqual([])
    applyOffer(item, { kind: 'item', id: 'scopeLens', level: 3 })
    watchReactions(item)
    watchReactions(item)
    expect(told(item)).toEqual(['scopeLens'])
    const move = solo([['razorFang', 3]], ['ember'])
    watchReactions(move)
    expect(told(move)).toEqual([])
    applyOffer(move, { kind: 'move', id: 'crunch', level: 1 })
    watchReactions(move)
    expect(told(move)).toEqual(['razorFang'])
    // Let go, it goes off, and holding it again tells again.
    move.player.items = []
    watchReactions(move)
    expect(move.player.itemKit?.lit).toEqual([])
  })
})

describe('in co-op', () => {
  const team = () =>
    createCoopGame(42, [{ ...START, starter: 'charmander', name: 'Ash' }, { ...START, starter: 'squirtle', name: 'Misty' }], { draft: false })

  it('each player plays their own items: a blow, a KO and a reaction are the one’s who took or made them', () => {
    const g = team()
    const [a, b] = [g.players[0]!, g.players[1]!]
    b.items = [{ id: 'rockyHelmet', level: 3 }, { id: 'shellBell', level: 3 }]
    b.moves = [{ id: 'machPunch', level: 1, cooldown: 5, path: 0 }]
    a.moves = [{ id: 'machPunch', level: 1, cooldown: 5, path: 0 }]
    const before = actAs(g, b)
    recomputeStats(g)
    actAs(g, a)
    hurtPlayer(g, 1)
    for (let i = 0; i < ITEM_KIT.bell.kos; i++) killEnemy(g, foe(g, 200), 'ember')
    expect([a.itemKit, a.moves[0]!.cooldown, b.itemKit]).toEqual([undefined, 5, undefined])
    actAs(g, b)
    hurtPlayer(g, 1)
    actAs(g, before)
    expect([a.moves[0]!.cooldown, b.moves[0]!.cooldown]).toEqual([5, 0])
  })

  it('stays in step through a snapshot with all four held and going', () => {
    const g = team()
    for (const p of g.players) {
      p.items = FAMILY_ITEMS.map((id) => ({ id, level: max(id) }))
      p.moves = (['leafBlade', 'machPunch', 'crunch', 'hyperVoice'] as const).map((id) => ({ id, level: 5, cooldown: 0.2, path: 0 }))
      const before = actAs(g, p)
      recomputeStats(g)
      actAs(g, before)
    }
    g.time = 240
    const play = (game: Game, seconds: number) => {
      for (let t = 0; t < Math.round(seconds / TICK); t++) stepTick(game, [])
    }
    play(g, 12)
    expect(g.players.some((p) => (p.itemKit?.kos ?? 0) > 0)).toBe(true)
    const copy = restore(snapshot(g))
    play(g, 6)
    play(copy, 6)
    expect(stateHash(copy)).toBe(stateHash(g))
  })
})
