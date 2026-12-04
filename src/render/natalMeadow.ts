import type { Vec } from '../engine/math'
import { drawSnow } from './natalArt'
import { drawSnowGround, snowLook, type SnowLook } from './natalSnow'

/**
 * Natal 2026 on the lobby's meadow, from the opening day through the grace
 * (`isWinterDay`): the snow on the ground (`render/natalSnow.ts`), deeper each
 * day, and the snow in the air. The shell sets a `Winter` on the scene
 * (`dressMeadow` in `ui/natalLobby.ts`) from the Brasília day alone; with
 * none the meadow is what it always was. Pure presentation.
 */

type Ctx = CanvasRenderingContext2D

/** The community tree's growth: 0 (a pot waiting) to 5 (the star on top). */
export type TreeStage = 0 | 1 | 2 | 3 | 4 | 5

export type Winter = {
  /** How far the snow has come, 0 to 1 (`snowDepth`). */
  depth: number
  /** The Christmas Night (24 and 25/12): the aurora, and Delibird's sleigh crossing the view. */
  night: boolean
  /** The community goal's stage, which the lobby's tree grows with. */
  stage: TreeStage
  look: SnowLook
}

export const createWinter = (home: Vec, depth: number, night: boolean, stage: TreeStage): Winter => ({ depth, night, stage, look: snowLook(depth, home) })

/** Brings a winter up to date (a new day, the tree grown): the same object while nothing changed. */
export const tuneWinter = (winter: Winter, depth: number, night: boolean, stage: TreeStage) => {
  if (winter.depth !== depth) {
    winter.depth = depth
    winter.look = snowLook(depth, winter.look.home)
  }
  winter.night = night
  winter.stage = stage
  return winter
}

/** The snow on the ground, over the meadow's grass and under everything else. */
export const drawWinterGround = (ctx: Ctx, winter: Winter, camX: number, camY: number, w: number, h: number) => drawSnowGround(ctx, winter.look, camX, camY, w, h)

/** What comes down over everyone, last: the snow in the air, thicker as the days go. */
export const drawWinterSky = (ctx: Ctx, winter: Winter, w: number, h: number, time: number) => drawSnow(ctx, w, h, time, 1.3 + winter.depth * 0.9)
