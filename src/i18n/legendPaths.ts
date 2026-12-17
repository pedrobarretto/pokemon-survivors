import type { PathId, TrialId } from '../data/legendPaths'
import type { PATH_LEGENDS } from '../data/legends'
import type { PathLegendMoveId } from '../game/pathLegendMoves'
import type { OwnWayShiny } from '../data/ownWayShinies'

/**
 * The legend paths' words (`data/legendPaths.ts`), a table per language (`pt`
 * is the reference). Each language's file spreads its `abilities`, `moves` and
 * `blurbs` and holds the rest as `paths`. Pokémon, move and item names stay in
 * English. French ALL-CAPS labels drop their accents.
 */

type PathLegend = (typeof PATH_LEGENDS)[number]
type PathAbility = 'powerConstruct' | 'fullMetalBody' | 'shadowShield' | 'slowStart'
type Branch = { name: string; desc: string }
type MoveText = { description: string; upgrades: readonly [string, string, { readonly fork: readonly [Branch, Branch] }, string] }

/** The Torre's words for a trial: its name and what it asks of the player. */
type TrialText = { name: string; desc: string }

export type PathWords = {
  abilities: Record<PathAbility, string>
  moves: Record<PathLegendMoveId, MoveText>
  blurbs: Record<PathLegend, string>
  /** Regigigas's title card, and its phase lines (`legends.epithets`, `legends.phases`). */
  epithet: string
  phases: readonly [string, string]
  paths: {
    /** The path's own name, its NPC's name and what it says (`ui/legendPaths.ts`). */
    names: Record<PathId, string>
    npc: Record<PathId, string>
    intro: Record<PathId, readonly string[]>
    /** The locked legend's line on the partner select. */
    where: Record<PathLegend, string>
    /** Why the legend came, in the gift box. */
    gift: Record<PathId, string>
    /** The button that opens a path's sheet, and the sheet's own. */
    open: string
    close: string
    /**
     * A path form of another species (Melmetal, Urshifu) on the evolution
     * line: the awakening that brings it, the short step under it, and how it opens, in full.
     */
    forms: { at: (n: number) => string; step: { meltan: string; kubfu: string }; how: { meltan: string; kubfu: string } }
    /** Run toasts. */
    run: {
      cellSighted: string
      coreSighted: string
      cellFound: (pieces: string) => string
      coreFound: (cores: string) => string
      /** A Core found with every Core already in the Cube: the Cells it turned into, and the Cube's pieces after. */
      coreConverted: (cells: string, pieces: string) => string
      cellGone: string
      coreGone: string
      /** A shiny Core (`ZYGARDE.shinyCore`): sighted, gone, and taken (Zygarde's shiny in the gift box, or waiting for Zygarde's own `n` pieces). */
      shinyCoreSighted: string
      shinyCoreGone: string
      shinyCoreFound: string
      shinyCoreWaits: (n: string) => string
      templeRisen: string
      templeSilent: string
      templeWoken: string
      nutFirst: string
      /** A path form opened by what the run brought. */
      formOpen: (name: string) => string
    }
    cube: {
      title: string
      pieces: (n: string) => string
      cells: (n: string, max: string) => string
      cores: (n: string, max: string) => string
      /** Each Forme and how many pieces it takes. */
      forms: { ten: string; fifty: string; complete: string }
      open: string
      need: (n: string) => string
      /** Complete also needs every Core. */
      needCores: (n: string) => string
      hint: string
    }
    cosmog: {
      researchHead: string
      steps: { night: string; day: string; rift: string }
      researchNote: string
      /** The lobby's Cosmog: how far along it is and where it leans. */
      runs: (n: string, to: string) => string
      toCosmoem: (n: number) => string
      toLegend: (n: number) => string
      sun: string
      moon: string
      lean: (name: string) => string
      leanMissing: (name: string) => string
      /** Both raised, one's shiny still to come: this Cosmog grows into that one. */
      leanShiny: (name: string) => string
      how: string
      none: string
      raised: (names: string) => string
      /** A run's end: Cosmog grew, or turned into its legend. */
      grew: string
      evolved: (name: string) => string
      /** The runs left to the legend: in full (a run's results), and short (the lobby's card, beside the Sun's and the Moon's). */
      left: (n: number) => string
      leftShort: (n: number) => string
      /** A run's end, a Cosmog growing: this run was under `minutes` and didn't count. */
      short: (minutes: number) => string
      /** The gift's evolution scene (`ui/cosmogEvolve.ts`): while it glows, once it's done, and where the legend waits. */
      evolving: string
      became: (name: string) => string
      becameNote: string
    }
    tower: {
      title: string
      intro: string
      floors: Record<TrialId, TrialText>
      goal: { damage: (n: string, s: number) => string; hits: (n: string, s: number) => string; knockouts: (n: string, s: number) => string }
      loadout: (name: string, moves: string) => string
      start: string
      retry: string
      back: string
      locked: string
      cleared: string
      chosen: string
      /** The button on a climbed tower that isn't the style worn: wear its style. */
      use: string
      /** The button on the last floor, cleared, while Kubfu's shiny is still to come (`kubfuHunt`). */
      retake: string
      /** The trial under way and how it ended. */
      timeLeft: (s: string) => string
      progress: (n: string, need: string) => string
      won: string
      lost: string
      kubfu: string
      urshifu: (style: string) => string
      chooseNote: string
      /** The heading over the three floors' cards. */
      floorsHead: string
      styles: { dark: string; water: string }
    }
    meltan: {
      box: string
      boxHint: string
      /** The Escavação's reveal of the box, and of one with a shiny inside. */
      found: string
      foundShiny: string
      nuts: (n: string, need: string) => string
      ready: string
      note: string
    }
    regi: {
      wakers: (n: number) => string
      awake: string
      note: string
    }
    /**
     * The legends whose shiny comes their own way (`OWN_WAY_SHINIES`): how,
     * with one in `n` of their pieces shining, and the row that marks it owned.
     */
    shiny: Record<OwnWayShiny, (n: number) => string> & { row: (name: string) => string }
  }
}

/** Upgrade lines shared in shape: the Lv2 and Lv3 steps, the Lv4 fork, the Lv5 step. */
const lines = (a: string, b: string, fork: readonly [Branch, Branch], d: string) => [a, b, { fork }, d] as const

const sword = (n: number) => `*Shiny:* depois de capturada, a Espada segue esperando duelos nas suas partidas até sair o _shiny_ (1 em ${n} duelos). O normal fica com você.`
const ruins = (n: number) => `*Shiny:* depois de capturado, ele segue dormindo nas *Ruínas da Decisão* até sair o _shiny_ (1 em ${n} despertares). O normal fica com você.`

const pt: PathWords = {
  abilities: {
    powerConstruct: 'Abaixo da metade do HP, as Cells se juntam: −25% de dano sofrido e regeneração.',
    fullMetalBody: 'Terreno não te atrasa, e você sofre −12% de dano.',
    shadowShield: 'Com o HP cheio, sofre −45% de dano.',
    slowStart: 'Começa lento e fraco; a cada 12 s ganha força, até passar do normal depois de 1 minuto.',
  },
  moves: {
    coreEnforcer: {
      description: 'O núcleo do Zygarde risca um Z de luz verde sobre a maior multidão, traço por traço. Quem é cruzado fica preso: lento por um tempo. Mega Zygarde o lança como Nihil Light: um raio de luz até a multidão que atravessa tudo, até as proteções.',
      upgrades: lines('+10 de dano', '+15% de área', [{ name: 'Ordem dupla', desc: '+1 Z; −4 de dano' }, { name: 'Sentença', desc: 'Quem cai explode; +12 de dano' }], 'Recarga 0.5s mais rápida e +10 de dano'),
    },
    sunsteelStrike: {
      description: 'O Solgaleo vira um cometa de luz do sol: rasga a multidão em linha reta e explode como um pequeno sol onde para.',
      upgrades: lines('+14 de dano', '+15% de área', [{ name: 'Chuva de cometas', desc: '+1 cometa; −6 de dano' }, { name: 'Eco solar', desc: 'Cada lançamento se repete pela metade; +16 de dano' }], 'Recarga 0.5s mais rápida e +12 de dano'),
    },
    moongeistBeam: {
      description: 'As asas da Lunala se abrem e um raio de luar varre o campo, ferindo várias vezes tudo por onde passa; uma lua fica pairando onde ele termina.',
      upgrades: lines('+6 de dano', '+15% de área', [{ name: 'Eclipse', desc: '+1 raio, para o outro lado; −2 de dano' }, { name: 'Sombra lunar', desc: 'Drena vida; +6 de dano' }], 'Recarga 0.5s mais rápida e +6 de dano'),
    },
    wickedBlow: {
      description: 'Um soco certeiro no inimigo mais perto, que nunca falha. Urshifu no Estilo Golpe Fluido o lança como Surging Strikes: três golpes de água seguidos.',
      upgrades: lines('+16 de dano', '+15% de área', [{ name: 'Dois punhos', desc: '+1 golpe; −6 de dano' }, { name: 'Golpe final', desc: 'Quem cai explode; +18 de dano' }], 'Recarga 0.35s mais rápida e +14 de dano'),
    },
    doubleIronBash: {
      description: 'Duas porcas sextavadas giram até os inimigos e voltam; quando caem, o chão leva uma pancada de ferro em volta.',
      upgrades: lines('+8 de dano', '+15% de área', [{ name: 'Quatro porcas', desc: '+2 porcas, também para trás; −3 de dano' }, { name: 'Faísca', desc: 'Faíscas pulam entre os inimigos; +10 de dano' }], 'Recarga 0.4s mais rápida e +8 de dano'),
    },
    crushGrip: {
      description: 'A mão do gigante se fecha sobre o inimigo mais forte à vista e aperta, várias vezes. Quanto maior o alvo, mais dói: chefes e elites sofrem +60%.',
      upgrades: lines('+8 de dano', '+1 mão', [{ name: 'Punho de titã', desc: '+15% de área; +8 de dano' }, { name: 'Esmagar', desc: 'Quem cai explode; +6 de dano' }], 'Recarga 0.5s mais rápida e +8 de dano'),
    },
  },
  blurbs: {
    zygarde: 'Rápido como 10%; as Cells o tornam maior e mais forte.',
    solgaleo: 'Resistente e forte. Investe como um cometa.',
    lunala: 'Varre o campo com luar. Protegida com o HP cheio.',
    kubfu: 'Golpes certeiros. Vira Urshifu no estilo da torre.',
    meltan: 'Ímã enorme. Junte porcas para o Melmetal.',
    regigigas: 'Começa lento. Depois, o mais forte de todos.',
  },
  epithet: 'Colosso Ancestral',
  phases: ['*Regigigas* acordou de vez! Ele chama o poder dos três _Regis_.', 'Crush Grip! A mão se fecha: corra para um _abrigo_.'],
  paths: {
    names: { zygarde: 'Zygarde Cube', cosmog: 'Pesquisa estelar', kubfu: 'Torre do Dojo', meltan: 'Mystery Box', regigigas: 'Templo do Gigante' },
    npc: { zygarde: 'Sudowoodo', cosmog: 'Lanturn', kubfu: 'Machoke', meltan: 'Kecleon', regigigas: 'Ninjask' },
    intro: {
      zygarde: [
        'Psiu! Não sou uma árvore… tá, isso não vem ao caso.',
        'Andam brotando gosminhas verdes do chão nas partidas: *Zygarde Cells*. Encoste numa quando vir!',
        'Com 10 no Cube, o Zygarde aparece. Com 50 ele desperta na Forma 50%, e com 100, com os 5 *Zygarde Cores*, na Forma Completa.',
      ],
      cosmog: [
        'Sabia que de vez em quando cai uma estrelinha? Uma caiu aqui perto: um *Cosmog*!',
        'Ele é tímido. Faça a *Pesquisa estelar* (Missões, aba Pesquisa) e ele vem morar no seu prado.',
        'Aí ele cresce com as suas partidas. Jogando mais de dia, vira *Solgaleo*; mais de noite, *Lunala*. Ele segue o relógio do seu aparelho.',
      ],
      kubfu: [
        'Tenho um aluno especial esperando: um *Kubfu*. Ele só segue quem passa pela minha *Torre*.',
        'São três provas aqui no Dojo, com os golpes que eu te der. Vença as três e o Kubfu vem com você.',
        'Depois, uma última prova numa torre: a *da Escuridão* ou a *das Águas*. Cada uma ensina um estilo ao Urshifu.',
      ],
      meltan: [
        'Psst, freguês! Um minerador da *Escavação* jura que viu uma *Mystery Box* lá embaixo.',
        'Dizem que tem um Meltan dentro! Cave as paredes do Poké Realm e quem sabe…',
        'E Meltan come *Porcas Sextavadas*: jogue com ele e junte 400 para ele virar *Melmetal* no segundo despertar.',
      ],
      regigigas: [
        'Zzzt! Notícia rápida: quem captura *Regirock*, *Regice* e *Registeel* acorda um gigante.',
        'Um *templo antigo* começa a surgir nas suas partidas. Ande até ele…',
        '…e o *Regigigas* desperta. Lento no começo, mas depois… cuidado!',
      ],
    },
    where: {
      zygarde: 'Junte *Zygarde Cells* nas partidas: com 10 no Cube, ele vem.',
      solgaleo: 'Cresce de um *Cosmog*: faça a *Pesquisa estelar* (Missões, aba Pesquisa) e jogue 24 partidas de 5 min ou mais. Se a maioria terminar de dia (6h às 18h), vira Solgaleo.',
      lunala: 'Cresce de um *Cosmog*: faça a *Pesquisa estelar* (Missões, aba Pesquisa) e jogue 24 partidas de 5 min ou mais. Se a maioria terminar de noite (18h às 6h), vira Lunala.',
      kubfu: 'Vença as três provas da *Torre*, no Dojo do Machoke.',
      meltan: 'Dorme numa *Mystery Box* na Escavação do Poké Realm: uma parede grátis por dia, e a caixa sai em no máximo 12 paredes. Precisa de conta.',
      regigigas: 'Capture *Regirock*, *Regice* e *Registeel*: depois, vença-o no templo que surge nas partidas.',
    },
    gift: { zygarde: 'Pelas Zygarde Cells', cosmog: 'O seu Cosmog cresceu', kubfu: 'Pelas provas da Torre', meltan: 'Da Mystery Box', regigigas: 'Do templo' },
    open: 'Ver caminho',
    forms: {
      at: (n: number) => `Despertar ${n}`,
      step: { meltan: '400 porcas', kubfu: 'Torre' },
      how: {
        meltan: 'O Meltan vira *Melmetal* no 2º despertar: jogue com ele e junte 400 *Porcas Sextavadas*, que os inimigos derrubam.',
        kubfu: 'O Kubfu vira *Urshifu* no 2º despertar, no estilo da torre que você escolher no Dojo.',
      },
    },
    close: 'Fechar',
    run: {
      cellSighted: 'Uma *Zygarde Cell* brotou por perto! Siga a seta.',
      coreSighted: 'Um *Zygarde Core*! Ele foge devagar: alcance!',
      cellFound: (pieces: string) => `*Zygarde Cell* guardada no Cube! _${pieces}_`,
      coreFound: (cores: string) => `*Zygarde Core* guardado no Cube! _${cores}_`,
      coreConverted: (cells: string, pieces: string) => `*Core* extra convertido em *${cells} Cells*! _${pieces}_`,
      cellGone: 'A Zygarde Cell se enterrou e sumiu…',
      coreGone: 'O Zygarde Core escapou para dentro da terra…',
      shinyCoreSighted: 'Um *Zygarde Core shiny*! Ele brilha e foge devagar: alcance!',
      shinyCoreGone: 'O Core shiny escapou para dentro da terra…',
      shinyCoreFound: '*Zygarde shiny* liberado! Ele está no Presente do lobby.',
      shinyCoreWaits: (n: string) => `O *Zygarde shiny* chega com o Zygarde, quando o Cube tiver _${n}_ peças.`,
      templeRisen: 'Um *templo antigo* surgiu da terra! Siga a seta.',
      templeSilent: 'O templo está quieto: termine a luta com o chefe primeiro.',
      templeWoken: 'O templo treme…',
      nutFirst: '*Porca Sextavada*! O Meltan junta para virar Melmetal.',
      formOpen: (name: string) => `*${name}* liberado no Modo Lendário!`,
    },
    cube: {
      title: 'ZYGARDE CUBE',
      pieces: (n: string) => `${n}%`,
      cells: (n: string, max: string) => `Cells: ${n}/${max}`,
      cores: (n: string, max: string) => `Cores: ${n}/${max}`,
      forms: { ten: 'Zygarde 10%', fifty: 'Forma 50%', complete: 'Forma Completa' },
      open: 'Liberada',
      need: (n: string) => `Faltam ${n}`,
      needCores: (n: string) => `Faltam ${n} Cores`,
      hint: 'Zygarde Cells e Cores surgem nas partidas solo, no mapa aberto: até 3 Cells por partida, um Core de vez em quando. A Forma 50% vem no 1º despertar, a Completa no 2º. Às vezes um Core brilha: pegue-o e o Zygarde shiny é seu.',
    },
    cosmog: {
      researchHead: 'Cosmog',
      steps: { night: 'Vença uma partida de noite (18h às 6h)', day: 'Vença uma partida de dia (6h às 18h)', rift: 'Derrote o lendário de uma fenda' },
      researchNote: 'Um passo por partida, em qualquer ordem. Vale o relógio do seu aparelho.',
      runs: (n: string, to: string) => `${n}/${to} partidas`,
      toCosmoem: (n: number) => (n === 1 ? 'Falta 1 partida para virar Cosmoem.' : `Faltam ${n} partidas para virar Cosmoem.`),
      toLegend: (n: number) => (n === 1 ? 'Falta 1 partida para evoluir!' : `Faltam ${n} partidas para evoluir.`),
      sun: 'Sol',
      moon: 'Lua',
      lean: (name: string) => `Está puxando para *${name}*.`,
      leanMissing: (name: string) => `Este sente falta do outro céu: vai virar *${name}*.`,
      leanShiny: (name: string) => `Este vai virar *${name}*: o shiny dele ainda falta.`,
      how: 'Contam as partidas de 5 minutos ou mais. As que terminam de dia (6h às 18h) são do Sol; as de noite, da Lua. Quem tiver mais decide: Solgaleo ou Lunala.',
      none: 'Termine a Pesquisa estelar para o Cosmog chegar.',
      raised: (names: string) => `Já criou: ${names}.`,
      grew: 'O *Cosmog* virou *Cosmoem*!',
      evolved: (name: string) => `O seu Cosmoem evoluiu em *${name}*! Abra o Presente.`,
      left: (n: number) => (n === 1 ? 'Falta 1 partida' : `Faltam ${n} partidas`),
      leftShort: (n: number) => (n === 1 ? 'Falta 1' : `Faltam ${n}`),
      short: (minutes: number) => `não contou (menos de ${minutes} min)`,
      evolving: 'Hã? O *Cosmoem* está evoluindo!',
      became: (name: string) => `O *Cosmoem* evoluiu em *${name}*!`,
      becameNote: 'Ele espera por você no modo Lenda.',
    },
    tower: {
      title: 'TORRE DO DOJO',
      intro: 'Cada prova te dá um Pokémon e seus golpes. Só conta como você joga.',
      floors: {
        fist: { name: 'Punho firme', desc: 'Um boneco só. Fique colado e não pare de bater.' },
        crowd: { name: 'No meio da multidão', desc: 'Dez bonecos juntos: só no meio deles você alcança todos.' },
        chase: { name: 'Alvos em fuga', desc: 'Quatro bonecos correndo em círculo. Acerte quantos golpes puder.' },
        dark: { name: 'Torre da Escuridão', desc: 'Bonecos blindados que desviam: derrube cada um com golpes únicos e pesados.' },
        water: { name: 'Torre das Águas', desc: 'Golpes como a correnteza: muitos e rápidos, nos bonecos que correm.' },
      },
      goal: {
        damage: (n: string, s: number) => `Cause ${n} de dano em ${s} s`,
        hits: (n: string, s: number) => `Acerte ${n} golpes em ${s} s`,
        knockouts: (n: string, s: number) => `Derrube ${n} bonecos em ${s} s`,
      },
      loadout: (name: string, moves: string) => `${name} · ${moves}`,
      start: 'Começar',
      retry: 'De novo',
      back: 'Voltar',
      locked: 'Trancada',
      cleared: 'Vencida',
      chosen: 'Em uso',
      use: 'Usar este estilo',
      retake: 'De novo pelo shiny',
      timeLeft: (s: string) => `${s} s`,
      progress: (n: string, need: string) => `${n}/${need}`,
      won: 'Prova vencida!',
      lost: 'O tempo acabou.',
      kubfu: 'O *Kubfu* quer ir com você! Abra o Presente no lobby.',
      urshifu: (style: string) => `O Kubfu escolheu o *${style}*: no 2º despertar ele vira *Urshifu*.`,
      chooseNote: 'Suba as duas torres para ter os dois estilos do Urshifu. Depois, troque aqui quando quiser: vale a partir da próxima partida.',
      floorsHead: 'Os três andares',
      styles: { dark: 'Estilo Golpe Único', water: 'Estilo Golpe Fluido' },
    },
    meltan: {
      box: 'Mystery Box',
      boxHint: 'Enquanto você não tem o Meltan, ou o Meltan shiny, cada parede da Escavação pode trazê-la, e ela sai em no máximo 12 paredes. A primeira parede do dia é grátis.',
      found: 'Tem um Meltan dentro! Ele está no Presente do lobby.',
      foundShiny: 'Tem um Meltan shiny dentro! Ele está no Presente do lobby.',
      nuts: (n: string, need: string) => `Porcas: ${n}/${need}`,
      ready: 'O Meltan vira *Melmetal* no 2º despertar.',
      note: 'Jogando com o Meltan, os inimigos derrubam Porcas Sextavadas (os de Aço mais). Com 400, o 2º despertar o transforma em Melmetal.',
    },
    regi: {
      wakers: (n: number) => `Trio capturado: ${n}/3`,
      awake: 'O gigante acordou: o templo pode surgir nas suas partidas solo.',
      note: 'Depois de capturado, o templo ainda aparece de vez em quando, para quem quer revê-lo.',
    },
    shiny: {
      zygarde: (n: number) => `*Shiny:* 1 em ${n} *Zygarde Cores* brilha. Pegue um e o Zygarde shiny vem para o Modo Lendário, sem perder o normal.`,
      meltan: (n: number) => `*Shiny:* 1 em ${n} *Mystery Boxes* traz o Meltan shiny (e o Melmetal shiny com ele). Depois de ganhar o Meltan, a caixa segue aparecendo na Escavação até o shiny sair.`,
      diancie: (n: number) => `*Shiny:* 1 em ${n} *Pink Diamonds* traz a Diancie shiny. Depois de ganhar a Diancie, o diamante segue aparecendo na Escavação até a shiny sair.`,
      kubfu: (n: number) => `*Shiny:* depois que o Kubfu vem, o último andar da *Torre* (Alvos em fuga) segue aberto: cada vitória nele traz o Kubfu shiny 1 em ${n} vezes, sem perder o normal.`,
      solgaleo: (n: number) => `*Shiny:* depois do Solgaleo, os Cosmogs continuam chegando: 1 em ${n} dos que viram Solgaleo de novo vem shiny. O normal fica com você.`,
      lunala: (n: number) => `*Shiny:* depois da Lunala, os Cosmogs continuam chegando: 1 em ${n} dos que viram Lunala de novo vem shiny. A normal fica com você.`,
      keldeo: (_n: number) => `*Shiny:* o Keldeo shiny chega de presente quando você tiver o shiny das três *Espadas da Justiça*.`,
      manaphy: (n: number) => `*Shiny:* com o Manaphy, cada *Phione* capturado na Baía Gelada da Zona Safári traz o Manaphy shiny 1 em ${n} vezes, sem perder o normal.`,
      cobalion: sword,
      terrakion: sword,
      virizion: sword,
      regieleki: ruins,
      regidrago: ruins,
      row: (name: string) => `${name} shiny`,
    },
  },
}

const swordEn = (n: number) => `*Shiny:* once caught, the Sword keeps waiting for duels in your runs until its _shiny_ shows up (1 in ${n} duels). You keep the normal one.`
const ruinsEn = (n: number) => `*Shiny:* once caught, it keeps sleeping in the *Split-Decision Ruins* until its _shiny_ shows up (1 in ${n} awakenings). You keep the normal one.`

const en: PathWords = {
  abilities: {
    powerConstruct: 'Under half HP its Cells gather: −25% damage taken and regeneration.',
    fullMetalBody: 'Terrain never slows you, and you take −12% damage.',
    shadowShield: 'At full HP, takes −45% damage.',
    slowStart: 'Starts slow and weak; every 12 s it gains strength, past normal after a minute.',
  },
  moves: {
    coreEnforcer: {
      description: 'Zygarde’s core draws a Z of green light over the biggest crowd, stroke by stroke. Whatever it crosses is held down: slowed for a while. Mega Zygarde casts it as Nihil Light: a beam of light at the crowd that goes through everything, wards included.',
      upgrades: lines('+10 damage', '+15% area', [{ name: 'Double order', desc: '+1 Z; −4 damage' }, { name: 'Sentence', desc: 'Foes that fall explode; +12 damage' }], '0.5s faster cooldown and +10 damage'),
    },
    sunsteelStrike: {
      description: 'Solgaleo becomes a comet of sunlight: it tears through the crowd in a straight line and bursts like a small sun where it stops.',
      upgrades: lines('+14 damage', '+15% area', [{ name: 'Comet shower', desc: '+1 comet; −6 damage' }, { name: 'Solar echo', desc: 'Each cast repeats at half power; +16 damage' }], '0.5s faster cooldown and +12 damage'),
    },
    moongeistBeam: {
      description: 'Lunala’s wings open and a beam of moonlight sweeps the field, hitting all it passes over again and again; a moon lingers where it ends.',
      upgrades: lines('+6 damage', '+15% area', [{ name: 'Eclipse', desc: '+1 beam, the other way; −2 damage' }, { name: 'Lunar shade', desc: 'Drains life; +6 damage' }], '0.5s faster cooldown and +6 damage'),
    },
    wickedBlow: {
      description: 'A sure blow at the nearest foe that never misses. Rapid Strike Urshifu throws it as Surging Strikes: three water blows in a row.',
      upgrades: lines('+16 damage', '+15% area', [{ name: 'Two fists', desc: '+1 blow; −6 damage' }, { name: 'Final blow', desc: 'Foes that fall explode; +18 damage' }], '0.35s faster cooldown and +14 damage'),
    },
    doubleIronBash: {
      description: 'Two hex nuts spin out at the foes and come back; as they land the ground takes an iron slam all around.',
      upgrades: lines('+8 damage', '+15% area', [{ name: 'Four nuts', desc: '+2 nuts, behind too; −3 damage' }, { name: 'Spark', desc: 'Sparks jump between foes; +10 damage' }], '0.4s faster cooldown and +8 damage'),
    },
    crushGrip: {
      description: 'The giant’s hand closes over the strongest foe in view and squeezes, again and again. The bigger it is, the more it hurts: bosses and elites take +60%.',
      upgrades: lines('+8 damage', '+1 hand', [{ name: 'Titan’s fist', desc: '+15% area; +8 damage' }, { name: 'Crush', desc: 'Foes that fall explode; +6 damage' }], '0.5s faster cooldown and +8 damage'),
    },
  },
  blurbs: {
    zygarde: 'Quick at 10%; its Cells make it bigger and stronger.',
    solgaleo: 'Sturdy and strong. Charges like a comet.',
    lunala: 'Sweeps the field with moonlight. Shielded at full HP.',
    kubfu: 'Sure blows. Becomes Urshifu in its tower’s style.',
    meltan: 'A huge magnet. Gather nuts for Melmetal.',
    regigigas: 'Starts slow. Then the strongest of all.',
  },
  epithet: 'Ancient Colossus',
  phases: ['*Regigigas* is fully awake! It calls on the three _Regis_’ power.', 'Crush Grip! The hand closes: run for a _shelter_.'],
  paths: {
    names: { zygarde: 'Zygarde Cube', cosmog: 'Star research', kubfu: 'Dojo Tower', meltan: 'Mystery Box', regigigas: 'Giant’s Temple' },
    npc: { zygarde: 'Sudowoodo', cosmog: 'Lanturn', kubfu: 'Machoke', meltan: 'Kecleon', regigigas: 'Ninjask' },
    intro: {
      zygarde: [
        'Psst! I’m not a tree… okay, never mind that.',
        'Little green blobs keep popping out of the ground in runs: *Zygarde Cells*. Touch one when you see it!',
        'With 10 in the Cube, Zygarde comes. With 50 it awakens in its 50% Forme, and with 100, all 5 *Zygarde Cores* among them, in its Complete Forme.',
      ],
      cosmog: [
        'Did you know a little star falls now and then? One landed nearby: a *Cosmog*!',
        'It’s shy. Finish the *Star research* (Missions, Research tab) and it’ll come live in your meadow.',
        'Then it grows with your runs. Play more by day and it becomes *Solgaleo*; more by night, *Lunala*. It follows your device’s clock.',
      ],
      kubfu: [
        'I have a special student waiting: a *Kubfu*. It only follows those who pass my *Tower*.',
        'Three trials here at the Dojo, with the moves I give you. Win all three and Kubfu comes with you.',
        'Then one last trial in a tower: *Darkness* or *Waters*. Each one teaches Urshifu a style.',
      ],
      meltan: [
        'Psst, customer! A miner at the *Mine Dig* swears they saw a *Mystery Box* down there.',
        'They say there’s a Meltan inside! Dig the Poké Realm’s walls and who knows…',
        'And Meltan eats *Hex Nuts*: play with it and gather 400 to make it *Melmetal* at its second awakening.',
      ],
      regigigas: [
        'Zzzt! Quick news: whoever captures *Regirock*, *Regice* and *Registeel* wakes a giant.',
        'An *ancient temple* starts showing up in your runs. Walk up to it…',
        '…and *Regigigas* awakens. Slow at first, but then… watch out!',
      ],
    },
    where: {
      zygarde: 'Gather *Zygarde Cells* in runs: with 10 in the Cube, it comes.',
      solgaleo: 'Grows from a *Cosmog*: finish the *Star research* (Missions, Research tab), then play 24 runs of 5+ minutes. If most end by day (6:00–18:00), it becomes Solgaleo.',
      lunala: 'Grows from a *Cosmog*: finish the *Star research* (Missions, Research tab), then play 24 runs of 5+ minutes. If most end at night (18:00–6:00), it becomes Lunala.',
      kubfu: 'Win the three trials of the *Tower*, at Machoke’s Dojo.',
      meltan: 'Sleeps in a *Mystery Box* at the Poké Realm’s Mine Dig: one free wall a day, and the box turns up within 12 walls. Needs an account.',
      regigigas: 'Capture *Regirock*, *Regice* and *Registeel*: then beat it at the temple that rises in runs.',
    },
    gift: { zygarde: 'For the Cube’s Cells', cosmog: 'Your Cosmog grew up', kubfu: 'For the Tower’s trials', meltan: 'From the Mystery Box', regigigas: 'From the temple' },
    open: 'See path',
    forms: {
      at: (n: number) => `Awakening ${n}`,
      step: { meltan: '400 Hex Nuts', kubfu: 'Tower' },
      how: {
        meltan: 'Meltan turns into *Melmetal* at its 2nd awakening: play it and gather 400 *Hex Nuts*, which foes drop.',
        kubfu: 'Kubfu turns into *Urshifu* at its 2nd awakening, in the style of the tower you pick at the Dojo.',
      },
    },
    close: 'Close',
    run: {
      cellSighted: 'A *Zygarde Cell* popped up nearby! Follow the arrow.',
      coreSighted: 'A *Zygarde Core*! It creeps away: catch up!',
      cellFound: (pieces: string) => `*Cell* stored in the Cube! _${pieces}_`,
      coreFound: (cores: string) => `*Core* stored in the Cube! _${cores}_`,
      coreConverted: (cells: string, pieces: string) => `Extra *Core* turned into *${cells} Cells*! _${pieces}_`,
      cellGone: 'The Cell burrowed and vanished…',
      coreGone: 'The Core slipped back into the ground…',
      shinyCoreSighted: 'A *shiny Zygarde Core*! It sparkles and creeps away: catch up!',
      shinyCoreGone: 'The shiny Core slipped back into the ground…',
      shinyCoreFound: '*Shiny Zygarde* unlocked! It’s waiting in the lobby’s Gift.',
      shinyCoreWaits: (n: string) => `*Shiny Zygarde* comes with Zygarde, once the Cube holds _${n}_ pieces.`,
      templeRisen: 'An *ancient temple* rose from the ground! Follow the arrow.',
      templeSilent: 'The temple is quiet: finish the boss fight first.',
      templeWoken: 'The temple shakes…',
      nutFirst: '*Hex Nut*! Meltan gathers them to become Melmetal.',
      formOpen: (name: string) => `*${name}* unlocked in Legend mode!`,
    },
    cube: {
      title: 'ZYGARDE CUBE',
      pieces: (n: string) => `${n}%`,
      cells: (n: string, max: string) => `Cells: ${n}/${max}`,
      cores: (n: string, max: string) => `Cores: ${n}/${max}`,
      forms: { ten: 'Zygarde 10%', fifty: '50% Forme', complete: 'Complete Forme' },
      open: 'Unlocked',
      need: (n: string) => `${n} to go`,
      needCores: (n: string) => `${n} Cores to go`,
      hint: 'Zygarde Cells and Cores turn up in solo runs on the open map: up to 3 Cells a run, a Core now and then. The 50% Forme comes at the 1st awakening, Complete at the 2nd. Now and then a Core shines: take it and shiny Zygarde is yours.',
    },
    cosmog: {
      researchHead: 'Cosmog',
      steps: { night: 'Win a run by night (6 pm to 6 am)', day: 'Win a run by day (6 am to 6 pm)', rift: 'Beat a rift’s legendary' },
      researchNote: 'One step a run, in any order. Your device’s clock counts.',
      runs: (n: string, to: string) => `${n}/${to} runs`,
      toCosmoem: (n: number) => (n === 1 ? '1 run to become Cosmoem.' : `${n} runs to become Cosmoem.`),
      toLegend: (n: number) => (n === 1 ? '1 run to evolve!' : `${n} runs to evolve.`),
      sun: 'Sun',
      moon: 'Moon',
      lean: (name: string) => `It’s leaning toward *${name}*.`,
      leanMissing: (name: string) => `This one misses the other sky: it will become *${name}*.`,
      leanShiny: (name: string) => `This one will become *${name}*: its shiny is still missing.`,
      how: 'Runs of 5 minutes or more count. Those ending by day (6 am to 6 pm) are the Sun’s; by night, the Moon’s. Whichever has more decides: Solgaleo or Lunala.',
      none: 'Finish the Star research for Cosmog to come.',
      raised: (names: string) => `Raised so far: ${names}.`,
      grew: '*Cosmog* became *Cosmoem*!',
      evolved: (name: string) => `Your Cosmoem evolved into *${name}*! Open the Gift.`,
      left: (n: number) => (n === 1 ? '1 run left' : `${n} runs left`),
      leftShort: (n: number) => `${n} left`,
      short: (minutes: number) => `didn’t count (under ${minutes} min)`,
      evolving: 'What? *Cosmoem* is evolving!',
      became: (name: string) => `*Cosmoem* evolved into *${name}*!`,
      becameNote: 'It’s waiting for you in Legend mode.',
    },
    tower: {
      title: 'DOJO TOWER',
      intro: 'Each trial gives you a Pokémon and its moves. Only how you play counts.',
      floors: {
        fist: { name: 'Steady fist', desc: 'One dummy. Stay close and keep hitting.' },
        crowd: { name: 'Into the crowd', desc: 'Ten dummies together: only in their midst do you reach them all.' },
        chase: { name: 'Fleeing targets', desc: 'Four dummies running in a circle. Land as many hits as you can.' },
        dark: { name: 'Tower of Darkness', desc: 'Armored dummies that dodge: knock each down with single, heavy blows.' },
        water: { name: 'Tower of Waters', desc: 'Blows like a current: many and quick, on the running dummies.' },
      },
      goal: {
        damage: (n: string, s: number) => `Deal ${n} damage in ${s} s`,
        hits: (n: string, s: number) => `Land ${n} hits in ${s} s`,
        knockouts: (n: string, s: number) => `Knock down ${n} dummies in ${s} s`,
      },
      loadout: (name: string, moves: string) => `${name} · ${moves}`,
      start: 'Start',
      retry: 'Again',
      back: 'Back',
      locked: 'Locked',
      cleared: 'Cleared',
      chosen: 'In use',
      use: 'Use this style',
      retake: 'Again for the shiny',
      timeLeft: (s: string) => `${s} s`,
      progress: (n: string, need: string) => `${n}/${need}`,
      won: 'Trial cleared!',
      lost: 'Time’s up.',
      kubfu: '*Kubfu* wants to come with you! Open the Gift in the lobby.',
      urshifu: (style: string) => `Kubfu chose the *${style}*: at its 2nd awakening it becomes *Urshifu*.`,
      chooseNote: 'Climb both towers to get both of Urshifu’s styles. Then switch here whenever you like: it applies from the next run.',
      floorsHead: 'The three floors',
      styles: { dark: 'Single Strike Style', water: 'Rapid Strike Style' },
    },
    meltan: {
      box: 'Mystery Box',
      boxHint: 'While you don’t have Meltan, or shiny Meltan, any Mine Dig wall can hold it, and it turns up within 12 walls. Your first wall each day is free.',
      found: 'There’s a Meltan inside! It’s waiting in the lobby’s Gift.',
      foundShiny: 'There’s a shiny Meltan inside! It’s waiting in the lobby’s Gift.',
      nuts: (n: string, need: string) => `Nuts: ${n}/${need}`,
      ready: 'Meltan becomes *Melmetal* at its 2nd awakening.',
      note: 'Playing Meltan, foes drop Hex Nuts (Steel types more). With 400, its 2nd awakening turns it into Melmetal.',
    },
    regi: {
      wakers: (n: number) => `Trio captured: ${n}/3`,
      awake: 'The giant is awake: the temple can rise in your solo runs.',
      note: 'Once captured, the temple still shows up now and then, for a rematch.',
    },
    shiny: {
      zygarde: (n: number) => `*Shiny:* 1 in ${n} *Zygarde Cores* shines. Take one and shiny Zygarde joins Legend Mode, and you keep the normal one.`,
      meltan: (n: number) => `*Shiny:* 1 in ${n} *Mystery Boxes* holds shiny Meltan (and shiny Melmetal with it). Once you have Meltan, the box keeps turning up at the Mine Dig until the shiny comes.`,
      diancie: (n: number) => `*Shiny:* 1 in ${n} *Pink Diamonds* brings shiny Diancie. Once you have Diancie, the diamond keeps turning up at the Mine Dig until the shiny comes.`,
      kubfu: (n: number) => `*Shiny:* once Kubfu joins, the *Tower*’s last floor (Fleeing targets) stays open: each win there brings shiny Kubfu 1 in ${n} times, and you keep the normal one.`,
      solgaleo: (n: number) => `*Shiny:* after Solgaleo, Cosmogs keep coming: 1 in ${n} of those that become Solgaleo again is shiny. You keep the normal one.`,
      lunala: (n: number) => `*Shiny:* after Lunala, Cosmogs keep coming: 1 in ${n} of those that become Lunala again is shiny. You keep the normal one.`,
      keldeo: (_n: number) => `*Shiny:* shiny Keldeo comes as a gift once you have the shinies of all three *Swords of Justice*.`,
      manaphy: (n: number) => `*Shiny:* with Manaphy, each *Phione* caught in the Safari Zone’s Frozen Cove brings shiny Manaphy 1 in ${n} times, and you keep the normal one.`,
      cobalion: swordEn,
      terrakion: swordEn,
      virizion: swordEn,
      regieleki: ruinsEn,
      regidrago: ruinsEn,
      row: (name: string) => `Shiny ${name}`,
    },
  },
}

const swordEs = (n: number) => `*Shiny:* después de capturarla, la Espada sigue esperando duelos en tus partidas hasta que salga el _shiny_ (1 de cada ${n} duelos). El normal se queda contigo.`
const ruinsEs = (n: number) => `*Shiny:* después de capturarlo, sigue durmiendo en las *Ruinas de la Elección* hasta que salga el _shiny_ (1 de cada ${n} despertares). El normal se queda contigo.`

const es: PathWords = {
  abilities: {
    powerConstruct: 'Con menos de la mitad de PS, sus Cells se juntan: −25% de daño recibido y regeneración.',
    fullMetalBody: 'El terreno nunca te frena, y recibes −12% de daño.',
    shadowShield: 'Con los PS llenos, recibe −45% de daño.',
    slowStart: 'Empieza lento y débil; cada 12 s gana fuerza, hasta pasar de lo normal tras un minuto.',
  },
  moves: {
    coreEnforcer: {
      description: 'El núcleo de Zygarde traza una Z de luz verde sobre la multitud más grande, trazo a trazo. Lo que cruza queda retenido: lento por un rato. Mega Zygarde lo lanza como Nihil Light: un rayo de luz hacia la multitud que lo atraviesa todo, incluso las protecciones.',
      upgrades: lines('+10 de daño', '+15% de área', [{ name: 'Orden doble', desc: '+1 Z; −4 de daño' }, { name: 'Sentencia', desc: 'Los que caen explotan; +12 de daño' }], 'Recarga 0.5s más rápida y +10 de daño'),
    },
    sunsteelStrike: {
      description: 'Solgaleo se vuelve un cometa de luz solar: atraviesa la multitud en línea recta y estalla como un pequeño sol donde se detiene.',
      upgrades: lines('+14 de daño', '+15% de área', [{ name: 'Lluvia de cometas', desc: '+1 cometa; −6 de daño' }, { name: 'Eco solar', desc: 'Cada lanzamiento se repite a la mitad; +16 de daño' }], 'Recarga 0.5s más rápida y +12 de daño'),
    },
    moongeistBeam: {
      description: 'Las alas de Lunala se abren y un rayo de luz de luna barre el campo, golpeando una y otra vez todo lo que cruza; una luna queda flotando donde termina.',
      upgrades: lines('+6 de daño', '+15% de área', [{ name: 'Eclipse', desc: '+1 rayo, hacia el otro lado; −2 de daño' }, { name: 'Sombra lunar', desc: 'Drena vida; +6 de daño' }], 'Recarga 0.5s más rápida y +6 de daño'),
    },
    wickedBlow: {
      description: 'Un golpe certero al enemigo más cercano, que nunca falla. Urshifu en Estilo Fluido lo lanza como Surging Strikes: tres golpes de agua seguidos.',
      upgrades: lines('+16 de daño', '+15% de área', [{ name: 'Dos puños', desc: '+1 golpe; −6 de daño' }, { name: 'Golpe final', desc: 'Los que caen explotan; +18 de daño' }], 'Recarga 0.35s más rápida y +14 de daño'),
    },
    doubleIronBash: {
      description: 'Dos tuercas hexagonales giran hacia los enemigos y vuelven; al caer, el suelo recibe un golpe de hierro alrededor.',
      upgrades: lines('+8 de daño', '+15% de área', [{ name: 'Cuatro tuercas', desc: '+2 tuercas, también hacia atrás; −3 de daño' }, { name: 'Chispa', desc: 'Chispas saltan entre enemigos; +10 de daño' }], 'Recarga 0.4s más rápida y +8 de daño'),
    },
    crushGrip: {
      description: 'La mano del gigante se cierra sobre el enemigo más fuerte a la vista y aprieta, una y otra vez. Cuanto más grande, más duele: jefes y élites reciben +60%.',
      upgrades: lines('+8 de daño', '+1 mano', [{ name: 'Puño de titán', desc: '+15% de área; +8 de daño' }, { name: 'Aplastar', desc: 'Los que caen explotan; +6 de daño' }], 'Recarga 0.5s más rápida y +8 de daño'),
    },
  },
  blurbs: {
    zygarde: 'Rápido al 10%; las Cells lo hacen más grande y fuerte.',
    solgaleo: 'Resistente y fuerte. Embiste como un cometa.',
    lunala: 'Barre el campo con luz de luna. Protegida con los PS llenos.',
    kubfu: 'Golpes certeros. Se vuelve Urshifu en el estilo de su torre.',
    meltan: 'Un imán enorme. Junta tuercas para Melmetal.',
    regigigas: 'Empieza lento. Luego, el más fuerte de todos.',
  },
  epithet: 'Coloso Ancestral',
  phases: ['¡*Regigigas* despertó del todo! Invoca el poder de los tres _Regis_.', '¡Crush Grip! La mano se cierra: corre a un _refugio_.'],
  paths: {
    names: { zygarde: 'Zygarde Cube', cosmog: 'Investigación estelar', kubfu: 'Torre del Dojo', meltan: 'Mystery Box', regigigas: 'Templo del Gigante' },
    npc: { zygarde: 'Sudowoodo', cosmog: 'Lanturn', kubfu: 'Machoke', meltan: 'Kecleon', regigigas: 'Ninjask' },
    intro: {
      zygarde: [
        '¡Psst! No soy un árbol… bueno, eso no importa.',
        'Andan brotando bolitas verdes del suelo en las partidas: *Zygarde Cells*. ¡Toca una cuando la veas!',
        'Con 10 en el Cube, Zygarde viene. Con 50 despierta en su Forma 50%, y con 100, con los 5 *Zygarde Cores*, en su Forma Completa.',
      ],
      cosmog: [
        '¿Sabías que a veces cae una estrellita? Una cayó aquí cerca: ¡un *Cosmog*!',
        'Es tímido. Termina la *Investigación estelar* (Misiones, pestaña Investigación) y vendrá a vivir a tu prado.',
        'Luego crece con tus partidas. Jugando más de día, se vuelve *Solgaleo*; más de noche, *Lunala*. Sigue el reloj de tu dispositivo.',
      ],
      kubfu: [
        'Tengo un alumno especial esperando: un *Kubfu*. Solo sigue a quien supera mi *Torre*.',
        'Son tres pruebas aquí en el Dojo, con los movimientos que te dé. Gana las tres y Kubfu va contigo.',
        'Después, una última prueba en una torre: la *de la Oscuridad* o la *de las Aguas*. Cada una le enseña un estilo a Urshifu.',
      ],
      meltan: [
        '¡Psst, cliente! Un minero de la *Excavación* jura que vio una *Mystery Box* allá abajo.',
        '¡Dicen que hay un Meltan dentro! Excava las paredes del Poké Realm y quién sabe…',
        'Y Meltan come *Tuercas Hexagonales*: juega con él y junta 400 para que se vuelva *Melmetal* en su segundo despertar.',
      ],
      regigigas: [
        '¡Zzzt! Noticia rápida: quien captura a *Regirock*, *Regice* y *Registeel* despierta a un gigante.',
        'Un *templo antiguo* empieza a aparecer en tus partidas. Camina hasta él…',
        '…y *Regigigas* despierta. Lento al principio, pero luego… ¡cuidado!',
      ],
    },
    where: {
      zygarde: 'Junta *Zygarde Cells* en las partidas: con 10 en el Cube, viene.',
      solgaleo: 'Crece de un *Cosmog*: termina la *Investigación estelar* (Misiones, pestaña Investigación) y juega 24 partidas de 5 min o más. Si la mayoría termina de día (6 a 18 h), se vuelve Solgaleo.',
      lunala: 'Crece de un *Cosmog*: termina la *Investigación estelar* (Misiones, pestaña Investigación) y juega 24 partidas de 5 min o más. Si la mayoría termina de noche (18 a 6 h), se vuelve Lunala.',
      kubfu: 'Gana las tres pruebas de la *Torre*, en el Dojo de Machoke.',
      meltan: 'Duerme en una *Mystery Box* en la Excavación del Poké Realm: una pared gratis al día, y la caja sale en 12 paredes como máximo. Necesita cuenta.',
      regigigas: 'Captura a *Regirock*, *Regice* y *Registeel*: luego véncelo en el templo que surge en las partidas.',
    },
    gift: { zygarde: 'Por las Zygarde Cells', cosmog: 'Tu Cosmog creció', kubfu: 'Por las pruebas de la Torre', meltan: 'De la Mystery Box', regigigas: 'Del templo' },
    open: 'Ver camino',
    forms: {
      at: (n: number) => `Despertar ${n}`,
      step: { meltan: '400 tuercas', kubfu: 'Torre' },
      how: {
        meltan: 'Meltan se vuelve *Melmetal* en su 2.º despertar: juega con él y junta 400 *Tuercas Hexagonales*, que sueltan los enemigos.',
        kubfu: 'Kubfu se vuelve *Urshifu* en su 2.º despertar, en el estilo de la torre que elijas en el Dojo.',
      },
    },
    close: 'Cerrar',
    run: {
      cellSighted: '¡Una *Zygarde Cell* brotó cerca! Sigue la flecha.',
      coreSighted: '¡Un *Zygarde Core*! Huye despacio: ¡alcánzalo!',
      cellFound: (pieces: string) => `¡*Zygarde Cell* guardada en el Cube! _${pieces}_`,
      coreFound: (cores: string) => `¡*Zygarde Core* guardado en el Cube! _${cores}_`,
      coreConverted: (cells: string, pieces: string) => `¡*Core* extra convertido en *${cells} Cells*! _${pieces}_`,
      cellGone: 'La Zygarde Cell se enterró y desapareció…',
      coreGone: 'El Zygarde Core se escapó bajo tierra…',
      shinyCoreSighted: '¡Un *Zygarde Core shiny*! Brilla y huye despacio: ¡alcánzalo!',
      shinyCoreGone: 'El Core shiny se escapó bajo tierra…',
      shinyCoreFound: '¡*Zygarde shiny* desbloqueado! Te espera en el Regalo del lobby.',
      shinyCoreWaits: (n: string) => `El *Zygarde shiny* llega con Zygarde, cuando el Cube tenga _${n}_ piezas.`,
      templeRisen: '¡Un *templo antiguo* surgió del suelo! Sigue la flecha.',
      templeSilent: 'El templo está en calma: termina primero la pelea con el jefe.',
      templeWoken: 'El templo tiembla…',
      nutFirst: '¡*Tuerca Hexagonal*! Meltan las junta para volverse Melmetal.',
      formOpen: (name: string) => `¡*${name}* desbloqueado en el Modo Legendario!`,
    },
    cube: {
      title: 'ZYGARDE CUBE',
      pieces: (n: string) => `${n}%`,
      cells: (n: string, max: string) => `Cells: ${n}/${max}`,
      cores: (n: string, max: string) => `Cores: ${n}/${max}`,
      forms: { ten: 'Zygarde 10%', fifty: 'Forma 50%', complete: 'Forma Completa' },
      open: 'Desbloqueada',
      need: (n: string) => `Faltan ${n}`,
      needCores: (n: string) => `Faltan ${n} Cores`,
      hint: 'Zygarde Cells y Cores aparecen en partidas solo, en el mapa abierto: hasta 3 Cells por partida, un Core de vez en cuando. La Forma 50% llega en el 1.er despertar, la Completa en el 2.º. A veces un Core brilla: atrápalo y el Zygarde shiny es tuyo.',
    },
    cosmog: {
      researchHead: 'Cosmog',
      steps: { night: 'Gana una partida de noche (18 h a 6 h)', day: 'Gana una partida de día (6 h a 18 h)', rift: 'Derrota al legendario de una grieta' },
      researchNote: 'Un paso por partida, en cualquier orden. Cuenta el reloj de tu dispositivo.',
      runs: (n: string, to: string) => `${n}/${to} partidas`,
      toCosmoem: (n: number) => (n === 1 ? 'Falta 1 partida para volverse Cosmoem.' : `Faltan ${n} partidas para volverse Cosmoem.`),
      toLegend: (n: number) => (n === 1 ? '¡Falta 1 partida para evolucionar!' : `Faltan ${n} partidas para evolucionar.`),
      sun: 'Sol',
      moon: 'Luna',
      lean: (name: string) => `Se inclina hacia *${name}*.`,
      leanMissing: (name: string) => `Este extraña el otro cielo: se volverá *${name}*.`,
      leanShiny: (name: string) => `Este se volverá *${name}*: todavía le falta su shiny.`,
      how: 'Cuentan las partidas de 5 minutos o más. Las que terminan de día (6 h a 18 h) son del Sol; de noche, de la Luna. La que tenga más decide: Solgaleo o Lunala.',
      none: 'Termina la Investigación estelar para que llegue Cosmog.',
      raised: (names: string) => `Ya criaste: ${names}.`,
      grew: '¡*Cosmog* se volvió *Cosmoem*!',
      evolved: (name: string) => `¡Tu Cosmoem evolucionó a *${name}*! Abre el Regalo.`,
      left: (n: number) => (n === 1 ? 'Falta 1 partida' : `Faltan ${n} partidas`),
      leftShort: (n: number) => (n === 1 ? 'Falta 1' : `Faltan ${n}`),
      short: (minutes: number) => `no contó (menos de ${minutes} min)`,
      evolving: '¿Qué? ¡*Cosmoem* está evolucionando!',
      became: (name: string) => `¡*Cosmoem* evolucionó a *${name}*!`,
      becameNote: 'Te espera en el modo Leyenda.',
    },
    tower: {
      title: 'TORRE DEL DOJO',
      intro: 'Cada prueba te da un Pokémon y sus movimientos. Solo cuenta cómo juegas.',
      floors: {
        fist: { name: 'Puño firme', desc: 'Un solo muñeco. Quédate cerca y no dejes de golpear.' },
        crowd: { name: 'En medio de la multitud', desc: 'Diez muñecos juntos: solo en medio de ellos alcanzas a todos.' },
        chase: { name: 'Blancos en fuga', desc: 'Cuatro muñecos corriendo en círculo. Acierta todos los golpes que puedas.' },
        dark: { name: 'Torre de la Oscuridad', desc: 'Muñecos blindados que esquivan: derriba cada uno con golpes únicos y pesados.' },
        water: { name: 'Torre de las Aguas', desc: 'Golpes como la corriente: muchos y rápidos, en los muñecos que corren.' },
      },
      goal: {
        damage: (n: string, s: number) => `Causa ${n} de daño en ${s} s`,
        hits: (n: string, s: number) => `Acierta ${n} golpes en ${s} s`,
        knockouts: (n: string, s: number) => `Derriba ${n} muñecos en ${s} s`,
      },
      loadout: (name: string, moves: string) => `${name} · ${moves}`,
      start: 'Empezar',
      retry: 'Otra vez',
      back: 'Volver',
      locked: 'Cerrada',
      cleared: 'Superada',
      chosen: 'En uso',
      use: 'Usar este estilo',
      retake: 'Otra vez por el shiny',
      timeLeft: (s: string) => `${s} s`,
      progress: (n: string, need: string) => `${n}/${need}`,
      won: '¡Prueba superada!',
      lost: 'Se acabó el tiempo.',
      kubfu: '¡*Kubfu* quiere ir contigo! Abre el Regalo en el lobby.',
      urshifu: (style: string) => `Kubfu eligió el *${style}*: en su 2.º despertar se vuelve *Urshifu*.`,
      chooseNote: 'Sube las dos torres para tener los dos estilos de Urshifu. Después, cámbialo aquí cuando quieras: vale desde la próxima partida.',
      floorsHead: 'Los tres pisos',
      styles: { dark: 'Estilo Brusco', water: 'Estilo Fluido' },
    },
    meltan: {
      box: 'Mystery Box',
      boxHint: 'Mientras no tengas a Meltan, o a Meltan shiny, cualquier pared de la Excavación puede traerla, y sale en 12 paredes como máximo. La primera pared del día es gratis.',
      found: '¡Hay un Meltan dentro! Te espera en el Regalo del lobby.',
      foundShiny: '¡Hay un Meltan shiny dentro! Te espera en el Regalo del lobby.',
      nuts: (n: string, need: string) => `Tuercas: ${n}/${need}`,
      ready: 'Meltan se vuelve *Melmetal* en su 2.º despertar.',
      note: 'Jugando con Meltan, los enemigos sueltan Tuercas Hexagonales (los de Acero, más). Con 400, su 2.º despertar lo vuelve Melmetal.',
    },
    regi: {
      wakers: (n: number) => `Trío capturado: ${n}/3`,
      awake: 'El gigante despertó: el templo puede surgir en tus partidas solo.',
      note: 'Ya capturado, el templo aún aparece de vez en cuando, para la revancha.',
    },
    shiny: {
      zygarde: (n: number) => `*Shiny:* 1 de cada ${n} *Zygarde Cores* brilla. Atrapa uno y el Zygarde shiny llega al Modo Legendario, sin perder el normal.`,
      meltan: (n: number) => `*Shiny:* 1 de cada ${n} *Mystery Boxes* trae a Meltan shiny (y a Melmetal shiny con él). Después de conseguir a Meltan, la caja sigue apareciendo en la Excavación hasta que salga el shiny.`,
      diancie: (n: number) => `*Shiny:* 1 de cada ${n} *Pink Diamonds* trae a Diancie shiny. Después de conseguir a Diancie, el diamante sigue apareciendo en la Excavación hasta que salga la shiny.`,
      kubfu: (n: number) => `*Shiny:* cuando Kubfu llega, el último piso de la *Torre* (Blancos en fuga) sigue abierto: cada victoria ahí trae a Kubfu shiny 1 de cada ${n} veces, sin perder el normal.`,
      solgaleo: (n: number) => `*Shiny:* después de Solgaleo, siguen llegando Cosmogs: 1 de cada ${n} de los que vuelven a ser Solgaleo sale shiny. El normal se queda contigo.`,
      lunala: (n: number) => `*Shiny:* después de Lunala, siguen llegando Cosmogs: 1 de cada ${n} de los que vuelven a ser Lunala sale shiny. La normal se queda contigo.`,
      keldeo: (_n: number) => `*Shiny:* Keldeo shiny llega de regalo cuando tengas el shiny de las tres *Espadas de la Justicia*.`,
      manaphy: (n: number) => `*Shiny:* con Manaphy, cada *Phione* capturado en la Bahía Helada de la Zona Safari trae a Manaphy shiny 1 de cada ${n} veces, sin perder el normal.`,
      cobalion: swordEs,
      terrakion: swordEs,
      virizion: swordEs,
      regieleki: ruinsEs,
      regidrago: ruinsEs,
      row: (name: string) => `${name} shiny`,
    },
  },
}

const swordFr = (n: number) => `*Chromatique :* une fois capturée, l’Épée continue d’attendre des duels dans vos parties jusqu’à ce que son _chromatique_ apparaisse (1 duel sur ${n}). Vous gardez le normal.`
const ruinsFr = (n: number) => `*Chromatique :* une fois capturé, il continue de dormir dans les *Ruines du Choix* jusqu’à ce que son _chromatique_ apparaisse (1 réveil sur ${n}). Vous gardez le normal.`

const fr: PathWords = {
  abilities: {
    powerConstruct: 'Sous la moitié des PV, ses Cells se rassemblent : −25 % de dégâts subis et régénération.',
    fullMetalBody: 'Le terrain ne vous ralentit jamais, et vous subissez −12 % de dégâts.',
    shadowShield: 'Avec tous ses PV, subit −45 % de dégâts.',
    slowStart: 'Démarre lent et faible ; toutes les 12 s il gagne en force, jusqu’à dépasser la normale après une minute.',
  },
  moves: {
    coreEnforcer: {
      description: 'Le noyau de Zygarde trace un Z de lumière verte sur la plus grande foule, trait par trait. Ce qu’il traverse est retenu : ralenti un moment. Mega Zygarde le lance en Nihil Light : un rayon de lumière vers la foule qui traverse tout, protections comprises.',
      upgrades: lines('+10 dégâts', '+15 % de zone', [{ name: 'Ordre double', desc: '+1 Z ; −4 dégâts' }, { name: 'Sentence', desc: 'Les ennemis vaincus explosent ; +12 dégâts' }], 'Recharge 0.5s plus rapide et +10 dégâts'),
    },
    sunsteelStrike: {
      description: 'Solgaleo devient une comète de lumière solaire : il fend la foule en ligne droite et éclate comme un petit soleil là où il s’arrête.',
      upgrades: lines('+14 dégâts', '+15 % de zone', [{ name: 'Pluie de comètes', desc: '+1 comète ; −6 dégâts' }, { name: 'Écho solaire', desc: 'Chaque lancer se répète à moitié ; +16 dégâts' }], 'Recharge 0.5s plus rapide et +12 dégâts'),
    },
    moongeistBeam: {
      description: 'Les ailes de Lunala s’ouvrent et un rayon de lune balaie le terrain, frappant encore et encore tout ce qu’il traverse ; une lune flotte là où il s’arrête.',
      upgrades: lines('+6 dégâts', '+15 % de zone', [{ name: 'Éclipse', desc: '+1 rayon, dans l’autre sens ; −2 dégâts' }, { name: 'Ombre lunaire', desc: 'Draine la vie ; +6 dégâts' }], 'Recharge 0.5s plus rapide et +6 dégâts'),
    },
    wickedBlow: {
      description: 'Un coup sûr sur l’ennemi le plus proche, qui ne rate jamais. Urshifu en Style Mille Poings le lance en Surging Strikes : trois coups d’eau à la suite.',
      upgrades: lines('+16 dégâts', '+15 % de zone', [{ name: 'Deux poings', desc: '+1 coup ; −6 dégâts' }, { name: 'Coup final', desc: 'Les ennemis vaincus explosent ; +18 dégâts' }], 'Recharge 0.35s plus rapide et +14 dégâts'),
    },
    doubleIronBash: {
      description: 'Deux écrous hexagonaux filent vers les ennemis et reviennent ; à leur retour, le sol encaisse un coup de fer tout autour.',
      upgrades: lines('+8 dégâts', '+15 % de zone', [{ name: 'Quatre écrous', desc: '+2 écrous, vers l’arrière aussi ; −3 dégâts' }, { name: 'Étincelle', desc: 'Des étincelles sautent entre les ennemis ; +10 dégâts' }], 'Recharge 0.4s plus rapide et +8 dégâts'),
    },
    crushGrip: {
      description: 'La main du géant se referme sur l’ennemi le plus fort en vue et serre, encore et encore. Plus il est gros, plus ça fait mal : boss et élites subissent +60 %.',
      upgrades: lines('+8 dégâts', '+1 main', [{ name: 'Poing de titan', desc: '+15 % de zone ; +8 dégâts' }, { name: 'Écraser', desc: 'Les ennemis vaincus explosent ; +6 dégâts' }], 'Recharge 0.5s plus rapide et +8 dégâts'),
    },
  },
  blurbs: {
    zygarde: 'Rapide à 10 % ; ses Cells le rendent plus grand et plus fort.',
    solgaleo: 'Robuste et fort. Fonce comme une comète.',
    lunala: 'Balaie le terrain de clair de lune. Protégée à PV pleins.',
    kubfu: 'Coups sûrs. Devient Urshifu au style de sa tour.',
    meltan: 'Un aimant énorme. Ramassez des écrous pour Melmetal.',
    regigigas: 'Démarre lentement. Puis le plus fort de tous.',
  },
  epithet: 'Colosse Ancestral',
  phases: ['*Regigigas* est bien réveillé ! Il invoque le pouvoir des trois _Regis_.', 'Crush Grip ! La main se referme : courez vers un _abri_.'],
  paths: {
    names: { zygarde: 'Zygarde Cube', cosmog: 'Recherche stellaire', kubfu: 'Tour du Dojo', meltan: 'Mystery Box', regigigas: 'Temple du Géant' },
    npc: { zygarde: 'Sudowoodo', cosmog: 'Lanturn', kubfu: 'Machoke', meltan: 'Kecleon', regigigas: 'Ninjask' },
    intro: {
      zygarde: [
        'Psst ! Je ne suis pas un arbre… bon, peu importe.',
        'De petites boules vertes sortent du sol pendant les parties : des *Zygarde Cells*. Touchez-en une quand vous la voyez !',
        'Avec 10 dans le Cube, Zygarde arrive. Avec 50 il s’éveille en Forme 50 %, et avec 100, dont les 5 *Zygarde Cores*, en Forme Parfaite.',
      ],
      cosmog: [
        'Vous saviez qu’une petite étoile tombe de temps en temps ? Une est tombée tout près : un *Cosmog* !',
        'Il est timide. Terminez la *Recherche stellaire* (Missions, onglet Recherche) et il viendra vivre dans votre prairie.',
        'Ensuite, il grandit avec vos parties. Jouez plutôt de jour et il devient *Solgaleo* ; plutôt de nuit, *Lunala*. Il suit l’horloge de votre appareil.',
      ],
      kubfu: [
        'J’ai un élève spécial qui attend : un *Kubfu*. Il ne suit que ceux qui réussissent ma *Tour*.',
        'Trois épreuves ici au Dojo, avec les capacités que je vous donne. Gagnez-les toutes et Kubfu vient avec vous.',
        'Puis une dernière épreuve dans une tour : celle *des Ténèbres* ou celle *des Eaux*. Chacune enseigne un style à Urshifu.',
      ],
      meltan: [
        'Psst, client ! Un mineur de l’*Excavation* jure avoir vu une *Mystery Box* là-dessous.',
        'On dit qu’il y a un Meltan dedans ! Creusez les murs du Poké Realm, qui sait…',
        'Et Meltan mange des *Écrous Hexagonaux* : jouez avec lui et ramassez-en 400 pour qu’il devienne *Melmetal* à son deuxième éveil.',
      ],
      regigigas: [
        'Zzzt ! Petite nouvelle : qui capture *Regirock*, *Regice* et *Registeel* réveille un géant.',
        'Un *temple ancien* commence à apparaître dans vos parties. Approchez-vous…',
        '…et *Regigigas* s’éveille. Lent au début, mais ensuite… attention !',
      ],
    },
    where: {
      zygarde: 'Ramassez des *Zygarde Cells* en partie : avec 10 dans le Cube, il arrive.',
      solgaleo: 'Grandit d’un *Cosmog* : terminez la *Recherche stellaire* (Missions, onglet Recherche), puis jouez 24 parties de 5 min ou plus. Si la plupart finissent de jour (6 h à 18 h), il devient Solgaleo.',
      lunala: 'Grandit d’un *Cosmog* : terminez la *Recherche stellaire* (Missions, onglet Recherche), puis jouez 24 parties de 5 min ou plus. Si la plupart finissent de nuit (18 h à 6 h), il devient Lunala.',
      kubfu: 'Gagnez les trois épreuves de la *Tour*, au Dojo de Machoke.',
      meltan: 'Dort dans une *Mystery Box* à l’Excavation du Poké Realm : un mur gratuit par jour, et la boîte sort en 12 murs au plus. Compte requis.',
      regigigas: 'Capturez *Regirock*, *Regice* et *Registeel* : puis battez-le au temple qui surgit en partie.',
    },
    gift: { zygarde: 'Pour les Zygarde Cells', cosmog: 'Votre Cosmog a grandi', kubfu: 'Pour les épreuves de la Tour', meltan: 'De la Mystery Box', regigigas: 'Du temple' },
    open: 'Voir le chemin',
    forms: {
      at: (n: number) => `${n}e éveil`,
      step: { meltan: '400 écrous', kubfu: 'Tour' },
      how: {
        meltan: 'Meltan devient *Melmetal* à son 2e éveil : jouez-le et ramassez 400 *Écrous Hexagonaux*, que lâchent les ennemis.',
        kubfu: 'Kubfu devient *Urshifu* à son 2e éveil, dans le style de la tour choisie au Dojo.',
      },
    },
    close: 'Fermer',
    run: {
      cellSighted: 'Une *Zygarde Cell* est sortie tout près ! Suivez la flèche.',
      coreSighted: 'Un *Zygarde Core* ! Il s’enfuit lentement : rattrapez-le !',
      cellFound: (pieces: string) => `*Zygarde Cell* rangée dans le Cube ! _${pieces}_`,
      coreFound: (cores: string) => `*Zygarde Core* rangé dans le Cube ! _${cores}_`,
      coreConverted: (cells: string, pieces: string) => `*Core* en trop converti en *${cells} Cells* ! _${pieces}_`,
      cellGone: 'La Zygarde Cell s’est enfouie et a disparu…',
      coreGone: 'Le Zygarde Core s’est échappé sous terre…',
      shinyCoreSighted: 'Un *Zygarde Core chromatique* ! Il scintille et s’enfuit lentement : rattrapez-le !',
      shinyCoreGone: 'Le Core chromatique s’est échappé sous terre…',
      shinyCoreFound: '*Zygarde chromatique* débloqué ! Il vous attend dans le Cadeau du lobby.',
      shinyCoreWaits: (n: string) => `Le *Zygarde chromatique* arrive avec Zygarde, quand le Cube aura _${n}_ pièces.`,
      templeRisen: 'Un *temple ancien* est sorti du sol ! Suivez la flèche.',
      templeSilent: 'Le temple est silencieux : finissez d’abord le combat contre le boss.',
      templeWoken: 'Le temple tremble…',
      nutFirst: '*Écrou Hexagonal* ! Meltan les ramasse pour devenir Melmetal.',
      formOpen: (name: string) => `*${name}* débloqué en mode Légende !`,
    },
    cube: {
      title: 'ZYGARDE CUBE',
      pieces: (n: string) => `${n} %`,
      cells: (n: string, max: string) => `Cells : ${n}/${max}`,
      cores: (n: string, max: string) => `Cores : ${n}/${max}`,
      forms: { ten: 'Zygarde 10 %', fifty: 'Forme 50 %', complete: 'Forme Parfaite' },
      open: 'Débloquée',
      need: (n: string) => `Encore ${n}`,
      needCores: (n: string) => `Encore ${n} Cores`,
      hint: 'Zygarde Cells et Cores apparaissent en partie solo, sur la carte ouverte : jusqu’à 3 Cells par partie, un Core de temps en temps. La Forme 50 % vient au 1er éveil, la Parfaite au 2e. Parfois un Core brille : attrapez-le et le Zygarde chromatique est à vous.',
    },
    cosmog: {
      researchHead: 'Cosmog',
      steps: { night: 'Gagnez une partie de nuit (18 h à 6 h)', day: 'Gagnez une partie de jour (6 h à 18 h)', rift: 'Battez le légendaire d’une faille' },
      researchNote: 'Une étape par partie, dans n’importe quel ordre. L’horloge de votre appareil compte.',
      runs: (n: string, to: string) => `${n}/${to} parties`,
      toCosmoem: (n: number) => (n === 1 ? 'Encore 1 partie pour devenir Cosmoem.' : `Encore ${n} parties pour devenir Cosmoem.`),
      toLegend: (n: number) => (n === 1 ? 'Encore 1 partie pour évoluer !' : `Encore ${n} parties pour évoluer.`),
      sun: 'Soleil',
      moon: 'Lune',
      lean: (name: string) => `Il penche vers *${name}*.`,
      leanMissing: (name: string) => `Celui-ci regrette l’autre ciel : il deviendra *${name}*.`,
      leanShiny: (name: string) => `Celui-ci deviendra *${name}* : il manque encore son chromatique.`,
      how: 'Les parties de 5 minutes ou plus comptent. Celles finies de jour (6 h à 18 h) sont au Soleil ; de nuit, à la Lune. Le plus grand total décide : Solgaleo ou Lunala.',
      none: 'Terminez la Recherche stellaire pour que Cosmog arrive.',
      raised: (names: string) => `Déjà élevés : ${names}.`,
      grew: '*Cosmog* est devenu *Cosmoem* !',
      evolved: (name: string) => `Votre Cosmoem a évolué en *${name}* ! Ouvrez le Cadeau.`,
      left: (n: number) => (n === 1 ? 'Encore 1 partie' : `Encore ${n} parties`),
      leftShort: (n: number) => `Encore ${n}`,
      short: (minutes: number) => `n’a pas compté (moins de ${minutes} min)`,
      evolving: 'Quoi ? *Cosmoem* évolue !',
      became: (name: string) => `*Cosmoem* a évolué en *${name}* !`,
      becameNote: 'Il vous attend dans le mode Légende.',
    },
    tower: {
      title: 'TOUR DU DOJO',
      intro: 'Chaque épreuve vous donne un Pokémon et ses capacités. Seule votre façon de jouer compte.',
      floors: {
        fist: { name: 'Poing ferme', desc: 'Un seul mannequin. Restez collé et frappez sans arrêt.' },
        crowd: { name: 'Au cœur de la foule', desc: 'Dix mannequins ensemble : seul au milieu d’eux vous les atteignez tous.' },
        chase: { name: 'Cibles en fuite', desc: 'Quatre mannequins qui courent en cercle. Placez autant de coups que possible.' },
        dark: { name: 'Tour des Ténèbres', desc: 'Des mannequins blindés qui esquivent : abattez-les d’un coup lourd à chaque fois.' },
        water: { name: 'Tour des Eaux', desc: 'Des coups comme un courant : nombreux et rapides, sur les mannequins qui courent.' },
      },
      goal: {
        damage: (n: string, s: number) => `Infligez ${n} dégâts en ${s} s`,
        hits: (n: string, s: number) => `Placez ${n} coups en ${s} s`,
        knockouts: (n: string, s: number) => `Abattez ${n} mannequins en ${s} s`,
      },
      loadout: (name: string, moves: string) => `${name} · ${moves}`,
      start: 'Commencer',
      retry: 'Encore',
      back: 'Retour',
      locked: 'Verrouillée',
      cleared: 'Réussie',
      chosen: 'Actif',
      use: 'Prendre ce style',
      retake: 'Encore, pour le chromatique',
      timeLeft: (s: string) => `${s} s`,
      progress: (n: string, need: string) => `${n}/${need}`,
      won: 'Épreuve réussie !',
      lost: 'Temps écoulé.',
      kubfu: '*Kubfu* veut venir avec vous ! Ouvrez le Cadeau dans le lobby.',
      urshifu: (style: string) => `Kubfu a choisi le *${style}* : à son 2e éveil il devient *Urshifu*.`,
      chooseNote: 'Gravissez les deux tours pour avoir les deux styles d’Urshifu. Ensuite, changez-le ici quand vous voulez : il s’applique dès la partie suivante.',
      floorsHead: 'Les trois étages',
      styles: { dark: 'Style Poing Final', water: 'Style Mille Poings' },
    },
    meltan: {
      box: 'Mystery Box',
      boxHint: 'Tant que vous n’avez pas Meltan, ou Meltan chromatique, chaque mur de l’Excavation peut la cacher, et elle sort en 12 murs au plus. Le premier mur du jour est gratuit.',
      found: 'Il y a un Meltan dedans ! Il vous attend dans le Cadeau du lobby.',
      foundShiny: 'Il y a un Meltan chromatique dedans ! Il vous attend dans le Cadeau du lobby.',
      nuts: (n: string, need: string) => `Écrous : ${n}/${need}`,
      ready: 'Meltan devient *Melmetal* à son 2e éveil.',
      note: 'En jouant Meltan, les ennemis lâchent des Écrous Hexagonaux (les types Acier, plus souvent). Avec 400, son 2e éveil le transforme en Melmetal.',
    },
    regi: {
      wakers: (n: number) => `Trio capturé : ${n}/3`,
      awake: 'Le géant est réveillé : le temple peut surgir dans vos parties solo.',
      note: 'Une fois capturé, le temple revient de temps en temps, pour une revanche.',
    },
    shiny: {
      zygarde: (n: number) => `*Chromatique :* 1 *Zygarde Core* sur ${n} brille. Attrapez-en un et le Zygarde chromatique rejoint le Mode Légende, sans perdre le normal.`,
      meltan: (n: number) => `*Chromatique :* 1 *Mystery Box* sur ${n} contient Meltan chromatique (et Melmetal chromatique avec lui). Une fois Meltan obtenu, la boîte continue d’apparaître à l’Excavation jusqu’à ce que le chromatique sorte.`,
      diancie: (n: number) => `*Chromatique :* 1 *Pink Diamond* sur ${n} apporte Diancie chromatique. Une fois Diancie obtenue, le diamant continue d’apparaître à l’Excavation jusqu’à ce que la chromatique sorte.`,
      kubfu: (n: number) => `*Chromatique :* une fois Kubfu arrivé, le dernier étage de la *Tour* (Cibles en fuite) reste ouvert : chaque victoire y amène Kubfu chromatique 1 fois sur ${n}, sans perdre le normal.`,
      solgaleo: (n: number) => `*Chromatique :* après Solgaleo, les Cosmog continuent d’arriver : 1 sur ${n} de ceux qui redeviennent Solgaleo est chromatique. Vous gardez le normal.`,
      lunala: (n: number) => `*Chromatique :* après Lunala, les Cosmog continuent d’arriver : 1 sur ${n} de ceux qui redeviennent Lunala est chromatique. Vous gardez la normale.`,
      keldeo: (_n: number) => `*Chromatique :* Keldeo chromatique arrive en cadeau quand vous avez le chromatique des trois *Épées de la Justice*.`,
      manaphy: (n: number) => `*Chromatique :* avec Manaphy, chaque *Phione* capturé dans la Crique Gelée du Parc Safari amène Manaphy chromatique 1 fois sur ${n}, sans perdre le normal.`,
      cobalion: swordFr,
      terrakion: swordFr,
      virizion: swordFr,
      regieleki: ruinsFr,
      regidrago: ruinsFr,
      row: (name: string) => `${name} chromatique`,
    },
  },
}

const swordZh = (n: number) => `*異色：*捕捉之後，這把劍還會在你的遊戲中等待決鬥，直到出現_異色_（每 ${n} 場決鬥 1 次）。原本的留在你身邊。`
const ruinsZh = (n: number) => `*異色：*捕捉之後，牠還會在*抉擇遺跡*裡沉睡，直到出現_異色_（每 ${n} 次甦醒 1 次）。原本的留在你身邊。`

const zh: PathWords = {
  abilities: {
    powerConstruct: 'HP 低於一半時，Cell 聚集起來：受到的傷害 −25%，並持續回復。',
    fullMetalBody: '地形不會讓你減速，受到的傷害 −12%。',
    shadowShield: 'HP 全滿時，受到的傷害 −45%。',
    slowStart: '一開始又慢又弱；每 12 秒變強一些，一分鐘後超越平常。',
  },
  moves: {
    coreEnforcer: {
      description: 'Zygarde 的核心在最大的敵群上，一筆一筆畫出綠光的 Z。被劃過的敵人會被壓制：一段時間內變慢。Mega Zygarde會改用 Nihil Light：射向敵群的光束，貫穿一切，連防護也擋不住。',
      upgrades: lines('傷害 +10', '範圍 +15%', [{ name: '雙重秩序', desc: 'Z +1；傷害 −4' }, { name: '審判', desc: '倒下的敵人會爆炸；傷害 +12' }], '冷卻快 0.5 秒，傷害 +10'),
    },
    sunsteelStrike: {
      description: 'Solgaleo化為陽光的彗星：直線穿過敵群，在停下的地方像小太陽般爆開。',
      upgrades: lines('傷害 +14', '範圍 +15%', [{ name: '彗星雨', desc: '彗星 +1；傷害 −6' }, { name: '太陽回音', desc: '每次施放以一半威力重複；傷害 +16' }], '冷卻快 0.5 秒，傷害 +12'),
    },
    moongeistBeam: {
      description: 'Lunala展開雙翼，一道月光橫掃戰場，反覆擊中掃過的一切；光束的盡頭會留下一輪月亮。',
      upgrades: lines('傷害 +6', '範圍 +15%', [{ name: '月蝕', desc: '光束 +1，往另一邊；傷害 −2' }, { name: '月影', desc: '吸取生命；傷害 +6' }], '冷卻快 0.5 秒，傷害 +6'),
    },
    wickedBlow: {
      description: '對最近的敵人打出絕不落空的一擊。連擊流的Urshifu會改用 Surging Strikes：連續三下水之拳。',
      upgrades: lines('傷害 +16', '範圍 +15%', [{ name: '雙拳', desc: '出拳 +1；傷害 −6' }, { name: '終結一擊', desc: '倒下的敵人會爆炸；傷害 +18' }], '冷卻快 0.35 秒，傷害 +14'),
    },
    doubleIronBash: {
      description: '兩顆六角螺帽旋轉飛向敵人再飛回來；落下時，地面四周受到一記鋼鐵重擊。',
      upgrades: lines('傷害 +8', '範圍 +15%', [{ name: '四顆螺帽', desc: '螺帽 +2，也往後方；傷害 −3' }, { name: '火花', desc: '火花在敵人之間跳躍；傷害 +10' }], '冷卻快 0.4 秒，傷害 +8'),
    },
    crushGrip: {
      description: '巨人的手握住視野中最強的敵人，一次又一次地捏緊。目標越大越痛：首領和精英承受 +60%。',
      upgrades: lines('傷害 +8', '手 +1', [{ name: '巨人之拳', desc: '範圍 +15%；傷害 +8' }, { name: '捏碎', desc: '倒下的敵人會爆炸；傷害 +6' }], '冷卻快 0.5 秒，傷害 +8'),
    },
  },
  blurbs: {
    zygarde: '10% 時很快；Cell 讓它變得更大更強。',
    solgaleo: '耐打又強壯。像彗星一樣衝撞。',
    lunala: '用月光橫掃戰場。HP 全滿時受到保護。',
    kubfu: '必中的拳。依塔的流派變成Urshifu。',
    meltan: '超大的磁力。收集螺帽變成Melmetal。',
    regigigas: '起步很慢。之後是最強的。',
  },
  epithet: '遠古巨像',
  phases: ['*Regigigas* 完全醒來了！它召喚三隻 _Regi_ 的力量。', 'Crush Grip！巨手正在合攏：快跑向 _掩護處_。'],
  paths: {
    names: { zygarde: 'Zygarde Cube', cosmog: '星空研究', kubfu: '道館之塔', meltan: 'Mystery Box', regigigas: '巨人神殿' },
    npc: { zygarde: 'Sudowoodo', cosmog: 'Lanturn', kubfu: 'Machoke', meltan: 'Kecleon', regigigas: 'Ninjask' },
    intro: {
      zygarde: [
        '噓！我不是樹……好啦，這不重要。',
        '最近對戰時地上會冒出綠色的小團團：*Zygarde Cell*。看到就碰一下！',
        'Cube 裡有 10 個，Zygarde就會來。有 50 個它會覺醒為 50% 形態，有 100 個（包含 5 個 *Zygarde Core*）則是完全體形態。',
      ],
      cosmog: [
        '你知道偶爾會有小星星掉下來嗎？附近就掉了一個：*Cosmog*！',
        '它很害羞。完成 *星空研究*（任務，研究分頁），它就會來你的草原住。',
        '之後它會隨著你的對戰長大。白天玩得多，會變成 *Solgaleo*；晚上玩得多，則是 *Lunala*。它跟著你裝置的時鐘。',
      ],
      kubfu: [
        '我有個特別的學生在等：一隻 *Kubfu*。它只跟隨通過我 *塔* 的人。',
        '在道館這裡有三場考驗，用我給你的招式。三場都贏，Kubfu就跟你走。',
        '最後還有一場在塔裡的考驗：*惡之塔* 或 *水之塔*。每座塔都會教Urshifu一種流派。',
      ],
      meltan: [
        '噓，客人！*礦坑挖掘* 的礦工發誓在底下看到一個 *Mystery Box*。',
        '聽說裡面有一隻Meltan！去挖 Poké Realm 的岩壁，說不定……',
        'Meltan會吃 *六角螺帽*：和它一起對戰並收集 400 個，第二次覺醒時它就會變成 *Melmetal*。',
      ],
      regigigas: [
        '嗞嗞！快訊：捕捉了 *Regirock*、*Regice* 和 *Registeel* 的人，會喚醒一個巨人。',
        '你的對戰中會開始出現一座 *古老神殿*。走過去……',
        '……*Regigigas* 就會甦醒。一開始很慢，但之後……小心！',
      ],
    },
    where: {
      zygarde: '在對戰中收集 *Zygarde Cell*：Cube 裡有 10 個，它就會來。',
      solgaleo: '由 *Cosmog* 長成：完成*星空研究*（任務的「研究」分頁），再玩 24 場 5 分鐘以上的遊戲。多數在白天（6 點到 18 點）結束，就會變成 Solgaleo。',
      lunala: '由 *Cosmog* 長成：完成*星空研究*（任務的「研究」分頁），再玩 24 場 5 分鐘以上的遊戲。多數在晚上（18 點到 6 點）結束，就會變成 Lunala。',
      kubfu: '在 Machoke 的道館贏下 *塔* 的三場考驗。',
      meltan: '睡在 Poké Realm 礦坑挖掘的 *Mystery Box* 裡：每天一面免費岩壁，最多 12 面岩壁內一定會挖到。需要帳號。',
      regigigas: '捕捉 *Regirock*、*Regice* 和 *Registeel*：然後在對戰中出現的神殿打倒它。',
    },
    gift: { zygarde: '來自 Zygarde Cell', cosmog: '你的 Cosmog 長大了', kubfu: '塔的考驗', meltan: '來自 Mystery Box', regigigas: '來自神殿' },
    open: '查看路線',
    forms: {
      at: (n: number) => `第 ${n} 次覺醒`,
      step: { meltan: '400 個螺帽', kubfu: '塔' },
      how: {
        meltan: 'Meltan會在第 2 次覺醒變成 *Melmetal*：用它對戰，收集敵人掉落的 400 個 *六角螺帽*。',
        kubfu: 'Kubfu會在第 2 次覺醒變成 *Urshifu*，流派取決於你在道館選的塔。',
      },
    },
    close: '關閉',
    run: {
      cellSighted: '附近冒出了一個 *Zygarde Cell*！跟著箭頭走。',
      coreSighted: '一個 *Zygarde Core*！它會慢慢逃走：快追上！',
      cellFound: (pieces: string) => `*Zygarde Cell* 收進 Cube了！_${pieces}_`,
      coreFound: (cores: string) => `*Zygarde Core* 收進 Cube了！_${cores}_`,
      coreConverted: (cells: string, pieces: string) => `多出的 *Core* 化為 *${cells} 個 Cell*！_${pieces}_`,
      cellGone: 'Zygarde Cell 鑽進土裡不見了……',
      coreGone: 'Zygarde Core 溜回地底了……',
      shinyCoreSighted: '一個 *異色 Zygarde Core*！它閃閃發光、慢慢逃走：快追上！',
      shinyCoreGone: '異色 Core 溜回地底了……',
      shinyCoreFound: '*異色 Zygarde* 解鎖了！它在大廳的禮物裡等你。',
      shinyCoreWaits: (n: string) => `*異色 Zygarde* 會和 Zygarde 一起來，等 Cube 裡有 _${n}_ 個碎片時。`,
      templeRisen: '一座 *古老神殿* 從地面升起！跟著箭頭走。',
      templeSilent: '神殿很安靜：先打完首領吧。',
      templeWoken: '神殿在震動……',
      nutFirst: '*六角螺帽*！Meltan收集它們來變成Melmetal。',
      formOpen: (name: string) => `傳說模式解鎖了 *${name}*！`,
    },
    cube: {
      title: 'Zygarde Cube',
      pieces: (n: string) => `${n}%`,
      cells: (n: string, max: string) => `Cell：${n}/${max}`,
      cores: (n: string, max: string) => `Core：${n}/${max}`,
      forms: { ten: 'Zygarde 10%', fifty: '50% 形態', complete: '完全體形態' },
      open: '已解鎖',
      need: (n: string) => `還差 ${n}`,
      needCores: (n: string) => `還差 ${n} 個 Core`,
      hint: 'Zygarde Cell 和 Core 出現在單人對戰的開放地圖上：每場最多 3 個 Cell，偶爾一個 Core。50% 形態在第 1 次覺醒時到來，完全體在第 2 次。偶爾會有 Core 閃閃發光：抓到它，異色 Zygarde 就是你的。',
    },
    cosmog: {
      researchHead: 'Cosmog',
      steps: { night: '在晚上贏一場（18 點到 6 點）', day: '在白天贏一場（6 點到 18 點）', rift: '打倒裂縫中的傳說寶可夢' },
      researchNote: '每場一步，順序不拘。以你裝置的時鐘為準。',
      runs: (n: string, to: string) => `${n}/${to} 場`,
      toCosmoem: (n: number) => `再 ${n} 場變成Cosmoem。`,
      toLegend: (n: number) => (n === 1 ? '再 1 場就進化！' : `再 ${n} 場進化。`),
      sun: '太陽',
      moon: '月亮',
      lean: (name: string) => `它偏向 *${name}*。`,
      leanMissing: (name: string) => `這隻想念另一片天空：它會變成 *${name}*。`,
      leanShiny: (name: string) => `這隻會變成 *${name}*：牠的異色還沒到手。`,
      how: '5 分鐘以上的對戰才算。白天（6 點到 18 點）結束的算太陽；晚上的算月亮。哪邊多就決定：Solgaleo或Lunala。',
      none: '完成星空研究，Cosmog才會來。',
      raised: (names: string) => `已經養大：${names}。`,
      grew: '*Cosmog* 變成了 *Cosmoem*！',
      evolved: (name: string) => `你的Cosmoem進化成了 *${name}*！打開禮物吧。`,
      left: (n: number) => `還差 ${n} 場`,
      leftShort: (n: number) => `還差 ${n}`,
      short: (minutes: number) => `這場不算（不到 ${minutes} 分鐘）`,
      evolving: '咦？*Cosmoem* 正在進化！',
      became: (name: string) => `*Cosmoem* 進化成了 *${name}*！`,
      becameNote: '牠在傳說模式等著你。',
    },
    tower: {
      title: '道館之塔',
      intro: '每場考驗會給你一隻寶可夢和它的招式。只看你怎麼玩。',
      floors: {
        fist: { name: '穩定的拳', desc: '只有一個木樁。貼近它，不停地打。' },
        crowd: { name: '衝進人群', desc: '十個木樁擠在一起：只有站在中間才能打到全部。' },
        chase: { name: '逃跑的目標', desc: '四個木樁繞著圈跑。盡量多打中幾下。' },
        dark: { name: '惡之塔', desc: '會閃躲的裝甲木樁：每個都用沉重的一擊打倒。' },
        water: { name: '水之塔', desc: '像水流一樣的拳：又多又快，打向奔跑的木樁。' },
      },
      goal: {
        damage: (n: string, s: number) => `在 ${s} 秒內造成 ${n} 傷害`,
        hits: (n: string, s: number) => `在 ${s} 秒內打中 ${n} 下`,
        knockouts: (n: string, s: number) => `在 ${s} 秒內打倒 ${n} 個木樁`,
      },
      loadout: (name: string, moves: string) => `${name} · ${moves}`,
      start: '開始',
      retry: '再來',
      back: '返回',
      locked: '未解鎖',
      cleared: '已通過',
      chosen: '使用中',
      use: '使用這個流派',
      retake: '為了異色再來一次',
      timeLeft: (s: string) => `${s} 秒`,
      progress: (n: string, need: string) => `${n}/${need}`,
      won: '考驗通過！',
      lost: '時間到了。',
      kubfu: '*Kubfu* 想跟你走！到大廳打開禮物吧。',
      urshifu: (style: string) => `Kubfu選擇了 *${style}*：第 2 次覺醒時會變成 *Urshifu*。`,
      chooseNote: '爬完兩座塔就能擁有Urshifu的兩種流派。之後隨時可以在這裡切換，從下一場開始生效。',
      floorsHead: '三層樓',
      styles: { dark: '一擊流', water: '連擊流' },
    },
    meltan: {
      box: 'Mystery Box',
      boxHint: '你還沒有 Meltan 或異色 Meltan 時，礦坑挖掘的每面岩壁都可能藏著它，最多 12 面內一定會出現。每天第一面岩壁免費。',
      found: '裡面有一隻 Meltan！它在大廳的禮物裡等你。',
      foundShiny: '裡面有一隻 異色 Meltan！它在大廳的禮物裡等你。',
      nuts: (n: string, need: string) => `螺帽：${n}/${need}`,
      ready: 'Meltan會在第 2 次覺醒時變成 *Melmetal*。',
      note: '用Meltan對戰時，敵人會掉落六角螺帽（鋼屬性的更常掉）。有 400 個時，第 2 次覺醒會把它變成Melmetal。',
    },
    regi: {
      wakers: (n: number) => `已捕捉 Regi 三柱：${n}/3`,
      awake: '巨人醒了：神殿會出現在你的單人對戰中。',
      note: '捕捉之後，神殿仍會偶爾出現，可以再戰。',
    },
    shiny: {
      zygarde: (n: number) => `*異色：*每 ${n} 個 *Zygarde Core* 就有 1 個會發光。抓到一個，異色 Zygarde 就會加入傳說模式，原本的也不會失去。`,
      meltan: (n: number) => `*異色：*每 ${n} 個 *Mystery Box* 就有 1 個裝著異色 Meltan（異色 Melmetal 也一起）。得到 Meltan 之後，礦坑挖掘裡還會繼續出現盒子，直到異色出現為止。`,
      diancie: (n: number) => `*異色：*每 ${n} 顆 *Pink Diamond* 就有 1 顆帶來異色 Diancie。得到 Diancie 之後，礦坑挖掘裡還會繼續出現鑽石，直到異色出現為止。`,
      kubfu: (n: number) => `*異色：*Kubfu 加入後，*道館之塔*的最後一層（逃跑的目標）會繼續開放：每次在那裡獲勝，有 ${n} 分之 1 的機會得到異色 Kubfu，原本的也不會失去。`,
      solgaleo: (n: number) => `*異色：*得到 Solgaleo 之後，Cosmog 還會繼續到來：再次變成 Solgaleo 的，每 ${n} 隻有 1 隻是異色。原本的留在你身邊。`,
      lunala: (n: number) => `*異色：*得到 Lunala 之後，Cosmog 還會繼續到來：再次變成 Lunala 的，每 ${n} 隻有 1 隻是異色。原本的留在你身邊。`,
      keldeo: (_n: number) => `*異色：*集齊三把*正義之劍*的異色後，異色 Keldeo 會以禮物的形式到來。`,
      manaphy: (n: number) => `*異色：*擁有 Manaphy 後，在狩獵地帶的冰封海灣每捕捉一隻 *Phione*，就有 ${n} 分之 1 的機會帶來異色 Manaphy，原本的也不會失去。`,
      cobalion: swordZh,
      terrakion: swordZh,
      virizion: swordZh,
      regieleki: ruinsZh,
      regidrago: ruinsZh,
      row: (name: string) => `異色 ${name}`,
    },
  },
}

export const LEGEND_PATHS_WORDS = { pt, en, es, fr, zh } as const satisfies Record<'pt' | 'en' | 'es' | 'fr' | 'zh', PathWords>
