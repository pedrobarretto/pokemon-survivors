import { chaletNow, chaletStanding } from '../chalet'
import { CHRISTMAS } from '../data/christmas'
import { dayNumber } from '../game/day'
import type { ChaletView } from '../render/chaletArt'

/**
 * What the Chalé do Delibird's room draws of the player's own chalet now
 * (`ChaletView`, `render/chaletArt.ts`): the opened boxes, the golden one's
 * lock and how far the event has come (the cookies go with it). The same
 * object until something changes, so whoever draws from it can tell.
 */
let view: (ChaletView & { key: string }) | null = null

export const chaletView = (): ChaletView => {
  const now = chaletNow()
  const key = `${now.day}:${now.opened.map((o) => o.box).join(',')}`
  if (view?.key === key) return view
  const from = dayNumber(CHRISTMAS.from)
  const eaten = Math.min(1, Math.max(0, (dayNumber(now.day) - from) / (dayNumber(CHRISTMAS.to) - from)))
  view = { key, opened: new Set(now.opened.map((o) => o.box)), locked: chaletStanding().golden === 'locked', eaten }
  return view
}
