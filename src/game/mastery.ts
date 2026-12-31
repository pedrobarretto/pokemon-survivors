import type { GiftTitleId } from '../data/achievements'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import type { StatueFinish } from '../data/statues'
import { addToBag, type BagItem } from './bag'
import type { Gift, GiftContent } from './gifts'
import type { Save } from './meta'
import { isRecord, wholeNumber } from './parse'
import type { RunSummary } from './tally'

/**
 * Maestria (WAV-32): how many runs the player finished with each Pokémon, and
 * what each count brings. The count is per `PlayableId`, so a whole line is
 * one: every stage, branch, Mega, shiny and Shadow of it adds up. A regional
 * family and a legend are entries of their own.
 *
 * A run counts once, when it lasted `MASTERY.minTime`: solo, Desafio do dia,
 * Legend mode and co-op, won or not. What the shell never records (the Arena,
 * the Dojo, Hoopa's Rings) never counts.
 *
 * Each milestone pays once per Pokémon, on the spot (`settleMastery`): the
 * save keeps the last one paid (`paid`), and everything it pays merges at the
 * larger side, so two devices that paid the same one apart end up with it
 * once. The statues aren't paid but read from the count (`statuesOf`,
 * `realm/trophies.ts`). The title for the first Pokémon at the top is a
 * game-made Mystery Gift. The runs from before the mastery live only in the
 * account's history: the API raises the counts to it on every push
 * (`raiseMastery`) and the device pays what they bring as it takes the answer
 * (`account.ts`). Pure; shared with the API.
 */
export const MASTERY = {
  /** Seconds a run must last to count, as Cosmog's do: opening one and quitting is nothing. */
  minTime: 300,
  /** The most runs a count holds. */
  cap: 99_999,
} as const

export type MasteryPrize = { kind: 'coins'; amount: number } | { kind: 'bag'; item: BagItem; count: number } | { kind: 'quick'; count: number } | { kind: 'statue'; finish: StatueFinish }

/** The milestones, by runs. Only ₽, the Bag's and Quick Incubators' counters and statues: never an egg, which would come back with a merge, nor anything bought with gems. */
export const MASTERY_MILESTONES = [
  { at: 5, prize: { kind: 'coins', amount: 3_000 } },
  { at: 10, prize: { kind: 'bag', item: 'lure', count: 3 } },
  { at: 20, prize: { kind: 'quick', count: 2 } },
  { at: 40, prize: { kind: 'statue', finish: 'stone' } },
  { at: 50, prize: { kind: 'statue', finish: 'gold' } },
] as const satisfies readonly { at: number; prize: MasteryPrize }[]

export type MasteryMilestone = (typeof MASTERY_MILESTONES)[number]

/** The runs of the last milestone. */
export const MASTERY_TOP = Math.max(...MASTERY_MILESTONES.map((m) => m.at))

type Counts = Readonly<Partial<Record<PlayableId, number>>>

/** `runs` finished with each Pokémon, and the `at` of the last milestone `paid` for each. */
export type MasterySave = { runs: Counts; paid: Counts }

export const NO_MASTERY: MasterySave = { runs: {}, paid: {} }

const isPlayable = (id: string): id is PlayableId => Object.hasOwn(PLAYABLE, id)

const entriesOf = (counts: Counts) => Object.entries(counts) as [PlayableId, number][]

const parseCounts = (raw: unknown, max: number): Counts =>
  isRecord(raw)
    ? Object.fromEntries(
        Object.entries(raw).flatMap(([id, n]) => {
          const count = wholeNumber(n, max)
          return isPlayable(id) && count > 0 ? [[id, count] as const] : []
        }),
      )
    : {}

export const parseMastery = (raw: unknown): MasterySave => (isRecord(raw) ? { runs: parseCounts(raw.runs, MASTERY.cap), paid: parseCounts(raw.paid, MASTERY_TOP) } : NO_MASTERY)

/** Both sides' counts, each Pokémon at the larger; `a` itself when `b` adds nothing. */
const larger = (a: Counts, b: Counts): Counts => {
  const more = entriesOf(b).filter(([id, n]) => n > (a[id] ?? 0))
  return more.length === 0 ? a : { ...a, ...Object.fromEntries(more) }
}

/** Two saves' mastery in one: each Pokémon's runs and last milestone paid at the larger side, so no prize is paid again. */
export const mergeMastery = (base: MasterySave, incoming: MasterySave): MasterySave => ({ runs: larger(base.runs, incoming.runs), paid: larger(base.paid, incoming.paid) })

/** Whether `have` lacks runs or a payment `need` holds: a push from a game too old to know the mastery must merge (`behind` in `sync.ts`). */
export const masteryBehind = (have: MasterySave, need: MasterySave) => larger(have.runs, need.runs) !== have.runs || larger(have.paid, need.paid) !== have.paid

/** The counts raised to the runs an account's history proves, never lowered nor added to: a run in both is one run. */
export const raiseMastery = (mastery: MasterySave, history: Readonly<Record<string, number>>): MasterySave => {
  const runs = larger(mastery.runs, parseCounts(history, MASTERY.cap))
  return runs === mastery.runs ? mastery : { ...mastery, runs }
}

/** Runs finished with a Pokémon. */
export const masteryRuns = (mastery: MasterySave, id: PlayableId) => mastery.runs[id] ?? 0

/** Whether this recording of a run is the one that counts it: the first that finds it long enough. `before` is the run as recorded last (a victory gone on into endless is recorded again). */
export const countsForMastery = (summary: Pick<RunSummary, 'time'>, before: Pick<RunSummary, 'time'> | null) =>
  summary.time >= MASTERY.minTime && (before === null || before.time < MASTERY.minTime)

/** A milestone reached and paid with a Pokémon. */
export type MasteryPaid = { id: PlayableId; milestone: MasteryMilestone }

const payPrize = (save: Save, prize: MasteryPrize): Save => {
  switch (prize.kind) {
    case 'coins':
      return { ...save, wallet: save.wallet + prize.amount }
    case 'bag':
      return { ...save, bag: addToBag(save.bag, prize.item, prize.count) }
    case 'quick': {
      const { quick } = save.incubator
      return { ...save, incubator: { ...save.incubator, quick: { ...quick, got: quick.got + prize.count } } }
    }
    // Nothing to hand over: the account has the statue as long as the count stands.
    case 'statue':
      return save
  }
}

/** Pays every milestone reached and not paid yet, of every Pokémon. The save itself when there's none. */
export const settleMastery = (save: Save): { save: Save; paid: readonly MasteryPaid[] } => {
  const paid = entriesOf(save.mastery.runs).flatMap(([id, runs]) =>
    MASTERY_MILESTONES.flatMap((milestone): MasteryPaid[] => (runs >= milestone.at && milestone.at > (save.mastery.paid[id] ?? 0) ? [{ id, milestone }] : [])),
  )
  if (paid.length === 0) return { save, paid }
  const funded = paid.reduce((s, p) => payPrize(s, p.milestone.prize), save)
  // The milestones come in order, so each Pokémon keeps its last one.
  const last = Object.fromEntries(paid.map((p) => [p.id, p.milestone.at]))
  return { save: { ...funded, mastery: { ...save.mastery, paid: { ...save.mastery.paid, ...last } } }, paid }
}

/** What a run did for the mastery of its Pokémon: its count after it, whether it counted, and the milestones it paid. */
export type MasteryNote = { id: PlayableId; runs: number; counted: boolean; paid: readonly MasteryPaid[] }

/** Records a run (`recordRun`): counts it once and pays the milestones it reached. */
export const recordMastery = (save: Save, summary: Pick<RunSummary, 'time' | 'starter'>, before: Pick<RunSummary, 'time'> | null): { save: Save; note: MasteryNote } => {
  const id = summary.starter
  const counted = countsForMastery(summary, before)
  const runs = Math.min(MASTERY.cap, masteryRuns(save.mastery, id) + (counted ? 1 : 0))
  const done = settleMastery(counted ? { ...save, mastery: { ...save.mastery, runs: { ...save.mastery.runs, [id]: runs } } } : save)
  return { save: done.save, note: { id, runs, counted, paid: done.paid } }
}

/** Where a Pokémon stands: its runs, the next milestone (null once all are reached) and the one before it (0 runs with none). */
export const masteryProgress = (mastery: MasterySave, id: PlayableId) => {
  const runs = masteryRuns(mastery, id)
  const next: MasteryMilestone | null = MASTERY_MILESTONES.find((m) => runs < m.at) ?? null
  return { runs, next, level: MASTERY_MILESTONES.filter((m) => runs >= m.at).length }
}

/** Every statue a save's counts earned: each Pokémon's, by finish. */
export const statuesOf = (mastery: MasterySave): { id: PlayableId; finish: StatueFinish }[] =>
  entriesOf(mastery.runs).flatMap(([id, runs]) => MASTERY_MILESTONES.flatMap((m) => (m.prize.kind === 'statue' && runs >= m.at ? [{ id, finish: m.prize.finish }] : [])))

/** The runs a statue asks for. */
export const statueAt = (finish: StatueFinish) => MASTERY_MILESTONES.find((m) => m.prize.kind === 'statue' && m.prize.finish === finish)!.at

/* ---------------- The title ---------------- */

/** The gift for the first Pokémon ever taken to the last milestone, once per account. */
export const MASTERY_GIFT = { id: 'mastery:title', content: { kind: 'title', title: 'truePartner' }, reason: { kind: 'mastery' } } as const satisfies Gift

type Holder = Pick<Save, 'mastery' | 'gifts'>

const mastered = (mastery: MasterySave) => Object.values(mastery.runs).some((n) => n >= MASTERY_TOP)

export const isMasteryGift = (id: string) => id.startsWith('mastery:')

/** The title's gift, while it waits to be opened. */
export const masteryGifts = (save: Holder): Gift[] => (mastered(save.mastery) && !save.gifts.includes(MASTERY_GIFT.id) ? [MASTERY_GIFT] : [])

/** The title's gift as the API vouches for it: only with a Pokémon at the top. */
export const masteryGiftContents = (save: Pick<Save, 'mastery'>): Array<readonly [string, GiftContent]> => (mastered(save.mastery) ? [[MASTERY_GIFT.id, MASTERY_GIFT.content]] : [])

/** The title of a save that applied the gift: an API from before it keeps the id but drops the title it doesn't know, so the parse gives it back (as `milestoneTitles`). */
export const masteryTitles = (gifts: readonly string[]): GiftTitleId[] => (gifts.includes(MASTERY_GIFT.id) ? [MASTERY_GIFT.content.title] : [])
