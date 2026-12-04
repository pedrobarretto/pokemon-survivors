import type { EnemyId } from './enemies'

/**
 * Natal 2026's Christmas run (`game/christmasRun.ts`): every number of the
 * run's side of the event, apart from the calendar (`CHRISTMAS` in
 * `data/christmas.ts`, which the other fronts add to), so tuning the presents
 * never touches a file another front edits. In a run started on an event day
 * a winter Pokémon joins each stage of the cast, fainted foes leave presents
 * (the event's coin, banked into `Save.christmas.presents`), snowmen stand
 * among the breakables and, now and then, presents blow in with the snow.
 */
export const CHRISTMAS_RUN = {
  /**
   * The Surto do dia of each event day, instead of the drawn one: a winter
   * species a day, the bells on Christmas Eve and Delibird on Christmas Day.
   * Every one is an outbreak species (`OUTBREAK_SPECIES`) but Delibird, which
   * is no basic: it breaks out from the first stage that draws its tier
   * (`outbreakFrom`), 3:00 on.
   */
  outbreaks: {
    '2026-12-12': 'snorunt',
    '2026-12-13': 'spheal',
    '2026-12-14': 'vanillite',
    '2026-12-15': 'cubchoo',
    '2026-12-16': 'bergmite',
    '2026-12-17': 'smoochum',
    '2026-12-18': 'seel',
    '2026-12-19': 'frigibax',
    '2026-12-20': 'wooloo',
    '2026-12-21': 'shellder',
    '2026-12-22': 'fidough',
    '2026-12-23': 'litwick',
    '2026-12-24': 'chingling',
    '2026-12-25': 'delibird',
    '2026-12-26': 'swablu',
    '2026-12-27': 'mareep',
    '2026-12-28': 'pikachu',
  } as const satisfies Readonly<Record<string, EnemyId>>,
  /** The winter Pokémon that joins each stage (one per `STAGES` entry), of a tier the stage draws. Delibird, the event's face, from 3:00. */
  winter: ['snom', 'swinub', 'cubchoo', 'delibird', 'snover', 'sneasel', 'stantler', 'abomasnow'] as const satisfies readonly EnemyId[],
  presents: {
    /** Odds a fainted regular leaves a present, and an Ice-type one. */
    any: 0.005,
    ice: 0.04,
    /** An elite is `eliteOdds` times as likely to leave presents, and leaves `elite` of them (elites are up to a third of a full horde, so never a sure thing). */
    eliteOdds: 3,
    elite: 2,
    /** Presents a shiny, an Alpha and a boss always leave. */
    shiny: 5,
    alpha: 8,
    boss: 10,
    /** What each present counts on the Christmas Night (24 and 25/12). */
    night: 2,
  },
  snowman: {
    /** Share of the breakables that are snowmen. */
    share: 0.3,
    /** Odds a snowman knocked down hid a gift (presents) rather than a prank (a ring of the snow's Pokémon). */
    gift: 0.7,
    /** Presents a gift spills, and the one a prank still leaves. */
    giftPresents: 4,
    prankPresents: 1,
    /** How many pranksters ring in, and how far from the player (world px). */
    prankCount: 8,
    prankRadius: 120,
    /** Who the prank sends: Snom while the run is young (before `snomUntil` s), Snorunt after; Glalie against a legend. */
    snomUntil: 300,
    prankster: { early: 'snom', late: 'snorunt', legend: 'glalie' } as const satisfies Record<string, EnemyId>,
  },
  /**
   * Nevasca de presentes: now and then the snow blows presents in. The n-th
   * one starts `first + n × every` seconds in, moved by up to ±`jitter` drawn
   * from the run's seed (never its rng); for `lasts` seconds presents fall from
   * the sky, one every `fall` seconds around each player, and fainted foes
   * leave theirs `boost` times as often. The screen warns `warn` seconds ahead.
   */
  flurry: { first: 170, every: 210, jitter: 40, lasts: 14, fall: 1.4, boost: 3, warn: 4 },
  /**
   * Lago congelado: this share of the map's lakes is frozen over in a Christmas
   * run (which ones, from where they lie). A frozen lake is ice, as Mt.
   * Silver's are: Ice types skate across it, everyone else slides, and the
   * horde walks over instead of swimming.
   */
  frozenLake: { share: 0.4 },
  /**
   * Pinheiro de luzes (a map event): from `from` s on, at `weight` beside the
   * altars' 3. Standing within `radius` px for `light` s turns its lights on:
   * a cheer for the whole team (one of the altars' buffs, as long as an
   * altar's) and `presents` under it; it shines `shine` s more.
   */
  pine: { from: 50, weight: 2.2, lifetime: 70, radius: 20, light: 1.2, shine: 14, presents: 3 },
  /**
   * Delibird viajante (a map event): from `from` s on, at `weight` beside
   * Meowth's 1.2, waiting `lifetime` s. Standing within `radius` px for `stand`
   * s trades `cost` presents out of the run's sack for a Poké Ball.
   */
  courier: { from: 100, weight: 1.6, lifetime: 45, radius: 18, stand: 0.9, cost: 20 },
  /**
   * The field missions as a Christmas run plays them (their rules are the
   * missions' own, `game/fieldMissions.ts`): Chaminés is the collect mission,
   * a present down each chimney, each paying `stop` presents; Trenó atolado
   * is the escort, Stantler's stuck sled led to its drop-off. Any mission
   * finished pays `done` presents more.
   */
  missions: { stop: 2, done: 8 },
  /**
   * Oficina do Delibird: in a Christmas run the map's cottage (a landmark,
   * `data/landmarks.ts`) is Delibird's workshop. Its crate holds `presents`
   * more, on top of the cottage's own loot.
   */
  workshop: { presents: 12 },
} as const

export type ChristmasOutbreakDay = keyof typeof CHRISTMAS_RUN.outbreaks
