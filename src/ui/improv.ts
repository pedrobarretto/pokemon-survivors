import { IMPROV } from '../game/runChoices'

/** The Improviso bonus of `moves` found moves, as the screens write it ("+12%"). */
export const improvText = (moves: number) => `+${Math.round(IMPROV.might * moves * 100)}%`
