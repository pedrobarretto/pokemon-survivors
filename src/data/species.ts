import { BRANCHES } from './branches'
import { ENEMIES } from './enemies'
import { PLAYABLE } from './hatchlings'
import { FESTIVAL_LEGENDS } from './legends'
import { PATH_FORMS } from './legendPaths'
import { SECRET_ENEMIES } from './winterBosses'

/** The Pokémon of the map event that flees with coins (`game/mapEvents.ts`), also listed in `scripts/dex.mjs` (CRITTERS). */
export const MEOWTH_DEX = 52

/**
 * Species a player can own without defeating one: the forms they play (each
 * starter's and egg family's line, and the branches their evolutions take).
 * Every other species is caught only by defeating a shiny. The festival
 * legends (Cresselia) stay out for now: a new Pokédex slot would give away
 * the surprise before its festival is announced. A path legend's forms of
 * another species (Urshifu, Melmetal, `PATH_FORMS`) count as its own.
 */
export const OWNABLE_SPECIES: ReadonlySet<number> = new Set([
  ...Object.entries(PLAYABLE).flatMap(([id, p]) => (FESTIVAL_LEGENDS.some((l) => l === id) ? [] : p.line.map((stage) => stage.dex))),
  ...Object.values(BRANCHES).map((b) => b.dex),
  ...Object.values(PATH_FORMS).flatMap((f): number[] => ('dex' in f ? [f.dex] : [])),
])

/** The enemies the Pokédex lists: all but the secret ones (`SECRET_ENEMIES`: Natal 2026's Christmas Night guest, a surprise until it shows up). */
export const LISTED_ENEMIES = (Object.keys(ENEMIES) as (keyof typeof ENEMIES)[]).filter((id) => !SECRET_ENEMIES.includes(id))

/** Every species the save may hold, by national dex number: the ones the in-game Pokédex lists (`gameDex` in `site/pokedex.ts`). Gift-only companions aren't here. */
export const GAME_SPECIES: ReadonlySet<number> = new Set([...OWNABLE_SPECIES, ...LISTED_ENEMIES.map((id) => ENEMIES[id].dex), MEOWTH_DEX])
