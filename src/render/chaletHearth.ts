/** A box in a picture's own px. */
export type Box = { x: number; y: number; w: number; h: number }

/** The biggest group of points that are each within `reach` px (both ways) of another in it. */
export const largestClump = <P extends { x: number; y: number }>(points: readonly P[], reach: number): P[] => {
  const group = points.map(() => false)
  let best: P[] = []
  for (let s = 0; s < points.length; s++) {
    if (group[s]) continue
    group[s] = true
    const clump = [points[s]!]
    for (let k = 0; k < clump.length; k++) {
      const a = clump[k]!
      for (let j = 0; j < points.length; j++) {
        const b = points[j]!
        if (!group[j] && Math.abs(a.x - b.x) <= reach && Math.abs(a.y - b.y) <= reach) {
          group[j] = true
          clump.push(b)
        }
      }
    }
    if (clump.length > best.length) best = clump
  }
  return best
}

/**
 * Where the fire burns in the fireplace's picture (RGBA rows), in its own px:
 * the box round the biggest clump of bright oranges in its lower half, or null
 * when it has none. Only the clump: a stocking's stripe or a candle of the same
 * color elsewhere once stretched the box over the stones and set the animated
 * tongues burning on them (WAV-299).
 */
export const hearthIn = (rgba: ArrayLike<number>, width: number, height: number): Box | null => {
  const hits: { x: number; y: number }[] = []
  for (let y = Math.floor(height / 2); y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (rgba[i + 3]! > 200 && rgba[i]! > 225 && rgba[i + 1]! > 130 && rgba[i + 2]! < 110) hits.push({ x, y })
    }
  }
  const fire = largestClump(hits, 4)
  if (fire.length === 0) return null
  const xs = fire.map((p) => p.x)
  const ys = fire.map((p) => p.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 }
}
