import { range } from '../engine/rng'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import type { Game } from './types'

/**
 * Presents on the ground (Natal 2026, `game/christmasRun.ts`): a leaf module,
 * so the run's rules and its map events (`christmasEvents.ts`) both drop them
 * without importing each other's side of the simulation.
 */

/** Scatters `count` presents around (x, y), like coins. */
export const dropPresents = (g: Game, x: number, y: number, count: number) => {
  const spread = count > 1 ? 36 : 12
  for (let i = 0; i < count; i++) {
    g.pickups.push({ id: g.nextId++, x, y, vx: range(g.rng, -spread, spread), vy: range(g.rng, -spread, -6), attracted: false, age: 0, kind: 'present' })
  }
}

/**
 * A Christmas run's presents from the field missions (`CHRISTMAS_RUN.missions`):
 * a `stop` of the collect mission (a chimney) and any mission `done`. Nothing
 * in a run outside the event.
 */
export const missionPresents = (g: Game, what: keyof typeof CHRISTMAS_RUN.missions, x: number, y: number) => {
  if (g.christmas !== null) dropPresents(g, x, y - 4, CHRISTMAS_RUN.missions[what])
}

/** The Oficina do Delibird's crate (the cottage's treasure, in a Christmas run): `CHRISTMAS_RUN.workshop.presents` on top of its own loot. */
export const workshopPresents = (g: Game, landmark: string, x: number, y: number) => {
  if (g.christmas !== null && landmark === 'cottage') dropPresents(g, x, y - 4, CHRISTMAS_RUN.workshop.presents)
}
