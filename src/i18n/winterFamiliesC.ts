import type { WINTER_FAMILIES_C } from '../data/winterFamiliesC'
import type { ModId } from '../game/mods'
import type { UpgradeStep } from '../game/moves'
import { WINTER_KIT_C } from '../game/winterKitCRules'
import { WINTER_KIT_C_UPGRADES } from '../game/winterKitCUpgrades'

/**
 * The words of Natal 2026's Christmas Night family, Iron Bundle
 * (`data/winterFamiliesC.ts`), a table per language (`pt` is the reference).
 * Each language's file spreads its `blurbs` and `moves` in; the partner
 * select's locked card reads `where` (`ui/research.ts`), which never names
 * the Pokémon: the card only shows from the Christmas Night on
 * (`game/eventFamilies.ts`). The move's level-up lines are built from its
 * steps' numbers (`game/winterKitCUpgrades.ts`), so the five languages stay
 * in step with the data.
 */

type MoveId = keyof typeof WINTER_KIT_C_UPGRADES
type FamilyId = keyof typeof WINTER_FAMILIES_C

const MOD_IDS = ['burstOnKill', 'cruel', 'hunter', 'trail'] as const
type Mod = (typeof MOD_IDS)[number]

/** A language's wording of the plain steps and the mods the forks add. */
type Vocab = {
  damage: (n: number) => string
  area: (n: number) => string
  cooldown: (n: number) => string
  amount: (n: number) => string
  mods: Record<Mod, readonly [name: string, desc: string]>
  /** Joins two lines of one step. */
  and: (a: string, b: string) => string
}

type Stats = Partial<Record<'damage' | 'area' | 'cooldown' | 'amount', number>>

const isMod = (m: ModId): m is Mod => (MOD_IDS as readonly string[]).includes(m)

/** One plain step's line: each stat it moves, in the language's words. */
const statLine = (v: Vocab, s: Stats) =>
  [
    s.damage !== undefined && v.damage(s.damage),
    s.amount !== undefined && v.amount(s.amount),
    s.area !== undefined && v.area(Math.round(s.area * 100)),
    s.cooldown !== undefined && v.cooldown(-s.cooldown),
  ].filter((x): x is string => typeof x === 'string').reduce((a, b) => v.and(a, b))

const branch = (v: Vocab, b: { stats: Stats; mods?: readonly ModId[] }) => {
  const mod = b.mods?.find(isMod)
  if (!mod) throw new Error('every branch of the batch has a worded mod')
  const [name, desc] = v.mods[mod]
  return { name, desc: v.and(desc, statLine(v, b.stats)) }
}

type Fork = { fork: readonly [{ name: string; desc: string }, { name: string; desc: string }] }
type Lines = readonly [string, string, Fork, string, string, Fork, string]

const line = (v: Vocab, step: UpgradeStep): string | Fork => ('fork' in step ? { fork: [branch(v, step.fork[0]), branch(v, step.fork[1])] } : statLine(v, step))

/** The seven lines of a signature, forks at the third and sixth. */
const linesOf = (v: Vocab, id: MoveId): Lines => {
  const steps: readonly UpgradeStep[] = WINTER_KIT_C_UPGRADES[id]
  const [a, b, c, d, e, f, h] = steps.map((s) => line(v, s))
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

const IDS = Object.keys(WINTER_KIT_C_UPGRADES) as MoveId[]

type Words = {
  blurbs: Record<FamilyId, string>
  moves: Record<MoveId, string>
  /** The partner select's locked card: where it comes from. */
  where: Record<FamilyId, string>
  /** The heading of the partner select's section for the Paradox Pokémon (`data/paradox.ts`). */
  paradox: string
}

const wordsOf = (v: Vocab, w: Words) => ({
  ...w,
  moves: Object.fromEntries(IDS.map((id) => [id, { description: w.moves[id], upgrades: linesOf(v, id) }])) as Record<MoveId, { description: string; upgrades: Lines }>,
})

/** The seconds the thrusters burn, as the words quote them. */
const HOLD = WINTER_KIT_C.quark.hold

const pt = wordsOf(
  {
    damage: (n) => `+${n} de dano`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    amount: (n) => `+${n} ${n === 1 ? 'jato' : 'jatos'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      burstOnKill: ['Estouro', 'Inimigos derrotados explodem'],
      cruel: ['Cruel', '×1,35 em alvos com status'],
      hunter: ['Caçador', '×1,5 em elites e chefes'],
      trail: ['Rastro', 'Deixa um rastro que causa dano'],
    },
  },
  {
    blurbs: {
      ironBundle: `Quark Drive: o saco carrega com tudo o que ele coleta. Cheio, liga os propulsores por ${HOLD} s e aumenta o melhor atributo dele (Velocidade, Dano, Recarga ou Área). O jato do saco empurra ele para o outro lado. Não evolui.`,
    },
    moves: {
      chillingWater: 'Um jato de água gelada sai do saco no inimigo mais próximo e deixa quem ele molha lento. O coice do jato joga o Iron Bundle para o outro lado. Com o Quark Drive ligado, o jato congela.',
    },
    where: {
      ironBundle: 'O último prêmio da *Meta da comunidade* do Natal.',
    },
    paradox: 'Pokémon Paradoxo',
  },
)

const en = wordsOf(
  {
    damage: (n) => `+${n} damage`,
    area: (n) => `+${n}% area`,
    cooldown: (n) => `-${n}s cooldown`,
    amount: (n) => `+${n} jet${n === 1 ? '' : 's'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      burstOnKill: ['Burst', 'Foes it fells explode'],
      cruel: ['Cruel', '×1.35 on foes with a status'],
      hunter: ['Hunter', '×1.5 on elites and bosses'],
      trail: ['Trail', 'Leaves a harmful trail'],
    },
  },
  {
    blurbs: {
      ironBundle: `Quark Drive: the sack charges with everything it picks up. Full, it burns its thrusters for ${HOLD} s and raises its best stat (Speed, Damage, Cooldown or Area). The jet from its sack kicks it the other way. Never evolves.`,
    },
    moves: {
      chillingWater: 'A jet of ice water from the sack at the nearest foe, slowing whatever it soaks. The jet’s kick sends Iron Bundle the other way. With Quark Drive on, the jet freezes.',
    },
    where: {
      ironBundle: 'The last prize of Christmas’s *Community goal*.',
    },
    paradox: 'Paradox Pokémon',
  },
)

const es = wordsOf(
  {
    damage: (n) => `+${n} de daño`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    amount: (n) => `+${n} ${n === 1 ? 'chorro' : 'chorros'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      burstOnKill: ['Estallido', 'Los enemigos derrotados explotan'],
      cruel: ['Cruel', '×1,35 contra enemigos con estado'],
      hunter: ['Cazador', '×1,5 contra élites y jefes'],
      trail: ['Rastro', 'Deja un rastro que hace daño'],
    },
  },
  {
    blurbs: {
      ironBundle: `Quark Drive: el saco se carga con todo lo que recoge. Lleno, enciende los propulsores ${HOLD} s y sube su mejor atributo (Velocidad, Daño, Recarga o Área). El chorro del saco lo empuja hacia el otro lado. No evoluciona.`,
    },
    moves: {
      chillingWater: 'Un chorro de agua helada sale del saco hacia el enemigo más cercano y ralentiza a quien moja. El retroceso del chorro lanza a Iron Bundle hacia el otro lado. Con Quark Drive encendido, el chorro congela.',
    },
    where: {
      ironBundle: 'El último premio de la *Meta de la comunidad* de Navidad.',
    },
    paradox: 'Pokémon Paradoja',
  },
)

const fr = wordsOf(
  {
    damage: (n) => `+${n} de dégâts`,
    area: (n) => `+${n} % de zone`,
    cooldown: (n) => `recharge -${String(n).replace('.', ',')} s`,
    amount: (n) => `+${n} jet${n === 1 ? '' : 's'}`,
    and: (a, b) => `${a} ; ${b}`,
    mods: {
      burstOnKill: ['Explosion', 'Les ennemis vaincus explosent'],
      cruel: ['Cruel', '×1,35 sur les ennemis avec un statut'],
      hunter: ['Chasseur', '×1,5 sur les élites et les boss'],
      trail: ['Traînée', 'Laisse une traînée qui blesse'],
    },
  },
  {
    blurbs: {
      ironBundle: `Quark Drive : le sac se charge avec tout ce qu’il ramasse. Plein, il allume ses propulseurs ${HOLD} s et augmente sa meilleure stat (Vitesse, Dégâts, Recharge ou Zone). Le jet du sac le pousse de l’autre côté. N’évolue pas.`,
    },
    moves: {
      chillingWater: 'Un jet d’eau glacée sort du sac vers l’ennemi le plus proche et ralentit ce qu’il arrose. Le recul du jet envoie Iron Bundle de l’autre côté. Avec Quark Drive allumé, le jet gèle.',
    },
    where: {
      ironBundle: 'Le dernier prix de l’*Objectif commun* de Noël.',
    },
    paradox: 'Pokémon Paradoxe',
  },
)

const zh = wordsOf(
  {
    damage: (n) => `傷害+${n}`,
    area: (n) => `範圍+${n}%`,
    cooldown: (n) => `冷卻-${n}秒`,
    amount: (n) => `水柱+${n}`,
    and: (a, b) => `${a}；${b}`,
    mods: {
      burstOnKill: ['爆裂', '被擊倒的敵人會爆炸'],
      cruel: ['殘酷', '對異常狀態的敵人×1.35'],
      hunter: ['獵人', '對菁英與頭目×1.5'],
      trail: ['軌跡', '留下有害的軌跡'],
    },
  },
  {
    blurbs: {
      ironBundle: `Quark Drive：撿到的所有東西都會替袋子充能。充滿後會啟動推進器${HOLD}秒，提升牠最強的能力（速度、傷害、冷卻或範圍）。袋子噴出的水柱會把牠往反方向推。不會進化。`,
    },
    moves: {
      chillingWater: '從袋子向最近的敵人噴出冰水，被淋到的敵人會變慢。水柱的後座力會把Iron Bundle往反方向推。Quark Drive啟動時，水柱會冰凍敵人。',
    },
    where: {
      ironBundle: '聖誕*社群目標*的最後一份獎勵。',
    },
    paradox: '悖謬寶可夢',
  },
)

export const WINTER_FAMILIES_C_WORDS = { pt, en, es, fr, zh } as const
