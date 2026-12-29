import { beginRects } from '../engine/pixelart'
import type { Attack } from '../game/types'

/** The Scope Lens's reaction (`game/itemKitSystem.ts`): a thin slash crossing the foe, opening then thinning out. */

type Ctx = CanvasRenderingContext2D

/** Half the slash's length, px. */
const REACH = 9

export const drawItemKitAttack = (ctx: Ctx, a: Attack) => {
  if (a.visual !== 'lensCut' || a.age < 0) return
  const k = Math.min(1, a.age / a.ttl)
  // The cut runs from the far corner to the near one: its head arrives first, its tail follows.
  const head = Math.round(-REACH + Math.min(1, k * 2.4) * REACH * 2)
  const tail = Math.round(-REACH + Math.max(0, k * 2.4 - 1) * (REACH / 0.7))
  const flip = a.id % 2 === 0 ? 1 : -1
  const x = Math.round(a.x)
  const y = Math.round(a.y)
  beginRects(ctx, '#c03838')
  for (let i = tail; i <= head; i++) ctx.rect(x + i * flip - 1, y + i - 1, 3, 3)
  ctx.fill()
  beginRects(ctx, '#ffffff')
  for (let i = tail; i <= head; i++) ctx.rect(x + i * flip, y + i, 1, Math.abs(i) < REACH - 3 ? 2 : 1)
  ctx.fill()
}
