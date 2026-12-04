/**
 * The words of Kyurem, Natal's event legend, that live in the language
 * tables (`pt.ts` and its twins spread each part where it belongs): its
 * legendary move, its blurb on the partner select and the lines of its rift,
 * the Ice Cathedral (`data/domains/kyurem.ts`). A table per language (`pt` is
 * the reference). What only the shell says of it (its event badge and card)
 * is `natal/kyurem.ts`'s. Pokémon and move names stay in English.
 *
 * Nothing here shows before the event's second week: the rift only comes in
 * a Christmas run from then on, and `legendShown` keeps Kyurem off every list.
 */

type Fork = { readonly fork: readonly [{ readonly name: string; readonly desc: string }, { readonly name: string; readonly desc: string }] }
type MoveText = { readonly description: string; readonly upgrades: readonly [string, string, Fork, string] }
type Words = {
  readonly moves: { readonly iceBurn: MoveText }
  readonly blurbs: { readonly kyurem: string }
  readonly domain: {
    readonly place: string
    readonly epithet: string
    readonly omen: string
    readonly crossing: string
    readonly phases: readonly [string, string]
    readonly cues: { readonly pillar: string; readonly crack: string; readonly wallsBreak: string; readonly thaw: string }
  }
}

const pt: Words = {
  moves: {
    iceBurn: {
      description: 'Kyurem junta o frio por um instante e sopra um cone de fogo gelado na maior multidão: queima o que atravessa (30% a mais em quem já está lento ou congelado) e deixa o chão ardendo de frio por 3 s.',
      upgrades: [
        '+16 de dano',
        '+15% de área',
        { fork: [{ name: 'Geada eterna', desc: 'O chão arde por +2 s' }, { name: 'Sopro duplo', desc: 'Um segundo sopro em leque; -8 de dano' }] },
        'Recarga 0.5s mais rápida e +16 de dano',
      ],
    },
  },
  blurbs: { kyurem: 'O frio antigo. Sopra um gelo que queima e deixa o chão ardendo.' },
  domain: {
    place: 'Catedral de Gelo',
    epithet: 'O Frio Antigo',
    omen: 'O céu escurece e uma nevasca toma conta de tudo…',
    crossing: 'A névoa congelante avança! Cuidado com o gelo liso e com as estalactites!',
    phases: ['As *paredes de gelo* se fecham! Quebre os *pilares* para abrir espaço.', 'A *nevasca* engole a catedral! Os avisos dos golpes continuam aparecendo: fique de olho neles.'],
    cues: {
      pillar: 'Um pilar se partiu! As paredes recuam.',
      crack: 'O *Freeze Shock* rachou o chão!',
      wallsBreak: 'As paredes de gelo se estilhaçam!',
      thaw: 'A nevasca cede… e a *aurora* acende o céu.',
    },
  },
}

const en: Words = {
  moves: {
    iceBurn: {
      description: 'Kyurem gathers the cold for a beat and breathes a cone of freezing fire at the thickest crowd: it burns what it crosses (30% more on foes already slowed or frozen) and leaves the ground burning cold for 3 s.',
      upgrades: [
        '+16 damage',
        '+15% area',
        { fork: [{ name: 'Lasting frost', desc: 'The ground burns for +2 s' }, { name: 'Twin breath', desc: 'A second breath fans out; -8 damage' }] },
        'Cooldown 0.5s faster and +16 damage',
      ],
    },
  },
  blurbs: { kyurem: 'The old cold. Breathes an ice that burns and leaves the ground ablaze.' },
  domain: {
    place: 'Ice Cathedral',
    epithet: 'The Old Cold',
    omen: 'The sky goes dark and a blizzard takes over…',
    crossing: 'The freezing mist is coming! Watch the slick ice and the stalactites!',
    phases: ['The *ice walls* are closing in! Break the *pillars* to make room.', 'The *blizzard* swallows the cathedral! Every attack still shows its warning: keep your eyes on them.'],
    cues: {
      pillar: 'A pillar broke! The walls fall back.',
      crack: '*Freeze Shock* cracked the floor!',
      wallsBreak: 'The ice walls shatter!',
      thaw: 'The blizzard gives way… and the *aurora* lights the sky.',
    },
  },
}

const es: Words = {
  moves: {
    iceBurn: {
      description: 'Kyurem reúne el frío un instante y sopla un cono de fuego helado sobre la mayor multitud: quema lo que atraviesa (30% más a quien ya está lento o congelado) y deja el suelo ardiendo de frío durante 3 s.',
      upgrades: [
        '+16 de daño',
        '+15% de área',
        { fork: [{ name: 'Escarcha eterna', desc: 'El suelo arde +2 s' }, { name: 'Soplo doble', desc: 'Un segundo soplo en abanico; -8 de daño' }] },
        'Recarga 0.5s más rápida y +16 de daño',
      ],
    },
  },
  blurbs: { kyurem: 'El frío antiguo. Sopla un hielo que quema y deja el suelo ardiendo.' },
  domain: {
    place: 'Catedral de Hielo',
    epithet: 'El Frío Antiguo',
    omen: 'El cielo se oscurece y una ventisca lo cubre todo…',
    crossing: '¡La niebla helada avanza! ¡Cuidado con el hielo resbaladizo y las estalactitas!',
    phases: ['¡Las *paredes de hielo* se cierran! Rompe los *pilares* para abrir espacio.', '¡La *ventisca* se traga la catedral! Los avisos de los ataques siguen a la vista: no los pierdas.'],
    cues: {
      pillar: '¡Un pilar se rompió! Las paredes retroceden.',
      crack: '¡*Freeze Shock* agrietó el suelo!',
      wallsBreak: '¡Las paredes de hielo estallan!',
      thaw: 'La ventisca cede… y la *aurora* enciende el cielo.',
    },
  },
}

const fr: Words = {
  moves: {
    iceBurn: {
      description: 'Kyurem rassemble le froid un instant puis souffle un cône de feu glacé sur la plus grande foule : il brûle ce qu’il traverse (30% de plus sur les ennemis déjà ralentis ou gelés) et laisse le sol brûler de froid pendant 3 s.',
      upgrades: [
        '+16 de dégâts',
        '+15% de zone',
        { fork: [{ name: 'Givre éternel', desc: 'Le sol brûle +2 s' }, { name: 'Double souffle', desc: 'Un second souffle en éventail ; -8 de dégâts' }] },
        'Recharge 0.5s plus rapide et +16 de dégâts',
      ],
    },
  },
  blurbs: { kyurem: 'Le froid ancien. Souffle une glace qui brûle et laisse le sol en flammes.' },
  domain: {
    place: 'Cathédrale de Glace',
    epithet: 'Le Froid Ancien',
    omen: 'Le ciel s’assombrit et un blizzard recouvre tout…',
    crossing: 'La brume glaciale avance ! Attention à la glace glissante et aux stalactites !',
    phases: ['Les *murs de glace* se referment ! Brise les *piliers* pour faire de la place.', 'Le *blizzard* engloutit la cathédrale ! Les alertes des attaques restent visibles : garde-les à l’œil.'],
    cues: {
      pillar: 'Un pilier s’est brisé ! Les murs reculent.',
      crack: '*Freeze Shock* a fissuré le sol !',
      wallsBreak: 'Les murs de glace volent en éclats !',
      thaw: 'Le blizzard cède… et l’*aurore* illumine le ciel.',
    },
  },
}

const zh: Words = {
  moves: {
    iceBurn: {
      description: 'Kyurem 先凝聚寒氣，再朝最密集的敵群噴出錐形的冰凍火焰：灼燒沿途的敵人（對已被減速或冰凍的敵人多 30%），並讓地面冰冷地燃燒 3 秒。',
      upgrades: [
        '傷害 +16',
        '範圍 +15%',
        { fork: [{ name: '永恆霜凍', desc: '地面多燃燒 2 秒' }, { name: '雙重吐息', desc: '扇形噴出第二道吐息；傷害 -8' }] },
        '冷卻快 0.5 秒，傷害 +16',
      ],
    },
  },
  blurbs: { kyurem: '遠古的嚴寒。噴出會灼燒的冰，讓地面燃燒。' },
  domain: {
    place: '冰之大教堂',
    epithet: '遠古嚴寒',
    omen: '天色暗了下來，暴風雪籠罩一切……',
    crossing: '冰凍的霧氣逼近了！小心滑溜的冰面和墜落的冰柱！',
    phases: ['*冰牆*正在合攏！打碎*冰柱*爭取空間。', '*暴風雪*吞沒了大教堂！攻擊的預警依然看得見：盯緊它們。'],
    cues: {
      pillar: '一根冰柱碎了！冰牆後退了。',
      crack: '*Freeze Shock* 震裂了地面！',
      wallsBreak: '冰牆粉碎了！',
      thaw: '暴風雪平息……*極光*照亮了天空。',
    },
  },
}

export const KYUREM_WORDS = { pt, en, es, fr, zh } as const
