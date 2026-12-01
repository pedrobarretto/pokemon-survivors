import { WAVE_LEGEND_SHINY } from './legendBosses'
import { COSMOG, KUBFU, MELTAN, ZYGARDE } from './legendPaths'
import { DIANCIE } from './mythicals'
import { GATED_SHINY } from './safari'

const odds = (chance: number) => Math.round(1 / chance)

/**
 * The legends whose shiny comes their own way, for the words that tell it
 * (the game's screens and the site), with one in how many tries bring it.
 * Never fought shiny: Zygarde (shiny Cores, `ZYGARDE.shinyCore`), Meltan (the
 * Mystery Box, `MELTAN.boxShiny`), Diancie (the pink diamond,
 * `DIANCIE.jewelShiny`), Kubfu (the Torre's last floor cleared again,
 * `KUBFU.shiny`), Solgaleo and Lunala (a Cosmog grown again, `COSMOG.shiny`),
 * Manaphy (a Phione caught at the Safári, `GATED_SHINY`) and Keldeo (the
 * three Swords' shinies, `game/questGifts.ts`). Met once until caught, then
 * again for their shiny: the Swords of Justice (their duels) and the Ruínas
 * da Decisão's Regis, as wave legendaries (`WAVE_LEGEND_SHINY`). Kept out of
 * the simulation's modules: only what's shown reads it.
 */
export const OWN_WAY_SHINIES = {
  zygarde: odds(ZYGARDE.shinyCore),
  meltan: odds(MELTAN.boxShiny),
  diancie: odds(DIANCIE.jewelShiny),
  kubfu: odds(KUBFU.shiny),
  solgaleo: odds(COSMOG.shiny),
  lunala: odds(COSMOG.shiny),
  manaphy: odds(GATED_SHINY),
  keldeo: odds(WAVE_LEGEND_SHINY),
  cobalion: odds(WAVE_LEGEND_SHINY),
  terrakion: odds(WAVE_LEGEND_SHINY),
  virizion: odds(WAVE_LEGEND_SHINY),
  regieleki: odds(WAVE_LEGEND_SHINY),
  regidrago: odds(WAVE_LEGEND_SHINY),
} as const

export type OwnWayShiny = keyof typeof OWN_WAY_SHINIES

export const isOwnWayShiny = (id: string): id is OwnWayShiny => Object.hasOwn(OWN_WAY_SHINIES, id)
