import { isChristmasNight, isWinterDay, snowDepth } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { createWinter, tuneWinter, type TreeStage } from '../render/natalMeadow'
import type { TitleScene } from '../render/titleScene'
import { natalToday, today } from './save'

/**
 * Natal 2026's decoration of the lobby (`game/christmas.ts` says when): the
 * meadow under snow, the title and the cards dressed. Switched on by the
 * Brasília day alone, on the missions' clock.
 */

/** The community goal's stage the lobby's tree stands at, 0 to 5. Neutral until the event's economy feeds it. */
export const natalTreeStage = (): TreeStage => 0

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
  if (!dress.winter) scene.winter = null
  else scene.winter = scene.winter ? tuneWinter(scene.winter, dress.depth, dress.night, natalTreeStage()) : createWinter(scene.home, dress.depth, dress.night, natalTreeStage())
}
