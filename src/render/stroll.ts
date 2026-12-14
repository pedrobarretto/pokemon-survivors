import { dir8, type Dir8, type Vec } from '../engine/math'
import { chance, range, type Rng } from '../engine/rng'

export type Walker = Vec & { vx: number; vy: number; dir: Dir8; timer: number }

const SPEED = { min: 12, max: 22 }

export const HOP = { time: 0.3, height: 5 }

/** Starts a stroll along one of the 8 sprite directions (towards `target` if given) or a short rest. */
export const nextLeg = (rng: Rng, w: Walker, target?: Vec) => {
  if (!target && chance(rng, 0.35)) {
    w.vx = 0
    w.vy = 0
    w.timer = range(rng, 1, 3)
    return
  }
  const angle = target ? Math.atan2(target.y - w.y, target.x - w.x) : rng() * Math.PI * 2
  const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)
  const speed = range(rng, SPEED.min, SPEED.max)
  w.vx = Math.cos(snapped) * speed
  w.vy = Math.sin(snapped) * speed
  w.dir = dir8(w.vx, w.vy)
  w.timer = range(rng, 2, 5)
}

/** Height (px) of a hop `since` seconds in, `count` hops long; 0 outside it. */
export const hopHeight = (since: number, count = 1, height = HOP.height) =>
  since < 0 || since >= HOP.time * count ? 0 : Math.round(Math.sin((Math.PI * (since % HOP.time)) / HOP.time) * height)
