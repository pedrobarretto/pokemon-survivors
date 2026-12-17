import { describe, expect, it } from 'vitest'
import { TM_SHELF } from '../data/shop'
import { neverEvolves } from '../data/evolutions'
import { caravanStock } from './caravan'
import { readyDuos } from './duoRules'
import { spawnEnemy } from './enemies'
import { chooseOffer, step } from './game'
import { NO_RANKS } from './meta'
import { maxMoveLevel, MOVES } from './moves'
import { parseReplay, startGame, TICK, type ReplayStart } from './replay'
import { ENERGY_BALL, SHOP_TM_MOVES_3, type ShopTmMove3Id } from './shopTmMoves3'
import { isExclusiveTm, NO_TMS, shelfOf, tmPrice, tmRotation } from './tmShelf'
import type { Game, OwnedMove } from './types'

const START: ReplayStart = { seed: 5, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

const NEW: readonly ShopTmMove3Id[] = ['shadowBall', 'energyBall', 'clearSmog']

/** A run past its first pick, holding only `move` (ready to cast) at `level`. */
const run = (move: OwnedMove['id'], level = 1): Game => {
  const g = startGame(START)
  chooseOffer(g, g.player.offers[0]!)
  g.player.moves = [{ id: move, level, cooldown: 0, path: 0 }]
  return g
}

const tick = (g: Game, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / TICK); i++) step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
}

const maxed = (id: OwnedMove['id']): OwnedMove => ({ id, level: maxMoveLevel(id), cooldown: 0, path: 0 })

describe('the Ghost, Grass and Poison shop TMs', () => {
  it('are one of each type the shelf lacked', () => {
    expect(NEW.map((id) => MOVES[id].type)).toEqual(['ghost', 'grass', 'poison'])
    expect(Object.keys(SHOP_TM_MOVES_3)).toEqual(NEW)
  })

  it('are always on the shelf at the exclusive TMs’ price, never in the rotation nor Meowth’s caravan', () => {
    for (const id of NEW) {
      expect(isExclusiveTm(id)).toBe(true)
      expect(tmPrice(id)).toBe(TM_SHELF.exclusive)
      expect(neverEvolves(id)).toBe(true)
      for (const day of ['2026-12-14', '2026-12-21', '2027-01-04'] as const) expect(shelfOf(NO_TMS, day)).toContain(id)
    }
    for (const day of ['2026-12-21', '2026-12-25'] as const) expect(tmRotation(day).some((id) => NEW.some((n) => n === String(id)))).toBe(false)
    for (let w = 40; w < 53; w++) expect(caravanStock(`2026-W${w}`).some((k) => NEW.some((n) => n === k))).toBe(false)
  })

  it('open the duos that needed luck: Nightmare, Grass Pledge and Water Pledge', () => {
    expect(readyDuos([maxed('shadowBall'), maxed('clearSmog')]).map((d) => d.to)).toEqual(['nightmare'])
    expect(readyDuos([maxed('energyBall'), maxed('waterGun')]).map((d) => d.to)).toEqual(['grassPledge'])
    expect(readyDuos([maxed('energyBall'), maxed('ember')]).map((d) => d.to)).toEqual(['firePledge'])
  })

  it('may be armed for a run (ranked replays parse them)', () => {
    const replay = { start: { ...START, tms: ['shadowBall', 'clearSmog'] }, moves: [], events: [] }
    expect(parseReplay(replay)?.start.tms).toEqual(['shadowBall', 'clearSmog'])
  })
})

describe('Energy Ball', () => {
  it('bursts on the first foe it hits, hurting the foes around it but not that one twice', () => {
    const g = run('energyBall')
    const p = g.player
    const first = spawnEnemy(g, 'rattata', p.x + 40, p.y)
    const near = spawnEnemy(g, 'rattata', p.x + 40, p.y - 14)
    first.hp = near.hp = 10_000
    let burst = g.attacks.find((a) => a.visual === 'energyBurst')
    for (let i = 0; i < 60 && !burst; i++) {
      tick(g, TICK)
      burst = g.attacks.find((a) => a.visual === 'energyBurst')
    }
    expect(burst).toBeDefined()
    tick(g, 0.1)
    expect(burst!.hits.get(first.id)).toBe(Infinity)
    expect(near.hp).toBeLessThan(10_000)
    expect(burst!.shape.kind === 'circle' && burst!.shape.r).toBeCloseTo(ENERGY_BALL.burst)
  })
})

describe('Clear Smog', () => {
  it('settles on the crowd, not on the lone foe nearer to the player', () => {
    const g = run('clearSmog')
    const p = g.player
    spawnEnemy(g, 'rattata', p.x - 30, p.y)
    for (let i = 0; i < 5; i++) spawnEnemy(g, 'rattata', p.x + 90 + (i % 2) * 8, p.y + i * 6)
    tick(g, TICK)
    const cloud = g.attacks.find((a) => a.visual === 'clearSmog')
    expect(cloud).toBeDefined()
    expect(cloud!.x).toBeGreaterThan(p.x + 60)
  })
})
