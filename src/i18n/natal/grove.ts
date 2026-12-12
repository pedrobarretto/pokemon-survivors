import { natalWords } from './words'

/**
 * Natal 2026's Christmas grove on the Poké Realm's trail: what Sudowoodo, the
 * grove's host, says while the town's winter is up (`hostTalk` in
 * `ui/realm.ts` reads these in place of `realm.grove`, which is the same
 * shape). Dressed as a Christmas tree (`render/realmNatalGrove.ts`), the
 * Pokémon that passes for a tree swears it's a Christmas tree. `first` is the
 * first visit's talk and still explains secret bases line for line; `hello`
 * is one line at random on every other visit.
 */

const pt = {
  first: [
    'Psiu! Eu sou só uma árvore de Natal... Tá bom, eu sou o Sudowoodo. Mas a estrela é de verdade! Bem-vindo ao Bosque das Bases!',
    'Aquela entrada no alto da clareira, a da guirlanda, é a sua base secreta: um cantinho só seu no Poké Realm.',
    'Decore com móveis da carpintaria do Bibarel, ali embaixo (por enquanto, oficina de brinquedos). Lá dentro, toque em ✎ para arrumar tudo e escolher a entrada: caverna, árvore, arbusto ou areia.',
    'Você decide quem entra: todo mundo, só amigos ou ninguém.',
    'E no Mural de bases você visita as bases dos outros treinadores e deixa uma curtida! Agora, com licença: árvore de Natal não fala.',
  ],
  hello: [
    'Shh... estou disfarçado de árvore de Natal. A estrela convence, né?',
    'Não mexe nas minhas luzinhas! Levei a manhã inteira para ficar parado assim.',
    'Os presentes aos meus pés? São de enfeite. Árvore de Natal de respeito tem presente embaixo.',
    'Já decorou sua base hoje? A carpintaria virou oficina de brinquedos, mas os móveis continuam lá!',
    'Dá uma olhada no Mural de bases: tem cada base enfeitada por aí!',
    'Só não me regue, por favor. Árvore de Natal não precisa de água. Eu, menos ainda.',
  ],
}

const en: typeof pt = {
  first: [
    'Psst! I’m just a Christmas tree... Fine, I’m Sudowoodo. The star is real, though! Welcome to the Secret Base Grove!',
    'That entrance at the head of the clearing, the one with the wreath, is your secret base: a corner of the Poké Realm that’s all yours.',
    'Furnish it at Bibarel’s carpentry, down the path (a toy workshop for now). Inside, tap ✎ to arrange everything and pick its entrance: cave, tree, bush or sand.',
    'You choose who comes in: everyone, friends only or nobody.',
    'And on the base board you can visit other trainers’ bases and leave a like! Now, if you’ll excuse me: Christmas trees don’t talk.',
  ],
  hello: [
    'Shh... I’m disguised as a Christmas tree. The star sells it, right?',
    'Hands off my lights! It took me all morning to stand this still.',
    'The presents at my feet? Decoration. A proper Christmas tree has presents under it.',
    'Decorated your base today? The carpentry turned into a toy workshop, but the furniture is still there!',
    'Check the base board: there are some lovely decorated bases out there!',
    'Just don’t water me, please. Christmas trees don’t need it. Me even less.',
  ],
}

const es: typeof pt = {
  first: [
    '¡Psst! Solo soy un árbol de Navidad... Vale, soy Sudowoodo. ¡Pero la estrella es de verdad! ¡Bienvenido al Bosque de Bases!',
    'Esa entrada al fondo del claro, la de la corona, es tu base secreta: un rincón del Poké Realm solo para ti.',
    'Amuéblala en la carpintería de Bibarel, camino abajo (por ahora, taller de juguetes). Adentro, toca ✎ para acomodarlo todo y elegir la entrada: cueva, árbol, arbusto o arena.',
    'Tú decides quién entra: todos, solo amigos o nadie.',
    '¡Y en el mural de bases puedes visitar las bases de otros entrenadores y dejar un me gusta! Ahora, con permiso: los árboles de Navidad no hablan.',
  ],
  hello: [
    'Shh... estoy disfrazado de árbol de Navidad. La estrella convence, ¿no?',
    '¡No toques mis lucecitas! Me tomó toda la mañana quedarme así de quieto.',
    '¿Los regalos a mis pies? Son de adorno. Un árbol de Navidad que se respete tiene regalos debajo.',
    '¿Ya decoraste tu base hoy? La carpintería ahora es taller de juguetes, ¡pero los muebles siguen ahí!',
    'Mira el mural de bases: ¡hay bases preciosas y bien adornadas por ahí!',
    'Eso sí, no me riegues, por favor. Un árbol de Navidad no necesita agua. Yo, menos.',
  ],
}

const fr: typeof pt = {
  first: [
    'Psst ! Je ne suis qu’un sapin de Noël... Bon, d’accord, je suis Sudowoodo. Mais l’étoile, elle, est vraie ! Bienvenue au Bosquet des bases !',
    'Cette entrée au fond de la clairière, celle avec la couronne, c’est ta base secrète : un coin du Poké Realm rien qu’à toi.',
    'Meuble-la à la menuiserie de Bibarel, en bas du chemin (un atelier de jouets en ce moment). À l’intérieur, touche ✎ pour tout arranger et choisir l’entrée : grotte, arbre, buisson ou sable.',
    'C’est toi qui choisis qui entre : tout le monde, tes amis seulement ou personne.',
    'Et au tableau des bases, tu visites les bases des autres dresseurs et tu laisses un j’aime ! Maintenant, excuse-moi : un sapin de Noël, ça ne parle pas.',
  ],
  hello: [
    'Chut... je me fais passer pour un sapin de Noël. L’étoile fait illusion, non ?',
    'Pas touche à mes guirlandes ! J’ai mis toute la matinée à rester aussi immobile.',
    'Les cadeaux à mes pieds ? C’est pour le décor. Un vrai sapin de Noël a des cadeaux dessous.',
    'Tu as décoré ta base aujourd’hui ? La menuiserie est devenue un atelier de jouets, mais les meubles sont toujours là !',
    'Va voir le tableau des bases : il y a de superbes bases décorées !',
    'Par contre, ne m’arrose pas, s’il te plaît. Un sapin de Noël n’a pas besoin d’eau. Moi, encore moins.',
  ],
}

const zh: typeof pt = {
  first: [
    '噓！我只是一棵聖誕樹……好啦，我是 Sudowoodo。不過這顆星星可是真的！歡迎來到秘密基地樹林！',
    '空地盡頭那個掛著花環的入口就是你的秘密基地：Poké Realm 裡專屬於你的小天地。',
    '到小路下方 Bibarel 的木工坊買家具來布置吧（現在暫時是玩具工坊）。在基地裡點 ✎ 就能擺設家具，還能選入口：洞窟、大樹、草叢或沙地。',
    '誰能進來由你決定：所有人、只限好友，或誰都不行。',
    '在基地佈告欄上，你可以參觀其他訓練家的基地，還能按讚！好了，失陪一下：聖誕樹是不會說話的。',
  ],
  hello: [
    '噓……我正假扮成一棵聖誕樹。這顆星星很有說服力吧？',
    '別碰我的小燈！我花了一整個早上才站得這麼穩。',
    '腳邊的禮物？那是裝飾。像樣的聖誕樹底下都要有禮物。',
    '今天布置基地了嗎？木工坊變成玩具工坊了，不過家具還是買得到喔！',
    '去看看基地佈告欄吧：外面有好多裝飾得漂亮的基地！',
    '拜託千萬別幫我澆水。聖誕樹不需要水，我更不需要。',
  ],
}

export const groveWords = natalWords(pt, { en, es, fr, zh })
