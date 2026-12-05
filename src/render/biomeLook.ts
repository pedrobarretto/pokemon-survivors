import { BIOME_MAP, type BiomeId } from '../data/biomes'
import { biomeOf, sampleBiome } from '../game/biomeMap'
import { snowDepth } from '../game/christmas'
import type { Game } from '../game/types'
import type { GroundMap } from './world'

/**
 * The renderer's view of the run's biome map (`game/biomeMap.ts`): the
 * ground's source and which biomes are around the screen, so only their
 * terrain and ground stay built.
 */

let ground: { seed: number; snow: number; map: GroundMap } | null = null

/** How deep the snow lies on a run's ground (`snowDepth`, 0..1): a Christmas run's, by the day it was dealt for; none in any other run. */
export const runSnow = (g: Game) => (g.christmas ? snowDepth(g.christmas.day) : 0)

/** The run's ground: its biome map, borders dithered `BIOME_MAP.blend` px each side, under a Christmas run's snow (`runSnow`). */
export const groundMapOf = (g: Game): GroundMap => {
  const seed = g.terrain.seed
  const snow = runSnow(g)
  if (ground?.seed !== seed || ground.snow !== snow) {
    ground = { seed, snow, map: { key: snow > 0 ? `run:${seed}:snow${Math.round(snow * 100)}` : `run:${seed}`, at: (x, y) => sampleBiome(seed, x, y), blend: BIOME_MAP.blend, ...(snow > 0 && { snow }) } }
  }
  return ground.map
}

/** Px between the samples `biomesNear` takes. Regions are a thousand px across, so none slips between. */
const STEP = 96

let near: { key: string; biomes: BiomeId[] } | null = null

/**
 * The biomes within `margin` px of the screen (and the screen's player's),
 * sorted. Sampled on a coarse grid, and only again once the camera has moved
 * a step.
 */
export const biomesNear = (g: Game, here: BiomeId, margin: number): BiomeId[] => {
  const { x, y } = g.camera
  const { w, h } = g.view
  const cx = Math.floor(x / STEP)
  const cy = Math.floor(y / STEP)
  const key = `${g.terrain.seed}:${cx},${cy}:${margin}:${here}`
  if (near?.key === key) return near.biomes
  const found = new Set<BiomeId>([here])
  for (let sy = cy * STEP - margin; sy <= cy * STEP + h + margin + STEP; sy += STEP) {
    for (let sx = cx * STEP - margin; sx <= cx * STEP + w + margin + STEP; sx += STEP) found.add(biomeOf(g, sx, sy))
  }
  near = { key, biomes: [...found].sort() }
  return near.biomes
}
