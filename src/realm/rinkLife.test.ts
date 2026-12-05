import { describe, expect, it } from 'vitest'
import { REALM_ROOMS } from '../data/realmMap'
import { inFence, onIce } from './rink'
import { awayAt, RINK_CAST, skaterAt, SMOOTH, SMOOTH_PAUSE, smootherAt } from './rinkLife'

/** Every moment of two rounds of the smoother, a quarter of a second apart. */
const moments = Array.from({ length: Math.ceil((SMOOTH.first + SMOOTH.every * 2) / 0.25) }, (_, i) => i * 0.25)

describe("the rink's skaters", () => {
  it.each(RINK_CAST.map((k) => [k.id, k] as const))('%s keeps on the ice while it skates, and in the room always', (_, k) => {
    for (const t of moments) {
      const pose = skaterAt(k, t)
      expect(Number.isFinite(pose.x) && Number.isFinite(pose.y)).toBe(true)
      expect(pose.x > 0 && pose.y > 0 && pose.x < REALM_ROOMS.pier.w && pose.y < REALM_ROOMS.pier.h).toBe(true)
      if (awayAt(t) === 0) expect(onIce(pose.x, pose.y), `at ${t}s`).toBe(true)
      if (pose.ice) expect(inFence(pose.x, pose.y), `at ${t}s`).toBe(true)
    }
  })

  it('never jump: a quarter of a second moves each no further than a skater goes', () => {
    for (const k of RINK_CAST) {
      for (const t of moments) {
        const a = skaterAt(k, t)
        const b = skaterAt(k, t + 0.25)
        expect(Math.hypot(b.x - a.x, b.y - a.y), `${k.id} at ${t}s`).toBeLessThan(30)
      }
    }
  })

  it('the clumsy one falls, sees stars and gets up', () => {
    const clumsy = RINK_CAST.find((k) => k.clumsy)!
    const poses = moments.filter((t) => awayAt(t) === 0).map((t) => skaterAt(clumsy, t))
    expect(poses.some((p) => p.anim === 'Hurt')).toBe(true)
    expect(poses.some((p) => p.dazed)).toBe(true)
    expect(poses.some((p) => p.anim === 'Walk')).toBe(true)
  })
})

describe('the smoother', () => {
  it('sleeps in its nook, off the ice, between its rounds', () => {
    const rest = smootherAt(SMOOTH.first + SMOOTH_PAUSE + 5)
    expect(rest.moving).toBe(false)
    expect(rest.wiping).toBe(false)
    expect(inFence(rest.x, rest.y)).toBe(false)
  })

  it('wipes only on the ice, and only once every skater has left it', () => {
    let wiped = 0
    for (const t of moments) {
      const at = smootherAt(t)
      if (!at.wiping) continue
      wiped++
      expect(onIce(at.x, at.y), `at ${t}s`).toBe(true)
      expect(awayAt(t)).toBe(1)
      for (const k of RINK_CAST) expect(skaterAt(k, t).ice, `${k.id} at ${t}s`).toBe(false)
    }
    expect(wiped).toBeGreaterThan(50)
  })

  it('is back in its nook before the skaters return', () => {
    for (const t of moments) if (awayAt(t) < 1 && awayAt(t + 0.25) < awayAt(t)) expect(inFence(smootherAt(t).x, smootherAt(t).y)).toBe(false)
  })
})
