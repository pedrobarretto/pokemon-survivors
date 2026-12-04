import { describe, expect, it } from 'vitest'
import { BOSS_PATTERNS } from '../data/bosses'
import { CHRISTMAS, WINTER_BOSSES } from '../data/christmas'
import { ENEMIES, type EnemyDef } from '../data/enemies'
import { GAME_SPECIES } from '../data/species'
import { bossWaveAt, EVENTS, fleesFrom } from '../data/waves'
import { isSurpriseBoss, isWinterBoss, SECRET_ENEMIES, WINTER_BOSS } from '../data/winterBosses'
import { createRng } from '../engine/rng'
import { BLIZZARD_REWARDS, blizzardGiftId, blizzardGifts, blizzardHuntDone, blizzardHuntShows, recordBlizzardHunt } from './blizzardHunt'
import { withWinter } from './christmasCast'
import { createChristmasRun } from './christmasRun'
import { mergeChristmas, NO_CHRISTMAS, parseChristmas } from './christmasSave'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { EMPTY_SAVE, type Save } from './meta'
import { drawRoster } from './roster'
import { drawWinterBosses, surprisesOf } from './winterBossCast'

const BEFORE = '2026-12-18'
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
      const cast = withWinter(roster, SECOND_WEEK, seed)
      expect(cast.events).toEqual(roster.events.map((id, i) => winter[i] ?? id))
      expect(withWinter(cast, SECOND_WEEK, seed)).toEqual(cast)
    }
    // Different seeds meet different pairs.
    expect(new Set(Array.from({ length: 40 }, (_, seed) => drawWinterBosses(seed).join())).size).toBeGreaterThan(10)
  })

  it('wait for the second week: before it a Christmas run keeps the bosses everyone has', () => {
    const roster = drawRoster(createRng(9))
    expect(withWinter(roster, BEFORE, 5).events).toEqual(roster.events)
    expect(withWinter(roster, CHRISTMAS.from, 5).events).toEqual(roster.events)
    expect(withWinter(roster, CHRISTMAS.to, 5).events).not.toEqual(roster.events)
    expect(createChristmasRun(5, BEFORE)).not.toHaveProperty('blizzard')
    expect(createChristmasRun(5, SECOND_WEEK)?.blizzard?.beaten).toEqual([])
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
    expect(createChristmasRun(7, NIGHT)?.blizzard?.surprises.at(-1)?.enemy).toBe(bundle.enemy)
    expect(createChristmasRun(7, SECOND_WEEK)?.blizzard?.surprises.some((s) => s.enemy === bundle.enemy)).toBe(false)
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

  it("keeps the night's guest a secret: no Pokédex slot for it", () => {
    expect(SECRET_ENEMIES).toEqual([WINTER_BOSS.bundle.enemy])
    expect(GAME_SPECIES.has(ENEMIES[WINTER_BOSS.bundle.enemy].dex)).toBe(false)
    expect(GAME_SPECIES.has(ENEMIES.delibirdNoel.dex)).toBe(true)
  })
})

describe('the Caça da Nevasca', () => {
  const beaten = (n: number) => WINTER_BOSSES.slice(0, n)
  const hunting = (n: number): Save => ({ ...EMPTY_SAVE, christmas: { ...NO_CHRISTMAS, hunted: beaten(n) } })

  it("pays presents for each winter boss's first defeat, once", () => {
    const once = recordBlizzardHunt({ presents: 10, spent: 4, hunted: [] }, [WINTER_BOSSES[2]!, WINTER_BOSSES[0]!, WINTER_BOSSES[2]!])
    expect(once).toEqual({ presents: 10 + 2 * WINTER_BOSS.hunt.presents, spent: 4, hunted: [WINTER_BOSSES[0], WINTER_BOSSES[2]] })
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
    expect(parseChristmas({ presents: 4, spent: 0, hunted: [WINTER_BOSSES[1], 'onix', WINTER_BOSS.santa.enemy, 7, WINTER_BOSSES[1]] })).toEqual({ presents: 4, spent: 0, hunted: [WINTER_BOSSES[1]] })
    expect(mergeChristmas({ presents: 5, spent: 0, hunted: beaten(1) }, { presents: 3, spent: 0, hunted: [WINTER_BOSSES[3]!] }).hunted).toEqual([WINTER_BOSSES[0], WINTER_BOSSES[3]])
  })

  it('shows from the second week through the grace, never before', () => {
    expect([CHRISTMAS.teaser, CHRISTMAS.from, BEFORE].map(blizzardHuntShows)).toEqual([false, false, false])
    expect([SECOND_WEEK, NIGHT, CHRISTMAS.to, CHRISTMAS.grace].map(blizzardHuntShows)).toEqual([true, true, true, true])
    expect(blizzardHuntShows('2027-01-05')).toBe(false)
  })
})
