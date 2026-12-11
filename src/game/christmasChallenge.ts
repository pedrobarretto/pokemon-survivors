import { CHRISTMAS } from '../data/christmas'
import { TEST_DRIVE, type TestDrive } from '../data/christmasChallenge'
import { isChristmasDay } from './christmas'
import { dayNumber, type DayKey } from './day'

/**
 * The family a Brasília day's Desafio do dia test drives (`TEST_DRIVE`), or
 * null on any day that isn't one of Natal 2026's: a walk through the fixed
 * order from the opening day, no rng. Pure; shared with the API, which
 * checks a challenge run's Pokémon with it (`challengeProblem`).
 */
export const testDriveOf = (day: DayKey): TestDrive | null =>
  isChristmasDay(day) ? TEST_DRIVE[(dayNumber(day) - dayNumber(CHRISTMAS.from)) % TEST_DRIVE.length]! : null
