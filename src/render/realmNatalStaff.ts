import type { WearableId } from '../data/wearables'
import { realmWinter } from './realmNatalArt'
import { TREE_GUARD } from './realmNatalLayout'
import { MINE_KEEPER, PRIZE_CLERK, SAFARI_KEEPER, type Host } from './realmLayout'
import { drawPokemon, type SpeciesSprites } from './sprites'
import { drawDressed } from './wearables'

/**
 * The Poké Realm's staff in Christmas hats (Natal 2026): the Pokémon who
 * work in the town (the keepers at their gates, the clerks at their tills,
 * Delibird minding the community tree) wear one while the winter is up,
 * through the wearables' own head rig (`drawDressed`), so it sits on each
 * head as a player's would. Only the ones it sits well on, judged by eye one
 * by one: a host left out of `STAFF_HATS` stands bare (Meowth, the Game
 * Corner's clerk, has no head rig: it isn't a species a player can be).
 * Sudowoodo, the grove's host, is its own front's to dress.
 */

/** Who wears what. Santa's hat for the ones out in the cold, the elf's for the clerks indoors. */
const STAFF_HATS = new Map<Host, WearableId>([
  [TREE_GUARD, 'santaHat'],
  [SAFARI_KEEPER, 'santaHat'],
  [MINE_KEEPER, 'santaHat'],
  [PRIZE_CLERK, 'elfHat'],
])

/** The hat a host of the town wears while the winter is up, if any. */
export const staffHat = (host: Host): WearableId | null => STAFF_HATS.get(host) ?? null

/** Draws a host of the town idling at its feet (screen px), in its hat while the winter is up: in `drawPokemon`'s place. */
export const drawStaff = (ctx: CanvasRenderingContext2D, s: SpeciesSprites, host: Host, time: number, x: number, y: number) => {
  const hat = realmWinter.on ? staffHat(host) : null
  if (hat) drawDressed(ctx, s, { head: hat }, 'Idle', host.facing, time, x, y)
  else drawPokemon(ctx, s, 'Idle', host.facing, time, x, y)
}
