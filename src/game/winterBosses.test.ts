import { describe, expect, it } from 'vitest'
import { BOSS_PATTERNS } from '../data/bosses'
import { CHRISTMAS, WINTER_BOSSES } from '../data/christmas'
import { ENEMIES, type EnemyDef } from '../data/enemies'
import { GAME_SPECIES } from '../data/species'
import { bossWaveAt, EVENTS, fleesFrom } from '../data/waves'
import { isSurpriseBoss, isWinterBoss, SECRET_ENEMIES, WINTER_BOSS } from '../data/winterBosses'
import { createRng } from '../engine/rng'
import { BLIZZARD_REWARDS, blizzardGiftId, blizzardGifts, blizzardHuntDone, blizzardHuntOpen, blizzardHuntShows, recordBlizzardHunt } from './blizzardHunt'
import { withWinter } from './christmasCast'
import { previousDay } from './day'
import { secretFamilyDex } from './eventFamilies'
import { createChristmasRun } from './christmasRun'
import { mergeChristmas, NO_CHRISTMAS, parseChristmas } from './christmasSave'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { EMPTY_SAVE, type Save } from './meta'
import { drawRoster } from './roster'
import { drawWinterBosses, surprisesOf } from './winterBossCast'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import { spawnHazard, updateHazards } from './bosses'
import { killEnemy } from './combat'
import { spawnEnemy } from './enemies'
import { chooseOffer, step } from './game'
import { NO_RANKS } from './meta'
import { moveOf, parseReplay, recordEvent, recordStep, resimulate, startGame, startRecording, TICK, type ReplayStart } from './replay'
import { summarizeRun } from './tally'
import type { Game } from './types'
import { updateWinterBosses } from './winterBosses'

/** The event's first day and one of its second week: the Chefes da Nevasca are the same on both. */
const OPENING = CHRISTMAS.from
const SECOND_WEEK = CHRISTMAS.phases.secondWeek
const NIGHT = CHRISTMAS.phases.night.from

describe('the winter bosses', () => {
  it('take the regular boss slots of a Christmas run: one each, never twice, the same for the same seed', () => {
    const roster = drawRoster(createRng(9))
    for (const seed of [1, 2, 3, 42, 1_734_000_000_000]) {
      const winter = drawWinterBosses(seed)
      expect(drawWinterBosses(seed)).toEqual(winter)
      const drawn = winter.filter((id) => id !== null)
      expect(drawn.length).toBe(Object.keys(WINTER_BOSS.pools).length)
      expect(new Set(drawn).size).toBe(drawn.length)
      EVENTS.forEach((e, i) => {
        const pool = e.kind === 'boss' && 'enemy' in e ? (WINTER_BOSS.pools as Partial<Record<string, readonly string[]>>)[e.enemy] : undefined
        if (pool) expect(pool).toContain(winter[i])
        else expect(winter[i]).toBeNull()
      })
      // Only those slots change (the legendaries keep theirs); doing it again changes nothing.
      const cast = withWinter(roster, OPENING, seed)
      expect(cast.events).toEqual(roster.events.map((id, i) => winter[i] ?? id))
      expect(withWinter(cast, OPENING, seed)).toEqual(cast)
    }
    // Different seeds meet different pairs.
    expect(new Set(Array.from({ length: 40 }, (_, seed) => drawWinterBosses(seed).join())).size).toBeGreaterThan(10)
  })

  it('come from the day the event opens to its last, the same whatever the day; no other run has them', () => {
    const roster = drawRoster(createRng(9))
    const opening = withWinter(roster, OPENING, 5)
    expect(opening.events).not.toEqual(roster.events)
    for (const day of ['2026-12-18', SECOND_WEEK, NIGHT, CHRISTMAS.to]) expect(withWinter(roster, day, 5).events).toEqual(opening.events)
    expect(withWinter(roster, null, 5)).toBe(roster)
    expect(createChristmasRun(5, OPENING)?.blizzard.beaten).toEqual([])
    expect(createChristmasRun(5, '2026-12-11')).toBeNull()
    expect(createChristmasRun(5, null)).toBeNull()
  })

  it('fight as their slot: its wave, its strength', () => {
    for (const [slot, pool] of Object.entries(WINTER_BOSS.pools)) {
      const def: EnemyDef = ENEMIES[slot as keyof typeof ENEMIES]
      for (const id of pool) {
        const boss: EnemyDef = ENEMIES[id]
        expect(bossWaveAt(id), id).toBe(bossWaveAt(slot as keyof typeof ENEMIES))
        expect([boss.boss, boss.hp, boss.damage, boss.xp, boss.mass], id).toEqual([true, def.hp, def.damage, def.xp, def.mass])
        expect(BOSS_PATTERNS[id]?.length, id).toBeGreaterThan(0)
      }
    }
  })

  it('are the ten of the hunt, five a slot; the surprise bosses stay off the checklist', () => {
    expect(WINTER_BOSSES).toHaveLength(10)
    expect(Object.values(WINTER_BOSS.pools).map((p) => p.length)).toEqual([5, 5])
    expect(WINTER_BOSSES.every(isWinterBoss)).toBe(true)
    expect([isWinterBoss(WINTER_BOSS.santa.enemy), isWinterBoss(WINTER_BOSS.bundle.enemy)]).toEqual([false, false])
    expect([isSurpriseBoss(WINTER_BOSS.santa.enemy), isSurpriseBoss(WINTER_BOSS.bundle.enemy), isSurpriseBoss('bearticBoss')]).toEqual([true, true, false])
  })
})

describe('the surprise bosses', () => {
  const seeds = Array.from({ length: 2000 }, (_, i) => i * 7919 + 13)

  it('Delibird Noel is rare, and comes between the first two slots', () => {
    const { santa } = WINTER_BOSS
    const runs = seeds.map((seed) => surprisesOf(seed, false))
    const share = runs.filter((s) => s.length > 0).length / runs.length
    expect(share).toBeGreaterThan(santa.chance * 0.7)
    expect(share).toBeLessThan(santa.chance * 1.3)
    for (const s of runs.flat()) {
      expect(s.enemy).toBe(santa.enemy)
      expect(s.at).toBeGreaterThanOrEqual(santa.at - santa.jitter)
      expect(s.at).toBeLessThanOrEqual(santa.at + santa.jitter)
      expect(s.at + s.wait).toBeLessThan(s.until)
    }
    expect(surprisesOf(42, false)).toEqual(surprisesOf(42, false))
  })

  it("the Christmas Night's guest comes in every run of the night, and only then", () => {
    const { bundle } = WINTER_BOSS
    for (const seed of seeds.slice(0, 200)) {
      const night = surprisesOf(seed, true)
      expect(night.at(-1)?.enemy).toBe(bundle.enemy)
      expect(night.map((s) => s.at)).toEqual([...night.map((s) => s.at)].sort((a, b) => a - b))
      expect(surprisesOf(seed, false).some((s) => s.enemy === bundle.enemy)).toBe(false)
    }
    expect(createChristmasRun(7, NIGHT)?.blizzard.surprises.at(-1)?.enemy).toBe(bundle.enemy)
    expect(createChristmasRun(7, SECOND_WEEK)?.blizzard.surprises.some((s) => s.enemy === bundle.enemy)).toBe(false)
    expect(createChristmasRun(7, OPENING)?.blizzard.surprises.some((s) => s.enemy === bundle.enemy)).toBe(false)
  })

  it('count as a wave between two slots: they arrive after one and run from the next', () => {
    const slots = EVENTS.flatMap((e) => (e.kind === 'boss' ? [e.at] : []))
    for (const s of [WINTER_BOSS.santa, WINTER_BOSS.bundle]) {
      expect(bossWaveAt(s.enemy)).toBe(s.wave)
      const next = slots.find((at) => at > s.wave)!
      const before = slots.filter((at) => at < s.wave).at(-1)!
      expect(s.at - s.jitter).toBeGreaterThan(before)
      expect(s.until).toBeLessThan(next)
      expect(fleesFrom(s.enemy, next)).toBe(true)
      expect(fleesFrom(s.enemy, before)).toBe(false)
    }
  })

  it("keeps the night's guest a secret: no Pokédex slot for it before the night", () => {
    expect(SECRET_ENEMIES).toEqual([WINTER_BOSS.bundle.enemy])
    // Its species is the playable family's (`data/winterFamiliesC.ts`): the Pokédex leaves the slot out until the family's own day.
    const dex = ENEMIES[WINTER_BOSS.bundle.enemy].dex
    expect(secretFamilyDex(previousDay(CHRISTMAS.phases.night.from)).has(dex)).toBe(true)
    expect(secretFamilyDex(CHRISTMAS.phases.night.from).has(dex)).toBe(false)
    expect(GAME_SPECIES.has(ENEMIES.delibirdNoel.dex)).toBe(true)
  })
})

describe('the Caça da Nevasca', () => {
  const beaten = (n: number) => WINTER_BOSSES.slice(0, n)
  const hunting = (n: number): Save => ({ ...EMPTY_SAVE, christmas: { ...NO_CHRISTMAS, hunted: beaten(n) } })

  it("pays presents for each winter boss's first defeat, once", () => {
    const once = recordBlizzardHunt({ ...NO_CHRISTMAS, presents: 10, spent: 4 }, [WINTER_BOSSES[2]!, WINTER_BOSSES[0]!, WINTER_BOSSES[2]!])
    expect(once).toEqual({ ...NO_CHRISTMAS, presents: 10 + 2 * WINTER_BOSS.hunt.presents, spent: 4, hunted: [WINTER_BOSSES[0], WINTER_BOSSES[2]] })
    expect(recordBlizzardHunt(once, [WINTER_BOSSES[0]!])).toBe(once)
    // Delibird Noel, the night's guest and anyone else aren't on the checklist.
    expect(recordBlizzardHunt(once, [WINTER_BOSS.santa.enemy, WINTER_BOSS.bundle.enemy, 'onix'])).toBe(once)
  })

  it('gives the title and the frame once every winter boss fell, each until it was opened', () => {
    expect(blizzardGifts(hunting(WINTER_BOSSES.length - 1))).toEqual([])
    const done = hunting(WINTER_BOSSES.length)
    expect(blizzardHuntDone(done.christmas)).toBe(true)
    const gifts = blizzardGifts(done)
    expect(gifts.map((g) => g.content)).toEqual([...BLIZZARD_REWARDS])
    expect(gifts.every((g) => isGameGift(g.id) && g.reason?.kind === 'blizzardHunt')).toBe(true)
    // The lobby's gift box lists them; an opened one is gone, and the API vouches for it.
    expect(gameGifts(done, CHRISTMAS.grace).map((g) => g.id)).toEqual(expect.arrayContaining(gifts.map((g) => g.id)))
    const opened: Save = { ...done, gifts: [blizzardGiftId(0)] }
    expect(blizzardGifts(opened).map((g) => g.id)).toEqual([blizzardGiftId(1)])
    expect(gameGiftsApplied(opened)).toEqual([{ id: blizzardGiftId(0), content: BLIZZARD_REWARDS[0] }])
    // A save that claims the gift without the hunt has nothing vouched.
    expect(gameGiftsApplied({ ...hunting(3), gifts: [blizzardGiftId(0)] })).toEqual([])
  })

  it('keeps the checklist through a parse and a merge', () => {
    expect(parseChristmas({ presents: 4, spent: 0, hunted: [WINTER_BOSSES[1], 'onix', WINTER_BOSS.santa.enemy, 7, WINTER_BOSSES[1]] })).toEqual({ ...NO_CHRISTMAS, presents: 4, hunted: [WINTER_BOSSES[1]] })
    expect(mergeChristmas({ ...NO_CHRISTMAS, presents: 5, hunted: beaten(1) }, { ...NO_CHRISTMAS, presents: 3, hunted: [WINTER_BOSSES[3]!] }).hunted).toEqual([WINTER_BOSSES[0], WINTER_BOSSES[3]])
  })

  it('shows from the opening through the grace, never before; its bosses come on the event days only', () => {
    expect([CHRISTMAS.teaser, '2026-12-11'].map(blizzardHuntShows)).toEqual([false, false])
    expect([OPENING, SECOND_WEEK, NIGHT, CHRISTMAS.to, CHRISTMAS.grace].map(blizzardHuntShows)).toEqual([true, true, true, true, true])
    expect(blizzardHuntShows('2027-01-05')).toBe(false)
    expect(['2026-12-11', OPENING, CHRISTMAS.to, '2026-12-29', CHRISTMAS.grace].map(blizzardHuntOpen)).toEqual([false, true, true, false, false])
  })
})

describe('the Chefes da Nevasca in a run', () => {
  const START: ReplayStart = { seed: 12, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

  /** A scripted stretch of a run: the stick circles, a card at every pick. */
  const record = (start: ReplayStart, stage: (g: Game) => void, seconds: number) => {
    const view = { ...start.view }
    const g = startGame(start, view)
    stage(g)
    const rec = startRecording(start)
    const end = g.time + seconds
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

  it("brings the night's guest at its time, the same when the API plays the run again", () => {
    const start: ReplayStart = { ...START, christmas: NIGHT }
    // The guest moved to the run's first seconds, before anything else of the schedule (a rift's omen would hold it).
    const due = { ...surprisesOf(start.seed, true).at(-1)!, at: 4, until: 60 }
    const stage = (g: Game) => void (g.christmas!.blizzard.surprises = [due])
    const { g, replay } = record(start, stage, 12)
    expect(g.christmas!.blizzard.surprises).toEqual([])
    const guest = g.enemies.find((e) => e.kind === WINTER_BOSS.bundle.enemy)
    expect(guest?.boss).toBe(true)
    expect(g.bossId).toBe(guest?.id)
    const again = startGame(parseReplay(replay)!.start)
    stage(again)
    const result = resimulate(parseReplay(replay)!, again)
    expect(result).toMatchObject({ time: g.time, kills: g.kills, level: g.player.level })
    expect(again.enemies.map((e) => [e.kind, e.x, e.y])).toEqual(g.enemies.map((e) => [e.kind, e.x, e.y]))
    expect(again.rng()).toBe(g.rng())
  }, 60_000)

  it('gives up a surprise that came due too late, and never draws the rng while it waits', () => {
    const g = startGame({ ...START, christmas: OPENING })
    g.christmas!.blizzard.surprises = [{ enemy: WINTER_BOSS.santa.enemy, at: 100, until: 160, wait: 40, wave: WINTER_BOSS.santa.wave }]
    g.time = 90
    const before = { ...g.rng.state }
    updateWinterBosses(g)
    // Due, but a wave boss still stands: it waits.
    g.time = 110
    g.bossId = 1
    updateWinterBosses(g)
    expect(g.christmas!.blizzard.surprises).toHaveLength(1)
    expect(g.rng.state).toEqual(before)
    g.time = 170
    updateWinterBosses(g)
    expect(g.christmas!.blizzard.surprises).toEqual([])
    expect(g.enemies.some((e) => e.kind === WINTER_BOSS.santa.enemy)).toBe(false)
  })

  it('ticks a fallen winter boss for the hunt, and Delibird Noel leaves its sack', () => {
    const g = startGame({ ...START, christmas: OPENING })
    const presents = () => g.pickups.filter((k) => k.kind === 'present').length
    killEnemy(g, spawnEnemy(g, 'bearticBoss', g.player.x + 200, g.player.y))
    expect(g.christmas!.blizzard.beaten).toEqual(['bearticBoss'])
    expect(summarizeRun(g).winterBosses).toEqual(['bearticBoss'])
    const plain = presents()
    expect(plain).toBe(CHRISTMAS_RUN.presents.boss)
    killEnemy(g, spawnEnemy(g, WINTER_BOSS.santa.enemy, g.player.x + 200, g.player.y))
    expect(presents() - plain).toBe(CHRISTMAS_RUN.presents.boss + WINTER_BOSS.santa.presents)
    // Not on the checklist; the shell hears of both.
    expect(g.christmas!.blizzard.beaten).toEqual(['bearticBoss'])
    expect(g.events.flatMap((e) => (e.kind === 'winterBoss' ? [e.enemy] : []))).toEqual(['bearticBoss', WINTER_BOSS.santa.enemy])
  })

  it('counts nothing outside a Christmas run', () => {
    for (const start of [START, { ...START, halloween: true }]) {
      const g = startGame(start)
      killEnemy(g, spawnEnemy(g, 'bearticBoss', g.player.x + 200, g.player.y))
      expect(summarizeRun(g).winterBosses).toEqual([])
      expect(g.events.some((e) => e.kind === 'winterBoss')).toBe(false)
    }
  })

  it('a kind present heals who stands where it lands, and never hurts', () => {
    const g = startGame({ ...START, christmas: OPENING })
    const p = g.player
    const kind = (x: number) => spawnHazard(g, { kind: 'strike', visual: 'giftKind', x, y: p.y, r: 16, damage: 0, armAt: 0.1, disarmAt: 0.25, ttl: 0.5 })
    p.hp = p.stats.maxHp * 0.5
    kind(p.x + 4)
    for (let i = 0; i < 12; i++) updateHazards(g, TICK)
    expect(p.hp).toBeCloseTo(p.stats.maxHp * (0.5 + WINTER_BOSS.santa.heal), 0)
    expect(g.events.filter((e) => e.kind === 'kindGift')).toEqual([{ kind: 'kindGift', caught: true }])
    // One nobody caught leaves a present where it landed.
    const hp = p.hp
    kind(p.x + 200)
    for (let i = 0; i < 12; i++) updateHazards(g, TICK)
    expect(p.hp).toBe(hp)
    expect(g.pickups.filter((k) => k.kind === 'present')).toHaveLength(1)
  })
})
