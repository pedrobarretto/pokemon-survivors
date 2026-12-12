import { describe, expect, it } from 'vitest'
import { REALM_ROOMS } from '../data/realmMap'
import { REALM } from '../net/realm'
import { NATAL_LAYOUT } from '../render/realmNatalLayout'
import { blocked, createWalker, inside, report, walk, type Ground } from './interp'
import { createGlide, FENCE, gateAt, inFence, onIce, RINK, RINK_SOLIDS, skate, SKATE, stride, wayTo } from './rink'

/** The pier as the walker reads it while the winter is up: the room's own solids and the decoration's, the fence among them. */
const pier: Ground = { w: REALM_ROOMS.pier.w, h: REALM_ROOMS.pier.h, solid: [...REALM_ROOMS.pier.solid, ...NATAL_LAYOUT.pier.solids] }
/** The ice alone, nothing round it. */
const open: Ground = { w: 640, h: 480, solid: [] }

const DT = 1 / 60
const still = { x: 0, y: 0 }

/** A deterministic stream of pushes: a new heading every so often, sometimes none. */
const pushes = (seed: number) => {
  let s = seed
  const next = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
  let held = { x: 0, y: 0 }
  let left = 0
  return () => {
    if (left-- <= 0) {
      left = 10 + Math.floor(next() * 80)
      const a = next() * Math.PI * 2
      held = next() < 0.2 ? { x: 0, y: 0 } : { x: Math.cos(a), y: Math.sin(a) }
    }
    return held
  }
}

describe('the rink', () => {
  it('lies inside the pier, its fence round the ice with a gate on three sides', () => {
    expect(onIce(RINK.at.x, RINK.at.y)).toBe(true)
    expect(onIce(RINK.at.x + RINK.rx + 1, RINK.at.y)).toBe(false)
    for (const run of FENCE) {
      expect(run.length).toBeGreaterThan(3)
      for (const p of run) {
        expect(onIce(p.x, p.y)).toBe(false)
        expect(inside(pier, p.x, p.y)).toBe(true)
      }
    }
    for (const g of RINK.gates) {
      const mid = gateAt(g.id)
      expect(blocked(pier, mid.x, mid.y), g.id).toBe(false)
      expect(blocked(pier, gateAt(g.id, 12).x, gateAt(g.id, 12).y), g.id).toBe(false)
      expect(blocked(pier, gateAt(g.id, -12).x, gateAt(g.id, -12).y), g.id).toBe(false)
    }
  })

  it('has no gap in its fence a trainer could slip through', () => {
    for (const [i, s] of RINK_SOLIDS.entries()) {
      if (s.kind !== 'oval') continue
      const others = RINK_SOLIDS.filter((_, j) => j !== i).map((o) => (o.kind === 'oval' ? Math.hypot(o.x - s.x, o.y - s.y) : Infinity))
      // Each bead touches a neighbor, or stands at a gate's edge with the gate's width to the next.
      expect(Math.min(...others)).toBeLessThanOrEqual(8)
    }
  })
})

describe('skating', () => {
  it("never goes faster than a walk, whatever is pushed, so the relay's speed check lets every glide through", () => {
    for (const seed of [1, 2, 3]) {
      const w = createWalker(RINK.at.x, RINK.at.y)
      const g = createGlide()
      const push = pushes(seed)
      // The relay's walk budget (`MOVE` in `relay/src/realm.ts`): a second's worth of speed × slack banked, each report spending its length.
      const rate = REALM.speed * REALM.speedSlack
      let bank = rate * 0.5
      let last = { x: Math.round(w.x), y: Math.round(w.y) }
      let lastAt = 0
      for (let i = 1; i <= 60 * 40; i++) {
        const was = { x: w.x, y: w.y }
        skate(w, push(), DT, open, g)
        expect(Math.hypot(w.x - was.x, w.y - was.y)).toBeLessThanOrEqual(SKATE.max * DT + 1e-6)
        const sent = report(w, i * DT * 1000)
        if (!sent) continue
        bank = Math.min(rate, bank + (rate * (i * DT * 1000 - lastAt)) / 1000)
        const dist = Math.hypot(sent.x - last.x, sent.y - last.y)
        expect(dist).toBeLessThanOrEqual(bank + 2)
        bank -= dist
        last = sent
        lastAt = i * DT * 1000
      }
    }
  })

  it('keeps inside the fence and the room, leaving the ice only through a gate', () => {
    for (const seed of [4, 5, 6, 7]) {
      const w = createWalker(RINK.at.x, RINK.at.y)
      const g = createGlide()
      const push = pushes(seed)
      for (let i = 0; i < 60 * 60; i++) {
        const was = { x: w.x, y: w.y }
        stride(w, push(), DT, pier, g)
        expect(inside(pier, w.x, w.y)).toBe(true)
        expect(blocked(pier, w.x, w.y)).toBe(false)
        if (inFence(was.x, was.y) === inFence(w.x, w.y)) continue
        // It crossed the fence's line: at a gate.
        const nearest = Math.min(...RINK.gates.map((gate) => Math.hypot(gateAt(gate.id).x - w.x, gateAt(gate.id).y - w.y)))
        expect(nearest).toBeLessThan(RINK.gate)
      }
    }
  })

  it('coasts to a stand when nothing pushes it', () => {
    const w = createWalker(RINK.at.x - 60, RINK.at.y)
    const g = createGlide()
    for (let i = 0; i < 90; i++) skate(w, { x: 1, y: 0 }, DT, open, g)
    expect(Math.hypot(g.vx, g.vy)).toBeCloseTo(SKATE.max, 0)
    expect(w.moving).toBe(true)
    const from = w.x
    let frames = 0
    while (w.moving && frames < 600) {
      skate(w, still, DT, open, g)
      frames++
    }
    // A glide, not a wall: it slides on a good way, and no further than its speed can carry it.
    expect(w.x - from).toBeGreaterThan(30)
    expect(w.x - from).toBeLessThanOrEqual((SKATE.max * SKATE.max) / (2 * SKATE.glide) + 2)
    expect(frames * DT).toBeLessThan(SKATE.max / SKATE.glide + 0.2)
    expect(g.vx).toBe(0)
    const rest = { x: w.x, y: w.y }
    skate(w, still, DT, open, g)
    expect({ x: w.x, y: w.y }).toEqual(rest)
  })

  it('turns wide at speed: a push across its way swings it round, it does not snap', () => {
    const w = createWalker(RINK.at.x - 60, RINK.at.y)
    const g = createGlide()
    for (let i = 0; i < 90; i++) skate(w, { x: 1, y: 0 }, DT, open, g)
    skate(w, { x: 0, y: 1 }, DT, open, g)
    // A frame later it still goes mostly east.
    expect(g.vx).toBeGreaterThan(g.vy * 5)
    for (let i = 0; i < 60; i++) skate(w, { x: 0, y: 1 }, DT, open, g)
    expect(g.vy).toBeGreaterThan(Math.abs(g.vx) * 3)
  })

  it('brakes when pushed against its way', () => {
    const w = createWalker(RINK.at.x - 60, RINK.at.y)
    const g = createGlide()
    for (let i = 0; i < 90; i++) skate(w, { x: 1, y: 0 }, DT, open, g)
    skate(w, { x: -1, y: 0 }, DT, open, g)
    expect(g.braking).toBe(true)
    for (let i = 0; i < 30; i++) skate(w, { x: -1, y: 0 }, DT, open, g)
    expect(g.vx).toBeLessThan(0)
  })

  it('bounces softly off the fence', () => {
    const w = createWalker(RINK.at.x, RINK.at.y)
    const g = createGlide()
    let bumped = false
    // South, where no gate is.
    for (let i = 0; i < 60 * 3; i++) {
      stride(w, { x: 0, y: 1 }, DT, pier, g)
      bumped ||= g.bumped
      expect(inFence(w.x, w.y)).toBe(true)
    }
    expect(bumped).toBe(true)
  })

  it('glides to a tap on the ice and stops there', () => {
    const w = createWalker(RINK.at.x - 50, RINK.at.y + 10)
    const g = createGlide()
    const to = { x: RINK.at.x + 55, y: RINK.at.y - 20 }
    w.target = to
    for (let i = 0; i < 60 * 8 && (w.target || w.moving); i++) stride(w, still, DT, pier, g)
    expect(w.target).toBeNull()
    expect(Math.hypot(w.x - to.x, w.y - to.y)).toBeLessThan(8)
    expect(w.moving).toBe(false)
  })
})

describe("a tap's way", () => {
  const spawn = REALM_ROOMS.pier.spawn

  it('goes straight where nothing stands between', () => {
    const to = { x: spawn.x + 60, y: spawn.y }
    expect(wayTo(pier, spawn, to)).toEqual([to])
  })

  it('leads from the road onto the ice through a gate, and out again', () => {
    const w = createWalker(spawn.x, spawn.y)
    const g = createGlide()
    w.target = { ...RINK.at }
    for (let i = 0; i < 60 * 20 && (w.target || w.moving); i++) stride(w, still, DT, pier, g)
    expect(Math.hypot(w.x - RINK.at.x, w.y - RINK.at.y)).toBeLessThan(8)
    const out = { x: 520, y: 400 }
    w.target = out
    for (let i = 0; i < 60 * 20 && (w.target || w.moving); i++) stride(w, still, DT, pier, g)
    expect(Math.hypot(w.x - out.x, w.y - out.y)).toBeLessThan(4)
  })

  it('walks round the rink, or across it, to a place on its far side', () => {
    const w = createWalker(spawn.x, spawn.y)
    const g = createGlide()
    const to = { x: 520, y: 330 }
    w.target = to
    for (let i = 0; i < 60 * 25 && (w.target || w.moving); i++) stride(w, still, DT, pier, g)
    expect(Math.hypot(w.x - to.x, w.y - to.y)).toBeLessThan(4)
  })

  it('off the ice walks exactly as a walk does', () => {
    const a = createWalker(spawn.x, spawn.y)
    const b = createWalker(spawn.x, spawn.y)
    const g = createGlide()
    for (let i = 0; i < 120; i++) {
      stride(a, { x: 1, y: 0.2 }, DT, pier, g)
      walk(b, { x: 1, y: 0.2 }, DT, pier)
    }
    expect({ x: a.x, y: a.y, facing: a.facing, moving: a.moving }).toEqual({ x: b.x, y: b.y, facing: b.facing, moving: b.moving })
  })
})
