import type { WINTER_FAMILIES_A } from '../data/winterFamiliesA'
import type { ModId } from '../game/mods'
import type { UpgradeStep } from '../game/moves'
import { WINTER_KIT_A } from '../game/winterKitARules'
import { WINTER_KIT_A_UPGRADES } from '../game/winterKitAUpgrades'

/**
 * The words of Natal 2026's first batch of families
 * (`data/winterFamiliesA.ts`), a table per language (`pt` is the reference).
 * Each language's file spreads its `blurbs` and `moves` in; the partner
 * select's locked card reads `where` (`ui/research.ts`): Delibird from the
 * Saco do Delibird, the other three from the Ovo de Natal. A move's level-up
 * lines are built from its steps' numbers (`game/winterKitAUpgrades.ts`), so
 * the five languages stay in step with the data.
 */

type MoveId = keyof typeof WINTER_KIT_A_UPGRADES
type FamilyId = keyof typeof WINTER_FAMILIES_A

const MOD_IDS = ['bounce', 'burstOnKill', 'cruel', 'drain', 'echo', 'hunter', 'split'] as const
type Mod = (typeof MOD_IDS)[number]

/** A language's wording of the plain steps and the mods the forks add. */
type Vocab = {
  damage: (n: number) => string
  area: (n: number) => string
  cooldown: (n: number) => string
  pierce: (n: number) => string
  amount: (n: number) => string
  mods: Record<Mod, readonly [name: string, desc: string]>
  /** Joins two lines of one step. */
  and: (a: string, b: string) => string
}

type Stats = Partial<Record<'damage' | 'area' | 'cooldown' | 'pierce' | 'amount', number>>

const isMod = (m: ModId): m is Mod => (MOD_IDS as readonly string[]).includes(m)

/** One plain step's line: each stat it moves, in the language's words. */
const statLine = (v: Vocab, s: Stats) =>
  [
    s.damage !== undefined && v.damage(s.damage),
    s.amount !== undefined && v.amount(s.amount),
    s.pierce !== undefined && v.pierce(s.pierce),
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
  const steps: readonly UpgradeStep[] = WINTER_KIT_A_UPGRADES[id]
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

const IDS = Object.keys(WINTER_KIT_A_UPGRADES) as MoveId[]

type Words = {
  blurbs: Record<FamilyId, string>
  moves: Record<MoveId, string>
  /** The partner select's locked card: where each one comes from. */
  where: Record<FamilyId, string>
}

const wordsOf = (v: Vocab, w: Words) => ({
  ...w,
  moves: Object.fromEntries(IDS.map((id) => [id, { description: w.moves[id], upgrades: linesOf(v, id) }])) as Record<MoveId, { description: string; upgrades: Lines }>,
})

/** Psyshield Bash's KOs that grow Stantler into Wyrdeer, as the words quote them. */
const KOS = WINTER_KIT_A.antlers.evolve

const pt = wordsOf(
  {
    damage: (n) => `+${n} de dano`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    pierce: (n) => `+${n} de perfuração`,
    amount: (n) => `+${n} ${n === 1 ? 'projétil' : 'projéteis'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      bounce: ['Ricochete', 'Quica para outros inimigos'],
      burstOnKill: ['Estouro', 'Inimigos derrotados explodem'],
      cruel: ['Cruel', '×1,35 em alvos com status'],
      drain: ['Dreno', 'Cura parte do dano causado'],
      echo: ['Eco', 'Repete o golpe com metade do dano'],
      hunter: ['Caçador', '×1,5 em elites e chefes'],
      split: ['Divisão', 'Ao acertar, se parte em dois'],
    },
  },
  {
    blurbs: {
      delibird: 'Present: cada presente é uma surpresa, pequeno, médio ou enorme, e alguns curam quem abre. O saco enche com KOs e solta uma chuva de presentes. Não evolui.',
      stantler: `Investe atrás de um escudo psíquico. Com ${KOS} KOs de Psyshield Bash (ou no Nv. 20) vira Wyrdeer, que puxa um rastro de luz: quem pisa nele dorme.`,
      vanillite: 'Junta o frio dos inimigos em volta e solta uma geada que congela. As duas cabeças do Vanilluxe lançam todo golpe em par.',
      eiscue: 'Ice Face: o bloco de gelo leva um golpe por você e estilhaça. Sem ele, fica mais rápido até o gelo voltar (bem mais cedo na neve). Não evolui.',
    },
    moves: {
      present: 'Joga presentes nos inimigos mais próximos. Cada um é uma surpresa: estouro pequeno, médio ou enorme, ou um presente que cura quem abrir.',
      psyshieldBash: 'Investe no inimigo mais próximo atrás de um escudo psíquico, que fica de pé por um instante. Pode confundir, e bate mais forte em quem dorme.',
      mirrorShot: 'Clarões do gelo polido que atravessam os inimigos. Mais fortes em quem está com frio ou congelado.',
      headbutt: 'Com a Ice Face, uma cabeçada pesada do bloco de gelo que pode congelar. Sem ela, duas bicadas rápidas.',
    },
    where: {
      delibird: 'Um prêmio do *Saco do Delibird*: junte presentes nas runs do evento de Natal.',
      stantler: 'Só sai do *Ovo de Natal*, que o Delibird vende na praça durante o evento de Natal.',
      vanillite: 'Só sai do *Ovo de Natal*, que o Delibird vende na praça durante o evento de Natal.',
      eiscue: 'Só sai do *Ovo de Natal*, que o Delibird vende na praça durante o evento de Natal.',
    },
  },
)

const en = wordsOf(
  {
    damage: (n) => `+${n} damage`,
    area: (n) => `+${n}% area`,
    cooldown: (n) => `-${n}s cooldown`,
    pierce: (n) => `+${n} pierce`,
    amount: (n) => `+${n} projectile${n === 1 ? '' : 's'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      bounce: ['Ricochet', 'Bounces to other foes'],
      burstOnKill: ['Burst', 'Foes it fells explode'],
      cruel: ['Cruel', '×1.35 on foes with a status'],
      drain: ['Drain', 'Heals part of the damage dealt'],
      echo: ['Echo', 'Repeats at half damage'],
      hunter: ['Hunter', '×1.5 on elites and bosses'],
      split: ['Split', 'Splits in two on a hit'],
    },
  },
  {
    blurbs: {
      delibird: 'Present: every present is a surprise, small, medium or huge, and some heal whoever opens them. Its sack fills with KOs and empties in a rain of presents. Never evolves.',
      stantler: `Charges behind a psychic shield. ${KOS} KOs with Psyshield Bash (or Lv. 20) make it Wyrdeer, which pulls a trail of light: foes that step on it fall asleep.`,
      vanillite: 'Gathers the cold of the foes around it and lets it go in a frost that freezes. Vanilluxe’s two heads cast every move in pairs.',
      eiscue: 'Ice Face: the block of ice takes a hit for you and shatters. Without it, Eiscue is faster until the ice grows back (much sooner in the snow). Never evolves.',
    },
    moves: {
      present: 'Throws presents at the nearest foes. Each is a surprise: a small, medium or huge blast, or a present that heals whoever opens it.',
      psyshieldBash: 'Charges into the nearest foe behind a psychic shield, which stays up for a moment. May confuse, and hits sleeping foes harder.',
      mirrorShot: 'Flashes off its polished ice that cut through the foes. Stronger on chilled or frozen ones.',
      headbutt: 'With the Ice Face, a heavy blow of the ice block that may freeze. Without it, two quick pecks.',
    },
    where: {
      delibird: 'A prize of *Delibird’s Sack*: collect presents in the Christmas event’s runs.',
      stantler: 'Only hatches from the *Christmas Egg*, which Delibird sells at the plaza during the Christmas event.',
      vanillite: 'Only hatches from the *Christmas Egg*, which Delibird sells at the plaza during the Christmas event.',
      eiscue: 'Only hatches from the *Christmas Egg*, which Delibird sells at the plaza during the Christmas event.',
    },
  },
)

const es = wordsOf(
  {
    damage: (n) => `+${n} de daño`,
    area: (n) => `+${n}% de área`,
    cooldown: (n) => `recarga -${String(n).replace('.', ',')}s`,
    pierce: (n) => `+${n} de perforación`,
    amount: (n) => `+${n} ${n === 1 ? 'proyectil' : 'proyectiles'}`,
    and: (a, b) => `${a}; ${b}`,
    mods: {
      bounce: ['Rebote', 'Rebota hacia otros enemigos'],
      burstOnKill: ['Estallido', 'Los enemigos derrotados explotan'],
      cruel: ['Cruel', '×1,35 contra enemigos con estado'],
      drain: ['Drenaje', 'Cura parte del daño causado'],
      echo: ['Eco', 'Repite el golpe con la mitad del daño'],
      hunter: ['Cazador', '×1,5 contra élites y jefes'],
      split: ['División', 'Al acertar, se parte en dos'],
    },
  },
  {
    blurbs: {
      delibird: 'Present: cada regalo es una sorpresa, pequeño, mediano o enorme, y algunos curan a quien los abre. Su saco se llena con KOs y suelta una lluvia de regalos. No evoluciona.',
      stantler: `Embiste tras un escudo psíquico. Con ${KOS} KOs de Psyshield Bash (o en el Nv. 20) se vuelve Wyrdeer, que arrastra una estela de luz: quien la pisa se duerme.`,
      vanillite: 'Junta el frío de los enemigos cercanos y lo suelta en una helada que congela. Las dos cabezas de Vanilluxe lanzan cada golpe en pareja.',
      eiscue: 'Ice Face: el bloque de hielo recibe un golpe por ti y se hace añicos. Sin él, es más rápido hasta que el hielo vuelve (mucho antes en la nieve). No evoluciona.',
    },
    moves: {
      present: 'Lanza regalos a los enemigos más cercanos. Cada uno es una sorpresa: un estallido pequeño, mediano o enorme, o un regalo que cura a quien lo abra.',
      psyshieldBash: 'Embiste al enemigo más cercano tras un escudo psíquico, que sigue en pie un instante. Puede confundir, y golpea más fuerte a los dormidos.',
      mirrorShot: 'Destellos de su hielo pulido que atraviesan a los enemigos. Más fuertes contra los que tienen frío o están congelados.',
      headbutt: 'Con la Ice Face, un cabezazo pesado del bloque de hielo que puede congelar. Sin ella, dos picotazos rápidos.',
    },
    where: {
      delibird: 'Un premio del *Saco de Delibird*: junta regalos en las partidas del evento de Navidad.',
      stantler: 'Solo sale del *Huevo de Navidad*, que Delibird vende en la plaza durante el evento de Navidad.',
      vanillite: 'Solo sale del *Huevo de Navidad*, que Delibird vende en la plaza durante el evento de Navidad.',
      eiscue: 'Solo sale del *Huevo de Navidad*, que Delibird vende en la plaza durante el evento de Navidad.',
    },
  },
)

const fr = wordsOf(
  {
    damage: (n) => `+${n} de dégâts`,
    area: (n) => `+${n} % de zone`,
    cooldown: (n) => `recharge -${String(n).replace('.', ',')} s`,
    pierce: (n) => `+${n} de perforation`,
    amount: (n) => `+${n} projectile${n === 1 ? '' : 's'}`,
    and: (a, b) => `${a} ; ${b}`,
    mods: {
      bounce: ['Ricochet', 'Rebondit vers d’autres ennemis'],
      burstOnKill: ['Explosion', 'Les ennemis vaincus explosent'],
      cruel: ['Cruel', '×1,35 sur les ennemis avec un statut'],
      drain: ['Drain', 'Soigne une part des dégâts infligés'],
      echo: ['Écho', 'Se répète avec la moitié des dégâts'],
      hunter: ['Chasseur', '×1,5 sur les élites et les boss'],
      split: ['Division', 'Se divise en deux en touchant'],
    },
  },
  {
    blurbs: {
      delibird: 'Present : chaque cadeau est une surprise, petit, moyen ou énorme, et certains soignent qui les ouvre. Son sac se remplit avec les K.O. et se vide en une pluie de cadeaux. N’évolue pas.',
      stantler: `Charge derrière un bouclier psychique. Avec ${KOS} K.O. de Psyshield Bash (ou au Nv. 20), il devient Wyrdeer, qui tire une traînée de lumière : qui marche dessus s’endort.`,
      vanillite: 'Amasse le froid des ennemis autour de lui et le relâche en un givre qui gèle. Les deux têtes de Vanilluxe lancent chaque capacité par paire.',
      eiscue: 'Ice Face : le bloc de glace encaisse un coup à ta place et vole en éclats. Sans lui, il est plus rapide jusqu’au retour de la glace (bien plus tôt sous la neige). N’évolue pas.',
    },
    moves: {
      present: 'Lance des cadeaux sur les ennemis les plus proches. Chacun est une surprise : une explosion petite, moyenne ou énorme, ou un cadeau qui soigne qui l’ouvre.',
      psyshieldBash: 'Charge l’ennemi le plus proche derrière un bouclier psychique, qui tient encore un instant. Peut rendre confus, et frappe plus fort les endormis.',
      mirrorShot: 'Des éclats de lumière sur sa glace polie qui traversent les ennemis. Plus forts sur ceux qui ont froid ou sont gelés.',
      headbutt: 'Avec l’Ice Face, un lourd coup du bloc de glace qui peut geler. Sans elle, deux coups de bec rapides.',
    },
    where: {
      delibird: 'Un prix du *Sac de Delibird* : ramassez des cadeaux dans les parties de l’événement de Noël.',
      stantler: 'N’éclot que de l’*Œuf de Noël*, que Delibird vend sur la place pendant l’événement de Noël.',
      vanillite: 'N’éclot que de l’*Œuf de Noël*, que Delibird vend sur la place pendant l’événement de Noël.',
      eiscue: 'N’éclot que de l’*Œuf de Noël*, que Delibird vend sur la place pendant l’événement de Noël.',
    },
  },
)

const zh = wordsOf(
  {
    damage: (n) => `傷害+${n}`,
    area: (n) => `範圍+${n}%`,
    cooldown: (n) => `冷卻-${n}秒`,
    pierce: (n) => `穿透+${n}`,
    amount: (n) => `投射物+${n}`,
    and: (a, b) => `${a}；${b}`,
    mods: {
      bounce: ['彈射', '彈向其他敵人'],
      burstOnKill: ['爆裂', '被擊倒的敵人會爆炸'],
      cruel: ['殘酷', '對異常狀態的敵人×1.35'],
      drain: ['吸取', '回復部分造成的傷害'],
      echo: ['回音', '以一半傷害再打一次'],
      hunter: ['獵人', '對菁英與頭目×1.5'],
      split: ['分裂', '命中後一分為二'],
    },
  },
  {
    blurbs: {
      delibird: 'Present：每個禮物都是驚喜，有小的、中的、超大的，有些還能治療打開它的人。擊倒敵人會裝滿袋子，裝滿後降下一場禮物雨。不會進化。',
      stantler: `躲在精神護盾後衝撞。用Psyshield Bash擊倒${KOS}個敵人（或到Lv. 20）就會進化成Wyrdeer，牠會拖出一道光之軌跡：踩上去的敵人會睡著。`,
      vanillite: '吸取周圍敵人的寒氣，再釋放成能冰凍敵人的寒霜。Vanilluxe的兩個頭會把每個招式成對施放。',
      eiscue: 'Ice Face：冰塊會替你擋下一擊並碎裂。沒有冰塊時跑得更快，直到冰塊長回來（下雪時快得多）。不會進化。',
    },
    moves: {
      present: '把禮物丟向最近的敵人。每個都是驚喜：小、中或超大的爆炸，或是能治療打開者的禮物。',
      psyshieldBash: '躲在精神護盾後衝向最近的敵人，護盾會再維持片刻。可能使敵人混亂，對睡著的敵人傷害更高。',
      mirrorShot: '從光滑的冰面射出能穿透敵人的閃光。對受寒或冰凍的敵人更強。',
      headbutt: '有Ice Face時，用冰塊重重撞擊，可能冰凍敵人。沒有時，快速啄兩下。',
    },
    where: {
      delibird: '*Delibird的禮物袋*的獎勵：在聖誕活動的冒險中收集禮物。',
      stantler: '只會從*聖誕蛋*孵出，由 Delibird 在聖誕活動期間於廣場販售。',
      vanillite: '只會從*聖誕蛋*孵出，由 Delibird 在聖誕活動期間於廣場販售。',
      eiscue: '只會從*聖誕蛋*孵出，由 Delibird 在聖誕活動期間於廣場販售。',
    },
  },
)

export const WINTER_FAMILIES_A_WORDS = { pt, en, es, fr, zh } as const
