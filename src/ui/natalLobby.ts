import { isChristmasNight, isWinterDay, snowDepth } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { winterLook } from '../render/natalDress'
import { createWinter, tuneWinter, type TreeStage } from '../render/natalMeadow'
import { OVAL } from '../render/plaza'
import type { TitleScene } from '../render/titleScene'
import { natalToday, today } from './save'

/**
 * Natal 2026's decoration of the lobby (`game/christmas.ts` says when): the
 * meadow under snow, the title and the cards dressed. Switched on by the
 * Brasília day alone, on the missions' clock.
 */

/** What the dev console holds whatever the day and the feeds say (`ps.natalDecor`); null follows them. */
const held: { stage: TreeStage | null; night: boolean | null } = { stage: null, night: null }

/**
 * The community goal's stage the lobby's tree stands at, 0 (a pot waiting) to
 * 5 (the star on top). Neutral until the event's economy feeds it: that front
 * replaces `treeStageFeed`'s body.
 */
const treeStageFeed = (): TreeStage => 0

export const natalTreeStage = (): TreeStage => held.stage ?? treeStageFeed()

/** The meadow's dress for today, worked out once a minute (it's asked every menu frame). */
let dress: { minute: number; winter: boolean; depth: number; night: boolean } = { minute: -1, winter: false, depth: 0, night: false }

/** Dresses the meadow for today: the countdown's first flakes, then the winter (its snow as deep as the day says), and nothing outside the event. */
export const dressMeadow = (scene: TitleScene) => {
  scene.snow = natalToday() === 'teaser'
  const now = today()
  const minute = Math.floor(now.getTime() / 60_000)
  if (dress.minute !== minute) {
    const day = brasiliaDay(now)
    dress = { minute, winter: isWinterDay(day), depth: snowDepth(day), night: isChristmasNight(day) }
  }
  const night = held.night ?? dress.night
  winterLook.on = dress.winter
  if (!dress.winter) scene.winter = null
  else scene.winter = scene.winter ? tuneWinter(scene.winter, dress.depth, night, natalTreeStage()) : createWinter(scene.home, placesOf(scene), dress.depth, night, natalTreeStage())
}

/** The meadow's places, which no pine or snowman stands in: the plaza and its shops, the Dojo and its yard, the Estádio and its forecourt (world px). */
const placesOf = ({ plaza, dojo, stadium }: TitleScene) => [
  { x: plaza.x + OVAL.x, y: plaza.y + OVAL.y - 50, rx: OVAL.rx + 60, ry: OVAL.ry + 130 },
  { x: dojo.x, y: dojo.y - 20, rx: 200, ry: 170 },
  { x: stadium.x, y: stadium.y - 30, rx: 170, ry: 150 },
]

/* ---------------- Dev ---------------- */

/**
 * `ps.natalDecor` (dev builds): `('stage', 3)` holds the lobby's tree at a
 * stage of the community goal, 0 to 5, `('night', true)` the Christmas Night
 * (the aurora, the sleigh crossing) on any winter day, `('reset')` lets go of
 * both, and no argument prints what's held. Pair with `ps.natal('2026-12-12')`.
 */
export const natalDecorDev = (what?: 'stage' | 'night' | 'reset', value?: number | boolean) => {
  if (what === 'stage') held.stage = typeof value === 'number' ? (Math.max(0, Math.min(5, Math.round(value))) as TreeStage) : null
  if (what === 'night') held.night = typeof value === 'boolean' ? value : null
  if (what === 'reset') held.stage = held.night = null
  return { ...held, stage: natalTreeStage() }
}
