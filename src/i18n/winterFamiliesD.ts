import type { WINTER_FAMILIES_D } from '../data/winterFamiliesD'
import type { ModId } from '../game/mods'
import type { UpgradeStep } from '../game/moves'
import { WINTER_KIT_D_UPGRADES } from '../game/winterKitDUpgrades'

/**
 * The words of Natal 2026's Bonsly line (`data/winterFamiliesD.ts`), a table
 * per language (`pt` is the reference). Each language's file spreads its
 * `blurbs` and `moves` in; the partner select's locked card reads `where`
 * (`ui/research.ts`): the Ovo de Natal, like Stantler's (a provisional call,
 * `SUDOWOODO_EGG`). The move's level-up lines are built from its steps'
 * numbers (`game/winterKitDUpgrades.ts`), so the five languages stay in step
 * with the data.
 */

type MoveId = keyof typeof WINTER_KIT_D_UPGRADES
type FamilyId = keyof typeof WINTER_FAMILIES_D

const MOD_IDS = ['burstOnKill', 'cruel', 'echo', 'hunter'] as const
type Mod = (typeof MOD_IDS)[number]

/** A language's wording of the plain steps and the mods the forks add. */
type Vocab = {
  damage: (n: number) => string
  area: (n: number) => string
  cooldown: (n: number) => string
  /** One more rock a throw. */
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
  const steps: readonly UpgradeStep[] = WINTER_KIT_D_UPGRADES[id]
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

const IDS = Object.keys(WINTER_KIT_D_UPGRADES) as MoveId[]

type Words = {
  blurbs: Record<FamilyId, string>
  moves: Record<MoveId, string>
  /** The partner select's locked card: where the family comes from. */
  where: Record<FamilyId, string>
}

const wordsOf = (v: Vocab, w: Words) => ({
  ...w,
  moves: Object.fromEntries(IDS.map((id) => [id, { description: w.moves[id], upgrades: linesOf(v, id) }])) as Record<MoveId, { description: string; upgrades: Lines }>,
})

const pt = wordsOf(
  {
    damage: (n) => `+${n} de dano`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    amount: (n) => `+${n} ${n === 1 ? 'pedra' : 'pedras'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      burstOnKill: ['Estouro', 'Inimigos derrotados explodem'],
      cruel: ['Cruel', '×1,35 em alvos com status (os enganados contam)'],
      echo: ['Eco', 'Repete o golpe com metade do dano'],
      hunter: ['Caçador', '×1,5 em elites e chefes'],
    },
  },
  {
    blurbs: {
      bonsly:
        'Parado, o Bonsly cai no choro (Fake Tears) e os inimigos em volta levam mais dano. O Sudowoodo finge que é árvore: parado, ninguém o acha nem o machuca, e ao se mexer ele acerta todos em volta, mais forte quanto mais tempo ficou na pose.',
    },
    moves: {
      rockThrow: 'Arremessa pedras para o alto, que caem nos inimigos mais próximos e acertam quem está em volta.',
    },
    where: {
      bonsly: 'Só sai do *Ovo de Natal*, que o Delibird vende na praça durante o evento de Natal.',
    },
  },
)

const en = wordsOf(
  {
    damage: (n) => `+${n} damage`,
    area: (n) => `+${n}% area`,
    cooldown: (n) => `-${n}s cooldown`,
    amount: (n) => `+${n} rock${n === 1 ? '' : 's'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      burstOnKill: ['Burst', 'Foes it fells explode'],
      cruel: ['Cruel', '×1.35 on foes with a status (fooled ones count)'],
      echo: ['Echo', 'Repeats at half damage'],
      hunter: ['Hunter', '×1.5 on elites and bosses'],
    },
  },
  {
    blurbs: {
      bonsly:
        'Standing still, Bonsly bursts into Fake Tears and the foes around take more damage. Sudowoodo pretends to be a tree: standing still, nobody finds it or hurts it, and the moment it moves it whacks everyone around, harder the longer it held the pose.',
    },
    moves: {
      rockThrow: 'Lobs rocks high into the air that land on the nearest foes and hit whoever stands around.',
    },
    where: {
      bonsly: 'Only hatches from the *Christmas Egg*, which Delibird sells at the plaza during the Christmas event.',
    },
  },
)

const es = wordsOf(
  {
    damage: (n) => `+${n} de daño`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    amount: (n) => `+${n} ${n === 1 ? 'roca' : 'rocas'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      burstOnKill: ['Estallido', 'Los enemigos derrotados explotan'],
      cruel: ['Cruel', '×1,35 contra enemigos con estado (los engañados cuentan)'],
      echo: ['Eco', 'Repite el golpe con la mitad del daño'],
      hunter: ['Cazador', '×1,5 contra élites y jefes'],
    },
  },
  {
    blurbs: {
      bonsly:
        'Quieto, Bonsly rompe a llorar (Fake Tears) y los enemigos cercanos reciben más daño. Sudowoodo finge ser un árbol: quieto, nadie lo encuentra ni lo hiere, y al moverse golpea a todos los de alrededor, más fuerte cuanto más tiempo mantuvo la pose.',
    },
    moves: {
      rockThrow: 'Lanza rocas a lo alto, que caen sobre los enemigos más cercanos y golpean a quien esté alrededor.',
    },
    where: {
      bonsly: 'Solo sale del *Huevo de Navidad*, que Delibird vende en la plaza durante el evento de Navidad.',
    },
  },
)

const fr = wordsOf(
  {
    damage: (n) => `+${n} de dégâts`,
    area: (n) => `+${n} % de zone`,
    cooldown: (n) => `recharge -${String(n).replace('.', ',')} s`,
    amount: (n) => `+${n} ${n === 1 ? 'rocher' : 'rochers'}`,
    and: (a, b) => `${a} ; ${b}`,
    mods: {
      burstOnKill: ['Explosion', 'Les ennemis vaincus explosent'],
      cruel: ['Cruel', '×1,35 sur les ennemis avec un statut (les dupés comptent)'],
      echo: ['Écho', 'Se répète avec la moitié des dégâts'],
      hunter: ['Chasseur', '×1,5 sur les élites et les boss'],
    },
  },
  {
    blurbs: {
      bonsly:
        'Immobile, Bonsly fond en larmes (Fake Tears) et les ennemis autour subissent plus de dégâts. Sudowoodo fait semblant d’être un arbre : immobile, personne ne le trouve ni ne le blesse, et dès qu’il bouge il frappe tout le monde autour, plus fort s’il a tenu la pose longtemps.',
    },
    moves: {
      rockThrow: 'Lance des rochers en l’air, qui retombent sur les ennemis les plus proches et frappent ceux qui se trouvent autour.',
    },
    where: {
      bonsly: 'N’éclot que de l’*Œuf de Noël*, que Delibird vend sur la place pendant l’événement de Noël.',
    },
  },
)

const zh = wordsOf(
  {
    damage: (n) => `傷害+${n}`,
    area: (n) => `範圍+${n}%`,
    cooldown: (n) => `冷卻-${n}秒`,
    amount: (n) => `岩石+${n}`,
    and: (a, b) => `${a}；${b}`,
    mods: {
      burstOnKill: ['爆裂', '被擊倒的敵人會爆炸'],
      cruel: ['殘酷', '對異常狀態的敵人×1.35（被騙的也算）'],
      echo: ['回音', '以一半傷害再打一次'],
      hunter: ['獵人', '對菁英與頭目×1.5'],
    },
  },
  {
    blurbs: {
      bonsly: '站著不動時，Bonsly會假哭（Fake Tears），周圍的敵人受到的傷害增加。Sudowoodo會假裝成樹：站著不動時，敵人找不到牠也傷不了牠；一動起來就痛擊周圍所有敵人，擺姿勢越久打得越重。',
    },
    moves: {
      rockThrow: '把岩石高高拋起，砸向最近的敵人，並波及周圍的敵人。',
    },
    where: {
      bonsly: '只會從*聖誕蛋*孵出，由 Delibird 在聖誕活動期間於廣場販售。',
    },
  },
)

export const WINTER_FAMILIES_D_WORDS = { pt, en, es, fr, zh } as const
