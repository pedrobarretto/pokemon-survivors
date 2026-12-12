import { SEASON_ONE } from '../data/seasons'
import { SEASON_ONE_EGGS } from '../data/seasonOneEggs'
import { SEASON_ONE_KITS } from '../data/seasonOneKits'
import { GA_FAMILIES_B } from '../data/gaFamiliesB'
import { MEGA_FAMILIES_B } from '../data/megaFamiliesB'
import { GA_FAMILIES_A } from '../data/gaFamiliesA'
import { CHRISTMAS } from '../data/christmas'
import { SUDOWOODO_CHALLENGE_DAY, WINTER_FAMILIES_D } from '../data/winterFamiliesD'
import { describe, expect, it } from 'vitest'
import { createRng } from '../engine/rng'
import { isExclusiveFamily, PLAYABLE_IDS } from '../data/hatchlings'
import { BAG_ITEM_IDS } from '../data/shop'
import { challengeOpen, challengeProblem, challengeStart, dailyChallenge, ribbonsDue } from './challenge'
import { testDriveOf } from './christmasChallenge'
import { addDays, previousDay } from './day'
import { chooseOffer, step } from './game'
import { NO_RANKS } from './meta'
import { outbreakOf } from './outbreak'
import { parseReplay, recordEvent, recordStep, resimulate, startGame, startRecording, TICK } from './replay'

const DAY = '2026-10-15'
const VIEW = { w: 480, h: 270 }

describe('dailyChallenge', () => {
  it('is the same for everyone on a day, with the day’s outbreak', () => {
    expect(dailyChallenge(DAY)).toEqual(dailyChallenge(DAY))
    expect(dailyChallenge(DAY).outbreak).toBe(outbreakOf(DAY))
    expect(dailyChallenge(DAY).seed).not.toBe(dailyChallenge(previousDay(DAY)).seed)
  })

  it('gives every playable Pokémon its day once per cycle, egg families included and the exclusive eggs’ families aside', () => {
    const pool = PLAYABLE_IDS.filter((id) => (!isExclusiveFamily(id) || id === 'kabuto') && !(id in SEASON_ONE_EGGS) && !(id in SEASON_ONE_KITS) && !(id in GA_FAMILIES_B) && !(id in GA_FAMILIES_A) && !(id in MEGA_FAMILIES_B) && !(id in WINTER_FAMILIES_D))
    let day = '2026-01-01'
    const days: string[] = []
    // A whole cycle starts at a multiple of its length in days since 1970.
    while (days.length < pool.length * 2) days.push((day = previousDay(day)))
    const starters = days.map((d) => dailyChallenge(d).starter)
    const counts = new Map(starters.map((s) => [s, starters.filter((x) => x === s).length]))
    expect(new Set(starters)).toEqual(new Set(pool))
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(3)
  })

  it('draws the new egg families from Temporada 1 on, and only then', () => {
    const newFamilies = (from: string, days: number) => {
      let day = from
      const seen = Array.from({ length: days }, () => dailyChallenge((day = previousDay(day))).starter)
      return seen.filter((s) => s in SEASON_ONE_EGGS || s in SEASON_ONE_KITS || s in GA_FAMILIES_A)
    }
    expect(newFamilies(SEASON_ONE.challengeDay, 300)).toEqual([])
    expect(newFamilies('2027-11-16', 300).length).toBeGreaterThan(0)
  })

  it('keeps the Pokémon each day had before the exclusive families came', () => {
    // Pinned from before the exclusive eggs (Haunted, Kecleon): leaving their families out of the pool keeps every day's draw.
    expect(['2026-10-21', '2026-10-24', '2026-11-02'].map((d) => dailyChallenge(d).starter)).toEqual(['larvitar', 'roggenrola', 'honedge'])
  })

  it('keeps the Pokémon each Temporada 1 day had', () => {
    // Pinned: any change to the pool's size reshuffles every day from the season on, the day being played too.
    // A family leaving the draw goes in `KEPT_IN`; one joining it needs a pool of its own from a later day.
    const days = ['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22']
    expect(days.map((d) => dailyChallenge(d).starter)).toEqual(['finizen', 'chespin', 'wimpod', 'fennekin', 'happiny'])
  })

  it('keeps every day up to the end of Natal 2026 as it was before Bonsly’s line joined the Rare Egg', () => {
    // Pinned from before the family left the Ovo de Natal: one more in the pool would have reshuffled every day from Temporada 1 on.
    const days = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']
    expect(days.map((d) => dailyChallenge(d).starter)).toEqual(['tinkatink', 'machop', 'slakoth', 'rookidee', 'toxel', 'mudkip'])
    // The event's days play the test drive, whatever the pool.
    for (let day: string = CHRISTMAS.from; day <= CHRISTMAS.to; day = addDays(day, 1)) expect(dailyChallenge(day).starter).toBe(testDriveOf(day)?.family)
    // No day before the family's own draws it, from the season's first on.
    for (let day: string = SEASON_ONE.challengeDay; day < SUDOWOODO_CHALLENGE_DAY; day = addDays(day, 1)) expect(dailyChallenge(day).starter in WINTER_FAMILIES_D).toBe(false)
  })

  it('draws Bonsly’s line from the day after Natal 2026 ends', () => {
    expect(SUDOWOODO_CHALLENGE_DAY).toBe(addDays(CHRISTMAS.to, 1))
    // Pinned: the pool with the family, from its first day.
    expect([0, 1, 2].map((i) => dailyChallenge(addDays(SUDOWOODO_CHALLENGE_DAY, i)).starter)).toEqual(['trapinch', 'honedge', 'vulpix'])
    // Its day comes once a cycle, like any regular egg's family.
    const drawn = Array.from({ length: 2 * PLAYABLE_IDS.length }, (_, i) => dailyChallenge(addDays(SUDOWOODO_CHALLENGE_DAY, i)).starter)
    expect(drawn).toContain('bonsly')
    expect(drawn.filter((s) => s === 'bonsly').length).toBeLessThanOrEqual(3)
  })

  it('keeps the past Nightmares and draws none after `nightmareUntil`, every other day as it was', () => {
    // Pinned: the days already played keep their difficulty, so their runs still check.
    expect(['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-30'].map((d) => dailyChallenge(d).difficulty)).toEqual(['nightmare', 'nightmare', 'hard', 'normal'])
    let day = '2027-10-29'
    const later: string[] = []
    while ((day = previousDay(day)) > '2026-10-28') later.push(day)
    expect(later.map((d) => dailyChallenge(d).difficulty)).not.toContain('nightmare')
    expect(dailyChallenge('2026-10-31').difficulty).toBe('hard')
  })
})

describe('challengeProblem', () => {
  const start = challengeStart(dailyChallenge(DAY), VIEW, false)

  it('takes the day’s challenge, shiny colors or not', () => {
    expect(challengeProblem(start, DAY)).toBeNull()
    expect(challengeProblem({ ...start, shiny: true }, DAY)).toBeNull()
  })

  it('refuses upgrades, Bag items and the lucky egg', () => {
    expect(challengeProblem({ ...start, ranks: { ...NO_RANKS, protein: 1 } }, DAY)).toBe('ranks')
    expect(challengeProblem({ ...start, ranks: { ...NO_RANKS, shinyCharm: 3 } }, DAY)).toBe('ranks')
    for (const id of BAG_ITEM_IDS) expect(challengeProblem({ ...start, bag: [id] }, DAY)).toBe('items')
    expect(challengeProblem({ ...start, luckyEgg: true }, DAY)).toBe('items')
  })

  it('refuses another seed, Pokémon, difficulty, outbreak or day', () => {
    const other = PLAYABLE_IDS.find((id) => id !== start.starter)!
    expect(challengeProblem({ ...start, seed: start.seed + 1 }, DAY)).toBe('seed')
    expect(challengeProblem({ ...start, starter: other }, DAY)).toBe('starter')
    expect(challengeProblem({ ...start, difficulty: start.difficulty === 'normal' ? 'hard' : 'normal' }, DAY)).toBe('difficulty')
    expect(challengeProblem({ ...start, outbreak: null }, DAY)).toBe('outbreak')
    expect(challengeProblem(start, previousDay(DAY))).not.toBeNull()
  })
})

describe('a challenge replay', () => {
  it('re-simulates to the same run', () => {
    const start = challengeStart(dailyChallenge(DAY), VIEW, false)
    const view = { ...VIEW }
    const g = startGame(start, view)
    const rec = startRecording(start)
    const bot = createRng(5)
    let angle = 0
    while (g.time < 30 && g.phase !== 'gameover') {
      if (g.phase === 'levelup') {
        const i = Math.floor(bot() * g.player.offers.length)
        recordEvent(rec, ['offer', i])
        chooseOffer(g, g.player.offers[i]!)
        continue
      }
      angle += (bot() - 0.5) * 0.2
      const special = rec.tick % 240 === 0
      if (special) recordEvent(rec, ['special'])
      step(g, { move: recordStep(rec, view, { x: Math.cos(angle), y: Math.sin(angle) }), special, mega: false, lunge: false }, TICK)
    }
    const replay = parseReplay(JSON.parse(JSON.stringify(rec.replay)))!
    expect(challengeProblem(replay.start, DAY)).toBeNull()
    expect(resimulate(replay)).toEqual({ time: g.time, kills: g.kills, level: g.player.level, branch: g.player.branch, phase: g.phase, stuck: false })
  })
})

describe('the challenge clock', () => {
  it('opens on its day and for a few minutes past midnight', () => {
    expect(challengeOpen(DAY, new Date('2026-10-15T15:00:00-03:00'))).toBe(true)
    expect(challengeOpen(DAY, new Date('2026-10-16T00:05:00-03:00'))).toBe(true)
    expect(challengeOpen(DAY, new Date('2026-10-16T00:30:00-03:00'))).toBe(false)
    expect(challengeOpen('2026-10-16', new Date('2026-10-15T23:00:00-03:00'))).toBe(false)
  })

  it('sends a day’s ribbons a few hours after it ends', () => {
    expect(ribbonsDue(DAY, new Date('2026-10-15T23:59:00-03:00'))).toBe(false)
    expect(ribbonsDue(DAY, new Date('2026-10-16T01:00:00-03:00'))).toBe(false)
    expect(ribbonsDue(DAY, new Date('2026-10-16T03:00:00-03:00'))).toBe(true)
    expect(ribbonsDue(DAY, new Date('2026-10-18T01:00:00-03:00'))).toBe(true)
  })
})
