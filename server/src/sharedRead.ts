/**
 * A read kept for `ms` that never runs twice at once: every ask while it runs
 * waits on the same one, and once a value is kept, an ask after `ms` gets that
 * value at once while the next read runs behind it. A failed read keeps
 * nothing: with no value yet the ask gets the error, otherwise the last value
 * stands (and the failure is logged as `label`), and the next ask reads again.
 *
 * For the community goals' sums (`communityGoals.ts`, `candyGoal.ts`), which
 * read every stored save: one per ask, all at once as the value ran out, held
 * the whole pool of connections for as long as they took (WAV-316).
 */
export const sharedRead = <T>(read: () => Promise<T>, ms: number, now: () => number, label: string) => {
  let kept: { at: number; value: T } | null = null
  let reading: Promise<T> | null = null

  const refresh = (): Promise<T> => {
    if (reading) return reading
    const at = now()
    const run = Promise.resolve().then(read).then(
      (value) => {
        kept = { at, value }
        reading = null
        return value
      },
      (err: unknown) => {
        reading = null
        throw err
      },
    )
    reading = run
    return run
  }

  return async (): Promise<T> => {
    if (!kept) return refresh()
    if (now() - kept.at >= ms) refresh().catch((err: unknown) => console.error(`${label}: read failed, the last value stands`, err))
    return kept.value
  }
}
