import type { WINTER_FAMILIES_B } from '../data/winterFamiliesB'
import { WINTER_KIT_B_UPGRADES } from '../game/winterKitBUpgrades'
import type { ModId } from '../game/mods'
import type { UpgradeStep } from '../game/moves'

/**
 * The words of Natal 2026's second batch of families
 * (`data/winterFamiliesB.ts`), a table per language (`pt` is the reference).
 * Each language's file spreads its `blurbs` and `moves` in; the partner
 * select's locked card reads `where` (`ui/research.ts`). A move's level-up
 * lines are built from its steps' numbers (`game/winterKitBUpgrades.ts`), so
 * the five languages stay in step with the data.
 */

type MoveId = keyof typeof WINTER_KIT_B_UPGRADES
type FamilyId = keyof typeof WINTER_FAMILIES_B

const MOD_IDS = ['arc', 'burstOnKill', 'cruel', 'echo', 'hunter'] as const
type Mod = (typeof MOD_IDS)[number]

/** A language's wording of the plain steps and the mods the forks add. */
type Vocab = {
  damage: (n: number) => string
  area: (n: number) => string
  cooldown: (n: number) => string
  /** One more of what the move throws: Uproar's tolls, Hail's stones. */
  amount: Record<'uproar' | 'hail', (n: number) => string>
  mods: Record<Mod, readonly [name: string, desc: string]>
  /** Joins two lines of one step. */
  and: (a: string, b: string) => string
}

type Stats = Partial<Record<'damage' | 'area' | 'cooldown' | 'amount', number>>

const isMod = (m: ModId): m is Mod => (MOD_IDS as readonly string[]).includes(m)

const counts = (id: MoveId): id is 'uproar' | 'hail' => id === 'uproar' || id === 'hail'

/** One plain step's line: each stat it moves, in the language's words. */
const statLine = (v: Vocab, id: MoveId, s: Stats) => {
  if (s.amount !== undefined && !counts(id)) throw new Error(`${id}: no word for what it throws more of`)
  return [
    s.damage !== undefined && v.damage(s.damage),
    s.amount !== undefined && counts(id) && v.amount[id](s.amount),
    s.area !== undefined && v.area(Math.round(s.area * 100)),
    s.cooldown !== undefined && v.cooldown(-s.cooldown),
  ].filter((x): x is string => typeof x === 'string').reduce((a, b) => v.and(a, b))
}

const branch = (v: Vocab, id: MoveId, b: { stats: Stats; mods?: readonly ModId[] }) => {
  const mod = b.mods?.find(isMod)
  if (!mod) throw new Error(`${id}: every branch of the batch has a worded mod`)
  const [name, desc] = v.mods[mod]
  return { name, desc: v.and(desc, statLine(v, id, b.stats)) }
}

type Fork = { fork: readonly [{ name: string; desc: string }, { name: string; desc: string }] }
type Lines = readonly [string, string, Fork, string, string, Fork, string]

const line = (v: Vocab, id: MoveId, step: UpgradeStep): string | Fork =>
  'fork' in step ? { fork: [branch(v, id, step.fork[0]), branch(v, id, step.fork[1])] } : statLine(v, id, step)

/** The seven lines of a signature, forks at the third and sixth. */
const linesOf = (v: Vocab, id: MoveId): Lines => {
  const steps: readonly UpgradeStep[] = WINTER_KIT_B_UPGRADES[id]
  const [a, b, c, d, e, f, h] = steps.map((s) => line(v, id, s))
  const fork = (x: string | Fork | undefined) => {
    if (typeof x === 'string' || x === undefined) throw new Error(`${id}: a fork is missing`)
    return x
  }
  const plain = (x: string | Fork | undefined) => {
    if (typeof x !== 'string') throw new Error(`${id}: a plain step is missing`)
    return x
  }
  return [plain(a), plain(b), fork(c), plain(d), plain(e), fork(f), plain(h)]
}

const IDS = Object.keys(WINTER_KIT_B_UPGRADES) as MoveId[]

type Words = {
  blurbs: Record<FamilyId, string>
  moves: Record<MoveId, string>
  /** The partner select's locked card: where each one comes from on Natal's days (the event's economy sets Chingling's final line). */
  where: Record<FamilyId, string>
  /** The Safári de Natal's three once the event is over: at home in the Safari's cove (`winterWhereB`). */
  whereAfter: Record<SafariId, string>
}

const wordsOf = (v: Vocab, w: Words) => ({
  ...w,
  moves: Object.fromEntries(IDS.map((id) => [id, { description: w.moves[id], upgrades: linesOf(v, id) }])) as Record<MoveId, { description: string; upgrades: Lines }>,
})

/** The Safári de Natal's families (`WINTER_VISITORS` in `data/safari.ts`): the Zona Safári's, not the event's own. */
type SafariId = Exclude<FamilyId, 'chingling'>

/** Chingling's line (the Ovo de Natal's, Delibird's stall) and the Safari's three: `safari` while they visit every habitat, `after` once they're home. */
const whereOf = (event: string, safari: string, after: string): Pick<Words, 'where' | 'whereAfter'> => ({
  where: { chingling: event, cubchoo: safari, cetoddle: safari, bergmite: safari },
  whereAfter: { cubchoo: after, cetoddle: after, bergmite: after },
})

const pt = wordsOf(
  {
    damage: (n) => `+${n} de dano`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    amount: {
      uproar: (n) => `+${n} ${n === 1 ? 'badalada' : 'badaladas'}`,
      hail: (n) => `+${n} ${n === 1 ? 'pedra' : 'pedras'} de granizo`,
    },
    and: (a, b) => `${a}; ${b}`,
    mods: {
      arc: ['Faísca', 'Os golpes saltam para inimigos próximos'],
      burstOnKill: ['Estouro', 'Inimigos derrotados explodem'],
      cruel: ['Cruel', '×1,35 em alvos com status'],
      echo: ['Eco', 'Repete o golpe com metade do dano'],
      hunter: ['Caçador', '×1,5 em elites e chefes'],
    },
  },
  {
    blurbs: {
      chingling: 'Sinos: cada golpe deixa um sino onde você está. Sinos próximos ressoam entre si e batem mais forte, e todos respondem ao Uproar.',
      cubchoo: 'O nariz acumula gelo. Quando enche, o espirro congela quem estiver na frente. O Beartic deixa um caminho de gelo e desliza: quanto mais anda, mais rápido.',
      cetoddle: 'Rola uma bola de neve enquanto anda: quanto maior, mais forte e largo o próximo Ice Spinner. Sheer Force: golpes mais fortes quando neva.',
      bergmite: 'Fortaleza de gelo: anda devagar e ganha placas de armadura. As placas se soltam e viram muralhas que seguram a horda e param tiros.',
    },
    moves: {
      uproar: 'Uma badalada de som em volta de você. Cada sino que você deixou responde com a sua.',
      hail: 'Pedras de granizo caem nos inimigos mais próximos. Inimigos congelados levam o dobro.',
      iceSpinner: 'Investe girando contra o inimigo mais próximo, com a bola de neve na frente. Uma bola cheia estoura onde acerta.',
      bodyPress: 'Ergue o corpo todo e cai: um impacto à sua volta, mais forte a cada placa de gelo.',
    },
    ...whereOf('Só sai do *Ovo de Natal*, que o Delibird vende na praça durante o evento de Natal.', 'Na *Zona Safári*, no Bosque das Bases do Poké Realm: no *Natal*, visita todos os habitats. Precisa de conta.', 'Só na *Zona Safári*, na *Baía Gelada*, no Bosque das Bases do Poké Realm. Precisa de conta.'),
  },
)

const en = wordsOf(
  {
    damage: (n) => `+${n} damage`,
    area: (n) => `+${n}% area`,
    cooldown: (n) => `-${n}s cooldown`,
    amount: {
      uproar: (n) => `+${n} toll${n === 1 ? '' : 's'}`,
      hail: (n) => `+${n} hailstone${n === 1 ? '' : 's'}`,
    },
    and: (a, b) => `${a}; ${b}`,
    mods: {
      arc: ['Spark', 'Hits arc to nearby foes'],
      burstOnKill: ['Burst', 'Foes it fells explode'],
      cruel: ['Cruel', '×1.35 on foes with a status'],
      echo: ['Echo', 'Repeats at half damage'],
      hunter: ['Hunter', '×1.5 on elites and bosses'],
    },
  },
  {
    blurbs: {
      chingling: 'Bells: each cast leaves a bell where you stand. Bells near each other resonate and toll harder, and all of them answer Uproar.',
      cubchoo: 'Ice builds up on its nose. When it fills, the sneeze freezes whoever is ahead. Beartic lays an ice path and skates: the longer it walks, the faster.',
      cetoddle: 'Rolls a snowball as it walks: the bigger, the harder and wider its next Ice Spinner. Sheer Force: its moves hit harder while it snows.',
      bergmite: 'An ice fortress: slow, and it grows armor plates. The plates break off as walls that hold the horde and stop shots.',
    },
    moves: {
      uproar: 'A toll of sound around you. Every bell you left answers with one of its own.',
      hail: 'Hailstones fall on the nearest foes. Frozen foes take double.',
      iceSpinner: 'A spinning charge into the nearest foe, snowball first. A full snowball bursts where it lands.',
      bodyPress: 'Heaves its whole body up and drops: a slam around you, harder for each ice plate.',
    },
    ...whereOf('Only hatches from the *Christmas Egg*, which Delibird sells at the plaza during the Christmas event.', 'In the *Safari Zone*, at the Poké Realm’s Secret Base Grove: at *Christmas* it visits every habitat. Needs an account.', 'Only in the *Safari Zone*, in the *Frozen Cove*, at the Poké Realm’s Secret Base Grove. Needs an account.'),
  },
)

const es = wordsOf(
  {
    damage: (n) => `+${n} de daño`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    amount: {
      uproar: (n) => `+${n} ${n === 1 ? 'campanada' : 'campanadas'}`,
      hail: (n) => `+${n} ${n === 1 ? 'piedra' : 'piedras'} de granizo`,
    },
    and: (a, b) => `${a}; ${b}`,
    mods: {
      arc: ['Chispa', 'Los golpes saltan a enemigos cercanos'],
      burstOnKill: ['Estallido', 'Los enemigos derrotados explotan'],
      cruel: ['Cruel', '×1,35 contra enemigos con estado'],
      echo: ['Eco', 'Repite el golpe con la mitad del daño'],
      hunter: ['Cazador', '×1,5 contra élites y jefes'],
    },
  },
  {
    blurbs: {
      chingling: 'Campanas: cada golpe deja una campana donde estás. Las campanas cercanas resuenan entre sí y pegan más fuerte, y todas responden a Uproar.',
      cubchoo: 'La nariz acumula hielo. Cuando se llena, el estornudo congela a quien esté enfrente. Beartic deja un camino de hielo y se desliza: mientras más camina, más rápido.',
      cetoddle: 'Rueda una bola de nieve mientras camina: mientras más grande, más fuerte y ancho el próximo Ice Spinner. Sheer Force: golpes más fuertes cuando nieva.',
      bergmite: 'Fortaleza de hielo: camina lento y gana placas de armadura. Las placas se sueltan y se vuelven murallas que frenan a la horda y detienen disparos.',
    },
    moves: {
      uproar: 'Una campanada de sonido a tu alrededor. Cada campana que dejaste responde con la suya.',
      hail: 'Piedras de granizo caen sobre los enemigos más cercanos. Los enemigos congelados reciben el doble.',
      iceSpinner: 'Embiste girando contra el enemigo más cercano, con la bola de nieve al frente. Una bola llena estalla donde acierta.',
      bodyPress: 'Levanta todo el cuerpo y cae: un impacto a tu alrededor, más fuerte por cada placa de hielo.',
    },
    ...whereOf('Solo sale del *Huevo de Navidad*, que Delibird vende en la plaza durante el evento de Navidad.', 'En la *Zona Safari*, en el Bosque de Bases del Poké Realm: en *Navidad* visita todos los hábitats. Necesita cuenta.', 'Solo en la *Zona Safari*, en la *Bahía Helada*, en el Bosque de Bases del Poké Realm. Necesita cuenta.'),
  },
)

const fr = wordsOf(
  {
    damage: (n) => `+${n} de dégâts`,
    area: (n) => `+${n} % de zone`,
    cooldown: (n) => `recharge -${String(n).replace('.', ',')} s`,
    amount: {
      uproar: (n) => `+${n} ${n === 1 ? 'coup' : 'coups'} de cloche`,
      hail: (n) => `+${n} ${n === 1 ? 'grêlon' : 'grêlons'}`,
    },
    and: (a, b) => `${a} ; ${b}`,
    mods: {
      arc: ['Étincelle', 'Les coups sautent vers les ennemis proches'],
      burstOnKill: ['Explosion', 'Les ennemis vaincus explosent'],
      cruel: ['Cruel', '×1,35 sur les ennemis avec un statut'],
      echo: ['Écho', 'Se répète avec la moitié des dégâts'],
      hunter: ['Chasseur', '×1,5 sur les élites et les boss'],
    },
  },
  {
    blurbs: {
      chingling: 'Cloches : chaque attaque laisse une cloche là où tu es. Les cloches proches résonnent entre elles et frappent plus fort, et toutes répondent à Uproar.',
      cubchoo: 'La glace s’accumule sur son nez. Quand il est plein, l’éternuement gèle ceux qui sont devant. Beartic laisse un chemin de glace et glisse : plus il marche, plus il va vite.',
      cetoddle: 'Roule une boule de neige en marchant : plus elle est grosse, plus le prochain Ice Spinner est fort et large. Sheer Force : ses attaques frappent plus fort quand il neige.',
      bergmite: 'Forteresse de glace : lent, il gagne des plaques d’armure. Les plaques se détachent et deviennent des murailles qui retiennent la horde et arrêtent les tirs.',
    },
    moves: {
      uproar: 'Un coup de cloche sonore autour de toi. Chaque cloche que tu as laissée répond avec le sien.',
      hail: 'Des grêlons tombent sur les ennemis les plus proches. Les ennemis gelés subissent le double.',
      iceSpinner: 'Charge en tournoyant sur l’ennemi le plus proche, boule de neige en tête. Une boule pleine éclate là où elle touche.',
      bodyPress: 'Soulève tout son corps et retombe : un choc autour de toi, plus fort à chaque plaque de glace.',
    },
    ...whereOf('N’éclot que de l’*Œuf de Noël*, que Delibird vend sur la place pendant l’événement de Noël.', 'Au *Parc Safari*, au Bosquet des bases du Poké Realm : à *Noël*, il visite tous les habitats. Compte requis.', 'Uniquement au *Parc Safari*, dans la *Crique Gelée*, au Bosquet des bases du Poké Realm. Compte requis.'),
  },
)

const zh = wordsOf(
  {
    damage: (n) => `傷害+${n}`,
    area: (n) => `範圍+${n}%`,
    cooldown: (n) => `冷卻-${n}秒`,
    amount: {
      uproar: (n) => `鐘聲+${n}`,
      hail: (n) => `冰雹+${n}`,
    },
    and: (a, b) => `${a}；${b}`,
    mods: {
      arc: ['電弧', '攻擊會跳到附近的敵人'],
      burstOnKill: ['爆裂', '被擊倒的敵人會爆炸'],
      cruel: ['殘酷', '對異常狀態的敵人×1.35'],
      echo: ['回音', '以一半傷害再打一次'],
      hunter: ['獵人', '對菁英與頭目×1.5'],
    },
  },
  {
    blurbs: {
      chingling: '鈴鐺：每次出招都會在你所在的位置留下一個鈴鐺。相近的鈴鐺會互相共鳴，敲得更重，而且全都會回應Uproar。',
      cubchoo: '鼻子會累積冰。滿了之後，噴嚏會凍住前方的敵人。Beartic會留下冰道並滑行：走得越久越快。',
      cetoddle: '邊走邊滾雪球：雪球越大，下一次Ice Spinner越強、範圍越大。Sheer Force：下雪時招式更強。',
      bergmite: '冰之堡壘：走得慢，但會長出護甲冰板。冰板脫落後變成短牆，擋住敵群，也擋下射擊。',
    },
    moves: {
      uproar: '在你周圍敲出一圈聲波。你留下的每個鈴鐺都會跟著響一次。',
      hail: '冰雹落在最近的敵人身上。被冰凍的敵人受到雙倍傷害。',
      iceSpinner: '推著雪球旋轉衝向最近的敵人。滿的雪球會在命中處炸開。',
      bodyPress: '抬起整個身體再壓下：衝擊你周圍，每有一塊冰板就更強。',
    },
    ...whereOf('只會從*聖誕蛋*孵出，由 Delibird 在聖誕活動期間於廣場販售。', '在*狩獵地帶*，位於Poké Realm的秘密基地樹林：*聖誕*期間會造訪所有棲息地。需要帳號。', '只出現在*狩獵地帶*的*冰封海灣*，位於Poké Realm的秘密基地樹林。需要帳號。'),
  },
)

export const WINTER_FAMILIES_B_WORDS = { pt, en, es, fr, zh } as const

/**
 * The locked card's line for each of the batch (`lockedWhere`): on Natal's
 * days (`visiting`) the Safári de Natal's three say they're about in every
 * habitat; once it's over they say their home, the cove.
 */
export const winterWhereB = (words: (typeof WINTER_FAMILIES_B_WORDS)[keyof typeof WINTER_FAMILIES_B_WORDS], visiting: boolean): Record<FamilyId, string> =>
  visiting ? words.where : { ...words.where, ...words.whereAfter }
