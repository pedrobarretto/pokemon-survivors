import { describe, expect, it } from 'vitest'
import { MINIGAMES } from '../../data/minigames'
import { addDays } from '../../game/day'
import { ICE, cellAt, iceMedal, icePuzzle, iceResult, iceScore, iceScoreFits, iceSolution, movesToExit, slide, type Cell, type IceDir, type IcePuzzle } from './iceSlide.rules'

/** `n` Brasília days from `from` on. */
const daysFrom = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

/** Plays `moves` from the start as the screen does; where it ends and how many of them moved. */
const play = (p: IcePuzzle, moves: readonly IceDir[]) => {
  let at: Cell = p.start
  let moved = 0
  for (const dir of moves) {
    const end = slide(p, at, dir).at(-1)
    if (!end) continue
    at = end
    moved += 1
  }
  return { at, moved }
}

/** A grid from rows of `#` rock, `.` ice, `o` snow and `E` the way out. */
const grid = (rows: readonly string[]) => {
  const cells = rows.flatMap((row) => [...row].map((c) => (c === '#' ? 'rock' : c === 'E' ? 'exit' : c === 'o' ? 'snow' : 'ice') as 'rock' | 'exit' | 'snow' | 'ice'))
  const y = rows.findIndex((row) => row.includes('E'))
  return { w: rows[0]!.length, h: rows.length, cells, exit: { x: y < 0 ? 0 : rows[y]!.indexOf('E'), y: Math.max(0, y) } }
}

describe('sliding on the ice', () => {
  const g = grid(['#####', '#...#', '#.o.E', '#...#', '#####'])

  it('slides until a rock, stopping on the last ice before it', () => {
    expect(slide(g, { x: 1, y: 1 }, 'right')).toEqual([{ x: 2, y: 1 }, { x: 3, y: 1 }])
    expect(slide(g, { x: 1, y: 1 }, 'down').at(-1)).toEqual({ x: 1, y: 3 })
  })

  it('stops on the first snow, and on the way out', () => {
    expect(slide(g, { x: 1, y: 2 }, 'right').at(-1)).toEqual({ x: 2, y: 2 })
    expect(slide(g, { x: 2, y: 2 }, 'right').at(-1)).toEqual({ x: 4, y: 2 })
  })

  it('makes no move against a rock', () => {
    expect(slide(g, { x: 1, y: 1 }, 'up')).toEqual([])
    expect(slide(g, { x: 1, y: 1 }, 'left')).toEqual([])
  })

  it('counts the fewest moves out from every cell, -1 where there is none', () => {
    const moves = movesToExit(g)
    expect(moves[2 * g.w + 2]).toBe(1)
    expect(moves[1 * g.w + 2]).toBe(2)
    // From the corner every slide passes the snow's row by: no way out.
    expect(moves[1 * g.w + 1]).toBe(-1)
    // Boxed in by rocks on a grid with no way to its exit.
    const closed = grid(['#####', '#.#.E', '#####'])
    expect(movesToExit(closed)[1 * closed.w + 1]).toBe(-1)
  })
})

describe("the day's puzzle", () => {
  // Every day of the event and its grace, and two years on: no day's draw may leave the players without a way out.
  const days = daysFrom('2026-12-01', 800)

  it('always has a way out, in the fewest moves it says', () => {
    for (const day of days) {
      const p = icePuzzle(day)
      const solution = iceSolution(p)
      expect(solution, day).not.toBeNull()
      const { at, moved } = play(p, solution!)
      expect(at, day).toEqual(p.exit)
      expect(moved, day).toBe(p.par)
      expect(solution!.length, day).toBe(p.par)
      expect(p.par, day).toBeGreaterThanOrEqual(7)
      expect(p.par, day).toBeLessThanOrEqual(12)
    }
  }, 60_000)

  it('is no shorter by any other way: every solve one move under par fails', () => {
    // A breadth-first walk of the first days, from the start: nothing reaches the way out in fewer moves than par.
    for (const day of days.slice(0, 60)) {
      const p = icePuzzle(day)
      let frontier: Cell[] = [p.start]
      const seen = new Set([p.start.y * p.w + p.start.x])
      for (let move = 1; move < p.par; move++) {
        const next: Cell[] = []
        for (const at of frontier)
          for (const dir of ['up', 'right', 'down', 'left'] as const) {
            const end = slide(p, at, dir).at(-1)
            if (!end || seen.has(end.y * p.w + end.x)) continue
            expect(cellAt(p, end.x, end.y), `${day} in ${move}`).not.toBe('exit')
            seen.add(end.y * p.w + end.x)
            next.push(end)
          }
        frontier = next
      }
    }
  })

  it('is well formed: a ring of rock with one gap, the start on snow inside it', () => {
    for (const day of days.slice(0, 120)) {
      const p = icePuzzle(day)
      expect([p.w, p.h]).toEqual([ICE.w, ICE.h])
      const rim = p.cells.filter((_, i) => i % p.w === 0 || i % p.w === p.w - 1 || i < p.w || i >= p.w * (p.h - 1))
      expect(rim.filter((c) => c === 'exit').length, day).toBe(1)
      expect(rim.every((c) => c === 'rock' || c === 'exit'), day).toBe(true)
      expect(cellAt(p, p.exit.x, p.exit.y), day).toBe('exit')
      expect(cellAt(p, p.start.x, p.start.y), day).toBe('snow')
      expect(p.start.x > 0 && p.start.x < p.w - 1 && p.start.y > 0 && p.start.y < p.h - 1, day).toBe(true)
    }
  })

  it('is the same puzzle every time it is asked for, and another the next day', () => {
    const a = icePuzzle('2026-12-12')
    expect(icePuzzle('2026-12-12')).toEqual(a)
    expect(icePuzzle('2026-12-13').cells).not.toEqual(a.cells)
  })
})

describe('the score', () => {
  it('ranks by moves over the minimum, then by time', () => {
    expect(iceScore(9, 9, 40)).toBeGreaterThan(iceScore(10, 9, 5))
    expect(iceScore(9, 9, 20)).toBeGreaterThan(iceScore(9, 9, 21))
    // The same standing on a harder day's puzzle: the boards of a week compare days.
    expect(iceScore(12, 12, 30)).toBe(iceScore(7, 7, 30))
  })

  it('reads back as it was packed', () => {
    expect(iceResult(iceScore(11, 9, 34.8))).toEqual({ over: 2, secs: 34 })
    expect(iceResult(iceScore(9, 9, 5000))).toEqual({ over: 0, secs: 999 })
  })

  it("never passes the game's top score, and fits only a game that lasted its seconds", () => {
    expect(iceScore(7, 7, 0)).toBeLessThanOrEqual(MINIGAMES.iceSlide.maxScore)
    expect(iceScoreFits(iceScore(9, 9, 12), 15_000)).toBe(true)
    expect(iceScoreFits(iceScore(9, 9, 12), 8_000)).toBe(false)
    expect(iceScoreFits(MINIGAMES.iceSlide.maxScore + 1000, 60_000)).toBe(false)
  })

  it('gives gold only at the minimum', () => {
    expect([0, 1, 2, 3].map(iceMedal)).toEqual(['gold', 'silver', 'silver', 'bronze'])
  })
})
