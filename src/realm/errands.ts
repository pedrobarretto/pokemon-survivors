import { createRng, seedFrom } from '../engine/rng'
import { REALM_NATAL_DAYS } from '../data/realmNatal'
import type { Deed } from '../data/realmStamps'

/**
 * The Recados: three short jobs a day on the plaza's board, the same for
 * everyone, drawn from the Brasília day. Each counts a deed
 * (`data/realmStamps.ts`) and every one can be done alone, since most of the
 * time nobody else is online. Finished ones are collected at the board
 * (`POST /realm/errands/claim`), and the reward lands like a run's ₽.
 *
 * Accounts only, like the Realm itself, so they live apart from the game's
 * daily missions (`game/missions.ts`), which guests get too.
 */

/** `presents`: an event's currency (Natal's presents) the job pays on top of its ₽, decided by the API as it's collected. */
export type Errand = { id: string; deed: Deed; target: number; reward: number; presents?: number }

/** A job and how many of it; `id` is the deed and target, as `game/missions.ts` does. */
const errand = (deed: Deed, target: number, reward = 150): Errand => ({ id: `${deed}:${target}`, deed, target, reward })

/** Each slot draws from its own list, so a day never asks for three of a kind. */
const SLOTS: readonly (readonly Errand[])[] = [
  [errand('game:fishing', 1), errand('game:berryCatch', 1), errand('game:whackDiglett', 1), errand('game:fourInRow', 1), errand('game:typeDuel', 1)],
  [errand('room:pier', 1), errand('room:cafe', 1), errand('room:arcade', 1), errand('room:trail', 1), errand('sit', 2), errand('lagoon', 1)],
  [errand('base:visit', 1), errand('like', 1), errand('say', 3), errand('emote:wave', 1), errand('emote:heart', 1)],
]

/** Presents a Recado de Natal pays with its ₽: about half of what one of the event's mini games pays a day, once a day. */
export const NATAL_ERRAND_PRESENTS = 25

const natalJob = (deed: Deed): Errand => ({ ...errand(deed, 1), presents: NATAL_ERRAND_PRESENTS })

/**
 * Natal 2026: on the event's days the second job is one of the dressed town's
 * (the deeds of `data/realmNatal.ts`: the tree, a carol by it, the sleigh, a
 * visit to the Chalé do Delibird), each as easy to do alone as the ones it
 * stands in for, and each pays presents too (`NATAL_ERRAND_PRESENTS`).
 */
const NATAL_JOBS: readonly Errand[] = [natalJob('natal:tree'), natalJob('natal:carol'), natalJob('natal:sleigh'), natalJob('natal:room:chalet')]

/** Whether `day` (Brasília) is one of Natal's days. */
const natalDay = (day: string) => day >= REALM_NATAL_DAYS.from && day <= REALM_NATAL_DAYS.to

/** ₽ on top for finishing the whole day's list (claimed with its last one). */
export const ERRANDS_BONUS = 300

/** The errands of a Brasília day (`YYYY-MM-DD`). */
export const drawErrands = (day: string): Errand[] => {
  const rng = createRng(seedFrom(`realm-errands:${day}`))
  const natal = natalDay(day)
  return SLOTS.map((slot, i) => {
    const list = natal && i === 1 ? NATAL_JOBS : slot
    return list[Math.floor(rng() * list.length)]!
  })
}
