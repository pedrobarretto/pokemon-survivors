import type { GameOutcome, MinigameId } from '../../data/minigames'
import { iceScoreFits } from './iceSlide.rules'

/**
 * What a game's own rules say of a claimed score beyond `coinsFor`'s bounds
 * (`maxScore`, `minMs`): Gelo Liso's packs the seconds it took, which can't
 * run past the game's length. Pure; the API asks it before paying a claim
 * (`POST /realm/game/claim`).
 */
const CHECKS: Partial<Record<MinigameId, (score: number, ms: number) => boolean>> = { iceSlide: iceScoreFits }

/** Whether `outcome` can be a game of `game` that lasted `ms`; a game with no check of its own always fits. */
export const scoreFits = (game: MinigameId, outcome: GameOutcome, ms: number): boolean => !('score' in outcome) || (CHECKS[game]?.(outcome.score, ms) ?? true)
