import { describe, expect, it } from 'vitest'
import { SNOW, afterRound, allowed, botPick, options, pick, snowFightRules as R, startSnowFight, viewSnowFight, type SnowPick, type SnowState } from './snowFight.rules'

const make: SnowPick = { k: 'make' }
const duck: SnowPick = { k: 'duck' }
const at = (to: number): SnowPick => ({ k: 'throw', to })

/** Plays a whole round: `picks` by seat (null for a seat that's out). */
const round = (s: SnowState, picks: readonly (SnowPick | null)[]): SnowState =>
  picks.reduce<SnowState>((state, p, seat) => {
    if (p === null) return state
    const next = pick(state, seat, p)
    if (!next) throw new Error(`seat ${seat} may not ${JSON.stringify(p)}`)
    return next
  }, s)

/** A state with the seats' hearts and snowballs set. */
const staged = (hearts: readonly number[], balls: readonly number[] = [1, 1, 1, 1]): SnowState => ({
  ...startSnowFight(7),
  seats: hearts.map((h, i) => ({ hearts: h, balls: balls[i]!, tired: false, pick: null })),
})

describe('the Guerra de Neve’s rules', () => {
  it('starts every seat with three hearts and one snowball, all awaited at once', () => {
    const s = startSnowFight(1)
    expect(s.seats).toHaveLength(SNOW.seats)
    expect(s.seats.every((x) => x.hearts === 3 && x.balls === 1 && !x.tired)).toBe(true)
    expect(R.pending(s)).toEqual([0, 1, 2, 3])
  })

  it('plays the round out only once every standing seat has picked', () => {
    let s = startSnowFight(1)
    s = pick(s, 0, at(1))!
    s = pick(s, 2, make)!
    s = pick(s, 3, duck)!
    expect(s.round).toBe(1)
    expect(s.last).toBeNull()
    expect(R.pending(s)).toEqual([1])
    s = pick(s, 1, make)!
    expect(s.round).toBe(2)
    expect(s.last).toMatchObject({ n: 1, hit: [false, true, false, false] })
    expect(s.seats.map((x) => x.hearts)).toEqual([3, 2, 3, 3])
    expect(s.seats.map((x) => x.balls)).toEqual([0, 2, 2, 1])
    expect(R.pending(s)).toEqual([0, 1, 2, 3])
  })

  it('refuses a second pick, a throw without a ball, at itself or at a seat that’s out', () => {
    const s = staged([3, 3, 0, 3], [0, 1, 1, 1])
    expect(pick(s, 0, at(1))).toBeNull()
    expect(pick(s, 1, at(1))).toBeNull()
    expect(pick(s, 1, at(2))).toBeNull()
    expect(pick(s, 2, make)).toBeNull()
    const once = pick(s, 1, at(0))!
    expect(pick(once, 1, make)).toBeNull()
  })

  it('lets a duck dodge every ball, and wastes the balls thrown at it', () => {
    const s = round(startSnowFight(1), [duck, at(0), at(0), at(0)])
    expect(s.seats[0]!.hearts).toBe(3)
    expect(s.last!.hit).toEqual([false, false, false, false])
    expect(s.seats.map((x) => x.balls)).toEqual([1, 0, 0, 0])
  })

  it('takes one heart a round however many balls land', () => {
    const s = round(startSnowFight(1), [make, at(0), at(0), at(0)])
    expect(s.seats[0]!.hearts).toBe(2)
  })

  it('never lets a seat duck two rounds running, nor make a ball with its arms full', () => {
    let s = round(startSnowFight(1), [duck, make, make, make])
    expect(s.seats[0]!.tired).toBe(true)
    expect(allowed(s.seats, 0, duck)).toBe(false)
    expect(pick(s, 0, duck)).toBeNull()
    s = round(s, [make, make, make, make])
    expect(allowed(s.seats, 0, duck)).toBe(true)
    // Seats 1 to 3 hold three now.
    expect(s.seats[1]!.balls).toBe(SNOW.maxBalls)
    expect(pick(s, 1, make)).toBeNull()
    expect(options(s.seats, 1).some((p) => p.k === 'make')).toBe(false)
  })

  it('always leaves a standing seat something to do', () => {
    // Arms full and out of breath: it can still throw.
    const s: SnowState = { ...staged([3, 3, 0, 0], [3, 0, 0, 0]), seats: staged([3, 3, 0, 0], [3, 0, 0, 0]).seats.map((x, i) => (i === 0 ? { ...x, tired: true } : x)) }
    expect(options(s.seats, 0)).toEqual([at(1)])
  })

  it('knocks out a seat with no hearts and ends on the last one standing', () => {
    let s = staged([1, 3, 0, 0])
    s = round(s, [make, at(0), null, null])
    expect(s.last).toMatchObject({ out: [true, false, false, false], back: [false, false, false, false] })
    expect(s.winner).toBe(1)
    expect(R.result(s)).toEqual({ winner: 1, forfeit: null })
    expect(R.pending(s)).toEqual([])
    expect(pick(s, 1, make)).toBeNull()
  })

  it('gets the last ones back up with one heart when they fall together', () => {
    let s = staged([1, 1, 0, 2])
    s = round(s, [at(1), at(0), null, make])
    // Seat 3 still stands: the two that fell stay down.
    expect(s.last!.back).toEqual([false, false, false, false])
    expect(s.winner).toBe(3)
    s = round(staged([1, 1, 0, 0]), [at(1), at(0), null, null])
    expect(s.last).toMatchObject({ out: [true, true, false, false], back: [true, true, false, false] })
    expect(s.seats.map((x) => x.hearts)).toEqual([1, 1, 0, 0])
    expect(s.winner).toBeNull()
    expect(R.pending(s)).toEqual([0, 1])
  })

  it('ends a match nobody finishes on hearts, then snowballs', () => {
    let s = staged([2, 3, 0, 0], [0, 0, 0, 0])
    // Two seats that only ever make and duck in step.
    for (let i = 0; s.winner === null && i < 100; i++) s = round(s, i % 2 === 0 ? [duck, duck, null, null] : [s.seats[0]!.balls < SNOW.maxBalls ? make : at(1), s.seats[1]!.balls < SNOW.maxBalls ? make : at(0), null, null])
    expect(s.winner).not.toBeNull()
    expect(s.round).toBeLessThanOrEqual(SNOW.maxRounds + 1)
  })

  it('shows a seat its own pick and of the others only that they picked', () => {
    let s = startSnowFight(3)
    s = pick(s, 1, at(0))!
    s = pick(s, 2, duck)!
    const mine = viewSnowFight(s, 0)
    expect(mine.pick).toBeNull()
    expect(mine.seats.map((x) => x.chose)).toEqual([false, true, true, false])
    // Nothing of what seats 1 and 2 picked is anywhere in what seat 0, seat 3 or a spectator gets.
    for (const seat of [0, 3, null]) {
      const wire = JSON.stringify(viewSnowFight(s, seat))
      expect(wire).not.toContain('throw')
      expect(wire).not.toContain('duck')
      expect(wire).not.toContain('seed')
    }
    expect(viewSnowFight(s, 1).pick).toEqual(at(0))
    expect(viewSnowFight(s, 2).pick).toEqual(duck)
    // Two states that differ only in what the others picked look the same to seat 0.
    const other = pick(pick(startSnowFight(3), 1, make)!, 2, make)!
    expect(viewSnowFight(other, 0)).toEqual(mine)
    // The round shows once it has played out, to everyone.
    const done = pick(pick(s, 0, make)!, 3, make)!
    expect(viewSnowFight(done, null).last!.picks).toEqual([make, at(0), duck, make])
  })

  it('has the bot pick from its own view alone, so a locked pick never moves it', () => {
    for (let seed = 0; seed < 40; seed++) {
      const a = pick(pick(startSnowFight(seed), 1, at(3))!, 2, duck)!
      const b = pick(pick(startSnowFight(seed), 1, make)!, 2, at(3))!
      expect(R.bot(a, 3, seed * 31)).toEqual(R.bot(b, 3, seed * 31))
    }
  })

  it('has the bot play only moves the rules take, to the end of any match, without a favorite seat', () => {
    const wins = [0, 0, 0, 0]
    const moves = new Set<string>()
    for (let g = 0; g < 300; g++) {
      let s = startSnowFight(g * 7919 + 13)
      for (let k = 0; R.result(s) === null; k++) {
        const seat = R.pending(s)[0]!
        const m = R.bot(s, seat, (g * 104729 + k * 31337) >>> 0)
        moves.add(m.k)
        const next = R.play(s, seat, m)
        expect(next).not.toBeNull()
        s = next!
      }
      expect(s.round).toBeLessThanOrEqual(SNOW.maxRounds + 1)
      wins[s.winner!]!++
    }
    expect([...moves].sort()).toEqual(['duck', 'make', 'throw'])
    // Four equal seats: each wins about a quarter.
    for (const w of wins) expect(w).toBeGreaterThan(45)
  })

  it('never has the bot throw at a seat for being a person: its view names nobody', () => {
    const v = viewSnowFight(startSnowFight(1), 2)
    expect(Object.keys(v).sort()).toEqual(['last', 'pick', 'round', 'seats', 'winner', 'you'])
    expect(botPick(v, 2, 5)).toEqual(botPick({ ...v }, 2, 5))
  })

  it('reads its own views and moves off the wire, and nothing malformed', () => {
    let s = round(startSnowFight(9), [at(1), duck, make, at(0)])
    s = pick(s, 2, at(3))!
    for (const seat of [0, 2, null]) expect(R.parseView(JSON.parse(JSON.stringify(R.view(s, seat))))).toEqual(R.view(s, seat))
    expect(R.parseMove({ k: 'throw', to: 2 })).toEqual(at(2))
    expect(R.parseMove({ k: 'make', to: 2 })).toEqual(make)
    for (const bad of [null, 3, {}, { k: 'throw' }, { k: 'throw', to: 4 }, { k: 'throw', to: 1.5 }, { k: 'hide' }]) expect(R.parseMove(bad)).toBeNull()
    const view = JSON.parse(JSON.stringify(R.view(s, 0)))
    for (const bad of [{ ...view, seats: view.seats.slice(1) }, { ...view, round: 0 }, { ...view, winner: 9 }, { ...view, pick: { k: 'x' } }, { ...view, last: { ...view.last, hit: [true] } }]) expect(R.parseView(bad)).toBeNull()
  })

  it('tells the screen what a round does to the seats, as the rules do', () => {
    let s = staged([1, 1, 2, 3], [1, 1, 0, 3])
    const before = s.seats
    s = round(s, [at(1), at(0), make, duck])
    const shown = afterRound(before, s.last!)
    expect(shown.map((x) => [x.hearts, x.balls, x.tired])).toEqual(s.seats.map((x) => [x.hearts, x.balls, x.tired]))
  })

  it('says which seats are still in the match', () => {
    const s = staged([1, 0, 2, 0])
    expect([0, 1, 2, 3].map((seat) => R.live!(s, seat))).toEqual([true, false, true, false])
  })
})
