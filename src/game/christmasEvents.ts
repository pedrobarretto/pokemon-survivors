import { dir8, type Dir8 } from '../engine/math'
import type { BuffId } from '../data/consumables'
import { CHRISTMAS_RUN } from '../data/christmasRun'
import { addBuff } from './buffs'
import { burst } from './effects'
import { recomputeStats } from './leveling'
import { altarDuration, rollAltarBuff } from './mapEventRules'
import type { MapEventDef } from './mapEvents'
import { dropPickup } from './pickups'
import { actAs, nearestPlayer, playerWithin, standing } from './players'
import { dropPresents } from './presents'
import type { Game, Player } from './types'
import * as dm from '../engine/dmath'

/**
 * A Christmas run's own map events (Natal 2026), placed by the regular
 * director like an altar or Meowth, and only in a Christmas run: their weight
 * is 0 in any other, where the director's draw stays what it was.
 *
 * - Pinheiro de luzes (`lightPine`): a pine with its lights out. Standing by
 *   it turns them on, string by string; lit, it cheers the whole team (a
 *   short buff for every Pokémon standing) and leaves presents under it.
 * - Delibird viajante (`courier`): Delibird passing by with its sack. Stand
 *   with it and it trades presents out of the run's sack for a Poké Ball (a
 *   new move or item for the build), one for each player in co-op.
 *
 * The shell hears of them through `natalMap` events (`ChristmasNotice`).
 * Numbers in `CHRISTMAS_RUN`. `mapEvents.ts` spreads these in as it loads, so
 * this module imports nothing that module doesn't already load itself (and
 * `presents.ts`, a leaf): the simulation's load order stays what it was.
 */
export type ChristmasEventStates = {
  /** `glow` (0..1) fills while someone stands by it; `lit` is the seconds it still shines once on (0 before); `buff` is its cheer. */
  lightPine: { glow: number; lit: number; buff: BuffId }
  /** `stand` (0..`courier.stand` s) fills while someone stands with it; `told`: it already said the sack is short, until they step away. */
  courier: { stand: number; dir: Dir8; told: boolean }
}

export type ChristmasEventKind = keyof ChristmasEventStates

/** What the shell hears about a Christmas run's map events (`natalMap`). */
export type ChristmasNotice =
  | { kind: 'pineLit'; buff: BuffId; presents: number }
  /** Delibird came by, traded (`cost` presents for a Poké Ball), found the sack `cost - have` short, or flew on. */
  | { kind: 'courier'; cost: number }
  | { kind: 'courierTrade'; cost: number }
  | { kind: 'courierShort'; cost: number; have: number }
  | { kind: 'courierLeft' }

const notify = (g: Game, notice: ChristmasNotice) => g.events.push({ kind: 'natalMap', notice })

/** A Christmas map event as `christmasStand` reads it (`MapEventOf` of either kind fits). */
type ChristmasStop = { [K in ChristmasEventKind]: { kind: K; x: number; y: number; state: ChristmasEventStates[K] } }[ChristmasEventKind]

/**
 * Whether `p` stands where a Christmas map event fills by standing: an unlit
 * pine's ring, or Delibird's while the run's sack can pay for a trade (the
 * same reach `playerWithin` gives their `update`). A lunge stops there
 * (`inStandRing`, `holdsCarry` in `attacks.ts`), like at a chest, so a move
 * that keeps carrying the player (Flame Charge, Aqua Step) can't hop them off it.
 */
export const christmasStand = (g: Pick<Game, 'christmas'>, ev: ChristmasStop, p: Pick<Player, 'x' | 'y' | 'radius'>) => {
  if (ev.kind === 'lightPine' ? ev.state.lit > 0 : g.christmas === null || g.christmas.presents < CHRISTMAS_RUN.courier.cost) return false
  const r = (ev.kind === 'lightPine' ? CHRISTMAS_RUN.pine.radius : CHRISTMAS_RUN.courier.radius) + p.radius
  return dm.sq(p.x - ev.x) + dm.sq(p.y - ev.y) < r * r
}

const LIGHTS = ['#ffe070', '#ff6058', '#58d0ff', '#78e878', '#ffffff'] as const

export const CHRISTMAS_EVENTS: { [K in ChristmasEventKind]: MapEventDef<K> } = {
  lightPine: {
    spawn: { from: CHRISTMAS_RUN.pine.from, weight: (g) => (g.christmas ? CHRISTMAS_RUN.pine.weight : 0), max: 1, lifetime: CHRISTMAS_RUN.pine.lifetime, distance: [160, 270] },
    marker: true,
    create: (g) => ({ glow: 0, lit: 0, buff: rollAltarBuff(g.rng, g.player.buffs) }),
    update: (g, ev, dt) => {
      const P = CHRISTMAS_RUN.pine
      const s = ev.state
      if (ev.gone >= 0) return
      if (s.lit > 0) {
        // Its lights stay on for a while, then it's just a tree again.
        s.lit -= dt
        if (s.lit <= 0) ev.gone = 0
        return
      }
      const near = playerWithin(g, ev.x, ev.y, P.radius, true) !== null
      s.glow = Math.max(0, Math.min(1, s.glow + (near ? dt : -dt) / P.light))
      // Someone is lighting it: it waits.
      if (s.glow > 0) ev.ttl = Math.max(ev.ttl, ev.age + 4)
      if (s.glow < 1) return
      s.lit = P.shine
      ev.ttl = Infinity
      // Every Pokémon standing gets the cheer, wherever on the map.
      const before = g.player
      for (const p of g.players) {
        if (!standing(g, p)) continue
        addBuff(p.buffs, s.buff, altarDuration(s.buff))
        actAs(g, p)
        recomputeStats(g)
      }
      actAs(g, before)
      dropPresents(g, ev.x, ev.y + 4, P.presents)
      burst(g, ev.x, ev.y - 18, { colors: LIGHTS, count: 46, speed: 120, ttl: 0.9, gravity: -40 })
      notify(g, { kind: 'pineLit', buff: s.buff, presents: P.presents })
    },
  },
  courier: {
    spawn: { from: CHRISTMAS_RUN.courier.from, weight: (g) => (g.christmas ? CHRISTMAS_RUN.courier.weight : 0), max: 1, lifetime: CHRISTMAS_RUN.courier.lifetime, distance: [130, 200] },
    marker: true,
    create: () => ({ stand: 0, dir: 0, told: false }),
    enter: (g) => notify(g, { kind: 'courier', cost: CHRISTMAS_RUN.courier.cost }),
    update: (g, ev, dt) => {
      const C = CHRISTMAS_RUN.courier
      const c = g.christmas
      if (c === null || ev.gone >= 0) return
      const s = ev.state
      // It looks at whoever is nearest.
      const p = nearestPlayer(g, ev.x, ev.y)
      if (p.x !== ev.x || p.y !== ev.y) s.dir = dir8(p.x - ev.x, p.y - ev.y)
      const buyer = playerWithin(g, ev.x, ev.y, C.radius, true)
      if (!buyer) {
        s.stand = Math.max(0, s.stand - dt)
        s.told = false
        return
      }
      // Someone came to trade: it waits for them.
      ev.ttl = Math.max(ev.ttl, ev.age + 4)
      if (c.presents < C.cost) {
        s.stand = 0
        if (!s.told) notify(g, { kind: 'courierShort', cost: C.cost, have: c.presents })
        s.told = true
        return
      }
      s.stand += dt
      if (s.stand < C.stand) return
      c.presents -= C.cost
      // A Poké Ball: one for each player still in a co-op run, theirs alone (as a boss's is), since the sack is the whole team's.
      if (g.coop === null) dropPickup(g, ev.x, ev.y + 10, 'pokeball')
      else {
        for (const q of g.players) {
          if (q.gone) continue
          dropPickup(g, ev.x, ev.y + 10, 'pokeball')
          g.pickups[g.pickups.length - 1]!.owner = q.slot
        }
      }
      burst(g, ev.x, ev.y - 10, { colors: ['#ffffff', '#f2b824', '#d83a3a', '#ffe98a'], count: 30, speed: 100, ttl: 0.7, gravity: 60 })
      notify(g, { kind: 'courierTrade', cost: C.cost })
      ev.gone = 0
    },
    expire: (g) => notify(g, { kind: 'courierLeft' }),
  },
}
