import { dir8 } from '../engine/math'
import type { Rng } from '../engine/rng'
import { hopHeight, nextLeg, type Walker } from './stroll'

/** After meeting on the trail, each friend explores its own half of the clearing. */
export const friends = (rng: Rng) => {
  const pair = [0, 1].map(i => {
    const side = i ? -1 : 1
    const w: Walker = { x: 160 - side * 19, y: 126, dir: dir8(side, 0), vx: 0, vy: 0, timer: 0 }
    const phase = rng()
    let last = 9
    return (t: number) => {
      if (t <= 9) {
        // Approach from different depths, then turn to face one another.
        const left = Math.max(0, 6 - t)
        const diagonal = Math.max(0, left - 4)
        const dx = Math.min(left, 4) * 16 + diagonal * 11
        return { i, phase, x: w.x - side * dx, y: w.y - side * diagonal * 11, dir: dir8(side, diagonal ? side : 0), walking: left > 0, hop: hopHeight(t - 6.5 - i * 0.9, 2) }
      }
      let dt = t - last
      last = t
      while (dt > 0) {
        if (w.timer <= 0) {
          // Like the lobby, try another direction if the stroll would cross scenery.
          for (let attempt = 0; attempt < 6; attempt++) {
            nextLeg(rng, w)
            const x = w.x + w.vx * w.timer
            const y = w.y + w.vy * w.timer
            if (y >= 104 && y <= 151 && (i ? x >= 174 && x <= 298 : x >= 22 && x <= 146)) break
            w.vx = w.vy = 0
            w.timer = 0.6
          }
        }
        const step = Math.min(dt, w.timer)
        w.x += step * w.vx
        w.y += step * w.vy
        w.timer -= step
        dt -= step
      }
      return { i, phase, x: w.x, y: w.y, dir: w.dir, walking: w.vx !== 0 || w.vy !== 0, hop: 0 }
    }
  })
  return (t: number) => pair.map(position => position(t)).sort((a, b) => a.y - b.y)
}
