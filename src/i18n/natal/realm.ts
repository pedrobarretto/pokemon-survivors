import { natalWords } from './words'

/**
 * Natal 2026 in the Poké Realm (`ui/realmNatal.ts`): the community tree's
 * spot on the plaza and its sheet. The Estampas', the Recados', the Hora do
 * Realm's and the furniture's words live where those tables do
 * (`i18n/realmStamps/`, `pt.ts` and its twins).
 */

/** The ornaments' names, by id (`ORNAMENTS` in `render/realmNatalTree.ts`), in hanging order. */
type Ornaments = Record<
  'redBall' | 'goldBell' | 'candyCane' | 'blueBall' | 'starSweet' | 'snowflake' | 'greenBall' | 'heart' | 'silverBell' | 'purpleBall' | 'goldStar' | 'berry' | 'mintCane' | 'iceFlake' | 'orangeBall' | 'tidalBell' | 'comet',
  string
>

const pt = {
  /** One of Natal's plushes (`XMAS_PLUSHES`), by its Pokémon's name. */
  plush: (name: string) => `Pelúcia de Natal: ${name}`,
  tree: {
    title: 'Árvore da comunidade',
    guard: 'Delibird',
    intro: 'Ela cresce com os presentes que todo mundo junta nas runs. Cada etapa da meta é uma etapa da árvore!',
    stage: (n: number, of: number) => `Etapa ${n} de ${of}`,
    /** What the tree is at each stage, 0 to 5. */
    stages: ['Um vaso esperando a muda.', 'A muda pegou!', 'Já é um pinheirinho.', 'A árvore gigante chegou!', 'Ganhou luzes e presentes!', 'A estrela está no topo!'],
    /** The community's presents against the next stage's mark, when the goal says them. */
    progress: (have: string, need: string) => `${have} de ${need} presentes`,
    full: 'Meta cumprida. Obrigado, treinadores!',
    /** Over the ornaments hung today: one, or two on some days (`both` joins their names). */
    today: (n: number): string => (n > 1 ? 'Enfeites de hoje' : 'Enfeite de hoje'),
    both: (a: string, b: string) => `${a} e ${b}`,
    hung: (n: number, of: number) => `Enfeites: ${n} de ${of}`,
    /** Until the last ornament is hung (the Festa de Natal's first day), and from then on. */
    daily: 'Todo dia a árvore ganha enfeites novos, até a Festa de Natal.',
    whole: 'A árvore está toda enfeitada para a Festa de Natal!',
    waiting: 'Os enfeites esperam a árvore crescer.',
    night: 'À noite, as luzes e a estrela acendem.',
    keys: 'ESC fecha',
    close: 'Fechar',
    ornaments: {
      redBall: 'Bola vermelha',
      goldBell: 'Sino dourado',
      candyCane: 'Bengala doce',
      blueBall: 'Bola azul',
      starSweet: 'Estrelinha',
      snowflake: 'Floco de neve',
      greenBall: 'Bola verde',
      heart: 'Coração',
      silverBell: 'Sino de prata',
      purpleBall: 'Bola roxa',
      goldStar: 'Estrela dourada',
      berry: 'Bola de Berry',
      mintCane: 'Bengala de menta',
      iceFlake: 'Cristal de gelo',
      orangeBall: 'Bola laranja',
      tidalBell: 'Sino do mar',
      comet: 'Cometa',
    } satisfies Ornaments,
  },
}

const en: typeof pt = {
  plush: (name) => `Christmas plush: ${name}`,
  tree: {
    title: 'Community tree',
    guard: 'Delibird',
    intro: 'It grows with the presents everyone gathers in their runs. Each stage of the goal is a stage of the tree!',
    stage: (n, of) => `Stage ${n} of ${of}`,
    stages: ['A pot waiting for its sapling.', 'The sapling took!', 'A little pine already.', 'The giant tree is here!', 'Lights and presents!', 'The star is on top!'],
    progress: (have, need) => `${have} of ${need} presents`,
    full: 'Goal reached. Thank you, trainers!',
    today: (n) => (n > 1 ? "Today's ornaments" : "Today's ornament"),
    both: (a, b) => `${a} and ${b}`,
    hung: (n, of) => `Ornaments: ${n} of ${of}`,
    daily: 'Every day the tree gets new ornaments, up to the Christmas Party.',
    whole: 'The tree is all decked out for the Christmas Party!',
    waiting: 'The ornaments are waiting for the tree to grow.',
    night: 'At night, the lights and the star light up.',
    keys: 'ESC closes',
    close: 'Close',
    ornaments: {
      redBall: 'Red bauble',
      goldBell: 'Golden bell',
      candyCane: 'Candy cane',
      blueBall: 'Blue bauble',
      starSweet: 'Little star',
      snowflake: 'Snowflake',
      greenBall: 'Green bauble',
      heart: 'Heart',
      silverBell: 'Silver bell',
      purpleBall: 'Purple bauble',
      goldStar: 'Golden star',
      berry: 'Berry bauble',
      mintCane: 'Mint cane',
      iceFlake: 'Ice crystal',
      orangeBall: 'Orange bauble',
      tidalBell: 'Sea bell',
      comet: 'Comet',
    },
  },
}

const es: typeof pt = {
  plush: (name) => `Peluche de Navidad: ${name}`,
  tree: {
    title: 'Árbol de la comunidad',
    guard: 'Delibird',
    intro: 'Crece con los regalos que todos juntan en sus partidas. ¡Cada etapa de la meta es una etapa del árbol!',
    stage: (n, of) => `Etapa ${n} de ${of}`,
    stages: ['Una maceta esperando su brote.', '¡El brote prendió!', 'Ya es un pinito.', '¡Llegó el árbol gigante!', '¡Luces y regalos!', '¡La estrella está en la punta!'],
    progress: (have, need) => `${have} de ${need} regalos`,
    full: 'Meta cumplida. ¡Gracias, entrenadores!',
    today: (n) => (n > 1 ? 'Adornos de hoy' : 'Adorno de hoy'),
    both: (a, b) => `${a} y ${b}`,
    hung: (n, of) => `Adornos: ${n} de ${of}`,
    daily: 'Cada día el árbol recibe adornos nuevos, hasta la Fiesta de Navidad.',
    whole: '¡El árbol está todo adornado para la Fiesta de Navidad!',
    waiting: 'Los adornos esperan a que el árbol crezca.',
    night: 'De noche se encienden las luces y la estrella.',
    keys: 'ESC cierra',
    close: 'Cerrar',
    ornaments: {
      redBall: 'Esfera roja',
      goldBell: 'Campana dorada',
      candyCane: 'Bastón de caramelo',
      blueBall: 'Esfera azul',
      starSweet: 'Estrellita',
      snowflake: 'Copo de nieve',
      greenBall: 'Esfera verde',
      heart: 'Corazón',
      silverBell: 'Campana de plata',
      purpleBall: 'Esfera morada',
      goldStar: 'Estrella dorada',
      berry: 'Esfera de Baya',
      mintCane: 'Bastón de menta',
      iceFlake: 'Cristal de hielo',
      orangeBall: 'Esfera naranja',
      tidalBell: 'Campana del mar',
      comet: 'Cometa',
    },
  },
}

const fr: typeof pt = {
  plush: (name) => `Peluche de Noël : ${name}`,
  tree: {
    title: 'Sapin de la communauté',
    guard: 'Delibird',
    intro: 'Il grandit avec les cadeaux que tout le monde ramasse en partie. Chaque étape de l’objectif est une étape du sapin !',
    stage: (n, of) => `Étape ${n} sur ${of}`,
    stages: ['Un pot qui attend sa pousse.', 'La pousse a pris !', 'Déjà un petit sapin.', 'Le sapin géant est là !', 'Des lumières et des cadeaux !', 'L’étoile est au sommet !'],
    progress: (have, need) => `${have} cadeaux sur ${need}`,
    full: 'Objectif atteint. Merci, Dresseurs !',
    today: (n) => (n > 1 ? 'Décorations du jour' : 'Décoration du jour'),
    both: (a, b) => `${a} et ${b}`,
    hung: (n, of) => `Décorations : ${n} sur ${of}`,
    daily: 'Chaque jour, le sapin reçoit de nouvelles décorations, jusqu’à la Fête de Noël.',
    whole: 'Le sapin est entièrement décoré pour la Fête de Noël !',
    waiting: 'Les décorations attendent que le sapin grandisse.',
    night: 'La nuit, les lumières et l’étoile s’allument.',
    keys: 'ÉCHAP ferme',
    close: 'Fermer',
    ornaments: {
      redBall: 'Boule rouge',
      goldBell: 'Cloche dorée',
      candyCane: 'Sucre d’orge',
      blueBall: 'Boule bleue',
      starSweet: 'Petite étoile',
      snowflake: 'Flocon de neige',
      greenBall: 'Boule verte',
      heart: 'Cœur',
      silverBell: 'Cloche d’argent',
      purpleBall: 'Boule violette',
      goldStar: 'Étoile dorée',
      berry: 'Boule Baie',
      mintCane: 'Sucre d’orge à la menthe',
      iceFlake: 'Cristal de glace',
      orangeBall: 'Boule orange',
      tidalBell: 'Cloche de la mer',
      comet: 'Comète',
    },
  },
}

const zh: typeof pt = {
  plush: (name) => `聖誕玩偶：${name}`,
  tree: {
    title: '大家的聖誕樹',
    guard: 'Delibird',
    intro: '大家在冒險中收集的禮物會讓它長大。社群目標每完成一個階段，聖誕樹就長一個階段！',
    stage: (n, of) => `第 ${n} 階段，共 ${of} 階段`,
    stages: ['花盆正等著樹苗。', '樹苗發芽了！', '已經是一棵小松樹了。', '巨大的聖誕樹來了！', '掛上燈飾和禮物了！', '星星掛上樹頂了！'],
    progress: (have, need) => `禮物 ${have} / ${need}`,
    full: '目標達成。謝謝各位訓練家！',
    today: () => '今天的裝飾',
    both: (a, b) => `${a}、${b}`,
    hung: (n, of) => `裝飾：${n} / ${of}`,
    daily: '在聖誕派對之前，聖誕樹每天都會掛上新裝飾。',
    whole: '聖誕樹已經為聖誕派對裝飾完畢！',
    waiting: '裝飾正等著聖誕樹長大。',
    night: '到了晚上，燈飾和星星會亮起來。',
    keys: 'ESC 關閉',
    close: '關閉',
    ornaments: {
      redBall: '紅色彩球',
      goldBell: '金色鈴鐺',
      candyCane: '拐杖糖',
      blueBall: '藍色彩球',
      starSweet: '小星星',
      snowflake: '雪花',
      greenBall: '綠色彩球',
      heart: '愛心',
      silverBell: '銀色鈴鐺',
      purpleBall: '紫色彩球',
      goldStar: '金色星星',
      berry: '樹果彩球',
      mintCane: '薄荷拐杖糖',
      iceFlake: '冰晶',
      orangeBall: '橘色彩球',
      tidalBell: '海之鈴',
      comet: '彗星',
    },
  },
}

export const realmNatalWords = natalWords(pt, { en, es, fr, zh })
