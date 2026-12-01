/**
 * Como jogar a Arena (`ui/arenaGuide.ts`) opens by itself once per player,
 * before their first Arena match: seen in the save (`Save.arenaGuide`, synced
 * with the account, an OR on merge) and on the device (`ps:arenaGuide`), so a
 * sign out or another save on the device never shows it again. Import-free:
 * the save's parser reads it.
 */

/** The save's flag from whatever was stored: only `true` counts as seen. */
export const parseGuideSeen = (raw: unknown): boolean => raw === true

/** Both sides' flags: seen on any device is seen. */
export const mergeGuideSeen = (a: boolean, b: boolean) => a || b

/** Whether the guide opens by itself before an Arena match: nobody marked it seen (the save, the device or this page). */
export const guideDue = (...seen: readonly boolean[]) => !seen.some(Boolean)

/**
 * What Settings' "Rever tutorial" replays where it opens: the lobby's is the
 * training run and the lobby tour; inside an Arena match, the guide; a run's
 * pause has none.
 */
export const replayOf = (where: 'lobby' | 'run' | 'arena'): 'tour' | 'arenaGuide' | null =>
  where === 'arena' ? 'arenaGuide' : where === 'lobby' ? 'tour' : null
