/**
 * The Poké Realm's Estampas, Club Penguin style: a book of small feats, some
 * of them hidden until earned. Import-free, like `net/realm.ts`: the realm
 * relay reads the deeds.
 *
 * Everything runs on one pipeline. A **deed** is something a trainer did,
 * seen by someone who isn't the trainer's device:
 * - the relay reports what happens in the town (`POST /realm/deeds`,
 *   `net/realmRelay.ts`): rooms, seats, talk, company, parties, tables;
 * - the API adds what it sees itself: a claimed mini game and its feats, a
 *   like, a saved base, and what the games it runs on its own routes settle
 *   (a plush won, a catch, a treasure dug out).
 *
 * The API keeps each account's count per deed, and a stamp is a condition over
 * those counts (`realm/stamps.ts`). The day's Recados (`realm/errands.ts`) read
 * the same deeds. Earning a stamp changes nothing in `src/game`: no
 * `RULES_VERSION`, replays or hashes.
 *
 * The game's loyalty card already says "stamps" (`game/loyalty.ts`): these are
 * `realmStamps`, "Estampas" to players. Names and descriptions live in i18n
 * `realm.stamps`, keyed by these ids. A hidden stamp shows neither until earned.
 */

const ROOMS = ['plaza', 'pier', 'cafe', 'trail', 'arcade', 'gameCorner'] as const
/** Every town bench (the sofas and the pier's beach chairs too), as `<room>:<index of its spot in REALM_ROOMS>` (`realmStamps.test.ts` holds them to the map). */
const BENCHES = ['plaza:3', 'plaza:4', 'pier:1', 'pier:4', 'pier:5', 'cafe:1', 'cafe:2', 'trail:4', 'trail:5', 'arcade:5'] as const
/** `REALM_EMOTES` less `look`, which only some trainers have. */
const EMOTES = ['wave', 'heart', 'laugh', 'music', 'sleep', 'angry', 'question', 'exclaim'] as const
/** The games claimed through `POST /realm/game/claim` (`claimable` in `data/minigames.ts`). */
const GAMES = ['fishing', 'berryCatch', 'whackDiglett', 'fourInRow', 'typeDuel', 'ludo', 'unown', 'snowFight', 'iceSlide', 'delivery'] as const
/** `<game>:<feat>` of those games' `MINIGAMES` feats (held to it by `realmStamps.test.ts`). */
const FEATS = [
  'fishing:feebas',
  'fishing:shinyGyarados',
  'fishing:bigHaul',
  'fishing:wishiwashi',
  'berryCatch:flawless',
  'berryCatch:goldRush',
  'berryCatch:combo50',
  'whackDiglett:combo30',
  'whackDiglett:dugtrio',
  'typeDuel:perfectDuel',
  'ludo:untouchable',
  'unown:mewFinish',
  'snowFight:untouched',
  'iceSlide:par',
  'delivery:combo25',
  'delivery:golden5',
] as const
/** The secrets of Natal's Chalé do Delibird (`CHALET_EGGS` in `data/chaletRoom.ts`, held to it by `realmStamps.test.ts`). */
const CHALET_EGGS = ['snorlax', 'ditto', 'kecleon', 'globe', 'radio', 'list', 'cookies', 'stockings'] as const
/** The kinds of Hora do Realm the year round (`REALM_ROTATION` in `data/realmEvents.ts`); Natal's Nevasca is a deed of its own. */
const EVENT_KINDS = ['tide', 'storm', 'tables'] as const

/** Everything a trainer can be seen doing. Who reports each is in the comments. */
const DEED_LIST = [
  /* The relay. */
  ...ROOMS.map((r) => `room:${r}` as const),
  ...BENCHES.map((b) => `bench:${b}` as const),
  ...EMOTES.map((e) => `emote:${e}` as const),
  /** Sat on anything (a bench, a sofa, a bed). */
  'sit',
  /** Said any quick-chat line. */
  'say',
  /** The sleep emote while sitting on a town bench. */
  'napBench',
  /** Inside the pier's lagoon (`pool` spot). */
  'lagoon',
  /** In the town between 3:00 and 3:59, Brasília time. */
  'owl',
  /** A minute in a room with at least one other trainer (reported once per `DEED_COOLDOWN_MS`). */
  'company',
  /** In a room with `CROWD` trainers or more, this one included. */
  'crowd',
  /** In a room with someone whose partner is the same species. */
  'twin',
  'party',
  'portal',
  /** Walked into someone else's base. */
  'base:visit',
  /** In its own base while someone else came in. */
  'base:host',
  /** Finished a table game against a person, and won one. */
  'table:human',
  'table:win',
  /** In the right room during a Hora do Realm: its kind, and any. */
  ...EVENT_KINDS.map((k) => `event:${k}` as const),
  'event',
  /*
   * Natal 2026 (`data/realmNatal.ts`), the relay's too, only while the town's
   * winter is up: by the community tree on the plaza, the music emote there
   * (a carol), there on the Christmas Night, by the parked sleigh, by Snom
   * half buried on the trail, landing in each room of the dressed town (the
   * Chalé do Delibird among them), on the trail during the Nevasca, and each
   * of the chalet's secrets used from its spot in the room (`natal:egg:<id>`).
   */
  'natal:tree',
  'natal:carol',
  'natal:eve',
  'natal:sleigh',
  'natal:snom',
  ...ROOMS.map((r) => `natal:room:${r}` as const),
  'natal:room:chalet',
  'event:blizzard',
  ...CHALET_EGGS.map((e) => `natal:egg:${e}` as const),
  /* The API. */
  ...GAMES.map((g) => `game:${g}` as const),
  ...FEATS.map((f) => `feat:${f}` as const),
  /*
   * The API, from the mini games it runs itself (`server/src/claw.ts`,
   * `safari.ts`, `dig.ts`), at the moment it settles an outcome; never from a
   * claim. Counted by `realm/gameDeeds.ts`.
   */
  /** A plush won at the claw machine, and one won with the first credit spent on it. */
  'claw:plush',
  'claw:firstTry',
  /** A Pokémon caught in the Zona Safári, and a shiny one. */
  'safari:catch',
  'safari:shiny',
  /** A treasure dug out of an Escavação wall, a fossil among them, and a golden wall that gave one up. */
  'dig:find',
  'dig:fossil',
  'dig:golden',
  /** Liked someone's base. */
  'like',
  /** Saved a base holding `FURNISHED` pieces or more. */
  'furnish',
  /** Finished all of a day's Recados. */
  'errands:all',
  /** Natal 2026: a present of the day opened at the Chalé do Delibird, and the golden one (`server/src/christmasGifts.ts`, as the box opens). */
  'natal:gift',
  'natal:golden',
] as const

export type Deed = (typeof DEED_LIST)[number]

const DEEDS: ReadonlySet<string> = new Set(DEED_LIST)

export const isDeed = (v: unknown): v is Deed => typeof v === 'string' && DEEDS.has(v)

/** The wrapped boxes of the Chalé do Delibird (`CHALET_BOXES` in `data/chaletGifts.ts`, held to it by `realmStamps.test.ts`): opening them all is a stamp. */
const CHALET_BOXES = 14

/** A room this full is a crowd (`crowd`). */
export const CROWD = 5

/** Pieces in a base that make it furnished (`furnish`). */
export const FURNISHED = 10

/** The relay reports the same deed of the same trainer at most this often, so walking in circles doesn't count up. */
export const DEED_COOLDOWN_MS = 60_000

export type StampTier = 'easy' | 'medium' | 'hard' | 'extreme'

export type StampGroup = 'town' | 'social' | 'bases' | 'games' | 'events' | 'natal'

/** A deed done `at` times (one without it), or every deed of a list at least once. */
export type StampCondition = { deed: Deed; at?: number } | { all: readonly Deed[] }

/** `season`: a stamp of an event, earned only on its days; the book shows its page while the event is on, and after it only to who holds one. */
export type StampDef = { group: StampGroup; tier: StampTier; when: StampCondition; hidden?: true; season?: 'christmas' }

const every = <T extends string, P extends string>(prefix: P, ids: readonly T[]) => ids.map((id) => `${prefix}:${id}` as const)

/** The book, in the order it shows. */
export const STAMPS = {
  /* The town. */
  firstSteps: { group: 'town', tier: 'easy', when: { deed: 'room:plaza' } },
  tourist: { group: 'town', tier: 'easy', when: { all: every('room', ROOMS) } },
  errandRunner: { group: 'town', tier: 'easy', when: { deed: 'errands:all' } },
  reliable: { group: 'town', tier: 'medium', when: { deed: 'errands:all', at: 7 } },
  dependable: { group: 'town', tier: 'hard', when: { deed: 'errands:all', at: 30 } },
  benchWarmer: { group: 'town', tier: 'medium', when: { all: every('bench', BENCHES) }, hidden: true },
  catNap: { group: 'town', tier: 'easy', when: { deed: 'napBench' }, hidden: true },
  wetFeet: { group: 'town', tier: 'easy', when: { deed: 'lagoon' }, hidden: true },
  nightOwl: { group: 'town', tier: 'medium', when: { deed: 'owl' }, hidden: true },

  /* Other trainers. */
  hello: { group: 'social', tier: 'easy', when: { deed: 'say' } },
  expressive: { group: 'social', tier: 'medium', when: { all: every('emote', EMOTES) } },
  goodCompany: { group: 'social', tier: 'easy', when: { deed: 'company' } },
  regular: { group: 'social', tier: 'medium', when: { deed: 'company', at: 30 } },
  townFixture: { group: 'social', tier: 'hard', when: { deed: 'company', at: 200 } },
  partyStarter: { group: 'social', tier: 'medium', when: { deed: 'party' } },
  portalHopper: { group: 'social', tier: 'medium', when: { deed: 'portal' } },
  crowded: { group: 'social', tier: 'hard', when: { deed: 'crowd' }, hidden: true },
  twins: { group: 'social', tier: 'hard', when: { deed: 'twin' }, hidden: true },

  /* Secret bases. */
  neighbor: { group: 'bases', tier: 'easy', when: { deed: 'base:visit' } },
  wanderer: { group: 'bases', tier: 'medium', when: { deed: 'base:visit', at: 15 } },
  fanMail: { group: 'bases', tier: 'easy', when: { deed: 'like' } },
  decorator: { group: 'bases', tier: 'medium', when: { deed: 'furnish' } },
  host: { group: 'bases', tier: 'medium', when: { deed: 'base:host' } },
  openHouse: { group: 'bases', tier: 'hard', when: { deed: 'base:host', at: 10 }, hidden: true },

  /* Mini games. */
  goneFishing: { group: 'games', tier: 'easy', when: { deed: 'game:fishing' } },
  oldSalt: { group: 'games', tier: 'medium', when: { deed: 'game:fishing', at: 25 } },
  arcadeRat: { group: 'games', tier: 'easy', when: { all: ['game:berryCatch', 'game:whackDiglett'] } },
  tableTalk: { group: 'games', tier: 'easy', when: { deed: 'table:human' } },
  tableChampion: { group: 'games', tier: 'hard', when: { deed: 'table:win', at: 10 } },
  bigHaul: { group: 'games', tier: 'hard', when: { deed: 'feat:fishing:bigHaul' } },
  flawless: { group: 'games', tier: 'hard', when: { deed: 'feat:berryCatch:flawless' } },
  dugtrioDay: { group: 'games', tier: 'medium', when: { deed: 'feat:whackDiglett:dugtrio' }, hidden: true },
  ugliestFish: { group: 'games', tier: 'hard', when: { deed: 'feat:fishing:feebas' }, hidden: true },
  redTide: { group: 'games', tier: 'extreme', when: { deed: 'feat:fishing:shinyGyarados' }, hidden: true },
  perfectDuel: { group: 'games', tier: 'hard', when: { deed: 'feat:typeDuel:perfectDuel' }, hidden: true },
  /* The season's games, from the API's own word. */
  safariCatch: { group: 'games', tier: 'easy', when: { deed: 'safari:catch' } },
  safariRanger: { group: 'games', tier: 'hard', when: { deed: 'safari:catch', at: 30 } },
  safariShiny: { group: 'games', tier: 'extreme', when: { deed: 'safari:shiny' }, hidden: true },
  firstFind: { group: 'games', tier: 'easy', when: { deed: 'dig:find' } },
  fossilHunter: { group: 'games', tier: 'medium', when: { deed: 'dig:fossil' } },
  goldenVein: { group: 'games', tier: 'hard', when: { deed: 'dig:golden' }, hidden: true },
  firstPlush: { group: 'games', tier: 'easy', when: { deed: 'claw:plush' } },
  plushShelf: { group: 'games', tier: 'hard', when: { deed: 'claw:plush', at: 10 } },
  steadyHand: { group: 'games', tier: 'hard', when: { deed: 'claw:firstTry' }, hidden: true },

  /* The Hora do Realm. */
  highTide: { group: 'events', tier: 'easy', when: { deed: 'event:tide' } },
  stormChaser: { group: 'events', tier: 'easy', when: { deed: 'event:storm' } },
  tableNight: { group: 'events', tier: 'easy', when: { deed: 'event:tables' } },
  everyHour: { group: 'events', tier: 'medium', when: { all: every('event', EVENT_KINDS) } },
  neverMissed: { group: 'events', tier: 'extreme', when: { deed: 'event', at: 25 } },

  /*
   * Natal 2026: the dressed town (the tour takes in the Chalé do Delibird),
   * the chalet's presents of the day, the event's mini games (the winter
   * stall's two and the Guerra de Neve), and, hidden, the town's and the
   * chalet's secrets.
   */
  natalTree: { group: 'natal', tier: 'easy', when: { deed: 'natal:tree' }, season: 'christmas' },
  natalTour: { group: 'natal', tier: 'easy', when: { all: every('natal:room', [...ROOMS, 'chalet']) }, season: 'christmas' },
  natalSleigh: { group: 'natal', tier: 'easy', when: { deed: 'natal:sleigh' }, season: 'christmas' },
  natalGift: { group: 'natal', tier: 'easy', when: { deed: 'natal:gift' }, season: 'christmas' },
  natalAllGifts: { group: 'natal', tier: 'hard', when: { deed: 'natal:gift', at: CHALET_BOXES }, season: 'christmas' },
  natalGolden: { group: 'natal', tier: 'medium', when: { deed: 'natal:golden' }, season: 'christmas' },
  // Every mini game the event brought, once each (`realmStamps.test.ts` holds the list to the games that pay presents).
  natalGames: { group: 'natal', tier: 'easy', when: { all: ['game:iceSlide', 'game:delivery', 'game:snowFight'] }, season: 'christmas' },
  natalPar: { group: 'natal', tier: 'hard', when: { deed: 'feat:iceSlide:par' }, season: 'christmas' },
  natalCombo: { group: 'natal', tier: 'hard', when: { deed: 'feat:delivery:combo25' }, season: 'christmas' },
  natalBlizzard: { group: 'natal', tier: 'medium', when: { deed: 'event:blizzard' }, season: 'christmas' },
  natalCarol: { group: 'natal', tier: 'easy', when: { deed: 'natal:carol' }, hidden: true, season: 'christmas' },
  natalSnom: { group: 'natal', tier: 'medium', when: { deed: 'natal:snom' }, hidden: true, season: 'christmas' },
  natalEve: { group: 'natal', tier: 'hard', when: { deed: 'natal:eve' }, hidden: true, season: 'christmas' },
  natalSnorlax: { group: 'natal', tier: 'medium', when: { deed: 'natal:egg:snorlax' }, hidden: true, season: 'christmas' },
  natalDitto: { group: 'natal', tier: 'easy', when: { deed: 'natal:egg:ditto' }, hidden: true, season: 'christmas' },
  natalKecleon: { group: 'natal', tier: 'easy', when: { deed: 'natal:egg:kecleon' }, hidden: true, season: 'christmas' },
  natalSecrets: { group: 'natal', tier: 'hard', when: { all: every('natal:egg', CHALET_EGGS) }, hidden: true, season: 'christmas' },
} as const satisfies Record<string, StampDef>

export type StampId = keyof typeof STAMPS

export const STAMP_IDS = Object.keys(STAMPS) as StampId[]

export const isStampId = (v: unknown): v is StampId => typeof v === 'string' && Object.hasOwn(STAMPS, v)

/** A milestone's reward: a furniture id (`source: 'trophy'`, never sold), or a title or frame the API gives as a gift (once, with the gift id `realmStamps:<at>`). */
export type StampReward = { kind: 'furniture'; id: string } | { kind: 'title'; id: string } | { kind: 'frame'; id: string }

/** What a number of stamps brings, like the loyalty card's milestones. */
export const STAMP_MILESTONES = [
  { at: 5, reward: { kind: 'furniture', id: 'stampDesk' } },
  { at: 12, reward: { kind: 'frame', id: 'stampFrame' } },
  { at: 20, reward: { kind: 'furniture', id: 'stampCabinet' } },
  { at: 30, reward: { kind: 'title', id: 'stampCollector' } },
  { at: 38, reward: { kind: 'furniture', id: 'goldenStampPress' } },
] as const satisfies readonly { at: number; reward: StampReward }[]
