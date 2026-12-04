import { pin, PIN_EVERY } from './kit'
import { circle, lane, type Circle, type Pt } from '../arenas'
import type { BossPattern } from '../bosses'
import type { LegendDomain } from '../domains'
import type { EnemyId } from '../enemies'
import * as dm from '../../engine/dmath'

/**
 * Kyurem's domain, the Ice Cathedral (Natal's event rift, `EVENT_RIFTS`: only
 * a Christmas run of the event's second week brings it). The old cold that
 * wants the winter to last for good: a nave of frosted stone climbed north as
 * a freezing mist closes behind, its corridors sheets of ice the player slides
 * on while stalactites fall from the vault, with Snorunt, Frigibax, Cryogonal
 * and Glalie coming down the aisle. Then the choir, a round floor ringed by
 * old glacier, where Kyurem waits.
 *
 * The battle (the mechanics the data can't say are `game/kyuremDomain.ts`'s):
 * (1) Glaciate: lances of cold cross the whole choir and every strip they
 *     burn stays frozen for a while, slippery ice between the safe stone;
 * (2) the walls close: the glacier grows in from the rim, the room shrinking
 *     around the player. Four ice pillars hold it: breaking one throws the
 *     walls back, and they grow again after a while. Ice Burn only spares
 *     whoever stands right by Kyurem;
 * (3) the blizzard: the choir whites out but for a ring around the player
 *     (every attack and its warning shows through it, and so does Kyurem), and
 *     each Freeze Shock, a block of charged ice only the marked shelters
 *     escape, cracks the floor open where it lands.
 * At the capture the storm breaks and the aurora comes out (`render/kyurem.ts`).
 */

const R = 190

/** Spires of old ice around the choir: cover from Ice Beam. */
const SPIRES = [
  [-124, -64],
  [124, -64],
  [-136, 66],
  [136, 66],
  [0, -156],
] as const

/** The ice pillars' species: no Pokémon, a thing that stands and breaks (`ENEMIES.kyuremPillar`). */
const PILLAR = 'kyuremPillar' satisfies EnemyId

/** A fissure: holes strung along a broken line from `from` to `to` (arena px), `r` px wide, kinked by `bend`. */
const fissure = (from: Pt, to: Pt, r: number, bend: number): Circle[] => {
  const len = Math.sqrt((to[0] - from[0]) * (to[0] - from[0]) + (to[1] - from[1]) * (to[1] - from[1]))
  const steps = Math.max(2, dm.round(len / (r * 1.3)))
  const nx = -(to[1] - from[1]) / len
  const ny = (to[0] - from[0]) / len
  return Array.from({ length: steps + 1 }, (_, i) => {
    // A zigzag that dies out at both ends, so a fissure tapers.
    const swell = dm.sin((i / steps) * Math.PI)
    const off = (i % 2 === 0 ? 1 : -1) * bend * swell
    return circle(dm.round(from[0] + ((to[0] - from[0]) * i) / steps + nx * off), dm.round(from[1] + ((to[1] - from[1]) * i) / steps + ny * off), Math.max(5, dm.round(r * (0.6 + 0.4 * swell))))
  })
}

/**
 * The Ice Cathedral's own rules (`game/kyuremDomain.ts` plays them,
 * `render/kyurem.ts` draws them), each by the battle phase it belongs to
 * (from 0).
 */
export const CATHEDRAL = {
  /**
   * Stalactites over the crossing: from `first` s in, one every `every` s
   * around a player, its shadow warning `delay` s before it lands; every
   * `bigEvery`-th is a big one on their path.
   */
  fall: { first: 2.5, every: 1.1, delay: 1.25, radius: 13, damage: 12, bigEvery: 4, bigRadius: 24, bigDamage: 18 },
  /**
   * Glaciate's frost: a lance of cold at least `minLength` px long (the ones
   * that cross the choir; Ice Beam is shorter) leaves its strip frozen for
   * `lasts` s, `widen` px wider than the lance each side; at most `max`
   * strips at once (the oldest thaws).
   */
  frost: { lasts: 8, max: 12, minLength: 400, widen: 3 },
  /**
   * The closing walls (`phase`): `wait` s into the phase the glacier starts
   * growing in from the rim (`from`), `pace` px a second, down to `min`. A
   * pillar broken throws it back `open` px over `ease` s.
   */
  walls: { phase: 1, from: R, min: 88, wait: 2.6, pace: 6, open: 36, ease: 0.6 },
  /**
   * The ice pillars that hold the walls: where they stand (arena px, all
   * inside the walls at their closest), their HP as a share of Kyurem's, the
   * body they're hit by (px), the seconds one takes to rise and how long
   * after it broke another grows in its place.
   */
  pillars: {
    id: PILLAR,
    posts: [[-54, -42], [54, -42], [-50, 46], [50, 46]] as readonly Pt[],
    hp: 0.055,
    radius: 9,
    rise: 1.2,
    regrow: 13,
  },
  /**
   * The blizzard (`phase`): how much of the view it whites out (`shade`,
   * 0..1), how far the player sees through it (`light`, px) and how far
   * Kyurem shows through it (`boss`); it settles over `settle` s.
   */
  blizzard: { phase: 2, shade: 0.88, light: 78, boss: 34, settle: 2.2 },
  /**
   * Freeze Shock's cracks (`phase`): each blast that lands opens the next set
   * of fissures (two a set), shown `warn` s before the floor falls away; once
   * every set is open the floor holds. Every one keeps clear of the choir's
   * middle.
   */
  cracks: {
    phase: 2,
    warn: 1.6,
    sets: [
      [fissure([-150, -40], [-64, -86], 10, 7), fissure([70, 70], [146, 40], 10, 7)],
      [fissure([-40, 164], [-22, 84], 10, 7), fissure([60, -150], [86, -74], 10, 7)],
      [fissure([-152, 62], [-76, 34], 9, 6), fissure([150, -52], [96, -18], 9, 6)],
    ] as readonly (readonly (readonly Circle[])[])[],
  },
} as const

/** Glaciate: lances of cold from past the screen's edge, `spread` px apart (the gaps are the safe lanes), each leaving its strip frozen (`CATHEDRAL.frost`). */
const glaciate = (every: number, count: number, spread: number, windup = 1.2, damage = 18): BossPattern => ({
  kind: 'beam', every, source: 'edge', count, spread, windup, duration: 0.45, width: 13, length: 560, damage, visual: 'ice',
})

/** Icy Wind: a ring of ice shards out of Kyurem; `gap` (rad) leaves an arc open. */
const icyWind = (every: number, count: number, speed: number, gap?: number): BossPattern => ({ kind: 'ring', every, count, speed, radius: 5, damage: 14, visual: 'ice', ...(gap ? { gap } : {}) })

/** Icicles falling along the player's path. */
const icicles = (every: number, count: number, spread = 0): BossPattern => ({
  kind: 'strikes', every, target: 'player', count, spread, radius: 15, delay: 1.1, damage: 14, visual: 'ice', ...(spread === 0 ? { lead: 1 } : {}),
})

export const KYUREM_DOMAIN: LegendDomain = {
  omen: { weather: 'snow', sky: 'blizzard' },
  backdrop: 'cave',
  entrance: 'descend',
  music: 'kyurem',
  hp: 1.25,
  battleTime: 200,
  touch: 0.8,
  cast: [PILLAR],
  crossing: {
    // The nave: six bays of frosted stone climbing north, joined by aisles frozen over (`ice`): the player slides down every one of them.
    floor: [
      circle(0, 0, 70),
      lane([0, -36], [40, -250], 84),
      circle(44, -290, 84),
      lane([44, -340], [-48, -560], 82),
      circle(-48, -606, 92),
      lane([-48, -670], [34, -866], 84),
      circle(36, -908, 82),
      lane([36, -956], [-40, -1156], 80),
      circle(-40, -1204, 96),
      lane([-40, -1272], [28, -1462], 82),
      circle(30, -1506, 84),
      lane([30, -1560], [0, -1890], 78),
    ],
    holes: [circle(-52, -612, 22), circle(-8, -1216, 20)],
    ice: [
      lane([6, -70], [36, -216], 84),
      lane([32, -366], [-36, -530], 82),
      lane([-36, -692], [24, -836], 84),
      lane([26, -982], [-30, -1124], 80),
      lane([-30, -1294], [20, -1432], 82),
      lane([26, -1586], [4, -1800], 78),
      circle(-84, -1190, 30),
      circle(74, -300, 26),
    ],
    pattern: 'frost',
    solids: [
      { piece: 'iceSpire', x: -42, y: 22 },
      { piece: 'iceSpire', x: 46, y: -14 },
      { piece: 'iceSpire', x: 6, y: -298 },
      { piece: 'iceSpire', x: 100, y: -262 },
      { piece: 'iceSpire', x: -108, y: -624 },
      { piece: 'iceSpire', x: 14, y: -576 },
      { piece: 'iceSpire', x: 76, y: -926 },
      { piece: 'iceSpire', x: -8, y: -884 },
      { piece: 'iceSpire', x: -90, y: -1238 },
      { piece: 'iceSpire', x: 22, y: -1244 },
      { piece: 'iceSpire', x: 72, y: -1524 },
      { piece: 'iceSpire', x: -16, y: -1498 },
    ],
    start: [0, 18],
    gate: -1856,
    threat: { kind: 'frost', start: 150, stop: -1800, delay: 2.5, speed: 29, rush: 2.4, gap: 170, damage: 0.05, every: 0.5, push: 34, ground: 'none' },
    retinue: {
      first: 1.5,
      every: 3.2,
      count: 2,
      max: 8,
      members: [
        { id: 'snorunt', weight: 5, role: 'runner' },
        { id: 'frigibax', weight: 3, role: 'runner' },
        { id: 'cryogonal', weight: 2, role: 'spitter' },
        { id: 'glalie', weight: 1, role: 'elite' },
      ],
    },
    theme: 'snow',
  },
  arena: {
    at: [0, -2040],
    floor: [circle(0, 0, R)],
    pattern: 'frost',
    solids: SPIRES.map(([x, y]) => ({ piece: 'iceSpire', x, y })),
    boss: [0, -40],
    player: [0, 118],
  },
  phases: [
    {
      below: 1,
      steer: { kind: 'anchor', x: 0, y: -6, drift: 30, pace: 0.5 },
      patterns: [
        pin('ice', 12, PIN_EVERY),
        glaciate(6.2, 3, 62),
        icyWind(4.6, 12, 56),
        // Ice Beam: aimed at the player, stopped by the spires.
        { kind: 'beam', every: 6.8, source: 'boss', count: 1, spread: 0, windup: 1.1, duration: 0.5, width: 12, length: 360, damage: 16, visual: 'ice', blocked: true },
        { kind: 'summon', every: 13, enemies: ['snorunt'], count: 2, max: 3, radius: 70, role: 'runner' },
        { from: 'hard', ...icicles(5.4, 3) },
      ],
      // Glaciate in full: three sweeps of lances, each freezing its strips; the lanes left dry are the way through.
      ultimate: {
        move: 'Glaciate',
        first: 10,
        every: 24,
        steps: [
          { at: 0, pattern: glaciate(0, 4, 64, 1.5, 22) },
          { at: 1.8, pattern: glaciate(0, 4, 64, 1.3, 22) },
          { at: 3.6, pattern: glaciate(0, 4, 64, 1.2, 22) },
        ],
      },
    },
    {
      below: 0.66,
      shift: 2.2,
      steer: { kind: 'hold', range: 84, pace: 0.6 },
      patterns: [
        pin('ice', 12, PIN_EVERY),
        // Ice Shard: a fan at the player.
        { kind: 'volley', every: 4.2, count: 5, arc: 0.9, speed: 100, windup: 0.9, radius: 5, damage: 14, visual: 'ice' },
        icyWind(5.8, 16, 54, 1),
        icicles(5, 3),
        // Dragon Tail: a sweep around itself.
        { kind: 'strikes', every: 6.6, target: 'self', count: 1, spread: 0, radius: 44, delay: 1.2, damage: 18, visual: 'dragon' },
      ],
      // Ice Burn: the cold that burns bursts out across the whole room; only right by Kyurem, in the eye of it, is there shelter.
      ultimate: {
        move: 'Ice Burn',
        first: 9,
        every: 21,
        steps: [
          { at: 0, pattern: { kind: 'blast', every: 0, windup: 3, damage: 28, safe: 'near', radius: 58, visual: 'ice' } },
          { at: 3.4, pattern: icyWind(0, 20, 60, 0.9) },
        ],
      },
    },
    {
      below: 0.33,
      shift: 2.6,
      steer: { kind: 'chase', pace: 0.55 },
      patterns: [
        pin('ice', 12, PIN_EVERY),
        // Dragon Rush out of the white: a lane marked through the player, then it comes down it.
        { kind: 'dash', every: 7.6, windup: 1.15, speed: 230, width: 20, damage: 20, count: 2 },
        icyWind(4.6, 16, 60),
        { kind: 'volley', every: 5.2, count: 5, arc: 1, speed: 104, windup: 0.9, radius: 5, damage: 14, visual: 'ice' },
        icicles(4.8, 5, 70),
      ],
      // Freeze Shock: a block of charged ice over the whole choir; only the marked shelters escape it, and the floor cracks where it lands (`CATHEDRAL.cracks`).
      ultimate: {
        move: 'Freeze Shock',
        first: 6,
        every: 20,
        steps: [
          { at: 0, pattern: { kind: 'blast', every: 0, windup: 2.9, damage: 30, safe: 'spots', spots: 3, visual: 'ice' } },
          { at: 3.3, pattern: icyWind(0, 22, 64, 0.9) },
        ],
      },
    },
  ],
}
