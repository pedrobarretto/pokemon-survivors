import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import { isWinterBoss } from '../data/winterBosses'
import { ENEMIES, type EnemyDef, type EnemyId } from '../data/enemies'
import { STAGES } from '../data/waves'
import { coopPayout } from './coop'
import { addPresents, NO_CHRISTMAS } from './christmasSave'
import { CHRISTMAS_CALENDAR, lakeFreezes, outbreakFrom, winterAt, withWinter } from './christmasCast'
import { collectPresent, crackSnowman, dropPresents, faintPresents, flurryAt, flurryBlows, isSnowmanCell, pranksterAt, presentsOf, updateChristmas } from './christmasRun'
import { spawnEnemy } from './enemies'
import { MAP_EVENTS, spawnMapEvent } from './mapEvents'
import { featuresNear, groundAt } from './terrain'
import { chooseOffer, createCoopGame, step } from './game'
import { LEGEND_HORDE } from './legend'
import { isOutbreakSpecies, OUTBREAK, OUTBREAK_SPECIES, outbreakOf, withOutbreak } from './outbreak'
import { missionPresents, workshopPresents } from './presents'
import { propAt } from './props'
import { moveOf, recordEvent, recordStep, resimulate, TICK } from './replay'
import { drawRoster } from './roster'
import { createRng } from '../engine/rng'
import { summarizeRun } from './tally'
import type { Game } from './types'
import { parseSettings, settingsOf, startGame as startCoop } from '../coop/start'
import type { RunStart } from '../net/protocol'
import { challengeProblem, challengeStart, dailyChallenge } from './challenge'
import { christmasAt, christmasFits } from './christmas'
import { addDays } from './day'
import { NO_RANKS } from './meta'
import { parseReplay, startGame, startRecording, type ReplayStart } from './replay'

const START: ReplayStart = { seed: 12, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

/** Noon in Brasília (15:00 UTC) on a day. */
const noon = (day: string) => new Date(`${day}T15:00:00Z`)

describe('the Christmas run as a run input', () => {
  it('is dealt its Brasília day on an event day only', () => {
    expect(christmasAt(noon(addDays(CHRISTMAS.from, -1)))).toBeNull()
    expect(christmasAt(noon(CHRISTMAS.from))).toBe(CHRISTMAS.from)
    // 02:00 UTC is still the evening before in Brasília.
    expect(christmasAt(new Date('2026-12-25T02:00:00Z'))).toBe('2026-12-24')
    expect(christmasAt(noon(CHRISTMAS.to))).toBe(CHRISTMAS.to)
    expect(christmasAt(noon(addDays(CHRISTMAS.to, 1)))).toBeNull()
    expect(christmasAt(noon(CHRISTMAS.grace))).toBeNull()
  })

  it('fits the day the run started or the day before, on event days only', () => {
    expect(christmasFits(undefined, noon('2026-07-01'))).toBe(true)
    expect(christmasFits(null, noon('2026-12-20'))).toBe(true)
    expect(christmasFits('2026-12-20', noon('2026-12-20'))).toBe(true)
    // Planned just before midnight, started just after.
    expect(christmasFits('2026-12-20', noon('2026-12-21'))).toBe(true)
    expect(christmasFits('2026-12-20', noon('2026-12-22'))).toBe(false)
    expect(christmasFits('2026-12-21', noon('2026-12-20'))).toBe(false)
    // The Christmas Night's double presents can't be played on another day.
    expect(christmasFits('2026-12-25', noon('2026-12-14'))).toBe(false)
    // Nor a Christmas run before the opening, in the grace or any other time of the year.
    expect(christmasFits(addDays(CHRISTMAS.from, -1), noon(addDays(CHRISTMAS.from, -1)))).toBe(false)
    expect(christmasFits(CHRISTMAS.grace, noon(CHRISTMAS.grace))).toBe(false)
    expect(christmasFits(CHRISTMAS.to, noon(addDays(CHRISTMAS.to, 1)))).toBe(true)
    expect(christmasFits('2026-07-01', noon('2026-07-01'))).toBe(false)
  })

  it('reads an event day from a replay and drops anything else', () => {
    const replay = (christmas: unknown) => parseReplay({ ...JSON.parse(JSON.stringify(startRecording(START).replay)), start: { ...START, christmas } })!
    expect(replay('2026-12-24').start.christmas).toBe('2026-12-24')
    expect('christmas' in replay(undefined).start).toBe(false)
    expect('christmas' in replay('2026-07-01').start).toBe(false)
    expect('christmas' in replay(true).start).toBe(false)
    expect('christmas' in replay('2026-12-32').start).toBe(false)
  })

  it('starts a Christmas run from its day, and no other run knows of it', () => {
    expect(startGame(START).christmas).toBeNull()
    expect(startGame({ ...START, halloween: true }).christmas).toBeNull()
    const first = startGame({ ...START, christmas: CHRISTMAS.from }).christmas
    expect(first).toMatchObject({ day: CHRISTMAS.from, night: false, secondWeek: false, presents: 0 })
    expect(startGame({ ...START, christmas: CHRISTMAS.phases.secondWeek }).christmas).toMatchObject({ night: false, secondWeek: true })
    expect(startGame({ ...START, christmas: '2026-12-21' }).christmas).toMatchObject({ night: false, secondWeek: true })
    expect(startGame({ ...START, christmas: '2026-12-22' }).christmas).toMatchObject({ night: true, secondWeek: true })
    expect(startGame({ ...START, christmas: '2026-12-24' }).christmas).toMatchObject({ night: true, secondWeek: true })
    expect(startGame({ ...START, christmas: '2026-12-25' }).christmas).toMatchObject({ night: true })
    expect(startGame({ ...START, christmas: '2026-12-26' }).christmas).toMatchObject({ night: false, secondWeek: true })
  })

  it('makes the Desafio do dia of an event day a Christmas run, and holds its replay to it', () => {
    const before = dailyChallenge(addDays(CHRISTMAS.from, -1))
    expect(before.christmas).toBeNull()
    expect('christmas' in challengeStart(before, START.view, false)).toBe(false)
    const day = '2026-12-20'
    const c = dailyChallenge(day)
    expect(c.christmas).toBe(day)
    const start = challengeStart(c, START.view, false)
    expect(start.christmas).toBe(day)
    expect(challengeProblem(start, day)).toBeNull()
    const { christmas: _day, ...plain } = start
    expect(challengeProblem(plain, day)).toBe('christmas')
    expect(challengeProblem({ ...start, christmas: '2026-12-25' }, day)).toBe('christmas')
    expect(challengeProblem({ ...challengeStart(before, START.view, false), christmas: day }, before.day)).toBe('christmas')
  })

  it("plays a co-op room's Christmas run from its settings, an event day only", () => {
    expect(parseSettings(settingsOf({ difficulty: 'hard', christmas: '2026-12-24' })).christmas).toBe('2026-12-24')
    expect(parseSettings({ difficulty: 'hard', christmas: '2026-07-01' }).christmas).toBeUndefined()
    expect(parseSettings({ difficulty: 'hard', mode: 'versus', christmas: '2026-12-24' }).christmas).toBeUndefined()
    const run = (settings: RunStart['settings']): RunStart => ({
      id: 1,
      seed: 99,
      build: 'test',
      settings,
      players: [
        { seat: 0, name: 'a', loadout: { starter: 'squirtle', ranks: {}, shiny: false } },
        { seat: 1, name: 'b', loadout: { starter: 'pichu', ranks: {}, shiny: false } },
      ] as unknown as RunStart['players'],
    })
    expect(startCoop(run({ difficulty: 'normal' })).christmas).toBeNull()
    expect(startCoop(run({ difficulty: 'normal', christmas: '2026-12-24' })).christmas).toMatchObject({ day: '2026-12-24', night: true })
  })
})

const xmas = (day = '2026-12-14', over: Partial<ReplayStart> = {}) => startGame({ ...START, christmas: day, ...over })

/** A foe of `kind` beside the player, as `killEnemy` meets it. */
const foe = (g: Game, kind: EnemyId, over: Partial<Game['enemies'][number]> = {}) => Object.assign(spawnEnemy(g, kind, g.player.x + 30, g.player.y), over)

const presentsOnGround = (g: Game) => g.pickups.filter((k) => k.kind === 'present').length

describe('presents', () => {
  const P = CHRISTMAS_RUN.presents
  const plain = { types: ['normal'], boss: false, alpha: null, elite: false, shiny: false } as const
  const ice = { ...plain, types: ['ice', 'ground'] } as const

  it('always come from a boss, an Alpha and a shiny, several each', () => {
    const never = () => 0.999
    expect(presentsOf(never, { ...plain, boss: true })).toBe(P.boss)
    expect(presentsOf(never, { ...plain, alpha: {} as Game['enemies'][number]['alpha'] })).toBe(P.alpha)
    expect(presentsOf(never, { ...plain, shiny: true })).toBe(P.shiny)
    expect(presentsOf(never, plain)).toBe(0)
    expect(presentsOf(never, { ...plain, elite: true })).toBe(0)
    for (const n of [P.boss, P.alpha, P.shiny]) expect(n).toBeGreaterThan(P.elite)
  })

  it('come from an elite likelier than from a regular, a pair at a time', () => {
    const at = (roll: number) => () => roll
    expect(P.eliteOdds).toBeGreaterThan(1)
    expect(presentsOf(at(P.any * P.eliteOdds - 0.0001), { ...plain, elite: true })).toBe(P.elite)
    expect(presentsOf(at(P.any * P.eliteOdds + 0.0001), { ...plain, elite: true })).toBe(0)
    expect(presentsOf(at(P.ice * P.eliteOdds - 0.0001), { ...ice, elite: true })).toBe(P.elite)
    expect(presentsOf(at(P.ice * P.eliteOdds + 0.0001), { ...ice, elite: true })).toBe(0)
  })

  it('come from Ice types far more often than from the rest, and scale with the odds handed in', () => {
    expect(P.ice).toBeGreaterThan(P.any * 3)
    const at = (roll: number) => () => roll
    expect(presentsOf(at(P.any - 0.0001), plain)).toBe(1)
    expect(presentsOf(at(P.any + 0.0001), plain)).toBe(0)
    expect(presentsOf(at(P.ice - 0.0001), ice)).toBe(1)
    expect(presentsOf(at(P.ice + 0.0001), ice)).toBe(0)
    // The pressure director's share and the Nevasca's boost multiply a regular's odds only.
    expect(presentsOf(at(P.any * 2 - 0.0001), plain, 2)).toBe(1)
    expect(presentsOf(at(P.any * 0.5 + 0.0001), plain, 0.5)).toBe(0)
    expect(presentsOf(at(0.999), { ...plain, boss: true }, 0)).toBe(P.boss)
  })

  it('never drop outside a Christmas run, and draw nothing from its rng', () => {
    const g = startGame(START)
    const boss = foe(g, 'snorunt', { boss: true })
    const before = { ...g.rng.state }
    faintPresents(g, boss, 1)
    expect(g.rng.state).toEqual(before)
    expect(presentsOnGround(g)).toBe(0)
    collectPresent(g)
    expect(g.christmas).toBeNull()
    expect(g.events.some((e) => e.kind === 'present')).toBe(false)
  })

  it('go into the sack one by one, two by two on the Christmas Night', () => {
    const day = xmas('2026-12-14')
    collectPresent(day)
    collectPresent(day)
    expect(day.christmas?.presents).toBe(2)
    // The day before the Christmas Night opens still counts one each.
    const eve = xmas('2026-12-21')
    collectPresent(eve)
    expect(eve.christmas?.presents).toBe(1)
    const first = xmas('2026-12-22')
    collectPresent(first)
    expect(first.christmas?.presents).toBe(P.night)
    const night = xmas('2026-12-25')
    collectPresent(night)
    collectPresent(night)
    expect(night.christmas?.presents).toBe(2 * P.night)
    expect(night.events.filter((e) => e.kind === 'present')).toEqual([{ kind: 'present', count: P.night }, { kind: 'present', count: P.night }])
    expect(summarizeRun(night).presents).toBe(2 * P.night)
    expect(summarizeRun(startGame(START)).presents).toBe(0)
  })

  it('drop where a boss falls and are picked up into the sack', () => {
    const g = xmas()
    faintPresents(g, foe(g, 'snorunt', { boss: true }), 1)
    expect(presentsOnGround(g)).toBe(P.boss)
    for (const k of g.pickups) Object.assign(k, { x: g.player.x, y: g.player.y })
    // The opening draft holds the run until its card is picked.
    const offer = g.player.offers[0]
    expect(offer).toBeDefined()
    g.phase = 'playing'
    g.player.offers = []
    g.player.pendingLevelUps = 0
    for (let i = 0; i < 30; i++) step(g, { move: { x: 0, y: 0 }, special: false }, TICK)
    expect(g.christmas?.presents).toBe(P.boss)
  })

  it('bank into the save without ever taking one back', () => {
    const save = { christmas: { ...NO_CHRISTMAS, presents: 10, spent: 4 } }
    expect(addPresents(save, 7).christmas).toEqual({ ...NO_CHRISTMAS, presents: 17, spent: 4 })
    expect(addPresents(save, 0)).toBe(save)
    expect(addPresents(save, -5)).toBe(save)
  })

  it('are one sack for a co-op team, shared out like the ₽', () => {
    const loadouts = ['squirtle', 'pichu', 'gible'].map((starter) => ({ starter, ranks: NO_RANKS, shiny: false, name: starter })) as Parameters<typeof createCoopGame>[1]
    const g = createCoopGame(5, loadouts, { christmas: '2026-12-14' })
    expect(g.coop).not.toBeNull()
    g.christmas!.presents = 100
    expect(g.players.map((p) => coopPayout(g, p.slot).presents)).toEqual([33, 33, 33])
    expect(coopPayout(g, 0).summary.presents).toBe(33)
    const plain = createCoopGame(5, loadouts)
    expect(plain.christmas).toBeNull()
    expect(coopPayout(plain, 0).presents).toBe(0)
  })
})

describe('the winter cast', () => {
  const tierOf = (id: EnemyId) => (ENEMIES[id] as EnemyDef).tier ?? 1

  it('puts a winter Pokémon of a tier the stage draws in every stage, once', () => {
    expect(CHRISTMAS_RUN.winter).toHaveLength(STAGES.length)
    const base = drawRoster(createRng(3))
    const cast = withWinter(base, '2026-12-14', 77)
    cast.stages.forEach((pool, i) => {
      const winter = winterAt(i)
      expect(STAGES[i]!.cast, `stage ${i} draws tier ${tierOf(winter)}`).toContain(tierOf(winter))
      expect(pool.filter(([id]) => id === winter)).toHaveLength(1)
      // The rest of the stage is what the seed drew.
      expect(pool.filter(([id]) => id !== winter)).toEqual(base.stages[i]!.filter(([id]) => id !== winter))
    })
    expect(withWinter(cast, '2026-12-14', 77)).toEqual(cast)
    // Only the regular boss slots change (the winter bosses, `winterBosses.test.ts`).
    expect(cast.events.filter((id, i) => id !== base.events[i]).every(isWinterBoss)).toBe(true)
    expect(withWinter(base, null, 77)).toBe(base)
  })

  it("gives a legend's run evolved winter Pokémon only", () => {
    const base = drawRoster(createRng(3), LEGEND_HORDE)
    const cast = withWinter(base, '2026-12-14', 77, true)
    cast.stages.forEach((pool, i) => {
      expect(tierOf(winterAt(i, true))).toBeGreaterThanOrEqual(4)
      expect(pool.some(([id]) => id === winterAt(i, true))).toBe(true)
    })
  })

  it('plays in a Christmas run, solo and co-op, and in no other', () => {
    const inCast = (g: Game) => g.roster.stages.every((pool, i) => pool.some(([id]) => id === winterAt(i)))
    expect(inCast(xmas())).toBe(true)
    const loadouts = ['squirtle', 'pichu'].map((starter) => ({ starter, ranks: NO_RANKS, shiny: false, name: starter })) as Parameters<typeof createCoopGame>[1]
    expect(inCast(createCoopGame(8, loadouts, { christmas: '2026-12-14' }))).toBe(true)
    // The seed's own draw could hold a winter species here and there, never all eight.
    expect(inCast(startGame(START))).toBe(false)
    expect(startGame(START).roster).toEqual(startGame({ ...START }).roster)
  })
})

describe("the event's outbreaks", () => {
  it('names one for every event day: basics that can break out, and Delibird on Christmas Day', () => {
    const days = CHRISTMAS_CALENDAR.map((d) => d.day)
    for (let day: string = CHRISTMAS.from; day <= CHRISTMAS.to; day = addDays(day, 1)) expect(days).toContain(day)
    expect(days).toHaveLength(new Set(days).size)
    for (const { day, outbreak } of CHRISTMAS_CALENDAR) {
      expect(outbreakOf(day)).toBe(outbreak)
      expect(isOutbreakSpecies(outbreak)).toBe(true)
      if (outbreak !== 'delibird') expect(OUTBREAK_SPECIES, `${outbreak} on ${day}`).toContain(outbreak)
    }
    expect(outbreakOf('2026-12-25')).toBe('delibird')
    expect(new Set(CHRISTMAS_CALENDAR.map((d) => d.outbreak)).size).toBe(CHRISTMAS_CALENDAR.length)
  })

  it('leaves the days around the event to the draw', () => {
    expect(OUTBREAK_SPECIES).toContain(outbreakOf(addDays(CHRISTMAS.from, -1)))
    expect(OUTBREAK_SPECIES).toContain(outbreakOf(addDays(CHRISTMAS.to, 1)))
  })

  it('brings Delibird in from the first stage that draws its tier, and every basic from the first minute as before', () => {
    const base = drawRoster(createRng(3))
    const from = outbreakFrom('delibird', OUTBREAK.tier)
    expect(from).toBe(STAGES.findIndex((s) => s.cast.some((t) => t >= 3)))
    expect(from).toBeGreaterThan(0)
    const cast = withOutbreak(base, 'delibird')
    cast.stages.forEach((pool, i) => {
      if (i < from) expect(pool).toEqual(base.stages[i])
      else expect(pool.at(-1)).toEqual(['delibird', Math.max(...base.stages[i]!.map(([, w]) => w))])
    })
    for (const id of OUTBREAK_SPECIES) expect(outbreakFrom(id, OUTBREAK.tier)).toBe(0)
    expect(withOutbreak(base, 'snorunt').stages.every((pool) => pool.at(-1)?.[0] === 'snorunt')).toBe(true)
  })
})

describe('snowmen', () => {
  it('take a share of the breakables in a Christmas run only, never moving one', () => {
    let props = 0
    let snowmen = 0
    for (let cx = -40; cx < 40; cx++) {
      for (let cy = -40; cy < 40; cy++) {
        const plain = propAt(cx, cy, false, 1)
        const snowy = propAt(cx, cy, false, 1, true)
        expect(plain?.kind).not.toBe('snowman')
        expect(snowy && { x: snowy.x, y: snowy.y }).toEqual(plain && { x: plain.x, y: plain.y })
        if (!snowy) continue
        props++
        if (snowy.kind === 'snowman') snowmen++
        else expect(snowy.kind).toBe(plain!.kind)
        expect(snowy.kind === 'snowman').toBe(isSnowmanCell(cx, cy))
      }
    }
    expect(snowmen / props).toBeCloseTo(CHRISTMAS_RUN.snowman.share, 1)
  })

  it('hide a gift of presents, or a prank: a ring of the snow\'s Pokémon around the player and one present', () => {
    const S = CHRISTMAS_RUN.snowman
    const outcomes = new Set<string>()
    for (let seed = 1; seed <= 40 && outcomes.size < 2; seed++) {
      const g = xmas('2026-12-14', { seed })
      crackSnowman(g, g.player.x + 20, g.player.y)
      const event = g.events.find((e) => e.kind === 'snowman')
      expect(event).toBeDefined()
      if (event?.kind !== 'snowman') continue
      if (event.prank === null) {
        outcomes.add('gift')
        expect(presentsOnGround(g)).toBe(S.giftPresents)
        expect(g.enemies).toHaveLength(0)
      } else {
        outcomes.add('prank')
        expect(event.prank).toBe(S.prankster.early)
        expect(presentsOnGround(g)).toBe(S.prankPresents)
        expect(g.enemies).toHaveLength(S.prankCount)
        for (const e of g.enemies) {
          expect(e.kind).toBe(S.prankster.early)
          expect(Math.hypot(e.x - g.player.x, e.y - g.player.y)).toBeCloseTo(S.prankRadius, 5)
        }
      }
    }
    expect([...outcomes].sort()).toEqual(['gift', 'prank'])
  })

  it('send Snom while the run is young, Snorunt after, and Glalie against a legend', () => {
    const S = CHRISTMAS_RUN.snowman
    expect(pranksterAt(0, false)).toBe('snom')
    expect(pranksterAt(S.snomUntil - 1, false)).toBe('snom')
    expect(pranksterAt(S.snomUntil, false)).toBe('snorunt')
    expect(pranksterAt(0, true)).toBe('glalie')
  })
})

describe('the Nevasca de presentes', () => {
  const F = CHRISTMAS_RUN.flurry

  it("comes at times drawn from the run's seed, in order, never from its rng", () => {
    for (const seed of [1, 99, 1764859200000]) {
      let last = -Infinity
      for (let n = 0; n < 12; n++) {
        const at = flurryAt(seed, n)
        expect(Math.abs(at - (F.first + n * F.every))).toBeLessThanOrEqual(F.jitter)
        expect(at).toBeGreaterThan(last + F.lasts)
        expect(flurryAt(seed, n)).toBe(at)
        last = at
      }
    }
    expect(F.jitter * 2).toBeLessThan(F.every - F.lasts)
  })

  it('warns, blows presents in from the sky and ends, then waits for the next one', () => {
    const g = xmas()
    const c = g.christmas!
    const at = flurryAt(c.seed, 0)
    const kinds = () => g.events.flatMap((e) => (e.kind === 'presentFlurry' ? [e.moment] : []))
    g.time = at - F.warn - 1
    updateChristmas(g, TICK)
    expect(kinds()).toEqual([])
    g.time = at - F.warn + 0.01
    updateChristmas(g, TICK)
    updateChristmas(g, TICK)
    expect(kinds()).toEqual(['warn'])
    expect(flurryBlows(g)).toBe(false)
    g.time = at
    updateChristmas(g, TICK)
    expect(kinds()).toEqual(['warn', 'start'])
    expect(flurryBlows(g)).toBe(true)
    expect(presentsOnGround(g)).toBe(0)
    for (let t = 0; t < F.lasts - TICK; t += TICK) {
      g.time += TICK
      updateChristmas(g, TICK)
    }
    const fallen = g.pickups.filter((k) => k.kind === 'present' && k.sky).length
    expect(fallen).toBeGreaterThan(F.lasts / F.fall / 2)
    expect(fallen).toBeLessThanOrEqual(Math.ceil(F.lasts / F.fall) + 1)
    g.time = at + F.lasts + 0.01
    updateChristmas(g, TICK)
    expect(kinds()).toEqual(['warn', 'start', 'end'])
    expect(flurryBlows(g)).toBe(false)
    expect(c.flurry.next).toBe(1)
    updateChristmas(g, TICK)
    expect(kinds()).toHaveLength(3)
  })

  it("makes fainted foes leave presents more often while it blows", () => {
    const g = xmas()
    const roll = CHRISTMAS_RUN.presents.any * 1.5
    g.rng = Object.assign(() => roll, { state: g.rng.state }) as Game['rng']
    faintPresents(g, foe(g, 'rattata'), 1)
    expect(presentsOnGround(g)).toBe(0)
    g.christmas!.flurry.until = g.time + 5
    faintPresents(g, foe(g, 'rattata'), 1)
    expect(presentsOnGround(g)).toBe(1)
  })

  it('skips the ones that came due while the team was inside a room', () => {
    const g = xmas()
    const c = g.christmas!
    g.time = flurryAt(c.seed, 3) + 1
    updateChristmas(g, TICK)
    expect(c.flurry.next).toBe(4)
    expect(flurryBlows(g)).toBe(true)
  })

  it('never comes in a run outside the event', () => {
    const g = startGame(START)
    g.time = 10_000
    const before = { ...g.rng.state }
    updateChristmas(g, TICK)
    expect(g.events).toEqual([])
    expect(g.rng.state).toEqual(before)
  })
})

describe('a Christmas run replayed', () => {
  /** A scripted minute around the first Nevasca: the stick circles, a card at every pick. */
  const record = (start: ReplayStart, stage: (g: Game) => void, seconds: number) => {
    const view = { ...start.view }
    const g = startGame(start, view)
    stage(g)
    const from = g.time
    const rec = startRecording(start)
    const end = from + seconds
    let dir = 0
    while (g.time < end && g.phase !== 'gameover') {
      if (g.phase !== 'playing') {
        recordEvent(rec, ['offer', 0])
        const offer = g.player.offers[0]
        if (!offer) break
        chooseOffer(g, offer)
        continue
      }
      dir = (dir + 1) % 32
      step(g, { move: recordStep(rec, view, moveOf(1 + 6 * 32 + dir)), special: false }, TICK)
    }
    return { g, replay: JSON.parse(JSON.stringify(rec.replay)) as Parameters<typeof resimulate>[0] }
  }

  it('lands on the same ending and the same presents when the API plays it again', () => {
    const start: ReplayStart = { ...START, christmas: '2026-12-24' }
    // Just before the first Nevasca, a few presents lying within reach.
    const stage = (g: Game) => {
      g.time = flurryAt(start.seed, 0) - 3
      dropPresents(g, g.player.x + 10, g.player.y, 3)
    }
    const { g, replay } = record(start, stage, 22)
    expect(g.christmas!.flurry.next).toBe(1)
    expect(g.pickups.some((k) => k.kind === 'present' && k.sky) || g.christmas!.presents > 3 * CHRISTMAS_RUN.presents.night).toBe(true)
    // The Christmas Night: each of the three counts double.
    expect(g.christmas!.presents).toBeGreaterThanOrEqual(3 * CHRISTMAS_RUN.presents.night)
    const again = startGame(parseReplay(replay)!.start)
    stage(again)
    const result = resimulate(parseReplay(replay)!, again)
    expect(result).toMatchObject({ time: g.time, kills: g.kills, level: g.player.level, presents: g.christmas!.presents })
    expect(again.pickups.map((k) => [k.kind, k.x, k.y])).toEqual(g.pickups.map((k) => [k.kind, k.x, k.y]))
    expect(again.rng()).toBe(g.rng())
  }, 60_000)

  it('plays the same seed otherwise outside the event: no presents, no snowmen, no winter cast forced in', () => {
    const { g } = record(START, (g) => void (g.time = 170), 20)
    expect(g.christmas).toBeNull()
    expect(g.pickups.some((k) => k.kind === 'present')).toBe(false)
    expect(g.props.some((p) => p.kind === 'snowman')).toBe(false)
    expect(g.events.some((e) => e.kind === 'present' || e.kind === 'snowman' || e.kind === 'presentFlurry')).toBe(false)
  }, 60_000)
})

describe('the frozen lakes', () => {
  it('freeze a share of the lakes, the same ones every time', () => {
    let frozen = 0
    const n = 4000
    for (let i = 0; i < n; i++) {
      const lake = { x: (i % 63) * 517 - 9000, y: Math.floor(i / 63) * 431 - 9000 }
      expect(lakeFreezes(lake)).toBe(lakeFreezes({ ...lake }))
      if (lakeFreezes(lake)) frozen++
    }
    expect(frozen / n).toBeCloseTo(CHRISTMAS_RUN.frozenLake.share, 1)
  })

  it('are ice in a Christmas run and the water they always were in any other', () => {
    const plain = startGame(START)
    const snowy = xmas()
    const lakes = featuresNear(plain, 0, 0, 6000).flatMap((f) => (f.lake && f.biome !== 'snow' ? [f.lake] : []))
    const frozen = lakes.find((l) => lakeFreezes(l))
    const open = lakes.find((l) => !lakeFreezes(l))
    expect(frozen, 'a lake that freezes near the start').toBeDefined()
    expect(open, 'a lake that stays open near the start').toBeDefined()
    const middle = (l: NonNullable<typeof frozen>) => l.foot[0]!
    expect(groundAt(plain, middle(frozen!).x, middle(frozen!).y)).toBe('water')
    expect(groundAt(snowy, middle(frozen!).x, middle(frozen!).y)).toBe('ice')
    expect(groundAt(plain, middle(open!).x, middle(open!).y)).toBe('water')
    expect(groundAt(snowy, middle(open!).x, middle(open!).y)).toBe('water')
  })
})

describe("a Christmas run's map events", () => {
  /** A run past its opening draft, standing still. */
  const playing = (g: Game) => {
    g.phase = 'playing'
    g.player.offers = []
    g.player.pendingLevelUps = 0
    return g
  }
  const notices = (g: Game) => g.events.flatMap((e) => (e.kind === 'natalMap' ? [e.notice] : []))

  it('pay presents from the field missions and the cottage (the Oficina do Delibird), in a Christmas run only', () => {
    const M = CHRISTMAS_RUN.missions
    for (const [g, on] of [[xmas(), true], [startGame(START), false]] as const) {
      const before = { ...g.rng.state }
      missionPresents(g, 'stop', g.player.x, g.player.y)
      expect(presentsOnGround(g)).toBe(on ? M.stop : 0)
      missionPresents(g, 'done', g.player.x, g.player.y)
      expect(presentsOnGround(g)).toBe(on ? M.stop + M.done : 0)
      workshopPresents(g, 'camp', g.player.x, g.player.y)
      expect(presentsOnGround(g)).toBe(on ? M.stop + M.done : 0)
      workshopPresents(g, 'cottage', g.player.x, g.player.y)
      expect(presentsOnGround(g)).toBe(on ? M.stop + M.done + CHRISTMAS_RUN.workshop.presents : 0)
      // A run outside the event draws nothing for them.
      if (!on) expect(g.rng.state).toEqual(before)
    }
  })

  it("are the director's to place in a Christmas run only", () => {
    const plain = startGame(START)
    const snowy = xmas()
    for (const kind of ['lightPine', 'courier'] as const) {
      expect(MAP_EVENTS[kind].spawn.weight(plain)).toBe(0)
      expect(MAP_EVENTS[kind].spawn.weight(snowy)).toBeGreaterThan(0)
    }
  })

  it('light the pine for whoever stands by it: a cheer for the team and presents under it', () => {
    const P = CHRISTMAS_RUN.pine
    const g = playing(xmas())
    const ev = spawnMapEvent(g, 'lightPine', g.player.x + 4, g.player.y)
    const update = () => MAP_EVENTS.lightPine.update(g, ev, TICK)
    for (let t = 0; t < P.light / 2; t += TICK) update()
    expect(ev.state.glow).toBeGreaterThan(0.4)
    expect(ev.state.lit).toBe(0)
    expect(g.player.buffs).toHaveLength(0)
    for (let t = 0; t < P.light; t += TICK) update()
    expect(ev.state.lit).toBeGreaterThan(0)
    expect(g.player.buffs.map((b) => b.id)).toEqual([ev.state.buff])
    expect(presentsOnGround(g)).toBe(P.presents)
    expect(notices(g)).toEqual([{ kind: 'pineLit', buff: ev.state.buff, presents: P.presents }])
    // It shines a while, once, then goes.
    for (let t = 0; t < P.shine + 1; t += TICK) update()
    expect(ev.gone).toBe(0)
    expect(notices(g)).toHaveLength(1)
    expect(presentsOnGround(g)).toBe(P.presents)
  })

  it('goes dark again when nobody stays by the pine', () => {
    const g = playing(xmas())
    const ev = spawnMapEvent(g, 'lightPine', g.player.x + 300, g.player.y)
    ev.state.glow = 0.5
    for (let t = 0; t < CHRISTMAS_RUN.pine.light; t += TICK) MAP_EVENTS.lightPine.update(g, ev, TICK)
    expect(ev.state.glow).toBe(0)
    expect(ev.state.lit).toBe(0)
  })

  it("trades presents out of the sack for a Poké Ball with Delibird, and says so when the sack is short", () => {
    const C = CHRISTMAS_RUN.courier
    const g = playing(xmas())
    const ev = spawnMapEvent(g, 'courier', g.player.x + 4, g.player.y)
    expect(notices(g)).toEqual([{ kind: 'courier', cost: C.cost }])
    const update = (seconds: number) => {
      for (let t = 0; t < seconds; t += TICK) MAP_EVENTS.courier.update(g, ev, TICK)
    }
    g.christmas!.presents = C.cost - 3
    update(C.stand * 2)
    expect(g.christmas!.presents).toBe(C.cost - 3)
    expect(ev.gone).toBe(-1)
    expect(notices(g).filter((n) => n.kind === 'courierShort')).toEqual([{ kind: 'courierShort', cost: C.cost, have: C.cost - 3 }])
    g.christmas!.presents = C.cost + 5
    update(C.stand / 2)
    expect(g.christmas!.presents).toBe(C.cost + 5)
    update(C.stand)
    expect(g.christmas!.presents).toBe(5)
    expect(g.pickups.filter((k) => k.kind === 'pokeball')).toHaveLength(1)
    expect(ev.gone).toBe(0)
    expect(notices(g).at(-1)).toEqual({ kind: 'courierTrade', cost: C.cost })
  })

  it("leaves a Poké Ball for each player of a co-op team: the sack is everyone's", () => {
    const C = CHRISTMAS_RUN.courier
    const loadouts = ['squirtle', 'pichu', 'gible'].map((starter) => ({ starter, ranks: NO_RANKS, shiny: false, name: starter })) as Parameters<typeof createCoopGame>[1]
    const g = createCoopGame(5, loadouts, { christmas: '2026-12-14', draft: false })
    const p = g.players[1]!
    const ev = spawnMapEvent(g, 'courier', p.x, p.y)
    g.christmas!.presents = C.cost
    for (let t = 0; t < C.stand + 0.1; t += TICK) MAP_EVENTS.courier.update(g, ev, TICK)
    expect(g.christmas!.presents).toBe(0)
    expect(g.pickups.filter((k) => k.kind === 'pokeball').map((k) => k.owner)).toEqual([0, 1, 2])
  })
})
