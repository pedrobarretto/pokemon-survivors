import { HALLOWEEN } from '../data/halloween'
import { LEGEND_IDS, LEGENDS, type LegendDef } from '../data/legends'
import { isRecord, wholeNumber } from './parse'

/**
 * Metas da comunidade: a count the API sums over every account (each up to
 * the goal's `cap`, banned players' left out) toward one or more `stages`.
 * The rules of any event's goal are a `GoalRules`, and `goalStanding` says
 * where a count stands to them; each event keeps its own reward.
 *
 * - Noite das Bruxas (`HALLOWEEN.community`, `GET /candy-goal`): one stage,
 *   and reaching it opens Mega Darkrai for everyone. The form only changes
 *   what the screen shows (the legend's look and name, never its types or
 *   stats), so the simulation runs the same locked or open: a co-op team
 *   where one player saw the goal reached and another didn't yet stays in
 *   step, and the server's re-simulation needn't know. The shell opens it
 *   (`src/candyGoal.ts`) once the API says so.
 * - Natal 2026 (`XMAS_ECONOMY.goal`, `GET /present-goal`): five stages, each
 *   a gift for everyone (`game/christmasGoal.ts`).
 */

/** A community goal's rules: the count that reaches each stage, ascending, and the most one account counts for. */
export type GoalRules = { stages: readonly number[]; cap: number }

/**
 * Where a count stands to a goal: the `stage` reached (0 to the number of
 * stages), the count the `next` stage takes (null once all are reached), how
 * far along that stage it is (`fill`, 0..1, from the stage before; 1 once
 * all are reached) and whether the last one fell (`reached`).
 */
export type GoalStanding = { count: number; stage: number; next: number | null; fill: number; reached: boolean }

/** Where `count` stands to `rules`. */
export const goalStanding = (rules: GoalRules, count: number): GoalStanding => {
  const stage = rules.stages.filter((at) => count >= at).length
  const next = rules.stages[stage] ?? null
  const from = stage > 0 ? rules.stages[stage - 1]! : 0
  return { count, stage, next, fill: next === null ? 1 : Math.min(1, Math.max(0, (count - from) / Math.max(1, next - from))), reached: next === null }
}

/** What one account's `own` count adds to a goal's sum: up to the cap. */
export const countedFor = (rules: GoalRules, own: number) => Math.min(rules.cap, Math.max(0, Math.floor(own)))

/* ---------------- Noite das Bruxas ---------------- */

/** The Noite das Bruxas' goal as `GoalRules`: one stage. */
const CANDY_RULES: GoalRules = { stages: [HALLOWEEN.community.goal], cap: HALLOWEEN.community.cap }

/** Where the goal stands: the candies counted, the goal and whether they reached it. */
export type CandyGoal = { candies: number; goal: number; reached: boolean }

/** The goal at `candies` counted. */
export const candyGoalAt = (candies: number): CandyGoal => ({ candies, goal: HALLOWEEN.community.goal, reached: goalStanding(CANDY_RULES, candies).reached })

/** `GET /candy-goal`'s answer (only its `candies` are trusted; the goal is ours), or null when it isn't one. */
export const parseCandyGoal = (v: unknown): CandyGoal | null => (isRecord(v) && typeof v.candies === 'number' ? candyGoalAt(wholeNumber(v.candies)) : null)

/** The awakened forms behind the goal (`LegendDef.form.community`), by species. */
const COMMUNITY_FORMS = LEGEND_IDS.flatMap((id) => {
  const def: LegendDef = LEGENDS[id]
  return def.form?.community ? [{ dex: def.line[0].dex, key: def.form.key }] : []
})

let open = false

/** Opens the forms behind the goal (the goal reached), or closes them again (the dev console). */
export const setCommunityOpen = (on: boolean) => {
  open = on
}

export const communityOpen = () => open

/** Whether a legend's awakened form still waits on the goal: until it opens, the legend keeps its own name. */
export const formLocked = (form: { community?: true } | null | undefined) => form?.community === true && !open

/** Whether the sheets and cry of `dex`'s `form` still wait on the goal: until it opens, they draw (and sound) as the species' own. */
export const sheetsLocked = (dex: number, form: string) => !open && COMMUNITY_FORMS.some((f) => f.dex === dex && f.key === form)
