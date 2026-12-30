/**
 * New Year 2027 (looks only: no rule, nothing of it in `src/game`; the
 * present is apart, `game/newYearGift.ts`). Fireworks in the lobby's and the
 * Poké Realm's sky from midnight to midnight of January 1 on the player's own
 * device clock, wherever they are: never Brasília's day, which the events run
 * on. The rules are `src/newYear.ts`, the drawing `render/newYearShow.ts`, the
 * shell `ui/newYear.ts`.
 */
export const NEW_YEAR = {
  year: 2027,
  /** The countdown before midnight, s. */
  countdown: 10,
  show: {
    /** The whole show, s. */
    length: 60,
    /** The four rockets of the climax burst into the year's digits from here, one every `digitGap` s. */
    digits: 30,
    digitGap: 0.32,
    /** The digits let go of the sky, falling as golden rain. */
    fall: 52,
    /** Past this the show counts as seen: the digits stood whole for a while. */
    seen: 36,
    /** "Feliz Ano Novo 2027!" at midnight, and "Feliz Ano Novo!" under the digits (from, to). */
    hello: [0, 6.5],
    wish: [31.6, 56.5],
    /** The night eases from the show's to the day's from here to the end. */
    settle: 55,
  },
  /** The rest of the day: a light shell every so many s, and how much of the show's night stays. */
  light: { every: 3.4, share: 0.8, night: 0.5 },
  /** The night lifts over this long as January 1 ends, s. */
  leave: 6,
} as const
