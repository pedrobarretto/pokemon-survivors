import { describe, expect, it } from 'vitest'
import { TM_SHELF } from '../data/shop'
import { WEATHER_CHIP } from '../data/weather'
import { abilityDeltas, grantAbility } from './abilities'
import { caravanStock } from './caravan'
import { spawnEnemy } from './enemies'
import { chooseOffer, step, stepTeam } from './game'
import { parseLoadout, startGame as startCoop } from '../coop/start'
import type { RunStart } from '../net/protocol'
import { stateHash } from './snapshot'
import { setPhase } from './players'
import { hazardFlavor } from './hazards'
import { NO_RANKS } from './meta'
import { withBranch } from './moves'
import { parseReplay, startGame, TICK, type ReplayStart } from './replay'
import { SNOW_TM, WEATHER_CALL } from './shopTmMoves2'
import { isExclusiveTm, shelfOf, tmPrice, tmRotation, NO_TMS } from './tmShelf'
import type { Game, OwnedMove } from './types'
import { callWeather, playerWeatherBoost, shelteredFrom, updateWeather, weatherHere, weatherMoveBoost } from './weather'

const START: ReplayStart = { seed: 5, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** A run past its first pick, holding only `move` (ready to cast) at `level`, its forks on `path`, under the run's sun. */
const run = (move: OwnedMove['id'], level = 1, path = 0, start: ReplayStart = START): Game => {
  const g = startGame(start)
  chooseOffer(g, g.player.offers[0]!)
  g.player.moves = [{ id: move, level, cooldown: 0, path }]
  g.weather = { id: 'sun', prev: 'clear', since: g.time - 5, next: g.time + 30, chip: 0, held: null }
  return g
}

const tick = (g: Game, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / TICK); i++) step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
}

const crowd = (g: Game, n = 6) => Array.from({ length: n }, (_, i) => spawnEnemy(g, 'rattata', g.player.x + 40 + i * 8, g.player.y))

describe('Sandstorm and Snow call their weather like Rain Dance', () => {
  for (const [move, weather, drop] of [['sandstorm', 'sand', 'sandRock'], ['snow', 'snow', 'hailStone']] as const) {
    it(`${move} calls ${weather} over the run's sky, drops on the foes, and the sun comes back after`, () => {
      const g = run(move)
      crowd(g)
      tick(g, WEATHER_CALL.every + WEATHER_CALL.fall + 0.1)
      expect(g.weather).toMatchObject({ id: weather, held: { id: 'sun' } })
      expect(g.events.some((e) => e.kind === 'weather' && e.weather === weather)).toBe(true)
      expect(g.attacks.filter((a) => a.visual === drop).length).toBeGreaterThan(0)
      g.time = g.weather.next
      updateWeather(g, TICK)
      expect(g.weather).toMatchObject({ id: 'sun', held: null })
    }, 30_000)
  }

  it('one called over another keeps the run’s sky waiting, and Rain Dance takes over too', () => {
    const g = run('sandstorm')
    tick(g, 0.1)
    g.player.moves.push({ id: 'snow', level: 1, cooldown: 0, path: 0 })
    tick(g, 0.1)
    expect(g.weather).toMatchObject({ id: 'snow', prev: 'sand', held: { id: 'sun' } })
    g.player.moves.push({ id: 'rainDance', level: 1, cooldown: 0, path: 0 })
    tick(g, 0.1)
    expect(g.weather).toMatchObject({ id: 'rain', prev: 'snow', held: { id: 'sun' } })
  }, 30_000)

  it('the world’s attacks turn to Rock Slide in the called sand and to hail in the called snow', () => {
    const g = run('sandstorm')
    tick(g, 0.1)
    expect(hazardFlavor(weatherHere(g), g.player.biome).strike).toBe('rock')
    g.player.moves = [{ id: 'snow', level: 1, cooldown: 0, path: 0 }]
    tick(g, 0.1)
    expect(hazardFlavor(weatherHere(g), g.player.biome).strike).toBe('ice')
  }, 30_000)

  it('weather abilities read the called weather (Sand Rush, Slush Rush)', () => {
    const g = run('sandstorm')
    grantAbility(g, 'sandRush')
    expect(abilityDeltas(g, 0)).toEqual([])
    tick(g, 0.1)
    expect(abilityDeltas(g, 0)).toEqual([expect.objectContaining({ speed: 18 })])
    grantAbility(g, 'slushRush')
    expect(abilityDeltas(g, 0)).toEqual([])
    g.player.moves = [{ id: 'snow', level: 1, cooldown: 0, path: 0 }]
    tick(g, 0.1)
    expect(abilityDeltas(g, 0)).toEqual([expect.objectContaining({ speed: 18 })])
  }, 30_000)

  it('the called sand wears down the foes and the player (Squirtle); Sand Veil spares the player', () => {
    for (const [path, hurt] of [[0, true], [withBranch(0, 4, 1), false]] as const) {
      const g = run('sandstorm', 4, path)
      const [foe] = crowd(g, 1)
      foe!.x += 300
      tick(g, 0.1)
      const hp = g.player.hp
      const foeHp = foe!.hp
      g.weather.chip = WEATHER_CHIP.every
      updateWeather(g, 0)
      expect(foe!.hp).toBeLessThan(foeHp)
      expect(g.player.hp < hp).toBe(hurt)
    }
    expect(shelteredFrom([{ id: 'snow', level: 4, cooldown: 0, path: withBranch(0, 4, 1) }], 'snow')).toBe(true)
    expect(shelteredFrom([{ id: 'snow', level: 4, cooldown: 0, path: withBranch(0, 4, 1) }], 'sand')).toBe(false)
    expect(shelteredFrom([{ id: 'sandstorm', level: 4, cooldown: 0, path: withBranch(0, 4, 0) }], 'sand')).toBe(false)
  }, 30_000)

  it('Ice Body’s hailstones carry the freeze', () => {
    const g = run('snow', 4, withBranch(0, 4, 1))
    crowd(g)
    tick(g, WEATHER_CALL.every + 0.05)
    const hail = g.attacks.filter((a) => a.visual === 'hailStone')
    expect(hail.length).toBeGreaterThan(0)
    expect(hail.every((a) => a.status?.kind === 'freeze' && a.status.chance === SNOW_TM.freeze.chance)).toBe(true)
  }, 30_000)

  it('a room (a rift, a place) keeps its own sky, and an omen holds the run’s', () => {
    const g = run('snow')
    const inside = { ...g, place: { ...g.place, inside: { weather: 'clear' } } } as unknown as Game
    expect(callWeather(inside, 'snow', 40)).toBe(false)
    g.weather.next = Infinity
    expect(callWeather(g, 'snow', 40)).toBe(false)
    expect(g.weather.id).toBe('sun')
  })
})

describe('Thunder and Hurricane in the rain', () => {
  it('hit ×1.3 in the rain, Wildbolt Storm too; Gust and other skies don’t', () => {
    expect(['thunder', 'wildboltStorm', 'hurricane'].map((m) => weatherMoveBoost('rain', m as 'thunder'))).toEqual([1.3, 1.3, 1.3])
    expect(weatherMoveBoost('rain', 'gust')).toBe(1)
    expect(weatherMoveBoost('rain', 'special')).toBe(1)
    expect(weatherMoveBoost('clear', 'thunder')).toBe(1)
    expect(weatherMoveBoost('sun', 'hurricane')).toBe(1)
  })

  it('the player’s Thunder lands ×1.3 under a called rain, as Water does ×1.5', () => {
    const g = run('rainDance')
    expect(playerWeatherBoost(g, 'electric', 'thunder')).toBe(1)
    tick(g, 0.1)
    expect(g.weather.id).toBe('rain')
    expect(playerWeatherBoost(g, 'electric', 'thunder')).toBeCloseTo(1.3)
    expect(playerWeatherBoost(g, 'flying', 'hurricane')).toBeCloseTo(1.3)
    expect(playerWeatherBoost(g, 'electric', 'thunderbolt')).toBe(1)
    expect(playerWeatherBoost(g, 'water', 'waterGun')).toBeCloseTo(1.5)
  }, 30_000)
})

describe('the shelf sells them as Rain Dance', () => {
  it('as exclusives at Rain Dance’s price, every day, out of the daily rotation', () => {
    for (const id of ['sandstorm', 'snow'] as const) {
      expect(isExclusiveTm(id)).toBe(true)
      expect(tmPrice(id)).toBe(tmPrice('rainDance'))
      expect(tmPrice(id)).toBe(TM_SHELF.exclusive)
      expect(shelfOf(NO_TMS, '2026-12-14')).toContain(id)
      expect(shelfOf(NO_TMS, '2026-12-28')).toContain(id)
    }
    for (const day of ['2026-12-12', '2026-12-14', '2026-12-28'] as const) expect(tmRotation(day).some((id) => isExclusiveTm(id))).toBe(false)
  })

  it('leave Meowth’s caravan as it was: its weekends draw what they drew before', () => {
    // Pinned before Sandstorm and Snow joined the shelf (2026-12-12): a longer pool would reshuffle every weekend.
    expect(caravanStock('2026-W50')).toEqual(CARAVAN_W50)
    expect(caravanStock('2026-W51')).toEqual(CARAVAN_W51)
    expect(caravanStock('2026-W52')).toEqual(['egg', 'goldCap', 'frame', 'hyperBeam', 'payDay'])
    for (let w = 40; w < 53; w++) expect(caravanStock(`2026-W${w}`).some((k) => k === 'sandstorm' || k === 'snow')).toBe(false)
  })

  it('a run (ranked, the API’s) or a co-op seat may arm them, unknown ones are refused', () => {
    const replay = { start: { ...START, tms: ['sandstorm', 'snow'] }, moves: [], events: [] }
    expect(parseReplay(replay)?.start.tms).toEqual(['sandstorm', 'snow'])
    expect(parseReplay({ ...replay, start: { ...START, tms: ['sandstorm', 'hail'] } })).toBeNull()
  })
})

/** The event's modules as written (`dmathGuard.test.ts` reads the sources the same way). */
const SOURCES: Record<string, string> = import.meta.glob('/src/game/*.ts', { query: '?raw', import: 'default', eager: true })

describe('Snow never touches Natal 2026', () => {
  it('a Christmas run’s presents, Nevasca de presentes, surprises and bosses are the same under the called snow', () => {
    const christmas = { ...START, christmas: '2026-12-22' } as const
    const a = run('snow', 1, 0, christmas)
    const b = run('snow', 1, 0, christmas)
    b.player.moves = []
    tick(a, 0.1)
    tick(b, 0.1)
    expect(a.weather.id).toBe('snow')
    expect(b.weather.id).not.toBe('snow')
    expect(a.christmas).toEqual(b.christmas)
  }, 30_000)

  it('no module of the event reads the weather', () => {
    const modules = ['christmas', 'christmasCast', 'christmasEvents', 'christmasGoal', 'christmasLate', 'christmasMissions', 'christmasRun', 'christmasSack', 'christmasSave', 'christmasShop', 'christmasChallenge', 'presents', 'winterBossCast', 'winterBosses', 'blizzardHunt', 'chaletGifts']
    for (const name of modules) {
      const src = SOURCES[`/src/game/${name}.ts`]!
      expect([name, /from '\.\/weather'|\.weather\b|weatherHere/.test(src)]).toEqual([name, false])
    }
  })
})

const CARAVAN_W50 = ['egg', 'goldCap', 'frame', 'hyperBeam', 'protect']
const CARAVAN_W51 = ['egg', 'goldCap', 'frame', 'protect', 'drainPunch']

describe('in co-op', () => {
  const duo = (tms: readonly string[]): RunStart => ({
    id: 1,
    seed: 7,
    build: 'test',
    settings: { difficulty: 'normal' },
    players: [
      { seat: 0, name: 'Ana', account: true, loadout: { starter: 'pichu', ranks: {}, shiny: false, tms } },
      { seat: 1, name: 'Bia', account: true, loadout: { starter: 'squirtle', ranks: {}, shiny: false } },
    ],
  })

  it('a seat carries them armed, and one seat’s call is the whole team’s sky, the same on every client', () => {
    expect(parseLoadout({ starter: 'pichu', ranks: {}, shiny: false, tms: ['sandstorm', 'snow', 'hail', 'snow'] }).tms).toEqual(['sandstorm', 'snow'])
    const play = () => {
      const g = startCoop(duo(['sandstorm', 'snow']))
      // Of the two armed, the run draws one (`drawArmed`).
      expect(g.players[0]!.tm.armed).toHaveLength(1)
      expect(['sandstorm', 'snow']).toContain(g.players[0]!.tm.armed[0])
      for (const p of g.players) {
        p.offers = []
        setPhase(g, 'playing', p)
      }
      g.players[0]!.moves.push({ id: 'snow', level: 1, cooldown: 0, path: 0 })
      const input = { move: { x: 0, y: 0 }, special: false }
      for (let i = 0; i < 60; i++) stepTeam(g, [input, input], TICK)
      return g
    }
    const a = play()
    expect(a.weather.id).toBe('snow')
    expect(stateHash(a)).toBe(stateHash(play()))
  }, 30_000)
})
