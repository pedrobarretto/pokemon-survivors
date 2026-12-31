import { describe, expect, it } from 'vitest'
import { createRunner, advance, onFrame } from '../coop/runner'
import type { Entry, RunStart } from '../net/protocol'
import { createRng } from '../engine/rng'
import { spawnEnemy } from './enemies'
import { chooseOffer, createGame, step } from './game'
import { offerPool, type Loadout } from './leveling'
import { stepTick } from './lockstep'
import { spawnMapEvent } from './mapEvents'
import { NO_RANKS } from './meta'
import { MOVES, moveStats, type MoveId } from './moves'
import { moveCode, parseReplay, recordEvent, recordStep, resimulate, startGame, startRecording, TICK, type ReplayStart } from './replay'
import { stateHash } from './snapshot'
import { forgetChoice, needsForget, tutorPool } from './tmRules'
import { moveBlock, setMove, startTraining } from './training'
import type { Game, OwnedMove } from './types'
import { createVersusGame } from './versus'

/** WAV-41: Flame Charge waits for the lunge button, as U-turn does, on the same input. */
const VIEW = { w: 480, h: 270 }
const STILL = { x: 0, y: 0 }

const owned = (id: MoveId): OwnedMove => ({ id, level: 1, cooldown: 0, path: 0 })

/** Tepig with `moves`, the horde held off and a crowd `dx` px east of it (none at 0). */
const staged = (moves: readonly MoveId[] = ['flameCharge'], dx = 100) => {
  const g = createGame('tepig', VIEW, 41)
  g.phase = 'playing'
  g.player.offers = []
  g.player.moves = moves.map(owned)
  g.nextEvent = Infinity
  g.spawnBudget = -1e9
  g.enemies.length = 0
  if (dx > 0) crowd(g, dx)
  return g
}

const crowd = (g: Game, dx: number) => {
  for (let i = 0; i < 6; i++) spawnEnemy(g, 'snorlax', g.player.x + dx + (i % 2) * 8, g.player.y + (i - 2.5) * 6)
}

/** Steps `seconds` standing still, the button down on the ticks `press` picks; counts the leaps. */
const play = (g: Game, seconds: number, press: (tick: number) => boolean = () => false) => {
  let leaps = 0
  for (let t = 0; t < Math.round(seconds / TICK); t++) {
    // The crowd never wears the player down: only the button is under test.
    g.player.hp = g.player.stats.maxHp
    const before = g.player.moves.map((m) => m.cooldown)
    step(g, { move: STILL, special: false, lunge: press(t) }, TICK)
    if (g.player.moves.some((m, i) => m.id === 'flameCharge' && m.cooldown > before[i]!)) leaps++
  }
  expect(g.phase).toBe('playing')
  return leaps
}

const spot = (g: Game) => ({ x: g.player.x, y: g.player.y })

describe('Flame Charge on the lunge button', () => {
  it('never leaps on its own, however long it has been ready', () => {
    const g = staged()
    const from = spot(g)
    expect(play(g, 12)).toBe(0)
    expect(spot(g)).toEqual(from)
    expect(g.player.moves[0]!.cooldown).toBe(0)
  })

  it('leaps onto the crowd on a press', () => {
    const g = staged()
    const from = spot(g)
    expect(play(g, 0.6, (t) => t === 0)).toBe(1)
    expect(g.player.x - from.x).toBeGreaterThan(80)
    expect(g.player.damageByMove.flameCharge).toBeGreaterThan(0)
  })

  it('ignores a press while it recharges, and keeps none for later', () => {
    const g = staged()
    const { cooldown } = moveStats('flameCharge', 1, g.player.stats, 0)
    expect(MOVES.flameCharge.base.cooldown).toBe(3.4)
    expect(play(g, cooldown - 0.1, () => true)).toBe(1)
    // Released before it was ready: nothing waits in line.
    expect(play(g, 1)).toBe(0)
    expect(play(g, 0.1, (t) => t === 0)).toBe(1)
  })

  it('hops a little ahead with no crowd in reach, so the button always answers', () => {
    const g = staged(['flameCharge'], 0)
    g.player.facing = { x: 0, y: 1 }
    const from = spot(g)
    expect(play(g, 0.6, (t) => t === 0)).toBe(1)
    expect(g.player.x).toBeCloseTo(from.x, 5)
    expect(g.player.y - from.y).toBeGreaterThan(20)
    expect(g.player.y - from.y).toBeLessThan(45)
  })

  it('leaves the player standing in a defense’s ring until they press', () => {
    const g = staged(['flameCharge'], 0)
    const ev = spawnMapEvent(g, 'defense', g.player.x, g.player.y)
    expect(play(g, 0.5)).toBe(0)
    crowd(g, 110)
    const from = spot(g)
    expect(play(g, 6)).toBe(0)
    expect(Math.hypot(g.player.x - from.x, g.player.y - from.y)).toBeLessThan(1)
    expect(ev.state).toMatchObject({ inside: true, started: true })
    g.enemies.length = 0
    crowd(g, 110)
    expect(play(g, 0.6, (t) => t === 0)).toBe(1)
    expect(Math.hypot(g.player.x - from.x, g.player.y - from.y)).toBeGreaterThan(60)
  })

  it('stays the Arena’s basic attack there, cast on its own', () => {
    const g = createVersusGame(11, [{ starter: 'tepig', name: 'me' }])
    const me = g.players[0]!
    const rival = g.players.find((p) => p.versus!.team === 1)!
    for (const p of g.players) if (p !== me && p !== rival) p.gone = true
    rival.versus!.bot = false
    me.x = rival.x - 60
    me.y = rival.y
    me.phase = 'playing'
    me.offers = []
    me.pendingLevelUps = 0
    expect(me.moves[0]!.id).toBe('flameCharge')
    let cast = false
    for (let t = 0; t < 5 / TICK && !cast; t++) {
      const before = me.moves[0]!.cooldown
      stepTick(g, [])
      cast = me.moves[0]!.cooldown > before
    }
    expect(cast).toBe(true)
  })
})

describe('Flame Charge beside U-turn', () => {
  const build = (id: MoveId): Loadout => ({ starter: 'tepig', stage: 2, moves: [owned(id)], items: [] })
  const news = (id: MoveId) => offerPool(build(id)).flatMap(([o]) => (o.kind === 'move' && o.level === 1 ? [o.id] : []))

  it('is never held with another manual move: one button, one move', () => {
    // Tepig learns Self-Destruct, manual too: not while it holds Flame Charge, and the other way round.
    expect(news('flameCharge')).not.toContain('selfDestruct')
    expect(news('ember')).toEqual(expect.arrayContaining(['flameCharge', 'selfDestruct']))
    expect(news('selfDestruct')).not.toContain('flameCharge')
  })

  it('makes a U-turn TM ask to swap it, and only it', () => {
    const moves = [owned('flameCharge'), owned('ember')]
    expect(needsForget(moves, 'uTurn')).toBe(true)
    expect(needsForget([owned('uTurn')], 'flameCharge')).toBe(true)
    expect(forgetChoice(moves, { kind: 'tm', id: 'uTurn', level: 1, source: 'boss', price: 0 }).map((o) => (o.kind === 'forget' ? o.id : o.kind))).toEqual(['flameCharge', 'pass'])
    const tutor = (id: MoveId) => tutorPool({ starter: 'treecko', branch: null, types: ['grass'], moves: [owned(id)] })
    expect(tutor('leafBlade')).toContain('uTurn')
    expect(tutor('flameCharge')).not.toContain('uTurn')
  })

  it('is refused by the Dojo beside U-turn', () => {
    const g = createGame('tepig', VIEW, 7)
    startTraining(g, 'wobbuffet', 1)
    g.player.moves = [owned('uTurn')]
    expect(moveBlock(g, 'flameCharge')).toBe('manual')
    expect(setMove(g, 'flameCharge', 1)).toBe(false)
  })

  it('fires on the very press U-turn does, which stays as it was', () => {
    for (const id of ['uTurn', 'flameCharge'] as const) {
      const g = staged([id], 60)
      for (let t = 0; t < 60; t++) step(g, { move: STILL, special: false }, TICK)
      expect([id, g.player.moves[0]!.cooldown]).toEqual([id, 0])
      step(g, { move: STILL, special: false, lunge: true }, TICK)
      expect(g.player.moves[0]!.cooldown).toBeGreaterThan(0)
    }
  })
})

describe('the press travels with the inputs', () => {
  const START: ReplayStart = { seed: 41, starter: 'tepig', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: VIEW }

  it('re-simulates a run from its replay to the same bits, and to another end without the presses', () => {
    const g = startGame(START, { ...VIEW })
    const rec = startRecording(START)
    const bot = createRng(5)
    let angle = 0
    let leaps = 0
    while (g.time < 60 && g.phase !== 'gameover') {
      if (g.player.offers.length > 0 && g.phase !== 'playing') {
        const i = Math.floor(bot() * g.player.offers.length)
        recordEvent(rec, ['offer', i])
        chooseOffer(g, g.player.offers[i]!)
        continue
      }
      angle += (bot() - 0.5) * 0.2
      const lunge = rec.tick % 90 === 45
      if (lunge) recordEvent(rec, ['lunge'])
      const before = g.player.moves[0]?.cooldown ?? 0
      step(g, { move: recordStep(rec, VIEW, { x: Math.cos(angle), y: Math.sin(angle) }), special: false, lunge }, TICK)
      // As the shell and the re-simulation drain them.
      g.events.length = 0
      if ((g.player.moves[0]?.cooldown ?? 0) > before) leaps++
    }
    expect(leaps).toBeGreaterThan(5)
    const replay = parseReplay(JSON.parse(JSON.stringify(rec.replay)))!
    const end = startGame(replay.start)
    const again = resimulate(replay, end)
    expect(again).toMatchObject({ time: g.time, kills: g.kills, level: g.player.level, phase: g.phase, stuck: false })
    expect(stateHash(end)).toBe(stateHash(g))
    const mute = resimulate({ ...replay, events: replay.events.filter((e) => e[1] !== 'lunge') })
    expect({ kills: mute.kills, level: mute.level, time: mute.time }).not.toEqual({ kills: g.kills, level: g.player.level, time: g.time })
  }, 30_000)

  it('lands two co-op clients on the same state, each player’s press moving only their own Pokémon', () => {
    const start: RunStart = {
      id: 1,
      seed: 4141,
      build: 'test',
      settings: { difficulty: 'normal' },
      players: [
        { seat: 0, name: 'Ana', account: false, loadout: { starter: 'tepig', ranks: { ...NO_RANKS }, shiny: false } },
        { seat: 1, name: 'Bia', account: false, loadout: { starter: 'tepig', ranks: { ...NO_RANKS }, shiny: false } },
      ],
    }
    let now = 0
    const deps = { send: () => {}, now: () => now }
    const clients = [createRunner(start, 'ROOMS', 0), createRunner(start, 'ROOMS', 1)]
    const ticks = 1800
    const lead = clients[0]!.game
    const leaps = [0, 0]
    const cooldowns = () => lead.players.map((p) => p.moves.find((m) => m.id === 'flameCharge')?.cooldown ?? 0)
    for (let t = 0; t < ticks; t++) {
      const entries: Entry[] = []
      // The draft's screens: both take the first card.
      if (t === 60) for (const p of lead.players) entries.push([p.slot, 'pick', p.phase, p.round, 0] )
      if (t % 40 === 0) entries.push([0, 'move', moveCode({ x: Math.cos(t / 90), y: Math.sin(t / 90) }), 0])
      // Only seat 0 presses.
      if (t % 60 === 30) entries.push([0, 'lunge', 0] )
      for (const r of clients) onFrame(r, { t: 'frame', from: t, to: t + 1, ticks: entries.length > 0 ? [[t, entries]] : [] }, now, () => {})
      now += 1000 / 60
      const before = cooldowns()
      for (const r of clients) advance(r, 1 / 60, deps)
      cooldowns().forEach((c, i) => c > before[i]! && leaps[i]!++)
    }
    for (const r of clients) while (r.next < ticks) advance(r, 1 / 60, deps)
    expect(leaps[0]).toBeGreaterThan(3)
    expect(leaps[1]).toBe(0)
    expect(stateHash(clients[1]!.game)).toBe(stateHash(lead))
  }, 30_000)
})
