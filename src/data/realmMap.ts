/**
 * The Poké Realm's town: its rooms, as plain geometry. Every city
 * (`REALM_CITIES` in `net/realm.ts`) is a copy of the same town. Import-free,
 * like `net/realm.ts`, because the relay reads the bounds to check steps;
 * what a room looks like (its art, props, NPCs, music) is the game's,
 * `render/realmArt.ts` (where each piece stands: `render/realmLayout.ts`),
 * keyed by the same ids.
 *
 * Units are world px (the game's low internal resolution, as the lobby's).
 * `solid` shapes block walking (the client keeps its trainer out of them; the
 * relay only checks the bounds and the speed). A `door` is a rect that, walked
 * into, takes the trainer to `to`, landing at `spawn`. A `spot` is something
 * to walk up to and press E or tap: a portal, a board, a counter.
 */

import { CHALET_LOT, CHALET_ROOM } from './chaletRoom'

export type Rect = { x: number; y: number; w: number; h: number }

export type Point = { x: number; y: number }

export type Shape = ({ kind: 'rect' } & Rect) | { kind: 'oval'; x: number; y: number; rx: number; ry: number }

/** What a spot does when used. */
export type SpotKind =
  | 'coopPortal'
  | 'arenaPortal'
  | 'board'
  | 'bases'
  | 'myBase'
  | 'carpenter'
  | 'host'
  | 'pool'
  | 'counter'
  | 'bench'
  /** Mini games (`data/minigames.ts`): a fishing spot, a game table (its `id` is the table's, `games` what it plays), an arcade cabinet. */
  | 'fishing'
  | 'gameTable'
  | 'cabinet'
  /** The arcade's prize counter: what the games' trophies are. */
  | 'prizes'
  /** The Rocket Game Corner (`data/rocketCorner.ts`): Meowth's token machine, the prize counter and the poster that hides the way to the Hideout. */
  | 'tokens'
  | 'rocketPrizes'
  | 'poster'
  /** The stairs down to the Rocket Hideout the poster's switch opens (`CORNER_STAIRS`): the screen's own, never in a room's `spots`. */
  | 'hideoutStairs'
  /** Natal's community tree on the plaza (`data/realmNatal.ts`): the screen's own while the winter is up, never in a room's `spots`. */
  | 'natalTree'
  /** Natal 2026's Chalé do Delibird (`data/chaletRoom.ts`): a present (`id`: its box), an easter egg (`id`), Delibird, and his sack (the event's presents, the currency: the Presentes de Natal sheet). */
  | 'present'
  | 'chaletEgg'
  | 'chaletHost'
  | 'chaletSack'

/** The town's rooms (their shapes are `REALM_ROOMS`). */
export const TOWN_ROOMS = ['plaza', 'pier', 'cafe', 'trail', 'arcade', 'gameCorner', 'chalet'] as const

export type TownRoomId = (typeof TOWN_ROOMS)[number]

export const isTownRoomId = (v: unknown): v is TownRoomId => typeof v === 'string' && (TOWN_ROOMS as readonly string[]).includes(v)

/** A way into another room: where it is, where it leads and where a trainer lands there. `sign`: where its label floats instead of the door's middle (a door behind a piece whose own label would cover it). */
export type Door = { at: Rect; to: TownRoomId; spawn: Point; sign?: Point }

/**
 * `id`: a game table's id (`net/realmTables.ts`, unique in its room).
 * `games`: the mini games it opens (`MinigameId`s; one opens at once, more
 * ask which): a cabinet's or a table's.
 */
export type Spot = {
  kind: SpotKind
  at: Point
  reach: number
  id?: string
  games?: readonly string[]
  /** Where a trainer using it faces (a `Facing`, 0 down … 4 up): a fishing spot, toward the water. */
  face?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
  /** A bench's seats (a sofa's, a beach chair's; `perch`, `net/realm.ts`): where a trainer sitting there goes (the seat's front edge) and faces. */
  seats?: readonly TownSeat[]
  /** How tall (px) a bench's art stands, for its tap box and for its prompt to float over it; a park bench's 34 without it. */
  tall?: number
  /** Spots of one group (the Game Corner's rows of slot machines) share one label, floating over the one nearest the trainer. */
  group?: string
}

export type TownSeat = { x: number; y: number; face: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 }

/** The two seats of a park bench (`shop/prop-bench`) standing at (x, y), its seat facing down-left; mirrored (`prop-bench-w`), down-right. */
const benchSeats = (x: number, y: number, mirrored = false): readonly TownSeat[] =>
  mirrored
    ? [
        { x: x + 7, y: y - 8, face: 1 },
        { x: x - 6, y: y - 13, face: 1 },
      ]
    : [
        { x: x - 7, y: y - 8, face: 7 },
        { x: x + 6, y: y - 13, face: 7 },
      ]

/** The two seats of the café's sofa (`realm/cafe-sofa`) standing at (x, y), facing the room. */
const sofaSeats = (x: number, y: number): readonly TownSeat[] => [
  { x: x - 12, y: y - 9, face: 0 },
  { x: x + 12, y: y - 9, face: 0 },
]

/**
 * A beach chair under its parasol (`realm/umbrella`) standing at (x, y): one
 * seat, facing down-left, its spot on the sand before it; mirrored (`flip` in
 * the layout), down-right. The art's middle is the parasol's, so the chair
 * lies a little to its side; Natal's snowy twin keeps it in the same place.
 */
const beachChair = (x: number, y: number, mirrored = false) => {
  const side = mirrored ? -1 : 1
  return { kind: 'bench', at: { x: x + side * 8, y: y + 12 }, reach: 20, tall: 64, seats: [{ x: x + side * 4, y: y - 20, face: mirrored ? 1 : 7 }] } as const satisfies Spot
}

export type TownRoom = { w: number; h: number; spawn: Point; solid: readonly Shape[]; doors: readonly Door[]; spots: readonly Spot[] }

const rect = (x: number, y: number, w: number, h: number): Shape => ({ kind: 'rect', x, y, w, h })
const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'oval', x, y, rx, ry })
/** What a tree, a bush, a lamp post and a signpost standing with their feet at (x, y) keep walkers off: their trunk, their mass, their post. */
const trunk = (x: number, y: number) => oval(x, y - 4, 10, 5)
const shrub = (x: number, y: number) => oval(x, y - 6, 14, 7)
const post = (x: number, y: number) => oval(x, y - 1, 5, 3)

/**
 * The town, matching its art (`render/realmLayout.ts`, where each piece
 * stands; `render/realmLayout.test.ts` holds the two together). The plaza is
 * where every trainer lands: the co-op portal on the west and the Arena's on
 * the east, the board (today's Desafio, the Festival, events) on the north-west,
 * the café on the north, whose door is the café's, and the roads west to the trail and east to the
 * pier. The pier has the lagoon Water types swim in (it doesn't block: the
 * others wade), a bench, two beach chairs under their parasols and, off the boardwalk's end, a fishing platform with
 * two fishing spots; the sea around it does block. The café has its
 * counter and two sofas, and the trail is the Secret Base Grove: your own
 * base's entrance at the head of its clearing (one `myBase` spot; the art
 * shows the exterior your base wears), the board of public bases on the
 * west, Bibarel's carpentry to the south and the grove's host (`host`),
 * who explains it all, by the road in.
 */
/**
 * Where the Rocket Game Corner's pieces stand (`REALM_ROOMS.gameCorner`, and
 * its art in `render/realmLayout.ts`, which reads this): the slot machines'
 * columns and the feet of their three rows (a stool 14 px before each), the
 * stools Team Rocket's Pokémon sit on (their species and the way they face), Meowth at the till, the Koffing Sweep
 * tables' feet (two stools before each, 12 px to either side), and the token machines by the door.
 */
export const CORNER_FLOOR = {
  slots: [36, 64, 92, 120, 148, 176],
  rows: [104, 166, 228],
  taken: [
    { x: 92, y: 118, dex: 109, facing: 4 },
    { x: 148, y: 242, dex: 19, facing: 4 },
    { x: 302, y: 208, dex: 23, facing: 4 },
    { x: 370, y: 274, dex: 41, facing: 4 },
  ],
  clerk: { x: 294, y: 116 },
  tables: [
    { x: 290, y: 196 },
    { x: 382, y: 196 },
    { x: 290, y: 262 },
    { x: 382, y: 262 },
  ],
  tokens: [30, 58],
  tokenY: 298,
} as const

/**
 * The way down to the Rocket Hideout in the Game Corner's floor, east of the
 * R rug: the poster's switch opens it, and it stays open while the save holds
 * a pass (`game/hideoutPass.ts`). It's each player's own (the relay never
 * hears of it, and the room's `spots` keep their indices): the screen adds the
 * spot at its south edge and keeps its trainer out of the `hole`.
 */
export const CORNER_STAIRS = {
  hole: { x: 258, y: 68, w: 30, h: 24 },
  spot: { kind: 'hideoutStairs', at: { x: 273, y: 100 }, reach: 14 },
} as const satisfies { hole: Rect; spot: Spot }

export const REALM_ROOMS = {
  plaza: {
    w: 640,
    h: 480,
    spawn: { x: 320, y: 404 },
    solid: [
      rect(270, 60, 122, 52),
      rect(272, 108, 40, 14),
      rect(331, 112, 14, 10),
      rect(352, 108, 34, 14),
      rect(78, 102, 52, 12),
      // The Rocket Game Corner's building on the north-east, its double door the way in.
      rect(412, 62, 116, 50),
      rect(414, 108, 44, 12),
      rect(482, 108, 44, 12),
      rect(106, 206, 88, 26),
      rect(446, 206, 88, 26),
      oval(320, 300, 42, 18),
      post(246, 262),
      post(394, 262),
      post(270, 372),
      post(370, 372),
      rect(156, 290, 32, 10),
      rect(452, 290, 32, 10),
      oval(204, 390, 40, 20),
      oval(436, 390, 40, 20),
      post(28, 236),
      post(612, 236),
      ...[trunk(40, 104), trunk(92, 64), trunk(600, 104), trunk(560, 58), trunk(44, 400), trunk(36, 470), shrub(92, 462)],
      ...[trunk(600, 404), trunk(604, 474), shrub(548, 466)],
    ],
    doors: [
      { at: { x: 0, y: 236, w: 10, h: 40 }, to: 'trail', spawn: { x: 600, y: 256 } },
      { at: { x: 630, y: 236, w: 10, h: 40 }, to: 'pier', spawn: { x: 40, y: 256 } },
      { at: { x: 308, y: 108, w: 26, h: 10 }, to: 'cafe', spawn: { x: 200, y: 272 } },
      { at: { x: 458, y: 112, w: 24, h: 8 }, to: 'gameCorner', spawn: { x: 220, y: 290 }, sign: { x: 452, y: 86 } },
      // Natal 2026's chalet, on the lot west of the café: there only on the room's days (`ROOM_DAYS`).
      { at: CHALET_LOT.door, to: 'chalet', spawn: CHALET_LOT.landing, sign: CHALET_LOT.sign },
    ],
    spots: [
      { kind: 'coopPortal', at: { x: 150, y: 252 }, reach: 28 },
      { kind: 'arenaPortal', at: { x: 490, y: 252 }, reach: 28 },
      { kind: 'board', at: { x: 104, y: 130 }, reach: 24 },
      { kind: 'bench', at: { x: 172, y: 314 }, reach: 20, seats: benchSeats(172, 300) },
      { kind: 'bench', at: { x: 468, y: 314 }, reach: 20, seats: benchSeats(468, 300, true) },
    ],
  },
  pier: {
    w: 640,
    h: 480,
    spawn: { x: 40, y: 256 },
    solid: [
      rect(574, 0, 66, 168),
      // The sea south of the boardwalk, around the fishing platform.
      rect(574, 216, 14, 264),
      rect(632, 216, 8, 264),
      rect(588, 262, 44, 218),
      rect(0, 446, 640, 34),
      oval(600, 470, 80, 60),
      oval(514, 142, 28, 10),
      oval(468, 150, 24, 8),
      oval(558, 156, 20, 7),
      rect(590, 180, 44, 14),
      oval(452, 228, 14, 5),
      oval(256, 398, 20, 6),
      oval(548, 404, 20, 6),
      oval(392, 236, 16, 6),
      oval(252, 285, 24, 7),
      oval(430, 290, 22, 8),
      oval(410, 371, 20, 7),
      rect(76, 320, 32, 10),
      post(168, 222),
      post(168, 300),
      post(24, 216),
      post(591, 258),
      post(629, 258),
      ...[trunk(252, 214), trunk(528, 300), trunk(180, 412)],
      ...[trunk(40, 100), trunk(104, 70), shrub(160, 100), trunk(260, 64), shrub(298, 112), trunk(40, 430)],
      rect(332, 96, 120, 38),
    ],
    doors: [
      { at: { x: 0, y: 226, w: 10, h: 60 }, to: 'plaza', spawn: { x: 600, y: 256 } },
      { at: { x: 371, y: 134, w: 24, h: 6 }, to: 'arcade', spawn: { x: 200, y: 268 } },
    ],
    spots: [
      { kind: 'pool', at: { x: 340, y: 304 }, reach: 120 },
      { kind: 'bench', at: { x: 92, y: 344 }, reach: 20, seats: benchSeats(92, 330) },
      // The fishing platform off the boardwalk's end (`MINIGAMES.fishing`): two places at its edge, facing the sea.
      { kind: 'fishing', at: { x: 603, y: 254 }, reach: 12, face: 0 },
      { kind: 'fishing', at: { x: 618, y: 254 }, reach: 12, face: 0 },
      // Last in the list: a stamp's deed names a bench by its index here, and players already hold `bench:pier:1`.
      beachChair(256, 404),
      beachChair(548, 410, true),
    ],
  },
  cafe: {
    w: 400,
    h: 300,
    spawn: { x: 200, y: 272 },
    solid: [
      rect(0, 0, 400, 64),
      rect(110, 64, 180, 36),
      rect(44, 128, 52, 22),
      rect(304, 128, 52, 22),
      oval(70, 190, 24, 9),
      oval(330, 190, 24, 9),
      oval(110, 256, 24, 9),
      oval(290, 256, 24, 9),
      // The round tables of four in the middle (Ludo, Unown): the top and the front stool.
      ...[150, 250].flatMap((x) => [oval(x, 182, 22, 7), oval(x, 205, 9, 4)]),
      oval(150, 296, 10, 4),
      ...[22, 378].flatMap((x) => [oval(x, 92, 9, 5), oval(x, 292, 9, 5)]),
      rect(0, 64, 6, 236),
      rect(394, 64, 6, 236),
    ],
    doors: [{ at: { x: 170, y: 290, w: 60, h: 10 }, to: 'plaza', spawn: { x: 320, y: 136 } }],
    spots: [
      { kind: 'counter', at: { x: 200, y: 112 }, reach: 24 },
      { kind: 'bench', at: { x: 70, y: 166 }, reach: 20, seats: sofaSeats(70, 150) },
      { kind: 'bench', at: { x: 330, y: 166 }, reach: 20, seats: sofaSeats(330, 150) },
      // The game tables by the door (`net/realmTables.ts`): a trainer plays from in front, seated on a stool by the relay.
      { kind: 'gameTable', at: { x: 110, y: 280 }, reach: 26, id: 'cafe-1', games: ['fourInRow', 'typeDuel'] },
      { kind: 'gameTable', at: { x: 290, y: 280 }, reach: 26, id: 'cafe-2', games: ['fourInRow', 'typeDuel'] },
      // The round tables of four (the open tables, `TableRules.open`): 2 to 4 trainers, bots in the empty seats, one on each side.
      { kind: 'gameTable', at: { x: 150, y: 228 }, reach: 30, id: 'cafe-3', games: ['ludo', 'unown', 'snowFight'] },
      { kind: 'gameTable', at: { x: 250, y: 228 }, reach: 30, id: 'cafe-4', games: ['unown', 'ludo', 'snowFight'] },
    ],
  },
  trail: {
    w: 640,
    h: 480,
    spawn: { x: 600, y: 256 },
    solid: [
      oval(322, 166, 56, 14),
      post(244, 196),
      post(400, 196),
      rect(100, 192, 92, 14),
      post(500, 236),
      post(364, 324),
      // The Zona Safári's gate, roped off across its opening, and its keeper.
      rect(514, 200, 96, 18),
      oval(626, 215, 8, 4),
      rect(274, 346, 102, 52),
      rect(258, 390, 28, 12),
      rect(200, 388, 44, 14),
      rect(430, 300, 32, 10),
      rect(180, 290, 32, 10),
      rect(32, 244, 104, 42),
      oval(148, 278, 9, 4),
      oval(556, 289, 8, 4),
      oval(610, 324, 14, 7),
      oval(232, 466, 14, 7),
      ...[trunk(160, 96), trunk(236, 70), trunk(404, 72), trunk(486, 104), trunk(600, 120), shrub(70, 170), trunk(40, 110)],
      ...[trunk(40, 380), trunk(112, 330), shrub(150, 452), trunk(500, 390), trunk(566, 440), shrub(440, 452), trunk(620, 474), trunk(30, 476)],
    ],
    doors: [{ at: { x: 630, y: 226, w: 10, h: 60 }, to: 'plaza', spawn: { x: 40, y: 256 } }],
    spots: [
      { kind: 'myBase', at: { x: 318, y: 196 }, reach: 26 },
      { kind: 'bases', at: { x: 146, y: 222 }, reach: 26 },
      { kind: 'carpenter', at: { x: 318, y: 420 }, reach: 28 },
      { kind: 'host', at: { x: 556, y: 310 }, reach: 24 },
      { kind: 'bench', at: { x: 446, y: 324 }, reach: 20, seats: benchSeats(446, 310) },
      { kind: 'bench', at: { x: 196, y: 314 }, reach: 20, seats: benchSeats(196, 300) },
      // Last in the list: a stamp's deed names a bench by its index here, and players already hold `bench:trail:4` and `:5`.
      { kind: 'cabinet', at: { x: 548, y: 228 }, reach: 32, games: ['safari'] },
      // The Escavação: the mine on the west side, its keeper Excadrill by the entrance.
      { kind: 'cabinet', at: { x: 78, y: 300 }, reach: 28, games: ['dig'] },
    ],
  },
  arcade: {
    w: 400,
    h: 300,
    spawn: { x: 200, y: 268 },
    solid: [
      rect(0, 0, 400, 64),
      ...[52, 92, 132, 172].map((x) => rect(x - 11, 84, 22, 16)),
      rect(278, 64, 88, 56),
      oval(264, 110, 9, 5),
      oval(28, 160, 14, 6),
      oval(28, 206, 14, 6),
      oval(380, 160, 9, 5),
      rect(296, 196, 48, 10),
      oval(22, 92, 9, 5),
      oval(22, 292, 9, 5),
      oval(378, 292, 9, 5),
      rect(0, 64, 6, 236),
      rect(394, 64, 6, 236),
    ],
    doors: [{ at: { x: 170, y: 290, w: 60, h: 10 }, to: 'pier', spawn: { x: 383, y: 154 } }],
    spots: [
      { kind: 'cabinet', at: { x: 52, y: 114 }, reach: 16, games: ['berryCatch'] },
      { kind: 'cabinet', at: { x: 92, y: 114 }, reach: 16, games: ['berryCatch'] },
      { kind: 'cabinet', at: { x: 132, y: 114 }, reach: 16, games: ['whackDiglett'] },
      { kind: 'cabinet', at: { x: 172, y: 114 }, reach: 16, games: ['whackDiglett'] },
      { kind: 'prizes', at: { x: 322, y: 134 }, reach: 22 },
      { kind: 'bench', at: { x: 320, y: 214 }, reach: 20, seats: sofaSeats(320, 206) },
      // The Máquina de Pelúcias: both claw machines by the west wall, played from their east side.
      // Last in the list: a stamp's deed names a bench by its index here, and players already hold `bench:arcade:5`.
      { kind: 'cabinet', at: { x: 52, y: 160 }, reach: 18, games: ['claw'] },
      { kind: 'cabinet', at: { x: 52, y: 206 }, reach: 18, games: ['claw'] },
    ],
  },
  /**
   * The Rocket Game Corner (its door on the plaza's north-east), laid out as
   * a casino floor (`CORNER_FLOOR`): three rows of six slot machines on the
   * west with a stool before each, a red runner from the door to Team
   * Rocket's poster on the back wall (it hides the way to the Hideout), the
   * prize counter on the north-east with Meowth by the till, four Koffing
   * Sweep tables under it (a free stool before each is its spot) and the
   * token machines by the door. The stools
   * Team Rocket's Pokémon sit on are taken (`CORNER_FLOOR.taken`).
   */
  gameCorner: {
    w: 440,
    h: 320,
    spawn: { x: 220, y: 290 },
    solid: [
      rect(0, 0, 440, 64),
      rect(0, 64, 6, 256),
      rect(434, 64, 6, 256),
      ...CORNER_FLOOR.rows.flatMap((y) => CORNER_FLOOR.slots.map((x) => rect(x - 13, y - 14, 26, 14))),
      ...CORNER_FLOOR.taken.map((s) => oval(s.x, s.y - 2, 6, 3)),
      rect(306, 96, 88, 28),
      oval(CORNER_FLOOR.clerk.x, CORNER_FLOOR.clerk.y - 2, 8, 4),
      ...CORNER_FLOOR.tables.map((t) => rect(t.x - 30, t.y - 24, 60, 24)),
      ...CORNER_FLOOR.tokens.map((x) => rect(x - 13, CORNER_FLOOR.tokenY - 14, 26, 14)),
      oval(110, 310, 9, 5),
      oval(424, 150, 9, 5),
      oval(424, 312, 9, 5),
    ],
    doors: [{ at: { x: 190, y: 310, w: 60, h: 10 }, to: 'plaza', spawn: { x: 470, y: 140 } }],
    spots: [
      ...CORNER_FLOOR.rows.flatMap((y) =>
        CORNER_FLOOR.slots
          .filter((x) => !CORNER_FLOOR.taken.some((s) => s.x === x && s.y === y + 14))
          .map((x) => ({ kind: 'cabinet' as const, at: { x, y: y + 16 }, reach: 12, games: ['slots'], face: 4 as const, group: 'slots' })),
      ),
      { kind: 'poster', at: { x: 220, y: 84 }, reach: 18 },
      { kind: 'rocketPrizes', at: { x: 350, y: 138 }, reach: 22 },
      { kind: 'tokens', at: { x: 44, y: CORNER_FLOOR.tokenY + 8 }, reach: 20 },
      ...CORNER_FLOOR.tables.map((t) => {
        const x = CORNER_FLOOR.taken.some((s) => s.x === t.x - 12 && s.y === t.y + 12) ? t.x + 12 : t.x - 12
        return { kind: 'cabinet' as const, at: { x, y: t.y + 14 }, reach: 14, games: ['sweep'], face: 4 as const, group: 'sweep' }
      }),
    ],
  },
  chalet: CHALET_ROOM,
} as const satisfies Record<TownRoomId, TownRoom>

/** Where every trainer lands in a city. */
export const LANDING: TownRoomId = 'plaza'

/**
 * Rooms that only exist on some days (Brasília days, each included): outside
 * them the room takes no one and the doors to it aren't there, on the relay
 * as on the game. Natal 2026's chalet: from the opening through the grace
 * (`CHRISTMAS.from` and `.grace` in `data/christmas.ts`, repeated here because
 * this file imports no game data; `chaletRoom.test.ts` holds the two together).
 */
export const ROOM_DAYS: Partial<Record<TownRoomId, { from: string; to: string }>> = { chalet: { from: '2026-12-12', to: '2027-01-04' } }

/** The Brasília day (`YYYY-MM-DD`) at `ms` of the UTC clock: Brasília keeps UTC-3 all year. */
export const brasiliaDayAt = (ms: number) => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10)

/** Whether `room` exists on `day` (a Brasília day key): always, but for the rooms of `ROOM_DAYS` outside their days. */
export const roomOpen = (room: string, day: string) => {
  const days = isTownRoomId(room) ? ROOM_DAYS[room] : undefined
  return days === undefined || (day >= days.from && day <= days.to)
}

/** A room's doors on `day`: those whose room exists then. */
export const openDoors = (room: TownRoomId, day: string): readonly Door[] => REALM_ROOMS[room].doors.filter((d) => roomOpen(d.to, day))

/**
 * How many trainers a room holds: a town room `town`, a secret base `base`
 * (its owner always gets in). The landing has no cap of its own (the city's,
 * `REALM.cityCap`): it's where a trainer lands when a room is full.
 */
export const ROOM_CAP = { town: 20, base: 8 } as const

/** Town rooms with no cap of their own, like the landing: the chalet, where everyone goes for the day's present. */
const UNCAPPED: readonly string[] = ['chalet']

/** A room's cap (`ROOM_CAP`), or null for the landing and the uncapped rooms. */
export const roomCap = (room: string): number | null => (room.startsWith('base:') ? ROOM_CAP.base : room === LANDING || UNCAPPED.includes(room) ? null : ROOM_CAP.town)

/**
 * A secret base's interior as a grid (`data/secretBases.ts` places furniture
 * on it): `cols` × `rows` tiles of `tile` px, the top `wallRows` the back wall
 * (wall furniture only), the door on the bottom row's middle tile.
 */
export const BASE_GRID = { cols: 12, rows: 9, tile: 24, wallRows: 2 } as const

/**
 * A base room's bounds and where a visitor lands: just inside the door, in the
 * middle of the doorway's column (`DOORWAY` in `data/secretBases.ts`, which
 * nothing blocks), so pieces beside it never touch the trainer's feet.
 */
export const BASE_ROOM = {
  w: BASE_GRID.cols * BASE_GRID.tile,
  h: BASE_GRID.rows * BASE_GRID.tile,
  spawn: { x: (Math.floor(BASE_GRID.cols / 2) + 0.5) * BASE_GRID.tile, y: (BASE_GRID.rows - 1) * BASE_GRID.tile },
} as const

/** A room's bounds (w × h, from 0,0), for a town room id or a base. */
export const roomBounds = (room: string): { w: number; h: number } | null =>
  room.startsWith('base:') ? BASE_ROOM : isTownRoomId(room) ? REALM_ROOMS[room] : null
