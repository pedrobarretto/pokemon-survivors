import { describe, expect, it } from 'vitest'
import { NEW_YEAR } from '../data/newYear'
import { billOf, createMove, digitAt, eachLightShell, figureOf, LIFE, lightShell, partyMove, RISE, SHOW_SHELLS, skyFloor, SPARK_CAP, sparksOf, stageFor, underYear, YEAR_COLS, yearDots, yearSparks, type ShowDetail } from './newYearShow'

/** The views the lobby has: a computer, a phone upright and on its side (view px), with what each keeps at its top and where its cast begins. */
const VIEWS = [
  { w: 640, h: 360, top: 35, floor: 200 },
  { w: 196, h: 422, top: 31, floor: 238 },
  { w: 422, h: 196, top: 28, floor: 104 },
] as const

describe("New Year's show", () => {
  it('fits its minute: the first shells burst at midnight, the last burns out before the light hours', () => {
    expect(SHOW_SHELLS[0]!.at).toBe(0)
    for (const [i, s] of SHOW_SHELLS.entries()) {
      expect(s.at).toBeGreaterThanOrEqual(SHOW_SHELLS[i - 1]?.at ?? 0)
      expect(s.at + LIFE[s.kind]).toBeLessThanOrEqual(NEW_YEAR.show.length)
    }
    // The opening rockets climb inside the countdown.
    expect(RISE).toBeLessThan(NEW_YEAR.countdown)
  })

  it('leaves the sky to the year as it forms', () => {
    const forming = SHOW_SHELLS.filter((s) => s.at + LIFE[s.kind] > digitAt(0) - 0.5 && s.at < digitAt(3) + 1)
    expect(forming).toEqual([])
    // And nothing in the finale bursts in front of the digits: low, or out at the sides.
    for (const s of SHOW_SHELLS) if (s.at > NEW_YEAR.show.digits && s.at < NEW_YEAR.show.fall) expect(s.y >= 0.65 || Math.abs(s.x) >= 0.8).toBe(true)
  })

  it('writes the year in sparks', () => {
    const dots = yearDots()
    expect(new Set(dots.map((d) => d.digit)).size).toBe(4)
    expect(Math.max(...dots.map((d) => d.col))).toBe(YEAR_COLS - 1)
    expect(dots.length).toBeLessThan(200)
  })

  it('stands the year and its words between the top bar and the cast on every screen', () => {
    for (const { w, h, top, floor } of VIEWS) {
      const s = stageFor(w, h, top, floor)
      expect(s.yearTop).toBeGreaterThanOrEqual(top)
      expect(underYear(s)).toBeGreaterThan(s.yearTop)
      expect(skyFloor(s)).toBeLessThanOrEqual(floor + 2)
      expect(s.left).toBeGreaterThanOrEqual(0)
      expect(s.left * 2 + YEAR_COLS * s.cell).toBeLessThanOrEqual(w + 1)
      // Still readable on the smallest.
      expect(s.cell).toBeGreaterThanOrEqual(4)
    }
  })

  it('draws each figure inside its reach, with sparks to spare', () => {
    for (const kind of ['star', 'heart', 'ball', 'pikachu'] as const)
      for (const dense of [false, true]) {
        const dots = figureOf(kind, dense)!
        expect(dots.length).toBeGreaterThan(30)
        expect(dots.length).toBeLessThan(260)
        for (const d of dots) expect(Math.hypot(d.x, d.y)).toBeLessThan(1.5)
      }
    expect(figureOf('peony', false)).toBeNull()
  })

  it('shows every shell in full detail, on a computer and on a phone', () => {
    for (const dense of [false, true]) expect(billOf({ cap: SPARK_CAP.full, share: 1, dense })).not.toContain(false)
  })

  it('never asks a frame for more sparks than it holds: a shell on the bill is whole to its end', () => {
    /** Full detail on both screens, lean, and lean in safe mode's last level. */
    const details: ShowDetail[] = [
      { cap: SPARK_CAP.full, share: 1, dense: true },
      { cap: SPARK_CAP.full, share: 1, dense: false },
      { cap: SPARK_CAP.lean, share: 0.55, dense: false },
      { cap: Math.round(SPARK_CAP.lean / 3), share: 0.55 / 3, dense: false },
    ]
    for (const d of details) {
      const bill = billOf(d)
      for (let t = 0; t < NEW_YEAR.show.length; t += 0.05) {
        const shells = SHOW_SHELLS.reduce((sum, s, i) => (bill[i] && t >= s.at && t <= s.at + LIFE[s.kind] ? sum + sparksOf(s, d) : sum), 0)
        // The year always shows, whatever the cap: only the shells give way to it.
        if (shells > 0) expect(shells + yearSparks(t)).toBeLessThanOrEqual(d.cap)
      }
    }
    // A lean frame keeps most of the show, its midnight and its figures.
    const lean = billOf(details[2]!)
    expect(lean.filter(Boolean).length).toBeGreaterThan(SHOW_SHELLS.length * 0.75)
    for (const kind of ['star', 'heart', 'ball', 'pikachu'] as const) expect(SHOW_SHELLS.some((s, i) => s.kind === kind && lean[i])).toBe(true)
    for (const [i, s] of SHOW_SHELLS.entries()) if (s.at < 1) expect(lean[i]).toBe(true)
  })
})

describe("the day's light fireworks", () => {
  it('never have more than a few shells up, all day long', () => {
    let most = 0
    let shells = 0
    for (let t = 0; t < 86_400; t += 7.3) {
      let up = 0
      eachLightShell(t, 86_400 - t, () => up++)
      most = Math.max(most, up)
      shells += up
    }
    expect(most).toBeLessThanOrEqual(4)
    expect(shells).toBeGreaterThan(1000)
  })

  it('burn out before the day ends: none is left in the sky at midnight', () => {
    for (let left = 6; left >= 0; left -= 0.1) {
      const t = 86_400 - left
      eachLightShell(t, left, (s) => expect(s.at + LIFE[s.kind]).toBeLessThanOrEqual(86_400 + 1e-6))
    }
    let last = 0
    eachLightShell(86_399.99, 0.01, () => last++)
    expect(last).toBe(0)
  })

  it('are the same for a slot whenever it is asked', () => {
    for (let slot = 0; slot < 50; slot++) expect(lightShell(slot)).toEqual(lightShell(slot))
    expect(lightShell(-1)).toBeNull()
  })
})

describe('the party', () => {
  it('has everyone hopping on a beat of their own, back on the ground in between', () => {
    const move = createMove()
    const lifts = Array.from({ length: 12 }, (_, id) => partyMove(id, { t: 10, lively: true }, move).lift)
    expect(new Set(lifts).size).toBeGreaterThan(2)
    let grounded = 0
    let cheers = 0
    for (let t = 0; t < 60; t += 0.05) {
      partyMove(3, { t, lively: true }, move)
      expect(move.lift).toBeGreaterThanOrEqual(0)
      expect(move.lift).toBeLessThanOrEqual(8)
      if (move.lift === 0) grounded++
      if (move.emote) cheers++
    }
    expect(grounded).toBeGreaterThan(300)
    expect(cheers).toBeGreaterThan(100)
  })

  it('calms down in the light hours', () => {
    const move = createMove()
    let lively = 0
    let light = 0
    for (let t = 0; t < 120; t += 0.05) {
      if (partyMove(3, { t, lively: true }, move).lift > 0) lively++
      if (partyMove(3, { t, lively: false }, move).lift > 0) light++
    }
    expect(light).toBeLessThan(lively / 2)
  })
})
