/**
 * The Flashes setting (Settings → Game). `normal` draws the game as designed;
 * `reduced` is for players sensitive to bright flashes: no white screen flashes,
 * no white hit flashes on sprites (a steady dim red instead) and no fast flicker.
 * Pure presentation: the simulation never reads it.
 */
export const FLASH_MODES = ['normal', 'reduced'] as const

export type Flashes = (typeof FLASH_MODES)[number]

/** What a hit leaves on a sprite when flashes are reduced, in place of the white flash. */
export const HURT_TINT = { color: '#681828', amount: 0.45 } as const

/** Shortest swap (seconds) of a flickering silhouette (evolution, Mega) when flashes are reduced: 2 Hz, well under 3 flashes a second. */
export const CALM_PERIOD = 0.25

/**
 * The brightest a whole-screen white flash gets with Flashes at `normal` (WAV-241):
 * every screen flash (`drawFlash`, Tera, evolving, hatching, the shell's `.screen-flash`,
 * whose CSS repeats this number) is scaled to it, a soft wash instead of a full white screen.
 * `reduced` still draws none.
 */
export const SOFT_FLASH = 0.4

/** A screen flash's alpha as designed (0..1, more is clamped) scaled to the soft ceiling. */
export const softFlash = (alpha: number) => Math.max(0, Math.min(1, alpha)) * SOFT_FLASH

/** Least seconds between two rises of the run's screen flash: at most 3 flashes a second, whatever the simulation sets off. */
export const FLASH_GAP = 1 / 3

/** What `limitFlash` keeps between frames: when the drawn flash last rose and how bright it was drawn. */
export type FlashLimit = { rose: number; drawn: number }

export const flashLimit = (): FlashLimit => ({ rose: -Infinity, drawn: 0 })

/**
 * The run's screen flash as drawn at `t` (seconds, the drawing clock) from the
 * simulation's `flash`: it follows it down at once, but rises again only
 * `FLASH_GAP` after its last rise (until then it holds what it drew), so events
 * close together read as one flash. Returns the alpha to draw, soft already.
 */
export const limitFlash = (limit: FlashLimit, flash: number, t: number) => {
  const want = Math.max(0, Math.min(1, flash))
  if (want > limit.drawn) {
    if (t - limit.rose >= FLASH_GAP || t < limit.rose) {
      limit.rose = t
      limit.drawn = want
    }
  } else limit.drawn = want
  return softFlash(limit.drawn)
}
