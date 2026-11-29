/**
 * What's still to come of a legend that turns up again after it's caught,
 * so the hunt for its shiny goes on without ever giving up the one caught:
 * Meltan's box and Diancie's diamond at the Escavação
 * (`realm/games/digLegends.ts`), and the open map's roamers (`questSave.ts`,
 * `wildOf`). Pure and import-free (the API bundles it).
 */

/** What a legend's next appearance is still for on an account: the legend, its shiny once the legend is owned, or nothing more (it no longer turns up). */
export type LegendWant = 'legend' | 'shiny' | null

/** What the account has of a legend: caught (or on its way as a gift), and its shiny owned (or on its way). */
export const legendWant = (has: { legend: boolean; shiny: boolean }): LegendWant => (!has.legend ? 'legend' : !has.shiny ? 'shiny' : null)
