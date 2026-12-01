import type { GuideFacts } from '../game/arenaGuide'
import type { GUIDE_COMMON } from '../game/arenaGuide'

/**
 * Como jogar a Arena (`ui/arenaGuide.ts`), a table per language (`pt` is the
 * reference). Every number comes from the Arena's rules (`GuideFacts` for the
 * format on show, `GUIDE_COMMON` for the rest): never write one by hand here.
 * Pokémon and item names stay in English.
 */

type Common = typeof GUIDE_COMMON

/** A page's lines, from the format on show and the shared numbers. */
type Lines = (f: GuideFacts, c: Common) => readonly string[]

type Words = {
  title: string
  /** The way in from the Arena screen's Como jogar strip and the hub's Regras. */
  open: string
  /** Over the first page when it opens by itself before the first match. */
  first: string
  skip: string
  close: string
  prev: string
  next: string
  /** The last page's button: opened by hand, and before the first match. */
  done: string
  play: string
  /** The format switch: its label (each format's name is `versus.formats`). */
  format: string
  hintKeys: string
  hintTouch: string
  pages: {
    goal: { title: string; lines: Lines }
    score: { title: string; lines: Lines }
    goals: { title: (f: GuideFacts) => string; lines: Lines; lane: string; base: string }
    objectives: { title: string; lines: Lines }
    stretch: { title: string; lines: Lines }
    roles: { title: string; lines: Lines }
    controls: { title: string; lines: Lines; basic: string; auto: string; button: string; move1: string; move2: string; unite: string; at: (level: number) => string }
    items: { title: string; lines: Lines; types: (n: number) => string; tap: string }
    formats: {
      title: string
      lines: Lines
      rows: { size: string; maps: string; length: string; goals: string; points: string; drednaw: string; stretch: string; evolve: string; xp: string; ranked: string }
      goals: (f: GuideFacts) => string
      points: (f: GuideFacts) => string
      evolve: (f: GuideFacts) => string
      yes: string
      no: string
    }
  }
}

export const ARENA_GUIDE_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    title: 'Como jogar a Arena',
    open: 'Ver o guia',
    first: 'Primeira partida? Veja como funciona em 1 minuto, ou pule.',
    skip: 'Pular',
    close: 'Fechar',
    prev: 'Voltar',
    next: 'Próximo',
    done: 'Entendi!',
    play: 'Jogar!',
    format: 'Formato',
    hintKeys: '← → páginas · ↑ ↓ formato · ESC fechar',
    hintTouch: 'Deslize ou toque em Próximo',
    pages: {
      goal: {
        title: 'Objetivo: Energia e gols',
        lines: (f, c) => [
          'Derrote Pokémon selvagens nos acampamentos: eles soltam orbes de Energia.',
          `Cada Pokémon carrega até ${c.energyCap} de Energia. Nocauteado, larga ${c.dropPct}% no chão.`,
          `Leve a Energia a um gol rival e marque. Quem tiver mais pontos no fim dos ${f.length} vence.`,
        ],
      },
      score: {
        title: 'Como marcar',
        lines: (_f, c) => [
          'Fique dentro de um gol rival até a barra encher: quanto mais Energia, mais demora.',
          `Cada aliado no mesmo gol acelera a marcação em ${c.allyPct}%.`,
          'Um golpe rival interrompe quem está marcando.',
          `No gol do seu time você se cura (${c.healPct}% do HP por segundo) e corre ${c.pacePct}% mais rápido.`,
        ],
      },
      goals: {
        title: (f) => `Os ${f.lanes + (f.basePoints === null ? 0 : 1)} gols de cada time`,
        lines: (f) =>
          f.basePoints === null
            ? [`Dois gols de rota, norte e sul, de ${f.lanePoints} pontos cada.`, 'No 3v3 não há gol da base: a partida é curta.', 'Cada gol aguenta os seus pontos e quebra quando enche. Defenda os seus!']
            : [
                `Dois gols de rota, norte e sul, de ${f.lanePoints} pontos cada.`,
                `O gol da base (${f.basePoints} pontos) só abre depois que cai um gol de rota do mesmo time.`,
                'Cada gol aguenta os seus pontos e quebra quando enche. Defenda os seus!',
              ],
        lane: 'Rota',
        base: 'Base',
      },
      objectives: {
        title: 'Drednaw e Zapdos',
        lines: (f, c) => [
          `Drednaw chega ao centro com ${f.drednawAt} de partida. Quem o derrota ganha um escudo de ${c.shieldPct}% do HP e ${c.drednawEnergy} de Energia para cada um.`,
          `Zapdos chega na reta final. Quem o derrota ganha ${c.zapdosEnergy} de Energia para cada um e marca na hora por ${c.blessing} s.`,
        ],
      },
      stretch: {
        title: 'Reta final: pontos em dobro',
        lines: (f) => [`Nos últimos ${f.stretch} da partida, cada ponto marcado vale em dobro.`, 'O Drednaw sai e o Zapdos chega ao centro.', 'Uma virada é sempre possível: guarde Energia e ataque junto com o time.'],
      },
      roles: {
        title: 'Funções',
        lines: () => ['Cada Pokémon tem uma função, que muda o dano, a resistência e a velocidade. Os 27 iniciais estão liberados para todos.'],
      },
      controls: {
        title: 'Controles',
        lines: (f, c) => [
          'O ataque básico sai sozinho, no alvo travado ou no rival que a sua prioridade escolher.',
          `Golpe 1 desde o começo, Golpe 2 no nível ${c.secondMove}: você lança e mira. O Unite é o especial do seu tipo, com recarga.`,
          `Evolui nos níveis ${f.evolveAt[0]} e ${f.evolveAt[1]}: cada evolução troca um golpe por um da nova forma.`,
        ],
        basic: 'Básico',
        auto: 'AUTO',
        button: 'BOTÃO',
        move1: 'Golpe 1',
        move2: 'Golpe 2',
        unite: 'Unite',
        at: (level) => `Nv ${level}`,
      },
      items: {
        title: 'Itens',
        lines: (_f, c) => [
          'Nada vem do seu save: sem Poké Mart, Bolsa, MTs nem itens. Todos começam iguais.',
          `A cada nível, uma carta: melhorar um golpe ou ganhar um item segurado (até ${c.maxItems}).`,
          'Itens de tipo, como Charcoal, só aparecem para quem tem golpes daquele tipo.',
        ],
        types: (n) => `+${n} itens de tipo`,
        tap: 'Toque num item para ver o que faz.',
      },
      formats: {
        title: '4v4 Padrão × 3v3 Rápida',
        lines: () => ['As regras são as mesmas; mudam o tamanho dos times, o tempo e estes números.'],
        rows: { size: 'Times', maps: 'Mapas', length: 'Duração', goals: 'Gols por time', points: 'Pontos por gol', drednaw: 'Drednaw', stretch: 'Pontos em dobro', evolve: 'Evolui no nível', xp: 'EXP', ranked: 'Ranqueada' },
        goals: (f) => (f.basePoints === null ? `${f.lanes} de rota` : `${f.lanes} de rota + base`),
        points: (f) => (f.basePoints === null ? `${f.lanePoints}` : `${f.lanePoints} · base ${f.basePoints}`),
        evolve: (f) => `${f.evolveAt[0]} e ${f.evolveAt[1]}`,
        yes: 'Sim',
        no: 'Não',
      },
    },
  },
  en: {
    title: 'How to play the Arena',
    open: 'Read the guide',
    first: 'First match? See how it works in 1 minute, or skip.',
    skip: 'Skip',
    close: 'Close',
    prev: 'Back',
    next: 'Next',
    done: 'Got it!',
    play: 'Play!',
    format: 'Format',
    hintKeys: '← → pages · ↑ ↓ format · ESC close',
    hintTouch: 'Swipe or tap Next',
    pages: {
      goal: {
        title: 'Goal: Energy and scoring',
        lines: (f, c) => [
          'Defeat wild Pokémon in the camps: they drop Energy orbs.',
          `Each Pokémon carries up to ${c.energyCap} Energy. Knocked out, it drops ${c.dropPct}% on the ground.`,
          `Take the Energy to a rival goal and score. The team with more points after ${f.length} wins.`,
        ],
      },
      score: {
        title: 'How to score',
        lines: (_f, c) => [
          'Stand inside a rival goal until the bar fills: the more Energy, the longer it takes.',
          `Each ally in the same goal speeds scoring up by ${c.allyPct}%.`,
          'A rival hit interrupts whoever is scoring.',
          `In your team's goal you heal (${c.healPct}% of HP per second) and run ${c.pacePct}% faster.`,
        ],
      },
      goals: {
        title: (f) => `Each team's ${f.lanes + (f.basePoints === null ? 0 : 1)} goals`,
        lines: (f) =>
          f.basePoints === null
            ? [`Two lane goals, north and south, worth ${f.lanePoints} points each.`, 'The 3v3 has no base goal: the match is short.', 'Each goal holds its points and breaks once full. Defend yours!']
            : [
                `Two lane goals, north and south, worth ${f.lanePoints} points each.`,
                `The base goal (${f.basePoints} points) only opens once a lane goal of the same team falls.`,
                'Each goal holds its points and breaks once full. Defend yours!',
              ],
        lane: 'Lane',
        base: 'Base',
      },
      objectives: {
        title: 'Drednaw and Zapdos',
        lines: (f, c) => [
          `Drednaw comes to the center ${f.drednawAt} into the match. Whoever defeats it gets a shield of ${c.shieldPct}% of HP and ${c.drednawEnergy} Energy each.`,
          `Zapdos comes in the final stretch. Whoever defeats it gets ${c.zapdosEnergy} Energy each and scores instantly for ${c.blessing} s.`,
        ],
      },
      stretch: {
        title: 'Final stretch: double points',
        lines: (f) => [`In the last ${f.stretch} of the match, every point scored counts double.`, 'Drednaw leaves and Zapdos comes to the center.', 'A comeback is always possible: save Energy and push with your team.'],
      },
      roles: {
        title: 'Roles',
        lines: () => ['Every Pokémon has a role, which changes its damage, toughness and speed. All 27 starters are free for everyone.'],
      },
      controls: {
        title: 'Controls',
        lines: (f, c) => [
          'The basic attack fires on its own, at the locked target or the rival your priority picks.',
          `Move 1 from the start, Move 2 at level ${c.secondMove}: you cast and aim them. The Unite Move is your type's special, with a cooldown.`,
          `Evolves at levels ${f.evolveAt[0]} and ${f.evolveAt[1]}: each evolution swaps a move for one of the new form's.`,
        ],
        basic: 'Basic',
        auto: 'AUTO',
        button: 'BUTTON',
        move1: 'Move 1',
        move2: 'Move 2',
        unite: 'Unite',
        at: (level) => `Lv ${level}`,
      },
      items: {
        title: 'Items',
        lines: (_f, c) => [
          'Nothing comes from your save: no Poké Mart, Bag, TMs or items. Everyone starts equal.',
          `Each level brings a card: upgrade a move or take a held item (up to ${c.maxItems}).`,
          'Type items, like Charcoal, only show up for Pokémon with moves of that type.',
        ],
        types: (n) => `+${n} type items`,
        tap: 'Tap an item to see what it does.',
      },
      formats: {
        title: '4v4 Standard × 3v3 Quick',
        lines: () => ['The rules are the same; the team size, the clock and these numbers change.'],
        rows: { size: 'Teams', maps: 'Maps', length: 'Length', goals: 'Goals per team', points: 'Points per goal', drednaw: 'Drednaw', stretch: 'Double points', evolve: 'Evolves at level', xp: 'EXP', ranked: 'Ranked' },
        goals: (f) => (f.basePoints === null ? `${f.lanes} lane` : `${f.lanes} lane + base`),
        points: (f) => (f.basePoints === null ? `${f.lanePoints}` : `${f.lanePoints} · base ${f.basePoints}`),
        evolve: (f) => `${f.evolveAt[0]} and ${f.evolveAt[1]}`,
        yes: 'Yes',
        no: 'No',
      },
    },
  },
  es: {
    title: 'Cómo jugar la Arena',
    open: 'Ver la guía',
    first: '¿Primera partida? Mira cómo funciona en 1 minuto, o sáltalo.',
    skip: 'Saltar',
    close: 'Cerrar',
    prev: 'Atrás',
    next: 'Siguiente',
    done: '¡Entendido!',
    play: '¡Jugar!',
    format: 'Formato',
    hintKeys: '← → páginas · ↑ ↓ formato · ESC cerrar',
    hintTouch: 'Desliza o toca Siguiente',
    pages: {
      goal: {
        title: 'Objetivo: Energía y porterías',
        lines: (f, c) => [
          'Derrota Pokémon salvajes en los campamentos: sueltan orbes de Energía.',
          `Cada Pokémon carga hasta ${c.energyCap} de Energía. Si cae, suelta el ${c.dropPct}% en el suelo.`,
          `Lleva la Energía a una portería rival y anota. Gana el equipo con más puntos al final de los ${f.length}.`,
        ],
      },
      score: {
        title: 'Cómo anotar',
        lines: (_f, c) => [
          'Quédate dentro de una portería rival hasta que se llene la barra: cuanta más Energía, más tarda.',
          `Cada aliado en la misma portería acelera la anotación un ${c.allyPct}%.`,
          'Un golpe rival interrumpe a quien está anotando.',
          `En la portería de tu equipo te curas (${c.healPct}% del HP por segundo) y corres un ${c.pacePct}% más rápido.`,
        ],
      },
      goals: {
        title: (f) => `Las ${f.lanes + (f.basePoints === null ? 0 : 1)} porterías de cada equipo`,
        lines: (f) =>
          f.basePoints === null
            ? [`Dos porterías de carril, norte y sur, de ${f.lanePoints} puntos cada una.`, 'El 3v3 no tiene portería de la base: la partida es corta.', 'Cada portería aguanta sus puntos y se rompe al llenarse. ¡Defiende las tuyas!']
            : [
                `Dos porterías de carril, norte y sur, de ${f.lanePoints} puntos cada una.`,
                `La portería de la base (${f.basePoints} puntos) solo se abre cuando cae una portería de carril del mismo equipo.`,
                'Cada portería aguanta sus puntos y se rompe al llenarse. ¡Defiende las tuyas!',
              ],
        lane: 'Carril',
        base: 'Base',
      },
      objectives: {
        title: 'Drednaw y Zapdos',
        lines: (f, c) => [
          `Drednaw llega al centro a los ${f.drednawAt} de partida. Quien lo derrota gana un escudo del ${c.shieldPct}% del HP y ${c.drednawEnergy} de Energía cada uno.`,
          `Zapdos llega en la recta final. Quien lo derrota gana ${c.zapdosEnergy} de Energía cada uno y anota al instante durante ${c.blessing} s.`,
        ],
      },
      stretch: {
        title: 'Recta final: puntos dobles',
        lines: (f) => [`En los últimos ${f.stretch} de la partida, cada punto anotado vale doble.`, 'Drednaw se va y Zapdos llega al centro.', 'Siempre se puede remontar: guarda Energía y ataca con tu equipo.'],
      },
      roles: {
        title: 'Roles',
        lines: () => ['Cada Pokémon tiene un rol, que cambia su daño, su resistencia y su velocidad. Los 27 iniciales están libres para todos.'],
      },
      controls: {
        title: 'Controles',
        lines: (f, c) => [
          'El ataque básico sale solo, al objetivo fijado o al rival que elija tu prioridad.',
          `Golpe 1 desde el inicio, Golpe 2 al nivel ${c.secondMove}: tú los lanzas y apuntas. El Unite es el especial de tu tipo, con recarga.`,
          `Evoluciona en los niveles ${f.evolveAt[0]} y ${f.evolveAt[1]}: cada evolución cambia un golpe por uno de la nueva forma.`,
        ],
        basic: 'Básico',
        auto: 'AUTO',
        button: 'BOTÓN',
        move1: 'Golpe 1',
        move2: 'Golpe 2',
        unite: 'Unite',
        at: (level) => `Nv ${level}`,
      },
      items: {
        title: 'Objetos',
        lines: (_f, c) => [
          'Nada viene de tu partida guardada: sin Poké Mart, Mochila, MTs ni objetos. Todos empiezan iguales.',
          `Cada nivel trae una carta: mejorar un golpe o tomar un objeto equipado (hasta ${c.maxItems}).`,
          'Los objetos de tipo, como Charcoal, solo salen para quien tiene golpes de ese tipo.',
        ],
        types: (n) => `+${n} objetos de tipo`,
        tap: 'Toca un objeto para ver qué hace.',
      },
      formats: {
        title: '4v4 Estándar × 3v3 Rápida',
        lines: () => ['Las reglas son las mismas; cambian el tamaño de los equipos, el tiempo y estos números.'],
        rows: { size: 'Equipos', maps: 'Mapas', length: 'Duración', goals: 'Porterías por equipo', points: 'Puntos por portería', drednaw: 'Drednaw', stretch: 'Puntos dobles', evolve: 'Evoluciona al nivel', xp: 'EXP', ranked: 'Clasificatoria' },
        goals: (f) => (f.basePoints === null ? `${f.lanes} de carril` : `${f.lanes} de carril + base`),
        points: (f) => (f.basePoints === null ? `${f.lanePoints}` : `${f.lanePoints} · base ${f.basePoints}`),
        evolve: (f) => `${f.evolveAt[0]} y ${f.evolveAt[1]}`,
        yes: 'Sí',
        no: 'No',
      },
    },
  },
  fr: {
    title: 'Comment jouer à l’Arène',
    open: 'Voir le guide',
    first: 'Premier match ? Découvrez comment ça marche en 1 minute, ou passez.',
    skip: 'Passer',
    close: 'Fermer',
    prev: 'Retour',
    next: 'Suivant',
    done: 'Compris !',
    play: 'Jouer !',
    format: 'Format',
    hintKeys: '← → pages · ↑ ↓ format · ÉCHAP fermer',
    hintTouch: 'Glissez ou touchez Suivant',
    pages: {
      goal: {
        title: 'Objectif : Énergie et buts',
        lines: (f, c) => [
          'Battez les Pokémon sauvages des camps : ils lâchent des orbes d’Énergie.',
          `Chaque Pokémon porte jusqu’à ${c.energyCap} d’Énergie. K.O., il en lâche ${c.dropPct} % au sol.`,
          `Apportez l’Énergie dans un but adverse et marque. L’équipe qui a le plus de points au bout de ${f.length} gagne.`,
        ],
      },
      score: {
        title: 'Comment marquer',
        lines: (_f, c) => [
          'Restez dans un but adverse jusqu’à ce que la barre se remplisse : plus d’Énergie, plus d’attente.',
          `Chaque allié dans le même but accélère la marque de ${c.allyPct} %.`,
          'Un coup adverse interrompt celui qui marque.',
          `Dans le but de votre équipe, vous vous soignez (${c.healPct} % des PV par seconde) et courez ${c.pacePct} % plus vite.`,
        ],
      },
      goals: {
        title: (f) => `Les ${f.lanes + (f.basePoints === null ? 0 : 1)} buts de chaque équipe`,
        lines: (f) =>
          f.basePoints === null
            ? [`Deux buts de couloir, nord et sud, de ${f.lanePoints} points chacun.`, 'Le 3v3 n’a pas de but de base : le match est court.', 'Chaque but encaisse ses points et se brise une fois plein. Défendez les vôtres !']
            : [
                `Deux buts de couloir, nord et sud, de ${f.lanePoints} points chacun.`,
                `Le but de la base (${f.basePoints} points) n’ouvre qu’après la chute d’un but de couloir de la même équipe.`,
                'Chaque but encaisse ses points et se brise une fois plein. Défendez les vôtres !',
              ],
        lane: 'Couloir',
        base: 'Base',
      },
      objectives: {
        title: 'Drednaw et Zapdos',
        lines: (f, c) => [
          `Drednaw arrive au centre à ${f.drednawAt} de match. Qui le bat gagne un bouclier de ${c.shieldPct} % des PV et ${c.drednawEnergy} d’Énergie chacun.`,
          `Zapdos arrive dans la dernière ligne droite. Qui le bat gagne ${c.zapdosEnergy} d’Énergie chacun et marque aussitôt pendant ${c.blessing} s.`,
        ],
      },
      stretch: {
        title: 'Dernière ligne droite : points doublés',
        lines: (f) => [`Quand il reste ${f.stretch} au chrono, chaque point marqué compte double jusqu’à la fin.`, 'Drednaw s’en va et Zapdos arrive au centre.', 'Un retournement est toujours possible : gardez de l’Énergie et attaquez avec votre équipe.'],
      },
      roles: {
        title: 'Rôles',
        lines: () => ['Chaque Pokémon a un rôle, qui change ses dégâts, sa résistance et sa vitesse. Les 27 starters sont libres pour tous.'],
      },
      controls: {
        title: 'Commandes',
        lines: (f, c) => [
          'L’attaque de base part toute seule, sur la cible verrouillée ou l’adversaire que votre priorité choisit.',
          `Capacité 1 dès le début, Capacité 2 au niveau ${c.secondMove} : vous les lancez et visez. L’Unite est l’attaque spéciale de votre type, avec un temps de recharge.`,
          `Évolue aux niveaux ${f.evolveAt[0]} et ${f.evolveAt[1]} : chaque évolution remplace une capacité par une de la nouvelle forme.`,
        ],
        basic: 'Base',
        auto: 'AUTO',
        button: 'BOUTON',
        move1: 'Capacité 1',
        move2: 'Capacité 2',
        unite: 'Unite',
        at: (level) => `N. ${level}`,
      },
      items: {
        title: 'Objets',
        lines: (_f, c) => [
          'Rien ne vient de votre sauvegarde : ni Poké Mart, ni Sac, ni CT, ni objets. Tout le monde part à égalité.',
          `Chaque niveau apporte une carte : améliorer une capacité ou prendre un objet tenu (jusqu’à ${c.maxItems}).`,
          'Les objets de type, comme Charcoal, n’apparaissent que pour les Pokémon qui ont des capacités de ce type.',
        ],
        types: (n) => `+${n} objets de type`,
        tap: 'Touchez un objet pour voir ce qu’il fait.',
      },
      formats: {
        title: '4v4 Standard × 3v3 Rapide',
        lines: () => ['Les règles sont les mêmes ; la taille des équipes, la durée et ces chiffres changent.'],
        rows: { size: 'Équipes', maps: 'Cartes', length: 'Durée', goals: 'Buts par équipe', points: 'Points par but', drednaw: 'Drednaw', stretch: 'Points doublés', evolve: 'Évolue au niveau', xp: 'EXP', ranked: 'Classée' },
        goals: (f) => (f.basePoints === null ? `${f.lanes} de couloir` : `${f.lanes} de couloir + base`),
        points: (f) => (f.basePoints === null ? `${f.lanePoints}` : `${f.lanePoints} · base ${f.basePoints}`),
        evolve: (f) => `${f.evolveAt[0]} et ${f.evolveAt[1]}`,
        yes: 'Oui',
        no: 'Non',
      },
    },
  },
  zh: {
    title: '競技場玩法',
    open: '看說明',
    first: '第一場比賽？花 1 分鐘看看怎麼玩，也可以跳過。',
    skip: '跳過',
    close: '關閉',
    prev: '上一頁',
    next: '下一頁',
    done: '了解！',
    play: '開打！',
    format: '模式',
    hintKeys: '← → 換頁 · ↑ ↓ 模式 · ESC 關閉',
    hintTouch: '滑動或點「下一頁」',
    pages: {
      goal: {
        title: '目標：能量與得分',
        lines: (f, c) => [
          '打倒營地裡的野生寶可夢：牠們會掉出能量球。',
          `每隻寶可夢最多攜帶 ${c.energyCap} 點能量。被打倒時會掉落 ${c.dropPct}% 在地上。`,
          `把能量帶進對手的得分區得分。${f.length} 結束時分數較高的隊伍獲勝。`,
        ],
      },
      score: {
        title: '怎麼得分',
        lines: (_f, c) => [
          '站在對手的得分區裡直到進度條填滿：能量越多，等得越久。',
          `同一得分區裡每多一位隊友，得分速度加快 ${c.allyPct}%。`,
          '被對手打中就會中斷得分。',
          `在自己隊伍的得分區裡會回復 HP（每秒 ${c.healPct}%），移動速度快 ${c.pacePct}%。`,
        ],
      },
      goals: {
        title: (f) => `每隊的 ${f.lanes + (f.basePoints === null ? 0 : 1)} 個得分區`,
        lines: (f) =>
          f.basePoints === null
            ? [`北路和南路各一個路線得分區，每個 ${f.lanePoints} 分。`, '3v3 沒有基地得分區：比賽很短。', '每個得分區只能承受固定的分數，滿了就會毀壞。守住自己的得分區！']
            : [
                `北路和南路各一個路線得分區，每個 ${f.lanePoints} 分。`,
                `基地得分區（${f.basePoints} 分）要等同隊的一個路線得分區毀壞後才會開放。`,
                '每個得分區只能承受固定的分數，滿了就會毀壞。守住自己的得分區！',
              ],
        lane: '路線',
        base: '基地',
      },
      objectives: {
        title: 'Drednaw 和 Zapdos',
        lines: (f, c) => [
          `Drednaw 在比賽進行到 ${f.drednawAt} 時來到中央。打倒牠的隊伍每人獲得 ${c.shieldPct}% HP 的護盾和 ${c.drednawEnergy} 點能量。`,
          `Zapdos 在最終衝刺時登場。打倒牠的隊伍每人獲得 ${c.zapdosEnergy} 點能量，並在 ${c.blessing} 秒內立刻得分。`,
        ],
      },
      stretch: {
        title: '最終衝刺：分數加倍',
        lines: (f) => [`比賽的最後 ${f.stretch}，每次得分都算兩倍。`, 'Drednaw 離開，Zapdos 來到中央。', '永遠有機會逆轉：存好能量，和隊友一起進攻。'],
      },
      roles: {
        title: '定位',
        lines: () => ['每隻寶可夢都有定位，會改變傷害、耐久和速度。27 隻御三家所有人都能用。'],
      },
      controls: {
        title: '操作',
        lines: (f, c) => [
          '普通攻擊會自動發出，打向鎖定的目標或你的優先設定選出的對手。',
          `招式 1 一開始就有，招式 2 在等級 ${c.secondMove} 學會：由你施放和瞄準。Unite 招式是你屬性的必殺技，有冷卻時間。`,
          `在等級 ${f.evolveAt[0]} 和 ${f.evolveAt[1]} 進化：每次進化會把一個招式換成新型態的招式。`,
        ],
        basic: '普攻',
        auto: '自動',
        button: '按鈕',
        move1: '招式 1',
        move2: '招式 2',
        unite: 'Unite',
        at: (level) => `Lv ${level}`,
      },
      items: {
        title: '道具',
        lines: (_f, c) => [
          '存檔裡的東西都帶不進來：沒有友好商店、背包、招式學習器或道具。大家起點相同。',
          `每次升級選一張卡：強化招式，或拿一個攜帶道具（最多 ${c.maxItems} 個）。`,
          '屬性道具（例如 Charcoal）只會出現在有該屬性招式的寶可夢身上。',
        ],
        types: (n) => `另有 ${n} 個屬性道具`,
        tap: '點道具看看它的效果。',
      },
      formats: {
        title: '4v4 標準 × 3v3 快速',
        lines: () => ['規則相同；隊伍人數、時間和下面這些數字不同。'],
        rows: { size: '隊伍', maps: '地圖', length: '時間', goals: '每隊得分區', points: '每個得分區的分數', drednaw: 'Drednaw', stretch: '分數加倍', evolve: '進化等級', xp: '經驗值', ranked: '排位賽' },
        goals: (f) => (f.basePoints === null ? `${f.lanes} 個路線` : `${f.lanes} 個路線 + 基地`),
        points: (f) => (f.basePoints === null ? `${f.lanePoints}` : `${f.lanePoints} · 基地 ${f.basePoints}`),
        evolve: (f) => `${f.evolveAt[0]} 和 ${f.evolveAt[1]}`,
        yes: '是',
        no: '否',
      },
    },
  },
}
