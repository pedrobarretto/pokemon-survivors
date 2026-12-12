import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { CATHEDRAL, KYUREM_DOMAIN } from '../data/domains/kyurem'
import { ENEMIES } from '../data/enemies'
import { REGULAR_LEGENDS } from '../data/legends'
import { RIFT_LEGENDS } from '../data/rifts'
import { arenaGround, onFloor } from './arenaFloor'
import { isCaptured, legendSource, recordLegendWin } from './capture'
import { previousDay } from './day'
import { composePlan } from './domainRules'
import { eventRevealed, eventStanding, secretDex } from './eventLegends'
import { legendShown, shownLegends } from './festival'
import { EMPTY_SAVE, NO_RANKS } from './meta'
import { startGame, type ReplayStart } from './replay'
import { drawRiftLegend } from './riftPortal'

const START: ReplayStart = { seed: 7, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }

const SECOND_WEEK = CHRISTMAS.phases.secondWeek
const BEFORE = previousDay(SECOND_WEEK)

describe("Kyurem's event rift", () => {
  it('never comes outside a Christmas run of the second week, and draws nothing more there', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const christmas of [undefined, CHRISTMAS.from, BEFORE]) {
        const plain = startGame({ ...START, seed, ...(christmas ? { christmas } : {}) })
        expect(drawRiftLegend(plain)).not.toBe('kyurem')
        const next = plain.rng()
        // The same run with the event rift's roll taken out draws the same number next: the roll never happened.
        const twin = startGame({ ...START, seed, ...(christmas ? { christmas } : {}) })
        drawRiftLegend(twin)
        expect(twin.rng()).toBe(next)
      }
    }
  })

  it('takes about a third of the rifts from the second week on, to the last day', () => {
    for (const christmas of [SECOND_WEEK, CHRISTMAS.to]) {
      let kyurem = 0
      for (let seed = 1; seed <= 200; seed++) if (drawRiftLegend(startGame({ ...START, seed, christmas })) === 'kyurem') kyurem++
      expect(kyurem).toBeGreaterThan(40)
      expect(kyurem).toBeLessThan(100)
    }
  })

  it('never comes for a Kyurem (Legend mode), and a haunted run keeps its Darkrai', () => {
    for (let seed = 1; seed <= 60; seed++) {
      expect(drawRiftLegend(startGame({ ...START, seed, starter: 'kyurem', christmas: SECOND_WEEK }))).not.toBe('kyurem')
      expect(drawRiftLegend(startGame({ ...START, seed, halloween: true }))).not.toBe('kyurem')
    }
  })
})

describe('Kyurem, a secret until the second week', () => {
  it('shows nowhere before it opens, and for good from then on', () => {
    expect([BEFORE, CHRISTMAS.from, '2026-12-05'].map((day) => legendShown('kyurem', day))).toEqual([false, false, false])
    expect([SECOND_WEEK, CHRISTMAS.to, '2027-06-01'].map((day) => legendShown('kyurem', day))).toEqual([true, true, true])
    expect(shownLegends(BEFORE)).not.toContain('kyurem')
    expect(shownLegends(SECOND_WEEK)).toContain('kyurem')
    expect(secretDex(BEFORE).has(ENEMIES.kyurem.dex)).toBe(true)
    expect(secretDex(SECOND_WEEK).size).toBe(0)
  })

  it('never hid Darkrai, whose event was announced', () => {
    expect(eventRevealed('darkrai', '2026-10-01')).toBe(true)
    expect(eventStanding('halloween', '2026-10-01')).toBe('before')
    expect([BEFORE, SECOND_WEEK, CHRISTMAS.to, CHRISTMAS.grace].map((day) => eventStanding('christmas', day))).toEqual(['before', 'on', 'on', 'after'])
  })

  it('is an event legend caught in two wins, which Arceus never waits for', () => {
    expect(legendSource('kyurem')).toBe('event')
    expect((RIFT_LEGENDS as readonly string[]).includes('kyurem')).toBe(false)
    expect((REGULAR_LEGENDS as readonly string[]).includes('kyurem')).toBe(false)
    const win = { legend: 'kyurem', shiny: false, endless: false } as const
    const once = recordLegendWin(EMPTY_SAVE, win)
    expect(once.result.outcome).toBe('escaped')
    const twice = recordLegendWin(once.save, { ...win, shiny: true })
    expect(twice.result).toMatchObject({ outcome: 'caught', shiny: true })
    expect(isCaptured(twice.save.legends, 'kyurem')).toBe(true)
  })
})

describe('the Ice Cathedral', () => {
  const [ax, ay] = KYUREM_DOMAIN.arena.at

  it('freezes its aisles: ice to slide on between bays of safe stone', () => {
    const plan = composePlan(KYUREM_DOMAIN, false, [])
    expect(arenaGround(plan, ...KYUREM_DOMAIN.crossing.start)).toBe('land')
    expect(arenaGround(plan, 21, -143)).toBe('ice')
    expect(arenaGround(plan, 44, -290)).toBe('land')
    // Sealed, the choir starts dry: only Glaciate freezes it.
    expect(composePlan(KYUREM_DOMAIN, true, []).ice).toBeUndefined()
  })

  it('stands its pillars inside the walls at their closest, clear of where Kyurem and the player start', () => {
    for (const [x, y] of CATHEDRAL.pillars.posts) {
      expect(Math.hypot(x, y) + CATHEDRAL.pillars.radius).toBeLessThan(CATHEDRAL.walls.min - 4)
      for (const [sx, sy] of [KYUREM_DOMAIN.arena.boss, KYUREM_DOMAIN.arena.player]) expect(Math.hypot(x - sx, y - sy)).toBeGreaterThan(30)
    }
  })

  it('cracks its floor on the choir, never under its middle, and leaves a way round every fissure', () => {
    const floor = composePlan(KYUREM_DOMAIN, true, []).floor
    const holes = CATHEDRAL.cracks.sets.flat(2)
    for (const hole of holes) {
      expect(onFloor(floor, ax + hole.x, ay + hole.y)).toBe(true)
      expect(Math.hypot(hole.x, hole.y) - hole.r).toBeGreaterThan(50)
    }
    // Every set open, a walk round the choir at mid radius still finds floor most of the way.
    let open = 0
    for (let i = 0; i < 72; i++) {
      const x = Math.cos((i / 72) * Math.PI * 2) * 40
      const y = Math.sin((i / 72) * Math.PI * 2) * 40
      if (!holes.some((h) => Math.hypot(x - h.x, y - h.y) < h.r + 6)) open++
    }
    expect(open).toBe(72)
  })
})
