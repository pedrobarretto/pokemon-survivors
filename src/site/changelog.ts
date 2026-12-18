import type { Localized } from './localized'

/** One change inside an update: a headline and its details, a sentence or two each. */
export type ChangelogChange = {
  title: Localized
  notes: readonly Localized[]
}

/** What shipped on one day, for players: a few highlights up top, then every change. */
export type ChangelogUpdate = {
  /** ISO date (`YYYY-MM-DD`) the update went live. One update per day, so it also names the update. */
  date: string
  title: Localized
  /** 3 to 6 one-liners, what a player most wants to hear: the lobby's Novidades shows the newest update's. */
  highlights: readonly Localized[]
  changes: readonly ChangelogChange[]
}

/**
 * Update history shown at `/novidades/`, `/en/changelog/` and `/es/novedades/`, newest first,
 * and in the lobby's Novidades (the newest update's highlights).
 * When a player-facing change ships, add it to the top update if it's from today (and revisit its
 * highlights), or open a new update on top.
 */
export const CHANGELOG: readonly ChangelogUpdate[] = [
  {
    date: '2026-12-22',
    title: { pt: 'Festa de Natal', en: 'Christmas Party', es: 'Fiesta de Navidad', fr: 'Fête de Noël', zh: '聖誕派對' },
    highlights: [
      {
        pt: 'Festa de Natal: de 22 a 25/12, cada presente das partidas vale por dois, a aurora cruza o céu e o Delibird passa de trenó pelo lobby e pelo Poké Realm.',
        en: 'Christmas Party: from December 22 to 25, every present in your runs counts double, the aurora crosses the sky and Delibird flies its sleigh over the lobby and the Poké Realm.',
        es: 'Fiesta de Navidad: del 22 al 25/12, cada regalo de las partidas vale por dos, la aurora cruza el cielo y Delibird pasa en trineo por el lobby y el Poké Realm.',
        fr: 'Fête de Noël : du 22 au 25/12, chaque cadeau des parties compte double, l’aurore traverse le ciel et Delibird passe en traîneau au-dessus du lobby et du Poké Realm.',
        zh: '聖誕派對：12 月 22 日至 25 日，對局中的每個禮物都算兩個，極光劃過天空，Delibird 還會駕著雪橇飛過大廳和 Poké Realm。',
      },
      {
        pt: 'Um visitante do futuro invade as partidas da Festa de Natal: o Iron Bundle. Vença-o para salvar o Natal.',
        en: 'A visitor from the future crashes the Christmas Party’s runs: Iron Bundle. Beat it to save Christmas.',
        es: 'Un visitante del futuro invade las partidas de la Fiesta de Navidad: Iron Bundle. Véncelo para salvar la Navidad.',
        fr: 'Un visiteur du futur s’invite dans les parties de la Fête de Noël : Iron Bundle. Bats-le pour sauver Noël.',
        zh: '來自未來的訪客闖進了聖誕派對的對局：Iron Bundle。打倒牠，拯救聖誕節。',
      },
      {
        pt: 'No dia 25, o presente dourado do Chalé do Delibird finalmente abre.',
        en: 'On the 25th, the golden present at Delibird’s Chalet finally opens.',
        es: 'El día 25, el regalo dorado del Chalet de Delibird por fin se abre.',
        fr: 'Le 25, le cadeau doré du Chalet de Delibird s’ouvre enfin.',
        zh: '25 日，Delibird 的小木屋裡那份金色禮物終於可以打開了。',
      },
      {
        pt: 'O último prêmio da Meta da comunidade sai a partir de 25/12: o Iron Bundle para jogar, já com o shiny, para todo mundo.',
        en: 'The Community goal’s last prize is out from December 25: a playable Iron Bundle, shiny included, for everyone.',
        es: 'El último premio de la Meta de la comunidad sale a partir del 25/12: Iron Bundle para jugar, ya con su shiny, para todos.',
        fr: 'La dernière récompense de l’Objectif commun arrive à partir du 25/12 : Iron Bundle jouable, chromatique compris, pour tout le monde.',
        zh: '社群目標的最後一份獎勵從 12 月 25 日起發放：可遊玩的 Iron Bundle，連同異色，人人都有。',
      },
    ],
    changes: [
      {
        title: { pt: 'Festa de Natal', en: 'Christmas Party', es: 'Fiesta de Navidad', fr: 'Fête de Noël', zh: '聖誕派對' },
        notes: [
          {
            pt: 'De 22 a 25/12 (horário de Brasília), cada presente que você pega numa partida vale por dois, e a aurora ilumina o céu das partidas e do lobby. No lobby e no Poké Realm, o Delibird cruza o céu de trenó.',
            en: 'From December 22 to 25 (Brasília time), every present you pick up in a run counts double, and the aurora lights the sky of your runs and of the lobby. In the lobby and the Poké Realm, Delibird crosses the sky on its sleigh.',
            es: 'Del 22 al 25/12 (hora de Brasilia), cada regalo que recoges en una partida vale por dos, y la aurora ilumina el cielo de las partidas y del lobby. En el lobby y en el Poké Realm, Delibird cruza el cielo en trineo.',
            fr: 'Du 22 au 25/12 (heure de Brasília), chaque cadeau ramassé en partie compte double, et l’aurore illumine le ciel des parties et du lobby. Dans le lobby et le Poké Realm, Delibird traverse le ciel en traîneau.',
            zh: '12 月 22 日至 25 日（巴西利亞時間），你在對局中撿到的每個禮物都算兩個，極光照亮了對局和大廳的天空。在大廳和 Poké Realm，Delibird 會駕著雪橇劃過天際。',
          },
          {
            pt: 'A neve agora cobre tudo, no lobby, na praça, no Poké Realm e nas partidas, e a árvore da comunidade recebeu os últimos enfeites: os 17 já estão pendurados.',
            en: 'The snow now covers everything, in the lobby, on the plaza, in the Poké Realm and in your runs, and the community tree got its last ornaments: all 17 are hanging.',
            es: 'La nieve ya lo cubre todo, en el lobby, la plaza, el Poké Realm y las partidas, y el árbol de la comunidad recibió sus últimos adornos: los 17 ya están colgados.',
            fr: 'La neige recouvre maintenant tout, dans le lobby, sur la place, dans le Poké Realm et en partie, et le sapin de la communauté a reçu ses dernières décorations : les 17 sont accrochées.',
            zh: '現在大廳、廣場、Poké Realm 和對局裡都鋪滿了雪，大家的聖誕樹也掛上了最後幾個裝飾：17 個全都掛好了。',
          },
          {
            pt: 'No Poké Realm, a Festa acende tudo: luminárias pela praça e o coral cantando o dia inteiro, um dossel de luzes e uma dança no meio da pista de patinação, uma estrela no farol, lanternas de papel subindo do Bosque das Bases para o céu e uma surpresa em cada sala de dentro.',
            en: 'In the Poké Realm, the Party lights everything up: luminarias across the plaza and the choir singing all day, a canopy of lights and a dance in the middle of the skating rink, a star on the lighthouse, paper lanterns rising from the Secret Base Grove into the sky and a surprise in each room indoors.',
            es: 'En el Poké Realm, la Fiesta lo enciende todo: luminarias por la plaza y el coro cantando todo el día, un dosel de luces y un baile en medio de la pista de patinaje, una estrella en el faro, farolillos de papel subiendo del Bosque de Bases al cielo y una sorpresa en cada sala de adentro.',
            fr: 'Dans le Poké Realm, la Fête illumine tout : des lumignons sur la place et la chorale qui chante toute la journée, un dais de lumières et une danse au milieu de la patinoire, une étoile sur le phare, des lanternes en papier qui montent du Bosquet des bases vers le ciel et une surprise dans chaque salle en intérieur.',
            zh: '在 Poké Realm，派對點亮了一切：廣場上擺滿了小燈，合唱團整天唱歌；溜冰場上方掛起一片燈幕，中央還有寶可夢跳舞；燈塔頂上亮起一顆星星，紙燈籠從秘密基地樹林升上天空，室內的每個房間也各有驚喜。',
          },
          {
            pt: 'Em toda partida desses quatro dias, por volta dos 6 minutos, o Iron Bundle invade o mapa: um Delibird robô vindo do futuro. Vencê-lo rende mais presentes do que os Chefes da Nevasca.',
            en: 'In every run of these four days, around the 6-minute mark, Iron Bundle crashes the map: a robot Delibird from the future. Beating it brings more presents than the Blizzard Bosses.',
            es: 'En cada partida de estos cuatro días, alrededor de los 6 minutos, Iron Bundle invade el mapa: un Delibird robot venido del futuro. Vencerlo da más regalos que los Jefes de la Ventisca.',
            fr: 'Dans chaque partie de ces quatre jours, vers la 6e minute, Iron Bundle débarque sur la carte : un Delibird robot venu du futur. Le battre rapporte plus de cadeaux que les Boss du Blizzard.',
            zh: '在這四天的每場對局中，大約第 6 分鐘時，Iron Bundle 會闖進地圖：一隻來自未來的機器 Delibird。打倒牠得到的禮物比暴風雪頭目還多。',
          },
          {
            pt: 'O presente dourado do Chalé do Delibird abre no dia 25, fora da vez do presente do dia, e pode ser aberto até 04/01.',
            en: 'The golden present at Delibird’s Chalet opens on the 25th, on top of the day’s present, and can be opened until January 4.',
            es: 'El regalo dorado del Chalet de Delibird se abre el día 25, aparte del regalo del día, y puede abrirse hasta el 04/01.',
            fr: 'Le cadeau doré du Chalet de Delibird s’ouvre le 25, en plus du cadeau du jour, et peut être ouvert jusqu’au 04/01.',
            zh: 'Delibird 的小木屋裡的金色禮物在 25 日開放，不佔當天的每日禮物名額，而且可以一直拆到 1 月 4 日。',
          },
        ],
      },
      {
        title: { pt: 'Iron Bundle', en: 'Iron Bundle', es: 'Iron Bundle', fr: 'Iron Bundle', zh: 'Iron Bundle' },
        notes: [
          {
            pt: 'O Iron Bundle é o último prêmio da Meta da comunidade, a partir de 25/12: quando a comunidade completar a árvore, todo mundo ganha ele para jogar, já com o shiny. É o primeiro Pokémon Paradoxo do jogo e tem uma seção só dele na seleção de parceiro.',
            en: 'Iron Bundle is the Community goal’s last prize, from December 25: once the community finishes the tree, everyone gets it to play, shiny included. It’s the game’s first Paradox Pokémon and has a section of its own in the partner select.',
            es: 'Iron Bundle es el último premio de la Meta de la comunidad, a partir del 25/12: cuando la comunidad complete el árbol, todos lo ganan para jugar, ya con su shiny. Es el primer Pokémon Paradoja del juego y tiene una sección propia en la selección de compañero.',
            fr: 'Iron Bundle est la dernière récompense de l’Objectif commun, à partir du 25/12 : quand la communauté aura terminé le sapin, tout le monde le reçoit pour le jouer, chromatique compris. C’est le premier Pokémon Paradoxe du jeu, avec sa propre section dans le choix du partenaire.',
            zh: 'Iron Bundle 是社群目標的最後一份獎勵，從 12 月 25 日起發放：只要社群完成聖誕樹，所有人都能得到牠，連同異色。牠是遊戲裡第一隻悖謬寶可夢，在夥伴選擇畫面有自己的分類。',
          },
          {
            pt: 'Quark Drive: o saco dele carrega com tudo o que você coleta. Cheio, liga os propulsores por alguns segundos e aumenta o seu melhor atributo: Velocidade, Dano, Recarga ou Área, conforme a sua build.',
            en: 'Quark Drive: its sack charges with everything you pick up. Once full, it fires its thrusters for a few seconds and raises your best stat: Speed, Might, Cooldown or Area, depending on your build.',
            es: 'Quark Drive: su saco se carga con todo lo que recoges. Lleno, enciende los propulsores por unos segundos y sube tu mejor atributo: Velocidad, Daño, Recarga o Área, según tu build.',
            fr: 'Quark Drive : son sac se charge avec tout ce que tu ramasses. Une fois plein, il allume ses propulseurs quelques secondes et augmente ta meilleure stat : Vitesse, Dégâts, Recharge ou Zone, selon ton build.',
            zh: 'Quark Drive：牠的袋子會隨著你撿到的每樣東西充能。充滿後會點燃推進器幾秒鐘，並提升你最強的能力：速度、傷害、冷卻或範圍，依你的配置而定。',
          },
          {
            pt: 'Chilling Water: um jato de água gelada sai do saco e o coice joga o Iron Bundle para o outro lado. Com o Quark Drive ligado, o jato congela.',
            en: 'Chilling Water: a jet of icy water shoots out of the sack and the kick throws Iron Bundle the other way. While Quark Drive is on, the jet freezes.',
            es: 'Chilling Water: un chorro de agua helada sale del saco y el retroceso lanza a Iron Bundle hacia el otro lado. Con Quark Drive encendido, el chorro congela.',
            fr: 'Chilling Water : un jet d’eau glacée sort du sac et le recul projette Iron Bundle de l’autre côté. Tant que Quark Drive est actif, le jet gèle.',
            zh: 'Chilling Water：一道冰水從袋子裡噴出，後座力會把 Iron Bundle 推向另一邊。Quark Drive 啟動期間，這道水柱還能冰凍敵人。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-12-19',
    title: {
      pt: 'Natal: Kyurem e a Catedral de Gelo',
      en: 'Christmas: Kyurem and the Ice Cathedral',
      es: 'Navidad: Kyurem y la Catedral de Hielo',
      fr: 'Noël : Kyurem et la Cathédrale de Glace',
      zh: '聖誕節：Kyurem 與冰之大教堂',
    },
    highlights: [
      {
        pt: 'Novo lendário de evento: Kyurem. Nas partidas de Natal, de 19/12 a 28/12, uma fenda pode levar à Catedral de Gelo em vez do lendário sorteado.',
        en: 'A new event legend: Kyurem. In Christmas runs, from December 19 to 28, a rift may lead to the Ice Cathedral instead of the legendary it drew.',
        es: 'Nuevo legendario de evento: Kyurem. En las partidas de Navidad, del 19/12 al 28/12, una grieta puede llevar a la Catedral de Hielo en vez del legendario sorteado.',
        fr: 'Nouveau légendaire d’événement : Kyurem. Dans les parties de Noël, du 19/12 au 28/12, une faille peut mener à la Cathédrale de Glace à la place du légendaire tiré au sort.',
        zh: '新的活動傳說寶可夢：Kyurem。12 月 19 日至 28 日的聖誕對局中，裂縫有機會通往冰之大教堂，而不是原本抽到的傳說寶可夢。',
      },
      {
        pt: 'A Catedral de Gelo: corredores de gelo em que você escorrega, estalactites caindo e uma batalha em 3 fases, com paredes de gelo que se fecham e uma nevasca que esconde a sala.',
        en: 'The Ice Cathedral: aisles of ice you slide on, falling stalactites and a 3-phase battle, with walls of ice closing in and a blizzard that hides the room.',
        es: 'La Catedral de Hielo: pasillos de hielo en los que resbalas, estalactitas que caen y una batalla en 3 fases, con paredes de hielo que se cierran y una ventisca que esconde la sala.',
        fr: 'La Cathédrale de Glace : des allées de glace où l’on glisse, des stalactites qui tombent et un combat en 3 phases, avec des murs de glace qui se referment et un blizzard qui cache la salle.',
        zh: '冰之大教堂：會讓你滑行的冰走道、掉落的冰柱，以及一場三階段的戰鬥：冰牆逐漸合攏，暴風雪遮住整個房間。',
      },
      {
        pt: 'Vença o Kyurem 2 vezes para capturá-lo e jogar com ele no Modo Lendário, com o golpe Ice Burn e a habilidade Pressure.',
        en: 'Beat Kyurem twice to catch it and play as it in Legend Mode, with the move Ice Burn and the Pressure ability.',
        es: 'Vence a Kyurem 2 veces para capturarlo y jugar con él en el Modo Legendario, con el movimiento Ice Burn y la habilidad Pressure.',
        fr: 'Bats Kyurem 2 fois pour le capturer et le jouer en Mode Légendaire, avec la capacité Ice Burn et le talent Pressure.',
        zh: '打倒 Kyurem 2 次就能收服牠，並在傳說模式中使用，帶著招式 Ice Burn 和特性 Pressure。',
      },
      {
        pt: 'De 19/12 a 25/12, todo pacote de gemas vem com 40% a mais, pelo mesmo preço.',
        en: 'From December 19 to 25, every gem pack comes with 40% more gems, for the same price.',
        es: 'Del 19/12 al 25/12, cada paquete de gemas trae un 40% más, por el mismo precio.',
        fr: 'Du 19/12 au 25/12, chaque pack de gemmes contient 40 % de gemmes en plus, au même prix.',
        zh: '12 月 19 日至 25 日，每個寶石禮包都多送 40%，價格不變。',
      },
    ],
    changes: [
      {
        title: { pt: 'Kyurem e a Catedral de Gelo', en: 'Kyurem and the Ice Cathedral', es: 'Kyurem y la Catedral de Hielo', fr: 'Kyurem et la Cathédrale de Glace', zh: 'Kyurem 與冰之大教堂' },
        notes: [
          {
            pt: 'A partir de 19/12, a nevasca aperta e o céu do lobby escurece. Nas partidas de Natal, cada fenda tem 35% de chance de ser a do Kyurem, no lugar do lendário sorteado. Ela não aparece para quem está jogando com o próprio Kyurem.',
            en: 'From December 19, the blizzard picks up and the lobby’s sky darkens. In Christmas runs, each rift has a 35% chance of being Kyurem’s, in place of the legendary it drew. It doesn’t show up for someone playing as Kyurem itself.',
            es: 'Desde el 19/12, la ventisca arrecia y el cielo del lobby se oscurece. En las partidas de Navidad, cada grieta tiene un 35% de probabilidad de ser la de Kyurem, en lugar del legendario sorteado. No aparece para quien juega con el propio Kyurem.',
            fr: 'À partir du 19/12, le blizzard redouble et le ciel du lobby s’assombrit. Dans les parties de Noël, chaque faille a 35 % de chances d’être celle de Kyurem, à la place du légendaire tiré au sort. Elle n’apparaît pas pour qui joue Kyurem lui-même.',
            zh: '從 12 月 19 日起，暴風雪越來越強，大廳的天空也暗了下來。在聖誕對局中，每道裂縫有 35% 的機率變成 Kyurem 的裂縫，取代原本抽到的傳說寶可夢。正在使用 Kyurem 的玩家不會遇到它。',
          },
          {
            pt: 'A travessia é a Catedral de Gelo: o chão dos corredores é gelo, e estalactites caem pelo caminho. A batalha tem três fases: o Glaciate congela faixas do chão; as paredes de gelo se fecham, e você quebra pilares para abrir espaço; por fim a nevasca esconde a sala (os avisos dos golpes continuam aparecendo) e o Freeze Shock racha o chão.',
            en: 'The crossing is the Ice Cathedral: the aisles’ floor is ice, and stalactites fall along the way. The battle has three phases: Glaciate freezes strips of the floor; the walls of ice close in, and you break pillars to make room; then the blizzard hides the room (the moves’ warnings still show) and Freeze Shock cracks the floor.',
            es: 'La travesía es la Catedral de Hielo: el suelo de los pasillos es hielo, y caen estalactitas por el camino. La batalla tiene tres fases: Glaciate congela franjas del suelo; las paredes de hielo se cierran, y rompes pilares para abrir espacio; al final la ventisca esconde la sala (los avisos de los golpes siguen apareciendo) y Freeze Shock agrieta el suelo.',
            fr: 'La traversée, c’est la Cathédrale de Glace : le sol des allées est en glace, et des stalactites tombent en chemin. Le combat a trois phases : Glaciate gèle des bandes du sol ; les murs de glace se referment, et tu brises des piliers pour te faire de la place ; enfin le blizzard cache la salle (les alertes des attaques restent visibles) et Freeze Shock fissure le sol.',
            zh: '穿越的地方就是冰之大教堂：走道的地面是冰，一路上還有冰柱掉落。戰鬥分三個階段：Glaciate 會凍住一條條地面；冰牆逐漸合攏，你得打碎冰柱來騰出空間；最後暴風雪遮住整個房間（招式的預警仍然看得見），Freeze Shock 還會讓地面裂開。',
          },
          {
            pt: 'Duas vitórias capturam o Kyurem para o Modo Lendário: ele começa com o Ice Burn, tem a habilidade Pressure e dois despertares. Quem o capturar fica com ele depois do evento.',
            en: 'Two wins catch Kyurem for Legend Mode: it starts with Ice Burn, has the Pressure ability and two awakenings. Whoever catches it keeps it after the event.',
            es: 'Dos victorias capturan a Kyurem para el Modo Legendario: empieza con Ice Burn, tiene la habilidad Pressure y dos despertares. Quien lo capture se lo queda después del evento.',
            fr: 'Deux victoires capturent Kyurem pour le Mode Légendaire : il commence avec Ice Burn, a le talent Pressure et deux éveils. Qui le capture le garde après l’événement.',
            zh: '贏兩次就能收服 Kyurem 並在傳說模式中使用：牠一開始就會 Ice Burn，特性是 Pressure，還有兩次覺醒。收服之後，活動結束牠也會留在你身邊。',
          },
        ],
      },
      {
        title: { pt: 'Gemas', en: 'Gems', es: 'Gemas', fr: 'Gemmes', zh: '寶石' },
        notes: [
          {
            pt: 'De 19/12 a 25/12 (horário de Brasília), todo pacote pago de gemas vem com 40% a mais pelo mesmo preço, menos o pacote de boas-vindas.',
            en: 'From December 19 to 25 (Brasília time), every paid gem pack comes with 40% more gems for the same price, except the welcome pack.',
            es: 'Del 19/12 al 25/12 (hora de Brasilia), cada paquete de gemas de pago trae un 40% más por el mismo precio, menos el paquete de bienvenida.',
            fr: 'Du 19/12 au 25/12 (heure de Brasília), chaque pack de gemmes payant contient 40 % de gemmes en plus au même prix, sauf le pack de bienvenue.',
            zh: '12 月 19 日至 25 日（巴西利亞時間），每個付費寶石禮包都多送 40%，價格不變，新手禮包除外。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-12-18',
    title: {
      pt: 'Direcional em controles genéricos e ovos sem shiny repetido',
      en: 'D-pad on generic controllers and no repeat shinies from eggs',
      es: 'Cruceta en mandos genéricos y huevos sin shiny repetido',
      fr: 'Croix directionnelle sur les manettes génériques et plus de chromatique en double dans les œufs',
      zh: '副廠手把的十字鍵，蛋不再孵出重複的異色',
    },
    highlights: [
      {
        pt: 'A cruz direcional volta a mover o Pokémon em controles genéricos, os que o navegador não reconhece como padrão, e anda nos menus como num controle comum. Controles que já funcionavam, e o analógico, continuam do mesmo jeito.',
        en: 'The D-pad moves your Pokémon again on generic controllers, the ones the browser doesn’t recognize as standard, and moves through the menus as on any other controller. Controllers that already worked, and the analog stick, behave just as before.',
        es: 'La cruceta vuelve a mover al Pokémon en mandos genéricos, los que el navegador no reconoce como estándar, y recorre los menús como en cualquier otro mando. Los mandos que ya funcionaban, y el analógico, siguen igual.',
        fr: 'La croix directionnelle déplace de nouveau le Pokémon sur les manettes génériques, celles que le navigateur ne reconnaît pas comme standard, et parcourt les menus comme sur n’importe quelle autre manette. Les manettes qui fonctionnaient déjà, et le joystick analogique, ne changent pas.',
        zh: '副廠手把（瀏覽器認不出是標準手把的那些）的十字鍵又能移動寶可夢了，也能像一般手把一樣在選單中移動。原本就能用的手把和類比搖桿，操作都和以前一樣。',
      },
      {
        pt: 'Lucky Egg e Exp. Share não viram mais peso morto no fim da partida: com todos os golpes e itens no máximo, o Lucky Egg também dá +5% de dano por nível, e o Exp. Share dá +50% de dano por 20s.',
        en: 'Lucky Egg and Exp. Share are no longer dead weight late in a run: with every move and item maxed out, the Lucky Egg also gives +5% damage per level, and an Exp. Share gives +50% damage for 20s.',
        es: 'El Lucky Egg y el Exp. Share ya no son peso muerto al final de la partida: con todos los movimientos e ítems al máximo, el Lucky Egg también da +5% de daño por nivel, y el Exp. Share da +50% de daño durante 20s.',
        fr: 'Le Lucky Egg et l’Exp. Share ne sont plus des poids morts en fin de partie : avec toutes les capacités et tous les objets au max, le Lucky Egg donne aussi +5 % de dégâts par niveau, et un Exp. Share +50 % de dégâts pendant 20 s.',
        zh: 'Lucky Egg 和 Exp. Share 在對局後段不再是累贅：所有招式和道具都滿級時，Lucky Egg 每級還會讓傷害+5%，Exp. Share 則讓傷害+50%，持續 20 秒。',
      },
      {
        pt: 'Os Pokémon selvagens não ficam mais presos atrás da entrada da caverna (nem do cemitério, da gruta, do Subterrâneo e do Esconderijo): eles dão a volta e chegam até você na porta. E as investidas e os ataques especiais que avançam param nos pontos do Natal, como o pinheiro de luzes e a troca do Delibird, em vez de passar direto.',
        en: 'Wild Pokémon no longer get stuck behind the cave’s entrance (nor the graveyard’s, the grotto’s, the Underground’s or the Hideout’s): they go round it and reach you at the door. And lunges and special attacks that rush ahead stop at the Christmas spots, like the pine with its lights out and Delibird’s trade, instead of rushing past.',
        es: 'Los Pokémon salvajes ya no se quedan atascados detrás de la entrada de la cueva (ni del cementerio, la gruta, el Subsuelo o el Escondite): la rodean y te alcanzan en la puerta. Y las embestidas y los ataques especiales que avanzan se detienen en los puntos de Navidad, como el pino de luces apagado y el trueque de Delibird, en vez de pasar de largo.',
        fr: 'Les Pokémon sauvages ne restent plus coincés derrière l’entrée de la grotte (ni du cimetière, de la grotte cachée, du Souterrain ou du Repaire) : ils en font le tour et te rejoignent à la porte. Et les charges et les attaques spéciales qui foncent s’arrêtent aux points de Noël, comme le sapin éteint et l’échange de Delibird, au lieu de passer tout droit.',
        zh: '野生寶可夢不會再卡在洞窟入口後面了（墓地、隱藏洞穴、地下通道和秘密基地的入口也一樣）：牠們會繞過去，走到門口找你。另外，突進招式和向前衝的特殊攻擊會停在聖誕地點（例如還沒點亮的聖誕松樹和 Delibird 的交換處），不再直接衝過去。',
      },
      {
        pt: 'Quando um ovo choca shiny, com a mesma chance de antes, agora sai um shiny que você ainda não tem daquele ovo; se já tem todos, o repetido vira ₽. Um lendário errante que apareceu shiny para você e escapou volta shiny nas próximas partidas, até ser capturado.',
        en: 'When an egg hatches a shiny, at the same odds as before, it’s now one you don’t have yet from that egg; if you have them all, the repeat turns into ₽. A roaming legendary that showed up shiny for you and got away comes back shiny in your next runs, until you catch it.',
        es: 'Cuando un huevo sale shiny, con la misma probabilidad de antes, ahora es uno que todavía no tienes de ese huevo; si ya los tienes todos, el repetido se vuelve ₽. Un legendario errante que te apareció shiny y escapó vuelve shiny en tus próximas partidas, hasta que lo captures.',
        fr: 'Quand un œuf éclot en chromatique, avec la même chance qu’avant, c’est maintenant un chromatique de cet œuf que tu n’as pas encore ; si tu les as tous, le doublon devient des ₽. Un légendaire errant qui t’est apparu chromatique et s’est enfui revient chromatique dans tes prochaines parties, jusqu’à ce que tu le captures.',
        zh: '蛋孵出異色時（機率和以前一樣），現在一定是你還沒有的那顆蛋的異色；如果已經全部擁有，重複的異色會換成 ₽。在你面前以異色現身卻逃走的遊蕩傳說寶可夢，之後的對局都會以異色回來，直到你捕捉牠為止。',
      },
      {
        pt: 'Desistir do Desafio do dia depois do primeiro minuto da tentativa oficial agora pede confirmação: ela seria gasta, e as próximas partidas do dia viram treino.',
        en: 'Giving up the Daily Challenge after the first minute of your official attempt now asks first: it would be used up, and your next runs that day become practice.',
        es: 'Rendirse en el Desafío del día después del primer minuto del intento oficial ahora pide confirmación: se gastaría, y las siguientes partidas del día pasan a ser práctica.',
        fr: 'Abandonner le Défi du jour après la première minute de ta tentative officielle demande maintenant confirmation : elle serait utilisée, et tes parties suivantes du jour deviennent de l’entraînement.',
        zh: '正式挑戰進行超過一分鐘後要放棄每日挑戰，現在會先請你確認：這次機會會被用掉，當天之後的對局都只算練習。',
      },
      {
        pt: 'Na escolha de quais golpes viram o golpe em dupla, cada par agora diz se o golpe novo vai curar, e quanto. E cada golpe em dupla que você monta entra no novo Álbum de combinações, na Pokédex.',
        en: 'When picking which moves become a duo move, each pair now says whether the new move will heal, and how much. And every duo move you make goes into the new Combo album, in the Pokédex.',
        es: 'Al elegir qué movimientos se vuelven el movimiento dúo, cada par ahora dice si el nuevo movimiento curará, y cuánto. Y cada movimiento dúo que armas entra en el nuevo Álbum de combinaciones, en la Pokédex.',
        fr: 'Au choix des capacités qui deviennent la capacité duo, chaque paire indique maintenant si la nouvelle capacité soignera, et de combien. Et chaque capacité duo que tu réussis entre dans le nouvel Album des combinaisons, dans le Pokédex.',
        zh: '選擇用哪兩招合成合體招式時，每組現在都會顯示新招式會不會回復、回復多少。你融合出的每個合體招式也會收進寶可夢圖鑑裡全新的「合體招式圖鑑」。',
      },
    ],
    changes: [
      {
        title: { pt: 'Direcional em controles genéricos', en: 'D-pad on generic controllers', es: 'Cruceta en mandos genéricos', fr: 'Croix directionnelle sur les manettes génériques', zh: '副廠手把的十字鍵' },
        notes: [
          {
            pt: 'Alguns controles genéricos mandam a cruz direcional inteira num eixo só, e nela o Pokémon não andava. Agora o jogo lê esse eixo como a cruz: as oito direções andam na partida e na Arena, e a cruz navega pelos menus.',
            en: 'Some generic controllers send the whole D-pad on a single axis, and there the Pokémon didn’t move. The game now reads that axis as the D-pad: all eight directions walk in runs and in the Arena, and the D-pad moves through the menus.',
            es: 'Algunos mandos genéricos envían toda la cruceta en un solo eje, y con ella el Pokémon no se movía. Ahora el juego lee ese eje como la cruceta: las ocho direcciones caminan en la partida y en la Arena, y la cruceta recorre los menús.',
            fr: 'Certaines manettes génériques envoient toute la croix directionnelle sur un seul axe, et le Pokémon ne bougeait pas. Le jeu lit désormais cet axe comme la croix : les huit directions marchent en partie et dans l’Arène, et la croix parcourt les menus.',
            zh: '部分副廠手把會把整個十字鍵放在同一個軸上，用它時寶可夢不會移動。現在遊戲會把這個軸當成十字鍵讀取：對局和競技場中八個方向都能走，選單也能用十字鍵操作。',
          },
        ],
      },
      {
        title: { pt: 'Entradas dos lugares', en: 'Place entrances', es: 'Entradas de los lugares', fr: 'Entrées des lieux', zh: '地點入口' },
        notes: [
          {
            pt: 'Quem vinha por trás da entrada de um lugar no mapa (a colina da caverna, o portão e a cerca do cemitério, o mato da gruta, as pedras do Subterrâneo, a escotilha do Esconderijo) empacava contra ela e virava alvo fácil enquanto você esperava na porta. Agora os Pokémon selvagens contornam a entrada pelo lado mais curto até ver você. Obrigado a quem avisou no Discord, mesmo sendo a favor do bug!',
            en: 'Foes coming from behind a place’s entrance on the map (the cave’s hill, the graveyard’s gate and fence, the grotto’s thicket, the Underground’s rocks, the Hideout’s hatch) got stuck against it and became easy targets while you waited at the door. Wild Pokémon now go round the entrance the shorter way until they see you. Thanks to the player who reported it on Discord, even though the bug was on their side!',
            es: 'Quien venía por detrás de la entrada de un lugar en el mapa (la colina de la cueva, el portón y la cerca del cementerio, la maleza de la gruta, las rocas del Subsuelo, la escotilla del Escondite) se atascaba contra ella y se volvía un blanco fácil mientras esperabas en la puerta. Ahora los Pokémon salvajes rodean la entrada por el lado más corto hasta verte. ¡Gracias a quien lo avisó en Discord, aunque el bug lo favorecía!',
            fr: 'Les ennemis qui arrivaient par derrière l’entrée d’un lieu sur la carte (la colline de la grotte, le portail et la clôture du cimetière, les fourrés de la grotte cachée, les rochers du Souterrain, la trappe du Repaire) restaient coincés contre elle et devenaient des cibles faciles pendant que tu attendais à la porte. Les Pokémon sauvages contournent maintenant l’entrée par le côté le plus court jusqu’à te voir. Merci à celui ou celle qui l’a signalé sur Discord, même si le bug jouait en sa faveur !',
            zh: '從地圖上某個地點入口後方過來的敵人（洞窟的小山、墓地的大門和圍欄、隱藏洞穴的樹叢、地下通道的岩石、秘密基地的艙門）會卡在入口上，在你於門口等待時變成活靶。現在野生寶可夢會從較短的一側繞過入口，直到看見你為止。感謝在 Discord 回報的玩家，即使這個錯誤對你有利！',
          },
        ],
      },
      {
        title: { pt: 'Investidas', en: 'Lunges', es: 'Embestidas', fr: 'Charges', zh: '突進' },
        notes: [
          {
            pt: 'Golpes que carregam o Pokémon (Flame Charge, Aqua Step, Quick Attack…) passavam direto pelo pinheiro de luzes e pela troca do Delibird. Agora param no pinheiro enquanto ele está apagado, e no Delibird quando o saco tem os presentes da troca. O ataque especial que avança (Flare Blitz, Blast Burn e as investidas em cadeia, como Aerial Ace) também para nesses pontos e onde mais ficar parado enche algo: baús, a tenda do Move Tutor, a toca da Tera Raid, portas e portais.',
            en: 'Moves that carry your Pokémon (Flame Charge, Aqua Step, Quick Attack…) rushed right past the Christmas pine and Delibird’s trade. Now they stop at the pine while its lights are out, and at Delibird when the sack has the presents for the trade. Special attacks that rush ahead (Flare Blitz, Blast Burn and chain dashes like Aerial Ace) also stop at those spots and wherever else standing fills something: chests, the Move Tutor’s tent, the Tera Raid den, doors and portals.',
            es: 'Los movimientos que llevan a tu Pokémon (Flame Charge, Aqua Step, Quick Attack…) pasaban de largo por el pino de luces y el trueque de Delibird. Ahora se detienen en el pino mientras está apagado, y en Delibird cuando el saco tiene los regalos del trueque. El ataque especial que avanza (Flare Blitz, Blast Burn y las embestidas en cadena, como Aerial Ace) también se detiene en esos puntos y donde quedarse quieto llene algo: los cofres, la carpa del Move Tutor, la guarida de la Tera Raid, las puertas y los portales.',
            fr: 'Les capacités qui emportent ton Pokémon (Flame Charge, Aqua Step, Quick Attack…) passaient tout droit devant le sapin de Noël et l’échange de Delibird. Elles s’arrêtent maintenant au sapin tant qu’il est éteint, et à Delibird quand le sac a les cadeaux de l’échange. L’attaque spéciale qui fonce (Flare Blitz, Blast Burn et les charges en chaîne, comme Aerial Ace) s’arrête aussi à ces points et partout où rester immobile remplit quelque chose : les coffres, la tente du Move Tutor, l’antre du Raid Téracristal, les portes et les portails.',
            zh: '會帶著寶可夢移動的招式（Flame Charge、Aqua Step、Quick Attack…）以前會直接衝過聖誕松樹和 Delibird 的交換處。現在松樹還沒點亮時會停在松樹旁，袋子裡的禮物足夠交換時會停在 Delibird 旁。向前衝的特殊攻擊（Flare Blitz、Blast Burn，以及 Aerial Ace 這類連續突進）也會停在這些地點，以及其他站著不動就會累積的地方：寶箱、Move Tutor 的帳篷、太晶團體戰的巢穴、門和傳送門。',
          },
        ],
      },
      {
        title: { pt: 'Ovos', en: 'Eggs', es: 'Huevos', fr: 'Œufs', zh: '蛋' },
        notes: [
          {
            pt: 'Um ovo que choca shiny não repete mais um shiny que você já tem: ele sorteia entre os Pokémon daquele ovo cujo shiny ainda falta na sua coleção, com as mesmas chances de antes entre eles (os que você nunca chocou continuam mais prováveis). Se você tem todos, nada muda: sai qualquer um, e o repetido vale o ₽ do ovo. O Ovo de Natal fica como está até o fim do evento.',
            en: 'An egg that hatches a shiny no longer repeats one you already have: it draws among that egg’s Pokémon whose shiny your collection still lacks, at the same odds among them as before (the ones you never hatched stay likelier). If you have them all, nothing changes: any of them can come out, and a repeat is worth the egg’s ₽. The Christmas Egg stays as it is until the event ends.',
            es: 'Un huevo que sale shiny ya no repite un shiny que ya tienes: sortea entre los Pokémon de ese huevo cuyo shiny todavía le falta a tu colección, con las mismas probabilidades de antes entre ellos (los que nunca eclosionaste siguen siendo más probables). Si los tienes todos, nada cambia: sale cualquiera, y el repetido vale los ₽ del huevo. El Huevo de Navidad queda como está hasta el final del evento.',
            fr: 'Un œuf qui éclot en chromatique ne répète plus un chromatique que tu as déjà : il tire parmi les Pokémon de cet œuf dont le chromatique manque encore à ta collection, avec les mêmes chances qu’avant entre eux (ceux que tu n’as jamais fait éclore restent plus probables). Si tu les as tous, rien ne change : n’importe lequel peut sortir, et le doublon vaut les ₽ de l’œuf. L’Œuf de Noël reste tel quel jusqu’à la fin de l’événement.',
            zh: '孵出異色的蛋不會再重複你已經有的異色：它會從那顆蛋裡你還缺異色的寶可夢中抽選，彼此之間的機率和以前一樣（從沒孵過的依然比較容易出現）。如果你全都有了，就沒有任何改變：哪一隻都可能出現，重複的會換成那顆蛋的 ₽。聖誕蛋在活動結束前維持原樣。',
          },
        ],
      },
      {
        title: { pt: 'Boutique', en: 'Boutique', es: 'Boutique', fr: 'Boutique', zh: '精品服飾店' },
        notes: [
          {
            pt: 'A Boutique ganhou um novo layout, menos comprido: no computador, no tablet e no celular deitado ela ocupa quase a tela toda, com o provador fixo à esquerda (o Pokémon, a peça escolhida e o botão de comprar) e a loja rolando ao lado, com mais cards por linha. No celular em pé, as abas sobem para o topo, os filtros viram uma fila só e o provador fica no alto enquanto você rola os cards. Na aba Skins, voltar de outra aba encontra a lista onde você parou, com a skin escolhida à vista. Preços, pacotes e a coleção de Natal continuam iguais.',
            en: 'The Boutique has a new, shorter layout: on a computer, a tablet or a phone on its side it takes almost the whole screen, with the fitting room fixed on the left (your Pokémon, the chosen piece and the buy button) and the shop scrolling beside it, with more cards per row. On an upright phone, the tabs move up into the header, the filters become a single row and the fitting room stays at the top while you scroll the cards. In the Skins tab, coming back from another tab finds the list where you left it, with the chosen skin in view. Prices, packs and the Christmas collection are unchanged.',
            es: 'La Boutique tiene un nuevo diseño, menos largo: en la computadora, la tableta o el celular en horizontal ocupa casi toda la pantalla, con el probador fijo a la izquierda (tu Pokémon, la pieza elegida y el botón de comprar) y la tienda desplazándose al lado, con más tarjetas por fila. En el celular en vertical, las pestañas suben a la cabecera, los filtros quedan en una sola fila y el probador se queda arriba mientras recorres las tarjetas. En la pestaña Skins, volver de otra pestaña encuentra la lista donde la dejaste, con la skin elegida a la vista. Los precios, los paquetes y la colección de Navidad siguen iguales.',
            fr: 'La Boutique a une nouvelle mise en page, moins longue : sur ordinateur, sur tablette ou sur un téléphone à l’horizontale, elle prend presque tout l’écran, avec la cabine d’essayage fixe à gauche (ton Pokémon, la pièce choisie et le bouton d’achat) et la boutique qui défile à côté, avec plus de cartes par ligne. Sur un téléphone à la verticale, les onglets montent dans l’en-tête, les filtres tiennent sur une seule ligne et la cabine reste en haut pendant que tu fais défiler les cartes. Dans l’onglet Skins, revenir d’un autre onglet retrouve la liste là où tu l’avais laissée, avec le skin choisi en vue. Les prix, les packs et la collection de Noël ne changent pas.',
            zh: '精品服飾店換上了更緊湊的新版面：在電腦、平板或橫放的手機上，它幾乎佔滿整個螢幕，左邊是固定的試衣間（你的寶可夢、選中的單品和購買按鈕），右邊是可以捲動的商店，每排能放更多卡片。直立的手機上，分頁移到標題列，篩選變成一排，捲動卡片時試衣間會留在上方。在皮膚分頁，從其他分頁回來時清單會停在你離開的位置，選中的皮膚也還在畫面上。價格、組合包和聖誕系列都沒有改變。',
          },
        ],
      },
      {
        title: { pt: 'Itens de EXP no fim da partida', en: 'EXP items late in a run', es: 'Ítems de EXP al final de la partida', fr: 'Les objets d’EXP en fin de partie', zh: '對局後段的經驗值道具' },
        notes: [
          {
            pt: 'Com os seis golpes e os seis itens no máximo (e nenhuma evolução de golpe ou golpe em dupla para pegar), a EXP só virava Oran Berry. Agora o Lucky Egg soma +5% de dano por nível (+25% no nível 5) à EXP que já dava, e um aviso aparece quando isso liga. O Exp. Share pego nessa hora ainda puxa os Exp. Candies e também dá o bônus de um X Attack: +50% de dano por 20s. Antes do máximo, os dois funcionam como sempre.',
            en: 'With all six moves and six items maxed out (and no move evolution or duo move left to take), EXP only turned into Oran Berries. Now the Lucky Egg adds +5% damage per level (+25% at level 5) on top of the EXP it already gave, and a notice shows when it kicks in. An Exp. Share picked up then still pulls the Exp. Candies and also gives an X Attack’s boost: +50% damage for 20s. Before everything is maxed, both work as always.',
            es: 'Con los seis movimientos y los seis ítems al máximo (y ninguna evolución de movimiento ni ataque en dúo por tomar), la EXP solo se convertía en Oran Berry. Ahora el Lucky Egg suma +5% de daño por nivel (+25% en el nivel 5) a la EXP que ya daba, y aparece un aviso cuando se activa. El Exp. Share recogido entonces sigue atrayendo los Exp. Candies y también da el bono de un X Attack: +50% de daño durante 20s. Antes del máximo, los dos funcionan como siempre.',
            fr: 'Avec les six capacités et les six objets au max (et aucune évolution de capacité ni capacité duo à prendre), l’EXP ne donnait plus que des Oran Berries. Désormais, le Lucky Egg ajoute +5 % de dégâts par niveau (+25 % au niveau 5) à l’EXP qu’il donnait déjà, et un avis s’affiche quand ça s’active. Un Exp. Share ramassé à ce moment attire toujours les Bonbons Exp. et donne aussi le bonus d’un X Attack : +50 % de dégâts pendant 20 s. Avant le max, les deux fonctionnent comme toujours.',
            zh: '六個招式和六個道具都滿級（而且沒有招式進化或合體招式可選）時，經驗值只會變成 Oran Berry。現在 Lucky Egg 在原本的經驗值加成之外，每級還會讓傷害+5%（5 級時+25%），啟動時會跳出提示。這時撿到的 Exp. Share 依然會吸來 Exp. Candy，還會給予和 X Attack 一樣的加成：傷害+50%，持續 20 秒。滿級之前，兩者的效果和以前一樣。',
          },
        ],
      },
      {
        title: { pt: 'Aviso ao desistir do Desafio do dia', en: 'A warning before giving up the Daily Challenge', es: 'Aviso al rendirse en el Desafío del día', fr: 'Un avertissement avant d’abandonner le Défi du jour', zh: '放棄每日挑戰前的提醒' },
        notes: [
          {
            pt: 'Desistir da tentativa oficial depois do primeiro minuto gasta a tentativa do dia, e o jogo não avisava. Agora o Desistir da pausa pergunta antes (Desistir ou Voltar). No primeiro minuto, e nos treinos, nada muda.',
            en: 'Giving up your official attempt after its first minute uses up the day’s attempt, and the game didn’t say so. Now the pause’s Give up asks first (Give up or Back). In the first minute, and in practice runs, nothing changes.',
            es: 'Rendirse en el intento oficial después del primer minuto gasta el intento del día, y el juego no avisaba. Ahora el Rendirse de la pausa pregunta antes (Rendirse o Volver). En el primer minuto, y en las prácticas, nada cambia.',
            fr: 'Abandonner la tentative officielle après sa première minute utilise la tentative du jour, et le jeu ne le disait pas. Désormais, Abandonner dans la pause demande d’abord (Abandonner ou Retour). Pendant la première minute, et à l’entraînement, rien ne change.',
            zh: '正式挑戰進行超過一分鐘後放棄，會用掉當天的機會，而遊戲之前沒有提醒。現在暫停選單的「放棄」會先詢問（放棄或返回）。第一分鐘內以及練習時都不變。',
          },
        ],
      },
      {
        title: { pt: 'Shiny à sua escolha', en: 'Shiny of your choice', es: 'Shiny a tu elección', fr: 'Chromatique au choix', zh: '自選異色' },
        notes: [
          {
            pt: 'Sair da tela de escolha do shiny sem escolher um Pokémon nunca gastou a recompensa, mas o jogo não dizia isso. Agora ele avisa que a escolha fica guardada e pergunta se você quer continuar escolhendo ou escolher depois. Para voltar, é só abrir o Hall da Fama no lobby: o botão Shiny agora aparece lá para todo mundo que tem uma escolha guardada, apoiador ou não.',
            en: 'Leaving the shiny picker without choosing a Pokémon never used up the reward, but the game didn’t say so. Now it tells you your pick is saved and asks whether to keep choosing or choose later. To come back, open the Hall of Fame in the lobby: its Shiny button now shows for everyone with a saved pick, supporter or not.',
            es: 'Salir de la pantalla para elegir el shiny sin escoger un Pokémon nunca gastó la recompensa, pero el juego no lo decía. Ahora avisa que tu elección queda guardada y pregunta si quieres seguir eligiendo o elegir después. Para volver, abre el Salón de la Fama en el lobby: el botón Shiny ahora aparece ahí para todos los que tienen una elección guardada, sean patrocinadores o no.',
            fr: 'Quitter l’écran de choix du chromatique sans choisir de Pokémon n’a jamais consommé la récompense, mais le jeu ne le disait pas. Il précise maintenant que ton choix est gardé et demande si tu veux continuer à choisir ou choisir plus tard. Pour y revenir, ouvre le Panthéon à l’accueil : son bouton Shiny s’affiche désormais pour tous ceux qui ont un choix en attente, soutien ou non.',
            zh: '沒選寶可夢就離開自選異色畫面，其實從來不會用掉獎勵，只是遊戲沒有說明。現在會告訴你自選異色已保留，並詢問要繼續選擇還是稍後再選。想回來選時，打開大廳的名人堂即可：只要還有保留的自選異色，不論是不是贊助者，都會看到「異色」按鈕。',
          },
        ],
      },
      {
        title: { pt: 'Pressure e Unnerve', en: 'Pressure and Unnerve', es: 'Pressure y Unnerve', fr: 'Pressure et Unnerve', zh: 'Pressure 與 Unnerve' },
        notes: [
          {
            pt: 'As duas habilidades deixavam os inimigos próximos mais lentos, e no Rookidee a Pressure (a oculta) era só uma Unnerve mais fraca. Agora a Pressure tem um efeito só dela: inimigos a até 72 px causam 30% menos dano ao encostar em você, como a pressão que gasta o PP dos golpes nos jogos. A Unnerve continua como era (25% de velocidade a menos até 70 px). Isso vale para todo Pokémon com Pressure, inclusive os lendários que a têm como inata. Obrigado pela sugestão no Discord!',
            en: 'Both abilities slowed the foes nearby, and on Rookidee Pressure (the Hidden one) was just a weaker Unnerve. Pressure now has an effect of its own: foes within 72 px deal 30% less damage when they touch you, like the pressure that drains moves’ PP in the games. Unnerve stays as it was (25% less speed within 70 px). This holds for every Pokémon with Pressure, the legends that have it as their innate included. Thanks for the suggestion on Discord!',
            es: 'Las dos habilidades volvían más lentos a los enemigos cercanos, y en Rookidee la Pressure (la oculta) era solo una Unnerve más débil. Ahora la Pressure tiene un efecto propio: los enemigos a menos de 72 px hacen 30% menos daño al tocarte, como la presión que gasta los PP de los movimientos en los juegos. La Unnerve sigue como era (25% menos de velocidad a menos de 70 px). Vale para todo Pokémon con Pressure, incluidos los legendarios que la tienen como innata. ¡Gracias por la sugerencia en Discord!',
            fr: 'Les deux talents ralentissaient les ennemis proches, et chez Rookidee, Pressure (le talent caché) n’était qu’un Unnerve plus faible. Pressure a maintenant un effet à lui : les ennemis à moins de 72 px infligent 30% de dégâts en moins quand ils te touchent, comme la pression qui use les PP des capacités dans les jeux. Unnerve ne change pas (25% de vitesse en moins à moins de 70 px). C’est valable pour tout Pokémon avec Pressure, y compris les légendaires qui l’ont en inné. Merci pour la suggestion sur Discord !',
            zh: '這兩個特性原本都會讓附近的敵人變慢，在 Rookidee 身上，隱藏特性 Pressure 只是較弱的 Unnerve。現在 Pressure 有了自己的效果：72 px 內的敵人碰到你時造成的傷害降低30%，就像原作中消耗招式 PP 的壓迫感。Unnerve 維持原樣（70 px 內速度降低25%）。所有擁有 Pressure 的寶可夢都適用，包括以它為固有特性的傳說寶可夢。感謝在 Discord 提出建議！',
          },
        ],
      },
      {
        title: { pt: 'Lendários errantes', en: 'Roaming legendaries', es: 'Legendarios errantes', fr: 'Légendaires errants', zh: '遊蕩的傳說寶可夢' },
        notes: [
          {
            pt: 'Se Uxie, Mesprit, Azelf ou uma Força da Natureza (Tornadus, Thundurus, Landorus, Enamorus) aparecer shiny e escapar, ele volta shiny em qualquer partida em que aparecer de novo, até você capturá-lo. Depois da captura, a chance de shiny volta a ser a de sempre. Vale também sem conta, no aparelho.',
            en: 'If Uxie, Mesprit, Azelf or a Force of Nature (Tornadus, Thundurus, Landorus, Enamorus) shows up shiny and gets away, it comes back shiny in any run where it shows up again, until you catch it. Once caught, the shiny odds are back to the usual. It works without an account too, on the device.',
            es: 'Si Uxie, Mesprit, Azelf o una Fuerza de la Naturaleza (Tornadus, Thundurus, Landorus, Enamorus) aparece shiny y escapa, vuelve shiny en cualquier partida en la que aparezca de nuevo, hasta que lo captures. Después de la captura, la probabilidad de shiny vuelve a ser la de siempre. También funciona sin cuenta, en el dispositivo.',
            fr: 'Si Uxie, Mesprit, Azelf ou une Force de la Nature (Tornadus, Thundurus, Landorus, Enamorus) apparaît chromatique et s’enfuit, il revient chromatique dans toute partie où il réapparaît, jusqu’à ce que tu le captures. Une fois capturé, la chance de chromatique redevient la même qu’avant. Ça marche aussi sans compte, sur l’appareil.',
            zh: '如果 Uxie、Mesprit、Azelf 或自然力量（Tornadus、Thundurus、Landorus、Enamorus）以異色現身後逃走，之後只要牠再出現，在任何對局中都會是異色，直到你捕捉牠為止。捕捉之後，異色機率就回到平常。沒有帳號也一樣，記錄在裝置上。',
          },
        ],
      },
      {
        title: { pt: 'Golpes pedidos no Discord', en: 'Moves you asked for on Discord', es: 'Movimientos pedidos en Discord', fr: 'Capacités demandées sur Discord', zh: '在 Discord 許願的招式' },
        notes: [
          {
            pt: 'Water Gun e Hydro Pump miram sozinhos no inimigo mais próximo, como o Ember. Sem ninguém por perto, continuam saindo para onde você olha.',
            en: 'Water Gun and Hydro Pump aim at the nearest foe on their own, like Ember. With nobody in reach, they still go the way you face.',
            es: 'Water Gun e Hydro Pump apuntan solos al enemigo más cercano, como Ember. Si no hay nadie cerca, siguen saliendo hacia donde miras.',
            fr: 'Water Gun et Hydro Pump visent tout seuls l’ennemi le plus proche, comme Ember. Sans personne à portée, ils partent toujours dans la direction où tu regardes.',
            zh: 'Water Gun 和 Hydro Pump 會像 Ember 一樣自動瞄準最近的敵人。附近沒有敵人時，依然朝你面向的方向發射。',
          },
          {
            pt: 'Gardevoir aprende Hyper Voice, um golpe Normal para o Pixilate do Mega Gardevoir turbinar.',
            en: 'Gardevoir learns Hyper Voice, a Normal move for Mega Gardevoir’s Pixilate to power up.',
            es: 'Gardevoir aprende Hyper Voice, un movimiento Normal para que el Pixilate de Mega Gardevoir lo potencie.',
            fr: 'Gardevoir apprend Hyper Voice, une capacité Normal que le Pixilate de Mega Gardevoir renforce.',
            zh: 'Gardevoir 現在能學會 Hyper Voice，一招讓 Mega Gardevoir 的 Pixilate 強化的一般系招式。',
          },
          {
            pt: 'Roselia aprende Solar Beam, para combinar com o Weather Ball e o sol, e a linha da Budew pode escolher Chlorophyll no lugar de Poison Point.',
            en: 'Roselia learns Solar Beam, to go with Weather Ball and the sun, and Budew’s line can pick Chlorophyll in place of Poison Point.',
            es: 'Roselia aprende Solar Beam, para combinar con Weather Ball y el sol, y la línea de Budew puede elegir Chlorophyll en lugar de Poison Point.',
            fr: 'Roselia apprend Solar Beam, pour aller avec Weather Ball et le soleil, et la lignée de Budew peut choisir Chlorophyll à la place de Poison Point.',
            zh: 'Roselia 現在能學會 Solar Beam，搭配 Weather Ball 與晴天；Budew 一族的特性可以選 Chlorophyll，取代 Poison Point。',
          },
          {
            pt: 'Zygarde aprende Bonemerang, que evolui em Thousand Arrows com a Soft Sand: agora ele também é um golpe, não só o especial do Mega. E no Mega Zygarde o Core Enforcer sai como Nihil Light, um raio de luz até a multidão que atravessa tudo, até as proteções.',
            en: 'Zygarde learns Bonemerang, which evolves into Thousand Arrows with Soft Sand: it’s now a move too, not only the Mega’s special. And as Mega Zygarde, Core Enforcer comes out as Nihil Light, a beam of light at the crowd that goes through everything, wards included.',
            es: 'Zygarde aprende Bonemerang, que evoluciona en Thousand Arrows con la Soft Sand: ahora también es un movimiento, no solo el especial de la Mega. Y en Mega Zygarde, Core Enforcer sale como Nihil Light, un rayo de luz hacia la multitud que lo atraviesa todo, incluso las protecciones.',
            fr: 'Zygarde apprend Bonemerang, qui évolue en Thousand Arrows avec le Soft Sand : c’est maintenant aussi une capacité, pas seulement le spécial de la Méga. Et en Mega Zygarde, Core Enforcer part en Nihil Light, un rayon de lumière vers la foule qui traverse tout, protections comprises.',
            zh: 'Zygarde 現在能學會 Bonemerang，帶著 Soft Sand 會進化成 Thousand Arrows：它不再只是超級進化的必殺技，也是一般招式。Mega Zygarde 的 Core Enforcer 會改為 Nihil Light：射向敵群的光束，貫穿一切，連防護也擋不住。',
          },
          {
            pt: 'Os golpes de proteção (Protect, Needle Arm, Magic Coat, Iron Defense, Iron Head, Obstruct) agora duram até 60% da recarga, e não 40%: cada upgrade de duração deles vale de verdade. Iron Head começa mais curto (1.5s, +0.2s em dois upgrades), mas no máximo dura mais que antes. Light Clay e Quick Claw continuam sem emendar uma proteção na outra.',
            en: 'Protection moves (Protect, Needle Arm, Magic Coat, Iron Defense, Iron Head, Obstruct) now last up to 60% of their cooldown, not 40%: each of their duration upgrades really counts. Iron Head starts shorter (1.5s, +0.2s in two upgrades), but lasts longer than before at its max. Light Clay and Quick Claw still never chain one protection into the next.',
            es: 'Los movimientos de protección (Protect, Needle Arm, Magic Coat, Iron Defense, Iron Head, Obstruct) ahora duran hasta el 60% de su recarga, no el 40%: cada mejora de duración cuenta de verdad. Iron Head empieza más corto (1.5s, +0.2s en dos mejoras), pero al máximo dura más que antes. Light Clay y Quick Claw siguen sin encadenar una protección con la siguiente.',
            fr: 'Les capacités de protection (Protect, Needle Arm, Magic Coat, Iron Defense, Iron Head, Obstruct) durent maintenant jusqu’à 60% de leur recharge, et non 40% : chacune de leurs améliorations de durée compte vraiment. Iron Head commence plus court (1.5s, +0.2s en deux améliorations), mais dure plus longtemps qu’avant à son maximum. Light Clay et Quick Claw n’enchaînent toujours pas une protection sur la suivante.',
            zh: '保護類招式（Protect、Needle Arm、Magic Coat、Iron Defense、Iron Head、Obstruct）現在最多持續冷卻時間的60%，而不是40%：每次延長持續時間的升級都真的有用。Iron Head 一開始較短（1.5秒，兩次升級各+0.2秒），但滿級時比以前更久。Light Clay 和 Quick Claw 依然無法讓保護接連不斷。',
          },
        ],
      },
      {
        title: { pt: 'TMs de Ghost, Grass e Poison', en: 'Ghost, Grass and Poison TMs', es: 'MT de Ghost, Grass y Poison', fr: 'CT Ghost, Grass et Poison', zh: 'Ghost、Grass 和 Poison 的招式學習器' },
        notes: [
          {
            pt: 'Três TMs novas na prateleira do Kecleon, exclusivas da loja e sempre à venda pelo mesmo preço das outras exclusivas: Shadow Ball (Ghost), uma bola de sombra que persegue os inimigos e pode marcá-los; Energy Ball (Grass), que explode no primeiro inimigo e fere quem está em volta; e Clear Smog (Poison), uma nuvem que pousa no maior grupo e envenena. Com elas dá para planejar Nightmare, Grass Pledge e Water Pledge sem depender da sorte.',
            en: 'Three new TMs on Kecleon’s shelf, shop exclusives always on sale at the same price as the other exclusives: Shadow Ball (Ghost), a ball of shadow that homes in on foes and may mark them; Energy Ball (Grass), which bursts on the first foe and hurts the ones around it; and Clear Smog (Poison), a cloud that settles on the biggest crowd and poisons. With them you can plan Nightmare, Grass Pledge and Water Pledge without leaving it to luck.',
            es: 'Tres MT nuevas en el estante de Kecleon, exclusivas de la tienda y siempre a la venta al mismo precio que las demás exclusivas: Shadow Ball (Ghost), una bola de sombra que persigue a los enemigos y puede marcarlos; Energy Ball (Grass), que estalla en el primer enemigo y hiere a los que están alrededor; y Clear Smog (Poison), una nube que se posa sobre el grupo más grande y envenena. Con ellas puedes planear Nightmare, Grass Pledge y Water Pledge sin depender de la suerte.',
            fr: 'Trois nouvelles CT sur l’étagère de Kecleon, exclusives à la boutique et toujours en vente au même prix que les autres exclusives : Shadow Ball (Ghost), une boule d’ombre qui poursuit les ennemis et peut les marquer ; Energy Ball (Grass), qui éclate sur le premier ennemi et blesse ceux qui l’entourent ; et Clear Smog (Poison), un nuage qui se pose sur le plus grand groupe et empoisonne. Avec elles, tu peux prévoir Nightmare, Grass Pledge et Water Pledge sans compter sur la chance.',
            zh: 'Kecleon 的貨架上新增三張商店限定的招式學習器，一直都有賣，價格和其他限定招式學習器一樣：Shadow Ball（Ghost），會追蹤敵人並可能標記牠們的暗影球；Energy Ball（Grass），在第一個敵人身上爆開並傷害周圍的敵人；以及 Clear Smog（Poison），落在最大一群敵人身上並使其中毒的毒煙。有了它們，就能計畫 Nightmare、Grass Pledge 和 Water Pledge，不必再靠運氣。',
          },
        ],
      },
      {
        title: { pt: 'Várias builds no Dojo', en: 'Several builds at the Dojo', es: 'Varias builds en el Dojo', fr: 'Plusieurs builds au Dojo', zh: '道場可存多個配置' },
        notes: [
          {
            pt: 'O Dojo agora guarda até 5 builds por Pokémon, cada uma com o nome que você quiser (Ofensiva, Defensiva, Co-op…). Na nova aba Builds, carregue uma para comparar o dano nos alvos, escolha com ★ a que vale nas partidas, renomeie ou apague. A ★ BUILD nas cartas segue a escolhida. A build que você já tinha salva continua lá, como a escolhida.',
            en: 'The Dojo now keeps up to 5 builds per Pokémon, each named as you like (Offense, Defense, Co-op…). In the new Builds tab, load one to compare its damage on the dummies, pick with ★ the one your runs follow, rename or delete them. The ★ BUILD tag on cards follows the one picked. The build you already had saved is still there, as the picked one.',
            es: 'El Dojo ahora guarda hasta 5 builds por Pokémon, cada una con el nombre que quieras (Ofensiva, Defensiva, Co-op…). En la nueva pestaña Builds, carga una para comparar el daño en los blancos, elige con ★ la que vale en tus partidas, renómbralas o bórralas. La ★ BUILD de las cartas sigue la elegida. La build que ya tenías guardada sigue ahí, como la elegida.',
            fr: 'Le Dojo garde maintenant jusqu’à 5 builds par Pokémon, chacun avec le nom que tu veux (Offensif, Défensif, Coop…). Dans le nouvel onglet Builds, charge-en un pour comparer ses dégâts sur les cibles, choisis avec ★ celui de tes parties, renomme-les ou efface-les. Le ★ BUILD sur les cartes suit celui choisi. Le build que tu avais déjà sauvegardé est toujours là, comme celui choisi.',
            zh: '道場現在每隻寶可夢最多可存 5 個配置，名稱隨你取（進攻、防守、合作……）。在新的「配置」分頁中，可以載入一個配置在靶子上比較傷害，用 ★ 選出對局要用的那個，也能重新命名或刪除。卡片上的 ★ BUILD 會依照選中的配置。原本存好的配置仍然保留，並設為選中的那個。',
          },
        ],
      },
      {
        title: { pt: 'Lopunny aprende High Jump Kick', en: 'Lopunny learns High Jump Kick', es: 'Lopunny aprende High Jump Kick', fr: 'Lopunny apprend High Jump Kick', zh: 'Lopunny 學會 High Jump Kick' },
        notes: [
          {
            pt: 'A Mega Lopunny dá +30% de dano aos golpes Lutadores, mas a linha da Buneary não tinha nenhum. Agora a Lopunny pode aprender High Jump Kick, que salta até o inimigo mais próximo e cai num chute, e o bônus da Mega vale para ele. Na Lopunny, um chute que não acerta ninguém não vira queda. Obrigado pelo pedido!',
            en: 'Mega Lopunny gives Fighting moves +30% damage, but Buneary’s line had none. Lopunny can now learn High Jump Kick, which leaps onto the nearest foe and lands in a kick, and the Mega’s bonus applies to it. On Lopunny, a kick that lands on nothing doesn’t crash. Thanks for the request!',
            es: 'La Mega Lopunny da +30% de daño a los movimientos de tipo Lucha, pero la línea de Buneary no tenía ninguno. Ahora Lopunny puede aprender High Jump Kick, que salta hacia el enemigo más cercano y cae con una patada, y el bonus de la Mega se aplica a él. En Lopunny, una patada que no le da a nadie no se estrella. ¡Gracias por el pedido!',
            fr: 'Mega Lopunny donne +30% de dégâts aux capacités de type Combat, mais la lignée de Buneary n’en avait aucune. Lopunny peut maintenant apprendre High Jump Kick, qui bondit sur l’ennemi le plus proche et retombe en coup de pied, et le bonus de la Méga s’y applique. Chez Lopunny, un coup de pied qui ne touche personne ne s’écrase pas. Merci pour la demande !',
            zh: 'Mega Lopunny 讓格鬥屬性招式的傷害提高30%，但 Buneary 一族原本沒有任何格鬥招式。現在 Lopunny 可以學會 High Jump Kick：跳向最近的敵人並以飛踢落下，Mega 的加成也適用於這一招。Lopunny 踢空時不會摔落。感謝玩家的提議！',
          },
        ],
      },
      {
        title: { pt: 'Aqua Cutter', en: 'Aqua Cutter', es: 'Aqua Cutter', fr: 'Aqua Cutter', zh: 'Aqua Cutter' },
        notes: [
          {
            pt: 'Evoluir o Water Shuriken com o Quick Claw deixava o golpe mais fraco: as lâminas do Aqua Cutter saíam em leque sem mirar em ninguém e erravam quem estava sozinho. Agora cada lâmina escolhe um inimigo, persegue e corta ele por um instante antes de voltar, e o golpe ficou mais rápido (1 s) e com 4 lâminas desde o nível 1. No nível 1 ele já causa mais dano que o Water Shuriken no máximo, em qualquer um dos caminhos, tanto num chefe quanto na horda. Obrigado a quem avisou!',
            en: 'Evolving Water Shuriken with the Quick Claw made the move weaker: Aqua Cutter’s blades fanned out without aiming at anyone and missed a lone foe. Now each blade picks a foe, chases it and cuts it for a moment before spinning back, and the move is faster (1 s) with 4 blades from level 1. At level 1 it already deals more damage than a maxed Water Shuriken on any of its paths, against a boss and against the horde. Thanks to the player who reported it!',
            es: 'Evolucionar el Water Shuriken con la Quick Claw dejaba el movimiento más débil: las cuchillas del Aqua Cutter salían en abanico sin apuntar a nadie y fallaban a quien estaba solo. Ahora cada cuchilla elige un enemigo, lo persigue y lo corta un instante antes de volver, y el movimiento es más rápido (1 s) y tiene 4 cuchillas desde el nivel 1. En el nivel 1 ya hace más daño que el Water Shuriken al máximo, en cualquiera de sus caminos, tanto contra un jefe como contra la horda. ¡Gracias a quien lo avisó!',
            fr: 'Faire évoluer Water Shuriken avec la Quick Claw rendait la capacité plus faible : les lames d’Aqua Cutter partaient en éventail sans viser personne et rataient un ennemi seul. Désormais, chaque lame choisit un ennemi, le poursuit et le découpe un instant avant de revenir, et la capacité est plus rapide (1 s) avec 4 lames dès le niveau 1. Au niveau 1, elle inflige déjà plus de dégâts qu’un Water Shuriken au max, quel que soit son chemin, contre un boss comme contre la horde. Merci à celui ou celle qui l’a signalé !',
            zh: '用 Quick Claw 讓 Water Shuriken 進化後，招式反而變弱：Aqua Cutter 的刀刃呈扇形飛出，沒有瞄準任何人，打不中落單的敵人。現在每片刀刃都會選定一個敵人，追上去切割片刻再飛回來，招式也變得更快（1 秒），從 1 級起就有 4 片刀刃。1 級時，無論 Water Shuriken 走的是哪條路線，它的傷害都已經超過滿級的 Water Shuriken，對頭目和對大群敵人都一樣。感謝回報的玩家！',
          },
        ],
      },
      {
        title: { pt: 'Pingentes do Icicle Crash à vista', en: 'Icicle Crash’s icicles in sight', es: 'Los carámbanos de Icicle Crash a la vista', fr: 'Les stalactites d’Icicle Crash bien visibles', zh: '看得見的 Icicle Crash 冰柱' },
        notes: [
          {
            pt: 'O Icicle Crash do Eiscue, do Beartic e do Arctozolt acertava os inimigos sem mostrar os pingentes caindo, no celular e no computador. Agora eles caem do alto e ficam cravados no chão por um instante, com contorno escuro, para aparecer também sobre a neve. O dano e a área do golpe não mudaram.',
            en: 'Eiscue’s, Beartic’s and Arctozolt’s Icicle Crash hit foes without showing the icicles fall, on phones and computers. Now they drop from above and stay stuck in the ground for a moment, with a dark outline so they show over snow too. The move’s damage and area haven’t changed.',
            es: 'El Icicle Crash de Eiscue, Beartic y Arctozolt golpeaba a los enemigos sin mostrar la caída de los carámbanos, en el celular y en la computadora. Ahora caen desde lo alto y quedan clavados en el suelo un instante, con un contorno oscuro para que también se vean sobre la nieve. El daño y el área del movimiento no cambiaron.',
            fr: 'L’Icicle Crash d’Eiscue, de Beartic et d’Arctozolt touchait les ennemis sans montrer la chute des stalactites, sur mobile et sur ordinateur. Désormais, elles tombent d’en haut et restent plantées dans le sol un instant, avec un contour foncé pour se voir aussi sur la neige. Les dégâts et la zone de la capacité n’ont pas changé.',
            zh: 'Eiscue、Beartic 和 Arctozolt 的 Icicle Crash 打中敵人時，畫面上看不到冰柱落下，手機和電腦都一樣。現在冰柱會從高處落下，並在地面上插一會兒，還加上了深色輪廓，在雪地上也看得清楚。招式的傷害和範圍沒有改變。',
          },
        ],
      },
      {
        title: { pt: 'Álbum de combinações', en: 'Combo album', es: 'Álbum de combinaciones', fr: 'Album des combinaisons', zh: '合體招式圖鑑' },
        notes: [
          {
            pt: 'Um pedido de vocês: um álbum com todos os golpes em dupla que você já montou. Cada página mostra o nome, o desenho, o que o golpe faz e todos os pares de golpes que você já uniu para chegar nele.',
            en: 'You asked for it: an album of every duo move you’ve made. Each page shows its name, its art, what the move does and every pair of moves you’ve fused to get there.',
            es: 'Ustedes lo pidieron: un álbum con todos los ataques en dúo que ya armaste. Cada página muestra el nombre, el dibujo, lo que hace el ataque y todos los pares de ataques que uniste para llegar a él.',
            fr: 'Vous l’avez demandé : un album de toutes les capacités duo que tu as réussies. Chaque page montre le nom, le dessin, l’effet de la capacité et toutes les paires de capacités que tu as fusionnées pour l’obtenir.',
            zh: '應大家的要求：一本收錄你融合過的所有合體招式的圖鑑。每一頁都會顯示名稱、圖案、招式效果，以及你用過的每一組招式。',
          },
          {
            pt: 'As combinações que faltam ficam escondidas: são 8 para descobrir, e o contador mostra quantas você já fez. O álbum abre pela Pokédex e, no celular, também pela aba Coleção.',
            en: 'The combos you’re missing stay hidden: there are 8 to discover, and a counter shows how many you’ve made. The album opens from the Pokédex and, on phones, from the Collection tab too.',
            es: 'Las combinaciones que faltan quedan ocultas: hay 8 por descubrir, y un contador muestra cuántas ya hiciste. El álbum se abre desde la Pokédex y, en el celular, también desde la pestaña Colección.',
            fr: 'Les combinaisons qui te manquent restent cachées : il y en a 8 à découvrir, et un compteur indique combien tu en as réussi. L’album s’ouvre depuis le Pokédex et, sur mobile, aussi depuis l’onglet Collection.',
            zh: '還沒做出的組合會保持隱藏：共有 8 個等你發現，計數器會顯示你已完成幾個。圖鑑可從寶可夢圖鑑打開，手機上也能從「收藏」分頁打開。',
          },
          {
            pt: 'A combinação entra no álbum na hora em que os golpes se unem, em qualquer partida, sozinho ou em co-op, mesmo que você não chegue ao fim. No Dojo não conta.',
            en: 'A combo enters the album the moment the moves fuse, in any run, solo or co-op, even if you never finish it. The Dojo doesn’t count.',
            es: 'La combinación entra en el álbum en el momento en que los ataques se unen, en cualquier partida, en solitario o en co-op, aunque no llegues al final. El Dojo no cuenta.',
            fr: 'Une combinaison entre dans l’album dès que les capacités fusionnent, dans n’importe quelle partie, en solo ou en coop, même si tu ne la termines pas. Le Dojo ne compte pas.',
            zh: '招式融合的那一刻，組合就會記入圖鑑：單人或合作對局都算，就算沒打完也算。道場不計入。',
          },
          {
            pt: 'O álbum começa vazio, porque o jogo não guardava as combinações das partidas antigas. Com uma conta, ele acompanha você em todos os aparelhos.',
            en: 'The album starts empty, since the game never kept the combos of past runs. With an account, it follows you on every device.',
            es: 'El álbum empieza vacío, porque el juego no guardaba las combinaciones de las partidas anteriores. Con una cuenta, te acompaña en todos tus dispositivos.',
            fr: 'L’album commence vide, car le jeu ne gardait pas les combinaisons des anciennes parties. Avec un compte, il te suit sur tous tes appareils.',
            zh: '圖鑑從空白開始，因為遊戲以前沒有記錄過去對局的組合。登入帳號後，它會在你的所有裝置上同步。',
          },
        ],
      },
      {
        title: { pt: 'Prêmios por capturar na Pokédex', en: 'Rewards for catching in the Pokédex', es: 'Premios por capturar en la Pokédex', fr: 'Récompenses de capture du Pokédex', zh: '圖鑑捕捉獎勵' },
        notes: [
          {
            pt: 'Um pedido de vocês: cada marco de captura da Pokédex Nacional dá um Presente Misterioso. Com 10%, 3 Lures; com 25%, ₽10.000; com 50%, 3 Quick Incubators; com 75%, ₽50.000; com 100%, o título Mestre da Pokédex.',
            en: 'You asked for it: each catch milestone of the National Dex gives a Mystery Gift. At 10%, 3 Lures; at 25%, ₽10,000; at 50%, 3 Quick Incubators; at 75%, ₽50,000; at 100%, the Pokédex Master title.',
            es: 'Ustedes lo pidieron: cada meta de captura de la Pokédex Nacional da un Regalo Misterioso. Con el 10%, 3 Lures; con el 25%, ₽10.000; con el 50%, 3 Quick Incubators; con el 75%, ₽50.000; con el 100%, el título Maestro(a) de la Pokédex.',
            fr: 'Vous l’avez demandé : chaque palier de capture du Pokédex National offre un Cadeau Mystère. À 10 %, 3 Lures ; à 25 %, ₽10 000 ; à 50 %, 3 Quick Incubators ; à 75 %, ₽50 000 ; à 100 %, le titre Maître du Pokédex.',
            zh: '應大家的要求：全國圖鑑的每個捕捉里程碑都會送出一份神秘禮物。10% 是 3 個 Lure；25% 是 ₽10,000；50% 是 3 個 Quick Incubator；75% 是 ₽50,000；100% 是稱號「圖鑑大師」。',
          },
          {
            pt: 'Se você já passou de algum marco, o presente dele já está esperando no lobby. Cada um vem uma vez só, mesmo que a Pokédex cresça depois.',
            en: 'If you’re already past a milestone, its gift is waiting in the lobby. Each one comes only once, even if the Pokédex grows later.',
            es: 'Si ya pasaste alguna meta, su regalo te espera en el lobby. Cada uno llega una sola vez, aunque la Pokédex crezca después.',
            fr: 'Si tu as déjà dépassé un palier, son cadeau t’attend dans le lobby. Chacun n’arrive qu’une fois, même si le Pokédex s’agrandit plus tard.',
            zh: '如果你已經超過某個里程碑，它的禮物就在大廳等你。每份禮物只會送一次，即使圖鑑之後變大也一樣。',
          },
          {
            pt: 'A Pokédex mostra quanto falta para o próximo marco e o que ele dá. Os Pokémon exclusivos de eventos contam se você tiver, mas não são necessários para os 100%.',
            en: 'The Pokédex shows how far the next milestone is and what it gives. Event-only Pokémon count if you have them, but you don’t need them for 100%.',
            es: 'La Pokédex muestra cuánto falta para la próxima meta y qué da. Los Pokémon exclusivos de eventos cuentan si los tienes, pero no hacen falta para el 100%.',
            fr: 'Le Pokédex indique où en est le prochain palier et ce qu’il offre. Les Pokémon exclusifs aux événements comptent si tu les as, mais ils ne sont pas nécessaires pour les 100 %.',
            zh: '圖鑑會顯示距離下一個里程碑還差多少，以及獎勵內容。活動限定的寶可夢如果你有也算，但達成 100% 不需要牠們。',
          },
        ],
      },
      {
        title: {
          pt: 'Partidas mais leves depois do Poké Realm',
          en: 'Lighter runs after the Poké Realm',
          es: 'Partidas más ligeras después del Poké Realm',
          fr: 'Parties plus légères après le Poké Realm',
          zh: '逛完 Poké Realm 後的對局更輕快',
        },
        notes: [
          {
            pt: 'O jogo guardava na memória os desenhos do Poké Realm, dos mini games, da Boutique e da Arena até você fechar a página, e eles acompanhavam todas as partidas seguintes. Agora eles saem da memória quando você começa uma partida ou um tempo depois de sair do lugar, e voltam quando você passar por lá de novo. Uma partida depois do passeio usa bem menos memória, o que ajuda principalmente em celulares e tablets.',
            en: 'The game kept the art of the Poké Realm, the mini games, the Boutique and the Arena in memory until you closed the page, and carried it through every run after that. Now it leaves memory when you start a run, or a while after you leave the place, and comes back when you visit again. A run after a stroll uses far less memory, which helps most on phones and tablets.',
            es: 'El juego guardaba en la memoria los dibujos del Poké Realm, los minijuegos, la Boutique y la Arena hasta que cerrabas la página, y los cargaba en todas las partidas siguientes. Ahora salen de la memoria cuando empiezas una partida o un rato después de irte del lugar, y vuelven cuando pasas por allí otra vez. Una partida después del paseo usa mucha menos memoria, lo que ayuda sobre todo en celulares y tablets.',
            fr: 'Le jeu gardait en mémoire les dessins du Poké Realm, des mini-jeux, de la Boutique et de l’Arène jusqu’à la fermeture de la page, et les traînait dans toutes les parties suivantes. Désormais, ils quittent la mémoire quand tu lances une partie ou un moment après que tu as quitté le lieu, et reviennent quand tu y repasses. Une partie après la balade utilise bien moins de mémoire, ce qui aide surtout sur mobile et tablette.',
            zh: '以前遊戲會把 Poké Realm、小遊戲、精品服飾店和競技場的圖像一直留在記憶體裡，直到你關閉頁面為止，之後的每場對局都得帶著它們。現在開始對局時，或離開那個地方一陣子後，這些圖像就會離開記憶體，等你再次造訪時才重新畫出來。逛完之後再玩的對局會少用很多記憶體，對手機和平板的幫助最大。',
          },
        ],
      },
      {
        title: {
          pt: 'Servidor mais folgado nos horários de pico',
          en: 'A roomier server at peak hours',
          es: 'Servidor más holgado en las horas pico',
          fr: 'Un serveur plus à l’aise aux heures de pointe',
          zh: '尖峰時段伺服器更順暢',
        },
        notes: [
          {
            pt: 'Em algumas noites, o servidor ficou lento por vários minutos: o Safári parava, partidas demoravam a ser registradas e o Poké Realm dizia que estava cheio. Parte disso vinha da contagem da meta da comunidade, que o servidor refazia várias vezes ao mesmo tempo. Agora ele faz uma contagem por vez e mostra o último número enquanto a próxima termina.',
            en: 'On some nights the server slowed down for several minutes: the Safari stalled, runs took a while to be recorded and the Poké Realm said it was full. Part of it came from counting the community goal, which the server redid many times at once. Now it counts once at a time and shows the last number while the next count finishes.',
            es: 'Algunas noches el servidor se puso lento durante varios minutos: el Safari se detenía, las partidas tardaban en registrarse y el Poké Realm decía que estaba lleno. Parte de eso venía del conteo de la meta de la comunidad, que el servidor rehacía muchas veces a la vez. Ahora hace un conteo a la vez y muestra el último número mientras termina el siguiente.',
            fr: 'Certains soirs, le serveur a ralenti pendant plusieurs minutes : le Safari se figeait, les parties mettaient du temps à être enregistrées et le Poké Realm se disait plein. Une partie venait du décompte de l’objectif communautaire, que le serveur refaisait plusieurs fois en même temps. Désormais, il compte une fois à la fois et affiche le dernier chiffre pendant que le suivant se termine.',
            zh: '有幾個晚上，伺服器會變慢好幾分鐘：狩獵地帶卡住、對局要等很久才記錄，Poké Realm 還顯示人數已滿。部分原因是社群目標的計數，伺服器會同時重算好幾次。現在一次只算一次，下一次算完之前先顯示上一個數字。',
          },
          {
            pt: 'Quando o Poké Realm não consegue confirmar sua conta a tempo, a mensagem agora diz isso e pede para tentar de novo em instantes, em vez de dizer que o servidor está cheio.',
            en: 'When the Poké Realm can’t confirm your account in time, the message now says so and asks you to try again in a moment, instead of saying the server is full.',
            es: 'Cuando el Poké Realm no logra confirmar tu cuenta a tiempo, el mensaje ahora lo dice y pide intentarlo de nuevo en un momento, en vez de decir que el servidor está lleno.',
            fr: 'Quand le Poké Realm n’arrive pas à confirmer ton compte à temps, le message le dit maintenant et te demande de réessayer dans un instant, au lieu d’annoncer que le serveur est plein.',
            zh: '當 Poké Realm 無法及時確認你的帳號時，訊息現在會直接說明，並請你稍後再試，而不是說伺服器已滿。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-12-13',
    title: {
      pt: 'Apagador de golpes e TMs de clima',
      en: 'Move Deleter and weather TMs',
      es: 'Borrador de movimientos y MT de clima',
      fr: 'Effaceur de capacités et CT de météo',
      zh: '招式刪除與天氣招式學習器',
    },
    highlights: [
      {
        pt: 'No Chalé do Delibird, o fogo da lareira agora queima só sobre a lenha.',
        en: 'At Delibird’s Chalet, the hearth’s fire now burns only over the logs.',
        es: 'En el Chalet de Delibird, el fuego de la chimenea ahora arde solo sobre los leños.',
        fr: 'Au Chalet de Delibird, le feu de la cheminée brûle maintenant seulement sur les bûches.',
        zh: '在 Delibird 的小木屋裡，壁爐的火現在只會在木柴上燃燒。',
      },
      {
        pt: 'Apagador de golpes: dos 10:00 em diante, gaste uma carga de Esquecer na tela de nível para apagar um golpe e abrir espaço para outro.',
        en: 'Move Deleter: from 10:00 on, spend a Forget charge on the level-up screen to delete a move and make room for another.',
        es: 'Borrador de movimientos: desde el minuto 10:00, gasta una carga de Olvidar en la pantalla de nivel para borrar un movimiento y hacer espacio para otro.',
        fr: 'Effaceur de capacités : à partir de 10:00, dépense une charge d’Oublier sur l’écran de niveau pour effacer une capacité et faire de la place pour une autre.',
        zh: '招式刪除：對局 10:00 之後，在升級畫面消耗 1 次遺忘，就能刪除一個招式，空出欄位給新招式。',
      },
      {
        pt: 'Duas TMs novas na loja do Kecleon, Sandstorm e Snow, e Thunder e Hurricane 30% mais fortes na chuva.',
        en: 'Two new TMs at Kecleon’s shop, Sandstorm and Snow, and Thunder and Hurricane deal 30% more damage in the rain.',
        es: 'Dos MT nuevas en la tienda de Kecleon, Sandstorm y Snow, y Thunder y Hurricane hacen 30% más de daño con lluvia.',
        fr: 'Deux nouvelles CT dans la boutique de Kecleon, Sandstorm et Snow, et Thunder et Hurricane font 30% de dégâts en plus sous la pluie.',
        zh: 'Kecleon 的商店新增兩張招式學習器：Sandstorm 和 Snow；Thunder 和 Hurricane 在下雨時傷害+30%。',
      },
      {
        pt: 'No Poké Realm, passeie com a forma evoluída do seu parceiro: o botão Andar como (V) escolhe a forma.',
        en: 'In the Poké Realm, walk as your partner’s evolved form: the Walk as button (V) picks the form.',
        es: 'En el Poké Realm, pasea con la forma evolucionada de tu compañero: el botón Pasear como (V) elige la forma.',
        fr: 'Dans le Poké Realm, promène-toi sous la forme évoluée de ton partenaire : le bouton Se promener en (V) choisit la forme.',
        zh: '在 Poké Realm 可以用夥伴的進化型散步：「散步形態」按鈕（V）可以選擇形態。',
      },
      {
        pt: 'Os clarões de tela cheia ficaram bem mais suaves e curtos, e um aviso mostra onde reduzi-los de vez.',
        en: 'Full-screen flashes are much softer and shorter, and a tip shows where to reduce them for good.',
        es: 'Los destellos de pantalla completa son mucho más suaves y cortos, y un aviso muestra dónde reducirlos.',
        fr: 'Les flashs plein écran sont bien plus doux et plus courts, et un message indique où les réduire pour de bon.',
        zh: '全螢幕閃光弱很多、也更短，還有提示告訴你在哪裡把它們調成減少。',
      },
      {
        pt: 'E mais correções: o Tri Attack não trava mais o celular, o Paldean Tauros mostra a raça no Lv 20, a Tera Shard não troca o tipo Tera sem querer e o Iron Fist fortalece Wicked Blow, Double Iron Bash e Headlong Rush.',
        en: 'And more fixes: Tri Attack no longer lags phones, Paldean Tauros shows its breed at Lv 20, a Tera Shard no longer switches your Tera type by accident and Iron Fist boosts Wicked Blow, Double Iron Bash and Headlong Rush.',
        es: 'Y más correcciones: Tri Attack ya no traba el celular, Paldean Tauros muestra su raza en el Nv. 20, un teralito ya no cambia tu teratipo sin querer e Iron Fist potencia Wicked Blow, Double Iron Bash y Headlong Rush.',
        fr: 'Et d’autres corrections : Tri Attack ne fait plus ramer les mobiles, Paldean Tauros révèle sa race au N. 20, un Téra-Éclat ne change plus ton type Téra par accident et Iron Fist renforce Wicked Blow, Double Iron Bash et Headlong Rush.',
        zh: '還有更多修正：Tri Attack 不再讓手機卡頓，Paldean Tauros 會在 Lv 20 顯現品種，太晶碎塊不會再不小心換掉你的太晶屬性，Iron Fist 也會強化 Wicked Blow、Double Iron Bash 和 Headlong Rush。',
      },
    ],
    changes: [
      {
        title: { pt: 'Apagador de golpes', en: 'Move Deleter', es: 'Borrador de movimientos', fr: 'Effaceur de capacités', zh: '招式刪除' },
        notes: [
          {
            pt: 'Dos 10:00 de partida em diante, a tela de nível tem o botão Apagar golpe: gaste 1 carga de Esquecer para apagar um golpe que você já tem e abrir espaço para um golpe novo. O golpe apagado não volta mais nas ofertas daquela partida. O golpe próprio da espécie e o seu último golpe não podem ser apagados.',
            en: 'From 10:00 into a run, the level-up screen has a Delete move button: spend 1 Forget charge to delete a move you already have and make room for a new one. The deleted move won’t be offered again that run. Your species’ own move and your last move can’t be deleted.',
            es: 'Desde el minuto 10:00 de la partida, la pantalla de nivel tiene el botón Borrar movimiento: gasta 1 carga de Olvidar para borrar un movimiento que ya tienes y hacer espacio para uno nuevo. El movimiento borrado no vuelve a las ofertas de esa partida. El movimiento propio de la especie y tu último movimiento no se pueden borrar.',
            fr: 'À partir de 10:00 de partie, l’écran de niveau a un bouton Effacer une capacité : dépense 1 charge d’Oublier pour effacer une capacité que tu as déjà et faire de la place pour une nouvelle. La capacité effacée n’est plus proposée de la partie. La capacité propre à l’espèce et ta dernière capacité ne peuvent pas être effacées.',
            zh: '對局進行到 10:00 之後，升級畫面會出現「刪除招式」按鈕：消耗 1 次遺忘，就能刪除一個已經學會的招式，空出欄位給新招式。被刪除的招式在這局不會再出現在選項中。寶可夢自己的招式和你的最後一個招式不能刪除。',
          },
        ],
      },
      {
        title: { pt: 'TMs de clima', en: 'Weather TMs', es: 'MT de clima', fr: 'CT de météo', zh: '天氣招式學習器' },
        notes: [
          {
            pt: 'Duas TMs novas na prateleira do Kecleon, exclusivas da loja como Rain Dance e Sunny Day: Sandstorm chama uma tempestade de areia e Snow chama a neve, por cima do clima da partida. Pedras ou granizo caem nos inimigos à sua volta, e o mundo ataca com Rock Slide ou granizo.',
            en: 'Two new TMs on Kecleon’s shelf, shop exclusives like Rain Dance and Sunny Day: Sandstorm calls a sandstorm and Snow calls snow, over the run’s weather. Rocks or hail fall on the foes around you, and the world attacks with Rock Slide or hail.',
            es: 'Dos MT nuevas en el estante de Kecleon, exclusivas de la tienda como Rain Dance y Sunny Day: Sandstorm llama una tormenta de arena y Snow llama la nieve, por encima del clima de la partida. Caen piedras o granizo sobre los enemigos a tu alrededor, y el mundo ataca con Rock Slide o granizo.',
            fr: 'Deux nouvelles CT sur l’étagère de Kecleon, exclusives à la boutique comme Rain Dance et Sunny Day : Sandstorm appelle une tempête de sable et Snow appelle la neige, par-dessus la météo de la partie. Des rochers ou de la grêle tombent sur les ennemis autour de toi, et le monde attaque avec Rock Slide ou de la grêle.',
            zh: 'Kecleon 的貨架上新增兩張商店限定的招式學習器，就像 Rain Dance 和 Sunny Day：Sandstorm 召喚沙暴，Snow 召喚下雪，蓋過本局的天氣。岩石或冰雹會落在你周圍的敵人身上，世界的攻擊也會變成 Rock Slide 或冰雹。',
          },
          {
            pt: 'Thunder e Hurricane ficam mais fortes na chuva: 30% a mais de dano, e Wildbolt Storm, a evolução do Thunder, também.',
            en: 'Thunder and Hurricane are stronger in the rain: 30% more damage, and so is Wildbolt Storm, Thunder’s evolution.',
            es: 'Thunder y Hurricane son más fuertes con lluvia: 30% más de daño, y también Wildbolt Storm, la evolución de Thunder.',
            fr: 'Thunder et Hurricane sont plus forts sous la pluie : 30% de dégâts en plus, tout comme Wildbolt Storm, l’évolution de Thunder.',
            zh: 'Thunder 和 Hurricane 在下雨時更強：傷害+30%，Thunder 的進化招式 Wildbolt Storm 也一樣。',
          },
        ],
      },
      {
        title: { pt: 'Passeie com seu parceiro evoluído', en: 'Walk with your evolved partner', es: 'Pasea con tu compañero evolucionado', fr: 'Promène-toi avec ton partenaire évolué', zh: '帶著進化後的夥伴散步' },
        notes: [
          {
            pt: 'No Poké Realm, o novo botão Andar como (V) escolhe com qual forma do seu parceiro você passeia: a primeira ou qualquer evolução que você já jogou ou capturou. Os outros treinadores veem a mesma forma, com a sua skin e o seu shiny, e a escolha fica salva para a próxima visita.',
            en: 'In the Poké Realm, the new Walk as button (V) picks which form of your partner you walk as: its first, or any evolution you’ve played or caught. Other trainers see the same form, with your skin and your shiny, and your pick is saved for your next visit.',
            es: 'En el Poké Realm, el nuevo botón Pasear como (V) elige con qué forma de tu compañero paseas: la primera o cualquier evolución que ya jugaste o capturaste. Los demás entrenadores ven la misma forma, con tu skin y tu shiny, y la elección queda guardada para tu próxima visita.',
            fr: 'Dans le Poké Realm, le nouveau bouton Se promener en (V) choisit la forme de ton partenaire : la première, ou toute évolution que tu as déjà jouée ou capturée. Les autres dresseurs voient la même forme, avec ta skin et ton chromatique, et ton choix est gardé pour ta prochaine visite.',
            zh: '在 Poké Realm，新的「散步形態」按鈕（V）可以選擇夥伴用哪個形態散步：最初的形態，或任何你玩過或捕捉過的進化型。其他訓練家會看到同一個形態，連同你的皮膚和異色，選擇也會保存到下次造訪。',
          },
        ],
      },
      {
        title: { pt: 'Clarões mais suaves', en: 'Softer flashes', es: 'Destellos más suaves', fr: 'Des flashs plus doux', zh: '閃光更柔和' },
        notes: [
          {
            pt: 'Os clarões de tela cheia (Alfa ou chefe furioso, fendas, Tera, Mega, evolução, ovos chocando) ficaram bem mais fracos e curtos, e nunca piscam mais de 3 vezes por segundo. Na primeira vez que um aparecer, um aviso mostra onde tirar de vez: Ajustes → Jogo → Clarões: Reduzidos. Quem já usa Reduzidos não vê diferença.',
            en: 'Full-screen flashes (an enraged Alpha or boss, rifts, Tera, Mega, evolving, hatching eggs) are now much dimmer and shorter, and never flash more than 3 times a second. The first time one shows, a tip tells you where to turn them off: Settings → Game → Flashes: Reduced. If you already use Reduced, nothing changes.',
            es: 'Los destellos de pantalla completa (Alfa o jefe furioso, grietas, Tera, Mega, evolución, huevos eclosionando) ahora son mucho más suaves y cortos, y nunca parpadean más de 3 veces por segundo. La primera vez que aparece uno, un aviso te muestra dónde quitarlos: Ajustes → Juego → Destellos: Reducidos. Si ya usas Reducidos, nada cambia.',
            fr: 'Les flashs plein écran (Alpha ou boss enragé, failles, Téra, Méga, évolution, éclosion) sont désormais bien plus doux et plus courts, et ne clignotent jamais plus de 3 fois par seconde. La première fois qu’un flash apparaît, un message indique où les couper : Réglages → Jeu → Flashs : Réduits. Si tu utilises déjà Réduits, rien ne change.',
            zh: '全螢幕閃光（暴怒的頭目或首領、裂縫、太晶化、超級進化、進化、孵蛋）現在弱很多、也更短，每秒閃爍絕不超過 3 次。第一次出現閃光時，會有提示告訴你在哪裡關掉：設定 → 遊戲 → 閃光：減少。已經使用「減少」的玩家不會有任何改變。',
          },
        ],
      },
      {
        title: { pt: 'Pequenas melhorias', en: 'Small improvements', es: 'Pequeñas mejoras', fr: 'Petites améliorations', zh: '小改進' },
        notes: [
          {
            pt: 'O Exp. Share no chão agora aparece no minimapa e com uma seta na borda da tela, até alguém pegá-lo: fica fácil achá-lo no meio da confusão do fim da partida.',
            en: 'An Exp. Share on the ground now shows on the minimap and with an arrow at the edge of the screen until someone takes it: easy to find in the late-run chaos.',
            es: 'El Exp. Share en el suelo ahora aparece en el minimapa y con una flecha en el borde de la pantalla hasta que alguien lo recoja: es fácil encontrarlo en el caos del final de la partida.',
            fr: 'Un Exp. Share au sol apparaît maintenant sur la mini-carte, avec une flèche au bord de l’écran, jusqu’à ce que quelqu’un le ramasse : facile à retrouver dans le chaos de fin de partie.',
            zh: '掉在地上的 Exp. Share 現在會顯示在小地圖上，畫面邊緣也有箭頭指引，直到有人撿起為止：對局後段再混亂也找得到。',
          },
          {
            pt: 'Companheiros shiny agora brilham como o seu Pokémon shiny. Não curtiu? Ajustes > Jogo > Brilho shiny desliga o brilho dos Pokémon dos jogadores e dos companheiros.',
            en: 'Shiny companions now sparkle like your shiny Pokémon. Not a fan? Settings > Game > Shiny sparkle turns it off for the players’ Pokémon and companions.',
            es: 'Los compañeros shiny ahora brillan como tu Pokémon shiny. ¿No te gusta? Ajustes > Juego > Brillo shiny apaga el brillo de los Pokémon de los jugadores y de los compañeros.',
            fr: 'Les compagnons chromatiques scintillent maintenant comme ton Pokémon chromatique. Pas fan ? Réglages > Jeu > Éclat chromatique l’éteint pour les Pokémon des joueurs et les compagnons.',
            zh: '異色的跟隨寶可夢現在會像你的異色寶可夢一樣閃閃發光。不喜歡？設定 > 遊戲 > 異色閃光可以關掉玩家寶可夢和跟隨寶可夢的閃光。',
          },
          {
            pt: 'O botão Aleatório da escolha de parceiro agora também funciona no controle (Y, ou △), além do R no teclado e do toque.',
            en: 'The partner select’s Random button now works on a gamepad too (Y, or △), besides R on the keyboard and a tap.',
            es: 'El botón Aleatorio de la selección de compañero ahora también funciona con mando (Y, o △), además de la R del teclado y del toque.',
            fr: 'Le bouton Hasard du choix du partenaire marche maintenant aussi à la manette (Y, ou △), en plus de R au clavier et du tactile.',
            zh: '夥伴選擇畫面的「隨機」按鈕現在也能用手把操作（Y 或 △），鍵盤的 R 和觸控也照樣可用。',
          },
        ],
      },
      {
        title: { pt: 'Fragmentos Tera', en: 'Tera Shards', es: 'Teralitos', fr: 'Téra-Éclats', zh: '太晶碎塊' },
        notes: [
          {
            pt: 'Vencer um chefe de perto ou com um golpe de investida (como U-turn) não troca mais o seu tipo Tera sem querer. Para trocar, fique parado um instante sobre o fragmento: um anel enche no chão e um aviso mostra qual tipo ele dá. Se o fragmento cair embaixo de você, saia de cima e volte.',
            en: 'Beating a boss up close or with a dashing move (like U-turn) no longer switches your Tera type by accident. To switch, stand still on the shard for a moment: a ring fills on the ground and a hint shows which type it gives. If the shard lands under you, step off and back on.',
            es: 'Vencer a un jefe de cerca o con un movimiento de embestida (como U-turn) ya no cambia tu teratipo sin querer. Para cambiarlo, quédate quieto un momento sobre el teralito: un anillo se llena en el suelo y un aviso muestra qué tipo da. Si el teralito cae debajo de ti, sal y vuelve a pisarlo.',
            fr: 'Vaincre un boss au corps à corps ou avec une attaque qui fonce (comme U-turn) ne change plus votre type Téra par accident. Pour en changer, restez immobile un instant sur l’éclat : un anneau se remplit au sol et un message indique le type qu’il donne. Si l’éclat tombe sous vous, sortez-en et revenez dessus.',
            zh: '近身擊敗頭目，或用衝刺類招式（例如 U-turn）擊敗頭目時，不會再不小心換掉你的太晶屬性。想更換時，在碎塊上站著不動一下：地上的圓環會填滿，提示也會顯示它給的屬性。如果碎塊掉在你腳下，先離開再站回去。',
          },
        ],
      },
      {
        title: { pt: 'Iron Fist', en: 'Iron Fist', es: 'Iron Fist', fr: 'Iron Fist', zh: 'Iron Fist' },
        notes: [
          {
            pt: 'Iron Fist agora fortalece Wicked Blow, Double Iron Bash e Headlong Rush, que contam como soco e mostram o ícone da habilidade.',
            en: 'Iron Fist now boosts Wicked Blow, Double Iron Bash and Headlong Rush: they count as punches and show the Ability’s icon.',
            es: 'Iron Fist ahora potencia Wicked Blow, Double Iron Bash y Headlong Rush: cuentan como puñetazo y muestran el ícono de la habilidad.',
            fr: 'Iron Fist renforce désormais Wicked Blow, Double Iron Bash et Headlong Rush : ils comptent comme des coups de poing et affichent l’icône du talent.',
            zh: 'Iron Fist 現在會強化 Wicked Blow、Double Iron Bash 和 Headlong Rush：它們算作拳擊招式，並會顯示特性圖示。',
          },
        ],
      },
      {
        title: { pt: 'Duelos de Cobalion, Terrakion e Virizion', en: 'Cobalion, Terrakion and Virizion duels', es: 'Duelos de Cobalion, Terrakion y Virizion', fr: 'Duels de Cobalion, Terrakion et Virizion', zh: 'Cobalion、Terrakion 與 Virizion 的決鬥' },
        notes: [
          {
            pt: 'Ficar parado no círculo de Cobalion, Terrakion ou Virizion, shiny ou não, agora sempre começa o duelo. Antes, um círculo que aparecia perto da chegada de um chefe ficava na tela sem começar; agora a lenda só espera enquanto ainda dá tempo de duelar.',
            en: 'Standing in Cobalion’s, Terrakion’s or Virizion’s circle, shiny or not, now always starts the duel. Before, a circle that showed up close to a boss’s arrival stayed on screen without starting; now the legend only waits while there’s still time to duel.',
            es: 'Quedarte quieto en el círculo de Cobalion, Terrakion o Virizion, shiny o no, ahora siempre inicia el duelo. Antes, un círculo que aparecía cerca de la llegada de un jefe se quedaba en pantalla sin empezar; ahora la leyenda solo espera mientras todavía hay tiempo para el duelo.',
            fr: 'Rester dans le cercle de Cobalion, Terrakion ou Virizion, chromatique ou non, lance maintenant toujours le duel. Avant, un cercle apparu juste avant l’arrivée d’un boss restait à l’écran sans jamais commencer ; désormais, la légende n’attend que tant qu’il reste le temps de se battre.',
            zh: '站在 Cobalion、Terrakion 或 Virizion 的圓圈裡（無論是否為異色），現在一定會開始決鬥。之前，在頭目即將到來時出現的圓圈會一直留在畫面上卻無法開始；現在傳說寶可夢只會在還來得及決鬥時等你。',
          },
        ],
      },
      {
        title: { pt: 'Cosmog e Cosmoem', en: 'Cosmog and Cosmoem', es: 'Cosmog y Cosmoem', fr: 'Cosmog et Cosmoem', zh: 'Cosmog 與 Cosmoem' },
        notes: [
          {
            pt: 'Com a conta conectada, o Cosmoem que virava um lendário que você já tinha voltava para a contagem antiga e não saía mais de Cosmoem. Agora ele recomeça como um Cosmog novo, e quem ficou preso evolui na próxima partida de 5 minutos ou mais.',
            en: 'With an account signed in, a Cosmoem that grew into a legend you already had went back to its old count and never left Cosmoem. Now a new Cosmog starts over, and if yours got stuck, it evolves on your next run of 5 minutes or more.',
            es: 'Con la cuenta conectada, el Cosmoem que se volvía un legendario que ya tenías regresaba al conteo anterior y nunca dejaba de ser Cosmoem. Ahora empieza de nuevo como un Cosmog nuevo, y si el tuyo se quedó atascado, evoluciona en tu próxima partida de 5 minutos o más.',
            fr: 'Avec un compte connecté, un Cosmoem qui devenait un légendaire déjà obtenu revenait à son ancien compte et restait Cosmoem pour toujours. Désormais, un nouveau Cosmog repart de zéro, et si le tien était bloqué, il évolue à ta prochaine partie de 5 minutes ou plus.',
            zh: '登入帳號時，進化成你已擁有的傳說寶可夢的 Cosmoem 會回到舊的場數，一直停在 Cosmoem。現在會由新的 Cosmog 從頭開始；如果你的卡住了，下一場 5 分鐘以上的對局就會進化。',
          },
          {
            pt: 'No fim de cada partida, o jogo diz se ela contou para o Cosmog, quantas partidas faltam e quantas foram de dia e de noite. O card do lobby também mostra quanto falta.',
            en: 'At the end of every run, the game tells you whether it counted for Cosmog, how many runs are left and how many were by day and by night. The lobby’s card shows what’s left too.',
            es: 'Al final de cada partida, el juego te dice si contó para Cosmog, cuántas partidas faltan y cuántas fueron de día y de noche. La tarjeta del lobby también muestra cuánto falta.',
            fr: 'À la fin de chaque partie, le jeu te dit si elle a compté pour Cosmog, combien de parties il reste et combien ont eu lieu de jour et de nuit. La carte du lobby montre aussi ce qu’il reste.',
            zh: '每場對局結束時，遊戲會告訴你這場有沒有算進 Cosmog、還差幾場，以及白天和晚上各打了幾場。大廳的卡片也會顯示還差多少。',
          },
        ],
      },
      {
        title: { pt: 'Desafio do dia', en: 'Daily Challenge', es: 'Desafío del día', fr: 'Défi du jour', zh: '每日挑戰' },
        notes: [
          {
            pt: 'Uma partida do desafio cujo resultado demorava a chegar ao servidor (conexão fraca, celular travando) podia ser perdida quando o jogo já pedia a próxima partida. Agora ela espera e entra no ranking do desafio.',
            en: 'A challenge run whose result was slow to reach the server (a weak connection, a phone stuttering) could be lost once the game asked for the next run. Now it waits and goes into the challenge ranking.',
            es: 'Una partida del desafío cuyo resultado tardaba en llegar al servidor (conexión débil, celular trabándose) podía perderse cuando el juego ya pedía la siguiente partida. Ahora espera y entra al ranking del desafío.',
            fr: 'Une partie du défi dont le résultat tardait à arriver au serveur (connexion faible, téléphone qui saccade) pouvait être perdue dès que le jeu demandait la partie suivante. Maintenant elle attend et entre dans le classement du défi.',
            zh: '挑戰對局的結果如果太慢送達伺服器（連線不穩、手機卡頓），在遊戲要求下一局時可能會遺失。現在它會等待，並列入挑戰排行榜。',
          },
          {
            pt: 'Quando uma partida não entra no ranking, ou a tentativa oficial não passa na verificação do servidor, o jogo agora diz por quê. E o Ranking aberto do resultado mostra o desafio do dia em que a partida começou, mesmo depois da meia-noite.',
            en: 'When a run doesn’t make it into the ranking, or the official attempt doesn’t pass the server’s check, the game now says why. And the Ranking opened from the results shows the challenge of the day the run started, even past midnight.',
            es: 'Cuando una partida no entra al ranking, o el intento oficial no pasa la verificación del servidor, el juego ahora dice por qué. Y el Ranking abierto desde el resultado muestra el desafío del día en que empezó la partida, incluso después de la medianoche.',
            fr: 'Quand une partie n’entre pas au classement, ou que la tentative officielle ne passe pas la vérification du serveur, le jeu dit maintenant pourquoi. Et le Classement ouvert depuis les résultats montre le défi du jour où la partie a commencé, même après minuit.',
            zh: '當一局沒有登上排行榜，或正式挑戰沒有通過伺服器的驗證時，遊戲現在會說明原因。從結算畫面開啟的排行榜，也會顯示對局開始那天的挑戰，即使已過午夜。',
          },
        ],
      },
      {
        title: { pt: 'Tri Attack sem travar', en: 'Tri Attack without the lag', es: 'Tri Attack sin trabarse', fr: 'Tri Attack sans ralentir', zh: 'Tri Attack 不再卡頓' },
        notes: [
          {
            pt: 'Com o Tri Attack forte, o jogo travava no celular: cada quadro desenhava os feixes do zero. Agora eles saem de um desenho pronto, e o Hydro Pump também ficou mais leve. Os golpes continuam iguais.',
            en: 'With a strong Tri Attack, the game lagged on phones: every frame drew its beams from scratch. Now they come from a ready drawing, and Hydro Pump got lighter too. The moves are the same as before.',
            es: 'Con un Tri Attack fuerte, el juego se trababa en el celular: cada cuadro dibujaba los rayos desde cero. Ahora salen de un dibujo listo, y Hydro Pump también quedó más ligero. Los movimientos siguen iguales.',
            fr: 'Avec un Tri Attack puissant, le jeu ramait sur mobile : chaque image redessinait ses rayons de zéro. Ils sortent maintenant d’un dessin tout prêt, et Hydro Pump est plus léger aussi. Les capacités restent les mêmes.',
            zh: '當 Tri Attack 變強時，遊戲在手機上會卡頓：每一格畫面都要從頭畫一次光束。現在光束直接取自畫好的圖，Hydro Pump 也變得更輕快。招式本身完全沒變。',
          },
        ],
      },
      {
        title: { pt: 'Menos memória nas lutas pesadas', en: 'Less memory in heavy fights', es: 'Menos memoria en las peleas pesadas', fr: 'Moins de mémoire dans les combats chargés', zh: '激烈戰鬥時更省記憶體' },
        notes: [
          {
            pt: 'Nas ondas de chefe com a tela cheia de ataques, o jogo agora tem um teto para a memória de desenho, menor no iPad e no celular, e solta primeiro o que não está na tela. Se o navegador apagar os desenhos, o seu Pokémon volta a aparecer sozinho em vez de ficar invisível.',
            en: 'In boss waves with the screen full of attacks, the game now has a ceiling on its drawing memory, lower on iPads and phones, and lets go of what’s off screen first. If the browser wipes the drawings, your Pokémon shows up again on its own instead of staying invisible.',
            es: 'En las oleadas de jefe con la pantalla llena de ataques, el juego ahora tiene un techo para la memoria de dibujo, más bajo en el iPad y el celular, y suelta primero lo que no está en pantalla. Si el navegador borra los dibujos, tu Pokémon vuelve a aparecer solo en vez de quedarse invisible.',
            fr: 'Dans les vagues de boss où l’écran déborde d’attaques, le jeu a maintenant un plafond pour sa mémoire de dessin, plus bas sur iPad et sur mobile, et libère d’abord ce qui est hors de l’écran. Si le navigateur efface les dessins, ton Pokémon réapparaît tout seul au lieu de rester invisible.',
            zh: '在滿畫面都是攻擊的頭目波次中，遊戲的繪圖記憶體現在有了上限，iPad 和手機上更低，並會先釋放畫面外的內容。如果瀏覽器清掉了畫面，你的寶可夢會自己重新出現，不會再隱形。',
          },
        ],
      },
      {
        title: { pt: 'Cascatas à vista', en: 'Waterfalls in sight', es: 'Cascadas a la vista', fr: 'Des cascades bien visibles', zh: '看得見的瀑布' },
        notes: [
          {
            pt: 'O Waterfall do Mega Gyarados agora aparece de verdade: as cascatas que avançam se veem no celular e no computador, e não só a sombra delas no chão. O mesmo vale para o Eruption do Mega Camerupt, o Inferno do Mega Chandelure e o Chilling Water do Mega Tatsugiri.',
            en: 'Mega Gyarados’ Waterfall now really shows: its rolling waterfalls are visible on phones and computers, not just their shadows on the ground. The same goes for Mega Camerupt’s Eruption, Mega Chandelure’s Inferno and Mega Tatsugiri’s Chilling Water.',
            es: 'El Waterfall de Mega Gyarados ahora sí se ve: las cascadas que avanzan aparecen en el celular y en la computadora, y no solo su sombra en el suelo. Lo mismo vale para el Eruption de Mega Camerupt, el Inferno de Mega Chandelure y el Chilling Water de Mega Tatsugiri.',
            fr: 'Le Waterfall de Mega Gyarados se voit enfin : ses cascades qui avancent apparaissent sur mobile et sur ordinateur, et pas seulement leur ombre au sol. Pareil pour l’Eruption de Mega Camerupt, l’Inferno de Mega Chandelure et le Chilling Water de Mega Tatsugiri.',
            zh: 'Mega Gyarados 的 Waterfall 終於看得見了：往前衝的瀑布在手機和電腦上都會出現，不再只剩地上的影子。Mega Camerupt 的 Eruption、Mega Chandelure 的 Inferno 和 Mega Tatsugiri 的 Chilling Water 也一樣。',
          },
        ],
      },
      {
        title: { pt: 'Diagonal no controle', en: 'Diagonals on a controller', es: 'Diagonal con mando', fr: 'Diagonales à la manette', zh: '手把斜向移動' },
        notes: [
          {
            pt: 'O analógico do controle volta a andar para onde você aponta. Perto de uma diagonal, o Pokémon andava ora na horizontal, ora na vertical, e a diagonal tremia; agora ele segue o ângulo do analógico. O direcional e o teclado continuam como estavam.',
            en: 'Your controller’s stick walks where you point it again. Near a diagonal, your Pokémon kept switching between walking sideways and walking up or down, and the diagonal shook; now it follows the stick’s angle. The D-pad and the keyboard work as before.',
            es: 'El stick del mando vuelve a caminar hacia donde apuntas. Cerca de una diagonal, el Pokémon caminaba a ratos en horizontal y a ratos en vertical, y la diagonal temblaba; ahora sigue el ángulo del stick. La cruceta y el teclado siguen como estaban.',
            fr: 'Le stick de la manette avance de nouveau là où tu le pointes. Près d’une diagonale, ton Pokémon alternait entre l’horizontale et la verticale, et la diagonale tremblait ; maintenant il suit l’angle du stick. La croix directionnelle et le clavier ne changent pas.',
            zh: '手把的類比搖桿又會照你指的方向走了。接近斜向時，寶可夢會一下橫著走、一下直著走，斜向移動一直抖動；現在牠會照搖桿的角度前進。十字鍵和鍵盤維持原樣。',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'No Chalé do Delibird, o fogo da lareira agora queima só sobre a lenha: algumas chamas apareciam soltas ao lado dela e sobre as pedras.',
            en: 'At Delibird’s Chalet, the hearth’s fire now burns only over the logs: a few flames used to show up beside them and on the stones.',
            es: 'En el Chalet de Delibird, el fuego de la chimenea ahora arde solo sobre los leños: algunas llamas aparecían sueltas a su lado y sobre las piedras.',
            fr: 'Au Chalet de Delibird, le feu de la cheminée brûle maintenant seulement sur les bûches : quelques flammes apparaissaient à côté et sur les pierres.',
            zh: '在 Delibird 的小木屋裡，壁爐的火現在只會在木柴上燃燒：之前有幾簇火焰會跑到木柴旁邊和石頭上。',
          },
          {
            pt: 'O Paldean Tauros agora mostra a raça no Lv 20 (Combate, Fogo ou Água) e ganha a habilidade: antes, ele ficava a partida toda na primeira forma.',
            en: 'Paldean Tauros now shows its breed at Lv 20 (Combat, Blaze or Aqua) and gets its Ability: before, it stayed in its first form the whole run.',
            es: 'Paldean Tauros ahora muestra su raza en el Nv. 20 (Combate, Llama o Acuática) y gana su habilidad: antes, se quedaba toda la partida en su primera forma.',
            fr: 'Paldean Tauros révèle désormais sa race au N. 20 (Combat, Flamboyant ou Aquatique) et reçoit son talent : avant, il restait toute la partie sous sa première forme.',
            zh: 'Paldean Tauros 現在會在 Lv 20 時顯現品種（鬥戰、火熾或水瀾）並獲得特性：之前牠整場對局都停在第一個型態。',
          },
          {
            pt: 'Jogando com um lendário, um erro raro no Windows podia aparecer ao começar a partida ou ao atualizar a barra de golpes. Agora o jogo lê o lendário de um jeito que esse erro não acontece mais.',
            en: 'Playing a legend, a rare error on Windows could show up as a run started or as the moves bar updated. The game now reads the legend in a way that keeps this error from happening.',
            es: 'Jugando con un legendario, un error raro en Windows podía aparecer al empezar la partida o al actualizarse la barra de movimientos. Ahora el juego lee el legendario de una forma en que ese error ya no ocurre.',
            fr: 'En jouant un légendaire, une erreur rare sous Windows pouvait apparaître au début d’une partie ou à la mise à jour de la barre d’attaques. Le jeu lit maintenant le légendaire d’une façon qui empêche cette erreur.',
            zh: '使用傳說寶可夢遊玩時，Windows 上偶爾會在對局開始或招式列更新時出現罕見錯誤。現在遊戲改用不會再觸發這個錯誤的方式讀取傳說寶可夢。',
          },
          {
            pt: 'Na tela inicial de Natal, as árvores, os bonecos de neve e o vaso da árvore não piscam mais.',
            en: 'On the Christmas title screen, the trees, the snowmen and the tree’s pot no longer flicker.',
            es: 'En la pantalla de inicio de Navidad, los árboles, los muñecos de nieve y la maceta del árbol ya no parpadean.',
            fr: 'Sur l’écran titre de Noël, les sapins, les bonshommes de neige et le pot du sapin ne clignotent plus.',
            zh: '聖誕標題畫面上的樹、雪人和聖誕樹的花盆不再閃爍。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-12-12',
    title: {
      pt: 'Natal: o Chalé do Delibird, partidas nevadas e 9 famílias novas',
      en: 'Christmas: Delibird’s Chalet, snowy runs and 9 new families',
      es: 'Navidad: el Chalet de Delibird, partidas nevadas y 9 familias nuevas',
      fr: 'Noël : le Chalet de Delibird, des parties enneigées et 9 nouvelles familles',
      zh: '聖誕節：Delibird 的小木屋、下雪的對局與 9 個新家族',
    },
    highlights: [
      {
        pt: 'O Natal chegou, algumas horas atrasado, e a culpa foi nossa: todo mundo ganha um Ovo de Natal na caixa de presentes, até 04/01. De 12/12 a 28/12, o lobby, a praça, o Poké Realm, a Arena e as partidas estão cobertos de neve, que avança a cada dia, ao som de música de Natal.',
        en: 'Christmas is here, a few hours late, and that was our fault: everyone gets a Christmas Egg in the gift box, until January 4. From December 12 to 28, the lobby, the plaza, the Poké Realm, the Arena and your runs are under snow that spreads every day, to Christmas music.',
        es: 'Llegó la Navidad, unas horas tarde, y fue culpa nuestra: todos reciben un Huevo de Navidad en la caja de regalos, hasta el 04/01. Del 12/12 al 28/12, el lobby, la plaza, el Poké Realm, la Arena y las partidas están cubiertos de nieve, que avanza cada día, con música de Navidad.',
        fr: 'Noël est là, avec quelques heures de retard, et c’est de notre faute : tout le monde reçoit un Œuf de Noël dans la boîte à cadeaux, jusqu’au 04/01. Du 12/12 au 28/12, le lobby, la place, le Poké Realm, l’Arène et les parties sont sous une neige qui avance chaque jour, sur des airs de Noël.',
        zh: '聖誕節到了，晚了幾個小時，這是我們的錯：每個人都能在禮物盒裡收到一顆聖誕蛋，領取期限到 1 月 4 日。12 月 12 日至 28 日，大廳、廣場、Poké Realm、競技場和對局都蓋上了雪，積雪一天比一天多，還有聖誕音樂。',
      },
      {
        pt: 'Chalé do Delibird, no Poké Realm: 14 presentes embrulhados, um por dia, e é você quem escolhe qual abrir. O trenó do lobby leva você até lá.',
        en: 'Delibird’s Chalet, in the Poké Realm: 14 wrapped presents, one a day, and you pick which to open. The lobby’s sleigh takes you there.',
        es: 'Chalet de Delibird, en el Poké Realm: 14 regalos envueltos, uno por día, y tú eliges cuál abrir. El trineo del lobby te lleva hasta allá.',
        fr: 'Chalet de Delibird, dans le Poké Realm : 14 cadeaux emballés, un par jour, et c’est toi qui choisis lequel ouvrir. Le traîneau du lobby t’y emmène.',
        zh: 'Delibird 的小木屋，就在 Poké Realm：14 份包好的禮物，每天拆一份，拆哪一份由你決定。搭上大廳的雪橇就能過去。',
      },
      {
        pt: 'Partidas de Natal: Pokémon derrotados largam presentes, bonecos de neve escondem surpresas e 10 Chefes da Nevasca tomam o lugar do Onix e do Snorlax.',
        en: 'Christmas runs: fainted Pokémon leave presents, snowmen hide surprises and 10 Blizzard Bosses take Onix’s and Snorlax’s places.',
        es: 'Partidas de Navidad: los Pokémon derrotados sueltan regalos, los muñecos de nieve esconden sorpresas y 10 Jefes de la Ventisca toman el lugar de Onix y Snorlax.',
        fr: 'Parties de Noël : les Pokémon vaincus laissent des cadeaux, les bonshommes de neige cachent des surprises et 10 Boss du Blizzard prennent la place d’Onix et de Snorlax.',
        zh: '聖誕對局：被打倒的寶可夢會掉落禮物，雪人裡藏著驚喜，10 隻暴風雪頭目取代了 Onix 和 Snorlax。',
      },
      {
        pt: 'Os presentes enchem o Saco do Delibird, que dá o Delibird jogável e até um shiny à sua escolha, e somam na Meta da comunidade: a cada etapa, a árvore cresce e todo mundo ganha um presente.',
        en: 'Presents fill Delibird’s Sack, which brings a playable Delibird and even a shiny of your choice, and add to the Community goal: at each stage the tree grows and everyone gets a gift.',
        es: 'Los regalos llenan el Saco de Delibird, que da a Delibird jugable y hasta un shiny a tu elección, y suman en la Meta de la comunidad: en cada etapa el árbol crece y todos reciben un regalo.',
        fr: 'Les cadeaux remplissent le Sac de Delibird, qui offre Delibird jouable et même un chromatique au choix, et s’ajoutent à l’Objectif commun : à chaque étape, le sapin grandit et tout le monde reçoit un cadeau.',
        zh: '禮物會裝進 Delibird的禮物袋，可以換到可遊玩的 Delibird，甚至一隻任選的異色寶可夢；也會計入社群目標：每達成一個階段，聖誕樹就長大一些，所有人都能收到一份禮物。',
      },
      {
        pt: '9 famílias novas: Delibird, Stantler (com Wyrdeer), Vanillite, Eiscue e Chingling, do Saco do Delibird e do Ovo de Natal; Bonsly (com Sudowoodo), do Ovo raro; e Cubchoo, Cetoddle e Bergmite, no Safári de Natal.',
        en: '9 new families: Delibird, Stantler (with Wyrdeer), Vanillite, Eiscue and Chingling, from Delibird’s Sack and the Christmas Egg; Bonsly (with Sudowoodo), from the Rare Egg; and Cubchoo, Cetoddle and Bergmite, in the Christmas Safari.',
        es: '9 familias nuevas: Delibird, Stantler (con Wyrdeer), Vanillite, Eiscue y Chingling, del Saco de Delibird y del Huevo de Navidad; Bonsly (con Sudowoodo), del Huevo Raro; y Cubchoo, Cetoddle y Bergmite, en el Safari de Navidad.',
        fr: '9 nouvelles familles : Delibird, Stantler (avec Wyrdeer), Vanillite, Eiscue et Chingling, du Sac de Delibird et de l’Œuf de Noël ; Bonsly (avec Sudowoodo), de l’Œuf rare ; et Cubchoo, Cetoddle et Bergmite, au Safari de Noël.',
        zh: '9 個新家族：Delibird、Stantler（與 Wyrdeer）、Vanillite、Eiscue 和 Chingling 來自 Delibird的禮物袋和聖誕蛋，Bonsly（與 Sudowoodo）來自稀有蛋，Cubchoo、Cetoddle 和 Bergmite 則在聖誕狩獵中登場。',
      },
      {
        pt: 'Poké Realm de Natal: pista de patinação no píer, vila de Natal na praça e três mini games. E mais: a Coleção de Natal na Boutique, com 14 skins, como Squirtle Presente, Gengar Duende e Snorlax Noel, e pacotes de gemas mais baratos. Quem apoia o jogo ganha o Snom de companheiro e a skin Charmander de Tricô.',
        en: 'A Christmas Poké Realm: a skating rink on the pier, a Christmas village on the plaza and three mini games. And more: the Christmas Collection at the Boutique, with 14 skins like Gift-Wrapped Squirtle, Elf Gengar and Santa Snorlax, and cheaper gem packs. Supporters get Snom as a companion and the Knitwear Charmander skin.',
        es: 'Poké Realm de Navidad: pista de patinaje en el muelle, villa navideña en la plaza y tres minijuegos. Y más: la Colección de Navidad en la Boutique, con 14 skins, como Squirtle Regalo, Gengar Duende y Snorlax Noel, y paquetes de gemas más baratos. Quienes apoyan el juego reciben a Snom de compañero y la skin Charmander de Punto.',
        fr: 'Le Poké Realm de Noël : une patinoire sur la jetée, un village de Noël sur la place et trois mini-jeux. Et aussi : la Collection de Noël à la Boutique, avec 14 skins comme Squirtle Cadeau, Gengar Lutin et Snorlax Père Noël, et des packs de gemmes moins chers. Qui soutient le jeu reçoit Snom en compagnon et le skin Charmander en Tricot.',
        zh: '聖誕 Poké Realm：碼頭有溜冰場，廣場有聖誕村，還有三款小遊戲。還有：精品服飾店的聖誕系列與 14 款皮膚（例如 Squirtle 禮物、Gengar 聖誕小精靈和 Snorlax 聖誕老人），以及更便宜的寶石禮包。贊助者還能獲得同伴 Snom 和 Charmander 針織皮膚。',
      },
    ],
    changes: [
      {
        title: { pt: 'Um Ovo de Natal para todo mundo', en: 'A Christmas Egg for everyone', es: 'Un Huevo de Navidad para todos', fr: 'Un Œuf de Noël pour tout le monde', zh: '每個人都有一顆聖誕蛋' },
        notes: [
          {
            pt: 'O Natal chegou ao jogo algumas horas depois de 12/12 começar, e a culpa foi nossa. Como pedido de desculpas, todo jogador, com conta ou sem, ganha um Ovo de Natal na caixa de presentes do lobby, uma vez só. Dá para abrir até 04/01 (horário de Brasília); com a incubadora cheia, ele espera na caixa até abrir espaço.',
            en: 'Christmas reached the game a few hours after December 12 began, and that was our fault. To say sorry, every player, with an account or without, gets a Christmas Egg in the lobby’s gift box, once. You can open it until January 4 (Brasília time); with the incubator full, it waits in the box until there’s room.',
            es: 'La Navidad llegó al juego unas horas después de que empezara el 12/12, y fue culpa nuestra. Para pedir disculpas, cada jugador, con cuenta o sin ella, recibe un Huevo de Navidad en la caja de regalos del lobby, una sola vez. Se puede abrir hasta el 04/01 (hora de Brasilia); con la incubadora llena, espera en la caja hasta que haya espacio.',
            fr: 'Noël est arrivé dans le jeu quelques heures après le début du 12/12, et c’est de notre faute. Pour nous excuser, chaque joueur, avec ou sans compte, reçoit un Œuf de Noël dans la boîte à cadeaux du lobby, une seule fois. Tu peux l’ouvrir jusqu’au 04/01 (heure de Brasília) ; si l’incubateur est plein, il attend dans la boîte qu’une place se libère.',
            zh: '聖誕活動在 12 月 12 日開始幾個小時後才進入遊戲，這是我們的錯。為了表達歉意，每位玩家（不論有沒有帳號）都能在大廳的禮物盒裡收到一顆聖誕蛋，僅限一次。可以在 1 月 4 日（巴西利亞時間）前打開；如果孵化器滿了，它會在禮物盒裡等到有空位為止。',
          },
        ],
      },
      {
        title: { pt: 'O jogo vestido de Natal', en: 'The game dressed for Christmas', es: 'El juego vestido de Navidad', fr: 'Le jeu aux couleurs de Noël', zh: '遊戲換上聖誕裝' },
        notes: [
          {
            pt: 'De 12/12 a 28/12 (horário de Brasília), o prado do lobby está nevando: a neve começa pelas bordas e avança um pouco a cada dia. A tela de título ganhou gorro, neve e guirlanda no logo, e a praça do Kecleon, o Dojo e o Estádio estão com neve no telhado e luzes de Natal. A decoração de inverno fica até 04/01.',
            en: 'From December 12 to 28 (Brasília time), it’s snowing on the lobby’s meadow: the snow starts at the edges and spreads a little more every day. The title screen’s logo got a hat, snow and a wreath, and the Kecleon plaza, the Dojo and the Stadium have snow on their roofs and Christmas lights. The winter decoration stays until January 4.',
            es: 'Del 12/12 al 28/12 (hora de Brasilia), nieva en la pradera del lobby: la nieve empieza por los bordes y avanza un poco cada día. La pantalla de título tiene gorro, nieve y corona en el logo, y la plaza de Kecleon, el Dojo y el Estadio tienen nieve en el techo y luces de Navidad. La decoración de invierno se queda hasta el 04/01.',
            fr: 'Du 12/12 au 28/12 (heure de Brasília), il neige sur la prairie du lobby : la neige commence par les bords et avance un peu chaque jour. Le logo de l’écran-titre porte un bonnet, de la neige et une couronne, et la place de Kecleon, le Dojo et le Stade ont de la neige sur le toit et des guirlandes de Noël. Le décor d’hiver reste jusqu’au 04/01.',
            zh: '12 月 12 日至 28 日（巴西利亞時間），大廳的草原下起雪來：雪從邊緣開始，每天多蓋一些。標題畫面的標誌戴上了聖誕帽、積雪和花環，Kecleon 廣場、道場和競技場的屋頂有積雪，還掛上了聖誕燈飾。冬季佈置會保留到 1 月 4 日。',
          },
          {
            pt: 'A Arena também está nevada: até 04/01, o Vale, a Enseada, a Clareira e o Recife ficam cobertos de neve, que aumenta a cada dia, e na costa a beira do mar congela. As rotas ficam limpas e as zonas de gol continuam bem à vista: a neve é só visual e não muda nada na partida.',
            en: 'The Arena is under snow too: until January 4, the Vale, the Cove, the Glade and the Reef are covered in snow that deepens every day, and on the coast the water’s edge freezes over. The lanes are swept and the goal zones stay in plain sight: the snow is only a look and changes nothing in a match.',
            es: 'La Arena también está nevada: hasta el 04/01, el Valle, la Ensenada, el Claro y el Arrecife quedan cubiertos de nieve, que aumenta cada día, y en la costa la orilla del mar se congela. Los carriles quedan despejados y las zonas de gol siguen bien a la vista: la nieve es solo visual y no cambia nada en la partida.',
            fr: 'L’Arène est enneigée elle aussi : jusqu’au 04/01, la Vallée, la Crique, la Clairière et le Récif sont recouverts d’une neige qui s’épaissit chaque jour, et sur la côte le bord de mer gèle. Les couloirs restent dégagés et les zones de but bien visibles : la neige n’est que visuelle et ne change rien au match.',
            zh: '競技場也下雪了：到 1 月 4 日為止，山谷、海灣、林間空地和珊瑚礁都蓋著雪，積雪一天比一天厚，海岸邊的海水也結了冰。路線保持乾淨，得分區依然清楚可見：雪只是外觀，不會影響對戰。',
          },
          {
            pt: 'Uma árvore de Natal cresce ao lado do seu Pokémon no lobby conforme a comunidade avança na meta do evento, e os Pokémon que passeiam por lá deixam pegadas na neve.',
            en: 'A Christmas tree grows beside your Pokémon in the lobby as the community moves along the event’s goal, and the Pokémon wandering there leave footprints in the snow.',
            es: 'Un árbol de Navidad crece junto a tu Pokémon en el lobby a medida que la comunidad avanza en la meta del evento, y los Pokémon que pasean por ahí dejan huellas en la nieve.',
            fr: 'Un sapin de Noël pousse près de ton Pokémon dans le lobby à mesure que la communauté avance vers l’objectif de l’événement, et les Pokémon qui s’y promènent laissent des traces dans la neige.',
            zh: '隨著社群朝活動目標前進，大廳裡你的寶可夢身旁會長出一棵聖誕樹，在那裡散步的寶可夢也會在雪地上留下腳印。',
          },
          {
            pt: 'Lugar novo no lobby: a Parada do trenó, ao norte de casa. O Delibird espera ali com o trenó para levar você ao Chalé do Delibird.',
            en: 'A new place in the lobby: the Sleigh Stop, north of home. Delibird waits there with its sleigh to take you to Delibird’s Chalet.',
            es: 'Lugar nuevo en el lobby: la Parada del trineo, al norte de casa. Delibird espera ahí con el trineo para llevarte al Chalet de Delibird.',
            fr: 'Nouveau lieu dans le lobby : l’Arrêt du traîneau, au nord de la maison. Delibird y attend avec son traîneau pour t’emmener au Chalet de Delibird.',
            zh: '大廳的新地點：雪橇站，在家的北邊。Delibird 會帶著雪橇在那裡等你，載你去 Delibird 的小木屋。',
          },
          {
            pt: 'O lobby toca música de Natal, de dia as faixas alegres e à noite as calmas, com sete canções de Natal em arranjos no estilo do jogo: Noite Feliz, Jingle Bells, Deck the Halls, We Wish You a Merry Christmas, O Tannenbaum, Joy to the World e Carol of the Bells. O chalé, a praça do Realm, as partidas e os mini games de Natal têm temas próprios. No Rádio, o grupo Natal fica aberto durante o evento, e cada faixa que você ouvir continua com você depois.',
            en: 'The lobby plays Christmas music, the cheerful tracks by day and the calm ones at night, with seven carols arranged in the game’s own style: Silent Night, Jingle Bells, Deck the Halls, We Wish You a Merry Christmas, O Tannenbaum, Joy to the World and Carol of the Bells. The chalet, the Realm’s plaza, Christmas runs and the Christmas mini games have themes of their own. On the Radio, the Christmas group is open during the event, and every track you hear stays with you afterwards.',
            es: 'El lobby toca música de Navidad, de día las pistas alegres y de noche las tranquilas, con siete villancicos arreglados al estilo del juego: Noche de Paz, Jingle Bells, Deck the Halls, We Wish You a Merry Christmas, O Tannenbaum, Joy to the World y Carol of the Bells. El chalet, la plaza del Realm, las partidas y los minijuegos de Navidad tienen temas propios. En la Radio, el grupo Navidad está abierto durante el evento, y cada pista que escuches se queda contigo después.',
            fr: 'Le lobby joue de la musique de Noël, les morceaux joyeux le jour et les plus calmes le soir, avec sept chants de Noël arrangés dans le style du jeu : Douce nuit, Jingle Bells, Deck the Halls, We Wish You a Merry Christmas, O Tannenbaum, Joy to the World et Carol of the Bells. Le chalet, la place du Realm, les parties et les mini-jeux de Noël ont leurs propres thèmes. À la Radio, le groupe Noël est ouvert pendant l’événement, et chaque morceau que tu écoutes reste à toi ensuite.',
            zh: '大廳會播放聖誕音樂，白天是歡樂的曲子，晚上是寧靜的曲子，其中七首聖誕歌曲以遊戲的風格重新編曲：平安夜、Jingle Bells、Deck the Halls、We Wish You a Merry Christmas、O Tannenbaum、Joy to the World 和 Carol of the Bells。小木屋、Realm 廣場、聖誕對局和聖誕小遊戲都有自己的主題曲。收音機的聖誕分類在活動期間全部開放，你聽過的每一首之後都會留著。',
          },
        ],
      },
      {
        title: { pt: 'Chalé do Delibird e Presente do dia', en: 'Delibird’s Chalet and the daily present', es: 'Chalet de Delibird y Regalo del día', fr: 'Chalet de Delibird et Cadeau du jour', zh: 'Delibird 的小木屋與每日禮物' },
        notes: [
          {
            pt: 'O Chalé do Delibird abriu na praça do Poké Realm, ao lado do Café. No lobby, o cartão Natal, o presente ao lado do seu Pokémon e a Parada do trenó levam direto para dentro dele.',
            en: 'Delibird’s Chalet has opened on the Poké Realm’s plaza, next to the Café. In the lobby, the Christmas card, the present beside your Pokémon and the Sleigh Stop all lead straight inside.',
            es: 'El Chalet de Delibird abrió en la plaza del Poké Realm, al lado del Café. En el lobby, la tarjeta Navidad, el regalo junto a tu Pokémon y la Parada del trineo llevan directo adentro.',
            fr: 'Le Chalet de Delibird a ouvert sur la place du Poké Realm, à côté du Café. Dans le lobby, la carte Noël, le cadeau près de ton Pokémon et l’Arrêt du traîneau y mènent tout droit.',
            zh: 'Delibird 的小木屋在 Poké Realm 的廣場開張了，就在咖啡館旁邊。在大廳，聖誕節卡片、你寶可夢身旁的禮物和雪橇站都能直接帶你進去。',
          },
          {
            pt: 'São 14 presentes embrulhados: abra um por dia, o que você quiser. Cada caixa guarda a mesma coisa para todo mundo, então vale contar aos amigos o que tinha na sua. Um presente dourado fica guardado para o dia 25.',
            en: 'There are 14 wrapped presents: open one a day, whichever you like. Each box holds the same thing for everyone, so it’s worth telling your friends what was in yours. A golden present is kept for the 25th.',
            es: 'Son 14 regalos envueltos: abre uno por día, el que quieras. Cada caja guarda lo mismo para todos, así que vale la pena contarles a tus amigos qué había en la tuya. Un regalo dorado queda guardado para el día 25.',
            fr: 'Il y a 14 cadeaux emballés : ouvres-en un par jour, celui que tu veux. Chaque boîte contient la même chose pour tout le monde, alors n’hésite pas à dire à tes amis ce qu’il y avait dans la tienne. Un cadeau doré attend le 25.',
            zh: '共有 14 份包好的禮物：每天拆一份，想拆哪份都行。每個盒子裡的東西對所有人都一樣，所以不妨告訴朋友你的盒子裡有什麼。還有一份金色禮物要等到 25 日。',
          },
          {
            pt: 'Perdeu um dia? O chalé fica aberto até 04/01, e os presentes que faltarem continuam abrindo, um por dia.',
            en: 'Missed a day? The chalet stays open until January 4, and the presents you still have left keep opening, one a day.',
            es: '¿Te perdiste un día? El chalet sigue abierto hasta el 04/01, y los regalos que te falten se siguen abriendo, uno por día.',
            fr: 'Tu as raté un jour ? Le chalet reste ouvert jusqu’au 04/01, et les cadeaux qu’il te reste continuent de s’ouvrir, un par jour.',
            zh: '錯過了一天？小木屋會開到 1 月 4 日，還沒拆的禮物可以繼續拆，每天一份。',
          },
          {
            pt: 'O chalé tem segredos: experimente mexer no que encontrar por lá. Ainda não tem conta? Espie o chalé pela janela, no lobby, e crie a sua para abrir o primeiro presente.',
            en: 'The chalet has secrets: try poking at what you find in there. No account yet? Peek at the chalet through its window, from the lobby, and create one to open your first present.',
            es: 'El chalet tiene secretos: prueba a tocar lo que encuentres por ahí. ¿Todavía no tienes cuenta? Espía el chalet por la ventana, desde el lobby, y crea la tuya para abrir el primer regalo.',
            fr: 'Le chalet a ses secrets : essaie de toucher à ce que tu y trouves. Pas encore de compte ? Jette un œil au chalet par la fenêtre, depuis le lobby, et crées-en un pour ouvrir ton premier cadeau.',
            zh: '小木屋裡藏著秘密：試著摸摸看你在裡面找到的東西。還沒有帳號？在大廳從窗戶偷看小木屋，然後建立帳號來拆第一份禮物。',
          },
        ],
      },
      {
        title: { pt: 'Partidas de Natal', en: 'Christmas runs', es: 'Partidas de Navidad', fr: 'Parties de Noël', zh: '聖誕對局' },
        notes: [
          {
            pt: 'De 12/12 a 28/12, toda partida é uma partida de Natal, no solo, no co-op e no Desafio do dia: o mapa amanhece nevado, parte dos lagos congela e um Pokémon de inverno entra em cada fase da horda. Cada dia do evento tem o seu Surto do dia de inverno.',
            en: 'From December 12 to 28, every run is a Christmas run, solo, in co-op and in the Daily Challenge: the map wakes up under snow, some of the lakes freeze over and a winter Pokémon joins each stage of the horde. Each event day has its own winter Outbreak of the day.',
            es: 'Del 12/12 al 28/12, cada partida es una partida de Navidad, en solitario, en co-op y en el Desafío del día: el mapa amanece nevado, parte de los lagos se congela y un Pokémon de invierno se une a cada fase de la horda. Cada día del evento tiene su Brote del día de invierno.',
            fr: 'Du 12/12 au 28/12, chaque partie est une partie de Noël, en solo, en coop et au Défi du jour : la carte se réveille sous la neige, une partie des lacs gèle et un Pokémon d’hiver rejoint chaque phase de la horde. Chaque jour de l’événement a son Foyer du jour d’hiver.',
            zh: '12 月 12 日至 28 日，每一場對局都是聖誕對局，單人、合作模式和每日挑戰都一樣：地圖蓋上了雪，一部分湖泊結冰，每個階段的群體都多了一隻冬季寶可夢。活動的每一天都有當天的冬季大量出現。',
          },
          {
            pt: 'Pokémon derrotados largam presentes, a moeda do evento: os do tipo Gelo bem mais vezes, e shinies, Alfas e chefes sempre deixam vários. No co-op, o saco de presentes é do time e é dividido entre todos.',
            en: 'Fainted Pokémon leave presents, the event’s currency: Ice types far more often, and shinies, Alphas and bosses always leave several. In co-op, the sack of presents is the team’s and is split between everyone.',
            es: 'Los Pokémon derrotados sueltan regalos, la moneda del evento: los de tipo Hielo mucho más seguido, y los shinies, los Alfas y los jefes siempre dejan varios. En co-op, el saco de regalos es del equipo y se reparte entre todos.',
            fr: 'Les Pokémon vaincus laissent des cadeaux, la monnaie de l’événement : ceux de type Glace bien plus souvent, et les chromatiques, les Alphas et les boss en laissent toujours plusieurs. En coop, le sac de cadeaux est celui de l’équipe et se partage entre tous.',
            zh: '被打倒的寶可夢會掉落禮物，也就是活動的貨幣：冰屬性的掉得多很多，異色、頭領和頭目一定會留下好幾個。在合作模式中，禮物袋屬於全隊，由所有人平分。',
          },
          {
            pt: 'Bonecos de neve apareceram entre os quebráveis: derrube um para ganhar presentes, ou levar uma travessura. E, de vez em quando, a neve engrossa e vem a Nevasca de presentes: por alguns segundos, eles caem do céu.',
            en: 'Snowmen now stand among the breakables: knock one down for presents, or for a prank. And now and then the snow picks up and a Present flurry blows in: for a few seconds, presents fall from the sky.',
            es: 'Aparecieron muñecos de nieve entre los objetos rompibles: derriba uno para ganar regalos, o llevarte una travesura. Y de vez en cuando la nieve arrecia y llega la Ventisca de regalos: durante unos segundos, caen del cielo.',
            fr: 'Des bonshommes de neige se dressent parmi les objets à casser : renverses-en un pour des cadeaux, ou pour une farce. Et de temps en temps, la neige redouble et la Tempête de cadeaux arrive : pendant quelques secondes, ils tombent du ciel.',
            zh: '可破壞的物件裡多了雪人：推倒一個就能拿到禮物，或者碰上惡作劇。偶爾雪會越下越大，颳起禮物暴風雪：有幾秒鐘，禮物會從天而降。',
          },
          {
            pt: 'Coisas novas para achar no mapa: a Oficina do Delibird, com um caixote cheio de presentes; o Pinheiro de luzes, que acende para dar um bônus ao time; o Delibird viajante, que troca 20 presentes por uma Poké Ball; e duas missões de campo de Natal, as Chaminés e o Trenó atolado.',
            en: 'New things to find on the map: Delibird’s Workshop, with a crate full of presents; the Pine of lights, which lights up to give the team a boost; the traveling Delibird, which trades 20 presents for a Poké Ball; and two Christmas field missions, the Chimneys and the Stuck sled.',
            es: 'Cosas nuevas para encontrar en el mapa: el Taller de Delibird, con un cajón lleno de regalos; el Pino de luces, que se enciende para dar un bono al equipo; el Delibird viajero, que cambia 20 regalos por una Poké Ball; y dos misiones de campo de Navidad, las Chimeneas y el Trineo atascado.',
            fr: 'Du nouveau à trouver sur la carte : l’Atelier de Delibird, avec une caisse pleine de cadeaux ; le Sapin de lumières, qui s’allume pour donner un bonus à l’équipe ; le Delibird voyageur, qui échange 20 cadeaux contre une Poké Ball ; et deux missions de terrain de Noël, les Cheminées et le Traîneau embourbé.',
            zh: '地圖上有新東西可以找：Delibird 的工坊，裡面有一整箱禮物；燈飾松樹，點亮後全隊都能得到加成；旅行中的 Delibird，可以用 20 個禮物換一顆 Poké Ball；還有兩個聖誕野外任務：煙囪和陷在雪裡的雪橇。',
          },
          {
            pt: 'Test drive de Natal: de 12/12 a 28/12, o Desafio do dia é jogado com uma das famílias do evento, uma por dia, e todo mundo joga com ela, mesmo sem tê-la. A tela do desafio diz de onde a família vem, e o resultado leva você até lá.',
            en: 'Christmas test drive: from December 12 to 28, the Daily Challenge is played with one of the event’s families, a different one each day, and everyone plays it, owned or not. The challenge screen says where the family comes from, and the results take you there.',
            es: 'Test drive de Navidad: del 12/12 al 28/12, el Desafío del día se juega con una de las familias del evento, una por día, y todos juegan con ella, aunque no la tengan. La pantalla del desafío dice de dónde viene la familia, y el resultado te lleva hasta allí.',
            fr: 'Essai de Noël : du 12/12 au 28/12, le Défi du jour se joue avec l’une des familles de l’événement, une par jour, et tout le monde la joue, même sans l’avoir. L’écran du défi indique d’où vient la famille, et les résultats t’y emmènent.',
            zh: '聖誕試玩：12 月 12 日至 28 日，每日挑戰每天指定一個活動家族，所有人都用牠來玩，沒有也沒關係。挑戰畫面會告訴你這個家族從哪裡來，結算畫面還能直接帶你過去。',
          },
        ],
      },
      {
        title: { pt: 'Chefes da Nevasca e Caça da Nevasca', en: 'Blizzard Bosses and the Blizzard Hunt', es: 'Jefes de la Ventisca y Caza de la Ventisca', fr: 'Boss du Blizzard et Chasse du Blizzard', zh: '暴風雪頭目與暴風雪狩獵' },
        notes: [
          {
            pt: 'Nas partidas de Natal, o Onix (2:30) e o Snorlax (5:00) dão lugar a chefes de inverno, sorteados a cada partida, cada um com os seus golpes: Beartic, Froslass, Jynx, Glalie e Cetitan às 2:30; Abomasnow, Mamoswine, Avalugg, Walrein e Baxcalibur às 5:00. Os lendários continuam onde estavam.',
            en: 'In Christmas runs, Onix (2:30) and Snorlax (5:00) give way to winter bosses, drawn each run, each with its own moves: Beartic, Froslass, Jynx, Glalie and Cetitan at 2:30; Abomasnow, Mamoswine, Avalugg, Walrein and Baxcalibur at 5:00. The legendaries keep their slots.',
            es: 'En las partidas de Navidad, Onix (2:30) y Snorlax (5:00) dejan su lugar a jefes de invierno, sorteados en cada partida, cada uno con sus propios golpes: Beartic, Froslass, Jynx, Glalie y Cetitan a las 2:30; Abomasnow, Mamoswine, Avalugg, Walrein y Baxcalibur a las 5:00. Los legendarios siguen en su lugar.',
            fr: 'Dans les parties de Noël, Onix (2:30) et Snorlax (5:00) cèdent la place à des boss d’hiver, tirés au sort à chaque partie, chacun avec ses propres attaques : Beartic, Froslass, Jynx, Glalie et Cetitan à 2:30 ; Abomasnow, Mamoswine, Avalugg, Walrein et Baxcalibur à 5:00. Les légendaires gardent leur place.',
            zh: '在聖誕對局中，Onix（2:30）和 Snorlax（5:00）會換成冬季頭目，每場對局抽選，各有自己的招式：2:30 是 Beartic、Froslass、Jynx、Glalie 和 Cetitan；5:00 是 Abomasnow、Mamoswine、Avalugg、Walrein 和 Baxcalibur。傳說寶可夢仍在原本的位置。',
          },
          {
            pt: 'Caça da Nevasca: a primeira vitória sobre cada chefe de inverno vale 30 presentes, e vencer os dez dá o título Caçador da Nevasca e a moldura Nevasca. Vale no co-op também.',
            en: 'Blizzard Hunt: your first win over each winter boss is worth 30 presents, and beating all ten brings the Blizzard Hunter title and the Blizzard frame. It counts in co-op too.',
            es: 'Caza de la Ventisca: la primera victoria sobre cada jefe de invierno vale 30 regalos, y vencer a los diez da el título Cazador de la Ventisca y el marco Ventisca. Cuenta también en co-op.',
            fr: 'Chasse du Blizzard : ta première victoire sur chaque boss d’hiver vaut 30 cadeaux, et les battre tous les dix donne le titre Chasseur du Blizzard et le cadre Blizzard. Ça compte aussi en coop.',
            zh: '暴風雪狩獵：第一次打倒每隻冬季頭目可以得到 30 個禮物，十隻全部打倒就能獲得「暴風雪獵人」稱號和暴風雪相框。合作模式也算。',
          },
          {
            pt: 'Em algumas partidas, o Delibird Noel aparece com o saco cheio: presente verde cura, presente escuro é bomba. Quem vence leva 50 presentes.',
            en: 'In some runs, Santa Delibird shows up with a full sack: green presents heal, dark ones are bombs. Beat it and you take 50 presents.',
            es: 'En algunas partidas, Delibird Noel aparece con el saco lleno: el regalo verde cura, el oscuro es una bomba. Quien lo vence se lleva 50 regalos.',
            fr: 'Dans certaines parties, Père Noël Cadoizo arrive avec sa hotte pleine : le cadeau vert soigne, le sombre est une bombe. Qui le bat repart avec 50 cadeaux.',
            zh: '在某些對局中，聖誕信使鳥會揹著滿滿的袋子出現：綠色禮物會回復，深色禮物是炸彈。打倒牠就能拿到 50 個禮物。',
          },
        ],
      },
      {
        title: { pt: 'Presentes: Saco do Delibird, Meta da comunidade e barraca', en: 'Presents: Delibird’s Sack, the Community goal and the stall', es: 'Regalos: Saco de Delibird, Meta de la comunidad y puesto', fr: 'Cadeaux : Sac de Delibird, Objectif commun et stand', zh: '禮物：Delibird的禮物袋、社群目標與攤位' },
        notes: [
          {
            pt: 'Saco do Delibird: todo presente que você ganha no evento conta para uma escada de prêmios, e gastar não tira progresso. Nela estão o Gorro de duende, dois Ovos de Natal, o título Ajudante do Delibird, o Delibird jogável aos 1.500 presentes e, aos 10.000, um shiny à sua escolha.',
            en: 'Delibird’s Sack: every present you earn during the event counts toward a ladder of prizes, and spending takes none of it back. On it are the Elf Hat, two Christmas Eggs, the Delibird’s Helper title, a playable Delibird at 1,500 presents and, at 10,000, a shiny of your choice.',
            es: 'Saco de Delibird: cada regalo que ganas en el evento cuenta para una escalera de premios, y gastar no quita progreso. En ella están el Gorro de duende, dos Huevos de Navidad, el título Ayudante de Delibird, Delibird jugable a los 1.500 regalos y, a los 10.000, un shiny a tu elección.',
            fr: 'Sac de Delibird : chaque cadeau gagné pendant l’événement compte pour une échelle de récompenses, et en dépenser ne retire rien. On y trouve le bonnet de lutin, deux Œufs de Noël, le titre Lutin de Delibird, Delibird jouable à 1 500 cadeaux et, à 10 000, un chromatique au choix.',
            zh: 'Delibird的禮物袋：你在活動中得到的每個禮物都會計入一道獎勵階梯，花掉也不會倒扣進度。上面有小精靈帽、兩顆聖誕蛋、「Delibird 的小幫手」稱號、1,500 個禮物時的可遊玩 Delibird，以及 10,000 個禮物時的一隻任選異色寶可夢。',
          },
          {
            pt: 'Meta da comunidade: os presentes de todo mundo somam (até 30.000 por conta), e cada uma das 5 etapas faz a árvore de Natal crescer e dá um presente para todos: um Ovo raro, a moldura Natalina, três Lures, o Delibird shiny e, no fim, um presente surpresa.',
            en: 'Community goal: everyone’s presents add up (up to 30,000 per account), and each of its 5 stages grows the Christmas tree and brings everyone a gift: a Rare Egg, the Christmas frame, three Lures, a shiny Delibird and, at the end, a surprise gift.',
            es: 'Meta de la comunidad: los regalos de todos se suman (hasta 30.000 por cuenta), y cada una de las 5 etapas hace crecer el árbol de Navidad y da un regalo para todos: un Huevo Raro, el marco Navideño, tres Lures, Delibird shiny y, al final, un regalo sorpresa.',
            fr: 'Objectif commun : les cadeaux de tout le monde s’additionnent (jusqu’à 30 000 par compte), et chacune des 5 étapes fait grandir le sapin de Noël et offre un cadeau à tous : un Œuf rare, le cadre de Noël, trois Lures, Delibird chromatique et, à la fin, un cadeau surprise.',
            zh: '社群目標：所有人的禮物會加在一起（每個帳號最多計入 30,000 個），5 個階段每達成一個，聖誕樹就會長大，所有人也都能收到一份禮物：稀有蛋、聖誕相框、三個 Lure、異色 Delibird，最後還有一份驚喜禮物。',
          },
          {
            pt: 'Barraca do Delibird, na praça do Kecleon: o Ovo de Natal por ₽ 6.000 ou por 500 presentes, a Incubadora Rápida por 300 presentes, itens da Mochila (Lure, Rare Candy e Lucky Egg) e móveis de Natal para a sua base secreta. A barraca fica até 04/01.',
            en: 'Delibird’s stall, on the Kecleon plaza: the Christmas Egg for ₽ 6,000 or 500 presents, the Quick Incubator for 300 presents, Bag items (Lure, Rare Candy and Lucky Egg) and Christmas furniture for your secret base. The stall stays until January 4.',
            es: 'Puesto de Delibird, en la plaza de Kecleon: el Huevo de Navidad por ₽ 6.000 o por 500 regalos, la Incubadora Rápida por 300 regalos, objetos de la Mochila (Lure, Rare Candy y Lucky Egg) y muebles de Navidad para tu base secreta. El puesto se queda hasta el 04/01.',
            fr: 'Stand de Delibird, sur la place de Kecleon : l’Œuf de Noël pour ₽ 6 000 ou 500 cadeaux, l’Incubateur Rapide pour 300 cadeaux, des objets du Sac (Lure, Rare Candy et Lucky Egg) et des meubles de Noël pour ta base secrète. Le stand reste jusqu’au 04/01.',
            zh: 'Delibird 的攤位，在 Kecleon 廣場：聖誕蛋售價 ₽ 6,000 或 500 個禮物，快速孵蛋器 300 個禮物，還有背包道具（Lure、Rare Candy 和 Lucky Egg）和佈置秘密基地用的聖誕家具。攤位會擺到 1 月 4 日。',
          },
          {
            pt: 'Na Loja do Kecleon, todo dia do evento: o Presente do Kecleon, grátis, com 20 presentes, e a Meia de Natal, com 40 presentes e um item da Mochila por ₽ 2.500. E há Missões de Natal, duas por dia e uma maior em cada metade do evento, que pagam presentes.',
            en: 'At the Kecleon Shop, every day of the event: Kecleon’s Present, free, with 20 presents, and the Christmas Stocking, with 40 presents and a Bag item for ₽ 2,500. And there are Christmas Missions, two a day and a bigger one in each half of the event, that pay presents.',
            es: 'En la Tienda Kecleon, cada día del evento: el Regalo de Kecleon, gratis, con 20 regalos, y el Calcetín de Navidad, con 40 regalos y un objeto de la Mochila por ₽ 2.500. Y hay Misiones de Navidad, dos por día y una más grande en cada mitad del evento, que pagan regalos.',
            fr: 'À la Boutique Kecleon, chaque jour de l’événement : le Cadeau de Kecleon, gratuit, avec 20 cadeaux, et la Chaussette de Noël, avec 40 cadeaux et un objet du Sac pour ₽ 2 500. Et il y a des Missions de Noël, deux par jour et une plus grande dans chaque moitié de l’événement, qui paient en cadeaux.',
            zh: '在 Kecleon 商店，活動期間每天都有：免費的 Kecleon 的禮物，內含 20 個禮物；還有聖誕襪，內含 40 個禮物和一個背包道具，售價 ₽ 2,500。另外還有聖誕任務，每天兩個，活動前後半段各有一個大任務，獎勵都是禮物。',
          },
        ],
      },
      {
        title: { pt: '9 famílias novas', en: '9 new families', es: '9 familias nuevas', fr: '9 nouvelles familles', zh: '9 個新家族' },
        notes: [
          {
            pt: 'Delibird joga presentes-surpresa: pequenos, médios, enormes, e alguns que curam quem pega. O saco enche com nocautes e se esvazia numa chuva de presentes. Ele vem do Saco do Delibird, e o shiny, da Meta da comunidade.',
            en: 'Delibird throws surprise presents: small, medium, huge, and some that heal whoever picks them up. Its sack fills with KOs and empties in a rain of presents. It comes from Delibird’s Sack, and its shiny from the Community goal.',
            es: 'Delibird lanza regalos sorpresa: pequeños, medianos, enormes, y algunos que curan a quien los recoge. El saco se llena con KOs y se vacía en una lluvia de regalos. Viene del Saco de Delibird, y el shiny, de la Meta de la comunidad.',
            fr: 'Delibird lance des cadeaux surprises : petits, moyens, énormes, et certains qui soignent qui les ramasse. Son sac se remplit avec les K.O. et se vide en une pluie de cadeaux. Il vient du Sac de Delibird, et son chromatique de l’Objectif commun.',
            zh: 'Delibird 會丟出驚喜禮物：小的、中的、超大的，有些還能回復撿到的人。牠的袋子會隨著擊倒數裝滿，然後一口氣灑出禮物雨。牠來自 Delibird的禮物袋，異色則來自社群目標。',
          },
          {
            pt: 'Stantler investe atrás de um escudo psíquico e evolui do jeito de Hisui: com nocautes de Psyshield Bash (ou no Nv 20). O Wyrdeer puxa um rastro de luz que põe os inimigos para dormir. Vanillite, Vanillish e Vanilluxe juntam o frio dos inimigos em volta e soltam uma geada que congela, e as duas cabeças do Vanilluxe lançam todo golpe em par.',
            en: 'Stantler charges behind a psychic shield and evolves the Hisui way: with Psyshield Bash KOs (or at Lv 20). Wyrdeer trails a path of light that puts foes to sleep. Vanillite, Vanillish and Vanilluxe gather cold from the foes around them and let it go in a frost that freezes, and Vanilluxe’s two heads cast every move in pairs.',
            es: 'Stantler embiste detrás de un escudo psíquico y evoluciona al estilo de Hisui: con KOs de Psyshield Bash (o en el Nv 20). Wyrdeer deja una estela de luz que duerme a los enemigos. Vanillite, Vanillish y Vanilluxe juntan el frío de los enemigos cercanos y lo sueltan en una helada que congela, y las dos cabezas de Vanilluxe lanzan cada movimiento en pareja.',
            fr: 'Stantler charge derrière un bouclier psychique et évolue à la façon de Hisui : avec des K.O. de Psyshield Bash (ou au Nv 20). Wyrdeer laisse une traînée de lumière qui endort les ennemis. Vanillite, Vanillish et Vanilluxe accumulent le froid des ennemis alentour et le relâchent en un givre qui gèle, et les deux têtes de Vanilluxe lancent chaque capacité en double.',
            zh: 'Stantler 會躲在精神護盾後衝撞，並用洗翠的方式進化：靠 Psyshield Bash 的擊倒數（或到 Lv 20）。Wyrdeer 會拖出一道讓敵人睡著的光之軌跡。Vanillite、Vanillish 和 Vanilluxe 會吸收周圍敵人的寒氣，再放出能冰凍敵人的霜；Vanilluxe 的兩顆頭會讓每個招式都成對施放。',
          },
          {
            pt: 'A Ice Face do Eiscue leva um golpe por ele e estilhaça; sem o bloco, ele corre mais até o gelo voltar, mais rápido na neve. Chingling e Chimecho deixam sinos pelo chão: sinos próximos ressoam entre si e batem mais forte, e todos respondem ao Uproar.',
            en: 'Eiscue’s Ice Face takes a hit for it and shatters; without the block, it runs faster until the ice grows back, sooner in the snow. Chingling and Chimecho leave bells on the ground: bells near each other resonate and toll harder, and all of them answer Uproar.',
            es: 'La Ice Face de Eiscue recibe un golpe por él y se hace añicos; sin el bloque, corre más hasta que el hielo vuelve, más rápido en la nieve. Chingling y Chimecho dejan campanas por el suelo: las campanas cercanas resuenan entre sí y pegan más fuerte, y todas responden a Uproar.',
            fr: 'L’Ice Face d’Eiscue encaisse un coup à sa place et vole en éclats ; sans le bloc, il court plus vite jusqu’à ce que la glace revienne, plus tôt sous la neige. Chingling et Chimecho laissent des clochettes au sol : les clochettes proches résonnent entre elles et frappent plus fort, et toutes répondent à Uproar.',
            zh: 'Eiscue 的 Ice Face 會替牠擋下一擊然後碎裂；沒了冰塊時牠跑得更快，直到冰重新長回來，下雪時長得更快。Chingling 和 Chimecho 會在地上留下鈴鐺：靠近的鈴鐺會互相共鳴、敲得更重，而且全部都會回應 Uproar。',
          },
          {
            pt: 'O nariz do Cubchoo acumula gelo até o espirro que congela quem está na frente, e o Beartic deixa um caminho de gelo e patina por ele. Cetoddle rola uma bola de neve enquanto anda: quanto maior, mais forte o próximo Ice Spinner. Bergmite e Avalugg ganham placas de gelo que servem de armadura, se soltam e viram muralhas contra a horda.',
            en: 'Cubchoo’s nose builds up ice until the sneeze that freezes whoever is in front, and Beartic lays an ice path and skates along it. Cetoddle rolls a snowball as it walks: the bigger it is, the harder the next Ice Spinner hits. Bergmite and Avalugg grow ice plates that work as armor, break off and turn into walls against the horde.',
            es: 'La nariz de Cubchoo acumula hielo hasta el estornudo que congela a quien esté delante, y Beartic deja un camino de hielo y patina por él. Cetoddle hace rodar una bola de nieve mientras camina: cuanto más grande, más fuerte el próximo Ice Spinner. Bergmite y Avalugg ganan placas de hielo que sirven de armadura, se sueltan y se vuelven murallas contra la horda.',
            fr: 'Le nez de Cubchoo accumule de la glace jusqu’à l’éternuement qui gèle qui se trouve devant, et Beartic trace un chemin de glace et y patine. Cetoddle roule une boule de neige en marchant : plus elle est grosse, plus le prochain Ice Spinner frappe fort. Bergmite et Avalugg se couvrent de plaques de glace qui servent d’armure, se détachent et deviennent des murailles contre la horde.',
            zh: 'Cubchoo 的鼻子會累積冰，直到打出一個冰凍前方敵人的噴嚏；Beartic 會鋪出一條冰道並在上面滑行。Cetoddle 邊走邊滾雪球：雪球越大，下一次 Ice Spinner 就越強。Bergmite 和 Avalugg 會長出當作護甲的冰板，冰板脫落後會變成擋住群體的冰牆。',
          },
          {
            pt: 'Bonsly chegou ao Ovo raro e veio para ficar: a família continua no jogo depois do evento. Ele evolui para Sudowoodo no Nv 20. Parado, o Bonsly cai no choro (Fake Tears), e os inimigos em volta levam mais dano. O Sudowoodo finge que é árvore: parado, ninguém o acha nem o machuca, e ao se mexer ele acerta todos em volta, mais forte quanto mais tempo ficou na pose. O golpe dos dois é o Rock Throw: pedras arremessadas nos inimigos mais próximos.',
            en: 'Bonsly joins the Rare Egg, and it’s here to stay: the family remains in the game after the event. It evolves into Sudowoodo at Lv 20. Standing still, Bonsly bursts into Fake Tears, and the foes around it take more damage. Sudowoodo pretends to be a tree: while it stands still nobody finds it or hurts it, and the moment it moves it whacks everyone around, harder the longer it held the pose. Their move is Rock Throw: rocks lobbed at the nearest foes.',
            es: 'Bonsly llega al Huevo Raro y vino para quedarse: la familia sigue en el juego después del evento. Evoluciona a Sudowoodo en el Nv 20. Quieto, Bonsly rompe a llorar (Fake Tears), y los enemigos de alrededor reciben más daño. Sudowoodo finge ser un árbol: quieto, nadie lo encuentra ni lo lastima, y al moverse golpea a todos a su alrededor, más fuerte cuanto más tiempo mantuvo la pose. Su movimiento es Rock Throw: rocas lanzadas a los enemigos más cercanos.',
            fr: 'Bonsly rejoint l’Œuf rare, et pour de bon : la famille reste dans le jeu après l’événement. Il évolue en Sudowoodo au Nv 20. Immobile, Bonsly fond en larmes (Fake Tears), et les ennemis autour subissent plus de dégâts. Sudowoodo fait semblant d’être un arbre : immobile, personne ne le trouve ni ne le blesse, et dès qu’il bouge il frappe tout le monde autour, d’autant plus fort qu’il a tenu la pose longtemps. Leur capacité est Rock Throw : des rochers lancés sur les ennemis les plus proches.',
            zh: 'Bonsly 加入稀有蛋，而且會一直留下來：活動結束後，這個家族仍然留在遊戲裡。牠在 Lv 20 進化成 Sudowoodo。Bonsly 站著不動就會假哭（Fake Tears），周圍的敵人受到的傷害會提高。Sudowoodo 會假裝成一棵樹：站著不動時，誰也找不到牠、傷不了牠，一動起來就痛擊周圍所有敵人，擺姿勢越久打得越重。牠們的招式是 Rock Throw：把岩石拋向最近的敵人。',
          },
          {
            pt: 'Stantler, Vanillite, Eiscue e Chingling só saem do Ovo de Natal, com a mesma chance cada: ele vem da Barraca do Delibird, do Saco do Delibird e do chalé, e some depois do evento, até o Natal que vem. O que você chocar é seu para sempre.',
            en: 'Stantler, Vanillite, Eiscue and Chingling only hatch from the Christmas Egg, each as likely as the others: it comes from Delibird’s stall, Delibird’s Sack and the chalet, and it’s gone after the event, until next Christmas. Whatever you hatch is yours for good.',
            es: 'Stantler, Vanillite, Eiscue y Chingling solo salen del Huevo de Navidad, con la misma probabilidad cada uno: viene del Puesto de Delibird, del Saco de Delibird y del chalet, y desaparece después del evento, hasta la próxima Navidad. Lo que eclosiones es tuyo para siempre.',
            fr: 'Stantler, Vanillite, Eiscue et Chingling n’éclosent que de l’Œuf de Noël, chacun avec la même chance : il vient du Stand de Delibird, du Sac de Delibird et du chalet, et il disparaît après l’événement, jusqu’au prochain Noël. Ce que tu fais éclore est à toi pour de bon.',
            zh: 'Stantler、Vanillite、Eiscue 和 Chingling 只會從聖誕蛋孵出，機率相同：聖誕蛋來自 Delibird 的攤位、Delibird的禮物袋和小木屋，活動結束後就會消失，直到明年聖誕節。孵出來的寶可夢永遠是你的。',
          },
        ],
      },
      {
        title: { pt: 'Safári de Natal', en: 'Christmas Safari', es: 'Safari de Navidad', fr: 'Safari de Noël', zh: '聖誕狩獵' },
        notes: [
          {
            pt: 'De 12/12 a 04/01, Cubchoo, Cetoddle e Bergmite visitam todos os habitats da Zona Safári: procure o floco de neve no mural. A Zona está coberta de neve, que aumenta a cada dia do evento.',
            en: 'From December 12 to January 4, Cubchoo, Cetoddle and Bergmite visit every habitat of the Safari Zone: look for the snowflake on the board. The Zone is covered in snow, deeper each day of the event.',
            es: 'Del 12/12 al 04/01, Cubchoo, Cetoddle y Bergmite visitan todos los hábitats de la Zona Safari: busca el copo de nieve en el mural. La Zona está cubierta de nieve, que aumenta cada día del evento.',
            fr: 'Du 12/12 au 04/01, Cubchoo, Cetoddle et Bergmite visitent tous les habitats du Parc Safari : cherche le flocon de neige sur le panneau. Le Parc est sous la neige, plus épaisse chaque jour de l’événement.',
            zh: '12 月 12 日至 1 月 4 日，Cubchoo、Cetoddle 和 Bergmite 會造訪狩獵地帶的所有棲息地：找找公告欄上的雪花標記。狩獵地帶蓋上了雪，活動期間一天比一天厚。',
          },
          {
            pt: 'Depois do Natal, as três famílias ficam morando na Baía Gelada: não são exclusivas do evento.',
            en: 'After Christmas, the three families stay on in the Frozen Cove: they aren’t exclusive to the event.',
            es: 'Después de la Navidad, las tres familias se quedan a vivir en la Bahía Helada: no son exclusivas del evento.',
            fr: 'Après Noël, les trois familles restent vivre dans la Crique Gelée : elles ne sont pas exclusives à l’événement.',
            zh: '聖誕節過後，這三個家族會留在冰封海灣定居：牠們不是活動限定。',
          },
        ],
      },
      {
        title: { pt: 'Poké Realm de Natal', en: 'A Christmas Poké Realm', es: 'Poké Realm de Navidad', fr: 'Le Poké Realm de Noël', zh: '聖誕 Poké Realm' },
        notes: [
          {
            pt: 'O Poké Realm virou uma cidade de Natal: neve nas ruas e nos telhados, o trenó do Delibird estacionado na praça e enfeites em cada canto, da praça ao píer, do Bosque das Bases às salas de dentro.',
            en: 'The Poké Realm has turned into a Christmas town: snow on the streets and the roofs, Delibird’s sleigh parked on the plaza and decorations in every corner, from the plaza to the pier, from the Secret Base Grove to the rooms indoors.',
            es: 'El Poké Realm se volvió una ciudad de Navidad: nieve en las calles y en los techos, el trineo de Delibird estacionado en la plaza y adornos en cada rincón, de la plaza al muelle, del Bosque de Bases a las salas de adentro.',
            fr: 'Le Poké Realm est devenu une ville de Noël : de la neige dans les rues et sur les toits, le traîneau de Delibird garé sur la place et des décorations dans chaque recoin, de la place à la jetée, du Bosquet des bases aux salles en intérieur.',
            zh: 'Poké Realm 變成了聖誕小鎮：街道和屋頂積了雪，Delibird 的雪橇停在廣場上，從廣場到碼頭、從秘密基地樹林到室內的每個房間，到處都是聖誕裝飾。',
          },
          {
            pt: 'A fonte da praça deu lugar à árvore de Natal da comunidade: ela cresce a cada etapa da meta e ganha enfeites novos a cada dia. Chegue perto para ver em que etapa a meta está.',
            en: 'The plaza’s fountain made way for the community’s Christmas tree: it grows with each stage of the goal and gets new ornaments every day. Walk up to it to see which stage the goal is at.',
            es: 'La fuente de la plaza dio lugar al árbol de Navidad de la comunidad: crece con cada etapa de la meta y gana adornos nuevos cada día. Acércate para ver en qué etapa está la meta.',
            fr: 'La fontaine de la place a laissé sa place au sapin de Noël de la communauté : il grandit à chaque étape de l’objectif et reçoit de nouvelles décorations chaque jour. Approche-toi pour voir où en est l’objectif.',
            zh: '廣場的噴水池換成了社群聖誕樹：目標每達成一個階段它就長大一些，每天還會掛上新裝飾。走近就能看到目標進行到哪個階段。',
          },
          {
            pt: 'A praça virou uma vila de Natal: uma feirinha com chocolate quente, brinquedos e castanhas assadas, cada barraca com o seu Pokémon, um colar de luzes em bengalas doces em volta da praça, portões de luz nas saídas para o Bosque das Bases e para o píer e esculturas de gelo de Pokémon ao lado dos portais. Os presentes se amontoam ao pé da árvore a cada etapa da meta, e à noite um coral de Pokémon canta diante dela.',
            en: 'The plaza is a Christmas village: a little market with hot chocolate, toys and roasted chestnuts, a Pokémon minding each stall, a necklace of lights on candy cane posts round the plaza, gates of light at the ways out to the Secret Base Grove and the pier, and ice sculptures of Pokémon beside the portals. Presents pile up at the foot of the tree with every stage of the goal, and at night a choir of Pokémon sings before it.',
            es: 'La plaza se volvió una villa navideña: un mercadillo con chocolate caliente, juguetes y castañas asadas, cada puesto con su Pokémon, un collar de luces sobre bastones de caramelo alrededor de la plaza, portones de luz en las salidas al Bosque de Bases y al muelle y esculturas de hielo de Pokémon junto a los portales. Los regalos se amontonan al pie del árbol con cada etapa de la meta, y de noche un coro de Pokémon canta frente a él.',
            fr: 'La place est devenue un village de Noël : un petit marché avec chocolat chaud, jouets et marrons grillés, un Pokémon à chaque stand, un collier de lumières sur des sucres d’orge tout autour de la place, des portes de lumière aux sorties vers le Bosquet des bases et la jetée, et des sculptures de glace de Pokémon à côté des portails. Les cadeaux s’entassent au pied du sapin à chaque étape de l’objectif, et la nuit une chorale de Pokémon chante devant lui.',
            zh: '廣場變成了聖誕村：小市集賣著熱巧克力、玩具和烤栗子，每個攤位都有一隻寶可夢顧攤；拐杖糖燈柱串起的燈飾繞著廣場，通往秘密基地樹林和碼頭的出口立著燈光拱門，傳送門旁還有寶可夢冰雕。社群目標每完成一個階段，樹下的禮物就堆得更高；到了晚上，寶可夢合唱團會在樹前唱歌。',
          },
          {
            pt: 'No píer, a lagoa virou uma pista de patinação no gelo: pise no gelo e patine, com curvas abertas, freadas e os riscos das lâminas ficando para trás. Há uma cabana de chocolate quente com a Alcremie no balcão, e Pokémon patinando em voltas e oitos (o Psyduck cai de vez em quando). De tempos em tempos, o Avalugg atravessa a pista alisando o gelo. A praia também entrou no Natal, com castelo de neve, presentes na areia e luzes nas palmeiras.',
            en: 'On the pier, the lagoon is an ice skating rink: step onto the ice and skate, with wide turns, hard stops and the lines your blades leave behind. There’s a hot chocolate hut with Alcremie at the counter, and Pokémon skating laps and figure eights (Psyduck falls over now and then). Every so often, Avalugg crosses the rink smoothing the ice. The beach joined in too, with a snow castle, presents on the sand and lights on the palm trees.',
            es: 'En el muelle, la laguna se volvió una pista de patinaje sobre hielo: pisa el hielo y patina, con curvas abiertas, frenadas y las marcas de las cuchillas quedando atrás. Hay una cabaña de chocolate caliente con Alcremie en el mostrador, y Pokémon patinando en vueltas y ochos (Psyduck se cae de vez en cuando). Cada tanto, Avalugg cruza la pista alisando el hielo. La playa también se sumó a la Navidad, con castillo de nieve, regalos en la arena y luces en las palmeras.',
            fr: 'Sur la jetée, le lagon est devenu une patinoire : pose le pied sur la glace et patine, avec de larges virages, des freinages et les traces de tes lames derrière toi. Il y a une cabane à chocolat chaud avec Alcremie au comptoir, et des Pokémon qui patinent en tours et en huit (Psyduck tombe de temps en temps). De temps à autre, Avalugg traverse la piste pour lisser la glace. La plage s’est mise à Noël elle aussi, avec un château de neige, des cadeaux sur le sable et des lumières dans les palmiers.',
            zh: '碼頭的潟湖變成了溜冰場：踩上冰面就能溜冰，有大弧度的轉彎、急停，冰刀還會在身後留下刮痕。旁邊有熱巧克力小屋，Alcremie 在櫃台招呼客人，寶可夢們繞著圈、畫著 8 字溜冰（Psyduck 偶爾會摔倒）。每隔一陣子，Avalugg 會橫越冰場把冰面整平。沙灘也換上了聖誕裝：雪堡、沙地上的禮物，還有掛在棕櫚樹上的燈飾。',
          },
          {
            pt: 'O Bosque das Bases virou um bosque de Natal: lanternas pelo caminho, pinheiros iluminados, uma fogueira com Pokémon se aquecendo, um iglu com um Spheal curioso e presentes escondidos entre as árvores. A Carpintaria do Bibarel virou oficina de brinquedos, a entrada da sua base secreta ganhou guirlanda, e o Sudowoodo agora jura que é uma árvore de Natal: vá falar com ele.',
            en: 'The Secret Base Grove is a Christmas grove: lanterns along the path, lit pines, a campfire with Pokémon warming up, an igloo with a curious Spheal and presents hidden among the trees. Bibarel’s Carpentry is a toy workshop, your secret base’s entrance wears a wreath, and Sudowoodo now swears it’s a Christmas tree: go talk to it.',
            es: 'El Bosque de Bases se volvió un bosque de Navidad: faroles por el camino, pinos iluminados, una fogata con Pokémon calentándose, un iglú con un Spheal curioso y regalos escondidos entre los árboles. La Carpintería de Bibarel se volvió taller de juguetes, la entrada de tu base secreta lleva una corona, y Sudowoodo ahora jura que es un árbol de Navidad: ve a hablar con él.',
            fr: 'Le Bosquet des bases est devenu un bois de Noël : des lanternes le long du chemin, des sapins illuminés, un feu de camp où des Pokémon se réchauffent, un igloo avec un Spheal curieux et des cadeaux cachés entre les arbres. La Menuiserie de Bibarel s’est changée en atelier de jouets, l’entrée de ta base secrète porte une couronne, et Sudowoodo jure maintenant qu’il est un sapin de Noël : va lui parler.',
            zh: '秘密基地樹林變成了聖誕樹林：小路旁點著燈籠，松樹掛滿了燈，寶可夢圍著營火取暖，冰屋裡有一隻好奇的 Spheal，樹林間還藏著禮物。Bibarel 的木工坊變成了玩具工坊，你的秘密基地入口掛上了花環，Sudowoodo 現在堅稱自己是一棵聖誕樹：去找牠聊聊吧。',
          },
          {
            pt: 'O Café, o Fliperama e o Game Corner têm cada um o seu Natal: lareira e presentes no Café, árvore de festão com um trenzinho em volta no Fliperama e o Natal da Equipe Rocket no Game Corner. As pilhas de presentes crescem a cada dia do evento. Pare debaixo do visco na porta do Café.',
            en: 'The Café, the Arcade and the Game Corner each have a Christmas of their own: a fireplace and presents at the Café, a tinsel tree with a toy train round it at the Arcade and Team Rocket’s Christmas at the Game Corner. The piles of presents grow with each day of the event. Stop under the mistletoe at the Café’s door.',
            es: 'El Café, el Arcade y el Casino tienen cada uno su Navidad: chimenea y regalos en el Café, un árbol de espumillón con un trencito alrededor en el Arcade y la Navidad del Team Rocket en el Casino. Las pilas de regalos crecen con cada día del evento. Detente bajo el muérdago en la puerta del Café.',
            fr: 'Le Café, la Salle d’arcade et la Salle de jeux ont chacun leur Noël : cheminée et cadeaux au Café, un sapin de guirlandes avec un petit train tout autour à la Salle d’arcade et le Noël de la Team Rocket à la Salle de jeux. Les piles de cadeaux grandissent à chaque jour de l’événement. Arrête-toi sous le gui à la porte du Café.',
            zh: '咖啡館、遊樂場和遊戲城各有各的聖誕節：咖啡館有壁爐和禮物，遊樂場有一棵彩帶聖誕樹，小火車繞著它跑，遊戲城則是火箭隊風格的聖誕節。禮物堆會隨著活動一天天變高。記得在咖啡館門口的槲寄生下停一停。',
          },
          {
            pt: 'A cidade ganhou vida no inverno: quem anda na neve deixa pegadas, que a neve nova vai cobrindo, sai fumaça das chaminés e a equipe da cidade veste gorro de Natal. O tempo muda ao longo do dia, igual para todo mundo: neve fina, neve forte com vento ou céu limpo com a neve cintilando. À noite, postes, janelas e cordões de luz abrem halos quentes sobre a neve. Fique parado na neve e veja o que acontece com a cabeça do seu Pokémon.',
            en: 'The town comes alive in the winter: whoever walks in the snow leaves footprints that fresh snow slowly covers, smoke rises from the chimneys and the town’s staff wear Christmas hats. The weather changes through the day, the same for everyone: light snow, heavy snow with wind, or a clear sky with the snow glinting. At night, lamp posts, windows and strings of lights throw warm pools of light on the snow. Stand still in the snow and see what happens to your Pokémon’s head.',
            es: 'La ciudad cobró vida en invierno: quien camina por la nieve deja huellas, que la nieve nueva va cubriendo, sale humo de las chimeneas y el personal de la ciudad lleva gorro de Navidad. El clima cambia a lo largo del día, igual para todos: nieve fina, nieve fuerte con viento o cielo despejado con la nieve brillando. De noche, faroles, ventanas y guirnaldas de luces abren halos cálidos sobre la nieve. Quédate quieto en la nieve y mira lo que pasa con la cabeza de tu Pokémon.',
            fr: 'La ville prend vie en hiver : qui marche dans la neige laisse des traces de pas, que la neige fraîche recouvre peu à peu, de la fumée sort des cheminées et le personnel de la ville porte un bonnet de Noël. Le temps change au fil de la journée, le même pour tout le monde : neige fine, neige forte avec du vent ou ciel dégagé avec la neige qui scintille. La nuit, lampadaires, fenêtres et guirlandes lumineuses ouvrent des halos chauds sur la neige. Reste immobile dans la neige et regarde ce qui arrive à la tête de ton Pokémon.',
            zh: '小鎮在冬天活了起來：走在雪地上會留下腳印，新雪又慢慢把它蓋住；煙囪冒著煙，鎮上的工作人員都戴上了聖誕帽。天氣會在一天之中變化，所有人看到的都一樣：小雪、夾著風的大雪，或是雪地閃閃發亮的晴天。到了晚上，路燈、窗戶和燈串會在雪地上映出溫暖的光暈。試著在雪中站著不動，看看你的寶可夢頭上會發生什麼事。',
          },
          {
            pt: 'Hora do Realm nova: a Nevasca, ao meio-dia e às 20h (horário de Brasília), no Bosque das Bases, paga em dobro os mini games de Natal. Há também Estampas de Natal no Livro de Estampas, algumas escondidas, e Recados do dia com tarefas de Natal.',
            en: 'A new Realm Hour: the Blizzard, at noon and at 8 p.m. (Brasília time), at the Secret Base Grove, doubles the pay of the Christmas mini games. There are Christmas Stamps in the Stamp Book too, some of them hidden, and daily Errands with Christmas tasks.',
            es: 'Hora del Realm nueva: la Ventisca, al mediodía y a las 20 h (hora de Brasilia), en el Bosque de Bases, paga el doble en los minijuegos de Navidad. También hay Estampas de Navidad en el Libro de Estampas, algunas escondidas, y Recados del día con tareas de Navidad.',
            fr: 'Nouvelle Heure du Realm : le Blizzard, à midi et à 20 h (heure de Brasília), au Bosquet des bases, double les gains des mini-jeux de Noël. Il y a aussi des Timbres de Noël dans le Livre de Timbres, dont certains cachés, et des Courses du jour avec des tâches de Noël.',
            zh: '新的 Realm 時刻：暴風雪，在巴西利亞時間中午和晚上 8 點於秘密基地樹林舉行，聖誕小遊戲的獎勵加倍。郵票冊裡也多了聖誕郵票，其中有幾張是隱藏的，每天的跑腿任務也加入了聖誕任務。',
          },
          {
            pt: 'Na Carpintaria do Bibarel, a coleção Natal: árvore, boneco de neve, tapete, meias, guirlanda, luzes e lareira de Natal, só durante o evento. E na Máquina de Pelúcias, as pelúcias do Delibird, do Stantler e do Snom de gorro, de 14/12 a 03/01.',
            en: 'At Bibarel’s Carpentry, the Christmas collection: a Christmas tree, snowman, rug, stockings, wreath, lights and fireplace, only during the event. And in the Plush Claw Machine, the Delibird, Stantler and hat-wearing Snom plushes, from December 14 to January 3.',
            es: 'En la Carpintería de Bibarel, la colección Navidad: árbol, muñeco de nieve, alfombra, calcetines, corona, luces y chimenea de Navidad, solo durante el evento. Y en la Máquina de Peluches, los peluches de Delibird, Stantler y Snom con gorro, del 14/12 al 03/01.',
            fr: 'À la Menuiserie de Bibarel, la collection Noël : sapin, bonhomme de neige, tapis, chaussettes, couronne, guirlandes et cheminée de Noël, seulement pendant l’événement. Et dans la Machine à Peluches, les peluches de Delibird, de Stantler et de Snom en bonnet, du 14/12 au 03/01.',
            zh: '在 Bibarel 的木工坊，聖誕節系列登場：聖誕樹、雪人、地毯、聖誕襪、花環、燈飾和壁爐，只在活動期間販售。玩偶夾娃娃機裡則有 Delibird、Stantler 和戴著聖誕帽的 Snom 玩偶，12 月 14 日至 1 月 3 日。',
          },
        ],
      },
      {
        title: { pt: 'Mini games de Natal', en: 'Christmas mini games', es: 'Minijuegos de Navidad', fr: 'Mini-jeux de Noël', zh: '聖誕小遊戲' },
        notes: [
          {
            pt: 'No Bosque das Bases do Poké Realm, a Barraca de Inverno traz dois mini games. Gelo Liso é um quebra-cabeça de gelo novo por dia, o mesmo para todo mundo: saia no mínimo de movimentos para levar a medalha de ouro. Na Entrega Expressa, você voa com o Delibird e solta os presentes nas chaminés: entregas seguidas valem combo, e a chaminé dourada vale o triplo.',
            en: 'At the Poké Realm’s Secret Base Grove, the Winter Stall brings two mini games. Slippery Ice is a new ice puzzle every day, the same for everyone: get out in the fewest moves for the gold medal. In Express Delivery, you fly with Delibird and drop presents down the chimneys: deliveries in a row build a combo, and a golden chimney is worth triple.',
            es: 'En el Bosque de Bases del Poké Realm, el Puesto de Invierno trae dos minijuegos. Hielo Liso es un rompecabezas de hielo nuevo cada día, el mismo para todos: sal con el mínimo de movimientos para llevarte la medalla de oro. En Entrega Exprés, vuelas con Delibird y sueltas los regalos en las chimeneas: las entregas seguidas valen combo, y la chimenea dorada vale el triple.',
            fr: 'Au Bosquet des bases du Poké Realm, le Stand d’Hiver apporte deux mini-jeux. Glace Vive est un nouveau casse-tête de glace chaque jour, le même pour tout le monde : sors en un minimum de coups pour décrocher la médaille d’or. Dans Livraison Express, tu voles avec Delibird et lâches les cadeaux dans les cheminées : les livraisons à la suite font un combo, et la cheminée dorée vaut le triple.',
            zh: '在 Poké Realm 的秘密基地樹林，冬季攤位帶來兩款小遊戲。滑冰迷宮每天一道新的冰上謎題，所有人都一樣：用最少步數滑到出口就能拿金牌。在特快配送中，你和 Delibird 一起飛，把禮物投進煙囪：連續送達會累積連擊，金色煙囪值三倍。',
          },
          {
            pt: 'No café, a Guerra de Neve: sente numa mesa redonda com até 3 amigos (os bots completam a mesa), faça bolas de neve, atire e abaixe na hora certa. O último de pé vence.',
            en: 'At the café, the Snowball Fight: sit at a round table with up to 3 friends (bots fill the other seats), make snowballs, throw and duck at the right time. The last one standing wins.',
            es: 'En el café, la Guerra de Nieve: siéntate en una mesa redonda con hasta 3 amigos (los bots completan la mesa), haz bolas de nieve, lanza y agáchate en el momento justo. Gana el último en pie.',
            fr: 'Au café, la Bataille de neige : assieds-toi à une table ronde avec jusqu’à 3 amis (des bots complètent la table), fais des boules de neige, lance et baisse-toi au bon moment. Le dernier debout gagne.',
            zh: '在咖啡館，雪球大戰登場：和最多 3 位朋友坐上圓桌（空位由機器人補上），做雪球、丟雪球，並在對的時機蹲下閃避。站到最後的人獲勝。',
          },
          {
            pt: 'Os três pagam ₽ e presentes de Natal, têm Placar e dão troféus para a sua base secreta.',
            en: 'All three pay ₽ and Christmas presents, have a Leaderboard and give trophies for your secret base.',
            es: 'Los tres pagan ₽ y regalos de Navidad, tienen Marcador y dan trofeos para tu base secreta.',
            fr: 'Tous les trois paient en ₽ et en cadeaux de Noël, ont leur Classement et donnent des trophées pour ta base secrète.',
            zh: '三款都會給 ₽ 和聖誕禮物，都有排行榜，也都有可以放在秘密基地的獎盃。',
          },
        ],
      },
      {
        title: { pt: 'Coleção de Natal e skins', en: 'Christmas Collection and skins', es: 'Colección de Navidad y skins', fr: 'Collection de Noël et skins', zh: '聖誕系列與皮膚' },
        notes: [
          {
            pt: 'A Boutique da Leavanny ganhou a Coleção de Natal: galhadas de rena, estrela de árvore, balão floco de neve, rastros de bengalas doces, de presentes e de luzes, efeitos de Arena, o emote Sino, a placa natalina e títulos novos. A coleção fica na loja até 04/01 e só volta no Natal que vem; o que você comprar ou ganhar é seu para sempre.',
            en: 'Leavanny’s Boutique got the Christmas Collection: reindeer antlers, a tree star, a snowflake balloon, candy cane, present and Christmas light trails, Arena effects, the Bell emote, a Christmas plate and new titles. The collection is in the shop until January 4 and only comes back next Christmas; whatever you buy or earn is yours for good.',
            es: 'La Boutique de Leavanny recibió la Colección de Navidad: astas de reno, estrella de árbol, globo copo de nieve, estelas de bastones de caramelo, de regalos y de luces, efectos de Arena, el emote Campana, la placa navideña y títulos nuevos. La colección está en la tienda hasta el 04/01 y solo vuelve la próxima Navidad; lo que compres o ganes es tuyo para siempre.',
            fr: 'La Boutique de Leavanny accueille la Collection de Noël : bois de renne, étoile de sapin, ballon flocon de neige, traînées de sucres d’orge, de cadeaux et de guirlandes, effets d’Arène, l’emote Cloche, une plaque de Noël et de nouveaux titres. La collection reste en boutique jusqu’au 04/01 et ne revient qu’au prochain Noël ; ce que tu achètes ou gagnes est à toi pour de bon.',
            zh: 'Leavanny 的精品服飾店推出聖誕系列：馴鹿角、聖誕樹星星、雪花氣球、拐杖糖、禮物和聖誕燈飾三種軌跡、競技場特效、鈴鐺表情、聖誕名牌和新稱號。這個系列會在店裡賣到 1 月 4 日，明年聖誕節才會再回來；你買到或拿到的永遠是你的。',
          },
          {
            pt: 'Catorze skins de Natal, por 400 gemas cada, e o shiny também veste: Pikachu de Natal, Gengar Duende, Snorlax Noel, Sudowoodo Árvore de Natal, Cyndaquil Biscoito de Gengibre, Mudkip de Cachecol, Squirtle Presente, Charmander de Tricô, Totodile Quebra-Nozes, Piplup Imperador, Mareep Pisca-pisca, Growlithe Rena, Togepi Anjo de Natal e Delibird no Trenó. Uma compra veste a linha inteira.',
            en: 'Fourteen Christmas skins, 400 gems each, and the shiny wears them too: Christmas Pikachu, Elf Gengar, Santa Snorlax, Christmas Tree Sudowoodo, Gingerbread Cyndaquil, Scarf Mudkip, Gift-Wrapped Squirtle, Knitwear Charmander, Nutcracker Totodile, Emperor Piplup, Fairy Lights Mareep, Reindeer Growlithe, Christmas Angel Togepi and Sleigh Delibird. One purchase dresses the whole line.',
            es: 'Catorce skins de Navidad, por 400 gemas cada una, y el shiny también las viste: Pikachu de Navidad, Gengar Duende, Snorlax Noel, Sudowoodo Árbol de Navidad, Cyndaquil Galleta de Jengibre, Mudkip con Bufanda, Squirtle Regalo, Charmander de Punto, Totodile Cascanueces, Piplup Emperador, Mareep Luces de Navidad, Growlithe Reno, Togepi Ángel de Navidad y Delibird en Trineo. Una compra viste a toda la línea.',
            fr: 'Quatorze skins de Noël, à 400 gemmes chacun, que le chromatique porte aussi : Pikachu de Noël, Gengar Lutin, Snorlax Père Noël, Sudowoodo Sapin de Noël, Cyndaquil Pain d’Épices, Mudkip à l’Écharpe, Squirtle Cadeau, Charmander en Tricot, Totodile Casse-Noisette, Piplup Empereur, Mareep Guirlande Lumineuse, Growlithe Renne, Togepi Ange de Noël et Delibird en Traîneau. Un seul achat habille toute la lignée.',
            zh: '十四款聖誕皮膚，每款 400 寶石，異色也能穿：Pikachu 聖誕、Gengar 聖誕小精靈、Snorlax 聖誕老人、Sudowoodo 聖誕樹、Cyndaquil 薑餅、Mudkip 圍巾、Squirtle 禮物、Charmander 針織、Totodile 胡桃鉗、Piplup 帝王、Mareep 聖誕燈串、Growlithe 馴鹿、Togepi 聖誕天使和 Delibird 雪橇。買一次就能讓整條進化線都穿上。',
          },
          {
            pt: 'Dois pacotes. A Coleção Completa traz as catorze skins, o Gorro de Papai Noel e as Luzes de Natal por 2.600 gemas, 59% a menos do que comprando um a um. O Pacote de Natal traz as skins do Pikachu, do Gengar e do Snorlax, o gorro e as luzes por 1.200. Cada um sai mais barato para quem já tem alguma peça.',
            en: 'Two packs. The Complete Collection brings all fourteen skins, the Santa Hat and the Christmas Lights for 2,600 gems, 59% less than buying them one by one. The Christmas Pack brings the Pikachu, Gengar and Snorlax skins, the hat and the lights for 1,200. Each costs less if you already have some of its pieces.',
            es: 'Dos paquetes. La Colección completa trae las catorce skins, el Gorro navideño y las Luces de Navidad por 2.600 gemas, un 59% menos que comprándolos uno por uno. El Paquete de Navidad trae las skins de Pikachu, Gengar y Snorlax, el gorro y las luces por 1.200. Cada uno sale más barato si ya tienes alguna pieza.',
            fr: 'Deux packs. La Collection complète réunit les quatorze skins, le Bonnet de Noël et la Guirlande de Noël pour 2 600 gemmes, 59 % de moins qu’à l’unité. Le Pack de Noël réunit les skins de Pikachu, Gengar et Snorlax, le bonnet et la guirlande pour 1 200. Chacun coûte moins cher si tu as déjà certaines pièces.',
            zh: '兩種組合。完整收藏包含全部十四款皮膚、聖誕帽和聖誕燈串，只要 2,600 寶石，比逐件購買便宜 59%。聖誕禮包包含 Pikachu、Gengar 和 Snorlax 的皮膚、聖誕帽和燈串，只要 1,200 寶石。已經擁有其中幾件的話，價格會更低。',
          },
          {
            pt: 'Parte da coleção não se vende: vem dos presentes do dia, do Saco do Delibird, da Meta da comunidade e da Caça da Nevasca. A Boutique mostra de onde vem cada peça.',
            en: 'Part of the collection isn’t for sale: it comes from the daily presents, Delibird’s Sack, the Community goal and the Blizzard Hunt. The Boutique shows where each piece comes from.',
            es: 'Parte de la colección no se vende: viene de los regalos del día, del Saco de Delibird, de la Meta de la comunidad y de la Caza de la Ventisca. La Boutique muestra de dónde viene cada pieza.',
            fr: 'Une partie de la collection n’est pas en vente : elle vient des cadeaux du jour, du Sac de Delibird, de l’Objectif commun et de la Chasse du Blizzard. La Boutique indique d’où vient chaque pièce.',
            zh: '系列中有一部分不販售：它們來自每日禮物、Delibird的禮物袋、社群目標和暴風雪狩獵。精品服飾店會標出每一件的來源。',
          },
        ],
      },
      {
        title: { pt: 'Gemas mais baratas', en: 'Cheaper gems', es: 'Gemas más baratas', fr: 'Des gemmes moins chères', zh: '寶石降價' },
        notes: [
          {
            pt: 'Todos os pacotes de gemas estão mais baratos no Brasil, com as mesmas gemas: Boas-vindas e Punhado por R$ 4,90, Bolsa por R$ 14,90, Baú por R$ 27,90, Tesouro por R$ 29,90 e Cofre por R$ 69,90. Fora do Brasil, o Baú, o Tesouro e o Cofre também baixaram.',
            en: 'The Chest, Hoard and Vault gem packs cost less, with the same gems: about US$ 6.99, 7.99 and 19.99. In Brazil, every pack does.',
            es: 'Los paquetes de gemas Cofre, Tesoro y Bóveda cuestan menos, con las mismas gemas: unos US$ 6,99, 7,99 y 19,99. En Brasil bajaron todos.',
            fr: 'Les packs de gemmes Coffre, Trésor et Chambre forte coûtent moins cher, avec autant de gemmes : environ 6,99, 7,99 et 19,99 US$. Au Brésil, tous les packs baissent.',
            zh: '寶箱、寶藏和金庫寶石禮包降價了，寶石數量不變：約 6.99、7.99 和 19.99 美元。在巴西，所有禮包都降價。',
          },
          {
            pt: 'O apoio mensal no Patreon agora traz mais gemas por mês: 1.200 para Apoiador(a), 2.600 para Ouro e 7.000 para Diamante.',
            en: 'Monthly support on Patreon now brings more gems a month: 1,200 for Supporter, 2,600 for Gold and 7,000 for Diamond.',
            es: 'El apoyo mensual en Patreon ahora trae más gemas al mes: 1.200 para Patrocinador(a), 2.600 para Oro y 7.000 para Diamante.',
            fr: 'Le soutien mensuel sur Patreon rapporte maintenant plus de gemmes par mois : 1 200 pour Soutien, 2 600 pour Or et 7 000 pour Diamant.',
            zh: 'Patreon 每月贊助現在能獲得更多寶石：贊助者 1,200、金級 2,600、鑽石級 7,000。',
          },
        ],
      },
      {
        title: { pt: 'Apoiadores', en: 'Supporters', es: 'Patrocinadores', fr: 'Soutiens', zh: '贊助者' },
        notes: [
          {
            pt: 'Quem apoia o jogo pelo Patreon, e quem já tinha doado antes do evento, ganha o Snom como companheiro: ele deixa brilhos de neve por onde passa, e apoiadores Gold e Diamond podem levá-lo shiny. O Snom chega pela caixa de presentes, até 04/01.',
            en: 'Anyone who supports the game on Patreon, and anyone who had already donated before the event, gets Snom as a companion: it leaves sparkles of snow wherever it walks, and Gold and Diamond supporters can take it along shiny. Snom arrives through the gift box, until January 4.',
            es: 'Quien apoya el juego por Patreon, y quien ya había donado antes del evento, gana a Snom como compañero: deja brillos de nieve por donde pasa, y los patrocinadores Gold y Diamond pueden llevarlo shiny. Snom llega por la caja de regalos, hasta el 04/01.',
            fr: 'Celles et ceux qui soutiennent le jeu sur Patreon, et qui avaient déjà fait un don avant l’événement, reçoivent Snom comme compagnon : il laisse des éclats de neige sur son passage, et les soutiens Gold et Diamond peuvent l’emmener en chromatique. Snom arrive par la boîte à cadeaux, jusqu’au 04/01.',
            zh: '在 Patreon 贊助遊戲的人，以及活動開始前就已經捐款的人，都能獲得同伴 Snom：牠走過的地方會留下雪花亮光，Gold 和 Diamond 贊助者還能帶上異色的 Snom。Snom 會送到禮物盒，直到 1 月 4 日。',
          },
          {
            pt: 'Os mesmos apoiadores que ganham o Snom recebem também a skin Charmander de Tricô, pela caixa de presentes. Quem já tem a skin recebe 400 gemas no lugar.',
            en: 'The same supporters who get Snom also get the Knitwear Charmander skin, through the gift box. If you already have the skin, you get 400 gems instead.',
            es: 'Los mismos patrocinadores que reciben a Snom reciben también la skin Charmander de Punto, por la caja de regalos. Quien ya tenga la skin recibe 400 gemas en su lugar.',
            fr: 'Les soutiens qui reçoivent Snom reçoivent aussi le skin Charmander en Tricot, par la boîte à cadeaux. Si tu as déjà ce skin, tu reçois 400 gemmes à la place.',
            zh: '獲得 Snom 的贊助者，也會透過禮物盒收到 Charmander 針織皮膚。已經擁有這款皮膚的人，則會改為收到 400 顆寶石。',
          },
          {
            pt: 'Quem apoia até 28/12 ganha também o selo de floco de neve ao lado do nome, para sempre. Durante o evento, a linha desses apoiadores no ranking fica coberta de neve.',
            en: 'Support by December 28 and you also get the snowflake seal beside your name, for good. During the event, these supporters’ line on the ranking is covered in snow.',
            es: 'Quien apoye hasta el 28/12 gana también el sello de copo de nieve junto a su nombre, para siempre. Durante el evento, la línea de estos patrocinadores en el ranking queda cubierta de nieve.',
            fr: 'En soutenant le jeu avant le 28/12, tu reçois aussi le sceau flocon de neige à côté de ton nom, pour de bon. Pendant l’événement, la ligne de ces soutiens au classement est couverte de neige.',
            zh: '在 12 月 28 日前贊助的人，名字旁邊還會永久多一枚雪花徽章。活動期間，這些贊助者在排行榜上的那一列會蓋上一層雪。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-12-08',
    title: { pt: 'O Natal chega em 12/12', en: 'Christmas arrives on December 12', es: 'La Navidad llega el 12/12', fr: 'Noël arrive le 12/12', zh: '聖誕節將在 12 月 12 日到來' },
    highlights: [
      {
        pt: 'O Natal chega em 12/12! A partir de 8/12, o lobby faz a contagem regressiva com o Delibird.',
        en: 'Christmas arrives on December 12! From December 8, the lobby counts down with Delibird.',
        es: '¡La Navidad llega el 12/12! Desde el 8/12, el lobby hace la cuenta regresiva con Delibird.',
        fr: 'Noël arrive le 12/12 ! Dès le 8/12, le lobby fait le compte à rebours avec Delibird.',
        zh: '聖誕節將在 12 月 12 日到來！從 12 月 8 日起，大廳會和 Delibird 一起倒數。',
      },
      {
        pt: 'O teaser do Natal já está no jogo: toque no card "Natal" ou no presente para assistir.',
        en: 'The Christmas teaser is in the game: tap the "Christmas" card or the present to watch it.',
        es: 'El teaser de Navidad ya está en el juego: toca la tarjeta "Navidad" o el regalo para verlo.',
        fr: 'Le teaser de Noël est dans le jeu : touchez la carte « Noël » ou le cadeau pour le voir.',
        zh: '聖誕節前導影片已在遊戲中上線：點「聖誕節」卡片或禮物即可觀看。',
      },
      {
        pt: 'Na contagem, a primeira neve cai no lobby e um presente espera ao lado do seu Pokémon, para abrir em 12/12.',
        en: 'During the countdown, the first snow falls on the lobby and a present waits beside your Pokémon, to open on December 12.',
        es: 'Durante la cuenta regresiva, cae la primera nieve en el lobby y un regalo espera junto a tu Pokémon, para abrir el 12/12.',
        fr: 'Pendant le compte à rebours, la première neige tombe sur le lobby et un cadeau attend près de votre Pokémon, à ouvrir le 12/12.',
        zh: '倒數期間，大廳會飄下初雪，你的寶可夢身旁還有一份禮物，等到 12 月 12 日拆開。',
      },
      {
        pt: 'Na praça do Poké Realm, o Chalé do Delibird está em obras: Bibarel e Timburr já estão trabalhando.',
        en: 'On the Poké Realm’s plaza, Delibird’s Chalet is going up: Bibarel and Timburr are already at work.',
        es: 'En la plaza del Poké Realm, el Chalet de Delibird está en obras: Bibarel y Timburr ya están trabajando.',
        fr: 'Sur la place du Poké Realm, le Chalet de Delibird est en chantier : Bibarel et Timburr sont déjà au travail.',
        zh: '在 Poké Realm 的廣場上，Delibird 的小木屋正在施工：Bibarel 和 Timburr 已經開工了。',
      },
    ],
    changes: [
      {
        title: { pt: 'Contagem regressiva para o Natal', en: 'Countdown to Christmas', es: 'Cuenta regresiva para la Navidad', fr: 'Compte à rebours avant Noël', zh: '聖誕節倒數' },
        notes: [
          {
            pt: 'De 8/12 a 11/12, o card "Natal" no Hoje mostra quantos dias faltam. Toque nele, ou no presente ao lado do seu Pokémon, para ver uma prévia do que vem por aí.',
            en: 'From December 8 to 11, the "Christmas" card in Today shows how many days are left. Tap it, or the present beside your Pokémon, for a preview of what’s coming.',
            es: 'Del 8/12 al 11/12, la tarjeta "Navidad" en Hoy muestra cuántos días faltan. Tócala, o toca el regalo junto a tu Pokémon, para ver un adelanto de lo que viene.',
            fr: 'Du 8/12 au 11/12, la carte « Noël » dans Aujourd’hui indique le nombre de jours restants. Touchez-la, ou le cadeau près de votre Pokémon, pour un aperçu de ce qui arrive.',
            zh: '12 月 8 日至 11 日，「今日」裡的「聖誕節」卡片會顯示還剩幾天。點它，或點你寶可夢身旁的禮物，就能搶先看看即將到來的內容。',
          },
          {
            pt: 'A prévia traz o vídeo do teaser, que só carrega quando você toca nele, e um botão para o nosso canal no YouTube.',
            en: 'The preview has the teaser video, which only loads when you tap it, and a button to our YouTube channel.',
            es: 'El adelanto incluye el video del teaser, que solo carga cuando lo tocas, y un botón a nuestro canal de YouTube.',
            fr: 'L’aperçu contient la vidéo du teaser, qui ne se charge que si vous la touchez, et un bouton vers notre chaîne YouTube.',
            zh: '搶先看裡有前導影片（點了才會載入），還有前往我們 YouTube 頻道的按鈕。',
          },
          {
            pt: 'O evento abre em 12/12 e vai até 28/12.',
            en: 'The event opens on December 12 and runs until December 28.',
            es: 'El evento abre el 12/12 y dura hasta el 28/12.',
            fr: 'L’événement ouvre le 12/12 et dure jusqu’au 28/12.',
            zh: '活動於 12 月 12 日開始，持續到 12 月 28 日。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-12-01',
    title: { pt: 'Guia da Arena, TMs no co-op, o Slowpoke de Galar e a Zona Safári mais firme', en: 'Arena guide, TMs in co-op, Galarian Slowpoke and a steadier Safari Zone', es: 'Guía de la Arena, MT en el co-op, el Slowpoke de Galar y una Zona Safari más firme', fr: 'Guide de l’Arène, CT en coop, le Slowpoke de Galar et un Parc Safari plus solide', zh: '競技場說明、合作模式的招式學習器、伽勒爾呆呆獸與更穩定的狩獵地帶' },
    highlights: [
      {
        pt: 'Novo guia "Como jogar a Arena": páginas curtas com imagens sobre Energia e gols, como marcar, os gols de cada time, Drednaw e Zapdos, os pontos em dobro no fim, as funções, os controles e os itens.',
        en: 'New "How to play the Arena" guide: short pages with pictures on Energy and goals, how to score, each team’s goals, Drednaw and Zapdos, double points at the end, roles, controls and items.',
        es: 'Nueva guía "Cómo jugar la Arena": páginas cortas con imágenes sobre la Energía y las porterías, cómo anotar, las porterías de cada equipo, Drednaw y Zapdos, los puntos dobles al final, los roles, los controles y los objetos.',
        fr: 'Nouveau guide « Comment jouer à l’Arène » : des pages courtes illustrées sur l’Énergie et les buts, comment marquer, les buts de chaque équipe, Drednaw et Zapdos, les points doublés à la fin, les rôles, les commandes et les objets.',
        zh: '新的「競技場玩法」說明：幾頁簡短的圖文，介紹能量與得分區、怎麼得分、每隊的得分區、Drednaw 和 Zapdos、最後的分數加倍、定位、操作和道具。',
      },
      {
        pt: 'As TMs da loja agora valem no co-op: as que você armou antes da partida (como Rain Dance ou Thief) caem dos primeiros chefes só para você, como no solo. Seus itens de evolução também valem.',
        en: 'Shop TMs now work in co-op: the ones you armed before the run (like Rain Dance or Thief) drop from the first bosses for you alone, as they do solo. Your evolution items work too.',
        es: 'Las MT de la tienda ahora valen en el co-op: las que preparaste antes de la partida (como Rain Dance o Thief) caen de los primeros jefes solo para ti, como en solitario. Tus objetos de evolución también valen.',
        fr: 'Les CT de la boutique comptent maintenant en coop : celles que tu as armées avant la partie (comme Rain Dance ou Thief) tombent des premiers boss pour toi seul, comme en solo. Tes objets d’évolution comptent aussi.',
        zh: '商店的招式學習器現在在合作模式也有效：你在對局前裝備的（例如 Rain Dance 或 Thief）會從最初的頭目掉落，只給你，和單人一樣。你的進化道具也有效。',
      },
      {
        pt: 'No Nv 20, o Galarian Slowpoke deixa você escolher a evolução: Galarian Slowbro ou Galarian Slowking. O clima e o bioma não sorteiam mais, só marcam no card qual combina com onde você está.',
        en: 'At Lv 20, Galarian Slowpoke lets you pick its evolution: Galarian Slowbro or Galarian Slowking. The weather and biome no longer draw one, they only tag the card that suits where you are.',
        es: 'En el Nv 20, Galarian Slowpoke te deja elegir su evolución: Galarian Slowbro o Galarian Slowking. El clima y el bioma ya no sortean, solo marcan en la carta cuál combina con donde estás.',
        fr: 'Au Nv 20, Galarian Slowpoke te laisse choisir son évolution : Galarian Slowbro ou Galarian Slowking. La météo et le biome ne tirent plus au sort, ils indiquent seulement sur la carte laquelle convient à l’endroit où tu es.',
        zh: 'Galarian Slowpoke 到 Lv 20 時可以自己選擇進化：Galarian Slowbro 或 Galarian Slowking。天氣和生態區不再抽選，只會在卡片上標出哪一個適合你所在的地方。',
      },
      {
        pt: 'Os lendários que só apareciam uma vez agora têm caminho para o shiny depois da captura, 1 em 8: as Espadas da Justiça seguem duelando, Regieleki e Regidrago seguem nas Ruínas, a Torre do Kubfu e o Cosmog continuam, e o Phione da Baía Gelada traz o Manaphy shiny.',
        en: 'Legends you could only meet once now have a way to their shiny after the catch, 1 in 8: the Swords of Justice keep dueling, Regieleki and Regidrago keep sleeping in the Ruins, Kubfu’s Tower and Cosmog go on, and the Frozen Cove’s Phione brings shiny Manaphy.',
        es: 'Los legendarios que solo aparecían una vez ahora tienen camino al shiny después de capturarlos, 1 de cada 8: las Espadas de la Justicia siguen en duelo, Regieleki y Regidrago siguen en las Ruinas, la Torre de Kubfu y Cosmog continúan, y el Phione de la Bahía Helada trae a Manaphy shiny.',
        fr: 'Les légendaires qu’on ne croisait qu’une fois ont maintenant un chemin vers leur chromatique après la capture, 1 sur 8 : les Épées de la Justice continuent les duels, Regieleki et Regidrago restent dans les Ruines, la Tour de Kubfu et Cosmog continuent, et le Phione de la Crique Gelée amène Manaphy chromatique.',
        zh: '只會出現一次的傳說寶可夢，收服後也有拿到異色的路了，機率 8 分之 1：正義之劍會繼續決鬥，Regieleki 和 Regidrago 會繼續待在遺跡，Kubfu 的塔和 Cosmog 也會繼續，冰封海灣的 Phione 會帶來異色 Manaphy。',
      },
      {
        pt: 'Golpes: os que evoluem ou viram duo mantêm a cura do golpe base, dá para escolher quais golpes um golpe em dupla gasta, e a tela de subir de nível mostra os golpes que você já tem e o que cada um faz.',
        en: 'Moves: evolved and duo moves keep their base move’s healing, you can choose which moves a duo spends, and the level-up screen shows the moves you already have and what each does.',
        es: 'Movimientos: los que evolucionan o se vuelven dúo mantienen la curación del movimiento base, puedes elegir qué movimientos gasta un dúo, y la pantalla de subir de nivel muestra los movimientos que ya tienes y lo que hace cada uno.',
        fr: 'Capacités : celles qui évoluent ou deviennent duo gardent le soin de la capacité de base, tu peux choisir quelles capacités un duo consomme, et l’écran de montée de niveau montre les capacités que tu as déjà et ce que fait chacune.',
        zh: '招式：進化或合體的招式會保留原本招式的回復，可以選擇合體招式要用掉哪兩招，升級畫面也會列出你已經有的招式和各自的效果。',
      },
      {
        pt: 'A Zona Safári ficou mais firme na rede: se a resposta de uma bola, fruta, pedra ou isca se perde, o jogo pergunta de novo sozinho, e quando a Zona não responde o aviso aparece por cima do jogo, com a sua sessão salva, em vez de uma tela preta.',
        en: 'The Safari Zone holds up better on the network: if the answer to a ball, berry, rock or bait gets lost, the game asks again on its own, and when the Zone doesn’t answer, the notice shows over the game with your session saved, instead of a black screen.',
        es: 'La Zona Safari aguanta mejor en la red: si la respuesta a una bola, baya, piedra o cebo se pierde, el juego vuelve a preguntar solo, y cuando la Zona no responde, el aviso aparece sobre el juego con tu sesión guardada, en vez de una pantalla negra.',
        fr: 'Le Parc Safari tient mieux sur le réseau : si la réponse à une Ball, une baie, une pierre ou un appât se perd, le jeu redemande tout seul, et quand le Parc ne répond pas, l’avis s’affiche par-dessus le jeu avec ta session sauvegardée, au lieu d’un écran noir.',
        zh: '狩獵地帶的連線更穩定了：丟出球、樹果、石頭或誘餌後回應遺失時，遊戲會自動再問一次；狩獵地帶完全沒有回應時，提示會顯示在遊戲畫面上並告訴你進度已保存，不再是黑畫面。',
      },
    ],
    changes: [
      {
        title: { pt: 'Arena', en: 'Arena', es: 'Arena', fr: 'Arène', zh: '競技場' },
        notes: [
          {
            pt: 'Novo guia "Como jogar a Arena", com os números tirados das regras da própria Arena: até 30 de Energia, metade dela perdida no nocaute, cada aliado no gol acelerando a marcação em 50%, o gol da base que só abre depois de cair um gol de rota, Drednaw e Zapdos e o que cada um dá.',
            en: 'New "How to play the Arena" guide, its numbers taken from the Arena’s own rules: up to 30 Energy, half of it lost on a knockout, each ally in the goal speeding scoring up by 50%, the base goal that only opens after a lane goal falls, Drednaw and Zapdos and what each gives.',
            es: 'Nueva guía "Cómo jugar la Arena", con los números sacados de las reglas de la propia Arena: hasta 30 de Energía, la mitad perdida al caer, cada aliado en la portería acelerando la anotación un 50%, la portería de la base que solo se abre tras caer una de carril, Drednaw y Zapdos y lo que da cada uno.',
            fr: 'Nouveau guide « Comment jouer à l’Arène », ses chiffres tirés des règles de l’Arène elle-même : jusqu’à 30 d’Énergie, la moitié perdue au K.O., chaque allié dans le but qui accélère la marque de 50 %, le but de la base qui n’ouvre qu’après la chute d’un but de couloir, Drednaw et Zapdos et ce que chacun donne.',
            zh: '新的「競技場玩法」說明，數字都取自競技場本身的規則：最多 30 點能量、被打倒會掉一半、同一得分區每多一位隊友得分快 50%、基地得分區要等路線得分區毀壞才開放，以及 Drednaw 和 Zapdos 各給什麼。',
          },
          {
            pt: 'A página de itens mostra os itens segurados que as cartas de nível trazem na Arena: toque num deles para ver o que faz. Nada vem do seu save, então todos começam iguais.',
            en: 'The items page shows the held items level-up cards bring in the Arena: tap one to see what it does. Nothing comes from your save, so everyone starts equal.',
            es: 'La página de objetos muestra los objetos equipados que traen las cartas de nivel en la Arena: toca uno para ver qué hace. Nada viene de tu partida guardada, así que todos empiezan iguales.',
            fr: 'La page des objets montre les objets tenus qu’apportent les cartes de niveau dans l’Arène : touchez-en un pour voir ce qu’il fait. Rien ne vient de votre sauvegarde, donc tout le monde part à égalité.',
            zh: '道具頁列出競技場升級卡會給的攜帶道具：點一下就能看效果。存檔裡的東西都帶不進來，所以大家起點相同。',
          },
          {
            pt: 'Funciona no celular, em pé ou deitado (dá para deslizar entre as páginas), e no computador com as setas. Pulado ou lido, ele fica marcado na conta e no aparelho e não aparece sozinho de novo.',
            en: 'It works on phones, upright or sideways (swipe between pages), and on computers with the arrow keys. Skipped or read, it’s marked on your account and device and won’t show by itself again.',
            es: 'Funciona en el celular, vertical u horizontal (se puede deslizar entre páginas), y en la computadora con las flechas. Saltada o leída, queda marcada en la cuenta y en el dispositivo y no vuelve a aparecer sola.',
            fr: 'Il marche sur téléphone, en portrait ou en paysage (on glisse entre les pages), et sur ordinateur avec les flèches. Passé ou lu, il est noté sur le compte et l’appareil et ne revient plus tout seul.',
            zh: '手機直拿或橫拿都能用（可以滑動換頁），電腦上用方向鍵。跳過或看完後，帳號和裝置都會記住，不會再自己跳出來。',
          },
          {
            pt: 'Um botão alterna entre o 4v4 Padrão e o 3v3 Rápida, e a última página mostra lado a lado o que muda entre eles.',
            en: 'A switch flips between 4v4 Standard and 3v3 Quick, and the last page shows side by side what changes between them.',
            es: 'Un botón alterna entre el 4v4 Estándar y el 3v3 Rápida, y la última página muestra lado a lado lo que cambia entre ellos.',
            fr: 'Un bouton bascule entre le 4v4 Standard et le 3v3 Rapide, et la dernière page montre côte à côte ce qui change entre eux.',
            zh: '可以切換 4v4 標準和 3v3 快速，最後一頁並排列出兩者的不同。',
          },
          {
            pt: 'Ele aparece uma vez antes da sua primeira partida na Arena (dá para pular) e depois abre pelo "Ver o guia" na tela da Arena, pela aba Regras e pelo "Rever tutorial" dos Ajustes durante uma partida.',
            en: 'It shows once before your first Arena match (you can skip it), then opens from "Read the guide" on the Arena screen, the Rules tab and Settings’ "See the tutorial again" during a match.',
            es: 'Aparece una vez antes de tu primera partida en la Arena (se puede saltar) y después se abre desde "Ver la guía" en la pantalla de la Arena, la pestaña Reglas y el "Ver el tutorial otra vez" de los Ajustes durante una partida.',
            fr: 'Il s’affiche une fois avant votre premier match d’Arène (on peut le passer), puis s’ouvre depuis « Voir le guide » sur l’écran de l’Arène, l’onglet Règles et « Revoir le tutoriel » des Réglages pendant un match.',
            zh: '第一次進入競技場比賽前會出現一次（可以跳過），之後可從競技場畫面的「看說明」、規則分頁，以及比賽中設定裡的「重看教學」打開。',
          },
        ],
      },
      {
        title: { pt: 'TMs e itens de evolução no co-op', en: 'TMs and evolution items in co-op', es: 'MT y objetos de evolución en el co-op', fr: 'CT et objets d’évolution en coop', zh: '合作模式的招式學習器與進化道具' },
        notes: [
          {
            pt: 'As TMs armadas na loja (1 ou 2, conforme o nível da loja) entram com você na sala: os primeiros discos de TM que os seus chefes deixam e as primeiras aulas do Tutor ensinam as suas, na ordem em que você armou. Cada jogador vê só os próprios discos, e as TMs de um colega nunca aparecem para você.',
            en: 'The TMs armed at the shop (1 or 2, by the shop’s level) come into the room with you: the first TM discs your bosses leave and the Move Tutor’s first lessons teach yours, in the order you armed them. Each player sees only their own discs, and a teammate’s TMs never show up for you.',
            es: 'Las MT preparadas en la tienda (1 o 2, según el nivel de la tienda) entran contigo en la sala: los primeros discos de MT que dejan tus jefes y las primeras clases del Tutor enseñan las tuyas, en el orden en que las preparaste. Cada jugador ve solo sus propios discos, y las MT de un compañero nunca te aparecen.',
            fr: 'Les CT armées à la boutique (1 ou 2, selon le niveau de la boutique) entrent avec toi dans le salon : les premiers disques de CT que laissent tes boss et les premières leçons du Maître des capacités enseignent les tiennes, dans l’ordre où tu les as armées. Chaque joueur ne voit que ses propres disques, et les CT d’un coéquipier n’apparaissent jamais pour toi.',
            zh: '在商店裝備的招式學習器（依商店等級 1 或 2 張）會跟著你進入房間：你的頭目掉落的前幾張招式學習器和招式教學的前幾堂課，會依你裝備的順序教你的招式。每位玩家只看得到自己的光碟，隊友的招式學習器不會出現在你面前。',
          },
          {
            pt: 'Os itens de evolução que você tem abrem as evoluções deles no co-op como no solo. Dá para armar ou desarmar as TMs na escolha do Pokémon da sala. Nada é gasto: as TMs e os itens continuam na sua conta. O Desafio co-op do dia continua sem eles, como o solo.',
            en: 'The evolution items you own open their evolutions in co-op as they do solo. You can arm or disarm TMs on the room’s Pokémon select. Nothing is used up: the TMs and items stay on your account. The Daily co-op challenge still plays without them, as the solo one does.',
            es: 'Los objetos de evolución que tienes abren sus evoluciones en el co-op como en solitario. Puedes preparar o quitar las MT en la elección de Pokémon de la sala. No se gasta nada: las MT y los objetos siguen en tu cuenta. El Desafío co-op del día sigue sin ellos, como el de solitario.',
            fr: 'Les objets d’évolution que tu possèdes ouvrent leurs évolutions en coop comme en solo. Tu peux armer ou désarmer les CT au choix du Pokémon du salon. Rien n’est consommé : les CT et les objets restent sur ton compte. Le Défi coop du jour se joue toujours sans eux, comme en solo.',
            zh: '你擁有的進化道具在合作模式和單人一樣能開啟對應的進化。可以在房間的寶可夢選擇畫面裝備或卸下招式學習器。不會消耗任何東西：招式學習器和道具都留在你的帳號裡。合作每日挑戰仍然不使用它們，和單人一樣。',
          },
        ],
      },
      {
        title: { pt: 'Evoluções', en: 'Evolutions', es: 'Evoluciones', fr: 'Évolutions', zh: '進化' },
        notes: [
          {
            pt: 'No Nv 20, Galarian Slowpoke abre a tela de escolha com Galarian Slowbro e Galarian Slowking. O clima e o bioma não sorteiam mais: só marcam no card qual combina com onde você está.',
            en: 'At Lv 20, Galarian Slowpoke opens the pick screen with Galarian Slowbro and Galarian Slowking. The weather and biome no longer draw one: they only tag the card that suits where you are.',
            es: 'En el Nv 20, Galarian Slowpoke abre la pantalla de elección con Galarian Slowbro y Galarian Slowking. El clima y el bioma ya no sortean: solo marcan en la carta cuál combina con donde estás.',
          },
        ],
      },
      {
        title: { pt: 'Shiny dos lendários de encontro único', en: 'Shinies of the legends met once', es: 'Shiny de los legendarios de encuentro único', fr: 'Chromatiques des légendaires rencontrés une seule fois', zh: '只出現一次的傳說的異色' },
        notes: [
          {
            pt: 'Depois de capturados, eles continuam aparecendo do jeito de sempre até sair o shiny, com 1 chance em 8: Cobalion, Terrakion e Virizion seguem esperando duelos, e Regieleki e Regidrago seguem dormindo nas Ruínas da Decisão. Capturar o shiny libera a versão shiny no Modo Lendário e o normal fica com você; capturar o normal de novo não dá nada novo, só um aviso.',
            en: 'Once caught, they keep showing up the usual way until their shiny comes, with a 1 in 8 chance: Cobalion, Terrakion and Virizion keep waiting for duels, and Regieleki and Regidrago keep sleeping in the Split-Decision Ruins. Catching the shiny unlocks it in Legend Mode and you keep the normal one; catching the normal one again brings nothing new, just a short note.',
            es: 'Después de capturarlos, siguen apareciendo como siempre hasta que sale el shiny, con 1 posibilidad entre 8: Cobalion, Terrakion y Virizion siguen esperando duelos, y Regieleki y Regidrago siguen durmiendo en las Ruinas de la Elección. Capturar el shiny lo desbloquea en el Modo Legendario y el normal se queda contigo; capturar el normal otra vez no da nada nuevo, solo un aviso.',
            fr: 'Une fois capturés, ils continuent d’apparaître comme d’habitude jusqu’à ce que leur chromatique arrive, avec 1 chance sur 8 : Cobalion, Terrakion et Virizion attendent toujours des duels, et Regieleki et Regidrago dorment toujours dans les Ruines du Choix. Capturer le chromatique le débloque en Mode Légendaire et tu gardes le normal ; capturer de nouveau le normal n’apporte rien de neuf, juste un petit message.',
            zh: '收服之後，牠們會照舊出現，直到異色出現，機率 8 分之 1：Cobalion、Terrakion 和 Virizion 會繼續等待決鬥，Regieleki 和 Regidrago 會繼續在抉擇遺跡沉睡。收服異色會在傳說模式解鎖異色，普通的也留在你身邊；再次收服普通的不會得到新東西，只有一則提示。',
          },
          {
            pt: 'Os que nunca aparecem shiny ganham o shiny pelo próprio caminho, também 1 em 8: com o Kubfu, o último andar da Torre do Dojo fica aberto; com o Solgaleo e a Lunala, os Cosmogs continuam chegando; com o Manaphy, cada Phione capturado na Baía Gelada pode trazer o Manaphy shiny; e o Keldeo shiny chega de presente quando você tiver o shiny das três Espadas. O shiny chega no Presente do lobby.',
            en: 'The ones never met shiny get it their own way, also 1 in 8: with Kubfu, the Dojo Tower’s last floor stays open; with Solgaleo and Lunala, Cosmogs keep coming; with Manaphy, each Phione caught in the Frozen Cove may bring shiny Manaphy; and shiny Keldeo comes as a gift once you have all three Swords’ shinies. The shiny arrives in the lobby’s Gift.',
            es: 'Los que nunca aparecen shiny lo consiguen por su propio camino, también 1 de cada 8: con Kubfu, el último piso de la Torre del Dojo queda abierto; con Solgaleo y Lunala, siguen llegando Cosmogs; con Manaphy, cada Phione capturado en la Bahía Helada puede traer a Manaphy shiny; y Keldeo shiny llega de regalo cuando tengas el shiny de las tres Espadas. El shiny llega al Regalo del lobby.',
            fr: 'Ceux qu’on ne croise jamais chromatiques l’obtiennent par leur propre chemin, aussi 1 sur 8 : avec Kubfu, le dernier étage de la Tour du Dojo reste ouvert ; avec Solgaleo et Lunala, les Cosmog continuent d’arriver ; avec Manaphy, chaque Phione capturé dans la Crique Gelée peut amener Manaphy chromatique ; et Keldeo chromatique arrive en cadeau quand tu as le chromatique des trois Épées. Le chromatique arrive dans le Cadeau du lobby.',
            zh: '從不以異色出現的，就靠自己的路線拿到異色，同樣是 8 分之 1：有了 Kubfu，道館之塔的最後一層會繼續開放；有了 Solgaleo 和 Lunala，Cosmog 會繼續到來；有了 Manaphy，在冰封海灣每捕捉一隻 Phione 都可能帶來異色 Manaphy；集齊三把劍的異色後，異色 Keldeo 會以禮物送達。異色會送到大廳的禮物裡。',
          },
        ],
      },
      {
        title: { pt: 'Golpes', en: 'Moves', es: 'Movimientos', fr: 'Capacités', zh: '招式' },
        notes: [
          {
            pt: 'Stone Axe não tem mais limite de 16 lascas no chão: cada lasca fica os 5 s (6 s a partir do Lv 4) que o card mostra, então itens que aumentam a quantidade ou encurtam a recarga agora deixam mais lascas ao mesmo tempo. O upgrade do Lv 4 passa a dar +1 s em vez de +4 s, que o limite não deixava valer.',
            en: 'Stone Axe no longer caps its splinters at 16 on the ground: each splinter stays the 5 s (6 s from Lv 4) its card shows, so items that add amount or shorten the cooldown now keep more splinters out at once. The Lv 4 upgrade now gives +1 s instead of +4 s, which the cap never let count.',
            es: 'Stone Axe ya no limita sus astillas a 16 en el suelo: cada astilla se queda los 5 s (6 s desde el Nv 4) que muestra su tarjeta, así que los objetos que suman cantidad o acortan la recarga ahora dejan más astillas a la vez. La mejora del Nv 4 ahora da +1 s en vez de +4 s, que el límite nunca dejaba valer.',
            fr: 'Stone Axe ne limite plus ses éclats à 16 au sol : chaque éclat reste les 5 s (6 s dès le Nv 4) qu’indique sa carte, donc les objets qui ajoutent des projectiles ou raccourcissent la recharge laissent maintenant plus d’éclats à la fois. L’amélioration du Nv 4 donne +1 s au lieu de +4 s, que la limite ne laissait jamais compter.',
            zh: 'Stone Axe 地上的碎石不再有 16 個的上限：每塊碎石都會停留卡片上寫的 5 秒（Lv 4 起 6 秒），所以增加數量或縮短冷卻的道具現在能讓更多碎石同時留在場上。Lv 4 的強化改為 +1 秒，取代以前被上限抵消的 +4 秒。',
          },
          {
            pt: 'A cura herdada é a do golpe base: a do fork de cura ou a do próprio golpe (como Giga Drain ou Bitter Blade). Num duo, vale a maior entre os dois golpes, sem somar; se o golpe novo já cura por conta própria, vale a maior das duas. Os outros efeitos do golpe base (ricochete, explosão, rastro…) não passam.',
            en: 'The healing carried over is the base move’s: its healing fork’s or the move’s own (like Giga Drain or Bitter Blade). In a duo, the greater of the two moves counts, not their sum; if the new move already heals on its own, the greater of the two counts. The base move’s other effects (bounce, blast, trail…) don’t carry over.',
            es: 'La curación heredada es la del movimiento base: la de su bifurcación de curación o la del propio movimiento (como Giga Drain o Bitter Blade). En un dúo vale la mayor de los dos movimientos, sin sumar; si el nuevo ya cura por su cuenta, vale la mayor de las dos. Los demás efectos del movimiento base (rebote, explosión, rastro…) no pasan.',
            fr: 'Le soin hérité est celui de la capacité de base : celui de sa branche de soin ou le sien propre (comme Giga Drain ou Bitter Blade). Dans un duo, c’est le plus grand des deux qui compte, sans les additionner ; si la nouvelle capacité soigne déjà d’elle-même, c’est le plus grand des deux. Les autres effets de la capacité de base (rebond, explosion, traînée…) ne passent pas.',
            zh: '繼承的是原本招式的回復：回復分支的，或招式本身的（例如 Giga Drain 或 Bitter Blade）。雙重招式取兩個招式中較高的那個，不會相加；如果新招式本身就會回復，也是取兩者中較高的。原本招式的其他效果（彈射、爆炸、軌跡…）不會繼承。',
          },
          {
            pt: 'A cura herdada segue o mesmo teto por golpe de qualquer roubo de vida e cura pela metade no Pesadelo. A descrição do golpe evoluído ou do duo mostra a cura que ele herdou.',
            en: 'The healing carried over follows the same per-move cap as any life drain, and heals half as much in Nightmare. The evolved or duo move’s description shows the healing it inherited.',
            es: 'La curación heredada sigue el mismo tope por movimiento que cualquier robo de vida y cura la mitad en Pesadilla. La descripción del movimiento evolucionado o del dúo muestra la curación que heredó.',
            fr: 'Le soin hérité suit le même plafond par capacité que tout vol de vie, et soigne moitié moins en Cauchemar. La description de la capacité évoluée ou du duo montre le soin hérité.',
            zh: '繼承的回復和所有吸取一樣有每個招式的上限，在噩夢難度回復減半。進化招式或雙重招式的說明會顯示它繼承的回復。',
          },
          {
            pt: 'Venom Drench (linha do Skrelp) com a Divisão: os dois projéteis que saem do acerto causavam dano infinito e derrubavam qualquer inimigo, chefes incluídos. Agora causam 55% do dano do glob, como a Divisão de qualquer outro golpe, e não crescem mais com a distância.',
            en: 'Venom Drench (Skrelp’s line) with Split: the two shots that fan out from the hit dealt infinite damage and took down any foe, bosses included. They now deal 55% of the glob’s damage, like any other move’s Split, and no longer grow with distance.',
            es: 'Venom Drench (línea de Skrelp) con División: los dos proyectiles que salen del impacto hacían daño infinito y derribaban a cualquier enemigo, jefes incluidos. Ahora hacen el 55% del daño del glóbulo, como la División de cualquier otro movimiento, y ya no crecen con la distancia.',
            fr: 'Venom Drench (lignée de Skrelp) avec Division : les deux projectiles issus de l’impact infligeaient des dégâts infinis et abattaient n’importe quel ennemi, boss compris. Ils infligent désormais 55 % des dégâts du globule, comme la Division de toute autre capacité, et ne grossissent plus avec la distance.',
            zh: 'Venom Drench（Skrelp 一族）帶分裂時：命中後分出的兩發投射物會造成無限傷害，任何敵人都一擊倒下，首領也不例外。現在它們造成毒液球 55% 的傷害，和其他招式的分裂一樣，也不再隨距離變大。',
          },
        ],
      },
      {
        title: { pt: 'Golpes em dupla', en: 'Duo moves', es: 'Movimientos dúo', fr: 'Capacités duo', zh: '合體招式' },
        notes: [
          {
            pt: 'Quando dá para fazer o mesmo golpe em dupla com mais de um par dos seus golpes (dois golpes de Fogo no máximo e um de Planta, por exemplo), tocar na carta do duo agora pergunta quais golpes ele gasta, mostrando o par que sai, o duo que entra e o que fica. Antes o jogo gastava sozinho os mais fracos. Com um par só, nada muda, e Voltar devolve as cartas como estavam.',
            en: 'When more than one pair of your moves can make the same duo move (two maxed Fire moves and a Grass one, say), tapping the duo card now asks which moves it spends, showing the pair that goes, the duo that comes and what stays. Before, the game spent the weakest ones on its own. With a single pair nothing changes, and Back returns the cards as they were.',
            es: 'Cuando se puede hacer el mismo movimiento dúo con más de un par de tus movimientos (dos de Fuego al máximo y uno de Planta, por ejemplo), tocar la carta del dúo ahora pregunta qué movimientos gasta, mostrando el par que se va, el dúo que entra y lo que se queda. Antes el juego gastaba solo los más débiles. Con un solo par nada cambia, y Volver devuelve las cartas como estaban.',
            fr: 'Quand plusieurs paires de vos capacités peuvent donner la même capacité duo (deux capacités Feu au maximum et une Plante, par exemple), toucher la carte du duo demande maintenant lesquelles il consomme, en montrant la paire qui part, le duo qui arrive et ce qui reste. Avant, le jeu consommait tout seul les plus faibles. Avec une seule paire, rien ne change, et Retour rend les cartes telles qu’elles étaient.',
            zh: '當你有不只一組招式能合成同一個合體招式時（例如兩招滿級的火屬性和一招草屬性），點選合體卡片現在會問要用掉哪兩招，並顯示用掉的兩招、合成的招式和留下來的招式。以前遊戲會自己用掉最弱的。只有一組時什麼都不變，按「返回」會回到原本的卡片。',
          },
        ],
      },
      {
        title: { pt: 'Subir de nível', en: 'Level up', es: 'Subir de nivel', fr: 'Montée de niveau', zh: '升級' },
        notes: [
          {
            pt: 'A tela de escolher golpe ao subir de nível mostra embaixo dos cards os golpes que você já tem, com o nível de cada um. Segure um deles no celular, passe o mouse ou pare o cursor do teclado ou do controle nele para ver o que ele faz: descrição, nível, números e o caminho escolhido em cada bifurcação. Olhar nunca escolhe um card, e a escolha continua igual.',
            en: 'The level-up screen now shows the moves you already have under the cards, with each one’s level. Hold one on your phone, hover it with the mouse or rest the keyboard or controller cursor on it to see what it does: description, level, numbers and the path taken at each fork. Looking never picks a card, and picking works as before.',
            es: 'La pantalla de elegir movimiento al subir de nivel muestra debajo de las cartas los movimientos que ya tienes, con el nivel de cada uno. Mantén uno en el celular, pasa el mouse o deja el cursor del teclado o del control sobre él para ver lo que hace: descripción, nivel, números y el camino elegido en cada bifurcación. Mirar nunca elige una carta, y elegir sigue igual.',
            fr: 'L’écran de montée de niveau affiche sous les cartes les capacités que tu as déjà, avec le niveau de chacune. Maintiens-en une sur ton téléphone, survole-la à la souris ou pose dessus le curseur du clavier ou de la manette pour voir ce qu’elle fait : description, niveau, chiffres et la voie prise à chaque embranchement. Regarder ne choisit jamais une carte, et le choix reste le même.',
            zh: '升級選招式的畫面現在會在卡片下方列出你已經有的招式和各自的等級。在手機上長按、用滑鼠移過去，或用鍵盤、手把的游標停在上面，就能看到它的效果：說明、等級、數值，以及每個分支選了哪條路。查看不會選到卡片，選擇方式也和以前一樣。',
          },
        ],
      },
      {
        title: { pt: 'Mega Evolução', en: 'Mega Evolution', es: 'Megaevolución', fr: 'Méga-Évolution', zh: '超級進化' },
        notes: [
          {
            pt: 'As Megas que ainda não têm sprite no PMD SpriteCollab (como Mega Venusaur e Mega Blaziken) ganharam uma aura arco-íris nos pés enquanto duram, e um aviso ao Mega Evoluir e na aba Mega da seleção de parceiro explica que elas ainda usam a aparência normal.',
            en: 'Megas with no PMD SpriteCollab sprite yet (like Mega Venusaur and Mega Blaziken) now get a rainbow aura at their feet while they last, and a notice as they Mega Evolve and in the partner select’s Mega tab says they still use the regular look.',
            es: 'Las Megas que aún no tienen sprite en PMD SpriteCollab (como Mega Venusaur y Mega Blaziken) ahora tienen un aura arcoíris a sus pies mientras duran, y un aviso al megaevolucionar y en la pestaña Mega de la selección de compañero explica que aún usan la apariencia normal.',
            fr: 'Les Méga qui n’ont pas encore de sprite PMD SpriteCollab (comme Mega Venusaur et Mega Blaziken) ont maintenant une aura arc-en-ciel à leurs pieds tant qu’elles durent, et un message à la Méga-Évolution et dans l’onglet Méga de la sélection du partenaire explique qu’elles gardent l’apparence normale.',
            zh: '還沒有 PMD SpriteCollab 圖像的超級進化（例如 Mega Venusaur 和 Mega Blaziken）持續期間，腳下會出現彩虹光環；超級進化時和夥伴選擇的超級進化分頁也會提示牠們仍使用一般外觀。',
          },
          {
            pt: 'As Megas que já têm sprite próprio, como Mega Sceptile e Mega Charizard X, continuam iguais. Quando os artistas do SpriteCollab publicarem o sprite de uma Mega, ela passa a usá-lo e o aviso some.',
            en: 'Megas that already have their own sprite, like Mega Sceptile and Mega Charizard X, stay the same. Once the SpriteCollab artists publish a Mega’s sprite, it switches to it and the notice goes away.',
            es: 'Las Megas que ya tienen sprite propio, como Mega Sceptile y Mega Charizard X, siguen igual. Cuando los artistas de SpriteCollab publiquen el sprite de una Mega, pasa a usarlo y el aviso desaparece.',
          },
        ],
      },
      {
        title: { pt: 'Desempenho', en: 'Performance', es: 'Rendimiento', fr: 'Performances', zh: '效能' },
        notes: [
          {
            pt: 'O presságio, o portal e a luta contra o Dialga não engasgam mais em celulares mais simples: os anéis do tempo que cruzam a tela ficaram bem mais leves de desenhar, com o mesmo visual. Outros anéis grandes que crescem pela tela, como as ondas de choque dos chefes, também pesam menos.',
            en: 'Dialga’s omen, portal and fight no longer stutter on simpler phones: the rings of time sweeping across the screen are much lighter to draw now, and look the same. Other big rings growing across the screen, such as bosses’ shockwaves, cost less too.',
            es: 'El presagio, el portal y la pelea contra Dialga ya no se traban en celulares más sencillos: los anillos del tiempo que cruzan la pantalla ahora son mucho más livianos de dibujar, con el mismo aspecto. Otros anillos grandes que crecen por la pantalla, como las ondas de choque de los jefes, también pesan menos.',
            fr: 'Le présage, le portail et le combat contre Dialga ne saccadent plus sur les mobiles plus modestes : les anneaux du temps qui traversent l’écran sont bien plus légers à dessiner, avec le même rendu. D’autres grands anneaux qui s’étendent sur l’écran, comme les ondes de choc des boss, pèsent moins aussi.',
            zh: 'Dialga 的預兆、傳送門與戰鬥在較普通的手機上不再卡頓：橫越畫面的時間光環現在畫起來輕得多，外觀不變。其他在畫面上擴散的大光環，例如頭目的衝擊波，負擔也變輕了。',
          },
          {
            pt: 'Um anel grande que muda de tamanho a cada quadro agora é desenhado direto na tela, linha por linha, em vez de numa camada do tamanho da tela que era limpa e colada de novo a cada quadro. Os anéis que ficam do mesmo tamanho continuam guardados prontos. Num celular lento, a fenda do Dialga passou de cerca de 22 para 33 quadros por segundo nos nossos testes.',
            en: 'A big ring that changes size every frame is now drawn straight onto the screen, row by row, instead of on a screen-sized layer that was cleared and pasted again every frame. Rings that keep their size are still kept ready. On a slow phone, Dialga’s rift went from about 22 to 33 frames per second in our tests.',
            es: 'Un anillo grande que cambia de tamaño en cada cuadro ahora se dibuja directo en la pantalla, fila por fila, en vez de en una capa del tamaño de la pantalla que se limpiaba y se pegaba de nuevo en cada cuadro. Los anillos que mantienen su tamaño siguen guardados listos. En un celular lento, la grieta de Dialga pasó de unos 22 a 33 cuadros por segundo en nuestras pruebas.',
          },
        ],
      },
      {
        title: { pt: 'Espadas da Justiça', en: 'Swords of Justice', es: 'Espadas de la Justicia', fr: 'Épées de la Justice', zh: '正義之劍' },
        notes: [
          {
            pt: 'Os golpes que carregam o Pokémon (Flame Charge, Aqua Step, Quick Attack e os outros de investida) agora param no círculo onde a Espada da Justiça espera, como já paravam em portais, baús, acampamentos e na toca da Tera Raid. Antes, eles tiravam o Pokémon do círculo a cada uso e o duelo nunca começava, o que impedia capturar as três Espadas e, com elas, o Keldeo.',
            en: 'Moves that carry your Pokémon (Flame Charge, Aqua Step, Quick Attack and the other lunges) now stop in the circle where a Sword of Justice waits, as they already did at portals, chests, camps and Tera Raid dens. Before, they hopped your Pokémon out of the circle on every use and the duel never started, which kept you from catching the three Swords and, with them, Keldeo.',
            es: 'Los movimientos que llevan a tu Pokémon (Flame Charge, Aqua Step, Quick Attack y las otras embestidas) ahora se detienen en el círculo donde espera una Espada de la Justicia, como ya hacían en portales, cofres, campamentos y en la guarida de la Tera Raid. Antes sacaban a tu Pokémon del círculo en cada uso y el duelo nunca empezaba, lo que impedía capturar las tres Espadas y, con ellas, a Keldeo.',
            fr: 'Les capacités qui emportent ton Pokémon (Flame Charge, Aqua Step, Quick Attack et les autres charges) s’arrêtent désormais dans le cercle où attend une Épée de la Justice, comme elles le faisaient déjà aux portails, aux coffres, aux campements et à l’antre de la Tera Raid. Avant, elles sortaient ton Pokémon du cercle à chaque utilisation et le duel ne commençait jamais, ce qui empêchait de capturer les trois Épées et, avec elles, Keldeo.',
            zh: '會帶著寶可夢移動的招式（Flame Charge、Aqua Step、Quick Attack 和其他衝刺招式）現在會停在正義之劍等待的圓圈裡，就像在傳送門、寶箱、營地和太晶團體戰巢穴一樣。之前每次使用都會把寶可夢帶出圓圈，決鬥一直無法開始，導致無法捕捉三把正義之劍，也就拿不到 Keldeo。',
          },
        ],
      },
      {
        title: { pt: 'Chapéus da Boutique', en: 'Boutique hats', es: 'Sombreros de la Boutique', fr: 'Chapeaux de la Boutique', zh: '精品店的帽子' },
        notes: [
          {
            pt: 'De lado, os chapéus agora ficam na cabeça de Onix, Eelektross, Galarian Linoone, Numel e Dondozo, e não mais no meio das costas.',
            en: 'From the side, hats now sit on the head of Onix, Eelektross, Galarian Linoone, Numel and Dondozo, not the middle of the back.',
            es: 'De lado, los sombreros ahora van en la cabeza de Onix, Eelektross, Galarian Linoone, Numel y Dondozo, ya no en medio de la espalda.',
            fr: 'De profil, les chapeaux se posent maintenant sur la tête d’Onix, Eelektross, Galarian Linoone, Numel et Dondozo, et non plus au milieu du dos.',
            zh: '從側面看，Onix、Eelektross、Galarian Linoone、Numel、Dondozo 的帽子現在會戴在頭上，不再跑到背中間。',
          },
          {
            pt: 'De lado, o chapéu procura a cabeça perto do focinho: quando a cabeça emenda no corpo (cobras, peixes, quadrúpedes de corpo comprido, corcovas e bulbos atrás da cabeça), ele não se espalha mais pelas costas, e fica do tamanho da cabeça.',
            en: 'From the side, the hat looks for the head near the snout: when the head runs into the body (serpents, fish, long-bodied quadrupeds, humps and bulbs behind the head), it no longer spreads over the back, and it’s sized to the head.',
            es: 'De lado, el sombrero busca la cabeza cerca del hocico: cuando la cabeza se une al cuerpo (serpientes, peces, cuadrúpedos de cuerpo largo, jorobas y bulbos detrás de la cabeza), ya no se extiende por la espalda y queda del tamaño de la cabeza.',
            fr: 'De profil, le chapeau cherche la tête près du museau : quand la tête se fond dans le corps (serpents, poissons, quadrupèdes au long corps, bosses et bulbes derrière la tête), il ne s’étale plus sur le dos et prend la taille de la tête.',
            zh: '從側面看，帽子會在口鼻附近找頭：頭和身體連在一起時（蛇、魚、身體長的四足寶可夢、頭後面的駝峰或花苞），帽子不再攤在背上，大小也配合頭部。',
          },
          {
            pt: 'Onix, Palkia e Dondozo ganharam ajuste à mão: o chapéu não cai mais no rosto do Onix nem do Dondozo, e o da Palkia deixou de ser do tamanho do corpo inteiro. A Stakataka não usa mais chapéu: ele caía no meio do muro.',
            en: 'Onix, Palkia and Dondozo were fitted by hand: the hat no longer lands on Onix’s or Dondozo’s face, and Palkia’s is no longer as big as its whole body. Stakataka no longer wears hats: they landed in the middle of its wall.',
            es: 'Onix, Palkia y Dondozo recibieron un ajuste a mano: el sombrero ya no cae en la cara de Onix ni de Dondozo, y el de Palkia ya no es del tamaño de todo su cuerpo. Stakataka ya no usa sombrero: caía en medio de su muro.',
            fr: 'Onix, Palkia et Dondozo ont été ajustés à la main : le chapeau ne tombe plus sur le visage d’Onix ni de Dondozo, et celui de Palkia n’est plus aussi grand que tout son corps. Stakataka ne porte plus de chapeau : il tombait au milieu de son mur.',
            zh: 'Onix、Palkia 和 Dondozo 經過手動調整：帽子不會再落到 Onix 和 Dondozo 的臉上，Palkia 的帽子也不再和整個身體一樣大。Stakataka 不再戴帽子：帽子會落在牆的中間。',
          },
        ],
      },
      {
        title: { pt: 'Torre do Dojo', en: 'Dojo Tower', es: 'Torre del Dojo', fr: 'Tour du Dojo', zh: '道館之塔' },
        notes: [
          {
            pt: 'Nas provas da Torre do Kubfu, a placa com o tempo e o objetivo não cobre mais o minimapa: em telas estreitas ela fica mais fina, e no celular em pé desce para baixo do mapa. Assim dá para ver para onde os Wobbuffet fugiram.',
            en: 'In Kubfu’s Tower trials, the card with the clock and the goal no longer covers the minimap: on narrow screens it gets slimmer, and on a phone held upright it moves below the map. Now you can see where the Wobbuffet ran off to.',
            es: 'En las pruebas de la Torre de Kubfu, la placa con el tiempo y el objetivo ya no tapa el minimapa: en pantallas estrechas se hace más angosta, y en el celular en vertical baja debajo del mapa. Así se ve adónde huyeron los Wobbuffet.',
            fr: 'Dans les épreuves de la Tour de Kubfu, le panneau avec le chrono et l’objectif ne cache plus la mini-carte : sur les écrans étroits il s’affine, et sur un téléphone tenu droit il passe sous la carte. On voit enfin où les Wobbuffet se sont enfuis.',
            zh: '在 Kubfu 之塔的試煉中，顯示時間和目標的告示牌不會再擋住小地圖：在較窄的螢幕上會變窄，直立拿手機時會移到地圖下方。這樣就能看到 Wobbuffet 逃到哪裡了。',
          },
        ],
      },
      {
        title: { pt: 'Textos no celular', en: 'Text on phones', es: 'Textos en el celular', fr: 'Textes sur mobile', zh: '手機上的文字' },
        notes: [
          {
            pt: 'Ao abrir o jogo, principalmente no Android, as letras não piscam mais numa fonte comum antes de virar a fonte do jogo, nem dão um pulo: as fontes começam a carregar logo de cara e os textos esperam por elas um instante.',
            en: 'Opening the game, Android especially, text no longer flashes in a plain font before turning into the game’s font, nor jumps: the fonts start loading right away and the text waits a moment for them.',
            es: 'Al abrir el juego, sobre todo en Android, las letras ya no parpadean en una fuente común antes de pasar a la fuente del juego, ni dan un salto: las fuentes empiezan a cargar de inmediato y los textos las esperan un instante.',
            fr: 'À l’ouverture du jeu, surtout sur Android, les lettres ne clignotent plus dans une police ordinaire avant de passer à celle du jeu, et ne sautent plus : les polices se chargent dès le début et les textes les attendent un instant.',
            zh: '打開遊戲時（尤其是 Android），文字不會再先用普通字型閃一下才變成遊戲字型，也不會跳動了：字型一開始就會載入，文字會稍等它們一下。',
          },
          {
            pt: 'Na tela de início, o “Toque para começar” aparece junto com o logo, já no lugar certo, em vez de surgir no meio da tela e descer quando o logo chega.',
            en: 'On the start screen, “Tap to start” shows up together with the logo, already in its place, instead of appearing mid-screen and dropping down when the logo arrives.',
            es: 'En la pantalla de inicio, el “Toca para empezar” aparece junto con el logo, ya en su lugar, en vez de surgir en medio de la pantalla y bajar cuando llega el logo.',
            fr: 'Sur l’écran d’accueil, « Touche pour commencer » apparaît en même temps que le logo, déjà à sa place, au lieu de surgir au milieu de l’écran puis de descendre quand le logo arrive.',
            zh: '在開始畫面，「點擊開始」會和標誌一起出現，直接在正確的位置，而不是先出現在畫面中間、等標誌出來再往下掉。',
          },
        ],
      },
      {
        title: { pt: 'Zona Safári', en: 'Safari Zone', es: 'Zona Safari', fr: 'Parc Safari', zh: '狩獵地帶' },
        notes: [
          {
            pt: 'Uma tecla segurada quando a janela perde o foco, a aba fica escondida ou a página sai de cena é solta na hora, na Zona Safári e nos mini games do Realm (Máquina de Pelúcias, Chuva de Frutas e os outros). Antes, o Pokémon seguia andando sozinho até a tecla ser apertada de novo. Um toque que o sistema não terminou (um gesto do sistema, a troca de apps) também não prende mais o controle na tela.',
            en: 'A key held when the window loses focus, the tab is hidden or the page goes away is let go at once, in the Safari Zone and the Realm’s mini games (Plush Claw Machine, Berry Rain and the rest). Before, your Pokémon kept walking on its own until the key was pressed again. A touch the system never ended (a system gesture, switching apps) no longer holds the on-screen stick down either.',
            es: 'Una tecla apretada cuando la ventana pierde el foco, la pestaña se oculta o la página se va se suelta al instante, en la Zona Safari y en los minijuegos del Realm (Máquina de Peluches, Lluvia de Bayas y los demás). Antes, el Pokémon seguía caminando solo hasta volver a apretar la tecla. Un toque que el sistema no terminó (un gesto del sistema, cambiar de app) tampoco deja trabado el control en pantalla.',
            fr: 'Une touche enfoncée quand la fenêtre perd le focus, que l’onglet est masqué ou que la page s’en va est relâchée aussitôt, dans le Parc Safari et les mini-jeux du Realm (Machine à Peluches, Pluie de Baies et les autres). Avant, le Pokémon continuait à marcher tout seul jusqu’à ce qu’on appuie de nouveau sur la touche. Un toucher que le système n’a jamais terminé (un geste système, un changement d’app) ne bloque plus non plus le joystick à l’écran.',
            zh: '在狩獵地帶和 Realm 的小遊戲（玩偶夾娃娃機、樹果雨等）中，按住的按鍵在視窗失去焦點、分頁被隱藏或頁面離開時會立刻放開。以前寶可夢會一直自己走，直到再按一次那個鍵。系統沒有結束的觸控（系統手勢、切換 App）也不會再讓畫面上的搖桿卡住。',
          },
          {
            pt: 'Na Zona Safári, se a resposta de uma bola, fruta, pedra ou isca se perde numa rede instável, o jogo pergunta de novo sozinho e a batalha continua de onde estava.',
            en: 'In the Safari Zone, if the answer to a ball, berry, rock or bait gets lost on a shaky network, the game asks again on its own and the battle goes on where it was.',
            es: 'En la Zona Safari, si la respuesta a una bola, baya, piedra o cebo se pierde en una red inestable, el juego vuelve a preguntar solo y la batalla sigue donde estaba.',
            fr: 'Dans le Parc Safari, si la réponse à une Ball, une baie, une pierre ou un appât se perd sur un réseau instable, le jeu redemande tout seul et le combat reprend là où il en était.',
            zh: '在狩獵地帶，如果在不穩定的網路上丟出球、樹果、石頭或誘餌後回應遺失，遊戲會自動再問一次，戰鬥從原處繼續。',
          },
          {
            pt: 'Quando a Zona não responde de jeito nenhum, o aviso aparece por cima do campo ou da batalha, e não mais numa tela preta que parecia travada.',
            en: 'When the Zone doesn’t answer at all, the notice shows over the field or the battle, no longer on a black screen that looked frozen.',
            es: 'Cuando la Zona no responde de ninguna forma, el aviso aparece sobre el campo o la batalla, y ya no en una pantalla negra que parecía colgada.',
            fr: 'Quand le Parc ne répond vraiment pas, l’avis s’affiche par-dessus le terrain ou le combat, et non plus sur un écran noir qui semblait figé.',
            zh: '當狩獵地帶完全沒有回應時，提示會顯示在草原或戰鬥畫面上，不再是看起來像當機的黑畫面。',
          },
          {
            pt: 'O aviso diz que a sua sessão está salva, e “Tentar de novo” volta para ela do jeito que estava, com o mesmo Pokémon na sua frente.',
            en: 'The notice says your session is saved, and “Try again” takes you back to it as it was, with the same Pokémon in front of you.',
            es: 'El aviso dice que tu sesión está guardada, y “Reintentar” te devuelve a ella tal como estaba, con el mismo Pokémon delante.',
            fr: 'L’avis indique que ta session est sauvegardée, et « Réessayer » te ramène dedans telle qu’elle était, avec le même Pokémon devant toi.',
            zh: '提示會告訴你進度已保存，按「再試一次」就會回到原本的狀態，面前還是同一隻寶可夢。',
          },
          {
            pt: 'Uma ação cuja resposta se perde na volta é enviada de novo, até duas vezes, como a mesma jogada: o servidor devolve o resultado que já tinha guardado, sem rolar os dados outra vez. Recusas de verdade (sem bolas, sem ₽, sessão encerrada) continuam aparecendo na hora.',
            en: 'An action whose answer gets lost on the way back is sent again, up to twice, as the same move: the server hands back the result it had already kept, without rolling the dice again. Real refusals (no balls, no ₽, session over) still show at once.',
            es: 'Una acción cuya respuesta se pierde de vuelta se envía de nuevo, hasta dos veces, como la misma jugada: el servidor devuelve el resultado que ya había guardado, sin volver a tirar los dados. Los rechazos de verdad (sin bolas, sin ₽, sesión terminada) siguen apareciendo al momento.',
            fr: 'Une action dont la réponse se perd au retour est renvoyée, jusqu’à deux fois, comme le même coup : le serveur rend le résultat qu’il avait déjà gardé, sans relancer les dés. Les vrais refus (plus de Balls, pas assez de ₽, session finie) s’affichent toujours tout de suite.',
            zh: '回應在回程中遺失的動作會以同一步再送出，最多兩次：伺服器會交回已經保存的結果，不會重新擲骰。真正的拒絕（沒有球、₽ 不夠、這一輪已結束）仍會立即顯示。',
          },
          {
            pt: 'Abrir a Zona também tenta de novo sozinho quando a resposta não chega.',
            en: 'Opening the Zone also tries again on its own when the answer doesn’t arrive.',
            es: 'Abrir la Zona también vuelve a intentarlo solo cuando la respuesta no llega.',
            fr: 'Ouvrir le Parc réessaie aussi tout seul quand la réponse n’arrive pas.',
            zh: '開啟狩獵地帶時如果沒收到回應，也會自動再試。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-30',
    title: { pt: 'Pontes da Zona Safári', en: 'Safari Zone bridges', es: 'Puentes de la Zona Safari', fr: 'Ponts du Parc Safari', zh: '狩獵地帶的橋' },
    highlights: [
      {
        pt: 'Último dia da Black Friday: o Kecleon conta no lobby o que as gemas compram (skins, chapéus, rastros, títulos, placas e efeitos da Arena, tudo só visual) e lembra dos +50% de gemas em todo pacote pago, pelo mesmo preço. Um card no Hoje mostra o tempo que falta.',
        en: 'Last day of Black Friday: Kecleon tells you in the lobby what gems buy (skins, hats, trails, titles, name plates and Arena effects, all looks only) and reminds you of +50% gems on every paid pack, for the same price. A card in Today shows the time left.',
        es: 'Último día del Black Friday: Kecleon te cuenta en el lobby lo que compran las gemas (skins, sombreros, rastros, títulos, placas y efectos de la Arena, todo visual) y recuerda el +50% de gemas en todo paquete pagado, al mismo precio. Una tarjeta en Hoy muestra el tiempo que queda.',
        fr: 'Dernier jour du Black Friday : Kecleon raconte dans le lobby ce que les gemmes achètent (skins, chapeaux, traînées, titres, plaques et effets de l’Arène, que du style) et rappelle les +50 % de gemmes sur chaque pack payant, au même prix. Une carte dans Aujourd’hui montre le temps restant.',
        zh: '黑色星期五最後一天：Kecleon 在大廳告訴你寶石可以買什麼（造型皮膚、帽子、軌跡、稱號、名牌和競技場特效，全是外觀），並提醒所有付費寶石包多送 50%，價錢不變。「今日」裡的卡片會顯示剩下的時間。',
      },
      {
        pt: 'No Brejo Sombrio da Zona Safári, a ponte da ilha do centro agora chega às margens: dá para atravessar dela para as quatro áreas de grama.',
        en: 'In the Safari Zone’s Gloomy Marsh, the center island’s bridge now reaches the shores: you can cross from it to all four grass areas.',
        es: 'En el Pantano Sombrío de la Zona Safari, el puente de la isla del centro ahora llega a las orillas: se puede cruzar desde ella a las cuatro zonas de hierba.',
        fr: 'Dans le Marais Sombre du Parc Safari, le pont de l’île centrale atteint enfin les rives : on peut traverser vers les quatre zones d’herbes.',
        zh: '在狩獵地帶的幽暗沼澤，中央小島的橋現在通到岸邊了：可以從小島走到四片草叢。',
      },
      {
        pt: 'A praça do brejo fica fechada pelas árvores: a entrada é pelo portão, e não dá mais para andar por dentro da mata ao lado da cabana.',
        en: 'The marsh’s plaza is closed off by the trees: you go in through the gate, and you can no longer walk through the woods beside the booth.',
        es: 'La plaza del pantano queda cerrada por los árboles: se entra por el portón, y ya no se puede caminar por dentro del bosque junto a la caseta.',
        fr: 'La place du marais est fermée par les arbres : on entre par le portail, et on ne peut plus marcher à travers le bois à côté de la cabane.',
        zh: '沼澤的廣場被樹林圍起來了：要從大門進去，也不能再穿過小屋旁的樹林。',
      },
      {
        pt: 'As pedras e arbustos não aparecem mais em cima das pontes nem nas pontas delas, em nenhuma reserva. Na Baía Gelada, a ponte não tem mais uma pedra no meio do caminho.',
        en: 'Rocks and shrubs no longer show up on bridges or at their ends, in any preserve. In the Frozen Cove, the bridge no longer has a rock in the way.',
        es: 'Las piedras y los arbustos ya no aparecen encima de los puentes ni en sus extremos, en ninguna reserva. En la Bahía Helada, el puente ya no tiene una piedra en medio del camino.',
        fr: 'Les rochers et les buissons n’apparaissent plus sur les ponts ni à leurs extrémités, dans aucune réserve. Dans la Crique Gelée, le pont n’a plus de rocher au milieu du passage.',
        zh: '岩石和灌木不再出現在任何保護區的橋上或橋頭。在冰封海灣，橋中間不再有擋路的岩石。',
      },
      {
        pt: 'Os rastros voltaram a aparecer na prévia da Boutique: na aba Loja, com as escolhas do dia ao lado, o Pokémon andava sem rastro nenhum. E agora eles aparecem também no Poké Realm, atrás de quem anda com um.',
        en: 'Trails show again in the Boutique’s preview: on the Shop tab, with the day’s picks beside it, the Pokémon walked with no trail at all. And they now show in the Poké Realm too, behind whoever walks with one.',
        es: 'Los rastros vuelven a aparecer en la vista previa de la Boutique: en la pestaña Tienda, con las elecciones del día al lado, el Pokémon caminaba sin ningún rastro. Y ahora también aparecen en el Poké Realm, detrás de quien camina con uno.',
        fr: 'Les traînées réapparaissent dans l’aperçu de la Boutique : dans l’onglet Boutique, avec les choix du jour à côté, le Pokémon marchait sans aucune traînée. Et elles apparaissent maintenant aussi dans le Poké Realm, derrière ceux qui marchent avec une.',
        zh: '精品服飾店預覽裡的軌跡又出現了：在商店分頁、旁邊有今日精選時，寶可夢走路完全沒有軌跡。現在 Poké Realm 裡也看得到軌跡，跟在裝備軌跡的人身後。',
      },
      {
        pt: 'Na Escavação, quando a conexão falha, a tela avisa “Reconectando…” e os golpes seguem sozinhos assim que a rede volta, sem perder nenhum.',
        en: 'In Mine Dig, when the connection drops, the screen says “Reconnecting…” and your hits go through on their own as soon as the network is back, none lost.',
        es: 'En la Excavación, cuando falla la conexión, la pantalla avisa “Reconectando…” y los golpes siguen solos en cuanto vuelve la red, sin perder ninguno.',
        fr: 'Dans l’Excavation, quand la connexion lâche, l’écran affiche « Reconnexion… » et les coups repartent seuls dès que le réseau revient, sans en perdre un seul.',
        zh: '在礦坑挖掘，連線中斷時畫面會顯示「重新連線中…」，網路一恢復，敲擊就會自動送出，一下都不會少。',
      },
    ],
    changes: [
      {
        title: { pt: 'Rastros', en: 'Trails', es: 'Rastros', fr: 'Traînées', zh: '軌跡' },
        notes: [
          {
            pt: 'Cada prévia da Boutique tem agora as suas próprias partículas: antes, as prévias da Loja dividiam as mesmas e uma apagava as das outras a cada quadro, então nenhum rastro chegava a aparecer.',
            en: 'Each Boutique preview now has particles of its own: before, the Shop’s previews shared the same ones and each wiped the others’ every frame, so no trail ever got to show.',
            es: 'Cada vista previa de la Boutique tiene ahora sus propias partículas: antes, las vistas previas de la Tienda compartían las mismas y cada una borraba las de las otras en cada fotograma, así que ningún rastro llegaba a aparecer.',
            fr: 'Chaque aperçu de la Boutique a maintenant ses propres particules : avant, les aperçus de l’onglet Boutique partageaient les mêmes et chacun effaçait celles des autres à chaque image, si bien qu’aucune traînée n’apparaissait.',
            zh: '精品服飾店的每個預覽現在都有自己的粒子：以前商店分頁的預覽共用同一組，每一格畫面都會互相清掉，所以軌跡從來顯示不出來。',
          },
          {
            pt: 'Em celulares que estão sofrendo para manter o jogo fluido, os rastros ficam mais leves em vez de sumir, inclusive os dos colegas no co-op, e os efeitos da Arena nunca tiram o espaço deles.',
            en: 'On phones struggling to keep the game smooth, trails get lighter instead of disappearing, teammates’ in co-op included, and the Arena’s effects never take their room.',
            es: 'En celulares que luchan por mantener el juego fluido, los rastros se vuelven más ligeros en lugar de desaparecer, incluidos los de los compañeros en el cooperativo, y los efectos de la Arena nunca les quitan su espacio.',
            fr: 'Sur les téléphones qui peinent à garder le jeu fluide, les traînées s’allègent au lieu de disparaître, y compris celles des coéquipiers en coop, et les effets de l’Arène ne leur prennent jamais leur place.',
            zh: '在跑不太順的手機上，軌跡會變得比較淡而不是消失，合作模式裡隊友的也一樣，競技場的特效也不會佔掉它們的位置。',
          },
        ],
      },
      {
        title: { pt: 'Black Friday no lobby', en: 'Black Friday in the lobby', es: 'Black Friday en el lobby', fr: 'Black Friday dans le lobby', zh: '大廳的黑色星期五' },
        notes: [
          {
            pt: 'Ao entrar no lobby durante a Black Friday, o Kecleon aparece uma vez com o que as gemas compram, a oferta de +50% de gemas (o Pacote de boas-vindas fica de fora, porque já dá o dobro) e as gemas de cada nível do Patreon. Dá para ir direto às ofertas da Boutique ou conhecer o Patreon.',
            en: 'Entering the lobby during Black Friday, Kecleon shows up once with what gems buy, the +50% gems deal (the Welcome Pack sits it out, since it already gives double) and each Patreon tier’s gems. You can jump straight to the Boutique’s deals or check out Patreon.',
            es: 'Al entrar al lobby durante el Black Friday, Kecleon aparece una vez con lo que compran las gemas, la oferta de +50% de gemas (el Paquete de bienvenida queda fuera, porque ya da el doble) y las gemas de cada nivel de Patreon. Puedes ir directo a las ofertas de la Boutique o conocer Patreon.',
            fr: 'En entrant dans le lobby pendant le Black Friday, Kecleon apparaît une fois avec ce que les gemmes achètent, l’offre de +50 % de gemmes (le pack de bienvenue n’en fait pas partie, il donne déjà le double) et les gemmes de chaque palier Patreon. On peut aller droit aux offres de la Boutique ou découvrir Patreon.',
            zh: '黑色星期五期間進入大廳時，Kecleon 會出現一次，介紹寶石可以買什麼、寶石多送 50% 的優惠（新手禮包不參加，因為它本來就給兩倍）以及 Patreon 各等級每月的寶石。可以直接去精品店看優惠，或認識 Patreon。',
          },
          {
            pt: 'Enquanto a promoção durar, um card animado no Hoje abre a mensagem de novo; ele some sozinho quando a Black Friday acaba.',
            en: 'While the deal lasts, an animated card in Today opens the message again; it goes away on its own when Black Friday ends.',
            es: 'Mientras dure la promoción, una tarjeta animada en Hoy abre el mensaje de nuevo; desaparece sola cuando termina el Black Friday.',
            fr: 'Tant que l’offre dure, une carte animée dans Aujourd’hui rouvre le message ; elle disparaît d’elle-même à la fin du Black Friday.',
            zh: '優惠期間，「今日」裡會有一張動態卡片，可以再打開這則訊息；黑色星期五結束後它會自己消失。',
          },
        ],
      },
      {
        title: { pt: 'Zona Safári', en: 'Safari Zone', es: 'Zona Safari', fr: 'Parc Safari', zh: '狩獵地帶' },
        notes: [
          {
            pt: 'A ponte da ilha do centro vai da margem oeste até a ponte do leste. Do oeste, a ponte que liga o norte ao sul leva às duas áreas de grama daquele lado; do leste, a outra faz o mesmo.',
            en: 'The center island’s bridge runs from the west shore to the east bridge. On the west, the bridge between north and south leads to both grass areas on that side; on the east, the other one does the same.',
            es: 'El puente de la isla del centro va de la orilla oeste hasta el puente del este. Al oeste, el puente entre el norte y el sur lleva a las dos zonas de hierba de ese lado; al este, el otro hace lo mismo.',
            fr: 'Le pont de l’île centrale va de la rive ouest jusqu’au pont de l’est. À l’ouest, le pont entre le nord et le sud mène aux deux zones d’herbes de ce côté ; à l’est, l’autre fait de même.',
            zh: '中央小島的橋從西岸一直通到東邊的橋。西邊那座連接南北的橋通往該側的兩片草叢；東邊的另一座也一樣。',
          },
        ],
      },
      {
        title: { pt: 'Conexão', en: 'Connection', es: 'Conexión', fr: 'Connexion', zh: '連線' },
        notes: [
          {
            pt: 'O servidor do jogo passa a reconhecer cada jogador corretamente mesmo atrás da rede da Cloudflare, preparando conexões mais estáveis para quem joga longe do Brasil.',
            en: 'The game’s server now tells each player apart correctly even behind Cloudflare’s network, getting ready for steadier connections for players far from Brazil.',
            es: 'El servidor del juego ahora reconoce bien a cada jugador incluso detrás de la red de Cloudflare, preparando conexiones más estables para quien juega lejos de Brasil.',
            fr: 'Le serveur du jeu reconnaît désormais correctement chaque joueur même derrière le réseau de Cloudflare, pour préparer des connexions plus stables à ceux qui jouent loin du Brésil.',
            zh: '遊戲伺服器現在即使透過 Cloudflare 的網路也能正確辨認每位玩家，為遠離巴西的玩家準備更穩定的連線。',
          },
        ],
      },
      {
        title: { pt: 'Escavação', en: 'Mine Dig', es: 'Excavación', fr: 'Excavation', zh: '礦坑挖掘' },
        notes: [
          {
            pt: 'Um golpe que demora a ter resposta é reenviado depois de 3 segundos, em vez de 10, e a tela mostra “Reconectando…” enquanto espera. O mesmo golpe nunca conta duas vezes, e os tesouros já cavados continuam guardados.',
            en: 'A hit that takes too long to get an answer is sent again after 3 seconds instead of 10, and the screen shows “Reconnecting…” while it waits. The same hit never counts twice, and the treasures already dug out stay safe.',
            es: 'Un golpe que tarda en tener respuesta se reenvía a los 3 segundos, en vez de 10, y la pantalla muestra “Reconectando…” mientras espera. El mismo golpe nunca cuenta dos veces, y los tesoros ya excavados siguen guardados.',
            fr: 'Un coup qui tarde à recevoir une réponse est renvoyé au bout de 3 secondes au lieu de 10, et l’écran affiche « Reconnexion… » pendant l’attente. Un même coup ne compte jamais deux fois, et les trésors déjà dégagés restent en sécurité.',
            zh: '敲擊太久沒有回應時，3 秒後就會重新送出（原本要 10 秒），等待時畫面會顯示「重新連線中…」。同一下敲擊不會算兩次，已經挖出的寶物也都還在。',
          },
          {
            pt: 'Se a mina recusa um golpe, a parede é recarregada do jeito que ela está de verdade, sem mostrar como feitos os golpes que não valeram.',
            en: 'If the mine turns a hit down, the wall reloads as it really is, without showing the hits that didn’t count as done.',
            es: 'Si la mina rechaza un golpe, la pared se recarga tal como está de verdad, sin mostrar como hechos los golpes que no valieron.',
            fr: 'Si la mine refuse un coup, la paroi se recharge telle qu’elle est vraiment, sans montrer comme faits les coups qui n’ont pas compté.',
            zh: '如果礦坑拒絕了一下敲擊，岩壁會照實際的樣子重新載入，不會把沒算到的敲擊顯示成已完成。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-29',
    title: { pt: 'Cura pelo dano consertada e lendários errantes até o shiny', en: 'Healing from damage fixed, and roaming legends until the shiny', es: 'Curación por daño arreglada y legendarios errantes hasta el shiny', fr: 'Soin par les dégâts corrigé et légendaires errants jusqu’au chromatique', zh: '吸取回復修正，傳說寶可夢遊蕩到異色出現' },
    highlights: [
      {
        pt: 'Os golpes que curam pelo dano (Drain Punch, Giga Drain, Leech Life, Bitter Blade, Oblivion Wing e os upgrades em que os acertos curam você) curavam cerca de 1 HP por acerto, qualquer que fosse o dano. Agora curam a % do dano que causam, até 10% do seu HP máximo por segundo em cada golpe, e a descrição diz quanto.',
        en: 'Moves that heal from damage (Drain Punch, Giga Drain, Leech Life, Bitter Blade, Oblivion Wing and the upgrades whose hits heal you) healed about 1 HP a hit, whatever the damage. Now they heal their share of the damage they deal, up to 10% of your max HP per second for each move, and the description says how much.',
        es: 'Los movimientos que curan con el daño (Drain Punch, Giga Drain, Leech Life, Bitter Blade, Oblivion Wing y las mejoras cuyos golpes te curan) curaban cerca de 1 de vida por golpe, sin importar el daño. Ahora curan su porcentaje del daño que hacen, hasta el 10% de tu vida máxima por segundo en cada movimiento, y la descripción dice cuánto.',
        fr: 'Les capacités qui soignent avec les dégâts (Drain Punch, Giga Drain, Leech Life, Bitter Blade, Oblivion Wing et les améliorations dont les coups te soignent) ne rendaient qu’environ 1 PV par coup, quels que soient les dégâts. Maintenant elles rendent leur part des dégâts infligés, jusqu’à 10 % de tes PV max par seconde pour chaque capacité, et la description indique combien.',
        zh: '靠傷害回復的招式（Drain Punch、Giga Drain、Leech Life、Bitter Blade、Oblivion Wing，以及命中會回復你的強化）以前每次命中只回復約 1 HP，不論傷害多少。現在會按造成傷害的比例回復，每個招式每秒最多回復最大 HP 的 10%，招式說明也會寫出比例。',
      },
      {
        pt: 'Uxie, Mesprit, Azelf, Tornadus, Thundurus, Landorus e Enamorus continuam vagando pelo mapa depois de capturados, até sair o shiny. Cada encontro tem 1 chance em 8 de ser shiny.',
        en: 'Uxie, Mesprit, Azelf, Tornadus, Thundurus, Landorus and Enamorus keep roaming the map after you catch them, until their shiny shows up. Each encounter has a 1 in 8 chance of being shiny.',
        es: 'Uxie, Mesprit, Azelf, Tornadus, Thundurus, Landorus y Enamorus siguen vagando por el mapa después de capturarlos, hasta que salga el shiny. Cada encuentro tiene 1 posibilidad entre 8 de ser shiny.',
        fr: 'Uxie, Mesprit, Azelf, Tornadus, Thundurus, Landorus et Enamorus continuent d’errer sur la carte après leur capture, jusqu’à ce que le chromatique apparaisse. Chaque rencontre a 1 chance sur 8 d’être chromatique.',
        zh: 'Uxie、Mesprit、Azelf、Tornadus、Thundurus、Landorus 和 Enamorus 被收服後仍會在地圖上遊蕩，直到異色出現。每次相遇有 8 分之 1 的機會是異色。',
      },
      {
        pt: 'Capturar o shiny libera a versão shiny no Modo Lendário, e o normal continua com você. Depois disso, aquele lendário para de aparecer.',
        en: 'Catching the shiny unlocks its shiny in Legend Mode, and you keep the normal one. After that, that legend stops showing up.',
        es: 'Capturar el shiny desbloquea su versión shiny en el Modo Legendario, y el normal se queda contigo. Después, ese legendario deja de aparecer.',
        fr: 'Capturer le chromatique le débloque en Mode Légendaire, et tu gardes le normal. Ensuite, ce légendaire n’apparaît plus.',
        zh: '收服異色會在傳說模式中解鎖牠的異色，普通的也會留在你身邊。之後，那隻傳說寶可夢就不再出現。',
      },
      {
        pt: 'Cada caçada começa com o HP cheio: o HP guardado entre partidas volta ao máximo a cada captura. Capturar o normal de novo não dá nada novo.',
        en: 'Each hunt starts at full HP: the HP kept between runs is full again after every catch. Catching the normal one again brings nothing new.',
        es: 'Cada cacería empieza con la vida llena: la vida guardada entre partidas vuelve al máximo tras cada captura. Capturar el normal otra vez no da nada nuevo.',
        fr: 'Chaque traque commence avec tous ses PV : les PV gardés d’une partie à l’autre reviennent au maximum après chaque capture. Capturer de nouveau le normal n’apporte rien de neuf.',
        zh: '每一輪追捕都從滿 HP 開始：跨局保留的 HP 在每次收服後都會回滿。再次收服普通的不會得到新東西。',
      },
      {
        pt: 'Zygarde, Meltan e Diancie agora têm shiny: 1 em 8 Zygarde Cores brilha, 1 em 8 Mystery Boxes traz o Meltan shiny (e o Melmetal shiny com ele) e 1 em 4 Pink Diamonds traz a Diancie shiny. Quem já tem o normal continua achando a caixa e o diamante na Escavação até sair o shiny.',
        en: 'Zygarde, Meltan and Diancie have shinies now: 1 in 8 Zygarde Cores shines, 1 in 8 Mystery Boxes brings shiny Meltan (and shiny Melmetal with it) and 1 in 4 Pink Diamonds brings shiny Diancie. If you already have the normal one, the box and the diamond keep turning up in the Mine Dig until the shiny comes.',
        es: 'Zygarde, Meltan y Diancie ahora tienen shiny: 1 de cada 8 Zygarde Cores brilla, 1 de cada 8 Mystery Boxes trae a Meltan shiny (y a Melmetal shiny con él) y 1 de cada 4 Pink Diamonds trae a Diancie shiny. Si ya tienes el normal, la caja y el diamante siguen apareciendo en la Excavación hasta que salga el shiny.',
        fr: 'Zygarde, Meltan et Diancie ont maintenant leur chromatique : 1 Zygarde Core sur 8 brille, 1 Mystery Box sur 8 contient Meltan chromatique (et Melmetal chromatique avec lui) et 1 Pink Diamond sur 4 contient Diancie chromatique. Si tu as déjà le normal, la boîte et le diamant continuent d’apparaître à l’Excavation jusqu’au chromatique.',
        zh: 'Zygarde、Meltan 和 Diancie 現在有異色了：每 8 個 Zygarde Core 有 1 個會發光，每 8 個 Mystery Box 有 1 個裝著異色 Meltan（連同異色 Melmetal），每 4 顆 Pink Diamond 有 1 顆帶來異色 Diancie。已經有普通的玩家，在礦坑挖掘中仍會挖到盒子和鑽石，直到異色出現。',
      },
    ],
    changes: [
      {
        title: { pt: 'Golpes', en: 'Moves', es: 'Movimientos', fr: 'Capacités', zh: '招式' },
        notes: [
          {
            pt: 'A cura pelo dano saía de uma reserva única de 4% do HP máximo por segundo, dividida entre todos os golpes e acertos: numa horda, ou num golpe com vários socos, ela zerava e cada acerto curava quase nada. Agora cada golpe, o especial e cada habilidade têm a própria reserva, de 10% do HP máximo por segundo, e dois golpes com cura somam. O Pesadelo continua cortando a cura pela metade.',
            en: 'Healing from damage came out of a single pool of 4% of max HP per second, shared by every move and hit: in a horde, or with a multi-punch move, it ran dry and each hit healed next to nothing. Now each move, the special and each ability has its own pool, of 10% of max HP per second, and two healing moves add up. Nightmare still halves healing.',
            es: 'La curación por daño salía de una reserva única del 4% de la vida máxima por segundo, repartida entre todos los movimientos y golpes: en una horda, o con un movimiento de varios puñetazos, se vaciaba y cada golpe curaba casi nada. Ahora cada movimiento, el especial y cada habilidad tienen su propia reserva, del 10% de la vida máxima por segundo, y dos movimientos que curan se suman. Pesadilla sigue reduciendo la curación a la mitad.',
          },
          {
            pt: 'A cura aparece como um "+N" verde sobre o seu Pokémon. As descrições de Drain Punch, Giga Drain, Bitter Blade, Leech Life, Dream Eater, Oblivion Wing, Leech Seed, Aqua Ring, Wish e dos upgrades que curam dizem a % do dano e o teto.',
            en: 'Healing shows as a green "+N" over your Pokémon. The descriptions of Drain Punch, Giga Drain, Bitter Blade, Leech Life, Dream Eater, Oblivion Wing, Leech Seed, Aqua Ring, Wish and the healing upgrades give the share of the damage and the cap.',
            es: 'La curación aparece como un "+N" verde sobre tu Pokémon. Las descripciones de Drain Punch, Giga Drain, Bitter Blade, Leech Life, Dream Eater, Oblivion Wing, Leech Seed, Aqua Ring, Wish y de las mejoras que curan dicen el porcentaje del daño y el tope.',
          },
          {
            pt: 'Os golpes de investida (Aqua Step, Flame Charge, Quick Attack e outros) agora também param no baú ainda fechado de casas, acampamentos, labirintos e ruínas, e na entrada de uma Tera Raid aberta, como já paravam em portais, portas e baús: a investida não leva mais você para longe do que ia abrir ou de onde ia entrar.',
            en: 'Dashing moves (Aqua Step, Flame Charge, Quick Attack and others) now also stop at the still-closed chest of houses, camps, mazes and ruins, and at the mouth of an open Tera Raid den, as they already did at portals, doors and chests: the dash no longer carries you away from what you were about to open or step into.',
            es: 'Los movimientos de embestida (Aqua Step, Flame Charge, Quick Attack y otros) ahora también se detienen en el cofre aún cerrado de casas, campamentos, laberintos y ruinas, y en la entrada de una Teraincursión abierta, como ya se detenían en portales, puertas y cofres: la embestida ya no te aleja de lo que ibas a abrir o de donde ibas a entrar.',
          },
        ],
      },
      {
        title: { pt: 'Lendários', en: 'Legends', es: 'Legendarios', fr: 'Légendaires', zh: '傳說寶可夢' },
        notes: [
          {
            pt: 'O Zygarde Core shiny aparece brilhando nas partidas solo do mapa aberto (nunca no Desafio do dia) e foge devagar: alcance-o antes que ele volte para a terra. Pegá-lo manda o Zygarde shiny para o Presente do lobby, ou junto com o Zygarde, se o Cube ainda não tiver as peças dele.',
            en: 'The shiny Zygarde Core turns up sparkling in solo runs on the open map (never in the Daily Challenge) and creeps away: catch up before it slips back into the ground. Taking it sends shiny Zygarde to the lobby’s Gift, or along with Zygarde if the Cube doesn’t hold its pieces yet.',
            es: 'El Zygarde Core shiny aparece brillando en las partidas en solitario del mapa abierto (nunca en el Desafío del día) y huye despacio: alcánzalo antes de que vuelva a la tierra. Tomarlo manda a Zygarde shiny al Regalo del lobby, o junto con Zygarde si el Cube aún no tiene sus piezas.',
          },
          {
            pt: 'O shiny do Meltan e da Diancie é sorteado pelo servidor quando você desenterra a Mystery Box ou o Pink Diamond, e o Melmetal herda o shiny do Meltan. A seleção de parceiro, as folhas dos caminhos lendários e a Pokédex e o guia do site explicam como conseguir cada um.',
            en: 'Meltan’s and Diancie’s shinies are rolled by the server when you dig up the Mystery Box or the Pink Diamond, and Melmetal takes after Meltan’s shiny. The partner select, the legend paths’ sheets and the site’s Pokédex and guide explain how to get each one.',
            es: 'El shiny de Meltan y de Diancie lo sortea el servidor cuando desentierras la Mystery Box o el Pink Diamond, y Melmetal hereda el shiny de Meltan. La selección de compañero, las fichas de los caminos legendarios y la Pokédex y la guía del sitio explican cómo conseguir cada uno.',
          },
          {
            pt: 'Os errantes capturados aparecem do mesmo jeito de antes: fogem quando você chega perto, e as Forças da Natureza trazem o clima delas. Landorus continua vindo só depois de Tornadus e Thundurus, e Enamorus depois dos três.',
            en: 'Caught roamers show up just as before: they flee when you get close, and the Forces of Nature bring their weather. Landorus still comes only after Tornadus and Thundurus, and Enamorus after all three.',
            es: 'Los errantes capturados aparecen igual que antes: huyen cuando te acercas, y las Fuerzas de la Naturaleza traen su clima. Landorus sigue llegando solo después de Tornadus y Thundurus, y Enamorus después de los tres.',
          },
          {
            pt: 'A seleção de parceiro mostra, na ficha de um errante capturado, como sair o shiny dele e o HP que falta na caçada atual.',
            en: 'In the partner select, a caught roamer’s card says how its shiny comes and the HP left on the current hunt.',
            es: 'En la selección de compañero, la ficha de un errante capturado dice cómo sale su shiny y la vida que le queda en la cacería actual.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'O app instalado no iPhone agora ocupa a tela toda já ao abrir: não aparece mais uma faixa preta embaixo das abas do lobby até você girar o celular.',
            en: 'The installed app on iPhone now fills the whole screen right as it opens: no more black strip under the lobby’s tabs until you turn the phone.',
            es: 'La app instalada en el iPhone ahora ocupa toda la pantalla apenas se abre: ya no aparece una franja negra debajo de las pestañas del lobby hasta que giras el celular.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-28',
    title: { pt: 'Lutas contra chefes mais leves no celular', en: 'Lighter boss fights on phones', es: 'Peleas contra jefes más livianas en el celular', fr: 'Combats de boss plus légers sur mobile', zh: '手機上的頭目戰更輕快' },
    highlights: [
      {
        pt: 'O jogo guarda bem menos camadas de desenho nas ondas de chefe, nas raids e nas fendas: os avisos e ondas de choque dos ataques têm um limite e são soltos quando a luta acaba. Era o que ainda fazia o celular fechar o jogo depois de 12 a 29 minutos de partida.',
        en: 'The game keeps far fewer drawing layers during boss waves, raids and rifts: attack warnings and shockwaves have a limit and are let go when the fight ends. That was what still made phones close the game 12 to 29 minutes into a run.',
        es: 'El juego guarda muchas menos capas de dibujo en las oleadas de jefe, las incursiones y las grietas: los avisos y ondas de choque de los ataques tienen un límite y se sueltan cuando termina la pelea. Era lo que todavía hacía que el celular cerrara el juego tras 12 a 29 minutos de partida.',
        fr: 'Le jeu garde beaucoup moins de calques de dessin pendant les vagues de boss, les raids et les failles : les avertissements et ondes de choc des attaques ont une limite et sont libérés à la fin du combat. C’était ce qui faisait encore fermer le jeu sur mobile après 12 à 29 minutes de partie.',
        zh: '頭目波、團體戰與裂縫中保留的繪圖圖層大幅減少：攻擊的預警與衝擊波有上限，戰鬥結束時就會釋放。這正是手機在遊玩 12 到 29 分鐘後仍會關掉遊戲的原因。',
      },
      {
        pt: 'Quando um chefe cai, uma raid termina ou você sai de uma fenda, o jogo solta o que só aquela luta desenhava, como o chão da raid e o arco-íris do Ho-Oh, em vez de guardar tudo até o fim da partida.',
        en: 'When a boss falls, a raid ends or you leave a rift, the game lets go of what only that fight drew, such as the raid’s floor and Ho-Oh’s rainbow, instead of keeping it all until the run ends.',
        es: 'Cuando cae un jefe, termina una incursión o sales de una grieta, el juego suelta lo que solo esa pelea dibujaba, como el suelo de la incursión y el arcoíris de Ho-Oh, en vez de guardarlo todo hasta el final de la partida.',
        fr: 'Quand un boss tombe, qu’un raid se termine ou que vous quittez une faille, le jeu libère ce que seul ce combat dessinait, comme le sol du raid et l’arc-en-ciel de Ho-Oh, au lieu de tout garder jusqu’à la fin de la partie.',
        zh: '頭目倒下、團體戰結束或離開裂縫時，遊戲會釋放只有那場戰鬥才畫的東西，例如團體戰的地面與鳳王的彩虹，不再全部留到對戰結束。',
      },
      {
        pt: 'O terreno, o minimapa e a grama alta agora ficam em poucas folhas de desenho em vez de centenas de pedacinhos. Numa partida de 25 minutos no iPhone, as camadas guardadas caíram de cerca de 380 para cerca de 150.',
        en: 'The terrain, the minimap and the tall grass now sit on a few drawing sheets instead of hundreds of little pieces. In a 25-minute run on an iPhone, the layers kept dropped from about 380 to about 150.',
        es: 'El terreno, el minimapa y la hierba alta ahora están en pocas hojas de dibujo en vez de cientos de pedacitos. En una partida de 25 minutos en un iPhone, las capas guardadas bajaron de unas 380 a unas 150.',
        fr: 'Le terrain, la mini-carte et les hautes herbes tiennent maintenant sur quelques feuilles de dessin au lieu de centaines de petits morceaux. Sur une partie de 25 minutes sur iPhone, les calques gardés sont passés d’environ 380 à environ 150.',
        zh: '地形、小地圖與高草現在只放在少數幾張繪圖頁上，不再是數百個小碎片。在 iPhone 上玩 25 分鐘，保留的圖層從約 380 個降到約 150 個。',
      },
    ],
    changes: [
      {
        title: { pt: 'Desempenho', en: 'Performance', es: 'Rendimiento', fr: 'Performances', zh: '效能' },
        notes: [
          {
            pt: 'Os raios, as ondas de Surf, as trilhas no chão, as coroas e os cristais Tera guardam só os tamanhos e tipos usados por último, em vez de um de cada que a partida já desenhou.',
            en: 'Beams, Surf waves, trails on the ground, Tera crowns and shards keep only the sizes and types drawn last, instead of one of each the run ever drew.',
            es: 'Los rayos, las olas de Surf, los rastros en el suelo, las coronas y los cristales Tera guardan solo los tamaños y tipos usados por último, en vez de uno de cada que la partida ya dibujó.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-27',
    title: { pt: 'Menos fechamentos no celular', en: 'Fewer closes on phones', es: 'Menos cierres en el celular', fr: 'Moins de fermetures sur mobile', zh: '手機上更少閃退' },
    highlights: [
      {
        pt: 'O jogo usa bem menos memória numa partida longa: os sprites dos Pokémon que já saíram da tela são liberados de verdade, em vez de ficarem guardados pelo navegador. Era o que mais fazia o celular fechar o jogo no meio da partida.',
        en: 'The game uses far less memory over a long run: the sprites of Pokémon gone from the screen are really let go, instead of the browser keeping them. That was what most often made phones close the game mid-run.',
        es: 'El juego usa mucha menos memoria en una partida larga: los sprites de los Pokémon que ya salieron de la pantalla se liberan de verdad, en vez de quedar guardados por el navegador. Era lo que más hacía que el celular cerrara el juego en medio de la partida.',
        fr: 'Le jeu utilise beaucoup moins de mémoire sur une longue partie : les sprites des Pokémon partis de l’écran sont vraiment libérés, au lieu d’être gardés par le navigateur. C’était la cause principale des fermetures du jeu en pleine partie sur mobile.',
        zh: '長時間遊玩時記憶體用量大幅降低：已離開畫面的寶可夢圖像會真正釋放，不再被瀏覽器留著。這正是手機在對戰中途關掉遊戲最常見的原因。',
      },
      {
        pt: 'Sair de uma fenda agora libera o chão e as transformações da arena dela (inundação, lava, buracos), que antes ficavam na memória até o fim da partida.',
        en: 'Leaving a rift now frees its arena’s floor and transformations (floods, lava, crumbled holes), which used to stay in memory until the run ended.',
        es: 'Salir de una grieta ahora libera el suelo y las transformaciones de su arena (inundación, lava, agujeros), que antes se quedaban en memoria hasta el final de la partida.',
        fr: 'Quitter une faille libère maintenant le sol et les transformations de son arène (inondation, lave, trous), qui restaient en mémoire jusqu’à la fin de la partie.',
        zh: '離開裂縫後，現在會釋放其競技場的地面與變化（淹水、熔岩、崩塌的洞），以前這些會一直留在記憶體裡直到對戰結束。',
      },
      {
        pt: 'Os gritos dos Pokémon ficam guardados só os últimos 24 tocados, em vez de todos os que tocaram na sessão (Pokédex, escolha de parceiro, chefes).',
        en: 'Pokémon cries keep only the last 24 played, instead of every one the session played (the Pokédex, the partner select, bosses).',
        es: 'De los gritos de los Pokémon se guardan solo los últimos 24 que sonaron, en vez de todos los de la sesión (Pokédex, elección de compañero, jefes).',
        fr: 'Seuls les 24 derniers cris de Pokémon joués restent en mémoire, au lieu de tous ceux de la session (Pokédex, choix du partenaire, boss).',
        zh: '寶可夢叫聲只保留最近播放的 24 個，不再保留整段遊玩期間播過的全部（圖鑑、夥伴選擇、頭目）。',
      },
      {
        pt: 'Quem joga com conta em mais de um aparelho não perde mais progresso: Pokémon chocados, Pokédex, medalhas e presentes de um aparelho não somem mais quando o outro sincroniza, e o que muda no lobby sobe para a conta quando você fecha ou troca de aba.',
        en: 'Playing on an account across devices no longer loses progress: Pokémon hatched, the Pokédex, medals and gifts from one device no longer vanish when the other syncs, and what changes in the lobby goes up to the account when you close or switch tabs.',
        es: 'Quien juega con cuenta en más de un dispositivo ya no pierde progreso: los Pokémon eclosionados, la Pokédex, las medallas y los regalos de un dispositivo ya no desaparecen cuando el otro sincroniza, y lo que cambia en el lobby sube a la cuenta cuando cierras o cambias de pestaña.',
        fr: 'Jouer avec un compte sur plusieurs appareils ne fait plus perdre de progression : les Pokémon éclos, le Pokédex, les médailles et les cadeaux d’un appareil ne disparaissent plus quand l’autre se synchronise, et ce qui change dans le lobby part sur le compte quand vous fermez ou changez d’onglet.',
        zh: '用帳號在多台裝置上遊玩不會再遺失進度：一台裝置孵出的寶可夢、圖鑑、獎章與禮物，不會在另一台同步時消失；大廳裡的變動也會在你關閉或切換分頁時上傳到帳號。',
      },
      {
        pt: 'No celular, os avisos da partida (item pego, golpe aprendido, conquistas, chefe chegando) saíram do topo e foram para o canto direito, abaixo do minimapa, longe do HP, do XP e dos controles de toque.',
        en: 'On phones, run notifications (item picked up, move learned, achievements, a boss coming) moved from the top to the right corner, under the minimap, away from your HP, XP and touch controls.',
        es: 'En el celular, los avisos de la partida (objeto recogido, movimiento aprendido, logros, jefe en camino) pasaron de arriba a la esquina derecha, debajo del minimapa, lejos de la vida, la XP y los controles táctiles.',
        fr: 'Sur mobile, les notifications de la partie (objet ramassé, capacité apprise, succès, boss en approche) passent du haut de l’écran au coin droit, sous la mini-carte, loin des PV, de l’XP et des commandes tactiles.',
        zh: '在手機上，對戰中的通知（撿到道具、學會招式、成就、頭目來襲）從畫面上方移到右側角落、小地圖下方，不再擋住 HP、經驗值和觸控操作。',
      },
    ],
    changes: [
      {
        title: { pt: 'No celular', en: 'On phones', es: 'En el celular', fr: 'Sur mobile', zh: '手機' },
        notes: [
          {
            pt: 'Com o celular em pé, os avisos ficam na metade direita da tela e terminam acima do seu Pokémon. Deitado, já ficavam à direita; agora são compactos, entram deslizando da borda e mostram até dois por vez. Na Arena, ficam ao lado dos botões de chat, ping e placar (em pé) ou acima dos botões de golpe (deitado). No computador e no lobby, nada muda.',
            en: 'With the phone upright, notifications sit on the right half of the screen and end above your Pokémon. Sideways, they were already on the right; now they’re compact, slide in from the edge and show up to two at a time. In the Arena, they sit beside the chat, ping and scoreboard buttons (upright) or above the move buttons (sideways). On computers and in the lobby, nothing changes.',
            es: 'Con el celular en vertical, los avisos quedan en la mitad derecha de la pantalla y terminan encima de tu Pokémon. En horizontal ya quedaban a la derecha; ahora son compactos, entran deslizándose desde el borde y muestran hasta dos a la vez. En la Arena, quedan al lado de los botones de chat, ping y marcador (en vertical) o encima de los botones de movimiento (en horizontal). En la computadora y en el lobby, nada cambia.',
          },
        ],
      },
      {
        title: { pt: 'Lendários', en: 'Legends', es: 'Legendarios', fr: 'Légendaires', zh: '傳說寶可夢' },
        notes: [
          {
            pt: 'Na fenda da Latias, o Latios agora também deixa o TM dele, Luster Purge, ao lado do Mist Ball dela. Continua valendo um TM lendário por partida: depois de aprender um, o outro disco vira ₽, com um aviso dizendo isso. No co-op, onde a Latias luta sozinha, só cai o dela.',
            en: 'In Latias’s rift, Latios now drops its own TM, Luster Purge, beside her Mist Ball. It’s still one legendary TM a run: once you learn one, the other disc turns into ₽, with a message saying so. In co-op, where Latias fights alone, only hers drops.',
            es: 'En la grieta de Latias, Latios ahora también deja su MT, Luster Purge, al lado del Mist Ball de ella. Sigue valiendo una MT legendaria por partida: después de aprender una, el otro disco se vuelve ₽, con un aviso que lo dice. En co-op, donde Latias pelea sola, solo cae la de ella.',
          },
          {
            pt: 'Com os 5 Zygarde Cores já no Cube, um Core novo agora vira 10 Cells, com o aviso "Core extra convertido em 10 Cells!", em vez de não contar para nada.',
            en: 'With all 5 Zygarde Cores already in the Cube, a new Core now turns into 10 Cells, with the message "Extra Core turned into 10 Cells!", instead of counting for nothing.',
            es: 'Con los 5 Zygarde Cores ya en el Cube, un Core nuevo ahora se vuelve 10 Cells, con el aviso "¡Core extra convertido en 10 Cells!", en vez de no contar para nada.',
          },
        ],
      },
      {
        title: { pt: 'Conta e sincronização', en: 'Account and sync', es: 'Cuenta y sincronización' },
        notes: [
          {
            pt: 'Um aparelho com uma cópia antiga do save (uma tela aberta antes da sincronização, um navegador sem espaço para gravar, uma aba de uma versão antiga do jogo) não substitui mais o save da conta: a conta junta os dois, mantendo as famílias chocadas, a Pokédex, as medalhas, os shinies, as vitórias, os presentes e os itens do outro aparelho.',
            en: 'A device holding an older copy of the save (a screen opened before the sync, a browser out of room to write it, a tab of an older version of the game) no longer replaces the account’s save: the account merges both, keeping the other device’s hatched families, Pokédex, medals, shinies, clears, gifts and items.',
            es: 'Un dispositivo con una copia vieja del save (una pantalla abierta antes de la sincronización, un navegador sin espacio para guardarlo, una pestaña de una versión vieja del juego) ya no reemplaza el save de la cuenta: la cuenta junta los dos y mantiene las familias eclosionadas, la Pokédex, las medallas, los shinies, las victorias, los regalos y los objetos del otro dispositivo.',
          },
          {
            pt: 'Quando o serviço de login demora a responder, o jogo fica offline e tenta de novo, em vez de tirar você da conta (o que deixava as partidas sem ranking, o Livro de Estampas vazio e a Escavação sem responder até entrar de novo).',
            en: 'When the sign-in service is slow to answer, the game stays offline and tries again, instead of signing you out (which left runs unranked, the Stamp Book empty and the Escavação unresponsive until you signed in again).',
            es: 'Cuando el servicio de inicio de sesión tarda en responder, el juego queda sin conexión y lo intenta de nuevo, en vez de sacarte de la cuenta (lo que dejaba las partidas sin ranking, el Libro de Estampas vacío y la Excavación sin responder hasta volver a entrar).',
          },
        ],
      },
      {
        title: { pt: 'Desempenho', en: 'Performance', es: 'Rendimiento', fr: 'Performances', zh: '效能' },
        notes: [
          {
            pt: 'Os sprites agora são decodificados uma vez, fora da tela principal, e soltos na hora em que a espécie sai da partida. Numa partida de 6 minutos no Chrome, a memória de imagens do navegador caiu de 83 MB para 6 MB.',
            en: 'Sprites are now decoded once, off the main thread, and let go the moment their species leaves the run. In a 6-minute run on Chrome, the browser’s image memory dropped from 83 MB to 6 MB.',
            es: 'Los sprites ahora se decodifican una vez, fuera del hilo principal, y se sueltan en cuanto su especie sale de la partida. En una partida de 6 minutos en Chrome, la memoria de imágenes del navegador bajó de 83 MB a 6 MB.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'Derrotar um Spiritomb shiny no Cemitério agora libera o Spiritomb shiny, como presente na caixa (na primeira vitória ou em qualquer outra, até você ter o shiny).',
            en: 'Beating a shiny Spiritomb in the Graveyard now unlocks shiny Spiritomb, as a gift in your box (on your first win or any later one, until you have the shiny).',
            es: 'Vencer a un Spiritomb shiny en el Cementerio ahora desbloquea el Spiritomb shiny, como regalo en la caja (en la primera victoria o en cualquier otra, hasta que tengas el shiny).',
          },
          {
            pt: 'O jogo não fica mais numa tela preta ao abrir quando o idioma não carrega (aconteceu no Android, em chinês simplificado): ele tenta de novo e, se não der, abre em outro idioma só daquela vez. Se a abertura demorar, aparece um aviso de conexão lenta com o botão Recarregar.',
            en: 'The game no longer gets stuck on a black screen when its language fails to load (it happened on Android, in Simplified Chinese): it tries again and, failing that, opens in another language just that once. If opening takes long, a slow-connection notice shows with a Reload button.',
            es: 'El juego ya no se queda en una pantalla negra al abrir cuando el idioma no carga (pasó en Android, en chino simplificado): lo intenta de nuevo y, si no puede, abre en otro idioma solo esa vez. Si la apertura tarda, aparece un aviso de conexión lenta con el botón Recargar.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-24',
    title: { pt: 'Correções da comunidade', en: 'Community fixes', es: 'Arreglos de la comunidad', fr: 'Corrections de la communauté', zh: '社群回報修正' },
    highlights: [
      {
        pt: 'Agora dá para entrar com um código por e-mail, sem senha, além do Google e do Discord. Serve para criar a conta também, e uma conta do Google entra pelo mesmo e-mail. Funciona em todo botão de entrar do jogo, da Boutique ao fim da partida.',
        en: 'You can now sign in with a code sent by email, no password, besides Google and Discord. It creates the account too, and a Google account signs in with the same email. It works from every sign-in button in the game, from the Boutique to the end of a run.',
        es: 'Ahora puedes entrar con un código por correo, sin contraseña, además de Google y Discord. También crea la cuenta, y una cuenta de Google entra con el mismo correo. Funciona en todos los botones para entrar del juego, de la Boutique al final de la partida.',
        fr: 'Tu peux maintenant te connecter avec un code reçu par e-mail, sans mot de passe, en plus de Google et Discord. Il crée aussi le compte, et un compte Google se connecte avec le même e-mail. Ça marche depuis tous les boutons de connexion du jeu, de la Boutique à la fin d’une partie.',
        zh: '現在除了 Google 和 Discord，也能用電子郵件收到的驗證碼登入，不用密碼。沒有帳號會自動建立，Google 帳號用同一個信箱也能登入。從精品服飾店到對戰結束畫面，遊戲裡每個登入按鈕都能使用。',
      },
      {
        pt: 'Os upgrades que deixam chão que fere (Solar Beam, Fire Spin, Will-O-Wisp, Razor Leaf e outros) voltam a marcar a área toda, e o Arco de Dream Eater e Foul Play agora salta para outros inimigos.',
        en: 'Upgrades that leave damaging ground (Solar Beam, Fire Spin, Will-O-Wisp, Razor Leaf and more) cover their whole area again, and Dream Eater’s and Foul Play’s Arc now jumps to other foes.',
        es: 'Las mejoras que dejan suelo dañino (Solar Beam, Fire Spin, Will-O-Wisp, Razor Leaf y más) vuelven a cubrir toda el área, y el Arco de Dream Eater y Foul Play ahora salta a otros enemigos.',
        fr: 'Les améliorations qui laissent un sol brûlant (Solar Beam, Fire Spin, Will-O-Wisp, Razor Leaf et d’autres) couvrent de nouveau toute leur zone, et l’Arc de Dream Eater et Foul Play rebondit enfin sur d’autres ennemis.',
        zh: '留下傷害地面的強化（Solar Beam、Fire Spin、Will-O-Wisp、Razor Leaf 等）再次覆蓋整個範圍，Dream Eater 與 Foul Play 的「連鎖」也會跳到其他敵人身上了。',
      },
      {
        pt: 'Co-op no Modo Lendário: quando o servidor demora para confirmar os lendários, a sala não começa mais com os parceiros. Ela avisa e você tenta de novo.',
        en: 'Co-op Legend mode: when the server is slow to confirm the legends, the room no longer starts with everyone’s partners. It tells you, and you can try again.',
        es: 'Co-op en Modo Legendario: si el servidor tarda en confirmar los legendarios, la sala ya no empieza con los compañeros. Te avisa para que lo intentes de nuevo.',
        fr: 'Coop en mode Légende : quand le serveur tarde à confirmer les légendaires, le salon ne démarre plus avec les partenaires. Il te prévient et tu peux réessayer.',
        zh: '傳說模式合作：伺服器確認傳說寶可夢太慢時，房間不會再直接用夥伴開始，而是提示你再試一次。',
      },
      {
        pt: 'O app instalado no iPhone agora ocupa a tela inteira, sem a faixa escura embaixo (reinstale o ícone para pegar a correção).',
        en: 'The installed app on iPhone now fills the whole screen, with no dark strip at the bottom (re-add the icon to get the fix).',
        es: 'La app instalada en el iPhone ahora ocupa toda la pantalla, sin la franja oscura abajo (vuelve a añadir el ícono para tener el arreglo).',
        fr: 'L’app installée sur iPhone occupe maintenant tout l’écran, sans bande sombre en bas (réajoute l’icône pour avoir la correction).',
        zh: 'iPhone 上安裝的 App 現在會填滿整個螢幕，下方不再有黑色橫條（請重新加入主畫面圖示以套用修正）。',
      },
      {
        pt: 'Navegadores baseados em Chromium antigo (360, Huawei) não travam mais na segunda partida seguida: o jogo recarrega entre uma partida e outra.',
        en: 'Older Chromium-based browsers (360, Huawei) no longer freeze on the second run in a row: the game reloads between runs.',
        es: 'Los navegadores basados en Chromium antiguo (360, Huawei) ya no se congelan en la segunda partida seguida: el juego se recarga entre partidas.',
        fr: 'Les navigateurs basés sur un ancien Chromium (360, Huawei) ne plantent plus à la deuxième partie d’affilée : le jeu se recharge entre deux parties.',
        zh: '以舊版 Chromium 為基礎的瀏覽器（360、華為）不會在連續第二場時卡住了：遊戲會在每場之間重新載入。',
      },
      {
        pt: 'Zona Safári: agora são 10 Safari Balls por sessão, e a pedra virou uma boa jogada: ele não foge no turno em que ela acerta, e a bola fica 2× mais forte por 2 a 3 turnos.',
        en: 'Safari Zone: you now get 10 Safari Balls a session, and the rock is a good play now: it never flees on the turn the rock lands, and the ball is 2× stronger for 2 to 3 turns.',
        es: 'Zona Safari: ahora son 10 Safari Balls por sesión, y la roca se volvió una buena jugada: no huye en el turno en que le da, y la bola es 2× más fuerte por 2 a 3 turnos.',
        fr: 'Parc Safari : tu as maintenant 10 Safari Balls par session, et le caillou devient un bon coup : il ne fuit jamais au tour où le caillou le touche, et la Ball est 2× plus forte pendant 2 à 3 tours.',
        zh: '狩獵地帶：每次現在有 10 顆狩獵球，丟石頭也變成好選擇了：被石頭打中的那回合牠不會逃走，接下來 2 到 3 回合球的效果加倍。',
      },
    ],
    changes: [
      {
        title: { pt: 'Contas', en: 'Accounts', es: 'Cuentas', fr: 'Comptes', zh: '帳號' },
        notes: [
          {
            pt: 'Entrar com e-mail: digite o e-mail, depois o código de 6 dígitos que chega (dá para colar). Funciona onde o Google não abre, como dentro de apps e de portais de jogos, e libera o co-op, o Poké Realm, a Arena ranqueada e a nuvem.',
            en: 'Sign in with email: type your email, then the 6-digit code it gets (pasting works). It works where Google won’t open, like inside apps and game portals, and opens co-op, the Poké Realm, ranked Arena and cloud saves.',
            es: 'Entrar con correo: escribe tu correo y luego el código de 6 dígitos que llega (se puede pegar). Funciona donde Google no abre, como dentro de apps y portales de juegos, y abre el co-op, el Poké Realm, la Arena clasificatoria y la nube.',
          },
        ],
      },
      {
        title: { pt: 'Golpes e upgrades', en: 'Moves and upgrades', es: 'Movimientos y mejoras', fr: 'Capacités et améliorations', zh: '招式與強化' },
        notes: [
          {
            pt: 'Fusion Flare e Fusion Bolt aparecem juntos no level-up (o do golpe mais forte primeiro), em vez de o jogo escolher pelo golpe mais forte. Esquecer um deles deixa o outro ainda disponível.',
            en: 'Fusion Flare and Fusion Bolt show up together on the level-up (the stronger move’s first) instead of the game picking by the stronger move. Forgetting one leaves the other available.',
            es: 'Fusion Flare y Fusion Bolt aparecen juntos en la subida de nivel (primero el del movimiento más fuerte), en vez de que el juego elija por el movimiento más fuerte. Olvidar uno deja el otro disponible.',
          },
          {
            pt: 'O chão que fere de um mesmo golpe não some mais enquanto você ainda está lançando: uma mancha que cai em cima de outra renova a que já estava lá.',
            en: 'A move’s damaging ground no longer vanishes while you’re still casting: a patch landing on another refreshes the one already there.',
            es: 'El suelo dañino de un mismo movimiento ya no desaparece mientras aún lo lanzas: una mancha que cae sobre otra renueva la que ya estaba.',
          },
          {
            pt: 'O Eclipse do Moongeist Beam (Lunala) agora solta o segundo feixe para o lado oposto, como diz a descrição.',
            en: 'Moongeist Beam’s Eclipse (Lunala) now fires its second beam to the opposite side, as described.',
            es: 'El Eclipse de Moongeist Beam (Lunala) ahora lanza el segundo rayo hacia el lado opuesto, como dice su descripción.',
          },
          {
            pt: 'O aviso de "Tudo no máximo" no level-up agora só aparece quando é verdade; se um golpe ou item parou porque você o esqueceu, ou se sobrou um slot sem golpe novo para aprender, o aviso diz isso.',
            en: 'The level-up’s "All maxed out" note now only shows when it’s true; if a move or item stopped because you forgot it, or a slot is left with no new move to learn, the note says so.',
            es: 'El aviso de "Todo al máximo" al subir de nivel ahora solo aparece cuando es cierto; si un movimiento u objeto se detuvo porque lo olvidaste, o queda un espacio sin movimiento nuevo que aprender, el aviso lo dice.',
          },
          {
            pt: 'Os especiais que caem do céu (Blizzard, Draco Meteor e companhia) não mostram mais meteoros misturados.',
            en: 'Sky-falling specials (Blizzard, Draco Meteor and the like) no longer show stray meteors.',
            es: 'Los especiales que caen del cielo (Blizzard, Draco Meteor y compañía) ya no muestran meteoritos mezclados.',
          },
        ],
      },
      {
        title: { pt: 'Lendários e lugares', en: 'Legends and places', es: 'Legendarios y lugares', fr: 'Légendaires et lieux', zh: '傳說與地點' },
        notes: [
          {
            pt: 'A Tera Raid de Terapagos (e as de tipos fora das máscaras) agora dá ao Ogerpon uma escolha de duas máscaras, em vez de um fragmento que ele não podia usar.',
            en: 'Terapagos’s Tera Raid (and raids of types no mask has) now gives Ogerpon a choice of two masks instead of a shard it couldn’t use.',
            es: 'La Tera Raid de Terapagos (y las de tipos sin máscara) ahora le da a Ogerpon a elegir entre dos máscaras, en vez de un fragmento que no podía usar.',
          },
          {
            pt: 'Anéis do Hoopa: a câmera não dispara mais para o topo do mapa quando o lendário se teletransporta ou mergulha.',
            en: 'Hoopa’s Rings: the camera no longer jumps to the top of the map when the legend teleports or dives.',
            es: 'Anillos de Hoopa: la cámara ya no salta a la parte superior del mapa cuando el legendario se teletransporta o se sumerge.',
          },
          {
            pt: 'O templo do Regigigas e as Ruínas da Decisão agora ficam na ordem certa com árvores e rochas (e ficam translúcidos quando você passa atrás deles).',
            en: 'Regigigas’s temple and the Split-Decision Ruins now sort correctly with trees and rocks (and turn see-through when you walk behind them).',
            es: 'El templo de Regigigas y las Ruinas de la Decisión ahora se ordenan bien con árboles y rocas (y se vuelven translúcidos cuando pasas detrás).',
          },
          {
            pt: 'O alarme do Esconderijo Rocket não interrompe mais a luta contra Giovanni: dentro do covil você só sai vencendo ou desmaiando.',
            en: 'The Rocket Hideout’s alarm no longer cuts the fight with Giovanni short: in the lair you only leave by winning or fainting.',
            es: 'La alarma del Escondite Rocket ya no corta la pelea contra Giovanni: en la guarida solo sales ganando o debilitado.',
          },
        ],
      },
      {
        title: { pt: 'Zona Safári', en: 'Safari Zone', es: 'Zona Safari', fr: 'Parc Safari', zh: '狩獵地帶' },
        notes: [
          {
            pt: 'Cada sessão começa com 10 Safari Balls em vez de 6: mais de um terço das sessões acabava sem bolas com capim ainda por andar.',
            en: 'Each session starts with 10 Safari Balls instead of 6: over a third of sessions ran out of balls with grass still left to walk.',
            es: 'Cada sesión empieza con 10 Safari Balls en vez de 6: más de un tercio de las sesiones se quedaba sin bolas con hierba aún por recorrer.',
          },
          {
            pt: 'A pedra assusta: ele não foge mais no turno em que ela acerta (antes fugia na hora até 70% das vezes). Bravo, pega 2× mais fácil (era 1,8×) e foge 1,5× mais (era 2×), por 2 a 3 turnos. Agora rende bem mais que só jogar bolas; nos raros, as frutas ainda rendem mais.',
            en: 'The rock startles it: it no longer flees on the turn the rock lands (it used to run right away up to 70% of the time). Angry, it’s 2× easier to catch (was 1.8×) and 1.5× quicker to flee (was 2×), for 2 to 3 turns. It now does far better than balls alone; on the rare ones, berries still do better.',
            es: 'La roca lo asusta: ya no huye en el turno en que le da (antes huía al instante hasta el 70% de las veces). Enfadado, se atrapa 2× más fácil (era 1,8×) y huye 1,5× más (era 2×), por 2 a 3 turnos. Ahora rinde mucho más que solo lanzar bolas; con los raros, las bayas rinden más.',
          },
        ],
      },
      {
        title: { pt: 'Ditto shiny', en: 'Shiny Ditto', es: 'Ditto shiny', fr: 'Ditto chromatique', zh: '異色 Ditto' },
        notes: [
          {
            pt: 'Ditto shiny agora se transforma na versão shiny do Pokémon que copia, no solo e no co-op. Só a aparência muda: os bônus da cópia são os mesmos.',
            en: 'Shiny Ditto now Transforms into the shiny version of the Pokémon it copies, solo and in co-op. Only the look changes: the copy’s bonuses are the same.',
            es: 'Ditto shiny ahora se transforma en la versión shiny del Pokémon que copia, en solo y en co-op. Solo cambia la apariencia: los bonos de la copia son los mismos.',
            fr: 'Ditto chromatique se transforme maintenant en la version chromatique du Pokémon qu’il copie, en solo comme en coop. Seule l’apparence change : les bonus de la copie restent les mêmes.',
            zh: '異色 Ditto 現在會變身成所複製寶可夢的異色版本，單人與合作模式皆適用。只有外觀改變，複製帶來的加成不變。',
          },
        ],
      },
      {
        title: { pt: 'Boutique', en: 'Boutique', es: 'Boutique', fr: 'Boutique', zh: '精品服飾店' },
        notes: [
          {
            pt: 'A skin Phantump Outono foi redesenhada: as folhas vermelhas do Trevenant eram quase iguais às do Trevenant shiny. Agora a copa é dourada, com cogumelos de outono no tronco, e o Phantump ganhou brotos dourados para combinar. Quem já tem a skin recebe o visual novo.',
            en: 'The Autumn Phantump skin was redrawn: Trevenant’s red leaves looked almost the same as shiny Trevenant’s. Its canopy is golden now, with autumn mushrooms on the trunk, and Phantump got golden sprouts to match. If you own it, you get the new look.',
            es: 'La skin Phantump de Otoño se rediseñó: las hojas rojas de Trevenant eran casi iguales a las de Trevenant shiny. Ahora la copa es dorada, con hongos de otoño en el tronco, y Phantump tiene brotes dorados a juego. Si ya la tienes, recibes el nuevo aspecto.',
            fr: 'Le skin Phantump d’Automne a été redessiné : les feuilles rouges de Trevenant ressemblaient trop à celles de Trevenant chromatique. Son feuillage est maintenant doré, avec des champignons d’automne sur le tronc, et Phantump a des pousses dorées assorties. Si tu l’as déjà, tu as le nouveau look.',
            zh: '秋季 Phantump 造型重新繪製：Trevenant 的紅葉和異色 Trevenant 幾乎一樣。現在樹冠改為金黃色，樹幹長出秋天的菇類，Phantump 也換上相配的金色嫩芽。已擁有的玩家會直接獲得新外觀。',
          },
        ],
      },
      {
        title: { pt: 'App e lobby', en: 'App and lobby', es: 'App y lobby', fr: 'App et lobby', zh: 'App 與大廳' },
        notes: [
          {
            pt: 'O ícone do jogo (app instalado, atalho e aba do navegador) agora é o logo PS noturno, no lugar do retrato do Charmander, e ocupa o quadrado todo, sem a moldura escura que o iPhone mostrava como um anel.',
            en: 'The game’s icon (installed app, shortcut and browser tab) is now the night PS logo, in place of Charmander’s portrait, and fills the whole square, without the dark frame iPhones showed as a ring.',
            es: 'El ícono del juego (app instalada, acceso directo y pestaña del navegador) ahora es el logo PS nocturno, en lugar del retrato de Charmander, y ocupa todo el cuadrado, sin el marco oscuro que el iPhone mostraba como un anillo.',
          },
          {
            pt: 'No app instalado, o primeiro Jogar pergunta "Já joga?": o app guarda o progresso separado do navegador, então quem já joga entra na conta e traz tudo de volta, e quem é novo segue em frente. Antes, um jogador antigo caía no tutorial como convidado.',
            en: 'In the installed app, the first Play asks "Already playing?": the app keeps its progress apart from the browser’s, so existing players sign in and bring it all back, and new ones go on ahead. Before, an existing player landed in the tutorial as a guest.',
            es: 'En la app instalada, el primer Jugar pregunta "¿Ya juegas?": la app guarda el progreso aparte del navegador, así que quien ya juega inicia sesión y recupera todo, y quien es nuevo sigue adelante. Antes, un jugador antiguo caía en el tutorial como invitado.',
          },
          {
            pt: 'O aviso "Mega Darkrai liberada!" não aparece mais para quem abre o jogo semanas depois da Noite das Bruxas. A Mega Darkrai continua liberada no Modo Lendário.',
            en: 'The "Mega Darkrai unlocked!" notice no longer shows to players opening the game weeks after Halloween Night. Mega Darkrai is still unlocked in Legend Mode.',
            es: 'El aviso "¡Mega Darkrai desbloqueado!" ya no aparece para quien abre el juego semanas después de la Noche de Brujas. Mega Darkrai sigue desbloqueado en el Modo Legendario.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-23',
    title: { pt: 'Tornados sem travar e Patreon no lobby', en: 'Lag-free tornadoes and Patreon in the lobby', es: 'Tornados sin trabas y Patreon en el lobby', fr: 'Des tornades fluides et Patreon dans le lobby', zh: '龍捲風不再卡頓，大廳加入 Patreon' },
    highlights: [
      {
        pt: 'Os Anéis de Hoopa ficaram bem mais difíceis: cada lendário aguenta muito mais, bate mais forte a cada anel e cura menos entre eles. E o Hoopa pode vir shiny, a única forma de ganhar o Hoopa shiny!',
        en: 'Hoopa’s Rings got much harder: each legend takes far more to beat, hits harder ring by ring and you heal less between rings. And Hoopa can come shiny, the only way to get shiny Hoopa!',
        es: 'Los Anillos de Hoopa se volvieron mucho más difíciles: cada legendario aguanta mucho más, pega más fuerte en cada anillo y curas menos entre ellos. ¡Y Hoopa puede salir shiny, la única forma de conseguir a Hoopa shiny!',
        fr: 'Les Anneaux de Hoopa sont bien plus durs : chaque légendaire encaisse bien plus, frappe plus fort d’anneau en anneau et tu te soignes moins entre eux. Et Hoopa peut être chromatique, le seul moyen d’avoir Hoopa chromatique !',
        zh: 'Hoopa 的圓環變得更難了：每隻傳說寶可夢更耐打、每個圓環打得更重，圓環之間回復更少。而且 Hoopa 可能以異色登場，這是取得異色 Hoopa 的唯一方式！',
      },
      {
        pt: 'A Zona Safári tem um Guia: toque em Guia no topo para ver, com cenas do jogo, como encontrar, acalmar e capturar, e as chances de verdade. E um Pokémon que você já tem entra na Pokédex do habitat só de aparecer: nada de gastar bola para registrar.',
        en: 'The Safari Zone has a Guide: tap Guide at the top to see, with scenes from the game, how to find, calm and catch Pokémon, and the real odds. And a Pokémon you already have goes in the habitat’s Pokédex just by showing up: no more spending balls to register it.',
        es: 'La Zona Safari tiene una Guía: toca Guía arriba para ver, con escenas del juego, cómo encontrar, calmar y atrapar Pokémon, y las probabilidades reales. Y un Pokémon que ya tienes entra en la Pokédex del hábitat con solo aparecer: ya no gastas balls para registrarlo.',
        fr: 'Le Parc Safari a un Guide : touchez Guide en haut pour voir, avec des scènes du jeu, comment trouver, calmer et capturer, et les vraies chances. Et un Pokémon que tu as déjà entre dans le Pokédex de l’habitat rien qu’en apparaissant : plus besoin de gaspiller des Balls pour l’enregistrer.',
        zh: '狩獵地帶有了指南：點上方的「指南」，用遊戲畫面看怎麼找到、安撫和捕捉寶可夢，以及真正的機率。已經擁有的寶可夢只要出現就會登錄到棲地圖鑑，不必再浪費球。',
      },
      {
        pt: 'Os tornados do Whirlwind (do Lugia ou do TM) não travam mais numa build de área grande, e o Origin Pulse do Kyogre e os outros anéis e raios lendários ficaram muito mais leves, sobretudo em celulares.',
        en: 'Whirlwind’s tornadoes (Lugia’s or the TM’s) no longer slow the game on a big-area build, and Kyogre’s Origin Pulse and the other legendary rings and beams are far lighter, above all on phones.',
        es: 'Los tornados de Whirlwind (de Lugia o del TM) ya no traban el juego con una build de área grande, y el Origin Pulse de Kyogre y los demás anillos y rayos legendarios son mucho más livianos, sobre todo en celulares.',
        fr: 'Les tornades de Whirlwind (de Lugia ou du TM) ne ralentissent plus le jeu avec un build de grande zone, et l’Origin Pulse de Kyogre et les autres anneaux et rayons légendaires sont bien plus légers, surtout sur téléphone.',
        zh: 'Whirlwind 的龍捲風（Lugia 的或招式學習器的）在大範圍配置下不再拖慢遊戲，Kyogre 的 Origin Pulse 與其他傳說光環、光束也輕量許多，手機上尤其明顯。',
      },
      {
        pt: 'A tela de fim de partida foi refeita: o Pokémon, o tempo, o nível, os derrotados e os ₽ no topo, as novidades em uma linha e o resto em Detalhes. Os botões ficam sempre à vista, e o card de compartilhar ficou mais nítido, com o seu Pokémon em destaque.',
        en: 'The end-of-run screen was redone: your Pokémon, time, level, KOs and ₽ up top, the news in one line and the rest under Details. The buttons always stay in view, and the share card is sharper, with your Pokémon up front.',
        es: 'La pantalla de fin de partida se rehízo: tu Pokémon, el tiempo, el nivel, los derrotados y los ₽ arriba, las novedades en una línea y el resto en Detalles. Los botones siempre quedan a la vista, y la tarjeta para compartir es más nítida, con tu Pokémon al frente.',
        fr: 'L’écran de fin de partie a été refait : ton Pokémon, le temps, le niveau, les K.O. et les ₽ en haut, les nouveautés sur une ligne et le reste dans Détails. Les boutons restent toujours visibles, et la carte à partager est plus nette, avec ton Pokémon en vedette.',
        zh: '對戰結束畫面重新設計：寶可夢、時間、等級、擊倒數與 ₽ 放在最上方，新消息集中在一行，其餘收進「詳細資料」。按鈕永遠看得到，分享卡片也更清晰，你的寶可夢成為主角。',
      },
      {
        pt: 'O Patreon agora aparece no lobby: em Na Praça, logo abaixo do Hall da Fama, e na janela Comunidade, com as gemas que ele traz todo mês. As gemas chegam a cada cobrança, no seu dia de cobrança do Patreon, e a Loja mostra a última e a próxima.',
        en: 'Patreon now shows in the lobby: At the Plaza, right under the Hall of Fame, and in the Community sheet, with the gems it brings every month. They arrive with each charge, on your Patreon billing day, and the Shop shows your last and next one.',
        es: 'El Patreon ahora aparece en el lobby: En la Plaza, justo debajo del Salón de la Fama, y en la ventana Comunidad, con las gemas que trae cada mes. Llegan con cada cobro, en tu día de cobro de Patreon, y la Tienda muestra el último y el próximo.',
        fr: 'Patreon apparaît maintenant dans le lobby : sur la Place, juste sous le Panthéon, et dans la fenêtre Communauté, avec les gemmes qu’il apporte chaque mois. Elles arrivent à chaque prélèvement, le jour où Patreon te prélève, et la Boutique montre le dernier et le prochain.',
        zh: 'Patreon 現在出現在大廳：在「廣場上」名人堂正下方，以及「社群」視窗裡，並標示每月帶來的寶石。寶石會在每次 Patreon 扣款日送達，商店也會顯示上次與下次扣款。',
      },
      {
        pt: 'Faz lives ou vídeos do jogo? Peça a tag CREATOR no Cartão de Treinador: aprovada pela equipe, ela aparece no seu perfil e sobre o seu treinador no Poké Realm, com o link do seu canal.',
        en: 'Do you stream or make videos of the game? Ask for the CREATOR tag on your Trainer Card: once the team approves it, it shows on your profile and over your trainer in the Poké Realm, with your channel link.',
        es: '¿Haces directos o videos del juego? Pide la etiqueta CREATOR en tu Tarjeta de Entrenador: cuando el equipo la aprueba, aparece en tu perfil y sobre tu entrenador en el Poké Realm, con el enlace de tu canal.',
        fr: 'Tu fais des lives ou des vidéos du jeu ? Demande le badge CREATOR sur ta Carte de Dresseur : une fois approuvé par l’équipe, il s’affiche sur ton profil et au-dessus de ton dresseur dans le Poké Realm, avec le lien de ta chaîne.',
        zh: '你有直播或製作遊戲影片嗎？在訓練家卡片申請 CREATOR 標籤：團隊審核通過後，標籤會出現在你的個人檔案和 Poké Realm 的訓練家頭上，並附上頻道連結。',
      },
    ],
    changes: [
      {
        title: { pt: 'Fim de partida', en: 'End of run', es: 'Fin de partida', fr: 'Fin de partie', zh: '對戰結束' },
        notes: [
          {
            pt: 'Detalhes guarda o dano por golpe, os lugares, os passos, os lendários, os ovos, as missões e os golpes antes do desmaio; o jogo lembra se você deixa aberto.',
            en: 'Details holds the damage by move, places, steps, legends, eggs, missions and the hits before the faint; the game remembers if you leave it open.',
            es: 'Detalles guarda el daño por movimiento, los lugares, los pasos, los legendarios, los huevos, las misiones y los golpes antes del desmayo; el juego recuerda si lo dejas abierto.',
          },
          {
            pt: 'Muitas medalhas numa partida viram um só aviso ("15 medalhas novas"), e um recorde novo aparece em destaque.',
            en: 'Many medals in one run become a single chip ("15 new medals"), and a new record is called out.',
            es: 'Muchas medallas en una partida se vuelven un solo aviso ("15 medallas nuevas"), y un récord nuevo aparece destacado.',
          },
          {
            pt: 'No celular deitado, o resumo fica à esquerda e o resto rola à direita; o fim de partida do co-op também ganhou os botões fixos.',
            en: 'On a phone held sideways, the summary stays on the left while the rest scrolls on the right; co-op’s end screen got the fixed buttons too.',
            es: 'En el celular acostado, el resumen queda a la izquierda y el resto se desplaza a la derecha; el fin de partida del co-op también ganó los botones fijos.',
          },
        ],
      },
      {
        title: { pt: 'Poipole shiny', en: 'Shiny Poipole', es: 'Poipole shiny', fr: 'Poipole chromatique', zh: '異色 Poipole' },
        notes: [
          {
            pt: 'O Poipole não é mais shiny locked: capture 3 Ultracriaturas shiny (quaisquer) e o Poipole shiny chega na caixa de presentes, junto do Poipole ou depois dele. O card do Poipole no Modo Lendário mostra quantas faltam.',
            en: 'Poipole is no longer shiny locked: capture any 3 shiny Ultra Beasts and a shiny Poipole lands in the gift box, with Poipole or after it. Poipole’s card in Legend Mode shows how many are left.',
            es: 'Poipole ya no es shiny locked: captura 3 Ultraentes shiny (cualesquiera) y el Poipole shiny llega a la caja de regalos, junto con Poipole o después. La tarjeta de Poipole en el Modo Legendario muestra cuántos faltan.',
            fr: 'Poipole n’est plus bloqué en chromatique : capture 3 Ultra-Chimères chromatiques (n’importe lesquelles) et un Poipole chromatique arrive dans la boîte à cadeaux, avec Poipole ou après. La carte de Poipole en Mode Légendaire montre combien il en reste.',
            zh: 'Poipole 不再無法異色：收服任意 3 隻異色究極異獸，異色 Poipole 就會送到禮物箱，與 Poipole 一起或之後送達。傳說模式中的 Poipole 卡片會顯示還差幾隻。',
          },
        ],
      },
      {
        title: { pt: 'Anéis de Hoopa mais difíceis, e o Hoopa shiny', en: 'Harder Hoopa’s Rings, and shiny Hoopa', es: 'Anillos de Hoopa más difíciles, y Hoopa shiny', fr: 'Des Anneaux de Hoopa plus durs, et Hoopa chromatique', zh: '更難的 Hoopa 的圓環，以及異色 Hoopa' },
        notes: [
          {
            pt: 'Tinha gente fechando os anéis em 2 minutos quase sem perder vida. Agora cada lendário tem cerca de 4 vezes mais HP, o dano deles cresce a cada anel (mais no Difícil e no Pesadelo) e a cura entre anéis caiu de 40% para 30%.',
            en: 'Some players were clearing the rings in 2 minutes, barely losing any HP. Now each legend has about 4 times the HP, their damage grows ring by ring (more on Hard and Nightmare) and the heal between rings went from 40% to 30%.',
            es: 'Había gente cerrando los anillos en 2 minutos casi sin perder vida. Ahora cada legendario tiene unas 4 veces más HP, su daño crece en cada anillo (más en Difícil y Pesadilla) y la curación entre anillos bajó del 40% al 30%.',
            fr: 'Certains bouclaient les anneaux en 2 minutes sans presque perdre de PV. Désormais chaque légendaire a environ 4 fois plus de PV, ses dégâts augmentent d’anneau en anneau (plus en Difficile et Cauchemar) et le soin entre les anneaux passe de 40 % à 30 %.',
            zh: '有玩家 2 分鐘就打完所有圓環，幾乎沒掉血。現在每隻傳說寶可夢的 HP 約為 4 倍，傷害隨每個圓環提高（困難和惡夢更多），圓環之間的回復從 40% 降到 30%。',
          },
          {
            pt: 'O Hoopa do último anel pode vir shiny: 1 em 12 no Normal, 1 em 8 no Difícil e 1 em 5 no Pesadelo. Vencê-lo shiny libera o Hoopa shiny no Modo Lendário.',
            en: 'The last ring’s Hoopa can come shiny: 1 in 12 on Normal, 1 in 8 on Hard and 1 in 5 on Nightmare. Beating it shiny unlocks shiny Hoopa in Legend mode.',
            es: 'El Hoopa del último anillo puede salir shiny: 1 de cada 12 en Normal, 1 de cada 8 en Difícil y 1 de cada 5 en Pesadilla. Vencerlo shiny desbloquea a Hoopa shiny en el Modo Legendario.',
            fr: 'Le Hoopa du dernier anneau peut être chromatique : 1 sur 12 en Normal, 1 sur 8 en Difficile et 1 sur 5 en Cauchemar. Le battre chromatique débloque Hoopa chromatique en Mode Légende.',
            zh: '最後一個圓環的 Hoopa 可能以異色登場：普通 1/12、困難 1/8、惡夢 1/5。擊敗異色 Hoopa 即可在傳說模式解鎖異色 Hoopa。',
          },
        ],
      },
      {
        title: { pt: 'Guia da Zona Safári', en: 'Safari Zone guide', es: 'Guía de la Zona Safari', fr: 'Guide du Parc Safari', zh: '狩獵地帶指南' },
        notes: [
          {
            pt: 'Nove capítulos curtos: a sessão, os encontros e como chegar de fininho, a Safari Ball, fruta, pedra e isca, a melhor jogada, quem aparece, brilhantes e correntes, a garantia e o Concurso de Insetos.',
            en: 'Nine short chapters: the session, encounters and sneaking up, the Safari Ball, berry, rock and bait, the best play, who shows up, shinies and chains, the guarantee and the Bug-Catching Contest.',
            es: 'Nueve capítulos cortos: la sesión, los encuentros y cómo acercarse en silencio, la Safari Ball, baya, roca y cebo, la mejor jugada, quién aparece, brillantes y cadenas, la garantía y el Concurso de Bichos.',
          },
          {
            pt: 'A tabela "Qual a melhor jogada?" mostra a chance de capturar cada raridade com cada jeito de jogar, calculada das regras do jogo. Resumo: isca, duas frutas e depois bolas; pedra quase nunca compensa.',
            en: 'The "What\'s the best play?" table shows your chance to catch each rarity with each way of playing, worked out from the game\'s rules. In short: bait, two berries, then balls; the rock almost never pays off.',
            es: 'La tabla "¿Cuál es la mejor jugada?" muestra la probabilidad de atrapar cada rareza con cada forma de jugar, calculada con las reglas del juego. En resumen: cebo, dos bayas y luego bolas; la roca casi nunca vale la pena.',
          },
          {
            pt: 'Ele explica também as sequências da mesma espécie: cada encontro tem 30% de chance de repetir o anterior, o que forma as correntes de brilhantes.',
            en: 'It also explains streaks of the same species: every encounter has a 30% chance to repeat the one before, which is what builds shiny chains.',
            es: 'También explica las rachas de la misma especie: cada encuentro tiene un 30% de repetir el anterior, que es lo que forma las cadenas de brillantes.',
          },
        ],
      },
      {
        title: { pt: 'Desempenho', en: 'Performance', es: 'Rendimiento', fr: 'Performances', zh: '效能' },
        notes: [
          {
            pt: 'Um tornado maior agora é desenhado com pontos maiores e mais espaçados, então custa o mesmo que um do tamanho normal; os do tamanho normal estão iguais.',
            en: 'A bigger tornado is now drawn with bigger, more spaced-out dots, so it costs what a normal-sized one does; normal-sized ones look the same.',
            es: 'Un tornado más grande ahora se dibuja con puntos más grandes y espaciados, así que cuesta lo mismo que uno de tamaño normal; los de tamaño normal se ven igual.',
          },
          {
            pt: 'Anéis e raios são desenhados linha a linha em vez de pixel a pixel: o anel do Origin Pulse cruzando a tela passou de dezenas de milhares de pixels por quadro para poucos milhares.',
            en: 'Rings and beams are drawn row by row instead of pixel by pixel: Origin Pulse’s ring crossing the screen went from tens of thousands of pixels a frame to a few thousand.',
            es: 'Los anillos y rayos se dibujan fila por fila en vez de píxel por píxel: el anillo de Origin Pulse cruzando la pantalla pasó de decenas de miles de píxeles por cuadro a unos pocos miles.',
          },
        ],
      },
      {
        title: { pt: 'Patreon no lobby', en: 'Patreon in the lobby', es: 'Patreon en el lobby', fr: 'Patreon dans le lobby', zh: '大廳裡的 Patreon' },
        notes: [
          {
            pt: 'Na Praça, logo abaixo do Hall da Fama, agora tem um botão para apoiar o jogo no Patreon.',
            en: 'At the Plaza, right under the Hall of Fame, now has a button to support the game on Patreon.',
            es: 'En la Plaza, justo debajo del Salón de la Fama, ahora hay un botón para apoyar el juego en Patreon.',
            fr: 'Sur la Place, juste sous le Panthéon, un bouton permet maintenant de soutenir le jeu sur Patreon.',
            zh: '「廣場上」名人堂正下方，現在有一個在 Patreon 支持遊戲的按鈕。',
          },
          {
            pt: 'A janela Comunidade também traz o Patreon, logo depois do Discord.',
            en: 'The Community sheet has Patreon too, right after Discord.',
            es: 'La ventana Comunidad también trae el Patreon, justo después de Discord.',
            fr: 'La fenêtre Communauté propose aussi Patreon, juste après Discord.',
            zh: '「社群」視窗也加入了 Patreon，就在 Discord 之後。',
          },
          {
            pt: 'O botão mostra quantas gemas o Patreon traz por mês; quem já apoia vê o seu nível.',
            en: 'The button shows how many gems Patreon brings each month; patrons see their own tier.',
            es: 'El botón muestra cuántas gemas trae el Patreon por mes; quien ya apoya ve su nivel.',
            fr: 'Le bouton indique combien de gemmes Patreon apporte chaque mois ; les mécènes voient leur palier.',
            zh: '按鈕會顯示 Patreon 每月帶來多少寶石；已支持的玩家會看到自己的等級。',
          },
        ],
      },
      {
        title: { pt: 'Criadores de conteúdo', en: 'Content creators', es: 'Creadores de contenido', fr: 'Créateurs de contenu', zh: '內容創作者' },
        notes: [
          {
            pt: 'Com conta e @, mande até 3 links dos seus canais (Twitch, YouTube, Kick, TikTok, Instagram ou qualquer outro site) em “Sou criador(a) de conteúdo”, no Cartão de Treinador. Dá para acompanhar o pedido no mesmo lugar e, se ele não for aprovado, corrigir os links e mandar de novo. Junto com a tag vêm o título Criador(a) de Conteúdo e a moldura de criador.',
            en: 'With an account and an @, send up to 3 links to your channels (Twitch, YouTube, Kick, TikTok, Instagram or any other site) under “I’m a content creator” on your Trainer Card. You can follow the request in the same place and, if it isn’t approved, fix the links and send it again. The tag comes with the Content Creator title and the creator frame.',
            es: 'Con cuenta y @, envía hasta 3 enlaces de tus canales (Twitch, YouTube, Kick, TikTok, Instagram o cualquier otro sitio) en “Soy creador(a) de contenido”, en tu Tarjeta de Entrenador. Puedes seguir la solicitud en el mismo lugar y, si no se aprueba, corregir los enlaces y enviarla de nuevo. Con la etiqueta vienen el título Creador(a) de Contenido y el marco de creador.',
          },
          {
            pt: 'No Poké Realm, toque em um treinador com a tag para ver os canais dele. Só os links que a equipe aprovou aparecem para os outros jogadores.',
            en: 'In the Poké Realm, tap a trainer with the tag to see their channels. Only the links the team approved show to other players.',
            es: 'En el Poké Realm, toca a un entrenador con la etiqueta para ver sus canales. Solo los enlaces que el equipo aprobó se muestran a los demás jugadores.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'Um ovo que você acabava de chocar podia voltar pronto na sincronização com a conta e chocar de novo, sem parar. Corrigido: o ovo chocado fica chocado.',
            en: 'An egg you had just hatched could come back ready on the account sync and hatch again, over and over. Fixed: a hatched egg stays hatched.',
            es: 'Un huevo que acababas de eclosionar podía volver listo en la sincronización con la cuenta y eclosionar otra vez, sin parar. Corregido: el huevo eclosionado se queda eclosionado.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-22',
    title: { pt: 'Seu progresso a salvo', en: 'Your progress kept safe', es: 'Tu progreso a salvo', fr: 'Ta progression en sécurité', zh: '你的進度安全無虞' },
    highlights: [
      {
        pt: 'Uma cópia desatualizada do jogo (uma aba antiga, um app que não recarregou) não apaga mais o seu progresso ao sincronizar.',
        en: 'An outdated copy of the game (an old tab, an app that didn’t reload) can no longer erase your progress when it syncs.',
        es: 'Una copia desactualizada del juego (una pestaña vieja, una app que no se recargó) ya no borra tu progreso al sincronizar.',
        fr: 'Une copie obsolète du jeu (un vieil onglet, une app qui ne s’est pas rechargée) ne peut plus effacer ta progression en se synchronisant.',
        zh: '過時的遊戲版本（舊分頁、沒有重新載入的 App）同步時不會再抹掉你的進度。',
      },
      {
        pt: 'Lendários capturados e o progresso dos caminhos lendários (Células e Núcleos de Zygarde, Cosmog, a Torre, as Hex Nuts) ficam na conta mesmo se um aparelho antigo sincronizar.',
        en: 'Captured legends and legend path progress (Zygarde’s Cells and Cores, Cosmog, the Torre, Hex Nuts) stay on your account even when an old device syncs.',
        es: 'Los legendarios capturados y el progreso de los caminos legendarios (Células y Núcleos de Zygarde, Cosmog, la Torre, las Hex Nuts) quedan en tu cuenta aunque sincronice un dispositivo viejo.',
        fr: 'Les légendaires capturés et la progression des chemins légendaires (Cellules et Noyaux de Zygarde, Cosmog, la Torre, les Hex Nuts) restent sur ton compte même quand un vieil appareil se synchronise.',
        zh: '捕獲的傳說寶可夢與傳說之路的進度（基格爾德的細胞與核心、科斯莫古、高塔、六角螺帽）即使舊裝置同步也會留在帳號上。',
      },
      {
        pt: 'O que uma versão antiga não conhece agora se junta ao que a conta guarda, em vez de ficar no lugar dele.',
        en: 'Whatever an old version doesn’t know about is now merged with what your account keeps instead of replacing it.',
        es: 'Lo que una versión vieja no conoce ahora se junta con lo que guarda tu cuenta, en vez de reemplazarlo.',
        fr: 'Ce qu’une ancienne version ne connaît pas est maintenant fusionné avec ce que garde ton compte au lieu de le remplacer.',
        zh: '舊版本不認得的內容，現在會與帳號保存的資料合併，而不是取而代之。',
      },
      {
        pt: 'A habilidade inata de cada lendário agora diz o que faz: nos detalhes do Pokémon, no menu de pausa, no Dojo e na Pokédex do site.',
        en: 'Every legend’s innate ability now says what it does: in the Pokémon’s details, the pause menu, the Dojo and the site’s Pokédex.',
        es: 'La habilidad innata de cada legendario ahora dice qué hace: en los detalles del Pokémon, el menú de pausa, el Dojo y la Pokédex del sitio.',
        fr: 'Le talent inné de chaque légendaire dit maintenant ce qu’il fait : dans les détails du Pokémon, le menu pause, le Dojo et le Pokédex du site.',
        zh: '每隻傳說寶可夢的固有特性現在都會說明效果：在寶可夢詳情、暫停選單、道場和網站圖鑑中。',
      },
    ],
    changes: [
      {
        title: { pt: 'Sincronização da conta', en: 'Account sync', es: 'Sincronización de la cuenta', fr: 'Synchronisation du compte', zh: '帳號同步' },
        notes: [
          {
            pt: 'Um aparelho que ainda roda uma versão antiga do jogo não conhecia os lendários e caminhos mais novos e, ao sincronizar, podia deixar a conta sem eles. Agora cada sincronização diz de qual versão do jogo vem, e a de uma versão mais antiga que a última que salvou a conta sempre se junta ao que está guardado, sem tirar nada.',
            en: 'A device still running an old version of the game didn’t know the newest legends and legend paths and, when it synced, could leave your account without them. Now every sync says which version of the game it comes from, and one from a version older than the last that saved your account is always merged with what’s kept, taking nothing away.',
            es: 'Un dispositivo que todavía corre una versión vieja del juego no conocía los legendarios y caminos más nuevos y, al sincronizar, podía dejar tu cuenta sin ellos. Ahora cada sincronización dice de qué versión del juego viene, y la de una versión más vieja que la última que guardó tu cuenta siempre se junta con lo guardado, sin quitar nada.',
          },
          {
            pt: 'Uma sincronização sem uma captura de lendário ou com menos progresso num caminho lendário do que a conta tem também se junta ao que está guardado.',
            en: 'A sync missing a legend capture, or with less legend path progress than your account has, is merged with what’s kept too.',
            es: 'Una sincronización sin una captura de legendario, o con menos progreso en un camino legendario del que tiene tu cuenta, también se junta con lo guardado.',
          },
        ],
      },
      {
        title: { pt: 'Lendários', en: 'Legends', es: 'Legendarios', fr: 'Légendaires', zh: '傳說寶可夢' },
        notes: [
          {
            pt: 'A inata (Snow Cloak do Articuno, Serene Grace do Jirachi…) mostra o texto da habilidade e o que o Modo Lendário soma a ela, como o frio das asas do Articuno. No menu de pausa ela aparece desde o Nv 1, ao lado da habilidade escolhida no primeiro despertar.',
            en: 'The innate (Articuno’s Snow Cloak, Jirachi’s Serene Grace…) shows the ability’s text and what the Legend mode adds to it, like the chill of Articuno’s wings. In the pause menu it shows from Lv 1, beside the ability picked at the first awakening.',
            es: 'La innata (Snow Cloak de Articuno, Serene Grace de Jirachi…) muestra el texto de la habilidad y lo que el Modo Legendario le suma, como el frío de las alas de Articuno. En el menú de pausa aparece desde el Nv 1, junto a la habilidad elegida en el primer despertar.',
          },
        ],
      },
      {
        title: { pt: 'Detalhes do Pokémon', en: 'Pokémon details', es: 'Detalles del Pokémon', fr: 'Détails du Pokémon', zh: '寶可夢詳情' },
        notes: [
          {
            pt: 'Os detalhes do parceiro e a Pokédex do site ganharam "Outros bônus": o que a linha aumenta fora das barras de atributo, no último estágio (projéteis, velocidade dos projéteis, duração, alcance de coleta, XP, ₽, chance e dano de condição, recarga do especial).',
            en: 'The partner details and the site’s Pokédex now list "Other bonuses": what the line raises outside the stat bars, at its final stage (projectiles, projectile speed, duration, pickup range, XP, ₽, condition chance and damage, the special’s recharge).',
            es: 'Los detalles del compañero y la Pokédex del sitio ahora muestran "Otros bonos": lo que la línea aumenta fuera de las barras de atributos, en su última etapa (proyectiles, velocidad de proyectiles, duración, alcance de recogida, XP, ₽, probabilidad y daño de estado, recarga del especial).',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-21',
    title: { pt: 'Gemas na sua moeda', en: 'Gems in your currency', es: 'Gemas en tu moneda', fr: 'Des gemmes dans ta devise', zh: '以你的幣別購買寶石' },
    highlights: [
      {
        pt: 'Pacotes de gemas agora mostram o preço na sua moeda (dólar, euro, NT$, peso…), e o pagamento cobra nela.',
        en: 'Gem packs now show their price in your currency (dollars, euros, NT$, pesos…), and checkout charges in it.',
        es: 'Los paquetes de gemas ahora muestran el precio en tu moneda (dólar, euro, NT$, peso…), y el pago cobra en ella.',
        fr: 'Les packs de gemmes affichent maintenant leur prix dans ta devise (dollar, euro, NT$, peso…), et le paiement se fait dans celle-ci.',
        zh: '寶石包現在會以你的幣別顯示價格（美元、歐元、新台幣、披索…），付款也以該幣別扣款。',
      },
      {
        pt: 'Um só pagamento com tudo junto: cartão, Apple Pay, Google Pay e, no Brasil, Pix.',
        en: 'One checkout with everything in it: card, Apple Pay, Google Pay, and Pix in Brazil.',
        es: 'Un solo pago con todo junto: tarjeta, Apple Pay, Google Pay y, en Brasil, Pix.',
        fr: 'Un seul paiement avec tout dedans : carte, Apple Pay, Google Pay, et Pix au Brésil.',
        zh: '同一個付款頁面就有全部方式：信用卡、Apple Pay、Google Pay，在巴西還有 Pix。',
      },
      {
        pt: 'Faltam gemas para um visual? O botão dele já abre o pacote que cobre a diferença.',
        en: 'Short of gems for a look? Its button now opens the pack that covers the difference.',
        es: '¿Te faltan gemas para un visual? Su botón ya abre el paquete que cubre la diferencia.',
        fr: 'Il te manque des gemmes pour un look ? Son bouton ouvre directement le pack qui couvre la différence.',
        zh: '寶石不夠買外觀嗎？它的按鈕會直接打開能補足差額的寶石包。',
      },
      {
        pt: 'A Loja de gemas mostra o apoio mensal no Patreon: cada nível traz gemas todo mês, e quem já vinculou vê o próprio nível.',
        en: 'The gem shop now shows monthly support on Patreon: every tier brings gems each month, and patrons who linked see their own tier.',
        es: 'La tienda de gemas muestra el apoyo mensual en Patreon: cada nivel trae gemas cada mes, y quien ya lo vinculó ve su propio nivel.',
        fr: 'La boutique de gemmes montre le soutien mensuel sur Patreon : chaque niveau apporte des gemmes chaque mois, et qui l’a déjà lié voit son propre niveau.',
        zh: '寶石商店現在會顯示 Patreon 每月贊助：每個等級每月都會帶來寶石，已連結的玩家會看到自己的等級。',
      },
      {
        pt: 'Black Friday de 27 a 30 de novembro: +50% de gemas em todos os pacotes pagos.',
        en: 'Black Friday from November 27 to 30: +50% gems on every paid pack.',
        es: 'Black Friday del 27 al 30 de noviembre: +50% de gemas en todos los paquetes pagos.',
        fr: 'Black Friday du 27 au 30 novembre : +50 % de gemmes sur tous les packs payants.',
        zh: '黑色星期五 11 月 27 日至 30 日：所有付費寶石包多送 50% 寶石。',
      },
      {
        pt: 'Com conta, o resultado da partida mostra as gemas grátis do dia e o que o seu saldo já compra, a um toque da Boutique.',
        en: 'Signed in, the run’s results show the day’s free gems and what your balance already buys, one tap from the Boutique.',
        es: 'Con cuenta, el resultado de la partida muestra las gemas gratis del día y lo que tu saldo ya compra, a un toque de la Boutique.',
        fr: 'Connecté, l’écran de fin montre les gemmes gratuites du jour et ce que ton solde peut déjà acheter, à un toucher de la Boutique.',
        zh: '登入後，結算畫面會顯示當天的免費寶石，以及你的餘額已經買得起的外觀，點一下就到服飾店。',
      },
    ],
    changes: [
      {
        title: { pt: 'Compra de gemas', en: 'Buying gems', es: 'Compra de gemas', fr: 'Achat de gemmes', zh: '購買寶石' },
        notes: [
          {
            pt: 'Fora do Brasil, a Loja mostra um preço aproximado na moeda do seu aparelho, e a página de pagamento mostra e cobra o valor exato na sua moeda. No Brasil, nada muda: os mesmos preços em reais, agora com Pix na mesma página do cartão.',
            en: 'Outside Brazil, the Shop shows an approximate price in your device’s currency, and the checkout page shows and charges the exact amount in your currency. In Brazil nothing changes: the same prices in reais, now with Pix on the same page as cards.',
            es: 'Fuera de Brasil, la Tienda muestra un precio aproximado en la moneda de tu dispositivo, y la página de pago muestra y cobra el valor exacto en tu moneda. En Brasil no cambia nada: los mismos precios en reales, ahora con Pix en la misma página que la tarjeta.',
          },
          {
            pt: 'Desistiu no meio do pagamento? Você volta para a Boutique, que oferece o mesmo pacote de novo e lembra dos outros jeitos de pagar, em vez de cair na tela inicial.',
            en: 'Backed out of a payment? You land back in the Boutique, which offers the same pack again and the other ways to pay, instead of the title screen.',
            es: '¿Te arrepentiste a mitad del pago? Vuelves a la Boutique, que te ofrece el mismo paquete otra vez y las otras formas de pagar, en vez de caer en la pantalla inicial.',
          },
          {
            pt: 'Um visual caro demais mostra no próprio botão quantas gemas faltam e o pacote que cobre a diferença, com o preço; tocar abre o pagamento dele.',
            en: 'A look you can’t afford yet shows on its own button how many gems you’re short and the pack that covers them, with its price; tapping opens that pack’s checkout.',
            es: 'Un visual que aún no alcanzas muestra en su propio botón cuántas gemas faltan y el paquete que las cubre, con su precio; tocarlo abre el pago de ese paquete.',
          },
        ],
      },
      {
        title: { pt: 'Apoio ao jogo', en: 'Supporting the game', es: 'Apoyo al juego', fr: 'Soutenir le jeu', zh: '支持遊戲' },
        notes: [
          {
            pt: 'A Loja de gemas ganhou um card do Patreon com as gemas por mês de cada nível e as vantagens de quem apoia. Quem já vinculou o Patreon vê o próprio nível no lugar do convite, e o Hall da Fama e a página Apoie também passam a dizer as gemas por mês.',
            en: 'The gem shop has a Patreon card with every tier’s gems a month and what supporters get. Patrons who linked Patreon see their own tier instead, and the Hall of Fame and the Support page now say the gems a month too.',
            es: 'La tienda de gemas tiene una tarjeta de Patreon con las gemas al mes de cada nivel y lo que recibe quien apoya. Quien ya vinculó Patreon ve su propio nivel en lugar de la invitación, y el Salón de la Fama y la página Apoya también dicen las gemas al mes.',
          },
          {
            pt: 'Doações avulsas agora são pelo Stripe, do Brasil e de fora, num só formulário: Pix e cartão em reais, e quem é de outro país vê o valor na própria moeda.',
            en: 'One-time donations now go through Stripe, from Brazil and abroad, in a single form: Pix and cards in reais, and donors from other countries see the amount in their own currency.',
            es: 'Las donaciones únicas ahora van por Stripe, desde Brasil y desde fuera, en un solo formulario: Pix y tarjeta en reales, y quien es de otro país ve el monto en su propia moneda.',
          },
          {
            pt: 'Depois de alguns marcos (25 partidas, a primeira vitória no Pesadelo, 100 partidas), o lobby pergunta uma vez se você quer apoiar o jogo. Quem já apoia não vê a pergunta.',
            en: 'After a few milestones (25 runs, a first Nightmare win, 100 runs), the lobby asks once whether you’d like to support the game. Supporters never see it.',
            es: 'Después de algunos hitos (25 partidas, la primera victoria en Pesadilla, 100 partidas), el lobby pregunta una vez si quieres apoyar el juego. Quien ya apoya no ve la pregunta.',
          },
        ],
      },
      {
        title: { pt: 'Black Friday', en: 'Black Friday', es: 'Black Friday', fr: 'Black Friday', zh: '黑色星期五' },
        notes: [
          {
            pt: 'De 27 a 30 de novembro (horário de Brasília), todo pacote pago traz 50% a mais de gemas, pelo mesmo preço. O Pacote de boas-vindas fica de fora: ele já dá o dobro. A Loja, o contador de gemas e a Boutique no lobby mostram o selo e quanto falta para acabar.',
            en: 'From November 27 to 30 (Brasília time), every paid pack brings 50% more gems for the same price. The welcome pack is left out: it already gives twice as many. The Shop, the gem counter and the Boutique in the lobby show the tag and how long is left.',
            es: 'Del 27 al 30 de noviembre (hora de Brasilia), todo paquete pago trae 50% más de gemas por el mismo precio. El paquete de bienvenida queda fuera: ya da el doble. La Tienda, el contador de gemas y la Boutique en el lobby muestran la etiqueta y cuánto falta para que termine.',
          },
          {
            pt: 'Vale o que a Loja mostrou quando você abriu o pagamento: um pacote aberto na Black Friday e pago depois ainda traz as gemas a mais.',
            en: 'What counts is what the Shop showed when you opened the checkout: a pack opened during Black Friday and paid later still brings the extra gems.',
            es: 'Vale lo que la Tienda mostró cuando abriste el pago: un paquete abierto en Black Friday y pagado después igual trae las gemas de más.',
          },
        ],
      },
      {
        title: { pt: 'Gemas grátis', en: 'Free gems', es: 'Gemas gratis', fr: 'Gemmes gratuites', zh: '免費寶石' },
        notes: [
          {
            pt: 'A primeira partida do dia de 5 minutos ou mais dá 15 gemas, e jogar 5 dias na semana dá mais 35. Agora o resultado mostra quando elas entram e o saldo, com o visual mais barato que você ainda não tem (ou o da Vitrine do dia) que já dá para comprar e um botão que abre a Boutique nele; se ainda não dá, quantas gemas faltam.',
            en: 'The day’s first run of 5 minutes or more gives 15 gems, and playing 5 days in a week gives 35 more. The results now show when they land and your balance, with the cheapest look you don’t own yet (or the Vitrine do dia’s) that you can already buy and a button that opens the Boutique on it; if none yet, how many gems are left to go.',
            es: 'La primera partida del día de 5 minutos o más da 15 gemas, y jugar 5 días en la semana da 35 más. Ahora el resultado muestra cuándo llegan y tu saldo, con el visual más barato que aún no tienes (o el de la Vitrine do dia) que ya puedes comprar y un botón que abre la Boutique en él; si todavía no alcanza, cuántas gemas faltan.',
          },
          {
            pt: 'O contador de gemas do lobby brilha quando o saldo cobre um visual que você ainda não tem, até você passar na Boutique.',
            en: 'The lobby’s gem counter glows when your balance covers a look you don’t own yet, until you visit the Boutique.',
            es: 'El contador de gemas del lobby brilla cuando tu saldo cubre un visual que aún no tienes, hasta que pases por la Boutique.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-20',
    title: { pt: 'Lendários no co-op e Beast Boost consertado', en: 'Legendaries in co-op and Beast Boost fixed', es: 'Legendarios en co-op y Beast Boost arreglado', fr: 'Légendaires en coop et Beast Boost corrigé', zh: '合作模式的傳說寶可夢與異獸提升修正' },
    highlights: [
      {
        pt: 'Modo Lendário no co-op: o anfitrião liga na sala e cada um joga com um lendário que já capturou, com horda mais forte, Pressão e despertares.',
        en: 'Legend Mode in co-op: the host turns it on in the room and everyone plays a legend they captured, with a tougher horde, Pressure and awakenings.',
        es: 'Modo Legendario en co-op: el anfitrión lo activa en la sala y cada uno juega con un legendario que ya capturó, con horda más fuerte, Presión y despertares.',
        fr: 'Le Mode Légendaire arrive en coop : l’hôte l’active dans le salon et chacun joue un légendaire qu’il a capturé, avec une horde plus forte, la Pression et les éveils.',
        zh: '合作模式也能玩傳說模式：房主在房間開啟後，每人使用自己捕獲的傳說寶可夢，敵群更強，還有壓迫感與覺醒。',
      },
      {
        pt: 'Rankings novos: Lendários de Duplas, Trios e Squads, no lado Co-op Lendário do Ranking.',
        en: 'New boards: Legendary Duos, Trios and Squads, on the Ranking’s Legendary Co-op side.',
        es: 'Tablas nuevas: Dúos, Tríos y Escuadras Legendarios, en el lado Co-op Legendario del Ranking.',
        fr: 'Nouveaux classements : Duos, Trios et Escouades Légendaires, du côté Coop Légendaire du Classement.',
        zh: '新排行榜：傳說雙人、三人與四人小隊，位於排行榜的傳說合作頁。',
      },
      {
        pt: 'Só valem lendários capturados na sua conta: quem ainda não capturou nenhum não fica pronto numa sala com o Modo Lendário.',
        en: 'Only legends captured on your account count: a player who hasn’t captured any can’t get ready in a Legend Mode room.',
        es: 'Solo valen los legendarios capturados en tu cuenta: quien todavía no capturó ninguno no puede estar listo en una sala con el Modo Legendario.',
        fr: 'Seuls comptent les légendaires capturés sur ton compte : qui n’en a capturé aucun ne peut pas se déclarer prêt dans un salon en Mode Légendaire.',
        zh: '只有帳號裡捕獲過的傳說寶可夢才算：還沒捕獲任何一隻的玩家，無法在傳說模式房間準備。',
      },
      {
        pt: 'Beast Boost (Ultra Beasts) e Moxie: o nível que você acabou de ganhar não some mais na hora.',
        en: 'Beast Boost (Ultra Beasts) and Moxie: the stack you just earned no longer vanishes at once.',
        es: 'Beast Boost (Ultraentes) y Moxie: el nivel que acabas de ganar ya no desaparece al instante.',
        fr: 'Beast Boost (Ultra-Chimères) et Moxie : le niveau que vous venez de gagner ne disparaît plus aussitôt.',
        zh: '異獸提升（究極異獸）與自信過度：剛獲得的層數不會再立刻消失。',
      },
      {
        pt: 'Um nível só cai depois de 4 s sem nocautes (1 s no Moxie), então uma sequência de nocautes chega ao máximo.',
        en: 'A stack only drops after 4 s without KOs (1 s for Moxie), so a streak of KOs reaches the cap.',
        es: 'Un nivel solo se pierde tras 4 s sin derrotas (1 s en Moxie), así que una racha de derrotas llega al máximo.',
        fr: 'Un niveau ne retombe qu’après 4 s sans K.O. (1 s pour Moxie), donc une série de K.O. atteint le maximum.',
        zh: '只有連續 4 秒沒有擊倒（自信過度為 1 秒）才會掉一層，連續擊倒就能疊到上限。',
      },
      {
        pt: 'Partidas ranqueadas começam numa versão nova das regras; corridas da versão anterior continuam valendo.',
        en: 'Ranked runs start on a new rules version; runs from the previous one still count.',
        es: 'Las partidas clasificatorias empiezan en una nueva versión de las reglas; las de la versión anterior siguen valiendo.',
        fr: 'Les parties classées passent à une nouvelle version des règles ; celles de la version précédente comptent toujours.',
        zh: '排名對局改用新版規則，舊版規則的對局仍然有效。',
      },
    ],
    changes: [
      {
        title: { pt: 'Modo Lendário no co-op', en: 'Legend Mode in co-op', es: 'Modo Legendario en co-op' },
        notes: [
          {
            pt: 'Numa sala de co-op, o anfitrião tem a nova opção Modo Lendário. Ligada, cada jogador escolhe um dos lendários que já capturou, e a partida segue as regras do Modo Lendário: horda mais forte, Pressão e despertares no Lv 12 e 28 (Kyogre e Groudon Primais, Rayquaza Mega).',
            en: 'In a co-op room, the host has a new Legend Mode option. With it on, each player picks one of the legends they captured, and the run plays by Legend Mode’s rules: a tougher horde, Pressure and awakenings at Lv 12 and 28 (Primal Kyogre and Groudon, Mega Rayquaza).',
            es: 'En una sala de co-op, el anfitrión tiene la nueva opción Modo Legendario. Activada, cada jugador elige uno de los legendarios que ya capturó, y la partida sigue las reglas del Modo Legendario: horda más fuerte, Presión y despertares en Nv. 12 y 28 (Kyogre y Groudon Primigenios, Rayquaza Mega).',
          },
          {
            pt: 'Só valem lendários capturados na sua conta: o servidor confere na largada. Quem ainda não capturou nenhum não consegue ficar pronto numa sala com o Modo Lendário.',
            en: 'Only legends captured on your account count: the server checks as the run starts. A player who hasn’t captured any can’t get ready in a Legend Mode room.',
            es: 'Solo valen los legendarios capturados en tu cuenta: el servidor lo confirma al empezar. Quien todavía no capturó ninguno no puede estar listo en una sala con el Modo Legendario.',
          },
          {
            pt: 'As partidas lendárias têm rankings próprios no Ranking, no lado Co-op Lendário. O Desafio co-op do dia continua no modo normal, e as fendas épicas seguem na arena antiga no co-op.',
            en: 'Legendary runs have their own boards in the Ranking, on the Legendary Co-op side. The daily co-op Challenge stays in the standard mode, and epic rifts are still fought in the old arena in co-op.',
            es: 'Las partidas legendarias tienen sus propias tablas en el Ranking, en el lado Co-op Legendario. El Desafío co-op del día sigue en el modo normal, y las fisuras épicas siguen en la arena antigua en co-op.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
        notes: [
          {
            pt: 'Beast Boost (Ultra Beasts) e Moxie: o nível que você acabou de ganhar não some mais na hora; um nível só cai depois de 4 s sem nocautes (1 s no Moxie).',
            en: 'Beast Boost (Ultra Beasts) and Moxie: the stack you just earned no longer vanishes at once; a stack only drops after 4 s without KOs (1 s for Moxie).',
            es: 'Beast Boost (Ultraentes) y Moxie: el nivel que acabas de ganar ya no desaparece al instante; un nivel solo se pierde tras 4 s sin derrotas (1 s en Moxie).',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-19',
    title: { pt: 'Chinês simplificado', en: 'Simplified Chinese', es: 'Chino simplificado', fr: 'Chinois simplifié', zh: '簡體中文' },
    highlights: [
      {
        pt: 'Novo idioma: chinês simplificado (简体中文), no jogo inteiro e no site, em /zh-cn/. Navegadores em chinês da China continental, de Singapura e da Malásia já abrem nele.',
        en: 'New language: Simplified Chinese (简体中文), across the whole game and the site, at /zh-cn/. Chinese browsers in mainland China, Singapore and Malaysia open in it on their own.',
        es: 'Nuevo idioma: chino simplificado (简体中文), en todo el juego y el sitio, en /zh-cn/. Los navegadores en chino de China continental, Singapur y Malasia ya abren en él.',
        fr: 'Nouvelle langue : le chinois simplifié (简体中文), dans tout le jeu et sur le site, à /zh-cn/. Les navigateurs en chinois de Chine continentale, de Singapour et de Malaisie s’ouvrent directement dedans.',
        zh: '新語言：簡體中文，遍及整個遊戲和網站，網址是 /zh-cn/。中國大陸、新加坡和馬來西亞的中文瀏覽器會直接以簡體中文開啟。',
      },
      {
        pt: 'O jogo ganhou um nome em chinês: 寶可夢生存戰 (宝可梦生存战 no simplificado).',
        en: 'The game has a Chinese name now: 寶可夢生存戰 (宝可梦生存战 in Simplified).',
        es: 'El juego tiene un nombre en chino: 寶可夢生存戰 (宝可梦生存战 en simplificado).',
        fr: 'Le jeu a désormais un nom chinois : 寶可夢生存戰 (宝可梦生存战 en simplifié).',
        zh: '遊戲有了中文名稱：寶可夢生存戰。',
      },
      {
        pt: 'Quem prefere o chinês tradicional (Taiwan, Hong Kong) continua com ele, e os dois aparecem em Ajustes > Idioma.',
        en: 'Traditional Chinese (Taiwan, Hong Kong) stays as it was, and both are in Settings > Language.',
        es: 'El chino tradicional (Taiwán, Hong Kong) sigue igual, y los dos están en Ajustes > Idioma.',
        fr: 'Le chinois traditionnel (Taïwan, Hong Kong) reste tel quel, et les deux sont dans Réglages > Langue.',
        zh: '繁體中文（台灣、香港）維持不變，兩種都能在設定 > 語言中切換。',
      },
    ],
    changes: [
      {
        title: { pt: 'Chinês simplificado', en: 'Simplified Chinese', es: 'Chino simplificado', fr: 'Chinois simplifié', zh: '簡體中文' },
        notes: [
          {
            pt: 'O jogo, a Pokédex, o guia, a tier list, as novidades e as outras páginas do site agora existem em chinês simplificado (/zh-cn/), com o vocabulário da China continental. Nomes de Pokémon, golpes e itens continuam em inglês, como nos outros idiomas.',
            en: 'The game, the Pokédex, the guide, the tier list, the changelog and the site’s other pages now come in Simplified Chinese (/zh-cn/), in mainland China’s vocabulary. Pokémon, move and item names stay in English, as in the other languages.',
            es: 'El juego, la Pokédex, la guía, la tier list, las novedades y las demás páginas del sitio ahora están en chino simplificado (/zh-cn/), con el vocabulario de China continental. Los nombres de Pokémon, movimientos y objetos siguen en inglés, como en los demás idiomas.',
            fr: 'Le jeu, le Pokédex, le guide, la tier list, les nouveautés et les autres pages du site existent maintenant en chinois simplifié (/zh-cn/), avec le vocabulaire de Chine continentale. Les noms des Pokémon, des capacités et des objets restent en anglais, comme dans les autres langues.',
            zh: '遊戲、寶可夢圖鑑、攻略、強度排行、更新紀錄與網站其他頁面現在都有簡體中文版（/zh-cn/），使用中國大陸的用語。寶可夢、招式和道具名稱和其他語言一樣維持英文。',
          },
          {
            pt: 'Em chinês, o jogo agora se chama 寶可夢生存戰, o mesmo nome que o portal 4388 já usava para ele.',
            en: 'The game’s Chinese name is now 寶可夢生存戰, the name the 4388 games portal already used for it.',
            es: 'El nombre del juego en chino ahora es 寶可夢生存戰, el mismo que ya usaba el portal 4388.',
            fr: 'Le nom chinois du jeu est désormais 寶可夢生存戰, celui que le portail 4388 utilisait déjà.',
            zh: '遊戲的中文名稱現在是寶可夢生存戰，和 4388 小遊戲上的名稱相同。',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'O joystick de toque não fica mais preso, andando sozinho, quando o navegador perde o fim do toque: mexer o mouse ou apertar uma tecla de direção solta ele.',
            en: 'The touch joystick no longer gets stuck walking on its own when the browser misses the end of a touch: moving the mouse or pressing a direction key lets it go.',
            es: 'El joystick táctil ya no se queda trabado caminando solo cuando el navegador pierde el final del toque: mover el mouse o apretar una tecla de dirección lo suelta.',
          },
          {
            pt: 'Jogando num portal de jogos (o jogo dentro da página de outro site), Entrar abre o jogo no nosso site numa aba nova e leva o seu progresso junto. Comprar gemas, o Patreon e o Discord também abrem numa aba nova, porque dentro do portal eles não abriam.',
            en: 'Playing on a games portal (the game inside another site’s page), Sign in opens the game on our site in a new tab and brings your progress along. Buying gems, Patreon and Discord open in a new tab too, since they wouldn’t open inside the portal.',
            es: 'Jugando en un portal de juegos (el juego dentro de la página de otro sitio), Entrar abre el juego en nuestro sitio en una pestaña nueva y lleva tu progreso. Comprar gemas, Patreon y Discord también abren en una pestaña nueva, porque dentro del portal no abrían.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-18',
    title: { pt: 'Soro Sombrio e Game Corner sem limite', en: 'Shadow Serum and an unlimited Game Corner', es: 'Suero Oscuro y un Casino sin límite', fr: 'Sérum Obscur et Salle de jeux sans limite', zh: '暗影血清與不設限的遊戲城' },
    highlights: [
      {
        pt: 'Purificar um Pokémon Sombrio agora pede confirmação, com o nome dele e o aviso de que a forma Sombria vai embora.',
        en: 'Purifying a Shadow Pokémon now asks first, naming it and warning that its Shadow form goes away.',
        es: 'Purificar un Pokémon Oscuro ahora pide confirmación, con su nombre y el aviso de que la forma Oscura se va.',
        fr: 'Purifier un Pokémon Obscur demande désormais confirmation, avec son nom et l’avertissement que sa forme Obscure disparaît.',
        zh: '淨化暗影寶可夢前會先確認，並寫出牠的名字，提醒暗影型態會消失。',
      },
      {
        pt: 'Novo no balcão do Meowth, no Game Corner: o Soro Sombrio, que faz um Pokémon Purificado (você escolhe qual) voltar a ser Sombrio.',
        en: 'New at Meowth’s counter in the Game Corner: the Shadow Serum turns a Purified Pokémon of your choice back into a Shadow.',
        es: 'Nuevo en el mostrador de Meowth, en el Casino: el Suero Oscuro hace que un Pokémon Purificado (tú eliges cuál) vuelva a ser Oscuro.',
        fr: 'Nouveau au comptoir de Meowth, dans la Salle de jeux : le Sérum Obscur rend sa forme Obscure au Pokémon Purifié de ton choix.',
        zh: '遊戲城喵喵櫃台新上架：暗影血清，可讓你選的一隻淨化寶可夢變回暗影。',
      },
      {
        pt: 'Purificou o Mewtwo Sombrio sem querer? O Soro traz a forma Sombria de volta; para purificar de novo, é só andar o coração inteiro outra vez.',
        en: 'Purified Shadow Mewtwo by mistake? The Serum brings its Shadow form back; to purify it again, walk its whole heart gauge again.',
        es: '¿Purificaste a Mewtwo Oscuro sin querer? El Suero devuelve su forma Oscura; para purificarlo otra vez, camina todo su corazón de nuevo.',
        fr: 'Mewtwo Obscur purifié par erreur ? Le Sérum lui rend sa forme Obscure ; pour le purifier à nouveau, il faut remarcher toute sa jauge.',
        zh: '不小心淨化了暗影超夢？血清能讓暗影型態回來；想再淨化，就要重新走滿心門量表。',
      },
      {
        pt: 'O Game Corner não fecha mais: jogue o caça-níqueis e o Caça ao Koffing o quanto quiser, e compre até 5.000 fichas por dia (eram 500).',
        en: 'The Game Corner no longer closes: play the slots and Koffing Sweep as long as you like, and buy up to 5,000 tokens a day (it was 500).',
        es: 'El Casino ya no cierra: juega en las tragaperras y en la Caza de Koffing cuanto quieras, y compra hasta 5.000 fichas al día (eran 500).',
        fr: 'La Salle de jeux ne ferme plus : joue aux machines à sous et à la Chasse au Koffing autant que tu veux, et achète jusqu’à 5 000 jetons par jour (contre 500).',
        zh: '遊戲城不再打烊：拉霸機和瓦斯彈掃雷想玩多久就玩多久，每天最多可買 5,000 枚代幣（原本是 500）。',
      },
      {
        pt: 'Prêmios shiny no balcão do Game Corner: Ditto, Absol, Mawile, Gimmighoul, os Nidoran, Cleffa, Plusle e Minun, agora também em versão shiny.',
        en: 'Shiny prizes at the Game Corner’s counter: Ditto, Absol, Mawile, Gimmighoul, both Nidoran, Cleffa, Plusle and Minun now come shiny too.',
        es: 'Premios shiny en el mostrador del Casino: Ditto, Absol, Mawile, Gimmighoul, los Nidoran, Cleffa, Plusle y Minun, ahora también en versión shiny.',
        fr: 'Des prix chromatiques au comptoir de la Salle de jeux : Ditto, Absol, Mawile, Gimmighoul, les deux Nidoran, Cleffa, Plusle et Minun existent aussi en chromatique.',
        zh: '遊戲城櫃台新增異色獎品：Ditto、Absol、Mawile、Gimmighoul、兩隻 Nidoran、Cleffa、Plusle 和 Minun 都有異色版了。',
      },
      {
        pt: 'Já tem Rotom ou Wishiwashi? Achar de novo agora pode trazer o shiny: a TV velha das casas abandonadas e a pesca longe do píer têm uma chance pequena.',
        en: 'Already have Rotom or Wishiwashi? Finding them again can now bring the shiny: the old TV in abandoned cottages and fishing far from the pier have a small chance.',
        es: '¿Ya tienes a Rotom o a Wishiwashi? Encontrarlos de nuevo ahora puede traer el shiny: la tele vieja de las casas abandonadas y la pesca lejos del muelle tienen una pequeña probabilidad.',
        fr: 'Tu as déjà Rotom ou Wishiwashi ? Les retrouver peut maintenant donner le chromatique : la vieille télé des maisons abandonnées et la pêche loin du ponton ont une petite chance.',
        zh: '已經有 Rotom 或 Wishiwashi 了嗎？再次找到牠們時有小機率得到異色：廢棄小屋的舊電視和離碼頭很遠的釣魚都有機會。',
      },
    ],
    changes: [
      {
        title: { pt: 'Shiny em achados repetidos', en: 'Shinies on repeat finds', es: 'Shiny en hallazgos repetidos' },
        notes: [
          {
            pt: 'Quem já tem o Rotom tem 1 chance em 20, a cada vez que a TV velha chia numa run, de soltar um Rotom shiny. Ele chega na caixa de presentes.',
            en: 'If you already own Rotom, each run where the old TV crackles has a 1 in 20 chance of letting out a shiny Rotom. It arrives in the gift box.',
            es: 'Si ya tienes a Rotom, cada partida en que la tele vieja chisporrotea tiene 1 probabilidad entre 20 de soltar un Rotom shiny. Llega a la caja de regalos.',
          },
          {
            pt: 'Quem já tem o Wishiwashi tem 1 chance em 25, a cada pescaria que fisga outro, de ganhar um Wishiwashi shiny. Ele chega na caixa de presentes.',
            en: 'If you already own Wishiwashi, each fishing session that hooks another has a 1 in 25 chance of bringing a shiny Wishiwashi. It arrives in the gift box.',
            es: 'Si ya tienes a Wishiwashi, cada pesca que atrapa otro tiene 1 probabilidad entre 25 de traer un Wishiwashi shiny. Llega a la caja de regalos.',
          },
        ],
      },
      {
        title: { pt: 'Game Corner', en: 'Game Corner', es: 'Casino' },
        notes: [
          {
            pt: 'O caça-níqueis não tem mais limite de giros nem cofre que fecha: cada giro paga o que tirar. Três Poké Balls agora pagam 10 (eram 12) e três Magikarp 7 (eram 9); os prêmios grandes não mudaram.',
            en: 'The slots no longer have a spin limit or a vault that closes: every spin pays what it lands. Three Poké Balls now pay 10 (was 12) and three Magikarp 7 (was 9); the big prizes are the same.',
            es: 'Las tragaperras ya no tienen límite de giros ni una caja que cierra: cada giro paga lo que saque. Tres Poké Balls ahora pagan 10 (eran 12) y tres Magikarp 7 (eran 9); los premios grandes no cambian.',
          },
          {
            pt: 'O Caça ao Koffing não tem mais limite de mesas. Ele paga cheio até 1.500 fichas por dia, metade até 2.250, e depois entra no modo livre: as mesas continuam valendo o nível, só não dão fichas até o dia seguinte.',
            en: 'Koffing Sweep no longer has a board limit. It pays in full up to 1,500 tokens a day and half up to 2,250, then goes into free play: boards still count for your level, they just give no tokens until the next day.',
            es: 'La Caza de Koffing ya no tiene límite de mesas. Paga completo hasta 1.500 fichas al día, la mitad hasta 2.250, y luego pasa al modo libre: las mesas siguen valiendo el nivel, solo que no dan fichas hasta el día siguiente.',
          },
          {
            pt: 'No balcão do Meowth dá para comprar até 5.000 fichas por dia, e tem um pacote novo de 1.000 fichas por ₽20.000.',
            en: 'Meowth’s counter sells up to 5,000 tokens a day, with a new pack of 1,000 tokens for ₽20,000.',
            es: 'En el mostrador de Meowth puedes comprar hasta 5.000 fichas al día, y hay un paquete nuevo de 1.000 fichas por ₽20.000.',
          },
          {
            pt: 'Os prêmios do balcão (as famílias, os shinies e o Soro Sombrio) caem no seu save na hora da troca, como os da Zona Safári e da Escavação, em vez de esperar na caixa de presentes.',
            en: 'The counter’s prizes (the families, the shinies and the Shadow Serum) land on your save the moment you trade, like the Safari Zone’s and the Mine Dig’s, instead of waiting in the gift box.',
            es: 'Los premios del mostrador (las familias, los shinies y el Suero Oscuro) llegan a tu save en el momento del canje, como los de la Zona Safari y la Excavación, en vez de esperar en la caja de regalos.',
          },
        ],
      },
      {
        title: { pt: 'Pokémon Sombrios', en: 'Shadow Pokémon', es: 'Pokémon Oscuros' },
        notes: [
          {
            pt: 'O botão Purificar abre uma janela de confirmação (Cancelar já vem selecionado) que diz qual Pokémon vai ser purificado e que a forma Sombria se perde, a não ser com o Soro Sombrio.',
            en: 'The Purify button opens a confirmation (Cancel comes selected) that names the Pokémon and says its Shadow form is lost, unless you use the Shadow Serum.',
            es: 'El botón Purificar abre una ventana de confirmación (Cancelar viene seleccionado) que dice qué Pokémon se purifica y que la forma Oscura se pierde, salvo con el Suero Oscuro.',
          },
          {
            pt: 'O Soro Sombrio custa 11.000 fichas no balcão de prêmios e pode ser trocado quantas vezes quiser. Na hora da troca, o Pokémon escolhido volta a ser Sombrio com o coração fechado.',
            en: 'The Shadow Serum costs 11,000 tokens at the prize counter and can be traded for as often as you like. As you trade, the chosen Pokémon turns Shadow again, its heart closed.',
            es: 'El Suero Oscuro cuesta 11.000 fichas en el mostrador de premios y se puede canjear las veces que quieras. Al canjearlo, el Pokémon elegido vuelve a ser Oscuro con el corazón cerrado.',
          },
          {
            pt: 'Cada família do balcão tem seu prêmio shiny, de 7.500 fichas (Ditto) a 15.000 (Cleffa). Na hora da troca, a família choca já shiny; se você já tinha a família, ela passa a ser shiny. Quem já trocou a família normal paga só a diferença.',
            en: 'Every counter family has a shiny prize, from 7,500 tokens (Ditto) to 15,000 (Cleffa). As you trade, the family hatches shiny; if you already had the family, it turns shiny. If you already traded for the regular family, you only pay the difference.',
            es: 'Cada familia del mostrador tiene su premio shiny, de 7.500 fichas (Ditto) a 15.000 (Cleffa). Al canjearlo, la familia eclosiona ya shiny; si ya tenías la familia, pasa a ser shiny. Si ya canjeaste la familia normal, pagas solo la diferencia.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones' },
        notes: [
          {
            pt: 'A Carpintaria do Bibarel dizia "Na sua coleção" em todos os troféus dos mini games e das Estampas, mesmo sem tê-los. Agora cada um diz o que falta para ganhar, como "Faça 400 pontos em Pesca no Píer".',
            en: 'Bibarel’s Carpentry said "In your collection" on every mini game and Stamps trophy, even ones you didn’t have. Now each says what earns it, like "Score 400 points in Pier Fishing".',
            es: 'La Carpintería de Bibarel decía "En tu colección" en todos los trofeos de los minijuegos y de las Estampas, aunque no los tuvieras. Ahora cada uno dice qué falta para ganarlo, como "Haz 400 puntos en Pesca en el Muelle".',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-17',
    title: { pt: 'Correções da Temporada 1', en: 'Season 1 fixes', es: 'Correcciones de la Temporada 1', fr: 'Correctifs de la Saison 1', zh: '第 1 賽季修正' },
    highlights: [
      {
        pt: 'As partidas voltam a abrir em navegadores mais antigos (Chrome 109 e anteriores).',
        en: 'Runs open again on older browsers (Chrome 109 and earlier).',
        es: 'Las partidas vuelven a abrir en navegadores más antiguos (Chrome 109 y anteriores).',
        fr: 'Les parties se lancent de nouveau sur les navigateurs plus anciens (Chrome 109 et avant).',
        zh: '舊版瀏覽器（Chrome 109 及更早）又能開始對局了。',
      },
      {
        pt: 'Lendário shiny derrotado agora libera o shiny para jogar quando o lendário é capturado.',
        en: 'A shiny legend you beat now unlocks the playable shiny once the legend is captured.',
        es: 'Un legendario shiny derrotado ahora desbloquea el shiny jugable al capturar al legendario.',
        fr: 'Un légendaire chromatique vaincu débloque désormais le chromatique jouable une fois le légendaire capturé.',
        zh: '擊敗過的異色傳說寶可夢，在捕獲該傳說後就能以異色遊玩。',
      },
      {
        pt: 'Mega Stones e itens de chefe caem sempre onde dá para pegar.',
        en: 'Mega Stones and boss loot always land where you can reach them.',
        es: 'Las Megapiedras y el botín de los jefes siempre caen donde puedes alcanzarlos.',
        fr: 'Les Méga-Gemmes et le butin des boss tombent toujours là où tu peux les ramasser.',
        zh: '超級石和頭目掉落物一定會落在走得到的地方。',
      },
      {
        pt: 'Electro Shot do Duraludon mais forte, ainda mais na chuva.',
        en: 'Duraludon’s Electro Shot hits harder, even more in the rain.',
        es: 'El Electro Shot de Duraludon pega más fuerte, y aún más con lluvia.',
        fr: 'L’Electro Shot de Duraludon frappe plus fort, encore plus sous la pluie.',
        zh: '鋁鋼龍的 Electro Shot 威力提升，下雨時更強。',
      },
      {
        pt: 'No iPhone, uma opção nova em Ajustes → Som deixa seu podcast ou música tocando junto com o jogo.',
        en: 'On iPhone, a new option in Settings → Sound keeps your podcast or music playing alongside the game.',
        es: 'En iPhone, una opción nueva en Ajustes → Sonido deja tu pódcast o música sonando junto con el juego.',
        fr: 'Sur iPhone, une nouvelle option dans Réglages → Son laisse ton podcast ou ta musique jouer en même temps que le jeu.',
        zh: 'iPhone 在「設定 → 音效」新增選項，可以一邊玩一邊聽 Podcast 或音樂。',
      },
    ],
    changes: [
      {
        title: {
          pt: 'Primeira vez? O Rotom te mostra o jogo',
          en: 'First time? Rotom shows you the game',
          es: '¿Primera vez? Rotom te muestra el juego',
          fr: 'Première fois ? Rotom te montre le jeu',
          zh: '第一次玩？Rotom 帶你認識遊戲',
        },
        notes: [
          {
            pt: 'Quem chega pela primeira vez pode ser recebido pelo Rotom, que ensina o básico jogando, em uns 2 minutos: andar, os golpes que saem sozinhos, a experiência, as melhorias, a Poké Ball e um chefe. Dá pra pular a qualquer hora, ou tocar em "Já sei jogar".',
            en: 'New players may be greeted by Rotom, who teaches the basics by playing, in about 2 minutes: moving, the moves that fire on their own, experience, upgrades, the Poké Ball and a boss. Skip it any time, or tap "I know how to play".',
            es: 'Quien llega por primera vez puede ser recibido por Rotom, que enseña lo básico jugando, en unos 2 minutos: moverse, los ataques que salen solos, la experiencia, las mejoras, la Poké Ball y un jefe. Se puede saltar en cualquier momento, o tocar "Ya sé jugar".',
            fr: 'Les nouveaux joueurs peuvent être accueillis par Rotom, qui apprend les bases en jouant, en 2 minutes environ : se déplacer, les attaques qui partent seules, l’expérience, les améliorations, la Poké Ball et un boss. On peut passer à tout moment, ou toucher « Je sais jouer ».',
            zh: '新玩家可能會遇到 Rotom 迎接，花大約 2 分鐘邊玩邊教基本操作：移動、自動施放的招式、經驗值、強化、精靈球和頭目。隨時都能跳過，或點「我會玩了」。',
          },
          {
            pt: 'Depois, você escolhe o primeiro parceiro entre os 27 iniciais de todas as regiões. E em Ajustes > Jogo, "Rever tutorial" mostra tudo de novo, com um passeio pelo lobby.',
            en: 'Then you pick your first partner from the 27 starters of every region. And in Settings > Game, "See the tutorial again" shows it all again, with a tour of the lobby.',
            es: 'Después eliges tu primer compañero entre los 27 iniciales de todas las regiones. Y en Ajustes > Juego, "Ver el tutorial otra vez" lo muestra todo de nuevo, con un paseo por el lobby.',
            fr: 'Ensuite, tu choisis ton premier partenaire parmi les 27 starters de toutes les régions. Et dans Réglages > Jeu, « Revoir le tutoriel » montre tout à nouveau, avec une visite du lobby.',
            zh: '接著從各地區的 27 隻御三家中選出第一位夥伴。在設定 > 遊戲裡的「重看教學」可以再看一次，還會帶你逛一圈大廳。',
          },
        ],
      },
      {
        title: { pt: 'Doações com Apple Pay e Google Pay no Brasil', en: 'Apple Pay and Google Pay for donations in Brazil', es: 'Donaciones con Apple Pay y Google Pay en Brasil' },
        notes: [
          {
            pt: 'Na página Apoie, a doação em reais (AbacatePay) agora aceita Apple Pay e Google Pay, além de Pix e cartão.',
            en: 'On the Support page, donations in reais (AbacatePay) now take Apple Pay and Google Pay, besides Pix and card.',
            es: 'En la página Apoya, las donaciones en reales (AbacatePay) ahora aceptan Apple Pay y Google Pay, además de Pix y tarjeta.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
        notes: [
          {
            pt: 'Partidas não começavam no Chrome 109 e anteriores (Windows 7 e 8, Chromebooks antigos) desde a Temporada 1. Corrigido.',
            en: 'Runs wouldn’t start on Chrome 109 and earlier (Windows 7 and 8, older Chromebooks) since Season 1. Fixed.',
            es: 'Las partidas no empezaban en Chrome 109 y anteriores (Windows 7 y 8, Chromebooks antiguos) desde la Temporada 1. Corregido.',
          },
          {
            pt: 'Quem estava preso no "Carregando…" na primeira visita (sobretudo na China e em Hong Kong) agora entra no jogo.',
            en: 'Players stuck on “Loading…” on their first visit (mostly in mainland China and Hong Kong) now get into the game.',
            es: 'Quien se quedaba en "Cargando…" en su primera visita (sobre todo en China y Hong Kong) ahora entra al juego.',
          },
          {
            pt: 'Anéis do Hoopa: derrotar um ajudante do chefe não pula mais para o próximo anel.',
            en: 'Hoopa’s Rings: beating a boss’s helper no longer skips to the next ring.',
            es: 'Anillos de Hoopa: derrotar a un ayudante del jefe ya no salta al siguiente anillo.',
          },
          {
            pt: 'O estilhaço do cristal Tera não dá mais erro no co-op, e um cristal sem facetas não quebra mais a transformação.',
            en: 'The Tera crystal’s shatter no longer errors in co-op, and a crystal with no facets no longer breaks the transformation.',
            es: 'El estallido del cristal Tera ya no da error en el cooperativo, y un cristal sin facetas ya no rompe la transformación.',
          },
          {
            pt: 'Em navegadores de apps no Android, o grito de um Pokémon não fecha mais o jogo.',
            en: 'In Android in-app browsers, a Pokémon’s cry no longer crashes the game.',
            es: 'En los navegadores de apps de Android, el grito de un Pokémon ya no cierra el juego.',
          },
          {
            pt: 'Mega Stones e itens de chefe que caíam no buraco da arena de Lugia ou no lago de lava do Groudon agora caem no chão mais próximo.',
            en: 'Mega Stones and boss loot that fell into Lugia’s whirlpool or Groudon’s lava lake now land on the nearest ground.',
            es: 'Las Megapiedras y el botín de jefe que caían en el remolino de Lugia o en el lago de lava de Groudon ahora caen en el suelo más cercano.',
          },
          {
            pt: 'Um lendário shiny derrotado antes da captura agora libera o shiny jogável. Saves nessa situação recebem o shiny ao abrir o jogo.',
            en: 'A shiny legend beaten before the capture now unlocks the playable shiny. Saves in that state get it when the game opens.',
            es: 'Un legendario shiny derrotado antes de la captura ahora desbloquea el shiny jugable. Las partidas guardadas en esa situación lo reciben al abrir el juego.',
          },
          {
            pt: 'Pegar um X Attack ou X Speed durante um bônus longo de altar não encurta mais o bônus.',
            en: 'Picking up an X Attack or X Speed during a long altar buff no longer shortens the buff.',
            es: 'Recoger un X Attack o X Speed durante un bonus largo de altar ya no acorta el bonus.',
          },
          {
            pt: 'No iPhone em pé, o botão Começar não cobre mais a Mochila antes da partida.',
            en: 'On iPhone in portrait, the Start button no longer covers the Bag before a run.',
            es: 'En iPhone en vertical, el botón Empezar ya no tapa la Mochila antes de la partida.',
          },
          {
            pt: 'O Livro de Estampas aberto pelo Cartão de Treinador volta a fechar no Voltar.',
            en: 'The Stamp Book opened from the Trainer Card closes with Back again.',
            es: 'El Libro de Estampas abierto desde la Tarjeta de Entrenador vuelve a cerrarse con Volver.',
          },
          {
            pt: 'No co-op, subir de nível com tudo no máximo não pisca mais a tela.',
            en: 'In co-op, leveling up with everything maxed no longer flashes the screen.',
            es: 'En el cooperativo, subir de nivel con todo al máximo ya no hace parpadear la pantalla.',
          },
          {
            pt: 'A sombra do coqueiro no píer do Poké Realm agora fica embaixo dele.',
            en: 'The palm tree’s shadow on the Poké Realm pier now sits under it.',
            es: 'La sombra de la palmera del muelle del Poké Realm ahora queda debajo de ella.',
          },
        ],
      },
      {
        title: { pt: 'Ajustes', en: 'Tweaks', es: 'Ajustes', fr: 'Ajustements', zh: '調整' },
        notes: [
          {
            pt: 'Electro Shot (Duraludon): dano 16 → 28, recarga 2,6 → 2,2 s, raio maior e bônus de chuva ×1,2 → ×1,5.',
            en: 'Electro Shot (Duraludon): damage 16 → 28, cooldown 2.6 → 2.2 s, a bigger beam and the rain bonus ×1.2 → ×1.5.',
            es: 'Electro Shot (Duraludon): daño 16 → 28, recarga 2,6 → 2,2 s, rayo más grande y bonus de lluvia ×1,2 → ×1,5.',
          },
          {
            pt: 'iPhone: "Tocar com outros apps" em Ajustes → Som deixa podcasts e música de outros apps tocando com o jogo (com o celular no silencioso, o jogo fica mudo).',
            en: 'iPhone: “Play with other apps” in Settings → Sound keeps other apps’ podcasts and music playing with the game (on silent, the game goes quiet).',
            es: 'iPhone: "Sonar con otras apps" en Ajustes → Sonido deja pódcasts y música de otras apps sonando con el juego (en silencio, el juego queda mudo).',
          },
          {
            pt: 'Textos mais claros: a chance dos míticos no final das 15:00, o que acontece com um shiny selvagem derrotado e o que o Esquecer faz.',
            en: 'Clearer texts: the mythicals’ chance at the 15:00 finale, what happens to a wild shiny you beat, and what Forget does.',
            es: 'Textos más claros: la probabilidad de los míticos en el final de las 15:00, qué pasa con un shiny salvaje derrotado y qué hace Olvidar.',
          },
          {
            pt: 'O Ponyta de Galar agora fica junto das outras formas de Galar: aparece na seção de Galar da escolha de parceiro e choca do Ovo de Viagem na semana de Galar (não mais do Ovo Raro). Quem já tem continua com ele.',
            en: 'Galarian Ponyta now sits with the other Galarian forms: it shows in the partner select’s Galar section and hatches from the Travel Egg in Galar’s week (no longer from the Rare Egg). If you have it, you keep it.',
            es: 'El Ponyta de Galar ahora está junto a las otras formas de Galar: aparece en la sección de Galar de la elección de compañero y sale del Huevo de Viaje en la semana de Galar (ya no del Huevo Raro). Si ya lo tienes, lo conservas.',
          },
          {
            pt: 'O ranking do Desafio do dia de 17/11 misturou Stufful e Starly: o Pokémon do dia mudou no meio do dia. Os próximos dias não mudam mais. Desculpa!',
            en: 'The Daily Challenge board of 11/17 mixed Stufful and Starly: the day’s Pokémon changed mid-day. The next days won’t change anymore. Sorry!',
            es: 'El ranking del Desafío del día del 17/11 mezcló Stufful y Starly: el Pokémon del día cambió a mitad del día. Los próximos días ya no cambian. ¡Perdón!',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-16',
    title: { pt: 'Temporada 1: Terastal, Pokédex Nacional e lendas novas', en: 'Season 1: Terastal, the National Pokédex and new legends', es: 'Temporada 1: Teracristal, la Pokédex Nacional y leyendas nuevas', fr: 'Saison 1 : Téracristal, le Pokédex National et de nouvelles légendes', zh: '第 1 賽季：太晶化、全國圖鑑和新的傳說' },
    highlights: [
      {
        pt: 'A Pokédex Nacional chegou: 745 espécies na horda e 104 famílias novas, cada uma com a sua mecânica.',
        en: 'The National Pokédex is here: 745 species in the horde and 104 new families, each with a mechanic of its own.',
        es: 'Llegó la Pokédex Nacional: 745 especies en la horda y 104 familias nuevas, cada una con su mecánica.',
        fr: 'Le Pokédex National est là : 745 espèces dans la horde et 104 nouvelles familles, chacune avec sa mécanique.',
        zh: '全國圖鑑登場：745 種寶可夢加入怪潮，還有 104 個新的可玩家族，各有獨特機制。',
      },
      {
        pt: 'Lendas novas: Palkia, 10 Ultracriaturas, o trio dos lagos, as Forças da Natureza, Regieleki e Regidrago, Diancie, Zeraora, Ogerpon e Manaphy. São 62 no Modo Lendário.',
        en: 'New legends: Palkia, 10 Ultra Beasts, the lake trio, the Forces of Nature, Regieleki and Regidrago, Diancie, Zeraora, Ogerpon and Manaphy. That’s 62 in Legend mode.',
        es: 'Leyendas nuevas: Palkia, 10 Ultraentes, el trío del lago, las Fuerzas de la Naturaleza, Regieleki y Regidrago, Diancie, Zeraora, Ogerpon y Manaphy. Son 62 en el Modo Legendario.',
        fr: 'De nouvelles légendes : Palkia, 10 Ultra-Chimères, le trio des lacs, les Forces de la Nature, Regieleki et Regidrago, Diancie, Zeraora, Ogerpon et Manaphy. Ça fait 62 en mode Légendaire.',
        zh: '新的傳說：帕路奇亞、10 隻究極異獸、湖之三神、自然之力、雷吉艾勒奇和雷吉鐸拉戈、蒂安希、捷拉奧拉、厄鬼椪和瑪納霏。傳說模式共有 62 隻。',
      },
      {
        pt: '23 Megas novas, de Mega Heracross a Mega Clefable: agora são 66 Megas em 59 linhagens.',
        en: '23 new Megas, from Mega Heracross to Mega Clefable: 66 Megas across 59 lines now.',
        es: '23 Megas nuevas, de Mega Heracross a Mega Clefable: ahora son 66 Megas en 59 líneas.',
        fr: '23 nouvelles Méga-Évolutions, de Méga-Heracross à Méga-Clefable : 66 Mégas sur 59 lignées.',
        zh: '23 種新的超級進化，從超級赫拉克羅斯到超級皮可西：現在共有 59 條進化線、66 種超級進化。',
      },
      {
        pt: 'Terastal: junte Fragmentos Tera dos chefes, encha o Orbe Tera e vire cristal com uma das 19 coroas. Raide Tera em toda partida, Raide do dia e Terapagos.',
        en: 'Terastal: collect Tera Shards from bosses, fill the Tera Orb and turn to crystal under one of 19 crowns. A Tera Raid every run, the Raid of the Day and Terapagos.',
        es: 'Teracristal: junta Teralitos de los jefes, llena el Orbe Tera y vuélvete cristal con una de las 19 coronas. Teraincursión en cada partida, Incursión del día y Terapagos.',
        fr: 'Téracristal : récupère des Téra-Éclats sur les boss, remplis l’Orbe Téracristal et deviens cristal sous l’une des 19 couronnes. Raid dans chaque partie, Raid du jour et Terapagos.',
        zh: '太晶化：從頭目身上收集太晶碎塊，集滿太晶珠，戴上 19 種皇冠之一化為結晶。每局都有太晶團體戰，還有每日團體戰和太樂巴戈斯。',
      },
      {
        pt: 'No Poké Realm: o Game Corner da Equipe Rocket e famílias só do Safári, como o Vivillon com as asas da sua região.',
        en: 'In the Poké Realm: Team Rocket’s Game Corner and Safari-only families, like Vivillon wearing your region’s wings.',
        es: 'En el Poké Realm: el Casino del Team Rocket y familias solo del Safari, como Vivillon con las alas de tu región.',
        fr: 'Dans le Poké Realm : la Salle de jeux de la Team Rocket et des familles propres au Safari, comme Prismillon aux ailes de ta région.',
        zh: 'Poké Realm 裡：火箭隊的遊戲城，還有狩獵地帶限定的家族，像翅膀是你所在地區花紋的彩粉蝶。',
      },
      {
        pt: 'Rádio no lobby: escolha a música e monte a sua fila. E trilha nova no lobby, no Poké Realm, na Zona Safári, nas Tera Raids e no Dojo.',
        en: 'A Radio in the lobby: pick the music and build your queue. Plus new music in the lobby, the Poké Realm, the Safari Zone, Tera Raids and the Dojo.',
        es: 'Radio en el lobby: elige la música y arma tu cola. Y música nueva en el lobby, el Poké Realm, la Zona Safari, las Teraincursiones y el Dojo.',
        fr: 'Une Radio dans le lobby : choisis la musique et compose ta file. Et de nouvelles musiques dans le lobby, le Poké Realm, le Parc Safari, les Raids Téracristal et le Dojo.',
        zh: '大廳新增收音機：自己選音樂、排播放佇列。大廳、Poké Realm、狩獵地帶、太晶團體戰和道場也都有了新音樂。',
      },
    ],
    changes: [
      {
        title: {
          pt: 'Escolha do parceiro feita para o celular',
          en: 'A partner select made for phones',
          es: 'Elección de compañero hecha para el celular',
          fr: 'Le choix du partenaire pensé pour le téléphone',
          zh: '為手機重新設計的夥伴選擇',
        },
        notes: [
          {
            pt: 'No celular em pé, o painel do Pokémon ficou compacto e a lista ganhou o resto da tela; deitado, a lista ocupa toda a altura e a dificuldade e o Começar ficam ao lado, à mão. As abas mostram a contagem embaixo do nome, e nada mais sai da tela.',
            en: 'With the phone upright, the Pokémon panel is compact and the list gets the rest of the screen; on its side, the list takes the whole height with the difficulty and Start beside it, in thumb reach. The tabs show their count under the name, and nothing runs off the screen anymore.',
            es: 'Con el celular en vertical, el panel del Pokémon es compacto y la lista se lleva el resto de la pantalla; en horizontal, la lista ocupa toda la altura y la dificultad y Empezar quedan al lado, a mano. Las pestañas muestran la cuenta bajo el nombre, y ya nada se sale de la pantalla.',
            fr: 'Téléphone en portrait, le panneau du Pokémon est compact et la liste prend le reste de l’écran ; en paysage, la liste occupe toute la hauteur, la difficulté et Commencer à côté, sous le pouce. Les onglets affichent leur compte sous le nom, et plus rien ne sort de l’écran.',
            zh: '手機直拿時，寶可夢面板變得精簡，清單佔滿其餘畫面；橫拿時，清單佔滿整個高度，難度和開始按鈕就在旁邊，伸手可及。分頁的數量改顯示在名稱下方，不再有內容超出畫面。',
          },
          {
            pt: 'Na aba Lendários, o banner dos Anéis de Hoopa agora rola junto com a lista: dá para deslizar até qualquer lendário no celular.',
            en: 'In the Legendaries tab, the Hoopa’s Rings banner now scrolls with the list: you can swipe down to any legend on a phone.',
            es: 'En la pestaña Legendarios, el cartel de los Aros de Hoopa ahora se desplaza con la lista: puedes deslizar hasta cualquier legendario en el celular.',
            fr: 'Dans l’onglet Légendaires, la bannière des Anneaux de Hoopa défile maintenant avec la liste : on peut glisser jusqu’à n’importe quelle légende sur téléphone.',
            zh: '在傳說分頁中，Hoopa 的圓環橫幅現在會隨清單一起捲動：在手機上可以滑到任何一隻傳說寶可夢。',
          },
          {
            pt: 'Os lendários bloqueados explicam melhor como conseguir: cada Espada da Justiça diz em que biomas espera e qual é o teste, o Cosmog diz onde fica a Pesquisa estelar e quantas partidas faltam, e o Meltan diz que a Mystery Box sai em no máximo 12 paredes.',
            en: 'Locked legends now explain better how to get them: each Sword of Justice names the biomes it waits in and its test, Cosmog says where the Star research is and how many runs it takes, and Meltan says the Mystery Box turns up within 12 walls.',
            es: 'Los legendarios bloqueados explican mejor cómo conseguirlos: cada Espada de la Justicia dice en qué biomas espera y cuál es su prueba, Cosmog dice dónde está la Investigación estelar y cuántas partidas hacen falta, y Meltan dice que la Mystery Box sale en 12 paredes como máximo.',
            fr: 'Les légendes verrouillées expliquent mieux comment les obtenir : chaque Épée de la Justice indique ses biomes et son épreuve, Cosmog indique où est la Recherche stellaire et combien de parties il faut, et Meltan que la Mystery Box sort en 12 murs au plus.',
            zh: '未解鎖的傳說寶可夢會更清楚地說明取得方式：每把正義之劍會寫出牠等待的地區和考驗內容，Cosmog 會說明星空研究在哪裡、需要幾場遊戲，Meltan 則說明最多 12 面岩壁內一定能挖到 Mystery Box。',
          },
          {
            pt: 'Os dois estilos do Urshifu: na Torre do Dojo, quem já subiu uma torre agora pode subir a outra, e o cartão da torre troca entre o Estilo Golpe Único e o Estilo Golpe Fluido quando você quiser.',
            en: 'Both of Urshifu’s styles: at the Dojo Tower, whoever climbed one tower can now climb the other, and the tower’s card switches between the Single Strike and Rapid Strike Styles whenever you like.',
            es: 'Los dos estilos de Urshifu: en la Torre del Dojo, quien ya subió una torre ahora puede subir la otra, y la tarjeta de la torre cambia entre el Estilo Brusco y el Estilo Fluido cuando quieras.',
            fr: 'Les deux styles d’Urshifu : à la Tour du Dojo, qui a gravi une tour peut maintenant gravir l’autre, et la carte de la tour passe du Style Poing Final au Style Mille Poings quand vous voulez.',
            zh: 'Urshifu 的兩種流派：在道館之塔，爬過一座塔的人現在可以爬另一座，並隨時在塔的卡片上切換一擊流和連擊流。',
          },
        ],
      },
      {
        title: { pt: 'Temporada 1 e o Hall da Fama da Era 1', en: 'Season 1 and the Era 1 Hall of Fame', es: 'Temporada 1 y el Salón de la Fama de la Era 1', fr: 'Saison 1 et le Panthéon de l’Ère 1', zh: '第 1 賽季與第 1 紀元名人堂' },
        notes: [
          {
            pt: 'Os rankings de partidas ganham temporadas: a aba principal passa a ser Temporada, que abre zerada em 16 de novembro. Nada é apagado: os recordes de antes ficam para sempre na Era 1, um Hall da Fama com pódio próprio.',
            en: 'The run rankings get seasons: the main tab is now Season, which opens fresh on November 16. Nothing is erased: the records from before stay forever in Era 1, a Hall of Fame with its own podium.',
            es: 'Los rankings de partidas tienen temporadas: la pestaña principal pasa a ser Temporada, que abre desde cero el 16 de noviembre. No se borra nada: los récords de antes quedan para siempre en la Era 1, un Salón de la Fama con su propio podio.',
          },
          {
            pt: 'O topo da Era 1 ganha recompensa: o nº 1 de cada ranking leva o título Campeão(ã) da Era 1, a moldura Coroa e o céu Trono, e os seguintes do topo levam o título Lenda da Era 1 e a moldura Era 1. Os presentes chegam sozinhos depois da virada.',
            en: 'Era 1’s top players are rewarded: each ranking’s #1 gets the Era 1 Champion title, the Crown frame and the Throne sky, and the next ones at the top get the Era 1 Legend title and the Era 1 frame. The gifts arrive on their own after the turnover.',
            es: 'Lo más alto de la Era 1 tiene recompensa: el n.º 1 de cada ranking recibe el título Campeón(a) de la Era 1, el marco Corona y el cielo Trono, y los siguientes en lo alto reciben el título Leyenda de la Era 1 y el marco Era 1. Los regalos llegan solos después del cambio.',
          },
          {
            pt: 'O modo sem fim aperta depois dos 30 minutos: a horda cresce cada vez mais rápido, e as melhores builds agora caem entre 45 e 60 minutos, em vez de durar horas.',
            en: 'Endless mode tightens after 30 minutes: the horde grows faster and faster, and the best builds now fall between 45 and 60 minutes instead of lasting hours.',
            es: 'El modo sin fin aprieta después de los 30 minutos: la horda crece cada vez más rápido, y las mejores builds ahora caen entre los 45 y los 60 minutos, en vez de durar horas.',
          },
          {
            pt: 'Ajustes nas builds invencíveis: Magic Guard só reduz pela metade o dano de explosões e poças, Bulletproof protege 40%, reduções de recarga rendem menos depois de 30% e o Iron Head protege menos tempo.',
            en: 'Tweaks to the unbeatable builds: Magic Guard only halves damage from blasts and pools, Bulletproof blocks 40%, cooldown cuts pay less past 30% and Iron Head guards for less time.',
            es: 'Ajustes a las builds invencibles: Magic Guard solo reduce a la mitad el daño de explosiones y charcos, Bulletproof protege un 40 %, las reducciones de recarga rinden menos pasado el 30 % y Iron Head protege menos tiempo.',
          },
        ],
      },
      {
        title: { pt: 'Terastal e Raides Tera', en: 'Terastal and Tera Raids', es: 'Teracristal y Teraincursiones', fr: 'Téracristal et Raids Téracristal', zh: '太晶化與太晶團體戰' },
        notes: [
          {
            pt: 'Todo chefe deixa dois Fragmentos Tera: o tipo dele e um dos tipos do seu Pokémon. Ande até o que você quer para escolher o seu tipo Tera.',
            en: 'Every boss leaves two Tera Shards: its type and one of your Pokémon’s types. Walk to the one you want to pick your Tera type.',
            es: 'Cada jefe deja dos Teralitos: su tipo y uno de los tipos de tu Pokémon. Camina hasta el que quieras para elegir tu teratipo.',
          },
          {
            pt: 'O Orbe Tera enche com nocautes e com o tempo. Cheio, aperte TERA (R): o seu Pokémon vira cristal com uma coroa do tipo por 20 segundos, e os golpes daquele tipo batem mais forte. O tipo Astral dá um golpe triplo no primeiro acerto de cada tipo.',
            en: 'The Tera Orb fills with KOs and with time. Once full, press TERA (R): your Pokémon turns to crystal under its type’s crown for 20 seconds, and moves of that type hit harder. Stellar triples the first hit of each move type.',
            es: 'El Orbe Tera se llena con derrotas y con el tiempo. Lleno, pulsa TERA (R): tu Pokémon se vuelve cristal con una corona del tipo durante 20 segundos, y los movimientos de ese tipo pegan más fuerte. El tipo Astral triplica el primer golpe de cada tipo.',
          },
          {
            pt: 'São 19 coroas de cristal, uma por tipo mais a Astral, cada uma com o seu formato, assentadas na cabeça do Pokémon (as cabeças pequenas usam uma versão menor). A transformação tem cristal crescendo, estilhaço em câmera lenta e uma faixa de tela inteira.',
            en: 'There are 19 crystal crowns, one per type plus Stellar, each with its own shape, sitting on the Pokémon’s head (small heads wear a smaller cut). The transformation has the crystal growing, a slow-motion shatter and a full-screen banner.',
            es: 'Son 19 coronas de cristal, una por tipo más la Astral, cada una con su forma, puestas en la cabeza del Pokémon (las cabezas pequeñas llevan una versión más chica). La transformación tiene cristal creciendo, un estallido en cámara lenta y una franja de pantalla completa.',
          },
          {
            pt: 'Raides Tera: um Covil Tera abre no mapa no meio de cada partida, solo ou co-op. Lá dentro, um chefe gigante de cristal com escudo Tera: quebre o escudo com a fraqueza dele ou com o seu tipo Tera. Mais tarde abre a Raide do dia, igual para todos, e no fim de semana é o Terapagos Astral 7★.',
            en: 'Tera Raids: a Tera Den opens on the map halfway through every run, solo or co-op. Inside, a giant crystal boss with a Tera shield: break it with its weakness or your Tera type. Later the Raid of the Day opens, the same for everyone, and on weekends it’s a 7★ Stellar Terapagos.',
            es: 'Teraincursiones: una Guarida Tera se abre en el mapa a mitad de cada partida, solo o en co-op. Dentro, un jefe gigante de cristal con escudo Tera: rómpelo con su debilidad o con tu teratipo. Más tarde se abre la Incursión del día, igual para todos, y el fin de semana es Terapagos Astral 7★.',
          },
          {
            pt: 'Vença a Raide Astral 7★ para capturar o Terapagos e jogar com ele no Modo Lendário: desperta na Forma Terastal e depois na Forma Astral, com o golpe Tera Starstorm.',
            en: 'Beat the 7★ Stellar Raid to capture Terapagos and play it in Legend mode: it awakens into its Terastal Form and then its Stellar Form, with Tera Starstorm.',
            es: 'Gana la Incursión Astral 7★ para capturar a Terapagos y jugar con él en el Modo Legendario: despierta en su Forma Teracristal y luego en la Forma Astral, con Astrogénesis.',
          },
        ],
      },
      {
        title: { pt: 'A Pokédex Nacional', en: 'The National Pokédex', es: 'La Pokédex Nacional', fr: 'Le Pokédex National', zh: '全國圖鑑' },
        notes: [
          {
            pt: 'A horda passa de 415 para 745 espécies: quase todo Pokémon que existe aparece no mundo. Os raros continuam raros, e cada bioma puxa os seus tipos.',
            en: 'The horde grows from 415 to 745 species: almost every Pokémon there is shows up in the world. Rare ones stay rare, and each biome pulls in its own types.',
            es: 'La horda pasa de 415 a 745 especies: casi todos los Pokémon que existen aparecen en el mundo. Los raros siguen siendo raros, y cada bioma atrae sus tipos.',
          },
          {
            pt: 'A Pokédex do jogo agora é a Nacional, por região, de Kanto a Paldea: 909 dos 1.025 Pokémon estão no jogo, mais 43 formas (42 regionais e a Eternal Floette). Complete uma região para ganhar o título de Pesquisador(a) dela, e as nove para a moldura Pokédex Nacional.',
            en: 'The in-game Pokédex is now the National one, region by region, from Kanto to Paldea: 909 of the 1,025 Pokémon are in the game, plus 43 forms (42 regional ones and Eternal Floette). Complete a region to earn its Researcher title, and all nine for the National Pokédex frame.',
            es: 'La Pokédex del juego ahora es la Nacional, por región, de Kanto a Paldea: 909 de los 1.025 Pokémon están en el juego, más 43 formas (42 regionales y Eternal Floette). Completa una región para ganar su título de Investigador(a), y las nueve para el marco Pokédex Nacional.',
          },
          {
            pt: 'Os Pokémon que os artistas do SpriteCollab ainda estão desenhando aparecem na Pokédex com um agradecimento e um link para ajudar a desenhar.',
            en: 'The Pokémon SpriteCollab’s artists are still drawing show in the Pokédex with a thank-you and a link to help draw them.',
            es: 'Los Pokémon que los artistas de SpriteCollab todavía están dibujando aparecen en la Pokédex con un agradecimiento y un enlace para ayudar a dibujarlos.',
          },
          {
            pt: 'No site, a Pokédex ganhou uma página por região.',
            en: 'On the website, the Pokédex now has a page per region.',
            es: 'En el sitio, la Pokédex ahora tiene una página por región.',
          },
        ],
      },
      {
        title: { pt: '104 famílias novas', en: '104 new families', es: '104 familias nuevas', fr: '104 nouvelles familles', zh: '104 個新家族' },
        notes: [
          {
            pt: 'Agora são 194 famílias jogáveis: os 27 iniciais e 167 que saem de ovos, da Zona Safári, da Escavação, de encontros no mapa e de prêmios. Cada família nova tem golpe assinatura com caminhos no Nv 4 e 7, três habilidades e uma mecânica própria.',
            en: 'There are now 194 playable families: the 27 starters and 167 from eggs, the Safari Zone, the Mine Dig, encounters on the map and prizes. Each new family has a signature move with paths at Lv 4 and 7, three abilities and a mechanic of its own.',
            es: 'Ahora son 194 familias jugables: los 27 iniciales y 167 que salen de huevos, de la Zona Safari, de la Excavación, de encuentros en el mapa y de premios. Cada familia nueva tiene movimiento firma con caminos en el Nv 4 y 7, tres habilidades y una mecánica propia.',
          },
          {
            pt: 'Dos ovos: Snom, Joltik, Salandit, Hatenna, Darumaka, Wimpod, Applin (com Dipplin, Flapple e Appletun), Finizen, Pawniard, Frigibax, Ponyta e Ponyta de Galar. Do novo Ovo Fóssil (o Old Amber): Aerodactyl, com Mega.',
            en: 'From eggs: Snom, Joltik, Salandit, Hatenna, Darumaka, Wimpod, Applin (with Dipplin, Flapple and Appletun), Finizen, Pawniard, Frigibax, Ponyta and Galarian Ponyta. From the new Fossil Egg (Old Amber): Aerodactyl, with a Mega.',
            es: 'De los huevos: Snom, Joltik, Salandit, Hatenna, Darumaka, Wimpod, Applin (con Dipplin, Flapple y Appletun), Finizen, Pawniard, Frigibax, Ponyta y Ponyta de Galar. Del nuevo Huevo Fósil (el Old Amber): Aerodactyl, con Mega.',
          },
          {
            pt: 'Achados de outro jeito: Rotom na TV velha das casas abandonadas, Castform no tempo fechado, Wishiwashi na pesca do Realm, Mimikyu, Morpeko e Tandemaus na Zona Safári, e Mankey (até Annihilape), Goomy e Tatsugiri pela nova aba Pesquisa das Missões.',
            en: 'Found other ways: Rotom in the old TV of abandoned houses, Castform in bad weather, Wishiwashi in the Realm’s fishing, Mimikyu, Morpeko and Tandemaus in the Safari Zone, and Mankey (up to Annihilape), Goomy and Tatsugiri through the new Research tab in Missions.',
            es: 'Encontrados de otra forma: Rotom en la tele vieja de las casas abandonadas, Castform con mal tiempo, Wishiwashi en la pesca del Realm, Mimikyu, Morpeko y Tandemaus en la Zona Safari, y Mankey (hasta Annihilape), Goomy y Tatsugiri en la nueva pestaña Investigación de las Misiones.',
          },
          {
            pt: 'Mais 30 com mecânicas que mudam o jogo: Jangmo-o paga HP pelo Clangorous Soul, Axew acumula Dragon Dance até a Guillotine, Onix arrasta um corpo de pedra que se enrola, Happiny bota Ovos da Sorte que curam até os colegas, Sandile mergulha na areia, Stufful abraça e arremessa inimigos, Ninjask deixa um Shedinja para trás, Lapras leva o time pela água, Sableye come gemas de EXP, Spiritomb junta 108 espíritos e Polteageist serve chá.',
            en: '30 more with mechanics that change the game: Jangmo-o pays HP for Clangorous Soul, Axew stacks Dragon Dance into Guillotine, Onix drags a stone body that coils up, Happiny lays Lucky Eggs that heal teammates too, Sandile dives into the sand, Stufful hugs and throws foes, Ninjask leaves a Shedinja behind, Lapras ferries the team over water, Sableye eats EXP gems, Spiritomb gathers 108 spirits and Polteageist serves tea.',
            es: '30 más con mecánicas que cambian el juego: Jangmo-o paga PS por el Clangorous Soul, Axew acumula Dragon Dance hasta la Guillotine, Onix arrastra un cuerpo de piedra que se enrosca, Happiny pone Huevos Suerte que curan hasta a los compañeros, Sandile se sumerge en la arena, Stufful abraza y lanza enemigos, Ninjask deja un Shedinja atrás, Lapras lleva al equipo por el agua, Sableye come gemas de EXP, Spiritomb junta 108 espíritus y Polteageist sirve té.',
          },
          {
            pt: 'E também: Clauncher, Fletchling, Golett, Nacli, Inkay (que evolui de cabeça para baixo), Skorupi, Snover, Tynamo, Dewpider, Duraludon, Bounsweet, Sneasel, Heracross, Croagunk, Sinistea, Impidimp, Pawmi, Rookidee, Elekid e Magby.',
            en: 'Also: Clauncher, Fletchling, Golett, Nacli, Inkay (which evolves upside down), Skorupi, Snover, Tynamo, Dewpider, Duraludon, Bounsweet, Sneasel, Heracross, Croagunk, Sinistea, Impidimp, Pawmi, Rookidee, Elekid and Magby.',
            es: 'Y también: Clauncher, Fletchling, Golett, Nacli, Inkay (que evoluciona boca abajo), Skorupi, Snover, Tynamo, Dewpider, Duraludon, Bounsweet, Sneasel, Heracross, Croagunk, Sinistea, Impidimp, Pawmi, Rookidee, Elekid y Magby.',
          },
          {
            pt: 'Só na Zona Safári, cada uma no seu habitat: Kangaskhan, Pinsir, Skarmory, Drilbur, Drampa, Meditite, Numel, Buneary, Flabébé e Skrelp, todas com Mega, e Phione, na Baía Gelada, para quem já tem o Manaphy.',
            en: 'Only in the Safari Zone, each in its habitat: Kangaskhan, Pinsir, Skarmory, Drilbur, Drampa, Meditite, Numel, Buneary, Flabébé and Skrelp, all with Megas, and Phione, in the Frozen Cove, once Manaphy is yours.',
            es: 'Solo en la Zona Safari, cada una en su hábitat: Kangaskhan, Pinsir, Skarmory, Drilbur, Drampa, Meditite, Numel, Buneary, Flabébé y Skrelp, todas con Mega, y Phione, en la Bahía Helada, para quien ya tiene a Manaphy.',
          },
          {
            pt: 'Famílias com um gancho só delas, também do Safári: o Vivillon usa as asas da região onde você está e solta pós que envenenam, paralisam ou fazem dormir; o Minior perde a casca abaixo da metade do HP e mostra o Núcleo, mais rápido e mais forte; e o Tyrogue evolui pela sua build: mais Ataque vira Hitmonlee, mais Defesa vira Hitmonchan, empate vira Hitmontop.',
            en: 'Families with a hook of their own, from the Safari too: Vivillon wears the wings of the region you’re in and scatters powders that poison, paralyze or put foes to sleep; Minior drops its shell under half HP and shows its Core, faster and stronger; and Tyrogue evolves by your build: more Attack makes Hitmonlee, more Defense makes Hitmonchan, a tie makes Hitmontop.',
            es: 'Familias con un gancho propio, también del Safari: Vivillon lleva las alas de la región donde estás y suelta polvos que envenenan, paralizan o duermen; Minior pierde la coraza bajo la mitad de los PS y muestra su Núcleo, más rápido y más fuerte; y Tyrogue evoluciona según tu build: más Ataque da Hitmonlee, más Defensa da Hitmonchan, empate da Hitmontop.',
          },
          {
            pt: 'Prêmios novos do balcão do Game Corner: Nidoran♀, Nidoran♂, Cleffa (com Mega Clefable), Plusle e Minun, e cada um também como Sombrio. No co-op, um Plusle e um Minun no mesmo time se ligam numa corrente que fere a horda.',
            en: 'New prizes at the Game Corner counter: Nidoran♀, Nidoran♂, Cleffa (with Mega Clefable), Plusle and Minun, and each as a Shadow too. In co-op, a Plusle and a Minun on the same team link up in a current that hurts the horde.',
            es: 'Premios nuevos en el mostrador del Casino: Nidoran♀, Nidoran♂, Cleffa (con Mega Clefable), Plusle y Minun, y cada uno también como Oscuro. En co-op, un Plusle y un Minun en el mismo equipo se enlazan con una corriente que hiere a la horda.',
          },
        ],
      },
      {
        title: { pt: 'Megas novas', en: 'New Megas', es: 'Megas nuevas', fr: 'Nouvelles Méga-Évolutions', zh: '新的超級進化' },
        notes: [
          {
            pt: 'Em linhas que já existiam: Mega Steelix, Mega Eelektross, Mega Sableye, Mega Absol e Mega Absol Z, Mega Mawile, Mega Heracross, Mega Abomasnow, Mega Froslass, Mega Scrafty, Mega Chandelure, Mega Golurk, Mega Malamar, Mega Golisopod, Mega Baxcalibur e Mega Tatsugiri.',
            en: 'On lines already in the game: Mega Steelix, Mega Eelektross, Mega Sableye, Mega Absol and Mega Absol Z, Mega Mawile, Mega Heracross, Mega Abomasnow, Mega Froslass, Mega Scrafty, Mega Chandelure, Mega Golurk, Mega Malamar, Mega Golisopod, Mega Baxcalibur and Mega Tatsugiri.',
            es: 'En líneas que ya estaban: Mega Steelix, Mega Eelektross, Mega Sableye, Mega Absol y Mega Absol Z, Mega Mawile, Mega Heracross, Mega Abomasnow, Mega Froslass, Mega Scrafty, Mega Chandelure, Mega Golurk, Mega Malamar, Mega Golisopod, Mega Baxcalibur y Mega Tatsugiri.',
          },
          {
            pt: 'Com as famílias novas: Mega Aerodactyl, Mega Kangaskhan, Mega Pinsir, Mega Skarmory, Mega Excadrill, Mega Drampa, Mega Medicham, Mega Camerupt, Mega Lopunny, Mega Floette, Mega Dragalge e Mega Clefable. Agora são 66 Megas em 59 linhagens.',
            en: 'With the new families: Mega Aerodactyl, Mega Kangaskhan, Mega Pinsir, Mega Skarmory, Mega Excadrill, Mega Drampa, Mega Medicham, Mega Camerupt, Mega Lopunny, Mega Floette, Mega Dragalge and Mega Clefable. That’s 66 Megas across 59 lines now.',
            es: 'Con las familias nuevas: Mega Aerodactyl, Mega Kangaskhan, Mega Pinsir, Mega Skarmory, Mega Excadrill, Mega Drampa, Mega Medicham, Mega Camerupt, Mega Lopunny, Mega Floette, Mega Dragalge y Mega Clefable. Ahora son 66 Megas en 59 líneas.',
          },
          {
            pt: 'No Modo Lendário, Mewtwo também vira Mega Mewtwo X, Zygarde ganha a sua Mega, Diancie e Zeraora despertam Mega no Nv 28 e Dialga desperta Primal.',
            en: 'In Legend mode, Mewtwo also becomes Mega Mewtwo X, Zygarde gets its Mega, Diancie and Zeraora awaken Mega at Lv 28 and Dialga awakens Primal.',
            es: 'En el Modo Legendario, Mewtwo también se vuelve Mega Mewtwo X, Zygarde recibe su Mega, Diancie y Zeraora despiertan Mega en el Nv 28 y Dialga despierta Primigenio.',
          },
        ],
      },
      {
        title: { pt: 'Fósseis', en: 'Fossils', es: 'Fósiles', fr: 'Fossiles', zh: '化石' },
        notes: [
          {
            pt: 'O Old Amber agora traz o Aerodactyl, como nos jogos, com Mega Aerodactyl.',
            en: 'Old Amber now brings Aerodactyl, as in the games, with Mega Aerodactyl.',
            es: 'El Old Amber ahora trae a Aerodactyl, como en los juegos, con Mega Aerodactyl.',
          },
          {
            pt: 'Os outros fósseis saem da Escavação e o laboratório restaura na hora: Omanyte, Kabuto, Lileep, Anorith, Cranidos, Shieldon, Archen, Tyrunt e Amaura. As metades de Galar esperam no laboratório até a outra chegar: junte as duas para o Dracozolt, o Arctozolt ou o Dracovish.',
            en: 'The other fossils come from the Mine Dig and the lab restores them on the spot: Omanyte, Kabuto, Lileep, Anorith, Cranidos, Shieldon, Archen, Tyrunt and Amaura. Galar’s halves wait in the lab until the other one turns up: put two together for Dracozolt, Arctozolt or Dracovish.',
            es: 'Los otros fósiles salen de la Excavación y el laboratorio los restaura al instante: Omanyte, Kabuto, Lileep, Anorith, Cranidos, Shieldon, Archen, Tyrunt y Amaura. Las mitades de Galar esperan en el laboratorio hasta que llegue la otra: junta dos para Dracozolt, Arctozolt o Dracovish.',
          },
        ],
      },
      {
        title: { pt: 'Formas regionais e A Viagem', en: 'Regional forms and The Trip', es: 'Formas regionales y El Viaje', fr: 'Formes régionales et Le Voyage', zh: '地區形態與旅行' },
        notes: [
          {
            pt: '42 formas regionais de Alola, Galar, Hisui e Paldea, cada uma jogando do seu jeito: Vulpix e Sandshrew de Alola, Meowth, Slowpoke, Zigzagoon, Corsola e Darumaka de Galar, Growlithe, Zorua, Voltorb e Qwilfish de Hisui, Wooper e Tauros de Paldea e mais. São 18 famílias novas, com golpes e habilidades da região.',
            en: '42 regional forms from Alola, Galar, Hisui and Paldea, each playing its own way: Alolan Vulpix and Sandshrew, Galarian Meowth, Slowpoke, Zigzagoon, Corsola and Darumaka, Hisuian Growlithe, Zorua, Voltorb and Qwilfish, Paldean Wooper and Tauros, and more. That’s 18 new families, with moves and abilities from their region.',
            es: '42 formas regionales de Alola, Galar, Hisui y Paldea, cada una jugando a su manera: Vulpix y Sandshrew de Alola, Meowth, Slowpoke, Zigzagoon, Corsola y Darumaka de Galar, Growlithe, Zorua, Voltorb y Qwilfish de Hisui, Wooper y Tauros de Paldea y más. Son 18 familias nuevas, con movimientos y habilidades de su región.',
          },
          {
            pt: 'Evoluções regionais: Pichu, Cubone e Exeggcute podem virar a forma de Alola com a nova Sparkling Stone, e Cyndaquil, Oshawott, Rowlet e Goomy a de Hisui com a Black Augurite. Compre a pedra na prateleira ou ache com um chefe.',
            en: 'Regional evolutions: Pichu, Cubone and Exeggcute can become their Alolan form with the new Sparkling Stone, and Cyndaquil, Oshawott, Rowlet and Goomy their Hisuian form with the Black Augurite. Buy the stone on the shelf or find it on a boss.',
            es: 'Evoluciones regionales: Pichu, Cubone y Exeggcute pueden volverse su forma de Alola con la nueva Sparkling Stone, y Cyndaquil, Oshawott, Rowlet y Goomy su forma de Hisui con la Black Augurite. Compra la piedra en el estante o encuéntrala con un jefe.',
          },
          {
            pt: 'A Viagem: toda segunda a viagem vai para a próxima região. O Ovo de Viagem, na Vitrine do Kecleon, só choca famílias da região da semana, e elas também visitam a Zona Safári.',
            en: 'The Trip: every Monday the trip moves on to the next region. The Travel Egg, in Kecleon’s Showcase, only hatches families from the week’s region, and they visit the Safari Zone too.',
            es: 'El Viaje: cada lunes el viaje pasa a la siguiente región. El Huevo de Viaje, en la Vitrina de Kecleon, solo eclosiona familias de la región de la semana, y también visitan la Zona Safari.',
          },
        ],
      },
      {
        title: { pt: 'Equipe Rocket', en: 'Team Rocket', es: 'Team Rocket', fr: 'Team Rocket', zh: '火箭隊' },
        notes: [
          {
            pt: 'O Game Corner da Equipe Rocket abriu no Poké Realm: compre fichas com ₽ (nunca com gemas), jogue o Caça-níqueis e a Caça ao Koffing e troque as fichas por prêmios no balcão do Meowth.',
            en: 'Team Rocket’s Game Corner has opened in the Poké Realm: buy tokens with ₽ (never gems), play the slots and Koffing Sweep, and trade the tokens for prizes at Meowth’s counter.',
            es: 'El Casino del Team Rocket abrió en el Poké Realm: compra fichas con ₽ (nunca con gemas), juega a las Tragaperras y a la Caza de Koffing y cambia las fichas por premios en el mostrador de Meowth.',
          },
          {
            pt: 'Prêmios exclusivos: Ditto, que copia o inimigo; Absol, que prevê desastres; Gimmighoul, que vira Gholdengo com 999 moedas; e Mawile, que morde quem chega pelas costas. Absol e Mawile têm Mega.',
            en: 'Exclusive prizes: Ditto, which copies a foe; Absol, which foresees disaster; Gimmighoul, which becomes Gholdengo at 999 coins; and Mawile, which bites whoever comes from behind. Absol and Mawile have Megas.',
            es: 'Premios exclusivos: Ditto, que copia al enemigo; Absol, que presagia desastres; Gimmighoul, que se vuelve Gholdengo con 999 monedas; y Mawile, que muerde a quien llega por la espalda. Absol y Mawile tienen Mega.',
          },
          {
            pt: 'Pokémon Sombrios: mais dano dado e recebido, com uma aura violeta. Ande com eles nas partidas para purificá-los.',
            en: 'Shadow Pokémon: more damage dealt and taken, with a violet aura. Walk with them in your runs to purify them.',
            es: 'Pokémon Oscuros: más daño hecho y recibido, con un aura violeta. Camina con ellos en tus partidas para purificarlos.',
          },
          {
            pt: 'Esconderijo Rocket: o pôster do Game Corner abre o caminho. Desça os andares de recrutas e enfrente o Persian do Giovanni e o Mewtwo Sombrio.',
            en: 'Rocket Hideout: the Game Corner’s poster opens the way. Go down through the grunts’ floors and face Giovanni’s Persian and Shadow Mewtwo.',
            es: 'Escondite Rocket: el póster del Casino abre el camino. Baja los pisos de reclutas y enfréntate al Persian de Giovanni y a Mewtwo Oscuro.',
          },
        ],
      },
      {
        title: { pt: 'Zona Safári, Escavação e Máquina de Pelúcias', en: 'Safari Zone, Mine Dig and the Plush Claw Machine', es: 'Zona Safari, Excavación y Máquina de Peluches', fr: 'Parc Safari, Excavation et Machine à Peluches', zh: '狩獵地帶、礦坑挖掘與玩偶夾娃娃機' },
        notes: [
          {
            pt: 'A Zona Safári abriu na Trilha do Realm: ande pelo capim alto de quatro reservas, encontre Pokémon e jogue Safari Balls, frutas, pedras e iscas. Uma sessão grátis por dia, as outras com ₽, e família repetida devolve ₽. A cada 10 sessões sem família nova, a próxima traz uma garantida.',
            en: 'The Safari Zone has opened on the Realm’s Trail: walk the tall grass of four reserves, meet Pokémon and throw Safari Balls, berries, rocks and bait. One free session a day, the rest for ₽, and a family you already have pays ₽ back. After 10 sessions without a new family, the next one brings a sure one.',
            es: 'La Zona Safari abrió en el Sendero del Realm: camina por la hierba alta de cuatro reservas, encuentra Pokémon y lanza Safari Balls, bayas, piedras y cebos. Una sesión gratis al día, las demás con ₽, y una familia repetida devuelve ₽. Cada 10 sesiones sin familia nueva, la siguiente trae una asegurada.',
          },
          {
            pt: 'Dia e noite pelo seu relógio, Pokémon visíveis no capim para chegar de mansinho, corrente de shiny, a Pokédex de cada habitat e o Concurso de Insetos às terças, quintas e sábados, com ranking semanal.',
            en: 'Day and night by your own clock, Pokémon visible in the grass to sneak up on, a shiny chain, each habitat’s Pokédex and the Bug-Catching Contest on Tuesdays, Thursdays and Saturdays, with a weekly ranking.',
            es: 'Día y noche según tu reloj, Pokémon visibles en la hierba para acercarte sin que te vean, cadena de shiny, la Pokédex de cada hábitat y el Concurso de Bichos los martes, jueves y sábados, con ranking semanal.',
          },
          {
            pt: 'Complete a Pokédex da Baía Gelada para ganhar o Ovo de Manaphy: ele choca o Manaphy, que joga no Modo Lendário com Heart Swap, e abre o Phione no Safári.',
            en: 'Complete the Frozen Cove Pokédex to earn the Manaphy Egg: it hatches Manaphy, which plays in Legend mode with Heart Swap, and opens Phione in the Safari.',
            es: 'Completa la Pokédex de la Bahía Helada para ganar el Huevo de Manaphy: eclosiona a Manaphy, que se juega en el Modo Legendario con Heart Swap, y abre a Phione en el Safari.',
          },
          {
            pt: 'A Escavação, com o Excadrill: quebre uma parede e tire o que estiver enterrado antes que ela desabe. Fósseis vão para o laboratório, às vezes vem uma parede dourada, e o tesouro mais raro é o Pink Diamond, de onde sobe a Diancie.',
            en: 'Mine Dig, with Excadrill: break a wall open and pull out what’s buried before it collapses. Fossils go to the lab, sometimes a golden wall turns up, and the rarest treasure is the Pink Diamond, out of which Diancie rises.',
            es: 'La Excavación, con Excadrill: rompe una pared y saca lo enterrado antes de que se derrumbe. Los fósiles van al laboratorio, a veces aparece una pared dorada, y el tesoro más raro es el Pink Diamond, del que surge Diancie.',
          },
          {
            pt: 'A Máquina de Pelúcias no fliperama: mire a garra e leve uma pelúcia para a sua base. Cada erro aproxima a pelúcia da saída, e a décima ficha nela sempre ganha.',
            en: 'The Plush Claw Machine in the arcade: aim the claw and take a plush home to your base. Every miss nudges the plush toward the chute, and the tenth credit on it always wins.',
            es: 'La Máquina de Peluches en los recreativos: apunta la garra y llévate un peluche a tu base. Cada fallo acerca el peluche a la salida, y la décima ficha en él siempre gana.',
          },
        ],
      },
      {
        title: { pt: 'Ultracriaturas', en: 'Ultra Beasts', es: 'Ultraentes', fr: 'Ultra-Chimères', zh: '究極異獸' },
        notes: [
          {
            pt: 'Uma Ultrafenda se abre em toda partida: o céu racha em luz de prisma, você atravessa o Ultraespaço e enfrenta uma das 10 Ultracriaturas, cada uma no seu estilo, até a Beast Ball.',
            en: 'An Ultra Wormhole opens in every run: the sky cracks with prismatic light, you cross Ultra Space and face one of 10 Ultra Beasts, each in its own style, all the way to the Beast Ball.',
            es: 'Un Ultraumbral se abre en cada partida: el cielo se agrieta con luz de prisma, cruzas el Ultraespacio y te enfrentas a uno de los 10 Ultraentes, cada uno a su manera, hasta la Ente Ball.',
          },
          {
            pt: 'A Ultracriatura da semana aparece mais vezes, e o lobby mostra qual é. Capture as 10 para jogar com elas no Modo Lendário, com Beast Boost, e ganhe o Poipole de presente.',
            en: 'The Ultra Beast of the week shows up more often, and the lobby shows which one it is. Capture all 10 to play them in Legend mode, with Beast Boost, and get Poipole as a gift.',
            es: 'El Ultraente de la semana aparece más seguido, y el lobby muestra cuál es. Captura los 10 para jugar con ellos en el Modo Legendario, con Ultraimpulso, y recibe a Poipole de regalo.',
          },
        ],
      },
      {
        title: { pt: 'Palkia e as lendas do mapa', en: 'Palkia and the legends of the map', es: 'Palkia y las leyendas del mapa', fr: 'Palkia et les légendes de la carte', zh: '帕路奇亞與地圖上的傳說' },
        notes: [
          {
            pt: 'Palkia tem a sua fenda, o Espaço Dobrado: lajes ligadas por portais gêmeos, um salão que dá a volta, Palkia trocando de lugar com você e a Forma Origem na última fase. Capturado, joga no Modo Lendário com Spacial Rend. Quem tem Dialga e Palkia ganha o título Mestre do Tempo e do Espaço.',
            en: 'Palkia has its own rift, the Folded Space: slabs linked by twin portals, a hall that wraps around, Palkia swapping places with you and its Origin Forme in the last phase. Once captured, it plays in Legend mode with Spacial Rend. Owning Dialga and Palkia earns the Master of Time and Space title.',
            es: 'Palkia tiene su grieta, el Espacio Plegado: losas unidas por portales gemelos, una sala que da la vuelta, Palkia cambiando de lugar contigo y su Forma Origen en la última fase. Capturado, se juega en el Modo Legendario con Corte Vacío. Quien tiene a Dialga y Palkia gana el título Maestro del Tiempo y el Espacio.',
          },
          {
            pt: 'Uxie, Mesprit e Azelf vagam pelo mapa e fogem quando você chega perto. O HP que eles perdem fica guardado de uma partida para a outra.',
            en: 'Uxie, Mesprit and Azelf roam the map and flee when you come close. The HP they lose carries over from one run to the next.',
            es: 'Uxie, Mesprit y Azelf vagan por el mapa y huyen cuando te acercas. Los PS que pierden se guardan de una partida a otra.',
          },
          {
            pt: 'As Espadas da Justiça esperam no bioma delas com um teste: Cobalion de Defesa, Terrakion de Força e Virizion de Velocidade. Capture as três e o Keldeo chega de presente.',
            en: 'The Swords of Justice wait in their biomes with a trial: Cobalion of Defense, Terrakion of Strength and Virizion of Speed. Capture all three and Keldeo arrives as a gift.',
            es: 'Los Espadachines Místicos esperan en su bioma con una prueba: Cobalion de Defensa, Terrakion de Fuerza y Virizion de Velocidad. Captura a los tres y Keldeo llega de regalo.',
          },
          {
            pt: 'Anéis de Hoopa: o boss rush da aba Lendários. Cada nível abre com tantos lendários capturados quanto os seus anéis (Normal 4, Difícil 7, Pesadelo 10) e traz esse tanto deles, um depois do outro (das aves às Ultracriaturas, Regigigas, Zeraora com a sua tempestade e Terapagos). Cada anel é lutado numa ilha flutuante do tipo do lendário, e o último é o próprio Hoopa, na ilha dourada dele. Vença uma vez para capturá-lo.',
            en: 'Hoopa’s Rings: the boss rush on the Legends tab. Each level opens with as many captured legends as its rings (Normal 4, Hard 7, Nightmare 10) and brings that many of them back, one after another (from the birds to the Ultra Beasts, Regigigas, Zeraora with its storm and Terapagos). Each ring is fought on a floating island of its legend’s type, and the last one is Hoopa itself, on its golden island. Win once to capture it.',
            es: 'Anillos de Hoopa: el boss rush de la pestaña Legendarios. Cada nivel se abre con tantos legendarios capturados como anillos tiene (Normal 4, Difícil 7, Pesadilla 10) y trae esa cantidad, uno tras otro (de las aves a los Ultraentes, Regigigas, Zeraora con su tormenta y Terapagos). Cada anillo se lucha en una isla flotante del tipo de su legendario, y el último es el propio Hoopa, en su isla dorada. Gana una vez para capturarlo.',
          },
        ],
      },
      {
        title: { pt: 'Caminhos lendários', en: 'Legend paths', es: 'Caminos legendarios', fr: 'Chemins légendaires', zh: '傳說之路' },
        notes: [
          {
            pt: 'Zygarde: junte Cells e Cores nas partidas e forme o Zygarde 10%, 50% e Complete.',
            en: 'Zygarde: collect Cells and Cores in your runs and build Zygarde 10%, 50% and Complete.',
            es: 'Zygarde: junta Cells y Cores en tus partidas y forma a Zygarde 10 %, 50 % y Complete.',
          },
          {
            pt: 'Cosmog: complete a pesquisa estelar e ele flutua ao lado do seu parceiro, crescendo com as suas partidas. Vira Solgaleo se você joga mais de dia, Lunala se joga mais de noite.',
            en: 'Cosmog: finish the stellar research and it floats beside your partner, growing with your runs. It becomes Solgaleo if you play more by day, Lunala if you play more at night.',
            es: 'Cosmog: completa la investigación estelar y flota junto a tu compañero, creciendo con tus partidas. Se vuelve Solgaleo si juegas más de día, Lunala si juegas más de noche.',
          },
          {
            pt: 'Kubfu: suba os três andares da Torre do Dojo do Machoke e escolha a Torre da Escuridão ou a das Águas para o seu Urshifu.',
            en: 'Kubfu: climb the three floors of Machoke’s Dojo Tower and pick the Tower of Darkness or of Waters for your Urshifu.',
            es: 'Kubfu: sube los tres pisos de la Torre del Dojo de Machoke y elige la Torre de la Oscuridad o la Torre de las Aguas para tu Urshifu.',
          },
          {
            pt: 'Meltan: uma Mystery Box pode aparecer enterrada na Escavação. Junte 400 Hex Nuts nas partidas com ele para o Melmetal.',
            en: 'Meltan: a Mystery Box may turn up buried in the Mine Dig. Gather 400 Hex Nuts in its runs for Melmetal.',
            es: 'Meltan: una Mystery Box puede aparecer enterrada en la Excavación. Junta 400 Hex Nuts en sus partidas para Melmetal.',
          },
          {
            pt: 'Regigigas: quem capturou o trio Regi pode encontrar um templo antigo nas partidas, onde o gigante acorda para lutar.',
            en: 'Regigigas: whoever captured the Regi trio may find an ancient temple in their runs, where the giant wakes up to fight.',
            es: 'Regigigas: quien capturó al trío Regi puede encontrar un templo antiguo en sus partidas, donde el gigante despierta para luchar.',
          },
          {
            pt: 'Com tudo isso, o Modo Lendário chega a 62 lendários, míticos e Ultracriaturas para jogar.',
            en: 'With all of this, Legend mode reaches 62 legendaries, mythicals and Ultra Beasts to play.',
            es: 'Con todo esto, el Modo Legendario llega a 62 legendarios, singulares y Ultraentes para jugar.',
          },
        ],
      },
      {
        title: { pt: 'Ruínas, Forças da Natureza e míticos', en: 'Ruins, Forces of Nature and mythicals', es: 'Ruinas, Fuerzas de la Naturaleza y singulares', fr: 'Ruines, Forces de la Nature et Pokémon fabuleux', zh: '遺跡、自然之力與幻之寶可夢' },
        notes: [
          {
            pt: 'Ruínas da Decisão: depois do Regigigas, o templo dele pode trazer duas ruínas, a Elétrica e a Dragão. Entre numa delas para acordar o Regieleki ou o Regidrago: só um desperta por partida.',
            en: 'Split-Decision Ruins: after Regigigas, its temple may bring two ruins, the Electric and the Dragon. Step into one to wake Regieleki or Regidrago: only one wakes a run.',
            es: 'Ruinas de la Elección: después de Regigigas, su templo puede traer dos ruinas, la Eléctrica y la Dragón. Entra en una para despertar a Regieleki o a Regidrago: solo uno despierta por partida.',
          },
          {
            pt: 'Forças da Natureza: Tornadus traz a neve, Thundurus a chuva, Landorus a areia e Enamorus o sol da primavera. Vagam pelo mapa como o trio dos lagos, com o HP guardado entre partidas. Landorus vem depois de Tornadus e Thundurus, e Enamorus depois dos três; os dois despertam na Forma Therian.',
            en: 'Forces of Nature: Tornadus brings snow, Thundurus rain, Landorus sand and Enamorus the spring sun. They roam the map like the lake trio, their HP kept between runs. Landorus comes after Tornadus and Thundurus, and Enamorus after all three; both awaken into their Therian Forme.',
            es: 'Fuerzas de la Naturaleza: Tornadus trae la nieve, Thundurus la lluvia, Landorus la arena y Enamorus el sol de primavera. Vagan por el mapa como el trío del lago, con los PS guardados entre partidas. Landorus llega después de Tornadus y Thundurus, y Enamorus después de los tres; los dos despiertan en su Forma Tótem.',
          },
          {
            pt: 'Zeraora: fique na Usina enquanto chove e a tempestade traz o Zeraora, com Plasma Fists. Ogerpon tem a sua própria Raide Tera, na máscara do tipo Tera da partida, e no Modo Lendário troca de máscara e Terastaliza com o Embody Aspect. Diancie sobe do Pink Diamond da Escavação, com Diamond Storm.',
            en: 'Zeraora: stay at the Power Plant while it rains and the storm brings Zeraora, with Plasma Fists. Ogerpon has its own Tera Raid, in the mask of the run’s Tera type, and in Legend mode it swaps masks and Terastallizes with Embody Aspect. Diancie rises from the Mine Dig’s Pink Diamond, with Diamond Storm.',
            es: 'Zeraora: quédate en la Central Eléctrica mientras llueve y la tormenta trae a Zeraora, con Plasma Fists. Ogerpon tiene su propia Teraincursión, con la máscara del teratipo de la partida, y en el Modo Legendario cambia de máscara y se teracristaliza con Embody Aspect. Diancie surge del Pink Diamond de la Excavación, con Diamond Storm.',
          },
          {
            pt: 'Dialga ganhou a Forma Origem: desperta nela no Nv 12 do Modo Lendário e vira Origem na última fase da fenda. No Nv 28 desperta Primal, e no Pesadelo a última fase da fenda vira Primal Dialga.',
            en: 'Dialga gets its Origin Forme: it awakens into it at Lv 12 in Legend mode and turns Origin in its rift’s last phase. At Lv 28 it awakens Primal, and on Nightmare the rift’s last phase turns into Primal Dialga.',
            es: 'Dialga recibe su Forma Origen: despierta en ella en el Nv 12 del Modo Legendario y se vuelve Origen en la última fase de su grieta. En el Nv 28 despierta Primigenio, y en Pesadilla la última fase de la grieta se vuelve Dialga Primigenio.',
          },
        ],
      },
      {
        title: { pt: 'Melhorias', en: 'Improvements', es: 'Mejoras', fr: 'Améliorations', zh: '改進' },
        notes: [
          {
            pt: 'Nas lutas contra chefes, os avisos aparecem um de cada vez e fora do topo da tela, e o status do chefe (queimado, envenenado…) fica embaixo dele, sem cobrir o rosto.',
            en: 'In boss fights, the news comes one at a time and away from the top of the screen, and the boss’s status (burned, poisoned…) sits under it, never over its face.',
            es: 'En las peleas contra jefes, los avisos aparecen de a uno y fuera de la parte de arriba de la pantalla, y el estado del jefe (quemado, envenenado…) queda debajo de él, sin taparle la cara.',
          },
          {
            pt: 'A bola da captura dos lendários ficou maior e brilha a cada sacudida.',
            en: 'The ball in legend captures is bigger and glows with each shake.',
            es: 'La ball de la captura de legendarios es más grande y brilla en cada sacudida.',
          },
          {
            pt: 'No celular deitado, os Anéis de Hoopa mostram o tempo do anel no lugar do cronômetro, e a câmera deixa o lendário inteiro à vista, abaixo da barra do chefe.',
            en: 'On a phone in landscape, Hoopa’s Rings show the ring’s timer in place of the clock, and the camera keeps the legend in full view, below the boss bar.',
            es: 'En el celular en horizontal, los Anillos de Hoopa muestran el tiempo del anillo en lugar del cronómetro, y la cámara deja al legendario entero a la vista, debajo de la barra del jefe.',
          },
          {
            pt: 'O último nível do especial de Pedra agora se chama Stone Edge: Diamond Storm virou o golpe da Diancie.',
            en: 'The Rock special’s last tier is now called Stone Edge: Diamond Storm became Diancie’s move.',
            es: 'El último nivel del especial de Roca ahora se llama Stone Edge: Diamond Storm pasó a ser el movimiento de Diancie.',
          },
          {
            pt: 'O Discharge do Rotom Heat voltou a aparecer na tela: as chamas sempre acertaram, só não eram desenhadas.',
            en: 'Heat Rotom’s Discharge shows on screen again: the flames always hit, they just weren’t drawn.',
            es: 'El Discharge de Rotom Calor vuelve a verse en pantalla: las llamas siempre golpearon, solo no se dibujaban.',
          },
          {
            pt: 'No celular, a descrição inteira do Pokémon agora aparece em Detalhes, na escolha do parceiro.',
            en: 'On phones, the Pokémon’s full description now shows in Details, on the partner select.',
            es: 'En el celular, la descripción completa del Pokémon ahora aparece en Detalles, en la elección del compañero.',
          },
        ],
      },
      {
        title: { pt: 'Pedidos da comunidade', en: 'Community requests', es: 'Pedidos de la comunidad', fr: 'Demandes de la communauté', zh: '社群許願' },
        notes: [
          {
            pt: 'A linha de evolução do Meltan e do Kubfu agora mostra o Melmetal e o Urshifu, com o despertar e o que os libera (400 Porcas Sextavadas, a Torre). A Pokédex explica também.',
            en: 'Meltan’s and Kubfu’s evolution lines now show Melmetal and Urshifu, with the awakening and what opens them (400 Hex Nuts, the Tower). The Pokédex explains it too.',
            es: 'La línea evolutiva de Meltan y Kubfu ahora muestra a Melmetal y Urshifu, con el despertar y lo que los abre (400 Tuercas Hexagonales, la Torre). La Pokédex también lo explica.',
          },
          {
            pt: 'Largar item: no pause, toque num item para largá-lo e liberar o espaço. Com a build cheia, o item que um golpe no nível máximo precisa para evoluir aparece como carta de troca no level-up e nas Poké Balls. Um item largado só volta às ofertas 5 níveis depois.',
            en: 'Drop items: in the pause menu, tap an item to drop it and free its slot. With a full build, the item a maxed move needs to evolve shows up as a swap card on level-ups and in Poké Balls. A dropped item only comes back to the offers 5 levels later.',
            es: 'Soltar objetos: en la pausa, toca un objeto para soltarlo y liberar su espacio. Con la build llena, el objeto que un movimiento al máximo necesita para evolucionar aparece como carta de cambio al subir de nivel y en las Poké Balls. Un objeto soltado solo vuelve a las ofertas 5 niveles después.',
          },
          {
            pt: 'Ponyta aprende High Horsepower, Low Kick, Horn Drill, Morning Sun e Bounce, cada um com a sua evolução: Headlong Rush, Axe Kick, Hyper Drill, Revival Blessing e Sky Drop. Morning Sun cura mais no sol, como nos jogos.',
            en: 'Ponyta learns High Horsepower, Low Kick, Horn Drill, Morning Sun and Bounce, each with its own evolution: Headlong Rush, Axe Kick, Hyper Drill, Revival Blessing and Sky Drop. Morning Sun heals more in the sun, as in the games.',
            es: 'Ponyta aprende High Horsepower, Low Kick, Horn Drill, Morning Sun y Bounce, cada uno con su evolución: Headlong Rush, Axe Kick, Hyper Drill, Revival Blessing y Sky Drop. Morning Sun cura más con sol, como en los juegos.',
          },
          {
            pt: 'Duas mesas novas no café do Poké Realm, para 2 a 4 treinadores, com bots nas cadeiras vazias: Ludo e Unown, um jogo de cartas em que você descarta pelo tipo ou pela letra Unown, com Ditto e Mew de curinga. Cada um tem Placar e troféu (Dado de Ouro e Placa UNOWN).',
            en: 'Two new tables at the Poké Realm café, for 2 to 4 trainers with bots in the empty seats: Ludo and Unown, a card game where you discard by type or by Unown letter, with Ditto and Mew as wild cards. Each has a Scoreboard and a trophy (Golden Die and UNOWN Plaque).',
            es: 'Dos mesas nuevas en el café del Poké Realm, para 2 a 4 entrenadores con bots en las sillas vacías: Ludo y Unown, un juego de cartas en el que descartas por tipo o por letra Unown, con Ditto y Mew como comodines. Cada uno tiene Marcador y trofeo (Dado de Oro y Placa UNOWN).',
          },
          {
            pt: 'Partidas longas e o modo infinito ficaram bem mais leves para celulares e computadores mais fracos, sem travadas quando golpes miram na maior multidão. Rastros como o do Fire Spin mantêm o dano todo com menos chamas na tela, e quem entra no meio de uma partida em co-op não fica mais com o jogo lento.',
            en: 'Long runs and endless mode are much lighter on phones and weaker computers, with no stutter when moves aim at the thickest crowd. Trails like Fire Spin’s keep their full damage with fewer flames on screen, and joining a co-op run midway no longer leaves you with a slower game.',
            es: 'Las partidas largas y el modo infinito son mucho más ligeros en celulares y computadoras más modestas, sin tirones cuando los movimientos apuntan a la mayor multitud. Los rastros como el de Fire Spin mantienen todo su daño con menos llamas en pantalla, y quien entra a mitad de una partida en co-op ya no tiene el juego más lento.',
          },
        ],
      },
      {
        title: { pt: 'Ícones da comunidade', en: 'Community icons', es: 'Íconos de la comunidad', fr: 'Icônes de la communauté', zh: '社群圖示' },
        notes: [
          {
            pt: 'Os moderadores do Discord redesenharam os ícones do lobby: a Poké Ball da Pokédex, o ovo de Ovos, a barraca da Loja, a medalha do Ranking, a lâmpada de Ideias, as duas Poké Balls do Co-op, o ovo da amizade dos Convites e os ícones do Discord, TikTok, YouTube e Instagram. Valeu, mods!',
            en: 'Our Discord moderators redrew the lobby icons: the Pokédex Poké Ball, the Eggs egg, the Shop stall, the Ranking medal, the Ideas bulb, the two Co-op Poké Balls, the Invites friendship egg and the Discord, TikTok, YouTube and Instagram icons. Thanks, mods!',
            es: 'Los moderadores de Discord redibujaron los íconos del lobby: la Poké Ball de la Pokédex, el huevo de Huevos, el puesto de la Tienda, la medalla del Ranking, la bombilla de Ideas, las dos Poké Balls del Co-op, el huevo de la amistad de Invitaciones y los íconos de Discord, TikTok, YouTube e Instagram. ¡Gracias, mods!',
          },
        ],
      },
      {
        title: { pt: 'Rádio e músicas novas', en: 'The Radio and new music', es: 'La Radio y música nueva', fr: 'La Radio et de nouvelles musiques', zh: '收音機和新音樂' },
        notes: [
          {
            pt: 'O lobby ganhou um Rádio, apresentado pelo Rotom: monte uma fila com as músicas do jogo, reordene, embaralhe, repita e guarde as favoritas, só nos menus ou também nas partidas. As músicas se liberam conforme você passa pelos biomas e encontra os lendários. Fica também em Ajustes › Som.',
            en: 'The lobby has a Radio now, hosted by Rotom: queue up the game’s tunes, reorder, shuffle, repeat and keep favorites, in the menus only or in runs too. Tunes unlock as you walk through biomes and meet legends. It’s also in Settings › Sound.',
            es: 'El lobby tiene una Radio, presentada por Rotom: arma una cola con las canciones del juego, reordena, mezcla, repite y guarda favoritas, solo en los menús o también en las partidas. Las canciones se desbloquean al recorrer los biomas y encontrar a los legendarios. También está en Ajustes › Sonido.',
            fr: 'Le lobby a maintenant une Radio, animée par Rotom : une file d’attente avec les morceaux du jeu, réordonner, aléatoire, répétition et favoris, dans les menus seulement ou aussi en partie. Les morceaux se débloquent en traversant les biomes et en rencontrant les légendaires. Elle est aussi dans Réglages › Son.',
            zh: '大廳新增由洛托姆主持的收音機：把遊戲裡的曲子排進佇列、調整順序、隨機、重複播放，還能收藏最愛，可以只在選單播放，也可以在遊戲中播放。走過地區、遇見傳說寶可夢就能解鎖更多曲子。也可以從設定 › 聲音進入。',
          },
          {
            pt: 'O lobby não toca mais a mesma música o tempo todo: cinco temas novos se revezam com o da vila conforme a hora do seu dia (manhã, tarde, noite e chuva), e um tema de festa toca enquanto o Festival da Praça acontece.',
            en: 'The lobby no longer plays the same tune all the time: five new themes take turns with the village one by the hour of your day (morning, afternoon, night and rain), and a festive one plays while the Festival da Praça runs.',
            es: 'El lobby ya no toca la misma música todo el tiempo: cinco temas nuevos se turnan con el de la aldea según la hora de tu día (mañana, tarde, noche y lluvia), y uno de fiesta suena mientras dura el Festival da Praça.',
            fr: 'Le lobby ne joue plus toujours le même air : cinq nouveaux thèmes alternent avec celui du village selon l’heure de ta journée (matin, après-midi, nuit et pluie), et un thème de fête joue pendant le Festival da Praça.',
            zh: '大廳不再一直播同一首歌：五首新曲會依你當地的時段（早上、下午、晚上和雨天）和村莊主題輪流播放，廣場慶典期間還有一首慶典曲。',
          },
          {
            pt: 'O Poké Realm ganhou trilha própria: a cidade, o píer, o café, o fliperama, o Game Corner e cada mini game tocam a sua. Na Zona Safári, o mato tem música de aventura, um Pokémon selvagem traz a música de batalha e o Concurso de Insetos tem a sua.',
            en: 'The Poké Realm has its own soundtrack: the town, the pier, the café, the arcade, the Game Corner and every mini game play their own. In the Safari Zone, the tall grass has adventure music, a wild Pokémon brings the battle theme and the Bug-Catching Contest has one of its own.',
            es: 'El Poké Realm tiene banda sonora propia: la ciudad, el muelle, el café, el Arcade, el Game Corner y cada minijuego tocan la suya. En la Zona Safari, la hierba alta tiene música de aventura, un Pokémon salvaje trae la música de batalla y el Concurso de Bichos tiene la suya.',
            fr: 'Le Poké Realm a sa propre bande-son : la ville, le ponton, le café, la salle d’arcade, la Salle de jeux et chaque mini-jeu ont la leur. Dans le Parc Safari, les hautes herbes ont une musique d’aventure, un Pokémon sauvage amène le thème de combat et le Concours de capture d’insectes a le sien.',
            zh: 'Poké Realm 有了專屬配樂：城鎮、碼頭、咖啡館、電玩間、遊戲城和每個小遊戲都有自己的曲子。在狩獵地帶，草叢裡是冒險的音樂，遇到野生寶可夢會換成對戰曲，捕蟲大會也有自己的曲子。',
          },
          {
            pt: 'As Tera Raids ganharam música própria, épica e cristalina, da entrada no covil até a saída. O Dojo do Machoke treina ao som de um koto calmo e tambores, e a Torre do Kubfu tem uma versão tensa e acelerada.',
            en: 'Tera Raids have their own epic, crystalline music, from walking into the den until you leave it. Machoke’s Dojo trains to a calm koto and drums, and Kubfu’s Tower has a tense, faster take on it.',
            es: 'Las Teraincursiones tienen su propia música, épica y cristalina, desde que entras en la guarida hasta que sales. El Dojo de Machoke entrena al son de un koto tranquilo y tambores, y la Torre de Kubfu tiene una versión tensa y más rápida.',
            fr: 'Les Raids Téracristal ont leur propre musique, épique et cristalline, de l’entrée dans la tanière jusqu’à la sortie. Le Dojo de Machoke s’entraîne sur un koto calme et des tambours, et la Tour de Kubfu en a une version tendue et plus rapide.',
            zh: '太晶團體戰有了專屬音樂，史詩又晶瑩，從走進洞窟一直播到離開。Machoke 的道場伴著平靜的古箏和太鼓訓練，Kubfu 之塔則是緊張、更快的版本。',
          },
          {
            pt: 'A lista de faixas do Rádio não passa mais da tela, e com o celular deitado a fala do Rotom fica numa linha só, deixando mais faixas à vista.',
            en: 'The Radio’s track list no longer runs off the screen, and with the phone sideways Rotom’s line takes a single row, leaving more tracks in view.',
            es: 'La lista de canciones de la Radio ya no se sale de la pantalla, y con el celular en horizontal lo que dice Rotom ocupa una sola línea, dejando más canciones a la vista.',
          },
        ],
      },
      {
        title: { pt: 'Fila de ovos e incubadora maior', en: 'Egg waiting line and a bigger incubator', es: 'Fila de huevos e incubadora más grande', fr: 'File d’œufs et incubateur plus grand', zh: '蛋的等候隊列與更大的孵化器' },
        notes: [
          {
            pt: 'Com a incubadora cheia, o ovo novo não vira mais ₽ na hora: até 6 ovos esperam numa fila e entram sozinhos assim que um ovo choca. Só depois que a fila enche é que o ovo vira ₽.',
            en: 'With the incubator full, a new egg no longer turns into ₽ right away: up to 6 eggs wait in line and move in on their own as soon as an egg hatches. Only once the line is full does an egg turn into ₽.',
            es: 'Con la incubadora llena, el huevo nuevo ya no se vuelve ₽ al instante: hasta 6 huevos esperan en una fila y entran solos en cuanto eclosiona un huevo. Solo cuando la fila se llena el huevo se vuelve ₽.',
            fr: 'Avec l’incubateur plein, un nouvel œuf ne devient plus des ₽ tout de suite : jusqu’à 6 œufs attendent dans une file et entrent seuls dès qu’un œuf éclot. Ce n’est qu’une fois la file pleine qu’un œuf devient des ₽.',
            zh: '孵化器滿了時，新的蛋不會再立刻變成₽：最多 6 顆蛋會排隊等候，一有蛋孵化就自動放入。只有隊列也滿了，蛋才會變成₽。',
          },
          {
            pt: 'A loja do Kecleon no nível 5 vende mais 3 vagas para sempre, por ₽1M, ₽2M e ₽4M: até 8 ovos chocando ao mesmo tempo.',
            en: 'Kecleon’s shop at level 5 sells 3 more slots for good, for ₽1M, ₽2M and ₽4M: up to 8 eggs hatching at once.',
            es: 'La tienda de Kecleon en el nivel 5 vende 3 lugares más para siempre, por ₽1M, ₽2M y ₽4M: hasta 8 huevos eclosionando a la vez.',
            fr: 'La boutique de Kecleon au niveau 5 vend 3 places de plus pour toujours, pour 1 M ₽, 2 M ₽ et 4 M ₽ : jusqu’à 8 œufs en incubation à la fois.',
            zh: 'Kecleon 商店 5 級時會再賣 3 個永久格位，價格為₽1M、₽2M 和₽4M：最多 8 顆蛋同時孵化。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-09',
    title: { pt: 'Lobby novo e Realm vivo', en: 'A new lobby and a livelier Realm', es: 'Lobby nuevo y un Realm con vida', fr: 'Un nouvel accueil et un Realm plein de vie', zh: '全新大廳，Realm 熱鬧起來了' },
    highlights: [
      {
        pt: 'Lobby novo: os 7 modos à vista, cada um com sua turma no campo, e o JOGAR faz o modo escolhido.',
        en: 'A new lobby: all 7 modes in view, each with its own cast on the meadow, and PLAY starts the one you picked.',
        es: 'Lobby nuevo: los 7 modos a la vista, cada uno con su elenco en el prado, y JUGAR inicia el que elegiste.',
        fr: 'Nouvel accueil : les 7 modes en vue, chacun avec sa troupe dans la prairie, et JOUER lance celui que tu as choisi.',
        zh: '全新大廳：7 種模式一目了然，各有專屬角色站上草原，按下「開始」就進入選好的模式。',
      },
      {
        pt: 'O Poké Realm agora tem 4 cidades e você entra direto na primeira com vaga, para encontrar mais gente.',
        en: 'The Poké Realm now has 4 cities and you go straight into the first with room, so you meet more people.',
        es: 'El Poké Realm ahora tiene 4 ciudades y entras directo en la primera con lugar, para encontrar a más gente.',
        fr: 'Le Poké Realm compte maintenant 4 villes et tu entres directement dans la première qui a de la place, pour croiser plus de monde.',
        zh: 'Poké Realm 現在有 4 座城市，你會直接進入第一座還有空位的城市，更容易遇到其他人。',
      },
      {
        pt: 'Novo Livro de Estampas: 40 para colecionar, algumas escondidas, com móveis, moldura e título de recompensa.',
        en: 'New Stamp Book: 40 to collect, some of them hidden, with furniture, a frame and a title as rewards.',
        es: 'Nuevo Libro de Estampas: 40 para coleccionar, algunas ocultas, con muebles, un marco y un título de recompensa.',
        fr: 'Nouveau Livre de Timbres : 40 à collectionner, certains cachés, avec des meubles, un cadre et un titre en récompense.',
        zh: '全新郵票冊：共 40 枚可以收集，部分是隱藏的，還能獲得家具、頭像框和稱號。',
      },
      {
        pt: 'Todo dia, 3 Recados no mural da praça pagam ₽, e todos dá para fazer sozinho.',
        en: 'Every day, 3 Errands on the plaza board pay ₽, and you can do all of them alone.',
        es: 'Cada día, 3 Recados en el tablón de la plaza pagan ₽, y todos se pueden hacer en solitario.',
        fr: 'Chaque jour, 3 Courses au panneau de la place rapportent des ₽, et tu peux toutes les faire seul.',
        zh: '廣場佈告欄每天有 3 項跑腿任務可以賺 ₽，一個人也能全部完成。',
      },
      {
        pt: 'No celular, o novo cadeado na caixa do seu Pokémon fixa o joystick no canto, sem sair da partida.',
        en: 'On phones, the new padlock on your Pokémon’s box fixes the joystick in its corner without leaving the run.',
        es: 'En el celular, el nuevo candado en el recuadro de tu Pokémon fija el joystick en su esquina sin salir de la partida.',
        fr: 'Sur téléphone, le nouveau cadenas sur l’encart de ton Pokémon fixe le joystick dans son coin sans quitter la partie.',
        zh: '手機上，寶可夢狀態框的新鎖頭可把搖桿固定在角落，不必離開遊戲。',
      },
    ],
    changes: [
      {
        title: { pt: 'Modos de jogo de cara nova', en: 'A new look for Game Modes', es: 'Modos de juego renovados', fr: 'Nouveau look pour les modes de jeu', zh: '遊戲模式換上新面貌' },
        notes: [
          {
            pt: 'A tela de modos agora abre por cima do campo, e cada modo é um lugar: o pôr do sol da horda, a tempestade de Kyogre, a fogueira do Co-op, o Dojo, a Arena e o café do Realm.',
            en: 'The modes screen now opens over the meadow, and each mode is a place: the horde at sunset, Kyogre\'s storm, the Co-op campfire, the Dojo, the Arena and the Realm\'s café.',
            es: 'La pantalla de modos ahora se abre sobre el prado, y cada modo es un lugar: el atardecer de la horda, la tormenta de Kyogre, la fogata del Co-op, el Dojo, la Arena y el café del Realm.',
          },
        ],
      },
      {
        title: { pt: 'Lobby novo', en: 'A new lobby', es: 'Lobby nuevo', fr: 'Nouvel accueil', zh: '全新大廳' },
        notes: [
          {
            pt: 'Os 7 modos ficam numa barra sempre à vista. Escolha um e quem está no campo muda: seu parceiro no Survivors, um lendário em Lendas, dois times na Arena. O JOGAR ganha a cor do modo e faz o que ele faz.',
            en: 'The 7 modes sit on a bar that is always in view. Pick one and who stands on the meadow changes: your partner in Survivors, a legend in Legends, two teams in the Arena. PLAY takes the mode\'s color and starts it.',
            es: 'Los 7 modos están en una barra siempre a la vista. Elige uno y quién está en el prado cambia: tu compañero en Survivors, un legendario en Leyendas, dos equipos en la Arena. JUGAR toma el color del modo y lo inicia.',
          },
          {
            pt: 'O dia vem primeiro, em Hoje: Presentes, Desafio do dia, Ovos, Missões e Surto. Na Praça ficam o Festival, as lojas e o Hall da Fama. Discord, redes e Ideias foram para a Comunidade.',
            en: 'Your day comes first, under Today: Gifts, Daily Challenge, Eggs, Missions and Outbreak. At the Plaza you find the Festival, the shops and the Hall of Fame. Discord, socials and Ideas moved to Community.',
            es: 'Tu día va primero, en Hoy: Regalos, Desafío del día, Huevos, Misiones y Brote. En la Plaza están el Festival, las tiendas y el Salón de la Fama. Discord, redes e Ideas pasaron a Comunidad.',
          },
          {
            pt: 'O jogo inteiro ganhou o mesmo visual: letras novas, mais fáceis de ler, e cartões e botões de contorno grosso, nos menus e na partida.',
            en: 'The whole game got the same look: new, easier-to-read lettering and bold-outlined cards and buttons, in the menus and in a run.',
            es: 'Todo el juego tiene el mismo aspecto: letras nuevas, más fáciles de leer, y tarjetas y botones de contorno grueso, en los menús y en la partida.',
          },
          {
            pt: 'O botão Passear saiu: tudo o que ele alcançava agora tem o seu botão. No celular, cinco abas embaixo guardam o resto.',
            en: 'The Explore button is gone: everything it reached now has its own button. On phones, five tabs at the bottom hold the rest.',
            es: 'El botón Pasear ya no está: todo lo que alcanzaba ahora tiene su botón. En el celular, cinco pestañas abajo guardan el resto.',
          },
          {
            pt: 'Em alguns tamanhos de janela, a tela tremia um pouco enquanto o seu Pokémon andava. Não treme mais.',
            en: 'At some window sizes, the screen shook a little while your Pokémon walked. It no longer does.',
            es: 'En algunos tamaños de ventana, la pantalla temblaba un poco mientras tu Pokémon caminaba. Ya no tiembla.',
          },
        ],
      },
      {
        title: { pt: 'Cidades mais cheias', en: 'Fuller cities', es: 'Ciudades más llenas', fr: 'Des villes plus animées', zh: '城市更熱鬧' },
        notes: [
          {
            pt: 'De 10 cidades passamos para 4, e o Realm coloca todo mundo na primeira com vaga. Para escolher outra, toque no nome da cidade.',
            en: 'We went from 10 cities to 4, and the Realm puts everyone in the first with room. To pick another, tap the city’s name.',
            es: 'Pasamos de 10 ciudades a 4, y el Realm pone a todos en la primera con lugar. Para elegir otra, toca el nombre de la ciudad.',
            fr: 'Nous sommes passés de 10 villes à 4, et le Realm place tout le monde dans la première qui a de la place. Pour en choisir une autre, touche le nom de la ville.',
            zh: '城市從 10 座減少為 4 座，Realm 會讓大家進入第一座還有空位的城市。想換城市，點一下城市名稱即可。',
          },
          {
            pt: 'O lobby mostra quantos treinadores estão no Realm quando há movimento.',
            en: 'The lobby shows how many trainers are in the Realm when it’s busy.',
            es: 'El lobby muestra cuántos entrenadores hay en el Realm cuando hay movimiento.',
            fr: 'Le lobby indique combien de dresseurs sont dans le Realm quand il y a du monde.',
            zh: '當 Realm 有人氣時，大廳會顯示目前的訓練家人數。',
          },
          {
            pt: 'Jogar mini games com outro treinador na sala agora rende 25% a mais.',
            en: 'Playing mini games with another trainer in the room now pays 25% more.',
            es: 'Jugar minijuegos con otro entrenador en la sala ahora paga un 25 % más.',
            fr: 'Jouer aux mini-jeux avec un autre dresseur dans la salle rapporte maintenant 25 % de plus.',
            zh: '和其他訓練家在同一個房間玩小遊戲，獎勵增加 25%。',
          },
        ],
      },
      {
        title: { pt: 'Estampas', en: 'Stamps', es: 'Estampas', fr: 'Timbres', zh: '郵票' },
        notes: [
          {
            pt: 'Explore a cidade, visite bases, jogue e encontre outros treinadores para ganhar Estampas. As escondidas só revelam o que são depois de conquistadas.',
            en: 'Explore the town, visit bases, play and meet other trainers to earn Stamps. Hidden ones only reveal themselves once earned.',
            es: 'Explora la ciudad, visita bases, juega y encuentra a otros entrenadores para ganar Estampas. Las ocultas solo se revelan al conseguirlas.',
            fr: 'Explore la ville, visite des bases, joue et rencontre d’autres dresseurs pour gagner des Timbres. Les timbres cachés ne se révèlent qu’une fois gagnés.',
            zh: '探索城鎮、參觀基地、玩小遊戲和遇見其他訓練家，就能獲得郵票。隱藏郵票要到手後才會揭曉。',
          },
          {
            pt: 'Com 5, 12, 20, 30 e 38 Estampas você ganha móveis exclusivos, uma moldura e um título. O total aparece no cartão do treinador.',
            en: 'At 5, 12, 20, 30 and 38 Stamps you earn exclusive furniture, a frame and a title. Your total shows on your trainer card.',
            es: 'Con 5, 12, 20, 30 y 38 Estampas ganas muebles exclusivos, un marco y un título. El total aparece en tu tarjeta de entrenador.',
            fr: 'À 5, 12, 20, 30 et 38 Timbres, tu gagnes des meubles exclusifs, un cadre et un titre. Ton total s’affiche sur ta carte de dresseur.',
            zh: '收集到 5、12、20、30 和 38 枚郵票時，可以獲得專屬家具、頭像框和稱號。總數會顯示在訓練家卡片上。',
          },
        ],
      },
      {
        title: { pt: 'Recados do dia', en: 'Daily Errands', es: 'Recados del día', fr: 'Courses du jour', zh: '每日跑腿' },
        notes: [
          {
            pt: 'São três por dia, os mesmos para todo mundo. Colete cada um no mural da praça; terminar os três dá um bônus de ₽.',
            en: 'There are three a day, the same for everyone. Collect each one at the plaza board; finishing all three gives a ₽ bonus.',
            es: 'Son tres por día, los mismos para todos. Cobra cada uno en el tablón de la plaza; terminar los tres da un bono de ₽.',
            fr: 'Il y en a trois par jour, les mêmes pour tous. Récupère chacune au panneau de la place ; finir les trois donne un bonus de ₽.',
            zh: '每天三項，大家都一樣。到廣場佈告欄領取獎勵，全部完成還有額外的 ₽。',
          },
        ],
      },
      {
        title: { pt: 'Hora do Realm', en: 'Realm Hour', es: 'Hora del Realm', fr: 'Heure du Realm', zh: 'Realm 時刻' },
        notes: [
          {
            pt: 'Às 0h, 12h e 20h (UTC), o píer, o fliperama ou o café mudam por 15 minutos: Maré Alta, Chuva de Frutas ou Noite das Mesas, sempre com Estampas próprias.',
            en: 'At 00:00, 12:00 and 20:00 UTC, the pier, the arcade or the café change for 15 minutes: High Tide, Berry Storm or Table Night, each with its own Stamps.',
            es: 'A las 0:00, 12:00 y 20:00 UTC, el muelle, el arcade o el café cambian por 15 minutos: Marea Alta, Lluvia de Bayas o Noche de Mesas, siempre con Estampas propias.',
            fr: 'À 0 h, 12 h et 20 h UTC, la jetée, la salle d’arcade ou le café changent pendant 15 minutes : Marée Haute, Pluie de Baies ou Soirée Jeux, chacune avec ses Timbres.',
            zh: '每天 UTC 0:00、12:00 和 20:00，碼頭、遊樂場或咖啡館會變身 15 分鐘：大滿潮、樹果雨或桌遊之夜，各有專屬郵票。',
          },
          {
            pt: 'Na Maré Alta, peixes raros mordem mais. Uma faixa mostra a contagem regressiva e leva você até lá.',
            en: 'During High Tide, rare fish bite more often. A banner shows the countdown and takes you there.',
            es: 'En la Marea Alta, los peces raros pican más. Una franja muestra la cuenta regresiva y te lleva hasta allí.',
            fr: 'Pendant la Marée Haute, les poissons rares mordent plus souvent. Une bannière affiche le compte à rebours et t’y emmène.',
            zh: '大滿潮期間，稀有的魚更容易上鉤。橫幅會顯示倒數，並帶你前往現場。',
          },
        ],
      },
      {
        title: { pt: 'Cadeado do joystick na partida', en: 'Joystick padlock in the run', es: 'Candado del joystick en la partida', fr: 'Cadenas du joystick en partie', zh: '遊戲中的搖桿鎖頭' },
        notes: [
          {
            pt: 'Em telas de toque, um cadeado na caixa do seu Pokémon alterna entre o joystick fixo no canto e o que segue o dedo, em qualquer modo. A escolha fica salva e é a mesma de Ajustes → Controles.',
            en: 'On touchscreens, a padlock on your Pokémon’s box switches between the joystick fixed in its corner and the one that follows your finger, in every mode. The choice is saved and is the same one as in Settings → Controls.',
            es: 'En pantallas táctiles, un candado en el recuadro de tu Pokémon alterna entre el joystick fijo en su esquina y el que sigue tu dedo, en todos los modos. La elección se guarda y es la misma de Ajustes → Controles.',
            fr: 'Sur écran tactile, un cadenas sur l’encart de ton Pokémon alterne entre le joystick fixe dans son coin et celui qui suit ton doigt, dans tous les modes. Le choix est gardé et c’est le même que dans Réglages → Commandes.',
            zh: '在觸控螢幕上，寶可夢狀態框的鎖頭可在固定於角落的搖桿與跟隨手指的搖桿之間切換，所有模式皆可使用。選擇會保存，與「設定 → 操作」中的設定相同。',
          },
          {
            pt: 'A altura e a distância da borda do joystick fixo ficam em Ajustes → Controles.',
            en: 'The fixed joystick’s height and distance from the edge are in Settings → Controls.',
            es: 'La altura y la distancia al borde del joystick fijo están en Ajustes → Controles.',
            fr: 'La hauteur du joystick fixe et sa distance au bord se règlent dans Réglages → Commandes.',
            zh: '固定搖桿的高度與離邊緣的距離可在「設定 → 操作」調整。',
          },
        ],
      },
      {
        title: { pt: 'Correções visuais', en: 'Visual fixes', es: 'Correcciones visuales', fr: 'Corrections visuelles', zh: '畫面修正' },
        notes: [
          {
            pt: 'A barra do X Attack e do X Speed agora enche quando você pega outro com um ainda ativo. A duração sempre esteve certa, só a barra enganava.',
            en: 'The X Attack and X Speed bar now fills when you pick up another while one is still active. The duration was always right; only the bar was misleading.',
            es: 'La barra de X Attack y X Speed ahora se llena cuando recoges otro con uno aún activo. La duración siempre estuvo bien, solo la barra engañaba.',
            fr: 'La barre d’X Attack et d’X Speed se remplit maintenant quand tu en ramasses un autre alors qu’un est encore actif. La durée a toujours été bonne, seule la barre trompait.',
            zh: '在 X Attack 或 X Speed 仍生效時再撿到一個，效果條現在會填滿。持續時間一直是正確的，只是效果條顯示有誤。',
          },
          {
            pt: 'O marcador de Alfa fora da tela agora mostra um A, em vez de um símbolo que parecia um Ω.',
            en: 'The off-screen Alpha marker now shows an A instead of a symbol that looked like an Ω.',
            es: 'El marcador de Alfa fuera de la pantalla ahora muestra una A, en lugar de un símbolo que parecía una Ω.',
            fr: 'Le marqueur d’Alpha hors de l’écran affiche maintenant un A, au lieu d’un symbole qui ressemblait à un Ω.',
            zh: '畫面外的頭目標記現在顯示 A，不再是看起來像 Ω 的符號。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-08',
    title: { pt: 'Fim da tela preta e do mundo invisível', en: 'No more black screen or invisible world', es: 'Adiós a la pantalla negra y al mundo invisible', fr: 'Fini l’écran noir et le monde invisible', zh: '修正黑畫面與世界消失問題' },
    highlights: [
      {
        pt: 'Corrigimos a tela preta ao abrir o jogo no iPhone, iPad e Mac com Safari 26.',
        en: 'We fixed the black screen when opening the game on iPhone, iPad and Mac with Safari 26.',
        es: 'Corregimos la pantalla negra al abrir el juego en iPhone, iPad y Mac con Safari 26.',
        fr: 'Nous avons corrigé l’écran noir à l’ouverture du jeu sur iPhone, iPad et Mac avec Safari 26.',
        zh: '修正了在搭載 Safari 26 的 iPhone、iPad 和 Mac 上開啟遊戲時出現黑畫面的問題。',
      },
      {
        pt: 'Ao voltar para o jogo no iPhone, a tela não fica mais preta e o direcional volta a responder.',
        en: 'Coming back to the game on iPhone no longer leaves a black screen and a dead joystick.',
        es: 'Al volver al juego en iPhone, la pantalla ya no queda negra y el joystick vuelve a responder.',
        fr: 'En revenant au jeu sur iPhone, l’écran ne reste plus noir et le joystick répond de nouveau.',
        zh: '在 iPhone 上回到遊戲時，不會再出現黑畫面，搖桿也能正常操作。',
      },
      {
        pt: 'Uma imagem com defeito não faz mais o seu Pokémon e o mundo sumirem da tela.',
        en: 'A faulty image no longer makes your Pokémon and the world vanish from the screen.',
        es: 'Una imagen defectuosa ya no hace desaparecer a tu Pokémon y al mundo de la pantalla.',
        fr: 'Une image défectueuse ne fait plus disparaître ton Pokémon et le monde de l’écran.',
        zh: '圖片出錯時，你的寶可夢和世界不會再從畫面上消失。',
      },
      {
        pt: 'Em teclados AZERTY, o jogo agora mostra as teclas certas: Z Q S D.',
        en: 'On AZERTY keyboards, the game now shows the right keys: Z Q S D.',
        es: 'En teclados AZERTY, el juego ahora muestra las teclas correctas: Z Q S D.',
        fr: 'Sur les claviers AZERTY, le jeu affiche maintenant les bonnes touches : Z Q S D.',
        zh: '使用 AZERTY 鍵盤時，遊戲現在會顯示正確的按鍵：Z Q S D。',
      },
      {
        pt: 'Mew, Celebi e Jirachi agora têm garantia por azar: a chance sobe a cada final sem um mítico.',
        en: 'Mew, Celebi and Jirachi now have bad-luck protection: the chance rises with each finale without a mythical.',
        es: 'Mew, Celebi y Jirachi ahora tienen protección contra la mala suerte: la probabilidad sube con cada final sin un mítico.',
        fr: 'Mew, Celebi et Jirachi ont maintenant une protection contre la malchance : les chances montent à chaque finale sans Pokémon fabuleux.',
        zh: 'Mew、Celebi 和 Jirachi 現在有保底機制：每場沒有幻之寶可夢的決戰後，機率都會提高。',
      },
    ],
    changes: [
      {
        title: { pt: 'Garantia por azar dos míticos', en: 'Bad-luck protection for mythicals', es: 'Protección contra la mala suerte de los míticos', fr: 'Protection contre la malchance des fabuleux', zh: '幻之寶可夢保底機制' },
        notes: [
          {
            pt: 'Depois de 5 finais sem derrotar um mítico, a chance de ele aparecer junto do Mewtwo sobe a cada final, até ser garantida na 21ª. Enquanto faltar algum, o que aparece é sempre um que você ainda não capturou.',
            en: 'After 5 finales without beating a mythical, the chance of one joining Mewtwo rises with each finale, up to a sure thing on the 21st. While you still miss any, the one that comes is always one you have not captured.',
            es: 'Tras 5 finales sin derrotar a un mítico, la probabilidad de que aparezca junto a Mewtwo sube con cada final, hasta ser segura en la 21.ª. Mientras te falte alguno, siempre aparece uno que aún no capturaste.',
            fr: 'Après 5 finales sans battre de Pokémon fabuleux, les chances d’en voir un aux côtés de Mewtwo montent à chaque finale, jusqu’à être certaines à la 21e. Tant qu’il vous en manque, celui qui vient est toujours un que vous n’avez pas capturé.',
            zh: '連續 5 場決戰沒有打倒幻之寶可夢後，牠與 Mewtwo 一同出現的機率會逐場提高，第 21 場必定出現。只要還有缺少的，出現的一定是你尚未捕捉的那一隻。',
          },
        ],
      },
      {
        title: { pt: 'Tela preta ao abrir', en: 'Black screen on opening', es: 'Pantalla negra al abrir', fr: 'Écran noir à l’ouverture', zh: '開啟時黑畫面' },
        notes: [
          {
            pt: 'Desde a atualização de 05/11, o jogo podia ficar em tela preta ao abrir no Safari 26 e nos navegadores do iPhone e do iPad que usam o mesmo motor. Agora ele espera o idioma carregar antes de começar.',
            en: 'Since the 11/05 update, the game could stay on a black screen when opening on Safari 26 and on the iPhone and iPad browsers that share its engine. It now waits for the language to load before it starts.',
            es: 'Desde la actualización del 05/11, el juego podía quedarse en pantalla negra al abrir en Safari 26 y en los navegadores de iPhone y iPad que usan el mismo motor. Ahora espera a que cargue el idioma antes de empezar.',
            fr: 'Depuis la mise à jour du 05/11, le jeu pouvait rester sur un écran noir à l’ouverture sur Safari 26 et sur les navigateurs d’iPhone et d’iPad qui utilisent le même moteur. Il attend maintenant que la langue soit chargée avant de démarrer.',
            zh: '自 11/05 更新以來，遊戲在 Safari 26 以及使用相同引擎的 iPhone、iPad 瀏覽器上開啟時可能停留在黑畫面。現在遊戲會等語言載入完成後才開始。',
          },
        ],
      },
      {
        title: { pt: 'Voltar para o jogo no iPhone', en: 'Coming back to the game on iPhone', es: 'Volver al juego en iPhone', fr: 'Revenir au jeu sur iPhone', zh: '在 iPhone 上回到遊戲' },
        notes: [
          {
            pt: 'Ao minimizar e voltar, a tela podia ficar preta com o HUD visível e o direcional parado. Agora o jogo recusa as medidas erradas de tela, se ajusta sozinho e solta o direcional que tinha ficado preso.',
            en: 'After minimizing and coming back, the screen could stay black with the HUD showing and the joystick dead. The game now rejects wrong screen sizes, fixes itself and lets go of a joystick that got stuck.',
            es: 'Al minimizar y volver, la pantalla podía quedar negra con el HUD visible y el joystick sin responder. Ahora el juego rechaza las medidas de pantalla erróneas, se ajusta solo y suelta el joystick que se había quedado trabado.',
            fr: 'Après avoir réduit puis rouvert le jeu, l’écran pouvait rester noir avec le HUD visible et le joystick inactif. Le jeu refuse maintenant les mauvaises tailles d’écran, se corrige tout seul et relâche un joystick resté bloqué.',
            zh: '將遊戲縮小再回來時，畫面可能變黑，只剩介面顯示，搖桿也無法操作。現在遊戲會拒絕錯誤的螢幕尺寸、自動修正，並放開卡住的搖桿。',
          },
        ],
      },
      {
        title: { pt: 'Mundo invisível', en: 'Invisible world', es: 'Mundo invisible', fr: 'Monde invisible', zh: '世界消失' },
        notes: [
          {
            pt: 'Se uma imagem falhasse no meio da partida, o seu Pokémon, os inimigos e as árvores podiam sumir até fechar o jogo. Agora o jogo se recupera no quadro seguinte e tenta baixar a imagem de novo.',
            en: 'If an image failed mid-run, your Pokémon, the foes and the trees could vanish until you closed the game. The game now recovers on the next frame and tries to download the image again.',
            es: 'Si una imagen fallaba en plena partida, tu Pokémon, los enemigos y los árboles podían desaparecer hasta cerrar el juego. Ahora el juego se recupera en el siguiente cuadro e intenta descargar la imagen de nuevo.',
            fr: 'Si une image échouait en pleine partie, ton Pokémon, les ennemis et les arbres pouvaient disparaître jusqu’à la fermeture du jeu. Le jeu se rétablit maintenant dès l’image suivante et retélécharge l’image en cause.',
            zh: '如果圖片在遊戲途中出錯，你的寶可夢、敵人和樹木可能會消失，直到關閉遊戲為止。現在遊戲會在下一格畫面恢復，並重新下載該圖片。',
          },
        ],
      },
      {
        title: { pt: 'Teclados AZERTY', en: 'AZERTY keyboards', es: 'Teclados AZERTY', fr: 'Claviers AZERTY', zh: 'AZERTY 鍵盤' },
        notes: [
          {
            pt: 'As teclas sempre funcionaram pela posição, mas o jogo mostrava W A S D. Agora os controles e as dicas mostram o que está impresso no seu teclado.',
            en: 'The keys always worked by position, but the game showed W A S D. The controls and hints now show what’s printed on your keyboard.',
            es: 'Las teclas siempre funcionaron por su posición, pero el juego mostraba W A S D. Ahora los controles y las pistas muestran lo que está impreso en tu teclado.',
            fr: 'Les touches ont toujours fonctionné selon leur position, mais le jeu affichait W A S D. Les commandes et les astuces indiquent maintenant ce qui est imprimé sur ton clavier.',
            zh: '按鍵一直是依位置運作，但遊戲卻顯示 W A S D。現在操作設定和提示會顯示你鍵盤上印的按鍵。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-05',
    title: { pt: 'Poké Realm, a cidade online, e skins na Boutique', en: 'Poké Realm, the online town, and skins in the Boutique', es: 'Poké Realm, la ciudad en línea, y skins en la Boutique', fr: 'Poké Realm, la ville en ligne, et des skins à la Boutique', zh: 'Poké Realm 線上城鎮登場，精品服飾店上架皮膚' },
    highlights: [
      {
        pt: 'Chegou o Poké Realm, a cidade online do jogo: passeie como o seu parceiro, com o seu visual e a sua skin, pela praça, o café, o píer, o fliperama e o Bosque das Bases, em 10 cidades com nomes de cidades Pokémon. Fale por frases rápidas e emotes, monte um grupo de até 4 e entre junto pelo portal do Co-op ou da Arena. Toque em Realm no lobby (precisa de conta com @nome).',
        en: 'The Poké Realm is here, the game’s online town: walk around as your partner, in your look and your skin, through the plaza, the café, the pier, the arcade and the Secret Base Grove, in 10 cities named after Pokémon towns. Talk with quick chat and emotes, form a party of up to 4 and go in together through the Co-op or Arena portal. Tap Realm in the lobby (it needs an account with a @handle).',
        es: 'Llegó el Poké Realm, la ciudad en línea del juego: pasea como tu compañero, con tu estilo y tu skin, por la plaza, el café, el muelle, el arcade y el Bosque de Bases, en 10 ciudades con nombres de ciudades Pokémon. Habla con frases rápidas y emotes, arma un grupo de hasta 4 y entren juntos por el portal del Co-op o de la Arena. Toca Realm en el lobby (necesitas una cuenta con @nombre).',
        fr: 'Le Poké Realm arrive, la ville en ligne du jeu : promène-toi avec ton partenaire, ton look et ton skin, sur la place, au café, sur la jetée, à la salle d’arcade et au Bosquet des bases, dans 10 villes aux noms de villes Pokémon. Parle par phrases rapides et emotes, forme un groupe de 4 au plus et entrez ensemble par le portail de la Coop ou de l’Arène. Touche Realm dans le lobby (il faut un compte avec un @pseudo).',
        zh: 'Poké Realm 來了，這是遊戲的線上城鎮：以你的夥伴、穿著你的造型和皮膚，逛逛廣場、咖啡館、碼頭、遊樂場和秘密基地樹林，共有 10 座以寶可夢城鎮命名的城市。用快速對話和表情交流，組成最多 4 人的隊伍，一起從合作模式或競技場的傳送門出發。在大廳點 Realm 即可進入（需要有 @帳號名稱的帳號）。',
      },
      {
        pt: 'Todo treinador tem uma base secreta. Decore com os 160 móveis da Carpintaria do Bibarel, na praça do Kecleon e no Bosque, por ₽ ou gemas, escolha a entrada e quem pode entrar, e visite e curta as bases dos outros no Mural de bases.',
        en: 'Every trainer has a secret base. Furnish it from the 160 pieces at Bibarel’s Carpentry, on the Kecleon plaza and in the Grove, for ₽ or gems, pick its entrance and who may come in, and visit and like other trainers’ bases on the Base board.',
        es: 'Cada entrenador tiene una base secreta. Decórala con los 160 muebles de la Carpintería de Bibarel, en la plaza de Kecleon y en el Bosque, por ₽ o gemas, elige la entrada y quién puede entrar, y visita y dale like a las bases de los demás en el Mural de bases.',
        fr: 'Chaque dresseur a une base secrète. Meuble-la avec les 160 pièces de la Menuiserie de Bibarel, sur la place de Kecleon et au Bosquet, contre des ₽ ou des gemmes, choisis l’entrée et qui peut entrer, et visite et aime les bases des autres sur le Tableau des bases.',
        zh: '每位訓練家都有一座秘密基地。用 Bibarel的木工坊的 160 件家具來佈置（在 Kecleon 廣場和樹林裡都有，可用 ₽ 或寶石購買），選擇入口和誰能進來，還能在基地佈告欄參觀其他人的基地並按讚。',
      },
      {
        pt: 'Mini games: Pesca no Píer, Chuva de Frutas e Acerte o Diglett no fliperama, e Quatro em Linha e Duelo de Tipos nas mesas do café, contra outro treinador ou contra o bot. Eles pagam ₽ (até ₽ 2.000 por dia) e dão troféus para a base, que só se ganham jogando.',
        en: 'Mini games: Pier Fishing, Berry Rain and Whack-a-Diglett at the arcade, and Four in a Row and Type Duel at the café’s tables, against another trainer or the bot. They pay ₽ (up to ₽2,000 a day) and give trophies for your base that can only be earned.',
        es: 'Minijuegos: Pesca en el Muelle, Lluvia de Bayas y Golpea al Diglett en el arcade, y Cuatro en Línea y Duelo de Tipos en las mesas del café, contra otro entrenador o contra el bot. Pagan ₽ (hasta ₽ 2.000 por día) y dan trofeos para tu base que solo se ganan jugando.',
        fr: 'Mini-jeux : Pêche au Ponton, Pluie de Baies et Tape-Diglett à la salle d’arcade, et Puissance Quatre et Duel de Types aux tables du café, contre un autre dresseur ou le bot. Ils rapportent des ₽ (jusqu’à 2 000 ₽ par jour) et des trophées pour ta base, qui ne se gagnent qu’en jouant.',
        zh: '小遊戲：碼頭釣魚、遊樂場的樹果雨和敲敲 Diglett，還有咖啡館桌上的四子連線和屬性對決，可以和其他訓練家或機器人對戰。玩小遊戲能賺 ₽（每天最多 ₽2,000），還能贏得只能靠遊玩取得的基地獎盃。',
      },
      {
        pt: 'Skins na Boutique da Leavanny: 37 skins que redesenham o seu Pokémon em todos os estágios da linha, com shiny, como Charmander de Terno, Rayquaza Celestial e as estações Sakura, Outono e Inverno. Cada estação completa sai por 2.600 gemas, só até 18/11.',
        en: 'Skins in Leavanny’s Boutique: 37 skins that redraw your Pokémon in every stage of its line, shiny included, like Suited Charmander, Celestial Rayquaza and the Sakura, Autumn and Winter seasons. Each full season is 2,600 gems, only until Nov 18.',
        es: 'Skins en la Boutique de Leavanny: 37 skins que redibujan tu Pokémon en todas las etapas de su línea, con shiny, como Charmander de Traje, Rayquaza Celestial y las estaciones Sakura, Otoño e Invierno. Cada estación completa cuesta 2.600 gemas, solo hasta el 18/11.',
        fr: 'Des skins à la Boutique de Leavanny : 37 skins qui redessinent ton Pokémon à chaque stade de sa lignée, chromatique compris, comme Charmander en Costume, Rayquaza Céleste et les saisons Sakura, Automne et Hiver. Chaque saison complète coûte 2 600 gemmes, seulement jusqu’au 18/11.',
        zh: 'Leavanny 的精品服飾店上架皮膚：37 款皮膚重新繪製你的寶可夢，整條進化線每個階段都適用，異色也有，例如 Charmander 西裝、Rayquaza 天穹，以及櫻花、秋季與冬季系列。每個季節全系列 2,600 寶石，僅到 11/18。',
      },
      { pt: 'Partidas no modo infinito com mais de 4 horas agora entram no ranking: antes elas ficavam presas em "Sem conexão" para sempre.', en: 'Endless runs longer than 4 hours now make the ranking: they used to stay stuck on "Offline" forever.', es: 'Las partidas del modo infinito de más de 4 horas ahora entran en el ranking: antes se quedaban atascadas en "Sin conexión" para siempre.', fr: 'Les parties en mode infini de plus de 4 heures entrent maintenant au classement : avant, elles restaient bloquées sur « Hors ligne » pour toujours.', zh: '超過 4 小時的無盡模式對局現在會進入排行榜：之前它們會一直卡在「離線」。' },
    ],
    changes: [
      {
        title: { pt: 'Realm: amigos, móveis que funcionam e placares', en: 'Realm: friends, working furniture and leaderboards', es: 'Realm: amigos, muebles que funcionan y marcadores', fr: 'Realm : amis, meubles utilisables et classements', zh: 'Realm：好友、可互動的家具與排行榜' },
        notes: [
          {
            pt: 'Novo painel de Amigos no Realm (tecla F): veja quais amigos estão online, em que cidade e sala, e vá até eles com Ir até. Convide um amigo para a sua base com um toque. Só amigos que se seguem de volta veem onde você está, e dá para esconder isso.',
            en: 'New Friends panel in the Realm (F key): see which friends are online, in which city and room, and join them with Go to. Invite a friend to your base with one tap. Only friends who follow you back see where you are, and you can hide it.',
            es: 'Nuevo panel de Amigos en el Realm (tecla F): mira qué amigos están en línea, en qué ciudad y sala, y ve con ellos con Ir hacia. Invita a un amigo a tu base con un toque. Solo los amigos que te siguen de vuelta ven dónde estás, y puedes ocultarlo.',
          },
          {
            pt: 'Os móveis agora servem para algo: sente em cadeiras, sofás, pufes e nos bancos da cidade, deite na cama ou na rede, entre na banheira, acenda abajures, TVs e lareiras e toque música no jukebox, no piano ou na mesa de DJ. Todo mundo na sala vê.',
            en: 'Furniture does things now: sit on chairs, sofas, bean bags and the town’s benches, lie in a bed or a hammock, get in the tub, switch lamps, TVs and fireplaces on and play music on the jukebox, the piano or the DJ booth. Everyone in the room sees it.',
            es: 'Los muebles ahora sirven para algo: siéntate en sillas, sofás, puffs y en las bancas de la ciudad, acuéstate en la cama o la hamaca, métete en la bañera, enciende lámparas, televisores y chimeneas y pon música en la rocola, el piano o la cabina de DJ. Todos en la sala lo ven.',
          },
          {
            pt: 'Cada mini game ganhou um Placar do dia e da semana (tecla P, ou Ver placar no fim da rodada). Nos jogos de mesa, contam as vitórias contra outros treinadores.',
            en: 'Every mini game has a Leaderboard for the day and the week (P key, or See leaderboard at the end of a round). At the tables, wins against other trainers count.',
            es: 'Cada minijuego tiene un Marcador del día y de la semana (tecla P, o Ver marcador al final de la ronda). En las mesas cuentan las victorias contra otros entrenadores.',
          },
          {
            pt: 'No celular, entrar numa base com móveis perto da porta não prende mais o treinador, e o joystick desliza nos cantos. O botão de girar funciona em todos os móveis que o mostram: camas e tapetes giram, os outros viram para o outro lado.',
            en: 'On phones, entering a base with furniture next to the door no longer traps your trainer, and the joystick slides around corners. The turn button works on every piece that shows it: beds and rugs turn, the rest face the other way.',
            es: 'En el celular, entrar a una base con muebles junto a la puerta ya no atrapa a tu entrenador, y el joystick se desliza en las esquinas. El botón de girar funciona en todos los muebles que lo muestran: camas y alfombras giran, los demás miran al otro lado.',
          },
        ],
      },
      {
        title: { pt: 'Partidas mais leves e correções', en: 'Lighter runs and fixes', es: 'Partidas más ligeras y correcciones', fr: 'Parties plus légères et corrections', zh: '更流暢的遊戲與修正' },
        notes: [
          {
            pt: 'No modo infinito, a horda para de crescer em 1.200 inimigos: depois disso, cada inimigo novo é mais forte e vale mais (XP, ₽, itens e chance de shiny), em vez de vir em maior número. Partidas longas ficam bem mais leves, principalmente no celular.',
            en: 'In endless mode, the horde stops growing at 1,200 foes: past that, each new foe is tougher and worth more (EXP, ₽, items and shiny odds) instead of coming in greater numbers. Long runs get much lighter, especially on phones.',
            es: 'En el modo infinito, la horda deja de crecer en 1.200 enemigos: después de eso, cada enemigo nuevo es más fuerte y vale más (EXP, ₽, objetos y probabilidad de shiny), en vez de venir en mayor número. Las partidas largas se vuelven mucho más ligeras, sobre todo en el celular.',
          },
          {
            pt: 'Golpes de ondas, anéis e pulsos (como os do Toxtricity) ficaram muito mais leves de desenhar, principalmente no Modo leve.',
            en: 'Wave, ring and pulse moves (like Toxtricity’s) are much lighter to draw, especially in Lean mode.',
            es: 'Los movimientos de ondas, anillos y pulsos (como los de Toxtricity) son mucho más ligeros de dibujar, sobre todo en el Modo ligero.',
          },
          {
            pt: 'O jogo abre mais rápido: cada idioma, o Realm, a Arena e a Boutique só são baixados quando você precisa deles.',
            en: 'The game opens faster: each language, the Realm, the Arena and the Boutique only download when you need them.',
            es: 'El juego abre más rápido: cada idioma, el Realm, la Arena y la Boutique solo se descargan cuando los necesitas.',
          },
          {
            pt: 'O card do Protect, Needle Arm, Fly e Dig agora mostra quanto a proteção dura de verdade (no máximo metade da recarga), e a Light Clay e a Quick Claw avisam disso. Valeu ao frogknight no Discord!',
            en: 'Protect, Needle Arm, Fly and Dig’s cards now show how long the protection really lasts (at most half the cooldown), and Light Clay and Quick Claw say so. Thanks to frogknight on Discord!',
            es: 'La tarjeta de Protect, Needle Arm, Fly y Dig ahora muestra cuánto dura de verdad la protección (como máximo la mitad de la recarga), y Light Clay y Quick Claw lo avisan. ¡Gracias a frogknight en Discord!',
          },
          {
            pt: 'Durante a partida, a barra de espaço não aciona mais botões da tela nem rola a página.',
            en: 'During a run, the Space bar no longer presses on-screen buttons or scrolls the page.',
            es: 'Durante la partida, la barra espaciadora ya no presiona botones de la pantalla ni desplaza la página.',
          },
        ],
      },
      {
        title: { pt: 'Poké Realm', en: 'Poké Realm', es: 'Poké Realm', fr: 'Poké Realm', zh: 'Poké Realm' },
        notes: [
          {
            pt: 'No lobby, o botão Realm abre a escolha de cidade: são 10, de Pallet Town a Jubilife City, cada uma uma cópia da mesma vila com até 40 treinadores. Os amigos que estão passeando aparecem ali, e dá para ir direto até eles.',
            en: 'In the lobby, the Realm button opens the city picker: there are 10, from Pallet Town to Jubilife City, each a copy of the same town with up to 40 trainers. Friends who are walking around show there, and you can go straight to them.',
            es: 'En el lobby, el botón Realm abre la elección de ciudad: son 10, de Pallet Town a Jubilife City, cada una una copia del mismo pueblo con hasta 40 entrenadores. Los amigos que están paseando aparecen ahí, y puedes ir directo con ellos.',
          },
          {
            pt: 'Você chega na praça, com o portal do Co-op a oeste, o da Arena a leste, o mural e a porta do café. Pela estrada, a leste fica o píer, com o fliperama e a plataforma de pesca, e a oeste o Bosque das Bases.',
            en: 'You land on the plaza, with the Co-op portal to the west, the Arena’s to the east, the board and the café’s door. Down the road, the pier lies east, with the arcade and the fishing platform, and the Secret Base Grove west.',
            es: 'Llegas a la plaza, con el portal del Co-op al oeste, el de la Arena al este, el mural y la puerta del café. Por el camino, al este está el muelle, con el arcade y la plataforma de pesca, y al oeste el Bosque de Bases.',
          },
          {
            pt: 'Você anda como o seu parceiro, com os chapéus, o rastro, o título, a skin e o emote que usa. A conversa é só por frases rápidas e emotes, nunca texto livre, e cada um lê no próprio idioma. Toque num treinador para chamar para o grupo, silenciar ou denunciar.',
            en: 'You walk as your partner, wearing your hats, trail, title, skin and emote. Talk is quick chat and emotes only, never free text, and everyone reads it in their own language. Tap a trainer to invite them to your party, mute or report them.',
            es: 'Caminas como tu compañero, con los sombreros, el rastro, el título, la skin y el emote que usas. La charla es solo con frases rápidas y emotes, nunca texto libre, y cada uno la lee en su idioma. Toca a un entrenador para invitarlo al grupo, silenciarlo o denunciarlo.',
          },
          {
            pt: 'Grupos de até 4: o líder entra num portal e leva todo mundo para uma sala de Co-op ou da Arena.',
            en: 'Parties of up to 4: the leader walks into a portal and takes everyone to a Co-op or Arena room.',
            es: 'Grupos de hasta 4: el líder entra en un portal y lleva a todos a una sala de Co-op o de la Arena.',
          },
        ],
      },
      {
        title: { pt: 'Bases secretas e a Carpintaria do Bibarel', en: 'Secret bases and Bibarel’s Carpentry', es: 'Bases secretas y la Carpintería de Bibarel', fr: 'Bases secrètes et la Menuiserie de Bibarel', zh: '秘密基地與 Bibarel的木工坊' },
        notes: [
          {
            pt: 'Toda conta com @nome tem uma base secreta, com a entrada no alto da clareira do Bosque das Bases. O Sudowoodo explica tudo na primeira visita.',
            en: 'Every account with a @handle has a secret base, its entrance at the head of the Secret Base Grove’s clearing. Sudowoodo explains it all on your first visit.',
            es: 'Toda cuenta con @nombre tiene una base secreta, con la entrada en lo alto del claro del Bosque de Bases. Sudowoodo lo explica todo en la primera visita.',
          },
          {
            pt: 'Lá dentro, toque em ✎ para arrumar até 60 peças: móveis no chão, tapetes, enfeites sobre mesas e estantes, quadros na parede, papel de parede e piso. Escolha a entrada (caverna, árvore, arbusto ou areia) e quem pode entrar: todo mundo, só amigos ou ninguém.',
            en: 'Inside, tap ✎ to arrange up to 60 pieces: furniture on the floor, rugs, ornaments on tables and shelves, pictures on the wall, wallpaper and flooring. Pick the entrance (cave, tree, bush or sand) and who may come in: everyone, friends only or no one.',
            es: 'Adentro, toca ✎ para acomodar hasta 60 piezas: muebles en el piso, alfombras, adornos sobre mesas y estantes, cuadros en la pared, papel tapiz y piso. Elige la entrada (cueva, árbol, arbusto o arena) y quién puede entrar: todos, solo amigos o nadie.',
          },
          {
            pt: 'A Carpintaria do Bibarel fica no lote nordeste da praça do Kecleon, no lobby, e no Bosque das Bases: 160 móveis em 12 coleções estilo catálogo, 116 por ₽ e 44 por gemas.',
            en: 'Bibarel’s Carpentry stands on the Kecleon plaza’s north-east lot, in the lobby, and in the Secret Base Grove: 160 pieces in 12 catalog-style collections, 116 for ₽ and 44 for gems.',
            es: 'La Carpintería de Bibarel está en el lote noreste de la plaza de Kecleon, en el lobby, y en el Bosque de Bases: 160 muebles en 12 colecciones estilo catálogo, 116 por ₽ y 44 por gemas.',
          },
          {
            pt: 'Alguns móveis não estão à venda: o boneco de cada lendário que você capturou, os quadros dos lendários e os troféus dos mini games.',
            en: 'Some pieces aren’t for sale: a doll of each legendary you captured, the legendaries’ paintings and the mini games’ trophies.',
            es: 'Algunos muebles no están a la venta: el muñeco de cada legendario que capturaste, los cuadros de los legendarios y los trofeos de los minijuegos.',
          },
          {
            pt: 'No Mural de bases, veja as bases públicas mais curtidas, as mais novas e as dos amigos, entre para visitar e deixe uma curtida.',
            en: 'On the Base board, browse the most liked public bases, the newest and your friends’, walk in for a visit and leave a like.',
            es: 'En el Mural de bases, mira las bases públicas con más likes, las más nuevas y las de tus amigos, entra de visita y deja un like.',
          },
        ],
      },
      {
        title: { pt: 'Mini games', en: 'Mini games', es: 'Minijuegos', fr: 'Mini-jeux', zh: '小遊戲' },
        notes: [
          {
            pt: 'Pesca no Píer, na plataforma do fim do calçadão: segure para lançar, toque no "!" para fisgar e segure para puxar. São 12 Pokémon da água, com um Feebas raro e um Gyarados shiny mais raro ainda (e uma bota velha de vez em quando).',
            en: 'Pier Fishing, on the platform at the boardwalk’s end: hold to cast, tap at the "!" to hook and hold to reel. There are 12 Water Pokémon, with a rare Feebas and an even rarer shiny Gyarados (and an old boot now and then).',
            es: 'Pesca en el Muelle, en la plataforma al final del paseo: mantén para lanzar, toca en el "!" para enganchar y mantén para recoger. Son 12 Pokémon de agua, con un Feebas raro y un Gyarados shiny más raro aún (y una bota vieja de vez en cuando).',
          },
          {
            pt: 'No fliperama do píer, Chuva de Frutas (pegue as frutas e fuja dos Voltorb) e Acerte o Diglett. Um fliperama na sua base também joga os dois.',
            en: 'At the pier’s arcade, Berry Rain (catch the berries and dodge the Voltorb) and Whack-a-Diglett. An arcade cabinet in your base plays both too.',
            es: 'En el arcade del muelle, Lluvia de Bayas (atrapa las bayas y esquiva a los Voltorb) y Golpea al Diglett. Una máquina arcade en tu base también juega los dos.',
          },
          {
            pt: 'Nas duas mesas do café, Quatro em Linha e Duelo de Tipos (cartas de Fogo, Água e Planta com força, melhor de 3): sente com outro treinador, ou sozinho contra o bot, e quem estiver no café pode assistir. A Mesa de jogos (₽ 6.000) leva os dois para a sua base.',
            en: 'At the café’s two tables, Four in a Row and Type Duel (Fire, Water and Grass cards with a power, best of 3): sit down with another trainer, or alone against the bot, and anyone in the café can watch. The Game table (₽6,000) brings both to your base.',
            es: 'En las dos mesas del café, Cuatro en Línea y Duelo de Tipos (cartas de Fuego, Agua y Planta con fuerza, al mejor de 3): siéntate con otro entrenador, o solo contra el bot, y quien esté en el café puede mirar. La Mesa de juegos (₽ 6.000) lleva los dos a tu base.',
          },
          {
            pt: 'Cada partida paga ₽, até um teto por jogo e ₽ 2.000 por dia somando todos (no horário de Brasília); contra o bot, paga a metade. Recordes e vitórias dão troféus para a base, como a Placa do Magikarp Dourado, a Marreta de ouro e a Taça do Quatro em Linha.',
            en: 'Every game pays ₽, up to a cap per game and ₽2,000 a day across all of them (Brasília time); against the bot it pays half. Records and wins give trophies for your base, like the Golden Magikarp Plaque, the Golden Mallet and the Four in a Row cup.',
            es: 'Cada partida paga ₽, hasta un tope por juego y ₽ 2.000 por día sumando todos (hora de Brasilia); contra el bot paga la mitad. Récords y victorias dan trofeos para tu base, como la Placa del Magikarp Dorado, el Mazo dorado y la Copa del Cuatro en Línea.',
          },
        ],
      },
      {
        title: { pt: 'Skins', en: 'Skins', es: 'Skins', fr: 'Skins', zh: '皮膚' },
        notes: [
          {
            pt: 'A Boutique ganhou a aba Skins: escolha a linha, veja a skin andando em cada estágio (normal ou shiny) e prove no seu Pokémon antes de comprar. Uma compra vale para a linha toda.',
            en: 'The Boutique has a new Skins tab: pick a line, watch the skin walk on every stage (normal or shiny) and try it on your Pokémon before buying. One buy covers the whole line.',
            es: 'La Boutique tiene la pestaña Skins: elige la línea, mira la skin caminando en cada etapa (normal o shiny) y pruébala en tu Pokémon antes de comprar. Una compra vale para toda la línea.',
          },
          {
            pt: 'Na aba Visual, escolha uma skin por linha. Megas e outras formas (como o Groudon Primitivo) aparecem sem a skin. Seus colegas no co-op e na Arena veem a sua skin.',
            en: 'In the Look tab, pick one skin per line. Megas and other forms (like Primal Groudon) show without the skin. Your teammates in co-op and the Arena see your skin.',
            es: 'En la pestaña Estilo, elige una skin por línea. Las Megas y otras formas (como Groudon Primigenio) aparecen sin la skin. Tus compañeros en el co-op y en la Arena ven tu skin.',
          },
        ],
      },
      {
        title: { pt: 'Ranking', en: 'Ranking', es: 'Ranking' },
        notes: [
          { pt: 'O ranking aceitava partidas de até 4 horas, e uma partida infinita que passava disso nunca era enviada, nem o último ponto salvo antes das 4 horas. Agora o limite é de 8 horas, e uma partida que passar dele entra com o último ponto salvo que cabe.', en: 'The ranking took runs of up to 4 hours, and an endless run past that was never sent, not even its last save point before the 4 hours. The limit is now 8 hours, and a run past it joins with its last save point that fits.', es: 'El ranking aceptaba partidas de hasta 4 horas, y una partida infinita que pasaba de eso nunca se enviaba, ni siquiera su último punto guardado antes de las 4 horas. Ahora el límite es de 8 horas, y una partida que lo pase entra con su último punto guardado que quepa.' },
        ],
      },
      {
        title: { pt: 'Chuva de Frutas no celular', en: 'Berry Rain on phones', es: 'Lluvia de Bayas en el celular' },
        notes: [
          {
            pt: 'No celular, a Chuva de Frutas ganhou botões ← → para correr (embaixo da tela em pé, dos lados deitado), e o dedo não cobre mais o seu Pokémon nem as frutas. Os mini games também ficam maiores na tela do celular.',
            en: 'On phones, Berry Rain has ← → buttons to run (under the screen held upright, on the sides held sideways), so your finger no longer covers your Pokémon or the berries. The mini games also show bigger on phone screens.',
            es: 'En el celular, la Lluvia de Bayas tiene botones ← → para correr (debajo de la pantalla en vertical, a los lados en horizontal), y el dedo ya no tapa a tu Pokémon ni las bayas. Los minijuegos también se ven más grandes en la pantalla del celular.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-11-04',
    title: { pt: 'Correções e partidas longas mais leves', en: 'Fixes and lighter long runs', es: 'Correcciones y partidas largas más ligeras', fr: 'Correctifs et longues parties plus légères', zh: '修正與更順暢的長時間對局' },
    highlights: [
      { pt: 'Partidas longas no modo infinito ficaram mais leves: os efeitos dos golpes custam bem menos para desenhar, e o Modo leve corta ainda mais quando o aparelho aperta.', en: 'Long endless runs got lighter: move effects cost much less to draw, and Lean mode cuts even more when the device struggles.', es: 'Las partidas largas del modo infinito son más ligeras: los efectos de los movimientos cuestan mucho menos de dibujar, y el Modo ligero recorta aún más cuando el aparato no da abasto.', fr: 'Les longues parties en mode infini sont plus légères : les effets des capacités coûtent bien moins cher à dessiner, et le mode léger en retire encore plus quand l’appareil peine.', zh: '無盡模式的長時間對局更順暢了：招式特效的繪製成本大幅降低，裝置吃力時輕量模式也會再省下更多。' },
      { pt: 'A Super Rod agora puxa tudo do chão: Frutinhas Oran, moedas, Exp. Candies e as Poké Balls dos shinies também.', en: 'The Super Rod now reels in everything on the ground: Oran Berries, coins, Exp. Candies and the shinies’ Poké Balls too.', es: 'La Super Rod ahora atrae todo lo que hay en el suelo: Bayas Aranja, monedas, Exp. Candies y también las Poké Balls de los shinies.', fr: 'La Super Rod attire maintenant tout ce qui est au sol : Baies Oran, pièces, Exp. Candies et aussi les Poké Balls des chromatiques.', zh: '超級釣竿現在會把地上的東西全部拉過來：橙橙果、金幣、經驗糖果，還有異色寶可夢掉落的精靈球。' },
      { pt: 'Esquecer o item Metronome não apaga mais o golpe Metronome do Mew, e Pokémon grandes como Chesnaught passam pelos túneis do Subterrâneo.', en: 'Forgetting the Metronome item no longer wipes Mew’s Metronome move, and big Pokémon like Chesnaught fit through the Underground’s tunnels.', es: 'Olvidar el objeto Metronome ya no borra el movimiento Metronome de Mew, y los Pokémon grandes como Chesnaught pasan por los túneles del Subterráneo.', fr: 'Oublier l’objet Metronome n’efface plus la capacité Metronome de Mew, et les gros Pokémon comme Chesnaught passent dans les tunnels du Souterrain.', zh: '遺忘道具「節拍器」不會再連帶抹掉夢幻的招式「揮指」，像布里卡隆這樣的大型寶可夢也能通過地下區域的隧道了。' },
      { pt: 'Apertar Esc numa sala co-op não trava mais o site, e no celular a tela do jogo se refaz sozinha se ficar preta.', en: 'Pressing Esc in a co-op room no longer freezes the site, and on phones the game screen redraws itself if it goes black.', es: 'Presionar Esc en una sala cooperativa ya no congela el sitio, y en el celular la pantalla del juego se rehace sola si se pone negra.', fr: 'Appuyer sur Échap dans un salon coop ne fige plus le site, et sur mobile l’écran du jeu se redessine tout seul s’il devient noir.', zh: '在合作房間按 Esc 不會再讓網站卡住；在手機上，如果遊戲畫面變黑，它會自己重新繪製。' },
    ],
    changes: [
      {
        title: { pt: 'Partidas longas', en: 'Long runs', es: 'Partidas largas', fr: 'Longues parties', zh: '長時間對局' },
        notes: [
          { pt: 'Os efeitos dos golpes (Heat Wave, anéis, raios, explosões, Arc) e os números de dano agora são desenhados em lote, e não pixel por pixel: no fim de uma partida de duas horas, desenhar a tela custa de 20% a 40% menos, com a mesma aparência.', en: 'Move effects (Heat Wave, rings, spokes, bursts, Arc) and damage numbers are now drawn in batches instead of pixel by pixel: late in a two-hour run, drawing the screen costs 20% to 40% less, with the same look.', es: 'Los efectos de los movimientos (Heat Wave, anillos, rayos, explosiones, Arc) y los números de daño ahora se dibujan en lote y no píxel por píxel: al final de una partida de dos horas, dibujar la pantalla cuesta de un 20% a un 40% menos, con el mismo aspecto.' },
          { pt: 'No Modo leve, a horda comum deixa de mostrar as cores de veneno, queimadura e lentidão, os corredores perdem o rastro de velocidade e o relógio do Roar of Time sobre cada inimigo some. Chefes, Alfas e inimigos congelados ou atordoados continuam marcados.', en: 'In Lean mode, the regular horde stops showing poison, burn and slow tints, runners lose their speed lines and Roar of Time’s clock over each foe goes away. Bosses, Alphas and frozen or stunned foes stay marked.', es: 'En el Modo ligero, la horda común deja de mostrar los colores de veneno, quemadura y lentitud, los corredores pierden su estela de velocidad y desaparece el reloj de Roar of Time sobre cada enemigo. Los jefes, los Alfas y los enemigos congelados o aturdidos siguen marcados.' },
          { pt: 'Golpes que ficam a partida toda (auras, rastros, Raging Fury) lembravam cada inimigo que já tinham acertado, e essa lista só crescia. Agora ela esquece os que já podem ser acertados de novo.', en: 'Moves that last the whole run (auras, trails, Raging Fury) remembered every foe they had ever hit, and that list only grew. Now it forgets the ones that can already be hit again.', es: 'Los movimientos que duran toda la partida (auras, estelas, Raging Fury) recordaban a cada enemigo que habían golpeado, y esa lista solo crecía. Ahora olvida a los que ya pueden ser golpeados de nuevo.' },
          { pt: 'Com o jogo pausado e a aba em segundo plano, o jogo libera a memória de imagem e a refaz ao voltar, para o navegador não fechar a aba (e a partida) com tanta frequência.', en: 'While the game is paused and the tab is in the background, it frees its image memory and rebuilds it on return, so the browser closes the tab (and the run) less often.', es: 'Con el juego en pausa y la pestaña en segundo plano, el juego libera su memoria de imagen y la rehace al volver, para que el navegador no cierre la pestaña (y la partida) tan seguido.' },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
        notes: [
          { pt: 'A Super Rod puxava quase tudo, mas deixava no chão as Frutinhas Oran, as moedas, as Exp. Candies e as Poké Balls que os shinies soltam. Agora puxa tudo, menos uma escolha entre duas ou mais Mega Stones.', en: 'The Super Rod pulled in almost everything but left Oran Berries, coins, Exp. Candies and the Poké Balls shinies drop on the ground. Now it pulls in everything except a choice between two or more Mega Stones.', es: 'La Super Rod atraía casi todo, pero dejaba en el suelo las Bayas Aranja, las monedas, las Exp. Candies y las Poké Balls que sueltan los shinies. Ahora atrae todo, menos una elección entre dos o más Mega Stones.' },
          { pt: 'Metronome é ao mesmo tempo golpe e item. Esquecer o item também bloqueava o golpe, que ficava preso no Nv 1. Agora um não afeta o outro.', en: 'Metronome is both a move and an item. Forgetting the item also blocked the move, which stayed stuck at Lv 1. Now one doesn’t affect the other.', es: 'Metronome es a la vez movimiento y objeto. Olvidar el objeto también bloqueaba el movimiento, que se quedaba en el Nv 1. Ahora uno no afecta al otro.' },
          { pt: 'No Subterrâneo, Pokémon grandes como Chesnaught não passavam pelos túneis até as três salas redondas. Os túneis agora entram nas salas e qualquer Pokémon passa.', en: 'In the Underground, big Pokémon like Chesnaught couldn’t get through the tunnels to the three round rooms. The tunnels now reach into the rooms, and any Pokémon fits.', es: 'En el Subterráneo, los Pokémon grandes como Chesnaught no pasaban por los túneles hasta las tres salas redondas. Ahora los túneles entran en las salas y cualquier Pokémon pasa.' },
          { pt: 'As ruínas ficavam cinza por um instante quando despertavam. Agora a arte acesa carrega junto com a apagada.', en: 'The ruins turned grey for a moment when they woke up. Now their lit art loads together with the unlit one.', es: 'Las ruinas se ponían grises un instante al despertar. Ahora el arte encendido carga junto con el apagado.' },
          { pt: 'Numa sala co-op, Esc abria e fechava a janela de sair sem parar e travava o site. Agora Esc sai da sala na hora quando você está sozinho, e pergunta antes quando há mais alguém.', en: 'In a co-op room, Esc opened and closed the leave dialog endlessly and froze the site. Now Esc leaves at once when you’re alone, and asks first when someone else is there.', es: 'En una sala cooperativa, Esc abría y cerraba sin parar la ventana de salir y congelaba el sitio. Ahora Esc sale de la sala al instante cuando estás solo, y pregunta antes cuando hay alguien más.' },
          { pt: 'iPhone: a tela do jogo podia ficar preta (só o minimapa e os botões de golpe aparecendo) e o Pokémon parava de andar. Agora a tela se refaz sozinha, e um toque novo assume o direcional se o dedo anterior se perdeu.', en: 'iPhone: the game screen could go black (only the minimap and the move buttons showing) and the Pokémon stopped walking. Now the screen redraws itself, and a new touch takes over the joystick if the previous finger was lost.', es: 'iPhone: la pantalla del juego podía ponerse negra (solo se veían el minimapa y los botones de movimientos) y el Pokémon dejaba de caminar. Ahora la pantalla se rehace sola, y un toque nuevo toma el control si el dedo anterior se perdió.' },
          { pt: 'Erros raros de som (no iPhone) e de arte do lobby que não carregava não interrompem mais o jogo.', en: 'Rare sound errors (on iPhone) and lobby art that failed to load no longer interrupt the game.', es: 'Los errores raros de sonido (en iPhone) y el arte del lobby que no cargaba ya no interrumpen el juego.' },
        ],
      },
    ],
  },
  {
    date: '2026-11-03',
    title: { pt: 'Biomas, mapas e a Boutique da Leavanny', en: 'Biomes, maps and Leavanny’s Boutique', es: 'Biomas, mapas y la Boutique de Leavanny', fr: 'Biomes, cartes et la Boutique de Leavanny', zh: '區域、地圖與 Leavanny 的精品服飾店' },
    highlights: [
      { pt: 'O mapa virou uma colcha de nove biomas, como no Minecraft: andando, um termina e o outro começa, sem tela de carregamento. Quatro são novos: a praia da Rota 109, a Usina Elétrica, o deserto da Rota 111 e o Monte Chaminé.', en: 'The map is now a patchwork of nine biomes, Minecraft style: walk and one ends as the next begins, with no loading screen. Four are new: Route 109’s beach, the Power Plant, the Route 111 desert and Mt. Chimney.', es: 'El mapa ahora es un mosaico de nueve biomas, al estilo Minecraft: caminando, uno termina y empieza el siguiente, sin pantalla de carga. Cuatro son nuevos: la playa de la Ruta 109, la Central Energía, el desierto de la Ruta 111 y el Monte Cenizo.', fr: 'La carte est désormais un patchwork de neuf biomes, façon Minecraft : en marchant, l’un finit et le suivant commence, sans écran de chargement. Quatre sont nouveaux : la plage de la Route 109, la Centrale, le désert de la Route 111 et le Mont Chimnée.', zh: '地圖變成像 Minecraft 一樣的九個區域拼圖：走著走著，一個區域結束、下一個就開始，沒有讀取畫面。其中四個是新的：109號水路的海灘、無人發電廠、111號道路沙漠和煙囪山。' },
      { pt: 'Cada partida sorteia um tipo de mapa (Arquipélago, Cânion, Mata Fechada, Campo de Ruínas…), e o terreno combina com o seu Pokémon: Água surfa nos lagos, Voador plana sobre a água e Fantasma atravessa árvores e pedras.', en: 'Every run draws a kind of map (Archipelago, Canyon, Deep Forest, Ruins Field…), and the terrain suits your Pokémon: Water surfs the lakes, Flying glides over water and Ghost slips through trees and rocks.', es: 'Cada partida sortea un tipo de mapa (Archipiélago, Cañón, Bosque Cerrado, Campo de Ruinas…), y el terreno combina con tu Pokémon: Agua surfea en los lagos, Volador planea sobre el agua y Fantasma atraviesa árboles y rocas.', fr: 'Chaque partie tire un type de carte (Archipel, Canyon, Forêt dense, Champ de ruines…), et le terrain va avec ton Pokémon : Eau surfe sur les lacs, Vol plane au-dessus de l’eau et Spectre traverse arbres et rochers.', zh: '每局都會抽出一種地圖（群島、峽谷、茂密森林、遺跡原野……），地形也會配合你的寶可夢：水屬性在湖上衝浪，飛行屬性滑翔越過水面，幽靈屬性能穿過樹木和岩石。' },
      {
        pt: 'Zonas ocultas: em algumas partidas, uma entrada secreta aparece no mapa sem seta e sem aviso. Fique de olho em folhas que se mexem e pedras que brilham.',
        en: 'Hidden zones: in some runs, a secret way in shows up on the map with no arrow and no warning. Keep an eye out for rustling leaves and glinting rocks.',
        es: 'Zonas ocultas: en algunas partidas, una entrada secreta aparece en el mapa sin flecha y sin aviso. Atento a las hojas que se mueven y a las rocas que brillan.',
        fr: 'Zones cachées : dans certaines parties, une entrée secrète apparaît sur la carte sans flèche ni annonce. Guette les feuilles qui bougent et les rochers qui scintillent.',
        zh: '隱藏區域：在某些對局中，地圖上會出現沒有箭頭、也沒有提示的秘密入口。留意晃動的樹葉和閃光的岩石。',
      },
      { pt: 'Ranking co-op: Duplas, Trios e Squads ganharam quadros próprios, por dificuldade, hoje, na semana e no total, com filtro de amigos. Cada time aparece com os Pokémon de todo mundo.', en: 'Co-op rankings: Duos, Trios and Squads get their own boards, by difficulty, today, this week and all time, with a friends filter. Each team shows everyone’s Pokémon.', es: 'Ranking co-op: Dúos, Tríos y Escuadras tienen sus propias tablas, por dificultad, hoy, en la semana y en total, con filtro de amigos. Cada equipo aparece con los Pokémon de todos.', fr: 'Classements coop : les Duos, les Trios et les Escouades ont leurs propres classements, par difficulté, aujourd’hui, cette semaine et au total, avec un filtre d’amis. Chaque équipe montre les Pokémon de tout le monde.', zh: '合作排行榜：雙人、三人與四人小隊有了各自的排行榜，可依難度、今日、本週與總計查看，還能篩選好友。每支隊伍都會顯示所有人的寶可夢。' },
      { pt: 'Abriu a Boutique da Leavanny, na praça: compre gemas (cartão, Apple Pay, Google Pay ou Pix) e vista seu Pokémon com chapéus, um balão e rastros, em todo modo (runs, co-op, Dojo e Arena). Só visual, nunca poder.', en: 'Leavanny’s Boutique opened on the plaza: buy gems (card, Apple Pay, Google Pay or Pix) and dress your Pokémon in hats, a balloon and trails, in every mode (runs, co-op, the Dojo and the Arena). Looks only, never power.', es: 'Abrió la Boutique de Leavanny en la plaza: compra gemas (tarjeta, Apple Pay, Google Pay o Pix) y viste a tu Pokémon con sombreros, un globo y rastros, en todos los modos (partidas, cooperativo, el Dojo y la Arena). Solo estilo, nunca poder.', fr: 'La Boutique de Leavanny a ouvert sur la place : achète des gemmes (carte, Apple Pay, Google Pay ou Pix) et habille ton Pokémon de chapeaux, d’un ballon et de traînées, dans tous les modes (parties, coop, Dojo et Arène). Du style, jamais de puissance.', zh: 'Leavanny 的精品服飾店在廣場開張了：購買寶石（信用卡、Apple Pay、Google Pay 或 Pix），為你的寶可夢換上帽子、氣球和拖尾，每個模式都看得到（冒險、合作、道場和競技場）。只有外觀，絕不影響強度。' },
    ],
    changes: [
      {
        title: { pt: 'Biomas no mapa', en: 'Biomes on the map', es: 'Biomas en el mapa' },
        notes: [
          { pt: 'Os biomas não trocam mais com o relógio: cada região do mapa tem o seu, com várias telas de largura, e na divisa o chão se mistura aos poucos. O minimapa mostra as regiões em volta. A dificuldade e as fases continuam seguindo o relógio, onde quer que você esteja.', en: 'Biomes no longer change with the clock: each region of the map has its own, several screens across, and at the border the ground blends little by little. The minimap shows the regions around you. Difficulty and stages still follow the clock, wherever you are.', es: 'Los biomas ya no cambian con el reloj: cada región del mapa tiene el suyo, de varias pantallas de ancho, y en la frontera el suelo se mezcla poco a poco. El minimapa muestra las regiones a tu alrededor. La dificultad y las fases siguen el reloj, estés donde estés.' },
          { pt: 'Perto do início: Rota 1, Floresta de Viridian e a praia. Mais adiante: Monte Moon, a Usina Elétrica e o deserto. Lá longe: Monte Prateado, Monte Chaminé e a Torre de Lavender. Bem mais longe, todos se misturam.', en: 'Near the start: Route 1, Viridian Forest and the beach. Further out: Mt. Moon, the Power Plant and the desert. Far away: Mt. Silver, Mt. Chimney and Lavender Tower. Farther still, they all mix.', es: 'Cerca del inicio: Ruta 1, Bosque Verde y la playa. Más allá: Mt. Moon, la Central Energía y el desierto. Lejos: Monte Plateado, Monte Cenizo y la Torre Lavanda. Mucho más lejos, todos se mezclan.' },
          { pt: 'O terreno, os itens quebráveis e os pontos de interesse se vestem com o bioma de onde estão: palmeiras e conchas na praia, geradores, postes e tambores na usina, cactos e pirâmides no deserto, basalto, árvores queimadas e fontes termais no Monte Chaminé.', en: 'Terrain, breakables and points of interest dress for the biome they stand in: palms and shells on the beach, generators, power poles and drums at the Power Plant, cacti and pyramids in the desert, basalt, burnt trees and hot springs on Mt. Chimney.', es: 'El terreno, los objetos rompibles y los puntos de interés se visten con el bioma donde están: palmeras y conchas en la playa, generadores, postes y bidones en la central, cactus y pirámides en el desierto, basalto, árboles quemados y aguas termales en el Monte Cenizo.' },
          { pt: 'Eevee pende para Vaporeon na praia, Jolteon na usina e Flareon no Monte Chaminé, o Judgment do Arceus troca de placa em cada bioma novo e os ataques do mundo ganham jatos d’água, faíscas e bombas de lava.', en: 'Eevee leans towards Vaporeon on the beach, Jolteon at the Power Plant and Flareon on Mt. Chimney, Arceus’s Judgment switches plates in each new biome and the world’s attacks gain water spouts, sparks and lava bombs.', es: 'Eevee tiende a Vaporeon en la playa, Jolteon en la central y Flareon en el Monte Cenizo, el Judgment de Arceus cambia de tabla en cada bioma nuevo y los ataques del mundo ganan chorros de agua, chispas y bombas de lava.' },
          { pt: 'No co-op, cada um vê o nome e ouve a música do bioma onde está; o clima segue quem lidera o time.', en: 'In co-op, everyone sees the name and hears the music of the biome they stand in; the weather follows the team’s lead.', es: 'En cooperativo, cada uno ve el nombre y oye la música del bioma donde está; el clima sigue a quien lidera el equipo.' },
        ],
      },
      {
        title: { pt: 'Tipos de mapa', en: 'Kinds of map', es: 'Tipos de mapa', fr: 'Types de carte', zh: '地圖類型' },
        notes: [
          {
            pt: 'Arquipélago (como as Ilhas Sevii): lagos e canais por toda parte, ligados por faixas estreitas de terra. Cânion (como a Estrada Vitória): paredões e desfiladeiros com passagens apertadas. Mata Fechada (como a Floresta de Viridian): paredes de árvores formando trilhas. Campo de Ruínas (como as Ruínas de Alph): colunas antigas que barram os tiros inimigos. Planície Aberta: campo livre, com a horda vindo de todo lado.',
            en: 'Archipelago (like the Sevii Islands): lakes and channels everywhere, joined by narrow strips of land. Canyon (like Victory Road): rock walls and gorges with tight passes. Deep Forest (like Viridian Forest): walls of trees forming trails. Ruins Field (like the Ruins of Alph): ancient columns that block enemy shots. Open Plains: open country, with the horde coming from every side.',
            es: 'Archipiélago (como las Islas Sete): lagos y canales por todas partes, unidos por franjas estrechas de tierra. Cañón (como la Calle Victoria): paredes de roca y desfiladeros con pasos estrechos. Bosque Cerrado (como el Bosque Verde): muros de árboles que forman senderos. Campo de Ruinas (como las Ruinas Alfa): columnas antiguas que frenan los disparos enemigos. Llanura Abierta: campo libre, con la horda llegando por todos lados.',
            fr: 'Archipel (comme les Îles Sevii) : des lacs et des canaux partout, reliés par d’étroites bandes de terre. Canyon (comme la Route Victoire) : parois rocheuses et gorges aux passages serrés. Forêt dense (comme la Forêt de Jade) : des murs d’arbres qui forment des sentiers. Champ de ruines (comme les Ruines d’Alpha) : des colonnes anciennes qui arrêtent les tirs ennemis. Plaine ouverte : grand air, la horde arrive de partout.',
            zh: '群島（就像七島）：到處都是湖泊和水道，由狹窄的陸地相連。峽谷（就像冠軍之路）：岩壁與峽道，通道狹窄。茂密森林（就像常磐森林）：樹牆圍出一條條小徑。遺跡原野（就像阿爾夫遺跡）：古老的石柱能擋下敵人的射擊。開闊平原：一望無際，敵群從四面八方湧來。',
          },
          {
            pt: 'A placa do começo diz para quais tipos o mapa é bom, e a pausa mostra o mapa e como o seu Pokémon atravessa o terreno.',
            en: 'The sign at the start says which types the map is good for, and the pause menu shows the map and how your Pokémon crosses the terrain.',
            es: 'El cartel del inicio dice para qué tipos es bueno el mapa, y la pausa muestra el mapa y cómo tu Pokémon cruza el terreno.',
            fr: 'Le panneau du début dit pour quels types la carte est idéale, et la pause montre la carte et comment ton Pokémon traverse le terrain.',
            zh: '開場的告示牌會說明這張地圖適合哪些屬性，暫停選單則會顯示地圖，以及你的寶可夢如何穿越地形。',
          },
        ],
      },
      {
        title: { pt: 'Terreno e tipos', en: 'Terrain and types', es: 'Terreno y tipos', fr: 'Terrain et types', zh: '地形與屬性' },
        notes: [
          {
            pt: 'Pokémon do tipo Água agora surfam nos lagos mais rápido do que andam, deixando uma esteira. Voador (e quem tem Levitação) não atola na água nem escorrega no gelo. Gelo patina no gelo, mais rápido e sem escorregar. Fantasma atravessa árvores, arbustos, pedras, troncos, colunas e sebes; montanhas, paredões, torres e muros ainda barram. Em co-op, cada um atravessa do seu jeito.',
            en: 'Water-type Pokémon now surf the lakes faster than they walk, leaving a wake. Flying (and Levitate) never gets slowed in water nor slides on ice. Ice skates on ice, faster and without sliding. Ghost slips through trees, bushes, rocks, logs, columns and hedges; mountains, rock walls, towers and walls still stop it. In co-op, each player crosses their own way.',
            es: 'Los Pokémon de tipo Agua ahora surfean en los lagos más rápido de lo que caminan, dejando una estela. Volador (y quien tiene Levitación) no se frena en el agua ni resbala en el hielo. Hielo patina sobre el hielo, más rápido y sin resbalar. Fantasma atraviesa árboles, arbustos, rocas, troncos, columnas y setos; las montañas, paredes de roca, torres y muros todavía lo frenan. En co-op, cada uno cruza a su manera.',
            fr: 'Les Pokémon de type Eau surfent maintenant sur les lacs plus vite qu’ils ne marchent, en laissant un sillage. Vol (et Lévitation) ne ralentit plus dans l’eau et ne glisse plus sur la glace. Glace patine sur la glace, plus vite et sans glisser. Spectre traverse arbres, buissons, rochers, troncs, colonnes et haies ; montagnes, parois, tours et murs l’arrêtent toujours. En coop, chacun traverse à sa façon.',
            zh: '水屬性寶可夢現在在湖上衝浪比步行更快，還會留下水痕。飛行屬性（以及有飄浮特性的寶可夢）在水中不會減速，在冰上也不會打滑。冰屬性在冰上溜冰，更快且不打滑。幽靈屬性能穿過樹木、灌木、岩石、樹幹、石柱和樹籬；山、岩壁、塔和牆仍然擋得住。合作模式中，每位玩家都用自己的方式穿越。',
          },
        ],
      },
      {
        title: { pt: 'Zonas ocultas', en: 'Hidden zones', es: 'Zonas ocultas', fr: 'Zones cachées', zh: '隱藏區域' },
        notes: [
          {
            pt: 'Em mais ou menos uma partida a cada três, a entrada de uma zona oculta aparece logo à frente de onde você está indo, disfarçada de cenário. Não tem seta, aviso nem marca no minimapa: chegue perto para encontrá-la e fique na entrada para entrar.',
            en: 'In about one run in three, the way into a hidden zone shows up just ahead of where you’re heading, dressed as scenery. There’s no arrow, no warning and no mark on the minimap: walk up to it to find it, and stand in its way in to enter.',
            es: 'En más o menos una de cada tres partidas, la entrada a una zona oculta aparece justo delante de hacia donde vas, disfrazada de paisaje. No hay flecha, aviso ni marca en el minimapa: acércate para encontrarla y quédate en la entrada para entrar.',
            fr: 'Dans environ une partie sur trois, l’entrée d’une zone cachée apparaît juste devant là où tu vas, déguisée en décor. Pas de flèche, pas d’annonce ni de marque sur la mini-carte : approche-toi pour la trouver, et reste dans l’entrée pour y aller.',
            zh: '大約每三局就有一局，隱藏區域的入口會出現在你前進方向的前方，偽裝成風景。沒有箭頭、沒有提示，小地圖上也沒有標記：走近才能發現，站在入口就能進去。',
          },
          {
            pt: 'Na Gruta Oculta, a grama balança e um Audino (às vezes um Chansey ou um Blissey) sai dela, tímido e fugindo: derrote antes que ele volte para o mato. No fundo da clareira tem um item na grama: uma Poké Ball, uma pilha de ₽, um Rare Candy ou o item de evolução que falta ao seu Pokémon.',
            en: 'In the Hidden Grotto, the grass shakes and an Audino (sometimes a Chansey or a Blissey) pops out, shy and running: defeat it before it dives back in. At the back of the clearing an item lies in the grass: a Poké Ball, a pile of ₽, a Rare Candy or the evolution item your Pokémon is missing.',
            es: 'En la Gruta Oculta, la hierba se mueve y sale un Audino (a veces un Chansey o un Blissey), tímido y huyendo: derrótalo antes de que vuelva a la maleza. Al fondo del claro hay un objeto en la hierba: una Poké Ball, un montón de ₽, un Rare Candy o el objeto evolutivo que le falta a tu Pokémon.',
            fr: 'Dans la Grotte Cachée, les herbes bougent et un Audino (parfois un Chansey ou un Blissey) en sort, timide et en fuite : bats-le avant qu’il n’y retourne. Au fond de la clairière, un objet attend dans l’herbe : une Poké Ball, un tas de ₽, un Rare Candy ou l’objet d’évolution qui manque à ton Pokémon.',
            zh: '在隱藏洞穴裡，草叢晃動後會跑出 Audino（有時是 Chansey 或 Blissey），牠們很膽小、會逃跑：在牠躲回草叢前打倒牠。空地深處的草叢裡有一個道具：Poké Ball、一堆 ₽、Rare Candy，或你的寶可夢缺少的進化道具。',
          },
          {
            pt: 'No Subterrâneo, fique nos brilhos das paredes para cavar: Exp. Candy, Prism Sphere, Rare Candy, a pedra de evolução que falta ao seu Pokémon ou Old Amber com um ovo dentro. Cada escavação racha as paredes, e os Diglett só ficam um instante fora da toca.',
            en: 'In the Underground, stand at the glints in the walls to dig: Exp. Candy, a Prism Sphere, a Rare Candy, the evolution stone your Pokémon is missing or Old Amber with an egg inside. Every dig cracks the walls, and the Diglett only peek out of their holes for a moment.',
            es: 'En el Subsuelo, quédate en los destellos de las paredes para excavar: Exp. Candy, Prism Sphere, Rare Candy, la piedra evolutiva que le falta a tu Pokémon u Old Amber con un huevo dentro. Cada excavación agrieta las paredes, y los Diglett solo asoman un instante.',
            fr: 'Dans le Souterrain, reste sur les éclats des parois pour creuser : Exp. Candy, Prism Sphere, Rare Candy, la pierre d’évolution qui manque à ton Pokémon ou de l’Old Amber avec un œuf dedans. Chaque fouille fissure les parois, et les Diglett ne sortent de leur trou qu’un instant.',
            zh: '在地下通道裡，站在牆上的閃光處挖掘：Exp. Candy、Prism Sphere、Rare Candy、你的寶可夢缺少的進化石，或藏著蛋的 Old Amber。每挖一次牆壁就會龜裂，而 Diglett 只會探出洞口一下子。',
          },
          {
            pt: 'Em cerca de uma visita a cada três, um tufo de grama ou uma toca começa a brilhar: o Pokémon que sai dali é shiny com certeza, vale cinco vezes mais EXP e deixa uma Poké Ball, ₽ e uma chance de ovo.',
            en: 'In about one visit in three, a tuft of grass or a hole starts to sparkle: the Pokémon that comes out is a sure shiny, worth five times the EXP, and leaves a Poké Ball, ₽ and a shot at an egg.',
            es: 'En más o menos una de cada tres visitas, un mechón de hierba o un hoyo empieza a brillar: el Pokémon que sale es shiny seguro, vale cinco veces más EXP y deja una Poké Ball, ₽ y una posibilidad de huevo.',
            fr: 'Dans environ une visite sur trois, une touffe d’herbe ou un trou se met à scintiller : le Pokémon qui en sort est chromatique à coup sûr, vaut cinq fois plus d’EXP et laisse une Poké Ball, des ₽ et une chance d’œuf.',
            zh: '大約每三次造訪就有一次，會有一叢草或一個洞開始閃閃發光：從那裡出來的寶可夢一定是異色，經驗值是五倍，還會留下 Poké Ball、₽ 和獲得蛋的機會。',
          },
          {
            pt: 'A primeira vez que você entra em cada zona rende um Presente com um visual que não se compra: a moldura Gruta Oculta (verde-musgo, com folhas nos cantos) e o papel de parede Base Secreta (terra e esferas, como as bases do Subterrâneo). E tem medalha de ouro e título para quem encontrar todas.',
            en: 'The first time you step into each zone brings a Mystery Gift with a look no shop sells: the Hidden Grotto frame (moss green, with leaves in the corners) and the Secret Base wallpaper (earth and spheres, like the Underground’s bases). There’s also a gold medal and a title for finding them all.',
            es: 'La primera vez que entras en cada zona trae un Regalo con un estilo que no se vende: el marco Gruta Oculta (verde musgo, con hojas en las esquinas) y el fondo Base Secreta (tierra y esferas, como las bases del Subsuelo). Y hay medalla de oro y título para quien las encuentre todas.',
            fr: 'La première fois que tu entres dans chaque zone, un Cadeau Mystère t’offre un style qu’aucune boutique ne vend : le cadre Grotte Cachée (vert mousse, des feuilles dans les coins) et le fond Base Secrète (terre et sphères, comme les bases du Souterrain). Et il y a une médaille d’or et un titre pour qui les trouve toutes.',
            zh: '第一次進入每個區域，會獲得一份神秘禮物，裡面是商店買不到的外觀：隱藏洞穴邊框（苔綠色，四角有樹葉）與秘密基地桌布（泥土與寶珠，就像地下通道的基地）。找到所有區域還能獲得金牌與稱號。',
          },
        ],
      },
      {
        title: { pt: 'Boutique da Leavanny', en: 'Leavanny’s Boutique', es: 'Boutique de Leavanny', fr: 'La Boutique de Leavanny', zh: 'Leavanny 的精品服飾店' },
        notes: [
          { pt: 'A Leavanny, que costura roupas com folhas, abriu uma Boutique no noroeste da praça do Kecleon. Fale com ela (ou use o botão Boutique na loja do Kecleon) para abrir as abas Loja e Visual. Na Loja você compra pacotes de gemas, com bônus nos maiores, em reais ou em dólares: cartão, Apple Pay e Google Pay, e Pix para quem paga em reais. As gemas ficam na sua conta.', en: 'Leavanny, who sews clothes out of leaves, opened a Boutique on the north-west side of Kecleon’s plaza. Talk to her (or use the Boutique button in Kecleon’s shop) to open the Shop and Look tabs. In the Shop you buy gem packs, with a bonus on the bigger ones, in reais or dollars: card, Apple Pay and Google Pay, plus Pix when paying in reais. Gems stay on your account.', es: 'Leavanny, que cose ropa con hojas, abrió una Boutique en el noroeste de la plaza de Kecleon. Habla con ella (o usa el botón Boutique en la tienda de Kecleon) para abrir las pestañas Tienda y Estilo. En la Tienda compras paquetes de gemas, con bono en los más grandes, en reales o dólares: tarjeta, Apple Pay y Google Pay, y Pix si pagas en reales. Las gemas quedan en tu cuenta.' },
          { pt: 'Com gemas você compra visuais: chapéus e um balão que o seu Pokémon veste, além de rastros, títulos e placas para o nome e a barra de HP. Antes de comprar, experimente: a prévia mostra o seu parceiro usando o item. Nenhum visual muda o jogo.', en: 'Gems buy looks: hats and a balloon your Pokémon wears, plus trails, titles and plates for your name and HP bar. Try before you buy: the preview shows your partner wearing the item. No look changes the game.', es: 'Con gemas compras estilos: sombreros y un globo que tu Pokémon viste, además de rastros, títulos y placas para tu nombre y tu barra de HP. Pruébalos antes de comprar: la vista previa muestra a tu compañero usándolos. Ningún estilo cambia el juego.' },
          { pt: 'Na aba Visual (também no Cartão de Treinador) você escolhe o que usar em cada parte. O visual fica salvo na sua conta e aparece em todo modo: nas runs, no Dojo, no modo Lenda, no co-op e na Arena, onde o time e os rivais também veem. Serve em todos os Pokémon que você pode jogar, Megas inclusive.', en: 'In the Look tab (also on your Trainer Card) you choose what to wear in each slot. Your look is saved to your account and shows in every mode: runs, the Dojo, Legend mode, co-op and the Arena, where your team and rivals see it too. It fits every Pokémon you can play, Megas included.', es: 'En la pestaña Estilo (también en tu Tarjeta de Entrenador) eliges qué usar en cada parte. Tu estilo queda guardado en tu cuenta y aparece en todos los modos: partidas, el Dojo, el modo Leyenda, el cooperativo y la Arena, donde tu equipo y tus rivales también lo ven. Le queda a todos los Pokémon que puedes jugar, Megas incluidas.' },
          { pt: 'Na Arena ainda tem efeitos de entrada, nocaute e gol, e emotes: aperte B (ou toque na carinha), e uma vitória mostra a pose dele na tela final. Gemas também vêm jogando (a primeira partida do dia de 5 minutos ou mais, cinco dias de jogo na mesma semana e a Arena, até um limite por dia) e apoiando no Patreon, e o pacote de boas-vindas, um por conta, traz o dobro de gemas pelo preço do menor.', en: 'The Arena also has entrance, knockout and goal effects, and emotes: press B (or tap the smiley), and a win shows its pose on the end screen. Gems also come from playing (the day’s first run of 5 minutes or more, five days of play in the same week, and the Arena, up to a daily limit) and supporting on Patreon, and the Welcome Pack, one per account, brings twice the gems for the smallest pack’s price.', es: 'En la Arena también hay efectos de entrada, nocaut y gol, y emotes: pulsa B (o toca la carita), y una victoria muestra su pose en la pantalla final. También ganas gemas jugando (la primera partida del día de 5 minutos o más, cinco días de juego en la misma semana y la Arena, con un límite por día) y apoyando en Patreon, y el paquete de bienvenida, uno por cuenta, trae el doble de gemas por el precio del más pequeño.' },
        ],
      },
      {
        title: { pt: 'Ranking co-op', en: 'Co-op rankings', es: 'Ranking co-op', fr: 'Classements coop', zh: '合作排行榜' },
        notes: [
          { pt: 'O Ranking tem um lado Co-op, ao lado de Padrão e Lendário: escolha Duplas, Trios ou Squads, a dificuldade e o período. Cada time (as mesmas contas) aparece uma vez, com a melhor partida, o tempo e se venceu ou desmaiou. Toque num treinador para ver o perfil.', en: 'The Ranking has a Co-op side, next to Standard and Legendary: pick Duos, Trios or Squads, the difficulty and the period. Each team (the same accounts) shows once, with its best run, its time and whether it won or wiped. Tap a trainer to see their profile.', es: 'El Ranking tiene un lado Co-op, junto a Estándar y Legendario: elige Dúos, Tríos o Escuadras, la dificultad y el período. Cada equipo (las mismas cuentas) aparece una vez, con su mejor partida, el tiempo y si ganó o cayó. Toca un entrenador para ver su perfil.' },
          { pt: 'Desafio co-op do dia: no Desafio do dia, a aba Co-op mostra a dificuldade de hoje, os melhores times e o botão Jogar em co-op, que abre uma sala já com o desafio ligado. Um ranking para cada tamanho de time, sem fitas.', en: 'Daily co-op challenge: on the Daily Challenge screen, the Co-op tab shows today’s difficulty, the best teams and a Play co-op button that opens a room with the challenge already on. One board per team size, no ribbons.', es: 'Desafío co-op del día: en el Desafío del día, la pestaña Co-op muestra la dificultad de hoy, los mejores equipos y el botón Jugar en co-op, que abre una sala con el desafío ya activado. Una tabla por tamaño de equipo, sin cintas.' },
          { pt: 'As partidas co-op passam a entrar no ranking: quem joga sozinho numa sala não entra, e as partidas da Arena continuam no ranking da Arena.', en: 'Co-op runs now count for the rankings: a room of one doesn’t, and Arena matches stay on the Arena’s own ranking.', es: 'Las partidas co-op ahora entran en el ranking: quien juega solo en una sala no entra, y las partidas de la Arena siguen en el ranking de la Arena.' },
        ],
      },
      {
        title: { pt: 'Dojo', en: 'Dojo', es: 'Dojo', fr: 'Dojo', zh: '道館' },
        notes: [
          { pt: 'Nova prateleira Duo na aba Golpes do Dojo, com todos os golpes de dupla (Fire Pledge, Fusion Flare, Nightmare…). Como numa partida, só dá para levar um por vez.', en: 'New Duo shelf on the Dojo’s Moves tab, with every duo move (Fire Pledge, Fusion Flare, Nightmare…). As in a run, you can carry only one at a time.', es: 'Nuevo estante Dúo en la pestaña Movimientos del Dojo, con todos los movimientos dúo (Fire Pledge, Fusion Flare, Nightmare…). Como en una partida, solo puedes llevar uno a la vez.' },
          { pt: 'A aba Forma do Dojo ganhou a Mega Evolução: escolha a Mega (ou nenhuma) e aperte MEGA na forma final. A Mega dura e recarrega como numa partida, então o medidor de DPS mostra o dano real.', en: 'The Dojo’s Form tab now has Mega Evolution: pick the Mega (or none) and press MEGA on the final form. The Mega lasts and recharges as in a run, so the DPS meter shows the real damage.', es: 'La pestaña Forma del Dojo ahora tiene Megaevolución: elige la Mega (o ninguna) y pulsa MEGA en la forma final. La Mega dura y se recarga como en una partida, así que el medidor de DPS muestra el daño real.' },
          { pt: 'As duas novidades do Dojo são do Lucas-BRT, que mandou o código pelo GitHub do jogo. Valeu, Lucas!', en: 'Both Dojo additions come from Lucas-BRT, who sent the code through the game’s GitHub. Thanks, Lucas!', es: 'Las dos novedades del Dojo son de Lucas-BRT, que envió el código por el GitHub del juego. ¡Gracias, Lucas!', fr: 'Ces deux nouveautés du Dojo viennent de Lucas-BRT, qui a envoyé le code via le GitHub du jeu. Merci, Lucas !', zh: '道館的這兩項新功能來自 Lucas-BRT，他透過遊戲的 GitHub 提交了程式碼。謝謝你，Lucas！' },
        ],
      },
      {
        title: { pt: 'Itens', en: 'Items', es: 'Objetos', fr: 'Objets', zh: '道具' },
        notes: [
          { pt: 'Três itens novos caem de Item Balls, mato alto, árvores de berry e inimigos, e funcionam como o Exp. Share para outras coisas: Coin Case puxa o ₽, Berry Pouch puxa as Oran Berries e Super Rod puxa os itens do chão. Sugestão da comunidade no Discord.', en: 'Three new items drop from Item Balls, tall grass, berry trees and foes, and work like Exp. Share for other things: Coin Case pulls the ₽, Berry Pouch pulls the Oran Berries and Super Rod pulls the items on the ground. A community suggestion from Discord.', es: 'Tres objetos nuevos salen de Item Balls, hierba alta, árboles de bayas y enemigos, y funcionan como el Exp. Share para otras cosas: Coin Case atrae el ₽, Berry Pouch atrae las Oran Berries y Super Rod atrae los objetos del suelo. Sugerencia de la comunidad en Discord.' },
        ],
      },
      {
        title: { pt: 'Habilidades', en: 'Abilities', es: 'Habilidades', fr: 'Talents', zh: '特性' },
        notes: [
          { pt: 'Um golpe que a sua habilidade fortalece (Sharpness nos cortantes, Iron Fist nos socos, Torrent nos de Água, Adaptability nos do seu tipo…) mostra o ícone da habilidade no canto: nos slots da tela, nos cards de nível e no menu de pausa. O card do golpe diz qual habilidade age nele.', en: 'A move your Ability boosts (Sharpness on slicing moves, Iron Fist on punches, Torrent on Water moves, Adaptability on your own types…) shows the Ability’s icon in its corner: on the screen’s slots, the level-up cards and the pause menu. The move’s card says which Ability powers it.', es: 'Un movimiento que tu habilidad potencia (Sharpness en los cortantes, Iron Fist en los puñetazos, Torrent en los de Agua, Adaptability en los de tu tipo…) muestra el ícono de la habilidad en la esquina: en los espacios de la pantalla, las cartas de nivel y el menú de pausa. La carta del movimiento dice qué habilidad actúa en él.' },
          { pt: 'Sharpness (Oshawott, Treecko, Ralts e outros) agora fortalece Aqua Cutter, Liquidation, Trailblaze e Leaf Storm, as evoluções de Water Shuriken, Razor Shell, Leaf Blade e Razor Leaf, e também Sacred Sword e Fury Cutter. Antes evoluir um golpe cortante tirava o bônus.', en: 'Sharpness (Oshawott, Treecko, Ralts and others) now boosts Aqua Cutter, Liquidation, Trailblaze and Leaf Storm, the evolutions of Water Shuriken, Razor Shell, Leaf Blade and Razor Leaf, and also Sacred Sword and Fury Cutter. Before, evolving a slicing move lost the bonus.', es: 'Sharpness (Oshawott, Treecko, Ralts y otros) ahora potencia Aqua Cutter, Liquidation, Trailblaze y Leaf Storm, las evoluciones de Water Shuriken, Razor Shell, Leaf Blade y Razor Leaf, y también Sacred Sword y Fury Cutter. Antes evolucionar un movimiento cortante quitaba el bono.' },
          { pt: 'O mesmo vale para as outras habilidades de tipo de golpe: Jaw Lock conta como mordida (Strong Jaw), Superpower, Dynamic Punch, Focus Punch e Meteor Mash como soco (Iron Fist), e Alluring Voice, Burning Jealousy, Giga Drain, Echoed Voice, Snarl e Sparkling Aria como som (Liquid Voice, Punk Rock).', en: 'The same goes for the other move-kind Abilities: Jaw Lock counts as a bite (Strong Jaw), Superpower, Dynamic Punch, Focus Punch and Meteor Mash as punches (Iron Fist), and Alluring Voice, Burning Jealousy, Giga Drain, Echoed Voice, Snarl and Sparkling Aria as sound moves (Liquid Voice, Punk Rock).', es: 'Lo mismo vale para las otras habilidades de tipo de movimiento: Jaw Lock cuenta como mordisco (Strong Jaw), Superpower, Dynamic Punch, Focus Punch y Meteor Mash como puñetazo (Iron Fist), y Alluring Voice, Burning Jealousy, Giga Drain, Echoed Voice, Snarl y Sparkling Aria como sonido (Liquid Voice, Punk Rock).' },
          { pt: 'Swablu e Altaria trocam Cute Charm por Cloud Nine, a habilidade oculta deles nos jogos principais: chuva, sol, areia e neve não desgastam mais o seu HP e não deixam os golpes dos inimigos mais fortes. Os ataques do mundo continuam acertando. Ideia do Bluclair no Discord.', en: 'Swablu and Altaria swap Cute Charm for Cloud Nine, their Hidden Ability in the main games: rain, sun, sand and snow no longer wear your HP down or make foes’ hits stronger. The world’s attacks still land. An idea from Bluclair on Discord.', es: 'Swablu y Altaria cambian Cute Charm por Cloud Nine, su habilidad oculta en los juegos principales: la lluvia, el sol, la arena y la nieve ya no desgastan tu HP ni hacen más fuertes los golpes de los enemigos. Los ataques del mundo siguen acertando. Idea de Bluclair en Discord.' },
        ],
      },
      {
        title: { pt: 'Minimapa', en: 'Minimap', es: 'Minimapa', fr: 'Mini-carte', zh: '小地圖' },
        notes: [
          { pt: 'Ao ver “Um Pokémon shiny apareceu!”, olhe o minimapa: o shiny é a estrela dourada piscando. Fora do alcance do mapa, ela fica na borda, apontando para onde ele está, como o chefe e os Alfas. Ideia do Zozup no Discord.', en: 'When you see “A shiny Pokémon appeared!”, check the minimap: the shiny is the blinking gold star. Out of the map’s range, it sits on the rim pointing where it is, like the boss and the Alphas. Idea by Zozup on Discord.', es: 'Cuando veas “¡Apareció un Pokémon shiny!”, mira el minimapa: el shiny es la estrella dorada que parpadea. Fuera del alcance del mapa, queda en el borde apuntando hacia donde está, como el jefe y los Alfa. Idea de Zozup en Discord.' },
        ],
      },
      {
        title: { pt: 'Balanceamento', en: 'Balance', es: 'Balance', fr: 'Équilibrage', zh: '平衡調整' },
        notes: [
          { pt: 'Protect e Needle Arm deixavam você intocável para sempre: com Light Clay e Quick Claw no máximo (e um Pokémon rápido como Mew ou Mewtwo), a bolha durava mais do que a recarga e voltava antes de estourar. Agora a proteção dura no máximo metade da recarga do golpe, então sempre sobra uma janela para os inimigos acertarem. Valeu ao Kitiara no Discord pelo aviso.', en: 'Protect and Needle Arm could keep you untouchable forever: with Light Clay and Quick Claw maxed (and a fast Pokémon like Mew or Mewtwo), the bubble lasted longer than the cooldown and came back before it popped. Now the protection lasts at most half the move’s cooldown, so there’s always a window for foes to land a hit. Thanks to Kitiara on Discord for the report.', es: 'Protect y Needle Arm podían dejarte intocable para siempre: con Light Clay y Quick Claw al máximo (y un Pokémon rápido como Mew o Mewtwo), la burbuja duraba más que la recarga y volvía antes de romperse. Ahora la protección dura como máximo la mitad de la recarga del movimiento, así que siempre queda una ventana para que los enemigos acierten. Gracias a Kitiara en Discord por el aviso.' },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
        notes: [
          { pt: 'Um TM equipado na Loja do Kecleon sai do primeiro chefe derrotado no lugar do TM dele (é assim que ele chega na partida). A tela, porém, adivinhava quem o deixou pelo golpe: com Iron Head equipado, derrotar o Onix dizia "Registeel deixou um TM!", e um TM só da loja (como o Pay Day) aparecia como achado no chão. Agora ela diz que é o seu TM da loja.', en: 'A TM armed at the Kecleon Shop comes out of the first boss you defeat, in place of that boss’s own TM (that’s how it reaches the run). The screen, though, guessed who left it from the move: with Iron Head armed, defeating Onix said "Registeel left a TM!", and a shop-only TM (like Pay Day) showed up as found on the ground. Now it says it’s your shop TM.', es: 'Una MT equipada en la Tienda de Kecleon sale del primer jefe que derrotas, en lugar de la MT de ese jefe (así llega a la partida). Pero la pantalla adivinaba quién la dejó por el movimiento: con Iron Head equipado, derrotar a Onix decía "¡Registeel dejó una MT!", y una MT solo de la tienda (como Pay Day) aparecía como encontrada en el suelo. Ahora dice que es tu MT de la tienda.' },
          { pt: 'Fly não deixa mais o Pokémon invencível para sempre: com muita Light Clay e recarga curta, um pouso emendava no voo seguinte e nada acertava. Agora o tempo no ar (e o do Dig embaixo da terra), somado à proteção do pouso, cobre no máximo metade da recarga, e o Fly tem recarga mínima de 2 s, como o Dig. Builds comuns não mudam. Valeu pelo aviso no Discord!', en: 'Fly no longer makes your Pokémon invincible forever: with lots of Light Clay and a short cooldown, one landing ran into the next takeoff and nothing could hit you. Now the time in the air (and Dig’s time underground), plus the landing’s protection, covers at most half the cooldown, and Fly has a 2 s minimum cooldown, like Dig. Ordinary builds don’t change. Thanks for the report on Discord!', es: 'Fly ya no deja al Pokémon invencible para siempre: con mucha Light Clay y recarga corta, un aterrizaje se encadenaba con el siguiente vuelo y nada te golpeaba. Ahora el tiempo en el aire (y el de Dig bajo tierra), sumado a la protección del aterrizaje, cubre como máximo la mitad de la recarga, y Fly tiene una recarga mínima de 2 s, como Dig. Las builds comunes no cambian. ¡Gracias por el aviso en Discord!' },
        ],
      },
    ],
  },
  {
    date: '2026-11-01',
    title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
    highlights: [
      { pt: 'O jogo não fica mais parado na tela (só o minimapa se mexendo) depois de voltar de outro app ou de tocar em Voltar e escolher ficar. Se acontecer, pausar e continuar refaz a tela.', en: 'The game no longer freezes on screen (only the minimap moving) after coming back from another app, or after pressing Back and choosing to stay. If it ever does, pausing and resuming rebuilds the screen.', es: 'El juego ya no se queda congelado en pantalla (solo el minimapa moviéndose) al volver de otra app, o al tocar Atrás y elegir quedarte. Si pasa, pausar y continuar rehace la pantalla.', fr: 'Le jeu ne reste plus figé à l’écran (seule la mini-carte bouge) au retour d’une autre appli, ou après avoir appuyé sur Retour et choisi de rester. Si ça arrive, mettre en pause puis reprendre refait l’écran.', zh: '從其他應用程式返回，或按下返回鍵後選擇留下時，畫面不會再卡住（只剩小地圖在動）。若仍發生，暫停後繼續即可重新繪製畫面。' },
      { pt: 'No fim de partidas longas (Torre, neblina, Arceus) o jogo usa bem menos memória de imagem, para não fechar sozinho no celular. No iPhone, com pouca memória, o cenário e a praça não dão mais erro.', en: 'Late in long runs (the Tower, fog, Arceus) the game uses much less image memory, so it doesn’t close by itself on phones. On iPhone, low on memory, the scenery and the plaza no longer throw errors.', es: 'Al final de partidas largas (la Torre, la niebla, Arceus) el juego usa mucha menos memoria de imagen, para no cerrarse solo en el celular. En iPhone, con poca memoria, el escenario y la plaza ya no dan error.', fr: 'En fin de longues parties (la Tour, le brouillard, Arceus), le jeu utilise beaucoup moins de mémoire d’image, pour ne plus se fermer tout seul sur mobile. Sur iPhone, à court de mémoire, le décor et la place ne plantent plus.', zh: '長時間對局的後段（高塔、濃霧、阿爾宙斯）圖像記憶體用量大幅降低，手機上不再自行關閉。iPhone 記憶體不足時，場景與廣場也不再出錯。' },
      { pt: 'Começar uma partida pede bem menos memória: o celular não fecha mais o jogo logo no começo. Se fechar mais de uma vez, o Modo leve fica ainda mais leve, e volta ao normal sozinho depois de algumas partidas sem problema.', en: 'Starting a run takes much less memory, so phones no longer close the game right at the start. If it closes more than once, Lite mode gets lighter still, and goes back to normal on its own after a few runs without trouble.', es: 'Empezar una partida pide mucha menos memoria: el celular ya no cierra el juego apenas empieza. Si se cierra más de una vez, el Modo ligero se vuelve aún más ligero, y vuelve a la normalidad solo después de algunas partidas sin problemas.', fr: 'Lancer une partie demande beaucoup moins de mémoire : le téléphone ne ferme plus le jeu dès le début. S’il se ferme plus d’une fois, le Mode léger s’allège encore, puis revient à la normale tout seul après quelques parties sans souci.', zh: '開始對局所需的記憶體大幅減少：手機不會再一開局就關閉遊戲。若關閉不只一次，輕量模式會變得更輕，並在幾場順利的對局後自動恢復正常。' },
      { pt: 'No celular deitado, o menu de pausa mostra os seis golpes sem cortar o último (muitas vezes o que acabou de evoluir).', en: 'On a phone held sideways, the pause menu shows all six moves without cutting off the last one (often the one that just evolved).', es: 'En el celular en horizontal, el menú de pausa muestra los seis movimientos sin cortar el último (muchas veces el que acababa de evolucionar).', fr: 'Sur un téléphone à l’horizontale, le menu pause affiche les six capacités sans couper la dernière (souvent celle qui vient d’évoluer).', zh: '手機橫放時，暫停選單會完整顯示六個招式，不再切掉最後一個（常常是剛進化的那個）。' },
    ],
    changes: [
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
        notes: [
          { pt: 'Android (Firefox e outros): depois de tocar em Voltar e escolher ficar no jogo, ou de voltar de outro app, a tela do jogo podia ficar parada enquanto só o minimapa se mexia. Agora a tela é refeita ao voltar e ao sair da pausa. No iPhone, quando o aparelho fica sem memória para imagens, o jogo também se recupera sem erros.', en: 'Android (Firefox and others): after pressing Back and choosing to stay, or coming back from another app, the game’s screen could stay frozen while only the minimap moved. The screen is now rebuilt when you come back and when you leave the pause. On iPhone, when the device runs out of memory for images, the game also recovers without errors.', es: 'Android (Firefox y otros): después de tocar Atrás y elegir quedarte, o de volver de otra app, la pantalla del juego podía quedarse congelada mientras solo se movía el minimapa. Ahora la pantalla se rehace al volver y al salir de la pausa. En iPhone, cuando el dispositivo se queda sin memoria para imágenes, el juego también se recupera sin errores.' },
          { pt: 'No celular deitado, a lista de golpes do menu de pausa cortava o sexto golpe (muitas vezes o que acabou de evoluir), e parecia que ele tinha sumido. Os ícones da lista ficaram menores e os seis golpes cabem sem rolar.', en: 'On a phone held sideways, the pause menu’s move list cut off the sixth move (often the one that just evolved), so it looked gone. The list’s icons are smaller now and all six moves fit without scrolling.', es: 'En el celular en horizontal, la lista de movimientos del menú de pausa cortaba el sexto movimiento (muchas veces el que acababa de evolucionar), y parecía que había desaparecido. Los íconos de la lista son más chicos y los seis movimientos caben sin desplazar.' },
          { pt: 'Muitos celulares (iPhone e Android com pouca memória) fechavam o jogo nos primeiros segundos da partida. Agora a arte do lobby (praça, Estádio, Dojo) é liberada ao apertar Jogar, e o cenário do próximo bioma e os Pokémon da próxima fase só carregam depois que a partida já começou, em vez de tudo de uma vez no primeiro segundo.', en: 'Many phones (iPhone and low-memory Android) closed the game in a run’s first seconds. Now the lobby’s art (the plaza, the Estádio, the Dojo) is freed when you press Play, and the next biome’s scenery and the next stage’s Pokémon load once the run is under way, instead of all at once in its first second.', es: 'Muchos celulares (iPhone y Android con poca memoria) cerraban el juego en los primeros segundos de la partida. Ahora el arte del lobby (la plaza, el Estadio, el Dojo) se libera al tocar Jugar, y el escenario del próximo bioma y los Pokémon de la próxima fase cargan cuando la partida ya empezó, en vez de todo junto en el primer segundo.' },
          { pt: 'Modo leve: se o jogo fechar de novo com ele ligado, ele fica ainda mais leve (menos partículas, chuva e neve mais ralas, menos Pokémon guardados de antemão). Cinco partidas longas sem fechar voltam um nível, e três mais o desligam.', en: 'Lite mode: if the game closes again with it on, it gets lighter still (fewer particles, thinner rain and snow, fewer Pokémon loaded ahead). Five long runs without a close step it back a level, and three more turn it off.', es: 'Modo ligero: si el juego se cierra de nuevo con él activado, se vuelve aún más ligero (menos partículas, lluvia y nieve más finas, menos Pokémon cargados de antemano). Cinco partidas largas sin cierres lo bajan un nivel, y tres más lo apagan.' },
          { pt: 'No fim de partidas longas (Torre, neblina, Arceus, centenas de inimigos) o jogo podia fechar sozinho no celular. Agora os brilhos e contornos dos Pokémon e a neblina ocupam bem menos memória, sem mudar nada na tela.', en: 'Late in long runs (the Tower, fog, Arceus, hundreds of foes) the game could close on its own on phones. Now the Pokémon’s flashes and outlines and the fog take far less memory, with nothing changed on screen.', es: 'Al final de partidas largas (la Torre, niebla, Arceus, cientos de enemigos) el juego podía cerrarse solo en el celular. Ahora los destellos y contornos de los Pokémon y la niebla ocupan mucha menos memoria, sin cambiar nada en pantalla.' },
        ],
      },
    ],
  },
  {
    date: '2026-10-30',
    title: { pt: 'Criadores e correções', en: 'Creators and fixes', es: 'Creadores y correcciones', fr: 'Créateurs et correctifs', zh: '創作者與修正' },
    highlights: [
      { pt: 'Nova página Criadores no site, com vídeos de Pokémon Survivors feitos por quem joga. Dá para assistir ali mesmo.', en: 'New Creators page on the site, with Pokémon Survivors videos made by players. Watch them right there.', es: 'Nueva página Creadores en el sitio, con videos de Pokémon Survivors hechos por jugadores. Puedes verlos ahí mismo.', fr: 'Nouvelle page Créateurs sur le site, avec des vidéos de Pokémon Survivors faites par des joueurs. Regardez-les directement.', zh: '網站新增「創作者」頁面，收錄玩家製作的 Pokémon Survivors 影片，可直接在頁面上觀看。' },
      { pt: 'Faz vídeos ou lives do jogo? Mande o link no Discord: seu vídeo entra na página e você ganha o título Criador(a) de Conteúdo e a moldura de criador.', en: 'Make videos or streams of the game? Share the link on Discord: your video goes on the page and you get the Content Creator title and the creator frame.', es: '¿Haces videos o directos del juego? Comparte el enlace en Discord: tu video entra en la página y recibes el título Creador(a) de Contenido y el marco de creador.', fr: 'Vous faites des vidéos ou des lives du jeu ? Partagez le lien sur Discord : votre vidéo rejoint la page et vous recevez le titre Créateur de contenu et le cadre de créateur.', zh: '有在拍遊戲影片或直播嗎？到 Discord 分享連結：你的影片會登上頁面，還能獲得「內容創作者」稱號和創作者相框。' },
      { pt: 'Na Arena, Dragon Tail e Breaking Swipe não teleportam mais ninguém: o golpe não arremessa você nem seus aliados.', en: 'In the Arena, Dragon Tail and Breaking Swipe no longer teleport anyone: they never throw you or your teammates.', es: 'En la Arena, Dragon Tail y Breaking Swipe ya no teletransportan a nadie: no te lanzan a ti ni a tus aliados.', fr: 'Dans l’Arène, Dragon Tail et Breaking Swipe ne téléportent plus personne : ils ne projettent ni vous ni vos alliés.', zh: '競技場裡，Dragon Tail 和 Breaking Swipe 不會再把人瞬間傳送：招式不會甩飛自己或隊友。' },
      { pt: 'Se o navegador perder o save de um aparelho com conta, o progresso da conta não é mais apagado: ele volta sozinho para o aparelho.', en: 'If the browser loses a signed-in device’s save, your account’s progress is no longer wiped: it comes back to the device on its own.', es: 'Si el navegador pierde el save de un dispositivo con cuenta, el progreso de la cuenta ya no se borra: vuelve solo al dispositivo.', fr: 'Si le navigateur perd la sauvegarde d’un appareil connecté, la progression du compte n’est plus effacée : elle revient d’elle-même sur l’appareil.', zh: '若瀏覽器遺失了已登入裝置的存檔，帳號的進度不會再被清除，會自動回到裝置上。' },
      { pt: 'Co-op, iPhone e golpes: o mundo espera quem escolhe sozinho, a tela não fica em branco depois de bloquear o celular, o jogo toca no silencioso e o Aqua Step deixa abrir o baú.', en: 'Co-op, iPhone and moves: the world waits for whoever picks alone, the screen no longer goes blank after locking the phone, the game plays on silent and Aqua Step lets you open chests.', es: 'Co-op, iPhone y movimientos: el mundo espera a quien elige solo, la pantalla ya no queda en blanco tras bloquear el celular, el juego suena en silencio y Aqua Step deja abrir el cofre.', fr: 'Coop, iPhone et capacités : le monde attend celui qui choisit seul, l’écran ne reste plus vide après un verrouillage, le jeu joue en mode silencieux et Aqua Step laisse ouvrir les coffres.', zh: '合作、iPhone 與招式：獨自選擇時世界會等你，鎖定手機後畫面不再空白，靜音也有聲音，Aqua Step 也能打開寶箱了。' },
    ],
    changes: [
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Correctifs', zh: '修正' },
        notes: [
          { pt: 'Na Arena, Dragon Tail e Breaking Swipe não teleportam mais ninguém: o golpe não arremessa você nem seus aliados, e um rival arremessado só é empurrado um pouco.', en: 'In the Arena, Dragon Tail and Breaking Swipe no longer teleport anyone: they never throw you or your teammates, and a thrown rival is only pushed a little.', es: 'En la Arena, Dragon Tail y Breaking Swipe ya no teletransportan a nadie: no te lanzan a ti ni a tus aliados, y un rival lanzado solo recibe un pequeño empujón.', fr: 'Dans l’Arène, Dragon Tail et Breaking Swipe ne téléportent plus personne : ils ne projettent ni vous ni vos alliés, et un rival projeté n’est que légèrement poussé.', zh: '競技場裡，Dragon Tail 和 Breaking Swipe 不會再把人瞬間傳送：招式不會甩飛自己或隊友，被甩的對手也只會被稍微推開。' },
          { pt: 'Golpes que carregam o seu Pokémon (Aqua Step, Quick Attack, U-turn, Brave Bird, Rollout…) agora param quando ele chega a um baú fechado, ao baú do tesouro da caverna ou à tenda do Tutor de Golpes, como já paravam nas portas. Antes o Aqua Step jogava você para fora do baú a cada passo e ele nunca terminava de abrir.', en: 'Moves that carry your Pokémon (Aqua Step, Quick Attack, U-turn, Brave Bird, Rollout…) now stop when it reaches a locked chest, the cave’s treasure chest or the Move Tutor’s tent, as they already did at doors. Before, Aqua Step threw you off the chest with every step and it never finished opening.', es: 'Los movimientos que llevan a tu Pokémon (Aqua Step, Quick Attack, U-turn, Brave Bird, Rollout…) ahora se detienen cuando llega a un cofre cerrado, al cofre del tesoro de la cueva o a la tienda del Tutor de Movimientos, como ya pasaba en las puertas. Antes Aqua Step te sacaba del cofre en cada paso y nunca terminaba de abrirse.' },
          { pt: 'Focus Punch e Sky Uppercut recarregam em um segundo ou dois, e cada soco congelava o jogo por um instante: parecia que o seu Pokémon ficava atordoado a cada segundo. Agora o soco treme a tela sem congelar.', en: 'Focus Punch and Sky Uppercut recharge in a second or two, and every punch froze the game for an instant: it looked like your Pokémon got stunned every second. Now the punch shakes the screen without freezing it.', es: 'Focus Punch y Sky Uppercut se recargan en uno o dos segundos, y cada golpe congelaba el juego un instante: parecía que tu Pokémon quedaba aturdido cada segundo. Ahora el golpe sacude la pantalla sin congelarla.' },
          { pt: 'Com o Metronome (o item), os golpes que você lança no botão (U-turn, Quick Attack, Extreme Speed…) não saem mais sozinhos quando o especial pousa: eles esperam o seu toque.', en: 'With the Metronome (the item), the moves you fire with the button (U-turn, Quick Attack, Extreme Speed…) no longer go off on their own when the special lands: they wait for your press.', es: 'Con el Metronome (el objeto), los movimientos que lanzas con el botón (U-turn, Quick Attack, Extreme Speed…) ya no salen solos cuando aterriza el especial: esperan a que los pulses.' },
          { pt: 'Co-op: enquanto você escolhia um TM, o prêmio de uma Poké Ball, um item amaldiçoado ou o caminho da evolução, a partida seguia e os inimigos se juntavam em cima de você; ao fechar a tela, você tomava o dano todo de uma vez. Agora, se o seu colega desmaiou (ou também está escolhendo), o mundo espera por você, como no solo, e ao voltar de qualquer uma dessas telas você tem 2 segundos de invencibilidade para sair da multidão.', en: 'Co-op: while you picked a TM, a Poké Ball prize, a cursed item or where your evolution goes, the run went on and foes piled up on top of you; closing the screen, you took all the damage at once. Now, if your teammate has fainted (or is picking too), the world waits for you, as in solo, and coming back from any of those screens gives you 2 seconds of invincibility to get out of the crowd.', es: 'Co-op: mientras elegías una MT, el premio de una Poké Ball, un objeto maldito o el camino de la evolución, la partida seguía y los enemigos se amontonaban encima de ti; al cerrar la pantalla, recibías todo el daño de golpe. Ahora, si tu compañero se debilitó (o también está eligiendo), el mundo te espera, como en solitario, y al volver de cualquiera de esas pantallas tienes 2 segundos de invencibilidad para salir de la multitud.' },
          { pt: 'iPhone: com o jogo pausado, bloquear o celular por um tempo podia deixar a tela do jogo em branco atrás do menu ao voltar. Agora o quadro é redesenhado ao voltar e de tempos em tempos enquanto está pausado.', en: 'iPhone: with the game paused, locking the phone for a while could leave the game’s screen blank behind the menu when you came back. Now the frame is drawn again when you come back, and every so often while paused.', es: 'iPhone: con el juego en pausa, bloquear el celular un rato podía dejar la pantalla del juego en blanco detrás del menú al volver. Ahora el cuadro se vuelve a dibujar al volver y cada tanto mientras está en pausa.' },
          { pt: 'iPhone: com a chave de silencioso ligada, o jogo não fazia som nenhum, música incluída. Agora, com a música do jogo ligada, ele toca como um app de música (e pausa a música de outro app); com a Música em 0 ou o Som desligado nos Ajustes, ele respeita o silencioso e deixa a sua música tocando.', en: 'iPhone: with the silent switch on, the game made no sound at all, music included. Now, with the game’s music on, it plays like a music app (and pauses another app’s music); with Music at 0 or Sound off in Settings, it follows the silent switch and leaves your own music playing.', es: 'iPhone: con el interruptor de silencio activado, el juego no hacía ningún sonido, música incluida. Ahora, con la música del juego encendida, suena como una app de música (y pausa la música de otra app); con la Música en 0 o el Sonido apagado en Ajustes, respeta el silencio y deja sonar tu propia música.' },
          { pt: 'Quando o navegador apagava ou não conseguia ler o save de um aparelho que continuava conectado à conta, o save em branco substituía o da conta e tudo sumia (ovos chocados, lendários, conquistas). Agora a conta junta os dois e devolve o seu progresso ao aparelho.', en: 'When the browser cleared or couldn’t read the save of a device that stayed signed in, the blank save replaced the account’s and everything was gone (hatched eggs, legendaries, achievements). Now the account merges both and gives your progress back to the device.', es: 'Cuando el navegador borraba o no podía leer el save de un dispositivo que seguía conectado a la cuenta, el save en blanco reemplazaba el de la cuenta y todo desaparecía (huevos eclosionados, legendarios, logros). Ahora la cuenta junta los dos y le devuelve tu progreso al dispositivo.' },
        ],
      },
      {
        title: { pt: 'Página Criadores', en: 'Creators page', es: 'Página Creadores', fr: 'Page Créateurs', zh: '創作者頁面' },
        notes: [
          { pt: 'Os primeiros vídeos são do WePlay Z (em português) e do Son Titan Games (em espanhol), e o BirdseyeGaming faz lives no TikTok. Cada criador aparece com links para os canais dele.', en: 'The first videos are by WePlay Z (in Portuguese) and Son Titan Games (in Spanish), and BirdseyeGaming streams on TikTok. Each creator shows up with links to their channels.', es: 'Los primeros videos son de WePlay Z (en portugués) y Son Titan Games (en español), y BirdseyeGaming hace directos en TikTok. Cada creador aparece con enlaces a sus canales.' },
          { pt: 'O título Criador(a) de Conteúdo e a moldura de criador (rosa e ciano, com botões de play nos cantos) chegam como Presente Misterioso.', en: 'The Content Creator title and the creator frame (pink and cyan, with play buttons in the corners) arrive as a Mystery Gift.', es: 'El título Creador(a) de Contenido y el marco de creador (rosa y cian, con botones de play en las esquinas) llegan como Regalo Misterioso.' },
        ],
      },
    ],
  },
  {
    date: '2026-10-29',
    title: { pt: 'Arena: golpes na mão, 3v3, mapas no litoral e jogo em equipe', en: 'Arena: aimed moves, 3v3, coast maps and teamplay', es: 'Arena: movimientos en tus manos, 3v3, mapas en la costa y juego en equipo', fr: 'Arène : capacités en main, 3v3, cartes côtières et jeu d’équipe', zh: '競技場：親手施放招式、3v3、海岸地圖與團隊合作' },
    highlights: [
      { pt: 'A Arena agora joga como Pokémon Unite: o ataque básico sai sozinho, e o Golpe 1, o Golpe 2 e o Golpe Unite saem quando você aperta Q, E e R (ou os botões na tela).', en: 'Arena now plays like Pokémon Unite: your basic attack fires on its own, and Move 1, Move 2 and the Unite Move go off when you press Q, E and R (or the on-screen buttons).', es: 'La Arena ahora se juega como Pokémon Unite: el ataque básico sale solo, y el Movimiento 1, el 2 y el Movimiento Unite salen cuando presionas Q, E y R (o los botones en pantalla).', fr: 'L’Arène se joue désormais comme Pokémon Unite : l’attaque de base part toute seule, et la Capacité 1, la 2 et la Capacité Unite partent quand vous appuyez sur Q, E et R (ou sur les boutons à l’écran).', zh: '競技場現在玩起來像 Pokémon Unite：普通攻擊會自動出手，招式 1、招式 2 和 Unite 招式在你按下 Q、E、R（或螢幕上的按鈕）時施放。' },
      { pt: 'Com pressa? A 3v3 Rápida dura 3 minutos, com dois gols por time. E chegaram dois mapas no litoral: a Enseada (4v4) e o Recife (3v3), sorteados a cada partida ou escolhidos na sala com amigos.', en: 'In a hurry? 3v3 Quick lasts 3 minutes, with two goals per team. And two maps have landed on the coast: the Cove (4v4) and the Reef (3v3), drawn each match or picked in a room with friends.', es: '¿Con prisa? La 3v3 Rápida dura 3 minutos, con dos porterías por equipo. Y llegaron dos mapas en la costa: la Ensenada (4v4) y el Arrecife (3v3), sorteados en cada partida o elegidos en la sala con amigos.', fr: 'Pressé ? Le 3v3 Rapide dure 3 minutes, avec deux buts par équipe. Et deux cartes arrivent sur la côte : la Crique (4v4) et le Récif (3v3), tirées à chaque match ou choisies dans un salon entre amis.', zh: '趕時間？3v3 快速對戰只打 3 分鐘，每隊兩個得分區。還有兩張海岸新地圖：海灣（4v4）和珊瑚礁（3v3），每場隨機抽選，好友房間也能指定。' },
      { pt: 'Jogue em equipe: chat rápido, marcações no mapa, placar completo, rendição por votação e "Revanche com o time".', en: 'Play as a team: quick chat, map pings, a full scoreboard, surrender votes and "Rematch with team".', es: 'Juega en equipo: chat rápido, marcas en el mapa, marcador completo, rendición por votación y "Revancha con el equipo".', fr: 'Jouez en équipe : chat rapide, marques sur la carte, tableau des scores complet, abandon par vote et « Revanche en équipe ».', zh: '團隊合作：快速聊天、地圖標記、完整計分板、投降投票和「與隊友再戰」。' },
      { pt: 'Fair Play: quem abandona partidas perde pontos e fica sem Ranqueada, e a Proteção segura uma derrota. Até 2 de novembro é pré-temporada, sem RP.', en: 'Fair Play: leaving matches costs points and locks Ranked, and Protection covers a loss. Until November 2 it’s the pre-season, with no RP.', es: 'Fair Play: abandonar partidas cuesta puntos y bloquea la Clasificatoria, y la Protección cubre una derrota. Hasta el 2 de noviembre es pretemporada, sin RP.', fr: 'Fair Play : quitter des matchs coûte des points et bloque le Classé, et la Protection couvre une défaite. Jusqu’au 2 novembre, c’est la pré-saison, sans RP.', zh: '公平競賽：中途離開會扣分並無法進行排位賽，保護則能抵銷一場敗北。11 月 2 日前是季前賽，不計 RP。' },
      { pt: 'No celular, botões para o polegar direito: toque para lançar, arraste para mirar e volte ao botão para cancelar.', en: 'On phones, a cluster of buttons for your right thumb: tap to cast, drag to aim, slide back onto the button to cancel.', es: 'En el celular, botones para el pulgar derecho: toca para lanzar, arrastra para apuntar y vuelve al botón para cancelar.', fr: 'Sur mobile, des boutons pour le pouce droit : touchez pour lancer, glissez pour viser, revenez sur le bouton pour annuler.', zh: '手機上有一組給右手拇指的按鈕：點一下施放，拖曳瞄準，滑回按鈕就取消。' },
    ],
    changes: [
      {
        title: { pt: 'Golpes na sua mão', en: 'Your moves, your aim', es: 'Movimientos en tus manos', fr: 'Vos capacités, votre visée', zh: '親手施放招式' },
        notes: [
          { pt: 'O ataque básico é o golpe próprio do seu Pokémon (Ember no Charmander, Leech Seed no Bulbasaur…) e mira sozinho: no alvo travado ou no rival que a sua prioridade escolher. Em Configurações → Controles você escolhe a mira (assistida ou manual) e a prioridade (mais perto, menos HP % ou menos HP).', en: 'The basic attack is your Pokémon’s own move (Ember for Charmander, Leech Seed for Bulbasaur…) and aims by itself: at your locked target or the rival your priority picks. In Settings → Controls you choose the aim (assisted or manual) and the priority (closest, lowest HP % or lowest HP).', es: 'El ataque básico es el movimiento propio de tu Pokémon (Ember en Charmander, Leech Seed en Bulbasaur…) y apunta solo: al objetivo fijado o al rival que elige tu prioridad. En Ajustes → Controles eliges la mira (asistida o manual) y la prioridad (más cerca, menos PS % o menos PS).' },
          { pt: 'Trave um alvo com um clique ou um toque no Pokémon, e troque com Tab. A mira assistida acerta o alvo travado; a manual vai exatamente para onde o mouse ou o dedo apontar.', en: 'Lock onto a target with a click or a tap on the Pokémon, and switch with Tab. Assisted aim hits your locked target; manual aim goes exactly where the mouse or your finger points.', es: 'Fija un objetivo con un clic o un toque en el Pokémon, y cambia con Tab. La mira asistida acierta al objetivo fijado; la manual va justo adonde apuntan el mouse o tu dedo.', fr: 'Verrouillez une cible d’un clic ou d’un toucher sur le Pokémon, et changez avec Tab. La visée assistée touche la cible verrouillée ; la manuelle va exactement où pointent la souris ou votre doigt.', zh: '點擊或點一下寶可夢就能鎖定目標，按 Tab 切換。輔助瞄準會打向鎖定的目標；手動瞄準則精準打向滑鼠或手指指的地方。' },
          { pt: 'O Golpe 1 sai do sorteio do começo, o Golpe 2 no nível 3, e as cartas de nível agora melhoram esses três golpes. Ao evoluir, a nova forma oferece dois golpes dela para ficar no lugar do Golpe 1 (na primeira evolução) e do Golpe 2 (na segunda), no mesmo nível e com as escolhas já feitas.', en: 'Move 1 comes from the opening draft, Move 2 at level 3, and level-up cards now upgrade those three moves. On evolving, the new form offers two of its moves to take Move 1’s place (first evolution) and Move 2’s (second), at the same level and with the forks already taken.', es: 'El Movimiento 1 sale del sorteo inicial, el 2 en el nivel 3, y las cartas de nivel ahora mejoran esos tres movimientos. Al evolucionar, la nueva forma ofrece dos movimientos suyos para ocupar el lugar del Movimiento 1 (primera evolución) y del 2 (segunda), al mismo nivel y con las elecciones ya hechas.' },
          { pt: 'Na Arena se evolui mais cedo: nos níveis 5 e 9 no 4v4, 6 e 9 no 3v3.', en: 'In the Arena you evolve sooner: at levels 5 and 9 in the 4v4, 6 and 9 in the 3v3.', es: 'En la Arena evolucionas antes: en los niveles 5 y 9 en el 4v4, 6 y 9 en el 3v3.', fr: 'Dans l’Arène, on évolue plus tôt : aux niveaux 5 et 9 en 4v4, 6 et 9 en 3v3.', zh: '競技場裡進化得更早：4v4 在等級 5 和 9，3v3 在等級 6 和 9。' },
          { pt: 'Teclado e controle remapeáveis: Q, E, R e Tab por padrão; no controle, R, ZR e ZL lançam e o analógico direito mira e troca de alvo (um toque nele trava o rival para onde apontar). O E continua sendo a Mega Evolução fora da Arena.', en: 'Rebindable keyboard and gamepad: Q, E, R and Tab by default; on a gamepad R, ZR and ZL cast and the right stick aims and switches targets (a flick locks the rival it points at). E is still Mega Evolution outside the Arena.', es: 'Teclado y mando reasignables: Q, E, R y Tab por defecto; con mando, R, ZR y ZL lanzan y el stick derecho apunta y cambia de objetivo (un toque fija al rival hacia el que apunta). La E sigue siendo la Megaevolución fuera de la Arena.' },
          { pt: 'Os bots também lançam e miram os golpes. No mato alto, o Golpe 1 e o Golpe 2 continuam parados; o Golpe Unite funciona, mas te revela.', en: 'Bots cast and aim their moves too. In tall grass, Move 1 and Move 2 still hold; the Unite Move works, but gives you away.', es: 'Los bots también lanzan y apuntan sus movimientos. En la hierba alta, el Movimiento 1 y el 2 siguen detenidos; el Movimiento Unite funciona, pero te delata.' },
          { pt: 'Golpes de efeito contínuo, como o rastro do Flame Wheel ou a aura do Whirlpool, duram 5 segundos a cada vez que você lança.', en: 'Moves with a lasting effect, like Flame Wheel’s trail or Whirlpool’s aura, last 5 seconds each time you cast them.', es: 'Los movimientos de efecto continuo, como el rastro de Flame Wheel o el aura de Whirlpool, duran 5 segundos cada vez que los lanzas.', fr: 'Les capacités à effet durable, comme la traînée de Flame Wheel ou l’aura de Whirlpool, durent 5 secondes à chaque lancer.', zh: '有持續效果的招式（例如 Flame Wheel 的火焰軌跡或 Whirlpool 的漩渦）每次施放持續 5 秒。' },
        ],
      },
      {
        title: { pt: '3v3 Rápida na Clareira', en: '3v3 Quick in the Glade', es: '3v3 Rápida en el Claro', fr: '3v3 Rapide dans la Clairière', zh: '林間空地的 3v3 快速對戰' },
        notes: [
          { pt: 'A Arena tem dois formatos: 4v4 Padrão no Vale (7 minutos) e 3v3 Rápida na Clareira (3 minutos). Escolha o formato na tela da Arena, para o treino, a fila Casual ou uma sala com amigos.', en: 'The Arena has two formats: 4v4 Standard in the Vale (7 minutes) and 3v3 Quick in the Glade (3 minutes). Pick the format on the Arena screen, for practice, the Casual queue or a room with friends.', es: 'La Arena tiene dos formatos: 4v4 Estándar en el Valle (7 minutos) y 3v3 Rápida en el Claro (3 minutos). Elige el formato en la pantalla de la Arena, para la práctica, la cola Casual o una sala con amigos.', fr: 'L’Arène a deux formats : 4v4 Standard dans la Vallée (7 minutes) et 3v3 Rapide dans la Clairière (3 minutes). Choisis le format sur l’écran de l’Arène, pour l’entraînement, la file Normale ou un salon entre amis.', zh: '競技場有兩種模式：山谷的 4v4 標準模式（7 分鐘）和林間空地的 3v3 快速模式（3 分鐘）。在競技場畫面選擇模式，可用於練習、休閒賽配對或好友房間。' },
          { pt: 'A Clareira é um mapa compacto: duas rotas curtas com um gol cada por time, sem gol de base, e uma clareira no meio onde o Drednaw chega aos 0:40 e o Zapdos no último minuto, com pontos em dobro. A experiência rende mais (×1,5) e lá se evolui nos níveis 6 e 9, então dá para chegar à forma final antes do fim.', en: 'The Glade is a compact map: two short lanes with one goal each per team, no base goal, and a clearing in the middle where Drednaw arrives at 0:40 and Zapdos in the last minute, with double points. EXP counts 1.5×, and there you evolve at levels 6 and 9, so you can reach your final form before the end.', es: 'El Claro es un mapa compacto: dos rutas cortas con una portería cada una por equipo, sin portería de base, y un claro en el medio donde Drednaw llega a los 0:40 y Zapdos en el último minuto, con puntos dobles. La experiencia rinde más (×1,5) y allí se evoluciona en los niveles 6 y 9, así que puedes llegar a la forma final antes del final.', fr: 'La Clairière est une carte compacte : deux couloirs courts avec un but chacun par équipe, sans but de base, et une clairière au milieu où Drednaw arrive à 0:40 et Zapdos à la dernière minute, avec les points doublés. L’EXP compte 1,5 fois, et on y évolue aux niveaux 6 et 9 : on peut atteindre sa forme finale avant la fin.', zh: '林間空地是一張小地圖：兩條短路線，每隊各有一個得分區，沒有基地得分區；中央的空地在 0:40 出現 Drednaw，最後一分鐘 Zapdos 登場並且分數加倍。經驗值為 1.5 倍，並在等級 6 和 9 進化，對局結束前就能進化到最終形態。' },
          { pt: 'A 3v3 é só Casual por enquanto, para a temporada ter um ranking só. A Partida rápida contra bots agora se chama Treino.', en: '3v3 is Casual only for now, so the season has a single ranking. The quick match against bots is now called Practice.', es: 'La 3v3 es solo Casual por ahora, para que la temporada tenga un solo ranking. La partida rápida contra bots ahora se llama Práctica.', fr: 'Le 3v3 est en Normale uniquement pour l’instant, pour que la saison n’ait qu’un seul classement. La partie rapide contre des bots s’appelle maintenant Entraînement.', zh: '3v3 目前只有休閒賽，讓賽季只有一個排行榜。與電腦的快速對戰現在改名為「練習」。' },
        ],
      },
      {
        title: { pt: 'Dois mapas no litoral', en: 'Two maps on the coast', es: 'Dos mapas en la costa', fr: 'Deux cartes sur la côte', zh: '海岸上的兩張新地圖' },
        notes: [
          { pt: 'Cada formato ganhou um segundo mapa, numa praia com areia, passarelas de madeira e poças de maré: a Enseada no 4v4 e o Recife no 3v3. A partida sorteia um dos mapas do formato; numa sala com amigos, o anfitrião escolhe o mapa ou deixa no Aleatório.', en: 'Each format has a second map, on a beach of sand, boardwalks and tidepools: the Cove in 4v4 and the Reef in 3v3. A match draws one of its format’s maps; in a room with friends, the host picks the map or leaves it on Random.', es: 'Cada formato tiene un segundo mapa, en una playa de arena, pasarelas de madera y pozas de marea: la Ensenada en el 4v4 y el Arrecife en el 3v3. La partida sortea uno de los mapas del formato; en una sala con amigos, el anfitrión elige el mapa o lo deja en Aleatorio.', fr: 'Chaque format a une deuxième carte, sur une plage de sable, de pontons et de cuvettes de marée : la Crique en 4v4 et le Récif en 3v3. Un match tire l’une des cartes de son format ; dans un salon entre amis, l’hôte choisit la carte ou la laisse sur Aléatoire.', zh: '每種模式都多了第二張地圖，位於有沙灘、木棧道和潮池的海邊：4v4 的海灣與 3v3 的珊瑚礁。對局會從該模式的地圖中隨機抽選；好友房間裡，房主可以指定地圖或保留隨機。' },
          { pt: 'A Enseada: as rotas se curvam para o mar, e o meio delas fica longe de tudo. No centro, o Drednaw e o Zapdos descem numa ilha que só se alcança pelos bancos de areia das enseadas de cada lado e por dois píeres longos e estreitos, um saindo de cada rota.', en: 'The Cove: its lanes bow out to sea, and their middle is far from everything. In the center, Drednaw and Zapdos land on an island you can only reach over the sandbars from each side’s cove and down two long, narrow piers, one from each lane.', es: 'La Ensenada: las rutas se curvan hacia el mar, y su centro queda lejos de todo. En el medio, Drednaw y Zapdos bajan en una isla a la que solo se llega por los bancos de arena de las ensenadas de cada lado y por dos muelles largos y estrechos, uno desde cada ruta.', fr: 'La Crique : ses couloirs s’incurvent vers la mer, et leur milieu est loin de tout. Au centre, Drednaw et Zapdos se posent sur une île qu’on n’atteint que par les bancs de sable des criques de chaque côté et par deux longues jetées étroites, une depuis chaque couloir.', zh: '海灣：路線向海面彎出，中段離哪裡都遠。中央的島嶼是 Drednaw 和 Zapdos 降臨的地方，只能從兩側海灣的沙洲，或從每條路線延伸出的長窄棧橋抵達。' },
          { pt: 'O Recife: um canal corta o mapa ao meio, e os dois lados só se encontram nas pontes estreitas de cada rota (com Wingull no meio) e no recife do centro, ligado às lagoas por passarelas. Toda travessia vira briga.', en: 'The Reef: a channel splits the map down the middle, and the two halves only meet on each lane’s narrow bridge (with Wingull nesting on it) and on the reef in the center, joined to the lagoons by causeways. Every crossing is a fight.', es: 'El Arrecife: un canal parte el mapa por la mitad, y los dos lados solo se encuentran en los puentes estrechos de cada ruta (con Wingull en medio) y en el arrecife del centro, unido a las lagunas por pasarelas. Cada cruce es una pelea.', fr: 'Le Récif : un chenal coupe la carte en deux, et les deux moitiés ne se rejoignent que sur le pont étroit de chaque couloir (où nichent des Wingull) et sur le récif du centre, relié aux lagunes par des chaussées. Chaque traversée est un combat.', zh: '珊瑚礁：一條水道把地圖從中間分開，兩邊只在每條路線的窄橋（橋上有 Wingull）和中央的珊瑚礁相會，礁石由堤道連到兩側潟湖。每次過河都是一場戰鬥。' },
          { pt: 'No litoral, Krabby e Staryu guardam as rotas, Wingull fica no meio delas e Lapras e Corsola, nas lagoas. O mato alto virou capim de duna, e esconde do mesmo jeito.', en: 'On the coast, Krabby and Staryu hold the lanes, Wingull sits in their middle and Lapras and Corsola in the lagoons. The tall grass is dune grass there, and hides you just the same.', es: 'En la costa, Krabby y Staryu cuidan las rutas, Wingull está en el medio de ellas y Lapras y Corsola en las lagunas. La hierba alta es hierba de duna, y esconde igual.', fr: 'Sur la côte, Krabby et Staryu gardent les couloirs, Wingull se tient en leur milieu et Lapras et Corsola dans les lagunes. Les hautes herbes y sont des oyats, et cachent tout autant.', zh: '海岸地圖上，Krabby 和 Staryu 守著路線，Wingull 在路線中段，Lapras 和 Corsola 待在潟湖。草叢換成了沙丘草，一樣能藏身。' },
        ],
      },
      {
        title: { pt: 'Arena: jogar em equipe', en: 'Arena: playing as a team', es: 'Arena: jugar en equipo', fr: 'Arène : jouer en équipe', zh: '競技場：團隊合作' },
        notes: [
          { pt: 'Chat rápido com frases prontas (Vamos!, Recuar!, Ajuda!, Peguem o objetivo!…) e marcações no mapa (Atacar aqui, Perigo, Estou indo, Objetivo), no campo e no minimapa. Só o seu time vê, menos o "Bom jogo!", que chega a todos, e cada um lê no próprio idioma. No computador, T abre o chat e G marca onde o mouse aponta (ou Alt+clique, ou clique no minimapa); no celular, os botões ao lado do minimapa, ou segure o minimapa. O chat pode ser silenciado em Configurações.', en: 'Quick chat with ready-made lines (Let’s go!, Fall back!, Help!, Take the objective!…) and map pings (Attack here, Danger, On my way, Objective), on the field and on the mini map. Only your team sees them, except "Good game!", which reaches everyone, and each player reads them in their own language. On a computer, T opens the chat and G pings where the mouse points (or Alt+click, or click the mini map); on a phone, use the buttons beside the mini map, or hold the mini map. Quick chat can be muted in Settings.', es: 'Chat rápido con frases listas (¡Vamos!, ¡Retirada!, ¡Ayuda!, ¡Tomen el objetivo!…) y marcas en el mapa (Atacar aquí, Peligro, Voy para allá, Objetivo), en el campo y en el minimapa. Solo tu equipo las ve, salvo "¡Buen juego!", que llega a todos, y cada uno las lee en su idioma. En la computadora, T abre el chat y G marca donde apunta el mouse (o Alt+clic, o clic en el minimapa); en el celular, los botones junto al minimapa, o mantén el minimapa. El chat se puede silenciar en Ajustes.', fr: 'Chat rapide avec des phrases toutes faites (On y va !, Repli !, À l’aide !, Prenez l’objectif !…) et marquages sur la carte (Attaquer ici, Danger, J’arrive, Objectif), sur le terrain et la mini-carte. Seule ton équipe les voit, sauf « Bonne partie ! », qui atteint tout le monde, et chacun les lit dans sa langue. Sur ordinateur, T ouvre le chat et G marque là où pointe la souris (ou Alt+clic, ou clic sur la mini-carte) ; sur téléphone, les boutons à côté de la mini-carte, ou maintiens la mini-carte. Le chat rapide se coupe dans les Paramètres.', zh: '快速聊天提供預設句子（上吧！、撤退！、救命！、去拿目標！…），還有地圖標記（攻擊這裡、危險、我來了、目標），會顯示在場上和小地圖。只有你的隊伍看得到，「打得好！」則會傳給所有人，每個人都以自己的語言閱讀。電腦上按 T 開啟聊天、按 G 在滑鼠位置標記（或 Alt+點擊、點擊小地圖）；手機上使用小地圖旁的按鈕，或長按小地圖。可在設定中將快速聊天靜音。' },
          { pt: 'Render-se: da metade da partida em diante, o menu tem "Render-se". O time vota por 20 segundos e a rendição passa com 2/3 dos treinadores do time (sozinho com bots, você decide). Ela conta como uma derrota normal na Ranqueada, não como abandono.', en: 'Surrender: from the middle of the match on, the menu has "Surrender". The team votes for 20 seconds and it passes with 2/3 of the team’s trainers (alone with bots, you decide). It counts as a normal loss in Ranked, not as leaving.', es: 'Rendirse: desde la mitad de la partida, el menú tiene "Rendirse". El equipo vota durante 20 segundos y pasa con 2/3 de los entrenadores del equipo (solo con bots, decides tú). Cuenta como una derrota normal en Clasificatoria, no como abandono.', fr: 'Abandon : à partir de la moitié du match, le menu propose « Abandonner ». L’équipe vote pendant 20 secondes et l’abandon passe avec 2/3 des dresseurs de l’équipe (seul avec des bots, tu décides). Il compte comme une défaite normale en Classé, pas comme un départ.', zh: '投降：對局進行到一半後，選單會出現「投降」。隊伍有 20 秒投票，需隊伍中 2/3 的訓練家同意才會通過（只有你和電腦時由你決定）。在排位賽中算作一般敗北，不算中途離開。' },
          { pt: 'Placar completo: segure a tecla ` ou toque no placar para ver KOs, assistências, quedas, pontos, dano causado e sofrido, cura e marcações interrompidas de todo mundo; a tela final mostra o mesmo. No fim, "Revanche" joga de novo com a mesma sala, e na fila pública "Revanche com o time" volta à fila junto com os colegas que também apertarem.', en: 'Full scoreboard: hold the ` key or tap the score to see everyone’s KOs, assists, faints, points, damage dealt and taken, healing and interrupted scores; the end screen shows the same. At the end, "Rematch" plays again with the same room, and in the public queue "Rematch with team" queues again together with the teammates who press it too.', es: 'Marcador completo: mantén la tecla ` o toca el marcador para ver los KOs, asistencias, caídas, puntos, daño causado y recibido, curación y anotaciones interrumpidas de todos; la pantalla final muestra lo mismo. Al final, "Revancha" juega de nuevo con la misma sala, y en la cola pública "Revancha con el equipo" vuelve a la cola junto con los compañeros que también la presionen.', fr: 'Tableau des scores complet : maintiens la touche ` ou touche le score pour voir les K.O., assistances, chutes, points, dégâts infligés et subis, soins et marquages interrompus de chacun ; l’écran de fin montre la même chose. À la fin, « Revanche » rejoue avec le même salon, et en file publique « Revanche en équipe » repart en file avec les coéquipiers qui appuient aussi.', zh: '完整計分板：按住 ` 鍵或點擊比分，就能看到每個人的擊倒、助攻、倒下、得分、造成與承受的傷害、治療和打斷的得分；結算畫面也會顯示。結束後，「再戰」會讓同一個房間再打一場；公開配對中，「與隊友再戰」會和也按下的隊友一起重新排隊。' },
        ],
      },
      {
        title: { pt: 'Fair Play e Proteção', en: 'Fair Play and Protection', es: 'Fair Play y Protección', fr: 'Fair Play et Protection', zh: '公平競賽與保護' },
        notes: [
          { pt: 'Toda conta tem Fair Play, de 0 a 100, e começa com 100. Numa Casual ou Ranqueada com outro treinador, sair antes do fim tira 15, ficar 60 segundos seguidos sem jogar (sem andar, lançar golpes nem travar alvo) ou ausente tira 10, e cada partida jogada até o fim devolve 2. Cair da conexão e voltar a tempo não conta.', en: 'Every account has Fair Play, from 0 to 100, starting at 100. In a Casual or Ranked match with another trainer, leaving before the end takes 15, 60 seconds in a row without playing (no moving, casting or locking a target) or away takes 10, and each match played to the end gives 2 back. Dropping and coming back in time doesn’t count.', es: 'Toda cuenta tiene Fair Play, de 0 a 100, y empieza con 100. En una Casual o Clasificatoria con otro entrenador, abandonar antes del final quita 15, quedarse 60 segundos seguidos sin jugar (sin moverse, lanzar movimientos ni fijar objetivo) o ausente quita 10, y cada partida jugada hasta el final devuelve 2. Perder la conexión y volver a tiempo no cuenta.', fr: 'Chaque compte a un Fair Play, de 0 à 100, qui commence à 100. En Casual ou en Classé avec un autre dresseur, quitter avant la fin retire 15, rester 60 secondes d’affilée sans jouer (sans bouger, lancer de capacité ni verrouiller de cible) ou absent retire 10, et chaque match joué jusqu’au bout en rend 2. Perdre la connexion et revenir à temps ne compte pas.', zh: '每個帳號都有 0 到 100 的公平競賽分數，從 100 開始。在有其他訓練家的一般對戰或排位賽中，提前離開扣 15，連續 60 秒沒有操作（沒有移動、施放招式或鎖定目標）或離線扣 10，每打完一場加回 2。斷線後及時回來不算。' },
          { pt: 'Abaixo de 80 a Ranqueada fica bloqueada até você terminar algumas partidas de Casual; abaixo de 60, a fila também espera mais antes de procurar sua partida. O Perfil da Arena mostra seu Fair Play e avisa quando você perdeu pontos.', en: 'Below 80, Ranked is locked until you finish a few Casual matches; below 60, the queue also waits longer before searching for your match. The Arena’s Profile shows your Fair Play and tells you when you lost points.', es: 'Debajo de 80, la Clasificatoria queda bloqueada hasta que termines algunas partidas de Casual; debajo de 60, la cola también espera más antes de buscar tu partida. El Perfil de la Arena muestra tu Fair Play y avisa cuando perdiste puntos.', fr: 'Sous 80, le Classé est bloqué jusqu’à ce que tu termines quelques matchs en Casual ; sous 60, la file attend aussi plus longtemps avant de chercher ton match. Le Profil de l’Arène montre ton Fair Play et te prévient quand tu as perdu des points.', zh: '低於 80 分時，要先打完幾場一般對戰才能進行排位賽；低於 60 分時，排隊也會多等一陣子才開始搜尋。競技場的個人資料會顯示你的公平競賽分數，扣分時也會提醒你。' },
          { pt: 'Proteção: boas partidas na Ranqueada enchem uma barra. Cheia, a próxima derrota não tira pontos de ranking, e a tela do fim da partida avisa "Proteção usada!".', en: 'Protection: good Ranked matches fill a bar. Full, your next loss costs no ranking points, and the end screen says "Protection used!".', es: 'Protección: las buenas partidas en Clasificatoria llenan una barra. Llena, tu próxima derrota no quita puntos de ranking, y la pantalla del final avisa "¡Protección usada!".', fr: 'Protection : les bons matchs en Classé remplissent une barre. Pleine, ta prochaine défaite ne coûte aucun point de classement, et l’écran de fin affiche « Protection utilisée ! ».', zh: '保護：在排位賽表現出色就能累積量條。集滿後，下一場落敗不會扣排名分，對局結束畫面會顯示「保護已使用！」。' },
          { pt: 'Uma Ranqueada agora precisa de treinadores nos dois times; se todos caírem do mesmo lado, ela vale como Casual. Render-se não conta como saída: o time todo termina a partida.', en: 'A Ranked match now needs trainers on both teams; if they all land on one side, it counts as Casual. Surrendering isn’t leaving: the whole team finishes the match.', es: 'Una Clasificatoria ahora necesita entrenadores en los dos equipos; si todos caen del mismo lado, cuenta como Casual. Rendirse no cuenta como abandono: todo el equipo termina la partida.', fr: 'Un match Classé demande maintenant des dresseurs dans les deux équipes ; s’ils tombent tous du même côté, il compte comme un Casual. Abandonner par vote n’est pas quitter : toute l’équipe termine le match.', zh: '排位賽現在需要兩隊都有訓練家；如果全都分到同一邊，就算作一般對戰。投降不算中途離開：整隊都算打完比賽。' },
          { pt: 'Pré-temporada: até 2 de novembro, as Ranqueadas ficam no seu histórico sem RP, e as telas da fila, do fim da partida e do Perfil avisam. O ranking começa com a Temporada 1.', en: 'Pre-season: until November 2, Ranked matches go to your history with no RP, and the queue, end-of-match and Profile screens say so. The ranking starts with Season 1.', es: 'Pretemporada: hasta el 2 de noviembre, las Clasificatorias quedan en tu historial sin RP, y las pantallas de la cola, del final de la partida y del Perfil lo avisan. El ranking empieza con la Temporada 1.', fr: 'Pré-saison : jusqu’au 2 novembre, les matchs Classés restent dans ton historique sans RP, et les écrans de la file, de fin de match et du Profil le disent. Le classement commence avec la Saison 1.', zh: '季前賽：11 月 2 日之前，排位賽會留在你的紀錄中但不計 RP，排隊、比賽結束和個人資料畫面都會說明。排行榜從第 1 賽季開始。' },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          { pt: 'No iPhone, a tela do jogo podia ficar preta em runs longas (o iOS apaga os desenhos guardados quando falta memória ou o app vai para o fundo). Agora o jogo percebe e redesenha tudo em poucos segundos.', en: 'On iPhone, the game screen could go black in long runs (iOS wipes the stored drawings when memory runs low or the app goes to the background). Now the game notices and redraws everything within a few seconds.', es: 'En iPhone, la pantalla del juego podía quedar negra en partidas largas (iOS borra los dibujos guardados cuando falta memoria o la app pasa a segundo plano). Ahora el juego lo detecta y vuelve a dibujar todo en pocos segundos.', fr: 'Sur iPhone, l’écran du jeu pouvait devenir noir pendant les longues parties (iOS efface les dessins gardés quand la mémoire manque ou que l’app passe en arrière-plan). Le jeu le remarque désormais et redessine tout en quelques secondes.', zh: '在 iPhone 上，長時間遊玩時畫面可能會變黑（記憶體不足或 App 切到背景時，iOS 會清掉暫存的圖像）。現在遊戲會偵測到並在幾秒內重新繪製。' },
          { pt: 'Quando o Arceus escapa porque ainda falta lendário, o aviso agora diz quais faltam (e o card dele na aba Lendários lista todos), em vez de só quantos.', en: 'When Arceus breaks free because legendaries are still missing, the notice now names which ones (and its card on the Legends tab lists them all), instead of only how many.', es: 'Cuando Arceus escapa porque aún faltan legendarios, el aviso ahora dice cuáles faltan (y su tarjeta en la pestaña Legendarios los lista todos), en vez de solo cuántos.' },
          { pt: 'O Pyro Ball ganhou arte própria: uma bola de fogo maior, girando com as manchas queimadas, com rastro de brasas e sombra no chão, para não se confundir com o Ember.', en: 'Pyro Ball has its own look now: a bigger fireball spinning with its charred patches, trailing embers over its shadow on the ground, so it no longer looks like Ember.', es: 'Pyro Ball tiene su propio aspecto: una bola de fuego más grande que gira con sus manchas quemadas, con un rastro de brasas y su sombra en el suelo, para no confundirse con Ember.' },
          { pt: 'No computador, um clique no fundo do lobby não faz mais o seu Pokémon sair andando: com o mouse, ele passeia pelo Passear (ou pelas teclas de movimento). No celular, tocar na grama continua levando ele para passear.', en: 'On a computer, clicking the lobby’s background no longer sends your Pokémon walking off: with the mouse, it walks in Explore (or with the movement keys). On phones, tapping the grass still takes it for a walk.', es: 'En la computadora, un clic en el fondo del lobby ya no hace que tu Pokémon salga caminando: con el mouse, pasea con Pasear (o con las teclas de movimiento). En el celular, tocar el pasto sigue llevándolo a pasear.' },
          { pt: 'O baú do labirinto agora aparece aberto depois de pego (continuava fechado). No co-op, os tesouros do labirinto, do acampamento, da casa e das ruínas já aparecem abertos: lá eles são só cenário e nunca abriam.', en: 'The maze’s chest now shows open once taken (it stayed closed). In co-op, the treasures of the maze, the camp, the cottage and the ruins already show open: there they’re just scenery and never opened.', es: 'El cofre del laberinto ahora aparece abierto después de tomarlo (seguía cerrado). En el co-op, los tesoros del laberinto, del campamento, de la casa y de las ruinas ya aparecen abiertos: allí son solo decorado y nunca se abrían.' },
          { pt: 'Tela cheia em Configurações → Jogo, no Android e no computador (no iPhone, instale o jogo pela tela de início).', en: 'Fullscreen in Settings → Game, on Android and computers (on iPhone, install the game to your Home Screen).', es: 'Pantalla completa en Ajustes → Juego, en Android y en la computadora (en iPhone, instala el juego en la pantalla de inicio).' },
          { pt: 'Arena e co-op em celulares mais simples: quando a luta pesa (o Zapdos no centro com todo mundo em volta), a partida não fica mais segundos atrasada nem cai em "Sincronizando…" a cada pouco. O jogo perde alguns quadros por segundo, mas acompanha o time.', en: 'Arena and co-op on lower-end phones: when the fight gets heavy (Zapdos in the middle with everyone around it), the match no longer falls seconds behind or drops into "Syncing…" every so often. The game loses a few frames per second but keeps up with the team.', es: 'Arena y co-op en celulares más sencillos: cuando la pelea se pone pesada (Zapdos en el centro con todos alrededor), la partida ya no se atrasa varios segundos ni cae en "Sincronizando…" a cada rato. El juego pierde algunos cuadros por segundo, pero sigue al equipo.' },
          { pt: 'Menos travadas no fim das partidas longas e no modo infinito: os doces e moedas parados no chão, os golpes que miram onde a horda se junta (como Fusion Bolt e Future Sight) e as marcas grandes no chão, como as do cometa, pesam bem menos. Com centenas de inimigos na tela, o jogo agora segura mais quadros por segundo, no computador e no celular.', en: 'Less lag late in long runs and in endless mode: the candies and coins lying on the ground, the moves that aim where the horde gathers (like Fusion Bolt and Future Sight) and big marks on the ground, like the comets’, cost much less. With hundreds of foes on screen, the game now holds more frames per second, on computers and phones.', es: 'Menos tirones al final de las partidas largas y en el modo infinito: los dulces y monedas quietos en el suelo, los movimientos que apuntan donde se junta la horda (como Fusion Bolt y Future Sight) y las marcas grandes en el suelo, como las del cometa, pesan mucho menos. Con cientos de enemigos en pantalla, el juego ahora mantiene más cuadros por segundo, en la computadora y en el celular.' },
        ],
      },
    ],
  },
  {
    date: '2026-10-28',
    title: { pt: 'Arena: MOBA 4v4', en: 'Arena: 4v4 MOBA', es: 'Arena: MOBA 4v4', fr: 'Arène : MOBA 4v4', zh: '競技場：4v4 MOBA' },
    highlights: [
      { pt: 'Novo modo Arena: um MOBA 4v4 no Vale. Derrote Pokémon selvagens, junte Energia e marque nos gols do time rival. Em 7 minutos, vence quem tiver mais pontos.', en: 'New mode, Arena: a 4v4 MOBA in the Vale. Defeat wild Pokémon, gather Energy and score it in the rival team’s goals. After 7 minutes, the team with the most points wins.', es: 'Nuevo modo Arena: un MOBA 4v4 en el Valle. Derrota Pokémon salvajes, junta Energía y anota en las porterías del equipo rival. En 7 minutos, gana el equipo con más puntos.', fr: 'Nouveau mode Arène : un MOBA 4v4 dans la Vallée. Bats des Pokémon sauvages, récolte de l’Énergie et marque-la dans les buts adverses. Au bout de 7 minutes, l’équipe qui a le plus de points gagne.', zh: '全新模式「競技場」：在山谷進行的 4v4 MOBA。打倒野生寶可夢、收集能量，再送進對手隊伍的得分區。7 分鐘後得分較多的隊伍獲勝。' },
      { pt: 'O Estádio abriu ao sul da sua casa no lobby, com o Ninjask de juiz. Os quadros do pátio levam à Arena, ao ranking, à temporada, ao seu histórico e às regras.', en: 'The Stadium has opened south of your home in the lobby, with Ninjask as the judge. The boards on its forecourt lead to the Arena, the ranking, the season, your history and the rules.', es: 'El Estadio abrió al sur de tu casa en el lobby, con Ninjask de juez. Los tableros del patio llevan a la Arena, al ranking, a la temporada, a tu historial y a las reglas.', fr: 'Le Stade a ouvert au sud de ta maison dans le lobby, avec Ninjask comme juge. Les panneaux du parvis mènent à l’Arène, au classement, à la saison, à ton historique et aux règles.', zh: '大廳裡你家南邊的競技場館開張了，由 Ninjask 擔任裁判。廣場上的看板通往競技場、排行榜、賽季、你的戰績和規則。' },
      { pt: 'Quatro jeitos de jogar: partida rápida contra bots (sem conta), Casual e Ranqueada na fila pública, ou uma sala com amigos de até 8 jogadores. Lugares vazios ficam com bots.', en: 'Four ways to play: a quick match against bots (no account needed), Casual and Ranked in the public queue, or a room with friends for up to 8 players. Bots fill the empty seats.', es: 'Cuatro formas de jugar: partida rápida contra bots (sin cuenta), Casual y Clasificatoria en la cola pública, o una sala con amigos de hasta 8 jugadores. Los bots ocupan los lugares vacíos.', fr: 'Quatre façons de jouer : une partie rapide contre des bots (sans compte), Normale et Classée dans la file publique, ou un salon entre amis jusqu’à 8 joueurs. Les bots prennent les places vides.', zh: '四種玩法：與電腦的快速對戰（不需帳號）、公開配對的休閒賽與排位賽，或最多 8 人的好友房間。空位由電腦補上。' },
      { pt: 'Ranqueada por temporadas de duas semanas: suba de Poké Ball a Master Ball, dispute o ranking da temporada e ganhe um título no fim. A temporada 1 começa em 2 de novembro.', en: 'Ranked runs in two-week seasons: climb from Poké Ball to Master Ball, fight for the season’s ranking and earn a title at the end. Season 1 starts on November 2.', es: 'Clasificatoria por temporadas de dos semanas: sube de Poké Ball a Master Ball, compite en el ranking de la temporada y gana un título al final. La temporada 1 empieza el 2 de noviembre.', fr: 'Le mode Classé se joue en saisons de deux semaines : grimpe de Poké Ball à Master Ball, dispute le classement de la saison et gagne un titre à la fin. La saison 1 commence le 2 novembre.', zh: '排位賽以兩週為一個賽季：從 Poké Ball 一路升到 Master Ball，爭奪賽季排行榜，賽季結束時贏得稱號。第 1 賽季於 11 月 2 日開始。' },
      { pt: 'A partir de 29/10, o Desafio do dia não cai mais no Pesadelo: quando o sorteio cair nele, o desafio é no Difícil.', en: 'From Oct 29 on, the Daily Challenge no longer lands on Nightmare: when the draw picks it, the challenge plays on Hard.', es: 'Desde el 29/10, el Desafío del día ya no cae en Pesadilla: cuando el sorteo la elige, el desafío se juega en Difícil.', fr: 'À partir du 29/10, le Défi du jour ne tombe plus sur Cauchemar : quand le tirage le choisit, le défi se joue en Difficile.', zh: '從 10 月 29 日起，每日挑戰不會再抽到惡夢：抽到時，挑戰改用困難難度。' },
    ],
    changes: [
      {
        title: { pt: 'Ranqueada e Estádio', en: 'Ranked and the Stadium', es: 'Clasificatoria y Estadio', fr: 'Classé et Stade', zh: '排位賽與競技場館' },
        notes: [
          { pt: 'Casual e Ranqueada usam a fila pública e precisam de conta com @. A fila junta jogadores de nível parecido e, se demorar, bots completam a partida (depois de 90 s). Uma Ranqueada precisa de pelo menos 2 treinadores para valer pontos.', en: 'Casual and Ranked use the public queue and need an account with an @. The queue groups players of a similar level and, if it takes a while, bots fill the match (after 90 s). A Ranked match needs at least 2 trainers to count for points.', es: 'Casual y Clasificatoria usan la cola pública y necesitan una cuenta con @. La cola junta jugadores de nivel parecido y, si tarda, los bots completan la partida (después de 90 s). Una Clasificatoria necesita al menos 2 entrenadores para dar puntos.', fr: 'Normale et Classée passent par la file publique et demandent un compte avec un @. La file réunit des joueurs de niveau proche et, si ça tarde, des bots complètent la partie (après 90 s). Une partie Classée doit compter au moins 2 dresseurs pour rapporter des points.', zh: '休閒賽與排位賽使用公開配對，需要有 @ 的帳號。配對會找實力相近的玩家，等太久時由電腦補滿對局（等待 90 秒後）。排位賽至少要有 2 位訓練家才會計分。' },
          { pt: 'Cada vitória na Ranqueada dá pontos de ranking, com um bônus pelo seu desempenho; cada tier tem três divisões e você nunca cai abaixo do tier que alcançou na temporada. Sair no meio conta como derrota. As partidas contra bots e com amigos entram no seu histórico, mas não mexem no ranking.', en: 'Each Ranked win gives ranking points, plus a bonus for how you played; every tier has three divisions and you never drop below the tier you reached that season. Leaving mid-match counts as a loss. Matches against bots and with friends go into your history but don’t touch the ranking.', es: 'Cada victoria en Clasificatoria da puntos de ranking, con un extra por tu desempeño; cada nivel tiene tres divisiones y nunca bajas del nivel que alcanzaste en la temporada. Salir a mitad de partida cuenta como derrota. Las partidas contra bots y con amigos entran en tu historial, pero no cambian el ranking.', fr: 'Chaque victoire en Classée rapporte des points de classement, avec un bonus selon ta performance ; chaque palier a trois divisions et tu ne redescends jamais sous le palier atteint pendant la saison. Quitter en cours de partie compte comme une défaite. Les parties contre des bots et entre amis vont dans ton historique, sans toucher au classement.', zh: '排位賽每場勝利都能獲得排名分，表現好還有額外加分；每個段位有三個小段，而且這個賽季不會掉到已達到的段位以下。中途離開算輸。與電腦對戰和好友房間的對局會記在戰績裡，但不影響排名。' },
          { pt: 'A cada duas semanas uma temporada nova começa: seus pontos voltam para o começo do tier abaixo de onde você terminou, e quem jogou pelo menos 5 Ranqueadas ganha o título do tier mais alto que alcançou.', en: 'A new season starts every two weeks: your points go back to the start of the tier below where you finished, and anyone with at least 5 Ranked matches earns the title of the highest tier they reached.', es: 'Cada dos semanas empieza una temporada nueva: tus puntos vuelven al inicio del nivel debajo de donde terminaste, y quien jugó al menos 5 Clasificatorias gana el título del nivel más alto que alcanzó.', fr: 'Une nouvelle saison commence toutes les deux semaines : tes points reviennent au début du palier sous celui où tu as fini, et qui a joué au moins 5 parties Classées gagne le titre du plus haut palier atteint.', zh: '每兩週開始新賽季：你的分數會回到結束時段位的下一個段位起點，而至少打過 5 場排位賽的玩家，會獲得自己達到的最高段位稱號。' },
        ],
      },
      {
        title: { pt: 'Arena', en: 'Arena', es: 'Arena', fr: 'Arène', zh: '競技場' },
        notes: [
          { pt: 'Moitas de mato alto espalhadas pelo Vale: dentro delas os rivais não te veem nem te miram, mas seus ataques automáticos param. Um rival chegando perto, levar ou acertar um golpe e usar o especial te revelam por um instante.', en: 'Patches of tall grass across the Vale: inside one, rivals can’t see or target you, but your automatic attacks stop. A rival coming close, taking or landing a hit and using your special reveal you for a moment.', es: 'Matas de hierba alta por todo el Valle: dentro de una, los rivales no te ven ni te apuntan, pero tus ataques automáticos se detienen. Un rival que se acerca, recibir o dar un golpe y usar el especial te revelan por un momento.', fr: 'Des touffes de hautes herbes dans toute la Vallée : dedans, les adversaires ne te voient pas et ne te ciblent pas, mais tes attaques automatiques s’arrêtent. Un adversaire qui s’approche, encaisser ou porter un coup et utiliser ton spécial te révèlent un instant.', zh: '山谷各處有高草叢：躲在裡面時對手看不到也瞄準不到你，但你的自動攻擊會停止。對手靠近、受到或命中攻擊、使用特殊招式，都會讓你短暫現身。' },
          { pt: 'Dois times de 4 no Vale: duas rotas, norte e sul, com a selva no meio. Cada time tem três gols: um em cada rota e um na base, que só abre depois que um gol de rota daquele time cai. Cada gol aguenta um número de pontos e quebra quando eles acabam.', en: 'Two teams of 4 in the Vale: two lanes, north and south, with the jungle in between. Each team has three goals: one in each lane and one in the base, which only opens once one of that team’s lane goals falls. Each goal holds a number of points and breaks when they run out.', es: 'Dos equipos de 4 en el Valle: dos rutas, norte y sur, con la selva en medio. Cada equipo tiene tres porterías: una en cada ruta y una en la base, que solo se abre cuando cae una portería de ruta de ese equipo. Cada portería aguanta una cantidad de puntos y se rompe cuando se acaban.', fr: 'Deux équipes de 4 dans la Vallée : deux couloirs, nord et sud, avec la jungle entre les deux. Chaque équipe a trois buts : un dans chaque couloir et un dans la base, qui ne s’ouvre qu’une fois tombé un but de couloir de cette équipe. Chaque but encaisse un certain nombre de points et se brise quand ils sont épuisés.', zh: '兩支 4 人隊伍在山谷對戰：北路與南路兩條路線，中間是野區。每隊有三個得分區：每條路一個，基地一個；基地的得分區要等該隊有一個路線得分區被攻破後才會開放。每個得分區能承受一定的分數，分數用完就會被攻破。' },
          { pt: 'Pokémon selvagens soltam Energia (até 30 de cada vez). Fique dentro de um gol rival para marcar: quanto mais Energia, mais demora, aliados juntos aceleram e levar um golpe de um rival interrompe. No seu próprio gol você se cura e corre mais rápido.', en: 'Wild Pokémon drop Energy (you carry up to 30). Stand inside a rival goal to score: the more Energy, the longer it takes, teammates beside you speed it up and a hit from a rival interrupts it. In your own goal you heal and run faster.', es: 'Los Pokémon salvajes sueltan Energía (llevas hasta 30). Quédate dentro de una portería rival para anotar: cuanta más Energía, más tarda, los aliados a tu lado lo aceleran y un golpe de un rival lo interrumpe. En tu propia portería te curas y corres más rápido.', fr: 'Les Pokémon sauvages lâchent de l’Énergie (tu en portes jusqu’à 30). Reste dans un but adverse pour marquer : plus tu as d’Énergie, plus ça prend de temps, tes alliés à côté accélèrent et un coup d’un adversaire l’interrompt. Dans ton propre but, tu te soignes et cours plus vite.', zh: '野生寶可夢會掉落能量（一次最多攜帶 30）。站在對手的得分區裡就能得分：能量越多需要越久，隊友一起站可以加速，被對手擊中會中斷。待在自己隊的得分區會回血並跑得更快。' },
          { pt: 'Nocauteado, você deixa metade da sua Energia no chão e volta à base depois de alguns segundos. O Drednaw aparece no centro no meio da partida e dá escudo e Energia ao time que o derrotar.', en: 'Knocked out, you drop half your Energy and come back at your base after a few seconds. Drednaw shows up in the middle mid-match and gives a shield and Energy to the team that defeats it.', es: 'Si te noquean, dejas la mitad de tu Energía en el suelo y vuelves a tu base tras unos segundos. Drednaw aparece en el centro a mitad de partida y da escudo y Energía al equipo que lo derrota.', fr: 'Mis K.O., tu laisses la moitié de ton Énergie au sol et reviens à ta base après quelques secondes. Drednaw apparaît au centre en milieu de partie et donne un bouclier et de l’Énergie à l’équipe qui le bat.', zh: '被擊倒時會掉落一半能量，幾秒後在基地復活。對局中段，Drednaw會出現在地圖中央，打倒牠的隊伍可獲得護盾與能量。' },
          { pt: 'Os golpes são os mesmos das partidas normais, com as escolhas de nível: as cartas aparecem num cantinho e o seu Pokémon continua lutando enquanto você escolhe. Todo mundo começa igual: nada da loja nem do Poké Mart entra na Arena.', en: 'The moves are the same as in regular runs, with level-up picks: the cards show up in a corner and your Pokémon keeps fighting while you choose. Everyone starts even: nothing from the shop or the Poké Mart comes into the Arena.', es: 'Los movimientos son los mismos de las partidas normales, con las elecciones de nivel: las cartas aparecen en una esquina y tu Pokémon sigue luchando mientras eliges. Todos empiezan igual: nada de la tienda ni del Poké Mart entra en la Arena.', fr: 'Les capacités sont les mêmes que dans les parties normales, avec les choix de niveau : les cartes s’affichent dans un coin et ton Pokémon continue de se battre pendant que tu choisis. Tout le monde part à égalité : rien de la boutique ni du Poké Mart n’entre dans l’Arène.', zh: '招式和一般對局相同，也一樣在升級時選擇：卡片會出現在角落，你選擇時寶可夢仍會繼續戰鬥。所有人起點相同：商店和友好商店的東西都不會帶進競技場。' },
          { pt: 'Numa partida com mais de 4 treinadores, os que entraram depois do quarto agora andam, usam o especial e escolhem as cartas: antes ficavam parados a partida inteira.', en: 'In a match with more than 4 trainers, the ones who joined after the fourth now walk, use their special and pick their cards: they used to stand still the whole match.', es: 'En una partida con más de 4 entrenadores, los que entraron después del cuarto ahora caminan, usan el especial y eligen sus cartas: antes se quedaban quietos toda la partida.' },
        ],
      },
      {
        title: { pt: 'Desafio do dia', en: 'Daily Challenge', es: 'Desafío del día', fr: 'Défi du jour', zh: '每日挑戰' },
        notes: [
          { pt: 'O desafio desliga todas as melhorias e itens para que todos joguem igual, e no Pesadelo isso deixava a partida impossível. Do dia 29/10 em diante, um dia que sortearia Pesadelo é jogado no Difícil, com o mesmo Pokémon e o mesmo mapa; os outros dias seguem iguais.', en: 'The challenge turns every upgrade and item off so everyone plays the same, and on Nightmare that made the run impossible. From Oct 29 on, a day that would draw Nightmare plays on Hard, with the same Pokémon and the same map; every other day stays the same.', es: 'El desafío apaga todas las mejoras y objetos para que todos jueguen igual, y en Pesadilla eso hacía la partida imposible. Desde el 29/10, un día que sortearía Pesadilla se juega en Difícil, con el mismo Pokémon y el mismo mapa; los demás días siguen iguales.', fr: 'Le défi désactive toutes les améliorations et tous les objets pour que tout le monde joue pareil, et en Cauchemar ça rendait la partie impossible. À partir du 29/10, un jour qui tirerait Cauchemar se joue en Difficile, avec le même Pokémon et la même carte ; les autres jours ne changent pas.', zh: '挑戰會關閉所有升級和道具，讓大家在相同條件下遊玩，但在惡夢難度下這讓對局變得不可能。從 10 月 29 日起，原本會抽到惡夢的日子改用困難難度，寶可夢和地圖都不變；其他日子維持原樣。' },
        ],
      },
      {
        title: { pt: 'Co-op', en: 'Co-op', es: 'Co-op', fr: 'Co-op', zh: '合作' },
        notes: [
          { pt: 'Celulares mais lentos não ficam mais presos em "Sincronizando…" no fim da partida: quem fica para trás volta a alcançar o time.', en: 'Slower phones no longer get stuck on "Syncing…" late in a run: a player who falls behind catches up with the team again.', es: 'Los celulares más lentos ya no se quedan atascados en "Sincronizando…" al final de la partida: quien se queda atrás vuelve a alcanzar al equipo.' },
          { pt: 'O co-op agora funciona em iPhones e navegadores mais antigos, que não conseguiam acompanhar a partida do time.', en: 'Co-op now works on older iPhones and browsers, which couldn’t keep up with the team’s run.', es: 'El co-op ahora funciona en iPhones y navegadores más antiguos, que no lograban seguir la partida del equipo.' },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          { pt: 'Partidas numa conexão lenta ou instável não ficam mais fora do ranking à toa: o jogo tenta de novo até receber a vaga da partida no ranking, e se ela demorar quando você aperta Jogar, a tela de carregamento espera mais um pouco e oferece jogar sem ranking.', en: 'Runs on a slow or shaky connection no longer miss the ranking for nothing: the game keeps asking until it gets the run’s ranking slot, and if it’s late when you press Play, the loading screen waits a bit longer and offers to play without ranking.', es: 'Las partidas con una conexión lenta o inestable ya no quedan fuera del ranking sin motivo: el juego vuelve a intentarlo hasta recibir el lugar de la partida en el ranking, y si tarda cuando aprietas Jugar, la pantalla de carga espera un poco más y ofrece jugar sin ranking.', fr: 'Les parties sur une connexion lente ou instable ne ratent plus le classement pour rien : le jeu redemande jusqu’à obtenir la place de la partie au classement, et si elle tarde quand tu appuies sur Jouer, l’écran de chargement attend un peu plus et propose de jouer sans classement.', zh: '連線緩慢或不穩時，對局不會再無故錯過排行榜：遊戲會持續重試，直到取得這局的排行榜資格；若按下「開始遊戲」時還沒取得，讀取畫面會多等一下，並提供不計排行直接遊玩的選項。' },
          { pt: 'Quando um ovo choca, o botão já marcado agora é OK, e a tela espera um instante antes de aceitar teclas: a tecla que pulou a animação não começa mais uma partida com o Pokémon sem querer.', en: 'When an egg hatches, OK is now the button picked by default, and the screen waits a moment before taking keys: the key that skipped the animation no longer starts a run with the Pokémon by accident.', es: 'Cuando un huevo eclosiona, el botón marcado ahora es OK, y la pantalla espera un instante antes de aceptar teclas: la tecla que saltó la animación ya no empieza una partida con el Pokémon sin querer.', fr: 'Quand un œuf éclot, le bouton choisi par défaut est maintenant OK, et l’écran attend un instant avant d’accepter les touches : la touche qui a passé l’animation ne lance plus une partie avec le Pokémon par erreur.', zh: '蛋孵化時，預設選取的按鈕改為「OK」，畫面也會稍等片刻才接受按鍵：用來跳過動畫的按鍵不會再意外開始一場對局。' },
          { pt: 'Na caverna, o mini mapa só mostra o que você já iluminou, e a escada só aparece depois que você a vê: achar o caminho voltou a ser o desafio.', en: 'In the cave, the mini map only shows what you have already lit, and the stairs only appear once you have seen them: finding the way is the challenge again.', es: 'En la cueva, el minimapa solo muestra lo que ya iluminaste, y la escalera solo aparece después de que la ves: encontrar el camino vuelve a ser el desafío.', fr: 'Dans la grotte, la mini-carte ne montre que ce que tu as déjà éclairé, et l’escalier n’apparaît qu’une fois vu : trouver le chemin redevient le défi.', zh: '在洞窟裡，小地圖只會顯示你已經照亮過的地方，樓梯也要親眼看到後才會出現：找路重新成為挑戰。' },
          { pt: 'O Pesadelo do Darkrai não engasga mais em celulares mais simples ao chegar nele, na troca de fase e na captura: as luzes no escuro ficaram bem mais leves de desenhar. O minimapa e os avisos na tela também pesam menos durante a partida.', en: 'Darkrai’s Nightmare no longer stutters on simpler phones as you reach it, between phases and at the capture: the lights in the dark are much lighter to draw now. The minimap and the on-screen news cost less during a run too.', es: 'La Pesadilla de Darkrai ya no se traba en celulares más sencillos al llegar a él, al cambiar de fase y en la captura: las luces en la oscuridad ahora son mucho más livianas de dibujar. El minimapa y los avisos en pantalla también pesan menos durante la partida.' },
          { pt: 'Levitate agora flutua também sobre o que fica no chão: rastros de fogo, gelo e raios dos chefes, as chamas que se espalham na torre do Ho-Oh, poças dos cuspidores e as pedras do mundo.', en: 'Levitate now also floats over what lingers on the ground: bosses’ trails of fire, ice and lightning, the flames spreading through Ho-Oh’s tower, spitters’ puddles and the world’s rocks.', es: 'Levitate ahora también flota sobre lo que queda en el suelo: los rastros de fuego, hielo y rayos de los jefes, las llamas que se extienden por la torre de Ho-Oh, los charcos de los escupidores y las rocas del mundo.' },
          { pt: 'A ficha de um lendário na seleção agora diz que só vitórias em partidas solo contam para capturá-lo (as do co-op não contam).', en: 'A legend’s card in the select now says only solo wins count toward catching it (co-op wins don’t).', es: 'La ficha de un legendario en la selección ahora dice que solo las victorias en partidas solo cuentan para capturarlo (las del cooperativo no).' },
          { pt: 'Golpes que fazem o Pokémon saltar ou investir (Flame Charge, Aqua Step, Quick Attack e outros) não tiram mais você da entrada de uma fenda ou de um lugar como a caverna: a investida para ali e você entra. E o Flame Charge, enquanto você anda, só salta nas multidões à sua frente, para não te puxar para longe de onde você quer ir (uma Poké Ball, por exemplo).', en: 'Moves that make your Pokémon leap or dash (Flame Charge, Aqua Step, Quick Attack and others) no longer carry you out of a rift’s portal or a place’s entrance like the cave: the dash stops there and you go in. And while you walk, Flame Charge only leaps onto crowds ahead of you, so it doesn’t pull you away from where you want to go (a Poké Ball, say).', es: 'Los movimientos que hacen saltar o embestir a tu Pokémon (Flame Charge, Aqua Step, Quick Attack y otros) ya no te sacan del portal de una grieta ni de la entrada de un lugar como la cueva: la embestida se detiene ahí y entras. Y mientras caminas, Flame Charge solo salta sobre las multitudes que tienes delante, para no alejarte de donde quieres ir (una Poké Ball, por ejemplo).', fr: 'Les capacités qui font bondir ou charger ton Pokémon (Flame Charge, Aqua Step, Quick Attack et d’autres) ne te font plus sortir du portail d’une faille ni de l’entrée d’un lieu comme la grotte : la charge s’arrête là et tu entres. Et pendant que tu marches, Flame Charge ne bondit que sur les foules devant toi, pour ne pas t’éloigner de là où tu veux aller (une Poké Ball, par exemple).', zh: '讓寶可夢跳躍或衝刺的招式（Flame Charge、Aqua Step、Quick Attack 等）不會再把你帶離裂縫的傳送門或洞窟等地點的入口：衝刺會在那裡停下，讓你進去。而且你移動時，Flame Charge 只會跳向你前方的怪群，不會把你拉離想去的地方（例如一顆精靈球）。' },
          { pt: 'No tema escuro, os nomes dos golpes, itens, formas e alvos no painel do Dojo voltaram a aparecer.', en: 'On the dark theme, the names of moves, items, forms and targets in the Dojo’s panel show up again.', es: 'En el tema oscuro, los nombres de movimientos, objetos, formas y blancos en el panel del Dojo vuelven a verse.', fr: 'Avec le thème sombre, les noms des capacités, objets, formes et cibles du panneau du Dojo s’affichent de nouveau.', zh: '深色主題下，道場面板中的招式、道具、型態和靶子名稱又能正常顯示了。' },
          { pt: 'Mega Tyranitar shiny ganhou o sprite próprio, nas cores de areia: antes ele Mega Evoluía com as cores normais.', en: 'Shiny Mega Tyranitar got its own sprite, in its sandy colors: it used to Mega Evolve in the regular ones.', es: 'Mega Tyranitar shiny ganó su propio sprite, en sus colores de arena: antes Mega Evolucionaba con los colores normales.', fr: 'Méga-Tyranitar chromatique a maintenant son propre sprite, aux couleurs de sable : avant, il méga-évoluait avec les couleurs normales.', zh: '異色超級班基拉斯有了自己的沙色精靈圖：之前牠超級進化後會變回一般配色。' },
          { pt: 'Na escolha do parceiro, com muitos TMs a barra de baixo não cobre mais a dificuldade no celular: a Mochila e os TMs rolam para o lado.', en: 'In the partner select, many TMs no longer cover the difficulty on phones: the Bag and the TMs scroll sideways.', es: 'En la elección del compañero, muchas MTs ya no tapan la dificultad en el celular: la Mochila y las MTs se desplazan hacia el costado.', fr: 'Au choix du partenaire, beaucoup de CT ne cachent plus la difficulté sur mobile : le Sac et les CT défilent sur le côté.', zh: '在選擇夥伴畫面，TM 很多時不會再在手機上蓋住難度：背包和 TM 可以左右滑動。' },
        ],
      },
    ],
  },
  {
    date: '2026-10-27',
    title: { pt: 'Dojo', en: 'Dojo', es: 'Dojo', fr: 'Dojo', zh: '道場' },
    highlights: [
      { pt: 'Novo Dojo do Machoke no lobby, a oeste da sua casa: treine qualquer Pokémon que você já tem, lendários capturados inclusive, em alvos que não revidam, sem horda e sem relógio.', en: 'Machoke’s new Dojo in the lobby, west of your home: train any Pokémon you already have, captured legends included, on targets that don’t hit back, with no horde and no clock.', es: 'Nuevo Dojo de Machoke en el lobby, al oeste de tu casa: entrena a cualquier Pokémon que ya tengas, legendarios capturados incluidos, en blancos que no devuelven el golpe, sin horda y sin reloj.', fr: 'Nouveau Dojo de Machoke dans le lobby, à l’ouest de ta maison : entraîne n’importe quel Pokémon que tu as déjà, légendaires capturés compris, sur des cibles qui ne rendent pas les coups, sans horde et sans chrono.', zh: '大廳裡你家西邊新開了 Machoke 的道場：用你已經擁有的任何寶可夢（包括捕捉到的傳說寶可夢），在不會還手的靶子上修行，沒有怪群也沒有計時。' },
      { pt: 'Teste golpes (TMs e golpes lendários também), caminhos A/B, itens, formas e habilidades e veja o DPS de cada golpe no medidor.', en: 'Try moves (TMs and legendary moves too), A/B paths, items, forms and abilities and watch each move’s DPS on the meter.', es: 'Prueba movimientos (MTs y movimientos legendarios también), caminos A/B, objetos, formas y habilidades y mira el DPS de cada movimiento en el medidor.', fr: 'Essaie capacités (CT et capacités légendaires aussi), voies A/B, objets, formes et talents et regarde le DPS de chaque capacité sur le compteur.', zh: '試試招式（也包括招式學習器和傳說招式）、A/B 路線、道具、型態和特性，在計量表上看每個招式的 DPS。' },
      { pt: 'Salve a build: nas partidas, as cartas que seguem ela ganham ★ BUILD.', en: 'Save the build: in your runs, the cards that follow it wear ★ BUILD.', es: 'Guarda la build: en tus partidas, las cartas que la siguen llevan ★ BUILD.', fr: 'Sauve le build : en partie, les cartes qui le suivent portent ★ BUILD.', zh: '儲存配置：對局中符合配置的卡片會標上 ★ BUILD。' },
    ],
    changes: [
      {
        title: { pt: 'Dojo e builds', en: 'Dojo and builds', es: 'Dojo y builds', fr: 'Dojo et builds', zh: '道場與配置' },
        notes: [
          { pt: 'O Dojo do Machoke fica a oeste da sua casa no lobby: vá pelo botão Dojo ou passeando até lá. Escolha qualquer Pokémon que você já tem e treine sem horda, sem relógio e sem desmaiar, com as suas melhorias da loja e Bottle Caps.', en: 'Machoke’s Dojo stands west of your home in the lobby: take the Dojo button or walk there. Pick any Pokémon you already have and train with no horde, no clock and no fainting, with your shop upgrades and Bottle Caps.', es: 'El Dojo de Machoke está al oeste de tu casa en el lobby: entra con el botón Dojo o caminando hasta allí. Elige cualquier Pokémon que ya tengas y entrena sin horda, sin reloj y sin debilitarte, con tus mejoras de la tienda y Bottle Caps.', fr: 'Le Dojo de Machoke se trouve à l’ouest de ta maison dans le lobby : passe par le bouton Dojo ou marche jusque-là. Choisis n’importe quel Pokémon que tu as déjà et entraîne-toi sans horde, sans chrono et sans K.O., avec tes améliorations de la boutique et tes Bottle Caps.', zh: 'Machoke 的道場就在大廳裡你家的西邊：按「道場」按鈕或散步過去。選一隻你已經擁有的寶可夢，在沒有怪群、沒有計時、也不會倒下的情況下修行，商店升級和 Bottle Caps 都會生效。' },
          { pt: 'No painel você sobe e desce o nível de cada golpe (e escolhe o caminho A ou B nos níveis 4 e 7), equipa itens, troca de forma e de habilidade e escolhe os alvos: 1, 3, 8 ou 24, de 16 tipos diferentes, ou o Snorlax como chefe. O medidor mostra o DPS dos últimos 5 segundos, a média e o dano de cada golpe.', en: 'In the panel you raise and lower each move’s level (and pick path A or B at levels 4 and 7), hold items, switch forms and abilities and choose the targets: 1, 3, 8 or 24, across 16 types, or Snorlax as a boss. The meter shows the DPS of the last 5 seconds, the average and each move’s damage.', es: 'En el panel subes y bajas el nivel de cada movimiento (y eliges el camino A o B en los niveles 4 y 7), equipas objetos, cambias de forma y de habilidad y eliges los blancos: 1, 3, 8 o 24, de 16 tipos distintos, o Snorlax como jefe. El medidor muestra el DPS de los últimos 5 segundos, el promedio y el daño de cada movimiento.', fr: 'Dans le panneau, tu montes et baisses le niveau de chaque capacité (et choisis la voie A ou B aux niveaux 4 et 7), équipes des objets, changes de forme et de talent et choisis les cibles : 1, 3, 8 ou 24, parmi 16 types, ou Snorlax comme boss. Le compteur affiche le DPS des 5 dernières secondes, la moyenne et les dégâts de chaque capacité.', zh: '在面板裡可以調整每個招式的等級（並在 4 級和 7 級選擇 A 或 B 路線）、攜帶道具、切換型態和特性，還能選擇靶子：1、3、8 或 24 個，涵蓋 16 種屬性，或是當作頭目的 Snorlax。計量表會顯示最近 5 秒的 DPS、平均值和每個招式的傷害。' },
          { pt: 'A aba Golpes tem três prateleiras: os golpes da família, todas as TMs (as exclusivas da loja também) e os golpes dos lendários. Como numa partida, só cabe um golpe lendário e um golpe manual por vez.', en: 'The Moves tab has three shelves: the family’s moves, every TM (the shop-exclusive ones too) and the legendaries’ moves. As in a run, only one legendary move and one manual move fit at a time.', es: 'La pestaña Movimientos tiene tres estantes: los movimientos de la familia, todas las MTs (las exclusivas de la tienda también) y los movimientos de los legendarios. Como en una partida, solo cabe un movimiento legendario y un movimiento manual a la vez.', fr: 'L’onglet Capacités a trois rayons : les capacités de la famille, toutes les CT (les exclusives de la boutique aussi) et les capacités des légendaires. Comme en partie, une seule capacité légendaire et une seule capacité manuelle à la fois.', zh: '「招式」分頁有三個貨架：家族的招式、所有招式學習器（包括商店限定的）以及傳說寶可夢的招式。和對局一樣，一次只能放一個傳說招式和一個手動招式。' },
          { pt: 'Os lendários capturados também treinam no Dojo (aba Lendários da seleção): na aba Forma você escolhe o despertar, do Nv 1 ao Nv 28, com a forma Primal ou Mega onde houver.', en: 'Captured legends train at the Dojo too (the Legends tab of the select): on the Form tab you pick the awakening, from Lv 1 to Lv 28, with the Primal or Mega form where there is one.', es: 'Los legendarios capturados también entrenan en el Dojo (pestaña Legendarios de la selección): en la pestaña Forma eliges el despertar, del Nv 1 al Nv 28, con la forma Primigenia o Mega donde la haya.', fr: 'Les légendaires capturés s’entraînent aussi au Dojo (onglet Légendaires de la sélection) : dans l’onglet Forme, tu choisis l’éveil, du Nv 1 au Nv 28, avec la forme Primo ou Méga quand il y en a une.', zh: '捕捉到的傳說寶可夢也能在道場修行（選擇畫面的「傳說」分頁）：在「型態」分頁選擇覺醒階段，從 Lv 1 到 Lv 28，有原始回歸或超級進化型態的也能切換。' },
          { pt: 'No celular, o painel do Dojo ficou mais enxuto e a lista ganhou espaço, e a câmera mantém o seu Pokémon na parte do campo que o painel deixa livre.', en: 'On phones, the Dojo’s panel is leaner and the list has more room, and the camera keeps your Pokémon in the part of the field the panel leaves open.', es: 'En el celular, el panel del Dojo es más compacto y la lista tiene más espacio, y la cámara mantiene a tu Pokémon en la parte del campo que el panel deja libre.', fr: 'Sur téléphone, le panneau du Dojo est plus compact et la liste a plus de place, et la caméra garde ton Pokémon dans la partie du terrain que le panneau laisse libre.', zh: '在手機上，道場面板更精簡、清單空間更大，鏡頭也會讓你的寶可夢待在面板沒擋住的那片場地中。' },
          { pt: 'Salvar build guarda a combinação para aquele Pokémon (e sincroniza com a sua conta). Ela nunca muda a partida: nas telas de nível, evolução e habilidade, as cartas que seguem a build ganham a marca ★ BUILD, para você não ter que pensar na hora.', en: 'Save build keeps the combo for that Pokémon (and syncs with your account). It never changes a run: on the level-up, evolution and ability screens, the cards that follow the build get the ★ BUILD mark, so you don’t have to think on the fly.', es: 'Guardar build guarda la combinación para ese Pokémon (y se sincroniza con tu cuenta). Nunca cambia la partida: en las pantallas de nivel, evolución y habilidad, las cartas que siguen la build llevan la marca ★ BUILD, para que no tengas que pensar sobre la marcha.', fr: 'Sauver le build garde la combinaison pour ce Pokémon (et se synchronise avec ton compte). Il ne change jamais la partie : sur les écrans de niveau, d’évolution et de talent, les cartes qui suivent le build portent la marque ★ BUILD, pour ne pas avoir à réfléchir dans le feu de l’action.', zh: '「儲存配置」會為那隻寶可夢記下這個組合（並同步到你的帳號）。它絕不會改變對局：在升級、進化和特性畫面中，符合配置的卡片會標上 ★ BUILD，讓你不必臨場思考。' },
        ],
      },
    ],
  },
  {
    date: '2026-10-26',
    title: { pt: 'Patreon e OG Supporters', en: 'Patreon and OG Supporters', es: 'Patreon y OG Supporters', fr: 'Patreon et OG Supporters', zh: 'Patreon 與 OG 贊助者' },
    highlights: [
      { pt: 'Agora dá para apoiar o jogo todo mês pelo Patreon: Apoiador(a) (US$ 5), Ouro (US$ 10) e Diamante (US$ 20). Vincule o Patreon no Hall da Fama e as recompensas chegam sozinhas.', en: 'You can now support the game every month on Patreon: Supporter (US$ 5), Gold (US$ 10) and Diamond (US$ 20). Link your Patreon in the Hall of Fame and the rewards arrive on their own.', es: 'Ahora puedes apoyar el juego cada mes en Patreon: Patrocinador(a) (US$ 5), Oro (US$ 10) y Diamante (US$ 20). Vincula tu Patreon en el Salón de la Fama y las recompensas llegan solas.', fr: 'Tu peux maintenant soutenir le jeu chaque mois sur Patreon : Soutien (5 US$), Or (10 US$) et Diamant (20 US$). Lie ton Patreon dans le Panthéon et les récompenses arrivent toutes seules.', zh: '現在可以在 Patreon 每月支持遊戲：贊助者（5 美元）、金級（10 美元）與鑽石級（20 美元）。在名人堂連結 Patreon，獎勵就會自動送達。' },
      { pt: 'Quem apoiou o jogo até hoje virou OG Supporter, para sempre: selo OG ao lado do nome, o título Apoiador(a) OG na caixa de presentes e uma seção só sua no Hall da Fama. Obrigado! ♥', en: 'Everyone who supported the game until today is now an OG Supporter, for good: an OG badge next to your name, the OG Supporter title in your gift box and your own section in the Hall of Fame. Thank you! ♥', es: 'Quien apoyó el juego hasta hoy ahora es OG Supporter, para siempre: insignia OG junto a tu nombre, el título Patrocinador(a) OG en tu caja de regalos y una sección propia en el Salón de la Fama. ¡Gracias! ♥', fr: 'Tous ceux qui ont soutenu le jeu jusqu’à aujourd’hui sont désormais OG Supporters, pour toujours : un badge OG à côté de ton nom, le titre Soutien OG dans ta boîte à cadeaux et ta propre section dans le Panthéon. Merci ! ♥', zh: '至今支持過遊戲的人現在都是 OG 贊助者，永久有效：名字旁的 OG 徽章、禮物箱裡的「OG 贊助者」稱號，以及名人堂裡專屬的區塊。謝謝你！♥' },
      { pt: 'O novo nível Diamante traz selo de diamante, um companheiro lendário entre os lendários que você capturou e uma votação mensal por um novo Pokémon ultrarraro.', en: 'The new Diamond tier brings a diamond badge, a legendary companion from the legendaries you have caught and a monthly vote on a new ultra-rare Pokémon.', es: 'El nuevo nivel Diamante trae insignia de diamante, un compañero legendario entre los legendarios que capturaste y una votación mensual por un nuevo Pokémon ultrarraro.', fr: 'Le nouveau palier Diamant apporte un badge diamant, un compagnon légendaire parmi les légendaires que tu as capturés et un vote mensuel pour un nouveau Pokémon ultra-rare.', zh: '全新的 鑽石級帶來鑽石徽章、從你捕獲的傳說寶可夢中挑選的傳說同伴，以及每月一次的超稀有寶可夢投票。' },
      { pt: 'Tema escuro: menus, cartas e HUD em tons escuros, mais leves para os olhos à noite. Escolha Claro, Escuro ou Sistema em Ajustes → Jogo → Tema.', en: 'Dark theme: menus, cards and HUD in dark tones, easier on the eyes at night. Pick Light, Dark or System in Settings → Game → Theme.', es: 'Tema oscuro: menús, cartas y HUD en tonos oscuros, más suaves para los ojos de noche. Elige Claro, Oscuro o Sistema en Ajustes → Juego → Tema.', fr: 'Thème sombre : menus, cartes et HUD dans des tons sombres, plus doux pour les yeux la nuit. Choisis Clair, Sombre ou Système dans Réglages → Jeu → Thème.', zh: '深色主題：選單、卡片和 HUD 改用深色調，晚上看更舒服。在設定 → 遊戲 → 主題選擇淺色、深色或跟隨系統。' },
      { pt: 'Garantia nos ovos: depois de 5 ovos do mesmo tipo sem Pokémon novo, o próximo traz um com certeza.', en: 'Egg guarantee: after 5 eggs of a kind with no new Pokémon, the next one is sure to bring one.', es: 'Garantía en los huevos: después de 5 huevos del mismo tipo sin Pokémon nuevo, el siguiente trae uno seguro.', fr: 'Garantie sur les œufs : après 5 œufs du même type sans nouveau Pokémon, le suivant en apporte un à coup sûr.', zh: '孵蛋保底：同一種蛋連續 5 顆沒孵出新寶可夢，下一顆必定是新的。' },
    ],
    changes: [
      {
        title: { pt: 'Patreon', en: 'Patreon', es: 'Patreon', fr: 'Patreon', zh: 'Patreon' },
        notes: [
          { pt: 'Três níveis mensais no Patreon. Apoiador(a) (US$ 5): selo, cargo e canal no Discord, um shiny à sua escolha (sem lendários), um companheiro que segue você nas partidas (shiny também), voto no próximo Pokémon e um lugar no Hall da Fama enquanto for membro. Ouro (US$ 10): tudo do Apoiador(a), com selo e cargo dourados e lugar permanente no Hall da Fama. Diamante (US$ 20): tudo do Ouro, com selo e cargo de diamante, companheiro lendário, votação mensal ultrarrara e um card com decoração de diamante no Hall da Fama.', en: 'Three monthly tiers on Patreon. Supporter (US$ 5): a badge, a Discord role and channel, a shiny of your choice (legendaries excluded), a companion that follows you in runs (shiny too), a vote on the next Pokémon and a spot in the Hall of Fame while you are a member. Gold (US$ 10): everything in Supporter, with a gold badge and role and a permanent spot in the Hall of Fame. Diamond (US$ 20): everything in Gold, with a diamond badge and role, a legendary companion, a monthly ultra-rare vote and a Hall of Fame card with diamond decorations.', es: 'Tres niveles mensuales en Patreon. Patrocinador(a) (US$ 5): insignia, rol y canal en Discord, un shiny a tu elección (sin legendarios), un compañero que te sigue en las partidas (también shiny), voto en el próximo Pokémon y un lugar en el Salón de la Fama mientras seas miembro. Oro (US$ 10): todo lo de Patrocinador(a), con insignia y rol dorados y un lugar permanente en el Salón de la Fama. Diamante (US$ 20): todo lo de Oro, con insignia y rol de diamante, compañero legendario, votación mensual ultrarrara y una tarjeta con decoración de diamante en el Salón de la Fama.', fr: 'Trois paliers mensuels sur Patreon. Soutien (5 US$) : un badge, un rôle et un salon Discord, un shiny au choix (hors légendaires), un compagnon qui te suit en partie (shiny aussi), un vote pour le prochain Pokémon et une place dans le Panthéon tant que tu es membre. Or (10 US$) : tout le Soutien, avec badge et rôle dorés et une place permanente dans le Panthéon. Diamant (20 US$) : tout le palier Or, avec badge et rôle diamant, un compagnon légendaire, un vote mensuel ultra-rare et une carte décorée de diamants dans le Panthéon.', zh: 'Patreon 有三個每月等級。贊助者（5 美元）：徽章、Discord 身分組與頻道、自選一隻異色寶可夢（傳說除外）、在對局中跟著你的同伴（也可以是異色）、下一隻寶可夢的投票權，以及會員期間名人堂的一席之地。金級（10 美元）：贊助者 的全部內容，加上金色徽章與身分組，以及名人堂的永久位置。鑽石級（20 美元）：金級 的全部內容，加上鑽石徽章與身分組、傳說同伴、每月超稀有投票，以及名人堂裡的鑽石裝飾卡片。' },
          { pt: 'Para receber, entre na sua conta e toque em Vincular Patreon no Hall da Fama. O nível segue a assinatura ativa: se ela for cancelada, o selo e o companheiro voltam ao que você tinha antes, e os presentes já recebidos ficam com você.', en: 'To get them, sign in and tap Link Patreon in the Hall of Fame. Your tier follows your active pledge: if it ends, the badge and companion go back to what you had before, and gifts already received stay yours.', es: 'Para recibirlas, entra en tu cuenta y toca Vincular Patreon en el Salón de la Fama. El nivel sigue la suscripción activa: si termina, la insignia y el compañero vuelven a lo que tenías antes, y los regalos ya recibidos se quedan contigo.', fr: 'Pour les recevoir, connecte-toi et touche Lier Patreon dans le Panthéon. Ton palier suit ton abonnement actif : s’il s’arrête, le badge et le compagnon reviennent à ce que tu avais avant, et les cadeaux déjà reçus restent à toi.', zh: '登入後在名人堂點選「連結 Patreon」即可領取。等級依照有效的訂閱而定：訂閱結束後，徽章與同伴會回到原本的狀態，已收到的禮物仍然屬於你。' },
          { pt: 'Todo mundo vê a votação Diamante no Hall da Fama, mas só os Apoiadores Diamante votam. Enquanto houver uma votação aberta em que você ainda não votou, o card do Hall da Fama no lobby avisa e abre direto nela.', en: 'Everyone can see the Diamond poll in the Hall of Fame, but only Diamond Supporters vote. While a poll you haven’t voted in is open, the Hall of Fame card in the lobby lets you know and opens straight onto it.', es: 'Todos ven la votación Diamante en el Salón de la Fama, pero solo votan los Patrocinadores Diamante. Mientras haya una votación abierta en la que todavía no votaste, la tarjeta del Salón de la Fama en el lobby te avisa y abre directo en ella.', fr: 'Tout le monde voit le vote Diamant dans le Panthéon, mais seuls les Soutiens Diamant votent. Tant qu’un vote où tu n’as pas encore voté est ouvert, la carte du Panthéon dans le lobby te prévient et l’ouvre directement.', zh: '所有人都能在名人堂看到鑽石投票，但只有鑽石贊助者可以投票。只要還有你尚未投票的投票進行中，大廳的名人堂卡片就會提醒你，並直接開啟投票。' },
        ],
      },
      {
        title: { pt: 'OG Supporters', en: 'OG Supporters', es: 'OG Supporters', fr: 'OG Supporters', zh: 'OG 贊助者' },
        notes: [
          { pt: 'Todo mundo que doou antes do Patreon virou OG Supporter e mantém tudo o que ganhou para sempre: nível, selo, título, moldura, shiny, companheiro e cargo no Discord. Quem doou R$ 50 ou US$ 10 no total segue Ouro.', en: 'Everyone who donated before Patreon is now an OG Supporter and keeps everything they earned for good: tier, badge, title, frame, shiny, companion and Discord role. Anyone who gave R$ 50 or US$ 10 in total stays Gold.', es: 'Todos los que donaron antes de Patreon ahora son OG Supporters y conservan para siempre todo lo que ganaron: nivel, insignia, título, marco, shiny, compañero y rol en Discord. Quien donó R$ 50 o US$ 10 en total sigue siendo Oro.', fr: 'Tous ceux qui ont fait un don avant Patreon sont désormais OG Supporters et gardent pour toujours tout ce qu’ils ont gagné : palier, badge, titre, cadre, shiny, compagnon et rôle Discord. Ceux qui ont donné 50 R$ ou 10 US$ au total restent Or.', zh: '在 Patreon 之前捐款的所有人現在都是 OG 贊助者，永久保留已獲得的一切：等級、徽章、稱號、外框、異色寶可夢、同伴與 Discord 身分組。累計捐款 50 雷亞爾或 10 美元的人維持金級。' },
          { pt: 'Os OGs ganham um selo OG ao lado do selo do nível (no ranking, no perfil, no Cartão de Treinador e no Hall da Fama), o título Apoiador(a) OG na caixa de presentes, o cargo OG Supporter no Discord e uma seção própria no Hall da Fama. Assinar o Patreon soma: o selo OG continua lá.', en: 'OGs get an OG badge next to their tier badge (on the ranking, the profile, the Trainer Card and the Hall of Fame), the OG Supporter title in the gift box, the OG Supporter role on Discord and their own section in the Hall of Fame. Joining Patreon adds to it: the OG badge stays.', es: 'Los OG reciben una insignia OG junto a la de su nivel (en el ranking, el perfil, la Tarjeta de Entrenador y el Salón de la Fama), el título Patrocinador(a) OG en la caja de regalos, el rol OG Supporter en Discord y una sección propia en el Salón de la Fama. Suscribirte a Patreon suma: la insignia OG se queda.', fr: 'Les OG reçoivent un badge OG à côté du badge de leur palier (dans le classement, le profil, la Carte de Dresseur et le Panthéon), le titre Soutien OG dans la boîte à cadeaux, le rôle OG Supporter sur Discord et leur propre section dans le Panthéon. Rejoindre Patreon s’ajoute : le badge OG reste.', zh: 'OG 會在等級徽章旁多一枚 OG 徽章（排行榜、個人檔案、訓練家卡與名人堂），禮物箱裡收到「OG 贊助者」稱號、Discord 上的 OG Supporter 身分組，以及名人堂裡的專屬區塊。訂閱 Patreon 會再疊加：OG 徽章會一直保留。' },
          { pt: 'As doações avulsas na página Apoie continuam: elas tornam você Apoiador(a) para sempre. O Ouro agora vem só pelo Patreon (US$ 10 por mês).', en: 'One-time donations on the Support page are still there: they make you a Supporter for good. Gold now comes only from Patreon (US$ 10 a month).', es: 'Las donaciones únicas en la página Apoya siguen: te convierten en Patrocinador(a) para siempre. Oro ahora solo llega por Patreon (US$ 10 al mes).', fr: 'Les dons ponctuels sur la page Soutenir sont toujours là : ils font de toi un Soutien pour toujours. Or ne s’obtient plus que par Patreon (10 US$ par mois).', zh: '支持頁面的單次捐款依然保留：會讓你永久成為贊助者。金級現在只能透過 Patreon（每月 10 美元）取得。' },
        ],
      },
      {
        title: { pt: 'Tema escuro', en: 'Dark theme', es: 'Tema oscuro', fr: 'Thème sombre', zh: '深色主題' },
        notes: [
          { pt: 'Novo ajuste em Ajustes → Jogo → Tema: Claro, Escuro ou Sistema, que segue o modo escuro do celular ou do computador (o padrão). O tema escuro vale para os menus, as cartas, o HUD e as páginas do site, como o guia e o Pokédex; o mundo do jogo continua igual.', en: 'A new setting in Settings → Game → Theme: Light, Dark or System, which follows your phone’s or computer’s dark mode (the default). The dark theme covers menus, cards, the HUD and the site’s pages, like the guide and the Pokédex; the game world stays the same.', es: 'Un ajuste nuevo en Ajustes → Juego → Tema: Claro, Oscuro o Sistema, que sigue el modo oscuro del celular o de la computadora (el predeterminado). El tema oscuro cubre los menús, las cartas, el HUD y las páginas del sitio, como la guía y la Pokédex; el mundo del juego sigue igual.', fr: 'Un nouveau réglage dans Réglages → Jeu → Thème : Clair, Sombre ou Système, qui suit le mode sombre de ton téléphone ou de ton ordinateur (par défaut). Le thème sombre s’applique aux menus, aux cartes, au HUD et aux pages du site, comme le guide et le Pokédex ; le monde du jeu reste le même.', zh: '設定 → 遊戲 → 主題 新增選項：淺色、深色，或跟隨手機或電腦深色模式的「跟隨系統」（預設）。深色主題套用在選單、卡片、HUD 以及網站頁面（例如指南和圖鑑）；遊戲世界維持不變。' },
        ],
      },
      {
        title: { pt: 'Garantia nos ovos', en: 'Egg guarantee', es: 'Garantía en los huevos', fr: 'Garantie sur les œufs', zh: '孵蛋保底' },
        notes: [
          { pt: 'Cada tipo de ovo (comum, raro, ultra raro, Assombrado, do Kecleon) conta os ovos chocados seguidos sem Pokémon novo. Depois de 5, o próximo ovo daquele tipo traz uma família que você ainda não tem, com certeza, e a contagem volta a zero. A incubadora mostra a contagem de cada tipo e marca com NOVO! o ovo garantido.', en: 'Each kind of egg (common, rare, ultra rare, Haunted, Kecleon) counts the eggs hatched in a row with no new Pokémon. After 5, the next egg of that kind is sure to bring a family you don’t have yet, and the count starts over. The incubator shows each kind’s count and tags the guaranteed egg NEW!.', es: 'Cada tipo de huevo (común, raro, ultra raro, Embrujado, de Kecleon) cuenta los huevos eclosionados seguidos sin Pokémon nuevo. Después de 5, el siguiente huevo de ese tipo trae seguro una familia que todavía no tienes, y la cuenta vuelve a cero. La incubadora muestra la cuenta de cada tipo y marca con ¡NUEVO! el huevo garantizado.', fr: 'Chaque type d’œuf (commun, rare, ultra rare, Hanté, de Kecleon) compte les œufs éclos d’affilée sans nouveau Pokémon. Après 5, le prochain œuf de ce type apporte à coup sûr une famille que tu n’as pas encore, et le compte repart de zéro. L’incubateur affiche le compte de chaque type et marque l’œuf garanti NOUVEAU!.', zh: '每種蛋（普通、稀有、超稀有、鬧鬼、Kecleon）都會計算連續孵出、沒有新寶可夢的蛋數。滿 5 顆後，該種蛋的下一顆必定孵出你還沒有的家族，計數重新歸零。孵化器會顯示每種蛋的計數，並在保底的蛋上標示 NEW!。' },
        ],
      },
      {
        title: { pt: 'Névoa mais leve', en: 'Lighter fog', es: 'Niebla más ligera', fr: 'Brouillard plus léger', zh: '更淡的霧' },
        notes: [
          { pt: 'A névoa agora vem mais leve: o círculo limpo em volta de você é maior e o véu nas bordas é mais fino, então a horda continua visível sem forçar a vista. Em Ajustes → Jogo → Névoa dá para voltar à névoa Normal ou desligá-la (OFF deixa só uma bruma suave).', en: 'Fog is now lighter: the clear circle around you is bigger and the veil at the edges is thinner, so the horde stays visible without straining your eyes. In Settings → Game → Fog you can go back to Normal fog or turn it OFF (just a soft haze stays).', es: 'La niebla ahora es más ligera: el círculo despejado a tu alrededor es más grande y el velo en los bordes es más fino, así la horda sigue visible sin forzar la vista. En Ajustes → Juego → Niebla puedes volver a la niebla Normal o apagarla (OFF deja solo una bruma suave).', fr: 'Le brouillard est désormais plus léger : le cercle dégagé autour de toi est plus grand et le voile sur les bords plus fin, la horde reste visible sans te fatiguer les yeux. Dans Réglages → Jeu → Brouillard, tu peux revenir au brouillard Normal ou le couper (OFF ne laisse qu’une légère brume).', zh: '霧現在變淡了：你周圍的清晰範圍更大，邊緣的霧幕更薄，不用瞇眼也看得到敵群。在「設定 → 遊戲 → 霧」可以改回一般的霧，或把它關掉（關閉後只留下淡淡的薄霧）。' },
        ],
      },
      {
        title: { pt: 'Shiny da sorte', en: 'Lucky shinies', es: 'Shiny de la suerte', fr: 'Chromatiques chanceux', zh: '幸運異色' },
        notes: [
          { pt: 'O shiny 1 em 64 ao começar uma partida agora vale só para os iniciais. Os Pokémon dos ovos e os lendários não saem mais shiny assim: o shiny deles vem do ovo, da loja e das capturas. Reiniciar a partida até sair shiny não vale mais.', en: 'The 1 in 64 shiny at the start of a run now applies only to starters. Pokémon from eggs and legendaries no longer roll it: their shinies come from eggs, the shop and captures. Restarting until it rolls shiny no longer works.', es: 'El shiny 1 en 64 al empezar una partida ahora vale solo para los iniciales. Los Pokémon de huevos y los legendarios ya no salen shiny así: su shiny viene de los huevos, la tienda y las capturas. Reiniciar la partida hasta que salga shiny ya no sirve.', fr: 'Le chromatique à 1 sur 64 en début de partie ne vaut plus que pour les starters. Les Pokémon des œufs et les légendaires ne peuvent plus l’obtenir ainsi : leurs chromatiques viennent des œufs, de la boutique et des captures. Relancer la partie jusqu’à tomber dessus ne marche plus.', zh: '開局時 1/64 的異色現在只適用於御三家。蛋裡孵出的寶可夢和傳說寶可夢不會再這樣變成異色：牠們的異色來自孵蛋、商店和捕獲。反覆重開直到出現異色已經行不通。' },
        ],
      },
    ],
  },
  {
    date: '2026-10-25',
    title: { pt: 'Co-op online, mini mapa e controles para canhotos', en: 'Online co-op, mini map and left-handed controls', es: 'Co-op en línea, minimapa y controles para zurdos', fr: 'Coop en ligne, mini-carte et commandes pour gauchers', zh: '線上合作、小地圖與左手操作' },
    highlights: [
      { pt: 'O co-op chegou para todo mundo: até 4 treinadores na mesma partida, cada um com o seu Pokémon. É só tocar em Co-op no lobby.', en: 'Co-op is here for everyone: up to 4 trainers in the same run, each with their own Pokémon. Just tap Co-op in the lobby.', es: 'El co-op llegó para todos: hasta 4 entrenadores en la misma partida, cada uno con su Pokémon. Solo toca Co-op en el lobby.', fr: 'La coop arrive pour tout le monde : jusqu’à 4 dresseurs dans la même partie, chacun avec son Pokémon. Touche simplement Coop dans le lobby.', zh: '合作模式向所有人開放：最多 4 位訓練家同場對局，每人帶著自己的寶可夢。在大廳點選「合作模式」即可。' },
      { pt: 'Chame a turma pelo link da sala, pelo código de 5 letras ou pela sua lista de Amigos, que mostra quem está online.', en: 'Bring your friends with the room link, the 5-character code or your Friends list, which shows who’s online.', es: 'Invita a tus amigos con el enlace de la sala, el código de 5 caracteres o tu lista de Amigos, que muestra quién está en línea.', fr: 'Invite tes amis avec le lien du salon, le code à 5 caractères ou ta liste d’amis, qui montre qui est en ligne.', zh: '用房間連結、5 碼房間代碼或好友名單邀請朋友，名單會顯示誰在線上。' },
      { pt: 'Mini mapa no canto da tela: lagos, penhascos, bosques, construções e eventos ao seu redor, com o norte para cima.', en: 'A mini map in the corner of the screen: lakes, cliffs, groves, landmarks and events around you, north up.', es: 'Un minimapa en la esquina de la pantalla: lagos, acantilados, bosques, construcciones y eventos a tu alrededor, con el norte arriba.', fr: 'Une mini-carte dans le coin de l’écran : lacs, falaises, bosquets, constructions et événements autour de toi, nord en haut.', zh: '畫面角落的小地圖：你周圍的湖泊、懸崖、樹林、建築和事件，北方朝上。' },
      { pt: 'Os chefes do mapa ganharam um contorno dourado, fácil de achar no meio da horda, e uma seta dourada na borda da tela quando estão fora dela.', en: 'Bosses on the map now wear a gold outline, easy to spot in the horde, and a gold arrow on the screen’s edge points to them when they’re off screen.', es: 'Los jefes del mapa ahora tienen un contorno dorado, fácil de ver en medio de la horda, y una flecha dorada en el borde de la pantalla cuando están fuera de ella.', fr: 'Les boss de la carte ont maintenant un contour doré, facile à repérer dans la horde, et une flèche dorée au bord de l’écran quand ils sont hors champ.', zh: '地圖上的頭目現在有金色外框，在怪群中一眼就能看到；離開畫面時，邊緣的金色箭頭會指出牠們的位置。' },
      { pt: 'No celular, os botões de ataque especial, bote e Mega podem ir para a esquerda, com o joystick fixo à direita: Ajustes → Controles → Lado dos botões.', en: 'On phones, the special attack, lunge and Mega buttons can move to the left, with the fixed joystick on the right: Settings → Controls → Button side.', es: 'En el celular, los botones de ataque especial, embestida y Mega pueden ir a la izquierda, con el joystick fijo a la derecha: Ajustes → Controles → Lado de los botones.', fr: 'Sur mobile, les boutons d’attaque spéciale, de ruée et de Méga peuvent passer à gauche, avec le joystick fixe à droite : Réglages → Commandes → Côté des boutons.', zh: '在手機上，特殊攻擊、突進和超級進化按鈕可以移到左側，固定搖桿則移到右側：設定 → 操作 → 按鈕位置。' },
    ],
    changes: [
      {
        title: { pt: 'Co-op online', en: 'Online co-op', es: 'Co-op en línea', fr: 'Coop en ligne', zh: '線上合作' },
        notes: [
          {
            pt: 'No lobby, Co-op → Criar sala. Compartilhe o link ou o código, cada um escolhe o seu Pokémon e fica pronto, e o anfitrião escolhe a dificuldade e começa. Um link de sala leva direto para ela.',
            en: 'In the lobby, Co-op → Create room. Share the link or the code, everyone picks their Pokémon and gets ready, and the host picks the difficulty and starts. A room link takes you straight in.',
            es: 'En el lobby, Co-op → Crear sala. Comparte el enlace o el código, cada uno elige su Pokémon y se pone listo, y el anfitrión elige la dificultad y empieza. Un enlace de sala te lleva directo.',
            fr: 'Dans le lobby, Coop → Créer un salon. Partage le lien ou le code, chacun choisit son Pokémon et se met prêt, puis l’hôte choisit la difficulté et lance la partie. Un lien de salon t’y emmène directement.',
            zh: '在大廳選擇「合作模式」→「建立房間」。分享連結或代碼，每個人選好寶可夢並準備，房主選擇難度後開始。點房間連結就能直接加入。',
          },
          {
            pt: 'Para jogar junto é preciso uma conta com um @nome: é ele que a equipe vê.',
            en: 'Playing together needs an account with a @name: it’s what your team sees.',
            es: 'Para jugar juntos necesitas una cuenta con un @nombre: es lo que ve tu equipo.',
            fr: 'Pour jouer ensemble, il faut un compte avec un @nom : c’est ce que voit ton équipe.',
            zh: '一起玩需要一個有 @名稱 的帳號，隊友看到的就是它。',
          },
          {
            pt: 'Na partida, todo mundo sobe de nível junto e escolhe ao mesmo tempo. A horda, os chefes e o ₽ crescem com o número de jogadores, e cada um ganha os próprios TMs, Poké Balls, prêmios de Alfa e Mega Pedras. A partida termina quando ninguém mais consegue continuar.',
            en: 'In a run, everyone levels up together and picks at the same time. The horde, bosses and ₽ grow with the number of players, and each player gets their own TMs, Poké Balls, Alpha prizes and Mega Stones. The run ends when nobody can carry on.',
            es: 'En la partida, todos suben de nivel juntos y eligen al mismo tiempo. La horda, los jefes y los ₽ crecen con el número de jugadores, y cada uno recibe sus propias MT, Poké Balls, premios de Alfa y Megapiedras. La partida termina cuando nadie más puede seguir.',
            fr: 'En partie, tout le monde monte de niveau ensemble et choisit en même temps. La horde, les boss et les ₽ grandissent avec le nombre de joueurs, et chacun reçoit ses propres CT, Poké Balls, prix d’Alpha et Méga-Gemmes. La partie se termine quand plus personne ne peut continuer.',
            zh: '對局中，全隊一起升級、同時選擇。獸群、頭目和 ₽ 會隨玩家人數增加，每位玩家都會拿到自己的招式學習器、精靈球、頭目獎勵和超級石。沒有人能繼續時，對局才會結束。',
          },
          {
            pt: 'A EXP é da equipe e o ₽ é dividido entre todos. Quem desmaia vira uma Poké Ball até um amigo chegar perto para reanimar.',
            en: 'EXP is shared by the team and the ₽ is split among everyone. Whoever faints becomes a Poké Ball until a friend comes close to revive them.',
            es: 'La EXP es del equipo y los ₽ se reparten entre todos. Quien se debilita se vuelve una Poké Ball hasta que un amigo se acerque a reanimarlo.',
            fr: 'L’EXP est partagée par l’équipe et les ₽ sont partagés entre tous. Celui qui est K.O. devient une Poké Ball jusqu’à ce qu’un ami s’approche pour le ranimer.',
            zh: '經驗值由全隊共享，₽ 由所有人平分。倒下的人會變成精靈球，等隊友靠近就能復活。',
          },
          {
            pt: 'Em Amigos, adicione pelo @nome, veja quem está online, numa sala ou jogando, e convide direto para a sua sala. Se a conexão cair, o jogo reconecta e você volta de onde parou.',
            en: 'In Friends, add people by @name, see who’s online, in a room or playing, and invite them straight to your room. If your connection drops, the game reconnects and you pick up where you left off.',
            es: 'En Amigos, agrega gente por @nombre, mira quién está en línea, en una sala o jugando, e invítalos directo a tu sala. Si se cae la conexión, el juego se reconecta y vuelves donde estabas.',
            fr: 'Dans Amis, ajoute des joueurs par @nom, vois qui est en ligne, dans un salon ou en partie, et invite-les directement dans ton salon. Si la connexion coupe, le jeu se reconnecte et tu reprends là où tu en étais.',
            zh: '在「好友」中用 @名稱 加好友，查看誰在線上、在房間裡或正在遊戲，並直接邀請他們進你的房間。連線中斷時，遊戲會自動重連，讓你從中斷處繼續。',
          },
          {
            pt: 'Por enquanto ficam só nas partidas solo: a caverna, o cemitério e o céu, as construções do mapa, os domínios das fendas (os lendários lutam na arena antiga), o Modo Lendário, a Mochila e os TMs e itens da loja, o Surto do dia, a Noite das Bruxas, o Desafio do dia e o ranking.',
            en: 'For now these stay in solo runs: the cave, the graveyard and the sky, the map’s landmarks, rift domains (legendaries fight in the old arena), Legend Mode, the Bag and the shop’s TMs and items, the daily Outbreak, Halloween Night, the Daily Challenge and the ranking.',
            es: 'Por ahora se quedan en las partidas en solitario: la cueva, el cementerio y el cielo, las construcciones del mapa, los dominios de las grietas (los legendarios pelean en la arena antigua), el Modo Legendario, la Mochila y las MT y objetos de la tienda, la Horda del día, la Noche de Brujas, el Desafío del día y el ranking.',
            fr: 'Pour l’instant, restent en solo : la grotte, le cimetière et le ciel, les constructions de la carte, les domaines des failles (les légendaires combattent dans l’ancienne arène), le Mode Légendaire, le Sac et les CT et objets de la boutique, l’Apparition massive du jour, la Nuit des Sorcières, le Défi du jour et le classement.',
            zh: '目前以下內容仍只在單人對局中：洞窟、墓地和天空、地圖建築、裂縫領域（傳說寶可夢在舊競技場戰鬥）、傳說模式、背包與商店的招式學習器和道具、今日大量出現、女巫之夜、每日挑戰和排行榜。',
          },
        ],
      },
      {
        title: { pt: 'Mini mapa', en: 'Mini map', es: 'Minimapa', fr: 'Mini-carte', zh: '小地圖' },
        notes: [
          {
            pt: 'O mapa mostra o terreno do bioma, a área da tela, os eventos (altares, fontes, baús, Meowth, o Tutor de Golpes, as missões), as construções, as Poké Balls, TMs e Mega Pedras no chão e os seus companheiros de time. A horda selvagem fica de fora.',
            en: 'The map shows the biome’s terrain, the area on screen, events (altars, fountains, chests, Meowth, the Move Tutor, missions), landmarks, Poké Balls, TMs and Mega Stones on the ground, and your teammates. The wild horde stays off it.',
            es: 'El mapa muestra el terreno del bioma, el área en pantalla, los eventos (altares, fuentes, cofres, Meowth, el Tutor de Movimientos, las misiones), las construcciones, las Poké Balls, MTs y Megapiedras en el suelo y a tus compañeros de equipo. La horda salvaje queda fuera.',
            fr: 'La carte montre le terrain du biome, la zone à l’écran, les événements (autels, fontaines, coffres, Meowth, le Maître des capacités, les missions), les constructions, les Poké Balls, CT et Méga-Gemmes au sol et tes coéquipiers. La horde sauvage n’y figure pas.',
            zh: '地圖會顯示生態區的地形、畫面範圍、事件（祭壇、泉水、寶箱、Meowth、招式教學、任務）、建築、地上的精靈球、招式學習器和超級石，以及你的隊友。野生群體不會顯示。',
          },
          {
            pt: 'Dentro de uma fenda, da caverna ou do cemitério, o mapa mostra o lugar de perto: o chão da arena, os corredores e a escada da caverna, a Pedra Peculiar do cemitério.',
            en: 'Inside a rift, the cave or the graveyard, the map shows the place up close: the arena’s floor, the cave’s corridors and stairs, the graveyard’s keystone.',
            es: 'Dentro de una grieta, la cueva o el cementerio, el mapa muestra el lugar de cerca: el suelo de la arena, los pasillos y la escalera de la cueva, la Piedra Espíritu del cementerio.',
            fr: 'Dans une faille, la grotte ou le cimetière, la carte montre le lieu de près : le sol de l’arène, les couloirs et l’escalier de la grotte, la Clé de Voûte du cimetière.',
            zh: '在裂縫、洞窟或墓地裡，地圖會近距離顯示該地點：競技場的地面、洞窟的通道和樓梯、墓地的 Odd Keystone。',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'Quem abria o jogo com a janela em exatamente 1920×1080 (tela cheia num monitor 1080p) via o mapa num quadradinho no canto de cima, no lobby e na partida. Agora ele ocupa a tela toda desde o começo.',
            en: 'Opening the game in a window of exactly 1920×1080 (fullscreen on a 1080p monitor) showed the map in a small box in the top corner, in the lobby and in runs. It now fills the screen from the start.',
            es: 'Quien abría el juego con la ventana en exactamente 1920×1080 (pantalla completa en un monitor 1080p) veía el mapa en un cuadrito en la esquina de arriba, en el lobby y en la partida. Ahora ocupa toda la pantalla desde el principio.',
          },
          {
            pt: 'Com o mouse e o teclado juntos, um Enter num botão já clicado contava duas vezes: o Jogar começava duas partidas e a escolha de golpe da primeira ficava congelada na frente; no lobby, duas telas abriam e a de baixo ficava presa atrás. Agora cada aperto conta uma vez.',
            en: 'With mouse and keyboard together, Enter on a button you had clicked counted twice: Play started two runs and the first one’s move pick stayed frozen on top; in the lobby, two screens opened and the one below got stuck behind. Each press now counts once.',
            es: 'Con el mouse y el teclado juntos, un Enter en un botón ya clicado contaba dos veces: Jugar empezaba dos partidas y la elección de ataque de la primera se quedaba congelada encima; en el lobby, se abrían dos pantallas y la de abajo quedaba atrapada detrás. Ahora cada pulsación cuenta una vez.',
          },
          {
            pt: 'Magic Guard (Alakazam, Armarouge e lendários) deixava passar as poças de veneno dos cuspidores, as pedras que o mundo espalha pelo chão e as áreas que os chefes deixam no chão, além do custo do Life Orb, da queimadura do Flame Orb e do Bad Dreams do Darkrai. Agora só golpes diretos ferem, como a descrição promete.',
            en: 'Magic Guard (Alakazam, Armarouge and legendaries) let through spitters’ poison puddles, the rocks the world scatters on the ground and the patches bosses leave behind, plus Life Orb’s cost, Flame Orb’s burn and Darkrai’s Bad Dreams. Now only direct hits hurt, as its description promises.',
            es: 'Magic Guard (Alakazam, Armarouge y legendarios) dejaba pasar los charcos de veneno de los escupidores, las rocas que el mundo esparce por el suelo y las zonas que dejan los jefes, además del costo del Life Orb, la quemadura del Flame Orb y el Bad Dreams de Darkrai. Ahora solo los golpes directos hieren, como promete su descripción.',
            fr: 'Magic Guard (Alakazam, Armarouge et légendaires) laissait passer les flaques de poison des cracheurs, les rochers que le monde sème au sol et les zones laissées par les boss, ainsi que le coût du Life Orb, la brûlure du Flame Orb et le Bad Dreams de Darkrai. Désormais, seuls les coups directs blessent, comme le promet sa description.',
            zh: 'Magic Guard（Alakazam、Armarouge 與傳說寶可夢）之前擋不住吐射者的毒池、世界散落在地上的岩石與頭目留下的區域，也擋不住 Life Orb 的代價、Flame Orb 的灼傷和 Darkrai 的 Bad Dreams。現在只有直接攻擊會造成傷害，正如說明所寫。',
          },
        ],
      },
      {
        title: { pt: 'Escolha de parceiro e fim da partida', en: 'Partner select and the end of a run', es: 'Elección de compañero y fin de la partida' },
        notes: [
          {
            pt: 'Aleatório: o novo botão ao lado das abas (ou a tecla R) escolhe ao acaso um Pokémon desbloqueado da aba aberta (Iniciais, Ovos ou Lendários), nunca o que já está selecionado. Ele só seleciona: confira o painel e aperte Começar quando quiser.',
            en: 'Random: the new button beside the tabs (or the R key) picks an unlocked Pokémon from the open tab (Starters, Eggs or Legendaries) at random, never the one already selected. It only selects: check its panel and press Start when you’re ready.',
            es: 'Aleatorio: el nuevo botón junto a las pestañas (o la tecla R) elige al azar un Pokémon desbloqueado de la pestaña abierta (Iniciales, Huevos o Legendarios), nunca el que ya está seleccionado. Solo selecciona: revisa su panel y presiona Empezar cuando quieras.',
          },
          {
            pt: 'Tocar num Pokémon só seleciona, mesmo tocando de novo: a partida começa no botão Começar (ou Enter). O escolhido vira seu parceiro na hora, com a cor Normal ou Shiny que você deixou, então Voltar mostra ele no lobby.',
            en: 'Tapping a Pokémon only selects it, even on a second tap: the run starts from the Start button (or Enter). Your pick becomes your partner right away, in the Normal or Shiny colors you set, so Back shows it in the lobby.',
            es: 'Tocar un Pokémon solo lo selecciona, aunque lo toques de nuevo: la partida empieza con el botón Empezar (o Enter). El elegido se vuelve tu compañero al instante, con el color Normal o Shiny que dejaste, así que Volver lo muestra en el lobby.',
          },
          {
            pt: 'A tela de resultado ganhou o botão Lobby, ao lado de Tentar de novo e Trocar Pokémon. Os ₽, os ovos e o ranking da partida contam do mesmo jeito.',
            en: 'The results screen got a Lobby button, next to Try again and Change Pokémon. The run’s ₽, eggs and ranking count just the same.',
            es: 'La pantalla de resultados tiene un botón Lobby, junto a Reintentar y Cambiar Pokémon. Los ₽, los huevos y el ranking de la partida cuentan igual.',
          },
          {
            pt: 'O golpe final: quando seu Pokémon desmaia, a tela de resultado diz o que te derrubou, com o nome do Pokémon (Alfa, se era um), o ataque quando ele tem nome (os golpes finais dos chefes) ou o tipo de acerto (contato, projétil, raio, explosão, área, lava, armadilha, ataque do mundo) e o dano. Embaixo, os dois golpes que vieram antes. Pedido de jogadores no Discord.',
            en: 'The final blow: when your Pokémon faints, the results screen says what took you down, with the Pokémon’s name (Alpha, if it was one), the attack when it has a name (bosses’ ultimates) or the kind of hit (contact, shot, beam, blast, zone, lava, trap, world attack) and the damage. Below it, the two hits that came before. Requested by players on Discord.',
            es: 'El golpe final: cuando tu Pokémon se debilita, la pantalla de resultados dice qué te derribó, con el nombre del Pokémon (Alfa, si lo era), el ataque cuando tiene nombre (los golpes finales de los jefes) o el tipo de golpe (contacto, proyectil, rayo, explosión, zona, lava, trampa, ataque del mundo) y el daño. Debajo, los dos golpes que vinieron antes. Pedido de jugadores en Discord.',
          },
        ],
      },
      {
        title: { pt: 'Avisos na partida', en: 'Run alerts', es: 'Avisos en partida', fr: 'Alertes en partie' },
        notes: [
          {
            pt: 'Em Ajustes > Jogo, escolha quais avisos aparecem durante a partida. Só importantes mantém chefes chegando, fendas, perigos e eventos que pedem ação (Meowth, o Tutor, missões, a Mega pronta) e esconde drops, berries, shinies avistados e afins. Nenhum esconde todos.',
            en: 'In Settings > Game, pick which alerts show during a run. Important only keeps incoming bosses, rifts, dangers and events that need you (Meowth, the Move Tutor, missions, a Mega ready) and hides drops, berries, shinies spotted and the like. None hides them all.',
            es: 'En Ajustes > Juego, elige qué avisos aparecen durante la partida. Solo importantes mantiene los jefes que llegan, las grietas, los peligros y los eventos que piden acción (Meowth, el Tutor, misiones, la Mega lista) y oculta drops, bayas, shinies avistados y similares. Ninguno los oculta todos.',
          },
          {
            pt: 'No celular em pé, os avisos ficaram mais compactos, no máximo dois por vez logo abaixo do HUD, e os de shiny ganharam uma caixa dourada. Pedidos de jogadores no Discord.',
            en: 'On a phone held upright, alerts are more compact, at most two at a time right under the HUD, and shiny ones got a gold box. Requested by players on Discord.',
            es: 'En el celular en vertical, los avisos son más compactos, como máximo dos a la vez justo debajo del HUD, y los de shiny tienen una caja dorada. Pedidos de jugadores en Discord.',
          },
        ],
      },
      {
        title: { pt: 'Dano por golpe na pausa', en: 'Damage by move in the pause menu', es: 'Daño por ataque en la pausa' },
        notes: [
          {
            pt: 'A tela de pausa mostra o dano total da partida e o de cada golpe, em ordem, com o DPS médio de cada um (dano dividido pelo tempo jogado até agora).',
            en: 'The pause screen shows the run’s total damage and each move’s, in order, with each one’s average DPS (damage divided by the time played so far).',
            es: 'La pantalla de pausa muestra el daño total de la partida y el de cada ataque, en orden, con el DPS promedio de cada uno (daño dividido por el tiempo jugado hasta ahora).',
          },
        ],
      },
      {
        title: { pt: 'Botões à esquerda e joystick fixo ajustável', en: 'Buttons on the left and an adjustable fixed joystick', es: 'Botones a la izquierda y joystick fijo ajustable', fr: 'Boutons à gauche et joystick fixe réglable', zh: '按鈕移到左側，固定搖桿可調整' },
        notes: [
          {
            pt: 'Em Ajustes → Controles, o novo “Lado dos botões” espelha a parte de baixo da tela no celular: especial, bote e Mega vão para a esquerda, e o quadro de HP e o joystick fixo para a direita. Pedido de quem joga movendo com a mão direita.',
            en: 'In Settings → Controls, the new “Button side” mirrors the bottom of the screen on phones: special, lunge and Mega go to the left, the HP box and the fixed joystick to the right. Asked for by players who move with their right hand.',
            es: 'En Ajustes → Controles, el nuevo “Lado de los botones” refleja la parte de abajo de la pantalla en el celular: especial, embestida y Mega van a la izquierda, y el cuadro de PS y el joystick fijo a la derecha. Lo pidieron quienes se mueven con la mano derecha.',
            fr: 'Dans Réglages → Commandes, le nouveau « Côté des boutons » inverse le bas de l’écran sur mobile : spéciale, ruée et Méga passent à gauche, l’encadré des PV et le joystick fixe à droite. Demandé par ceux qui se déplacent de la main droite.',
            zh: '在設定 → 操作中，新的「按鈕位置」會在手機上把畫面下方左右對調：特殊攻擊、突進和超級進化移到左側，HP 框和固定搖桿移到右側。這是用右手移動的玩家提出的建議。',
          },
          {
            pt: 'Com o joystick fixo, “Altura do joystick” e “Distância da borda” tiram ele do canto, em três degraus cada, para celulares de todos os tamanhos.',
            en: 'With the fixed joystick, “Joystick height” and “Distance from edge” take it out of the corner, three steps each, for phones of every size.',
            es: 'Con el joystick fijo, “Altura del joystick” y “Distancia del borde” lo sacan de la esquina, en tres pasos cada uno, para celulares de todos los tamaños.',
            fr: 'Avec le joystick fixe, « Hauteur du joystick » et « Distance du bord » le sortent du coin, en trois crans chacun, pour les téléphones de toutes les tailles.',
            zh: '使用固定搖桿時，「搖桿高度」和「與邊緣距離」可以把它移出角落，各有三段，適合各種尺寸的手機。',
          },
          {
            pt: 'Os avisos da partida (evento, surto, Mega Stone…) respeitam o espaço da coluna deles: no celular deitado, um de cada vez quando falta altura, em vez de cobrir os botões.',
            en: 'In-run notices (event, outbreak, Mega Stone…) keep to their column’s room: on a phone held sideways, one at a time when there’s no height to spare, instead of covering the buttons.',
            es: 'Los avisos de la partida (evento, brote, Mega Stone…) respetan el espacio de su columna: en el celular en horizontal, uno a la vez cuando falta altura, en vez de tapar los botones.',
            fr: 'Les annonces de la partie (événement, apparition massive, Mega Stone…) restent dans leur colonne : sur un téléphone à l’horizontale, une à la fois quand la hauteur manque, au lieu de couvrir les boutons.',
            zh: '對局中的提示（活動、大量出現、Mega Stone……）會守在自己的欄位裡：手機橫拿、高度不夠時一次只顯示一則，不再蓋住按鈕。',
          },
        ],
      },
      {
        title: { pt: 'Visibilidade na partida', en: 'Visibility in a run', es: 'Visibilidad en la partida', fr: 'Visibilité en partie', zh: '對局中的辨識度' },
        notes: [
          {
            pt: 'Todo chefe que aparece no mapa ganha um contorno dourado, como o vermelho dos Alfas, e uma seta dourada na borda da tela enquanto está fora de vista. Os lendários continuam com a seta vermelha, e um chefe furioso troca o dourado pelo vermelho piscando.',
            en: 'Every boss that shows up on the map gets a gold outline, like the Alphas’ red one, and a gold arrow on the screen’s edge while it’s out of view. Legendaries keep their red arrow, and an enraged boss swaps the gold for the flickering red.',
            es: 'Todo jefe que aparece en el mapa recibe un contorno dorado, como el rojo de los Alfa, y una flecha dorada en el borde de la pantalla mientras está fuera de vista. Los legendarios mantienen la flecha roja, y un jefe furioso cambia el dorado por el rojo parpadeante.',
            fr: 'Chaque boss qui apparaît sur la carte reçoit un contour doré, comme le rouge des Alphas, et une flèche dorée sur le bord de l’écran tant qu’il est hors de vue. Les légendaires gardent leur flèche rouge, et un boss enragé remplace le doré par le rouge clignotant.',
            zh: '每個出現在地圖上的頭目都會有金色外框，就像頭目寶可夢的紅框一樣，離開畫面時邊緣還會有金色箭頭。傳說寶可夢仍是紅色箭頭，暴怒的頭目則會把金色換成閃爍的紅色。',
          },
          {
            pt: 'Seu Pokémon e a barra de vida são desenhados depois dos golpes, em qualquer opacidade escolhida nos ajustes, e por cima da horda. Atrás de uma árvore ou de um penhasco ele continua atrás, como antes.',
            en: 'Your Pokémon and its HP bar are drawn after the moves, at whatever opacity you picked in the settings, and over the horde. Behind a tree or a cliff it stays behind, as before.',
            es: 'Tu Pokémon y su barra de vida se dibujan después de los ataques, con la opacidad que elegiste en los ajustes, y por encima de la horda. Detrás de un árbol o de un acantilado sigue detrás, como antes.',
            fr: 'Ton Pokémon et sa barre de PV sont dessinés après les attaques, quelle que soit l’opacité choisie dans les réglages, et par-dessus la horde. Derrière un arbre ou une falaise, il reste derrière, comme avant.',
            zh: '你的寶可夢和 HP 條會在招式之後繪製（不論你在設定中選了多少不透明度），也在怪群之上。站在樹或懸崖後方時仍會被擋住，和以前一樣。',
          },
        ],
      },
      {
        title: { pt: 'Menos travadas de impacto', en: 'Less hit-stop', es: 'Menos congelamiento por impacto', fr: 'Moins de gel à l’impact', zh: '減少命中停頓' },
        notes: [
          {
            pt: 'Alguns golpes congelam a tela por um instante para dar peso ao impacto. Agora, depois de um congelamento, os impactos do segundo seguinte só tremem a tela: uma saraivada de punhos do Sky Uppercut congelava até quatro vezes seguidas, e o jogo parecia rodar aos trancos.',
            en: 'Some moves freeze the screen for an instant to give the impact weight. Now, after one freeze, impacts in the next second only shake the screen: a volley of Sky Uppercut fists used to freeze up to four times in a row, and the game felt choppy.',
            es: 'Algunos ataques congelan la pantalla un instante para darle peso al impacto. Ahora, después de un congelamiento, los impactos del segundo siguiente solo sacuden la pantalla: una ráfaga de puños de Sky Uppercut congelaba hasta cuatro veces seguidas y el juego se sentía entrecortado.',
          },
        ],
      },
      {
        title: { pt: 'Power Herb com o mínimo de 4 s', en: 'Power Herb keeps its 4 s minimum', es: 'Power Herb con el mínimo de 4 s', fr: 'Power Herb garde son minimum de 4 s', zh: 'Power Herb 的 4 秒下限' },
        notes: [
          {
            pt: 'A recarga do especial nunca devia ficar abaixo de 4 s, mas só o primeiro lote de abates respeitava o limite: o seguinte zerava a recarga, e o especial voltava a cada 0,3 s. Agora todo abate conta até o mínimo, e o anel do botão mostra a espera de verdade.',
            en: 'The special’s cooldown was never meant to go under 4 s, but only the first batch of defeats kept to it: the next one emptied the cooldown, and the special came back every 0.3 s. Now every defeat counts down to the minimum, and the button’s ring shows the real wait.',
            es: 'La recarga del especial nunca debía bajar de 4 s, pero solo el primer lote de derribos respetaba el límite: el siguiente vaciaba la recarga y el especial volvía cada 0,3 s. Ahora cada derribo cuenta hasta el mínimo y el anillo del botón muestra la espera real.',
          },
        ],
      },
      {
        title: { pt: 'Partidas longas mais leves', en: 'Lighter long runs', es: 'Partidas largas más livianas', fr: 'Parties longues plus légères', zh: '長時間對局更流暢' },
        notes: [
          {
            pt: 'Depois dos 40 minutos do modo sem fim o jogo ficava pesado a cada minuto. Agora a horda gasta bem menos para ser desenhada (o contorno dos elites e os rastros dos corredores) e para andar entre rochas e árvores, e as moedas e doces largados longe da tela não são mais desenhados. A partida continua exatamente a mesma.',
            en: 'Past 40 minutes of endless mode the game got heavier every minute. Now the horde takes far less work to draw (the elites’ outlines and the runners’ streaks) and to walk among rocks and trees, and coins and candies left far off screen aren’t drawn anymore. A run plays exactly the same.',
            es: 'Pasados los 40 minutos del modo infinito el juego se ponía más pesado cada minuto. Ahora la horda cuesta mucho menos de dibujar (el contorno de los élites y las estelas de los corredores) y de moverse entre rocas y árboles, y las monedas y dulces que quedan lejos de la pantalla ya no se dibujan. La partida sigue exactamente igual.',
            fr: 'Après 40 minutes en mode sans fin, le jeu devenait plus lourd à chaque minute. La horde coûte maintenant bien moins à dessiner (le contour des élites et les traînées des coureurs) et à déplacer entre rochers et arbres, et les pièces et bonbons laissés loin de l’écran ne sont plus dessinés. La partie reste exactement la même.',
            zh: '無盡模式過了 40 分鐘後，遊戲每分鐘都會更吃力。現在怪群的繪製（菁英的外框與疾行者的拖影）和在岩石樹木間移動都省力許多，留在畫面外遠處的金幣與糖果也不再繪製。對局內容完全不變。',
          },
          {
            pt: 'Moedas, doces, Oran Berries, Poké Balls e itens largados no chão somem depois de 2 minutos fora da tela: numa partida longa eles passavam dos milhares e eram o que mais pesava. Exp. Candies, TMs, Mega Pedras, itens de evolução e prêmios de Alfa continuam esperando por você.',
            en: 'Coins, candies, Oran Berries, Poké Balls and items left on the ground vanish after 2 minutes off screen: in a long run they piled up into the thousands and were the heaviest load of all. Exp. Candies, TMs, Mega Stones, evolution items and Alpha prizes still wait for you.',
            es: 'Las monedas, dulces, Oran Berries, Poké Balls y objetos que quedan en el suelo desaparecen tras 2 minutos fuera de la pantalla: en una partida larga se juntaban por miles y eran lo que más pesaba. Los Exp. Candies, MTs, Megapiedras, objetos evolutivos y premios de Alfa te siguen esperando.',
            fr: 'Les pièces, bonbons, Oran Berries, Poké Balls et objets laissés au sol disparaissent après 2 minutes hors de l’écran : dans une longue partie, ils s’entassaient par milliers et pesaient plus que tout le reste. Les Exp. Candy, CT, Méga-Gemmes, objets d’évolution et prix d’Alpha t’attendent toujours.',
            zh: '留在地上的金幣、糖果、Oran Berry、Poké Ball 和道具，在畫面外超過 2 分鐘就會消失：長時間對局裡它們會累積到上千個，是最拖慢遊戲的原因。經驗糖果、招式學習器、超級石、進化道具和頭目獎勵仍會等著你。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-24',
    title: { pt: 'Mega Darkrai, um lobby novo no celular e golpes mais vivos', en: 'Mega Darkrai, a new lobby on phones and livelier moves', es: 'Mega Darkrai, un lobby nuevo en el celular y ataques con más vida', fr: 'Méga-Darkrai, un nouveau lobby sur mobile et des attaques plus vivantes', zh: '超級 Darkrai、手機上的全新大廳與更生動的招式' },
    highlights: [
      { pt: 'Meta da comunidade: juntem 15 milhões de doces na Noite das Bruxas e o Darkrai ganha a Mega Evolução para todo mundo, no Modo Lendário (Nv 28) e na fenda do Pesadelo. Acompanhe a barra na tela do evento.', en: 'Community goal: gather 15 million candies during Halloween Night and Darkrai gets its Mega Evolution for everyone, in Legend Mode (Lv 28) and in the Nightmare rift. Follow the bar on the event screen.', es: 'Meta de la comunidad: junten 15 millones de dulces en la Noche de Brujas y Darkrai obtiene su Megaevolución para todos, en el Modo Legendario (Nv 28) y en la grieta de la Pesadilla. Sigue la barra en la pantalla del evento.', fr: 'Objectif de la communauté : réunissez 15 millions de bonbons pendant la Nuit des Sorcières et Darkrai obtient sa Méga-Évolution pour tout le monde, en Mode Légendaire (Nv 28) et dans la faille du Cauchemar. Suis la barre sur l’écran de l’événement.', zh: '社群目標：在女巫之夜一起收集 1500 萬顆糖果，Darkrai 就會為所有人解鎖超級進化，在傳說模式（Lv 28）和夢魘裂縫中都看得到。在活動畫面追蹤進度條。' },
      { pt: 'No celular em pé, o lobby ficou mais limpo: seu Pokémon parceiro volta para o centro da tela, com o JOGAR logo abaixo.', en: 'On a phone held upright, the lobby is cleaner: your partner Pokémon is back in the middle of the screen, with PLAY right under it.', es: 'En el celular en vertical, el lobby quedó más limpio: tu Pokémon compañero vuelve al centro de la pantalla, con JUGAR justo debajo.', fr: 'Sur un téléphone tenu droit, le lobby est plus clair : ton Pokémon partenaire revient au centre de l’écran, avec JOUER juste en dessous.', zh: '直拿手機時，大廳變得更清爽了：你的夥伴寶可夢回到畫面中央，下方就是開始遊戲。' },
      { pt: 'Os golpes ganharam animações novas: bolas de fogo e jatos d’água apontam para onde voam, Thunder cai como um raio de verdade e os projéteis estouram ao acertar.', en: 'Moves got new animations: fireballs and water jets point where they fly, Thunder falls like real lightning and shots burst when they hit.', es: 'Los ataques tienen animaciones nuevas: las bolas de fuego y los chorros de agua apuntan hacia donde vuelan, Thunder cae como un rayo de verdad y los proyectiles estallan al acertar.', fr: 'Les attaques ont de nouvelles animations : les boules de feu et les jets d’eau pointent là où ils volent, Thunder tombe comme un vrai éclair et les projectiles éclatent à l’impact.', zh: '招式有了新動畫：火球和水柱會朝飛行方向前進，Thunder 像真正的閃電一樣落下，投射物命中時會爆開。' },
      { pt: 'Partidas longas no modo infinito voltam a contar no ranking, mesmo passando do nível 999 ou se o jogo fechar no meio.', en: 'Long endless runs count on the ranking again, even past level 999 or if the game closes midway.', es: 'Las partidas largas en el modo infinito vuelven a contar en el ranking, aunque pasen del nivel 999 o el juego se cierre a mitad.', fr: 'Les longues parties en mode infini comptent de nouveau au classement, même au-delà du niveau 999 ou si le jeu se ferme en cours de route.', zh: '無盡模式的長時間對局重新計入排行榜，即使超過 999 級或遊戲中途關閉也一樣。' },
      {
        pt: 'Ovo Assombrado sem limite: o Duskull agora vende quantos couberem na incubadora, por ₽ 6.000 ou por 1.000 doces. O pote continua contando todos os doces para os prêmios.',
        en: 'No more Haunted Egg limit: Duskull now sells as many as your incubator holds, for ₽6,000 or 1,000 candies. The jar still counts every candy for its prizes.',
        es: 'Huevo Embrujado sin límite: Duskull ahora vende todos los que quepan en tu incubadora, por ₽6.000 o 1.000 dulces. El frasco sigue contando todos los dulces para los premios.',
        fr: 'Plus de limite pour l’Œuf Hanté : Duskull en vend autant que ton incubateur en contient, pour 6 000 ₽ ou 1 000 bonbons. Le bocal compte toujours chaque bonbon pour ses prix.',
        zh: '鬧鬼蛋不再限量：Duskull 現在孵化器放得下多少就賣多少，₽6,000 或 1,000 顆糖果一顆。糖果罐仍會把每顆糖果算進獎勵。',
      },
    ],
    changes: [
      {
        title: { pt: 'Meta da comunidade: Mega Darkrai', en: 'Community goal: Mega Darkrai', es: 'Meta de la comunidad: Mega Darkrai', fr: 'Objectif de la communauté : Méga-Darkrai', zh: '社群目標：超級 Darkrai' },
        notes: [
          {
            pt: 'Todos os doces que os treinadores com conta juntam na Noite das Bruxas enchem um pote só, da comunidade. Com 15 milhões, o Darkrai ganha a Mega Evolução para todo mundo, para sempre. Cada treinador conta até 20 mil doces.',
            en: 'Every candy trainers with an account gather during Halloween Night fills one jar, the community’s. At 15 million, Darkrai gets its Mega Evolution for everyone, for good. Each trainer counts up to 20,000 candies.',
            es: 'Todos los dulces que juntan los entrenadores con cuenta en la Noche de Brujas llenan un solo frasco, el de la comunidad. Con 15 millones, Darkrai obtiene su Megaevolución para todos, para siempre. Cada entrenador cuenta hasta 20.000 dulces.',
            fr: 'Tous les bonbons que les dresseurs avec un compte récoltent pendant la Nuit des Sorcières remplissent un seul bocal, celui de la communauté. À 15 millions, Darkrai obtient sa Méga-Évolution pour tout le monde, pour de bon. Chaque dresseur compte jusqu’à 20 000 bonbons.',
            zh: '擁有帳號的訓練家在女巫之夜收集的每顆糖果，都會裝進同一個社群糖果罐。達到 1500 萬顆時，Darkrai 將為所有人永久解鎖超級進化。每位訓練家最多計入 20,000 顆糖果。',
          },
          {
            pt: 'Depois de liberada, no Modo Lendário o Darkrai desperta como Mega Darkrai no Nv 28, como o Rayquaza vira Mega Rayquaza, e na fenda do Pesadelo ele vira Mega Darkrai na última fase da batalha. A barra fica na tela da Noite das Bruxas.',
            en: 'Once unlocked, Darkrai awakens as Mega Darkrai at Lv 28 in Legend Mode, the way Rayquaza becomes Mega Rayquaza, and in the Nightmare rift it goes Mega for the battle’s last phase. The bar is on the Halloween Night screen.',
            es: 'Una vez desbloqueado, en el Modo Legendario Darkrai despierta como Mega Darkrai en el Nv 28, como Rayquaza se vuelve Mega Rayquaza, y en la grieta de la Pesadilla se vuelve Mega Darkrai en la última fase de la batalla. La barra está en la pantalla de la Noche de Brujas.',
            fr: 'Une fois débloqué, Darkrai s’éveille en Méga-Darkrai au Nv 28 en Mode Légendaire, comme Rayquaza devient Méga-Rayquaza, et dans la faille du Cauchemar il devient Méga-Darkrai pour la dernière phase du combat. La barre est sur l’écran de la Nuit des Sorcières.',
            zh: '解鎖之後，在傳說模式中 Darkrai 會在 Lv 28 覺醒為超級 Darkrai，就像 Rayquaza 變成超級 Rayquaza；在夢魘裂縫中，牠會在戰鬥最後階段變成超級 Darkrai。進度條在女巫之夜的畫面上。',
          },
        ],
      },
      {
        title: { pt: 'Ovo Assombrado por doces', en: 'Haunted Eggs for candies', es: 'Huevos Embrujados por dulces', fr: 'Œufs Hantés contre des bonbons', zh: '用糖果買鬧鬼蛋' },
        notes: [
          {
            pt: 'A barraca do Duskull não tem mais limite de um ovo por dia: compre quantos Ovos Assombrados couberem na incubadora, até o fim da Noite das Bruxas, para ir atrás de todos os fantasmas e dos shinies deles.',
            en: "Duskull's stall no longer stops at one egg a day: buy as many Haunted Eggs as your incubator holds, until Halloween Night ends, to chase every ghost and their shinies.",
            es: 'El puesto de Duskull ya no se limita a un huevo por día: compra todos los Huevos Embrujados que quepan en tu incubadora, hasta que termine la Noche de Brujas, para ir por todos los fantasmas y sus shinies.',
            fr: 'Le stand de Duskull ne s’arrête plus à un œuf par jour : achète autant d’Œufs Hantés que ton incubateur en contient, jusqu’à la fin de la Nuit des Sorcières, pour attraper tous les fantômes et leurs shinies.',
            zh: 'Duskull 的攤位不再限一天一顆：在女巫之夜結束前，孵化器放得下多少鬧鬼蛋就能買多少，把所有幽靈和牠們的異色都收集起來。',
          },
          {
            pt: 'Cada ovo sai por ₽ 6.000 ou por 1.000 doces. Gastar doces não esvazia o pote: os prêmios continuam contando tudo o que você já juntou.',
            en: 'Each egg costs ₽6,000 or 1,000 candies. Spending candies doesn’t empty the jar: its prizes still count everything you’ve collected.',
            es: 'Cada huevo cuesta ₽6.000 o 1.000 dulces. Gastar dulces no vacía el frasco: los premios siguen contando todo lo que ya juntaste.',
            fr: 'Chaque œuf coûte 6 000 ₽ ou 1 000 bonbons. Dépenser des bonbons ne vide pas le bocal : ses prix comptent toujours tout ce que tu as récolté.',
            zh: '每顆蛋 ₽6,000 或 1,000 顆糖果。花掉糖果不會清空糖果罐：獎勵仍會計算你收集過的所有糖果。',
          },
          {
            pt: 'Os doces que sobram para gastar aparecem ao lado do ₽ na barraca, no card da Noite das Bruxas (depois que o pote dá todos os prêmios) e na tela do evento.',
            en: 'The candies you have left to spend show next to your ₽ at the stall, on the Halloween Night card (once the jar has paid every prize) and on the event screen.',
            es: 'Los dulces que te quedan para gastar aparecen junto a los ₽ en el puesto, en la tarjeta de la Noche de Brujas (cuando el frasco ya dio todos los premios) y en la pantalla del evento.',
            fr: 'Les bonbons qu’il te reste à dépenser s’affichent à côté de tes ₽ au stand, sur la carte de la Nuit des Sorcières (une fois que le bocal a donné tous ses prix) et sur l’écran de l’événement.',
            zh: '剩下可花用的糖果會顯示在攤位的₽旁邊、女巫之夜卡片上（糖果罐的獎勵全部領完後）以及活動畫面中。',
          },
        ],
      },
      {
        title: { pt: 'Lobby no celular', en: 'Lobby on phones', es: 'Lobby en el celular', fr: 'Lobby sur mobile', zh: '手機大廳' },
        notes: [
          {
            pt: 'No celular em pé, cada card do lobby virou um ícone com um nome curto nas laterais da tela, e o seu Pokémon parceiro ganhou o espaço do meio de volta (antes ele ficava escondido atrás do JOGAR). Toque num ícone para abrir o que ele mostra, como antes; o PC e as telas grandes continuam iguais.',
            en: 'On a phone held upright, each lobby card became an icon with a short name along the sides of the screen, and your partner Pokémon got the middle back (it used to hide behind PLAY). Tap an icon to open what it shows, as before; computers and big screens stay the same.',
            es: 'En el celular en vertical, cada tarjeta del lobby se convirtió en un ícono con un nombre corto a los lados de la pantalla, y tu Pokémon compañero recuperó el centro (antes quedaba escondido detrás de JUGAR). Toca un ícono para abrir lo que muestra, como antes; la computadora y las pantallas grandes siguen iguales.',
            fr: 'Sur un téléphone tenu droit, chaque carte du lobby est devenue une icône avec un nom court sur les côtés de l’écran, et ton Pokémon partenaire a retrouvé le centre (avant, il se cachait derrière JOUER). Touche une icône pour ouvrir ce qu’elle montre, comme avant ; l’ordinateur et les grands écrans ne changent pas.',
            zh: '直拿手機時，大廳的每張卡片都變成畫面兩側附短名稱的圖示，你的夥伴寶可夢也重新回到中央（以前會被開始遊戲按鈕擋住）。點圖示就能打開它的內容，和以前一樣；電腦和大螢幕維持不變。',
          },
          {
            pt: 'Girar o celular troca o lobby para o jeito certo na hora, sem precisar recarregar.',
            en: 'Turning your phone switches the lobby to the right layout at once, no reload needed.',
            es: 'Girar el celular cambia el lobby al diseño correcto al instante, sin recargar.',
            fr: 'Tourner ton téléphone passe le lobby à la bonne disposition tout de suite, sans recharger.',
            zh: '旋轉手機時，大廳會立刻切換成正確的版面，不必重新整理。',
          },
          {
            pt: 'TikTok, YouTube e Instagram agora ficam na janela do Discord (e em Ajustes → Sobre).',
            en: 'TikTok, YouTube and Instagram now live in the Discord window (and in Settings → About).',
            es: 'TikTok, YouTube e Instagram ahora están en la ventana de Discord (y en Ajustes → Acerca de).',
            fr: 'TikTok, YouTube et Instagram sont maintenant dans la fenêtre Discord (et dans Réglages → À propos).',
            zh: 'TikTok、YouTube 和 Instagram 現在放在 Discord 視窗裡（以及設定 → 關於）。',
          },
        ],
      },
      {
        title: { pt: 'Animações dos golpes', en: 'Move animations', es: 'Animaciones de los ataques' },
        notes: [
          {
            pt: 'Fogo: Ember é um cometa de fogo com cauda tremulando e faíscas soltas; Fire Spin inclina as chamas contra o giro e deixa uma fita de fogo atrás; Pyro Ball voa em chamas e explode numa cúpula de fogo que esfria até virar brasa e fumaça; Dragon Breath sopra línguas de fogo violeta que viram fumaça.',
            en: 'Fire: Ember is a fiery comet with a flickering tail and loose sparks; Fire Spin leans its flames against the spin and leaves a ribbon of fire behind; Pyro Ball flies ablaze and erupts in a dome of fire that cools to embers and smoke; Dragon Breath blows tongues of violet fire that burn down to smoke.',
            es: 'Fuego: Ember es un cometa de fuego con cola que titila y chispas sueltas; Fire Spin inclina las llamas contra el giro y deja una cinta de fuego detrás; Pyro Ball vuela en llamas y estalla en una cúpula de fuego que se enfría hasta brasas y humo; Dragon Breath sopla lenguas de fuego violeta que se vuelven humo.',
          },
          {
            pt: 'Água: Water Gun é uma bala d’água que balança e solta gotas, com respingo na saída e ao acertar; Whirlpool virou um redemoinho com braços em espiral, espuma na borda e bolhas.',
            en: 'Water: Water Gun is a wobbling water bullet shedding droplets, with a splash at the muzzle and on impact; Whirlpool is now a vortex with spiral arms, foam on its rim and bubbles.',
            es: 'Agua: Water Gun es una bala de agua que se bambolea y suelta gotas, con salpicadura al salir y al acertar; Whirlpool ahora es un remolino con brazos en espiral, espuma en el borde y burbujas.',
          },
          {
            pt: 'Thunder: um aviso que pisca mais rápido antes de cair, um raio grosso e ramificado que tremula ao reacender, clarão, faíscas e marca de queimado no chão.',
            en: 'Thunder: a warning that blinks faster before it falls, a thick forked bolt that flickers as it re-strikes, a flash, sparks and a scorch mark on the ground.',
            es: 'Thunder: un aviso que parpadea más rápido antes de caer, un rayo grueso y ramificado que titila al volver a golpear, destello, chispas y una marca chamuscada en el suelo.',
          },
          {
            pt: 'E mais: Sludge Bomb balança no ar, espirra ao cair e forma uma poça com bolhas que estouram; Earthquake levanta uma onda de terra com rachaduras, pedras e poeira; Swift deixa um rastro de estrelinhas; Razor Leaf corta com rastro; Vine Whip estala na ponta e recolhe; Gust gira em rajadas; Psyshock é uma esfera com espiral e anel; Flash Cannon brilha; Pin Missile solta propulsão; Crunch abre antes de morder; Rock Tomb levanta pedrinhas e poeira.',
            en: 'And more: Sludge Bomb wobbles in the air, splashes as it lands and leaves a pool of popping bubbles; Earthquake heaves a wave of earth with cracks, rocks and dust; Swift trails twinkles; Razor Leaf slices with a trail; Vine Whip cracks at the tip and snaps back; Gust whirls in gusts; Psyshock is an orb with a spiral and a ring; Flash Cannon gleams; Pin Missile flies on exhaust; Crunch opens wide before it bites; Rock Tomb throws up chips and dust.',
            es: 'Y más: Sludge Bomb se bambolea en el aire, salpica al caer y deja un charco con burbujas que revientan; Earthquake levanta una ola de tierra con grietas, piedras y polvo; Swift deja un rastro de estrellitas; Razor Leaf corta con estela; Vine Whip chasquea en la punta y se recoge; Gust gira en ráfagas; Psyshock es una esfera con espiral y anillo; Flash Cannon brilla; Pin Missile vuela con propulsión; Crunch abre bien antes de morder; Rock Tomb levanta piedritas y polvo.',
          },
          {
            pt: 'Só visual: dano, alcance e velocidade dos golpes continuam iguais. No modo leve (celulares com dificuldade) os detalhes extras são desligados.',
            en: 'Looks only: the moves’ damage, reach and speed are unchanged. In lean mode (phones that struggle) the extra details are turned off.',
            es: 'Solo visual: el daño, el alcance y la velocidad de los ataques siguen iguales. En el modo ligero (celulares con dificultades) los detalles extra se apagan.',
          },
        ],
      },
      {
        title: { pt: 'Ranking do modo infinito', en: 'Endless mode on the ranking', es: 'Ranking del modo infinito', fr: 'Le mode infini au classement', zh: '無盡模式的排行榜' },
        notes: [
          {
            pt: 'Partidas que passavam do nível 999 no modo infinito eram recusadas pelo ranking e ficavam com o tempo da vitória. Agora contam com o tempo todo.',
            en: 'Endless runs that went past level 999 were refused by the ranking and kept the victory’s time. They now count with their whole time.',
            es: 'Las partidas que pasaban del nivel 999 en el modo infinito eran rechazadas por el ranking y se quedaban con el tiempo de la victoria. Ahora cuentan con todo su tiempo.',
            fr: 'Les parties en mode infini qui dépassaient le niveau 999 étaient refusées par le classement et gardaient le temps de la victoire. Elles comptent maintenant avec tout leur temps.',
            zh: '無盡模式中超過 999 級的對局會被排行榜拒絕，只留下勝利時的時間。現在會以完整時間計入。',
          },
          {
            pt: 'Se o jogo fechar no meio do modo infinito (um travamento, a aba fechada), o tempo jogado até o último minuto entra no ranking quando você abrir o jogo de novo.',
            en: 'If the game closes in the middle of endless mode (a crash, a closed tab), the time played up to the last minute goes on the ranking when you open the game again.',
            es: 'Si el juego se cierra en medio del modo infinito (un cuelgue, la pestaña cerrada), el tiempo jugado hasta el último minuto entra en el ranking cuando vuelvas a abrir el juego.',
            fr: 'Si le jeu se ferme en plein mode infini (un plantage, l’onglet fermé), le temps joué jusqu’à la dernière minute entre au classement quand tu rouvres le jeu.',
            zh: '如果遊戲在無盡模式中途關閉（當機、分頁被關閉），重新打開遊戲時，玩到最後一分鐘的時間會計入排行榜。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-23',
    title: { pt: 'Francês, chinês, golpes transparentes e uma página para cada Pokémon', en: 'French, Chinese, see-through moves and a page for every Pokémon', es: 'Francés, chino, ataques transparentes y una página para cada Pokémon', fr: 'Français, chinois, attaques transparentes et une page pour chaque Pokémon', zh: '法文、繁體中文、半透明招式，還有每隻寶可夢的專屬頁面' },
    highlights: [
      { pt: 'O jogo agora fala francês e chinês tradicional (繁體中文): escolha em Ajustes ou deixe o navegador escolher. O site, a Pokédex e o guia também foram traduzidos.', en: 'The game now speaks French and Traditional Chinese (繁體中文): pick one in Settings or let your browser choose. The site, the Pokédex and the guide are translated too.', es: 'El juego ahora habla francés y chino tradicional (繁體中文): elígelo en Ajustes o deja que lo elija tu navegador. El sitio, la Pokédex y la guía también están traducidos.', fr: 'Le jeu parle maintenant français et chinois traditionnel (繁體中文) : choisis dans les Réglages ou laisse ton navigateur décider. Le site, le Pokédex et le guide sont traduits aussi.', zh: '遊戲現在支援法文和繁體中文：可以在設定裡選擇，或讓瀏覽器自動決定。網站、寶可夢圖鑑和攻略也都翻譯好了。' },
      { pt: 'Nova opção em Ajustes → Jogo: Opacidade dos golpes. Deixe seus golpes transparentes para enxergar seu Pokémon, os inimigos e os ataques deles mesmo com a build completa.', en: 'New option in Settings → Game: Move opacity. Make your moves see-through to spot your Pokémon, the foes and their attacks even with a full build.', es: 'Nueva opción en Ajustes → Juego: Opacidad de ataques. Haz tus ataques transparentes para ver a tu Pokémon, a los enemigos y sus ataques incluso con la build completa.', fr: 'Nouvelle option dans Réglages → Jeu : Opacité des attaques. Rends tes attaques transparentes pour voir ton Pokémon, les ennemis et leurs attaques même avec une build complète.', zh: '設定 → 遊戲新增選項：招式透明度。把你的招式調成半透明，即使配置滿了也能看清你的寶可夢、敵人和它們的攻擊。' },
      { pt: 'Raios mais finos no fim da partida: Ice Beam, Aurora Beam, Solar Beam, Hyper Beam e outros engrossavam demais com itens de área e cobriam a tela inteira.', en: 'Slimmer beams late in a run: Ice Beam, Aurora Beam, Solar Beam, Hyper Beam and others grew far too thick with area items and covered the whole screen.', es: 'Rayos más finos al final de la partida: Ice Beam, Aurora Beam, Solar Beam, Hyper Beam y otros engordaban demasiado con objetos de área y cubrían toda la pantalla.', fr: 'Des rayons plus fins en fin de partie : Ice Beam, Aurora Beam, Solar Beam, Hyper Beam et d’autres devenaient bien trop épais avec les objets de zone et couvraient tout l’écran.', zh: '對局後期的光束變細了：Ice Beam、Aurora Beam、Solar Beam、Hyper Beam 等招式以前會因範圍道具變得太粗，蓋住整個畫面。' },
      { pt: 'Não quer o golpe em dupla? Agora dá para usar o Esquecer no card dourado, e aquela união não aparece mais na partida.', en: 'Don’t want the duo move? Forget now works on the golden card, and that fusion won’t show up again in the run.', es: '¿No quieres el ataque en dúo? Ahora Olvidar funciona en la carta dorada, y esa unión no vuelve a aparecer en la partida.', fr: 'Tu ne veux pas de la capacité duo ? Oublier marche maintenant sur la carte dorée, et cette fusion ne revient plus de la partie.', zh: '不想要合體招式？現在可以對金色卡片使用遺忘，這個組合在本局就不會再出現。' },
      { pt: 'Espanhol revisado por LauKhaos, moderadora do nosso Discord: textos mais naturais no jogo inteiro e no site. ¡Gracias, Lau!', en: 'Spanish reviewed by LauKhaos, a moderator of our Discord: more natural text across the whole game and the site. ¡Gracias, Lau!', es: 'Español revisado por LauKhaos, moderadora de nuestro Discord: textos más naturales en todo el juego y en el sitio. ¡Gracias, Lau!', fr: 'Espagnol relu par LauKhaos, modératrice de notre Discord : des textes plus naturels dans tout le jeu et sur le site. ¡Gracias, Lau!', zh: '西班牙文由我們 Discord 的管理員 LauKhaos 校對：整個遊戲和網站的文字都更自然了。¡Gracias, Lau!' },
    ],
    changes: [
      {
        title: { pt: 'Opacidade dos golpes', en: 'Move opacity', es: 'Opacidad de ataques' },
        notes: [
          {
            pt: 'Em Ajustes → Jogo, Opacidade dos golpes vai de 10% a 100%. Abaixo de 100%, todos os seus golpes ficam transparentes juntos, como uma camada só: os raios que se cruzam não voltam a ficar opacos onde se sobrepõem. Os ataques dos inimigos e dos chefes continuam por cima e sem transparência.',
            en: "In Settings → Game, Move opacity goes from 10% to 100%. Below 100%, all your moves turn see-through together, as one layer: crossing beams don't turn opaque again where they overlap. Foes' and bosses' attacks stay on top and fully opaque.",
            es: 'En Ajustes → Juego, Opacidad de ataques va de 10% a 100%. Por debajo de 100%, todos tus ataques se vuelven transparentes juntos, como una sola capa: los rayos que se cruzan no vuelven a ser opacos donde se superponen. Los ataques de los enemigos y de los jefes siguen encima y sin transparencia.',
          },
          {
            pt: 'O arco-íris do Aurora Beam agora tem a largura de verdade do golpe: antes ele era desenhado mais largo do que acertava.',
            en: "Aurora Beam's rainbow is now as wide as the move really hits: it used to be drawn wider than its reach.",
            es: 'El arcoíris de Aurora Beam ahora tiene el ancho real del ataque: antes se dibujaba más ancho de lo que golpeaba.',
          },
        ],
      },
      {
        title: { pt: 'Raios na grossura certa', en: 'Beams at the right thickness', es: 'Rayos con el grosor correcto' },
        notes: [
          {
            pt: 'Corrigido: os itens e bônus de área (Wide Lens e outros) contavam duas vezes na grossura dos raios. Com Wide Lens no máximo, um raio ficava 50% mais grosso do que devia, e com outros bônus de área a diferença crescia ainda mais. Agora a área aumenta a grossura uma vez só, como aumenta o comprimento. Vale para Ice Beam, Aurora Beam, Solar Beam, Hyper Beam, Seed Flare, Charge Beam, Sacred Sword e Bitter Blade.',
            en: 'Fixed: area items and bonuses (Wide Lens and others) counted twice on beam thickness. With Wide Lens maxed, a beam came out 50% thicker than it should, and other area bonuses widened the gap further. Area now thickens a beam once, as it lengthens it. This goes for Ice Beam, Aurora Beam, Solar Beam, Hyper Beam, Seed Flare, Charge Beam, Sacred Sword and Bitter Blade.',
            es: 'Corregido: los objetos y bonos de área (Wide Lens y otros) contaban dos veces en el grosor de los rayos. Con Wide Lens al máximo, un rayo quedaba 50% más grueso de lo que debía, y con otros bonos de área la diferencia crecía aún más. Ahora el área engrosa el rayo una sola vez, igual que lo alarga. Vale para Ice Beam, Aurora Beam, Solar Beam, Hyper Beam, Seed Flare, Charge Beam, Sacred Sword y Bitter Blade.',
          },
        ],
      },
      {
        title: { pt: 'Lendários shiny nas ondas', en: 'Shiny legendaries in the waves', es: 'Legendarios shiny en las oleadas', fr: 'Légendaires chromatiques dans les vagues', zh: '波次中的異色傳說寶可夢' },
        notes: [
          {
            pt: 'Corrigido: as aves, os cães e os regis lendários, Mew, Celebi, Jirachi, Mewtwo e o Arceus do modo infinito nunca vinham shiny, então os shinies deles não dava para liberar no Modo Lendário. Agora cada um tem 1 chance em 8 de chegar shiny, como os lendários das fendas. Valeu, Lau, por perceber!',
            en: "Fixed: the legendary birds, beasts and regis, Mew, Celebi, Jirachi, Mewtwo and endless mode's Arceus never came shiny, so their shinies couldn't be unlocked for Legend Mode. Now each has a 1 in 8 chance to arrive shiny, like the rift legendaries. Thanks, Lau, for spotting it!",
            es: 'Corregido: las aves, los perros y los regis legendarios, Mew, Celebi, Jirachi, Mewtwo y el Arceus del modo infinito nunca aparecían shiny, así que sus shinies no se podían desbloquear para el Modo Legendario. Ahora cada uno tiene 1 probabilidad entre 8 de llegar shiny, como los legendarios de las grietas. ¡Gracias, Lau, por notarlo!',
            fr: "Corrigé : les oiseaux, les chiens et les régis légendaires, Mew, Celebi, Jirachi, Mewtwo et l'Arceus du mode infini n'arrivaient jamais chromatiques, donc leurs chromatiques ne pouvaient pas être débloqués pour le Mode Légendaire. Désormais chacun a 1 chance sur 8 d'arriver chromatique, comme les légendaires des failles. Merci, Lau, de l'avoir remarqué !",
            zh: '已修正：傳說中的三神鳥、三聖獸、三神柱，以及 Mew、Celebi、Jirachi、Mewtwo 和無盡模式的 Arceus 以前從不會以異色出現，所以無法在傳說模式解鎖牠們的異色。現在每一隻都有 1/8 的機率以異色登場，和裂縫中的傳說寶可夢一樣。謝謝 Lau 發現這個問題！',
          },
        ],
      },
      {
        title: { pt: 'Páginas dos Pokémon', en: 'Pokémon pages', es: 'Páginas de los Pokémon', fr: 'Pages des Pokémon', zh: '寶可夢頁面' },
        notes: [
          {
            pt: 'Na Pokédex, o nome de cada Pokémon jogável leva à página da família: os cards de cada estágio e ramificação, com status, linha evolutiva, golpes, especial e Habilidades, as Megas da linha e perguntas frequentes. Os lendários têm a sua, com quando aparecem, os ataques de chefe e como capturá-los para o Modo Lendário.',
            en: 'In the Pokédex, every playable Pokémon’s name leads to its family’s page: the cards of each stage and branch, with stats, evolution line, moves, special and Abilities, the line’s Megas and a FAQ. Legendaries get their own, with when they show up, their boss attacks and how to catch them for Legend Mode.',
            es: 'En la Pokédex, el nombre de cada Pokémon jugable lleva a la página de su familia: las cartas de cada etapa y rama, con estadísticas, línea evolutiva, movimientos, especial y Habilidades, las Megas de la línea y preguntas frecuentes. Los legendarios tienen la suya, con cuándo aparecen, sus ataques de jefe y cómo capturarlos para el Modo Legendario.', fr: 'Dans le Pokédex, le nom de chaque Pokémon jouable mène à la page de sa famille : les cartes de chaque stade et de chaque embranchement, avec stats, lignée d’évolution, capacités, attaque spéciale et Talents, les Méga de la lignée et une FAQ. Les légendaires ont la leur, avec quand ils apparaissent, leurs attaques de boss et comment les capturer pour le Mode Légendaire.', zh: '在寶可夢圖鑑中，每隻可使用的寶可夢名稱都會連到牠家族的頁面：每個階段與分支的卡片，附上能力值、進化路線、招式、必殺技與特性，還有該家族的超級進化與常見問題。傳說寶可夢也有自己的頁面，說明牠們的出現時機、首領攻擊，以及如何收服牠們來用於傳說模式。',
          },
        ],
      },
      {
        title: { pt: 'Tier list', en: 'Tier list', es: 'Tier list', fr: 'Tier list', zh: '強度排行' },
        notes: [
          {
            pt: 'A nova página Tier list (no menu do site) ordena os 90 Pokémon jogáveis de S a D pelas partidas dos últimos 30 dias no Normal, no Difícil e no Pesadelo, com a taxa de vitória e o minuto médio de cada um. Ela explica como a nota é feita e o que ela não diz: quem começa agora costuma jogar com os iniciais mais famosos, e isso pesa nos números.',
            en: 'The new Tier list page (in the site’s menu) ranks the 90 playable Pokémon from S to D using the last 30 days of runs on Normal, Hard and Nightmare, with each one’s win rate and average minute. It explains how the score works and what it doesn’t say: new players tend to pick the famous starters, and that weighs on the numbers.',
            es: 'La nueva página Tier list (en el menú del sitio) ordena los 90 Pokémon jugables de S a D con las partidas de los últimos 30 días en Normal, Difícil y Pesadilla, con el porcentaje de victorias y el minuto promedio de cada uno. Explica cómo se calcula la nota y lo que no dice: quien recién empieza suele elegir los iniciales más famosos, y eso pesa en los números.', fr: 'La nouvelle page Tier list (dans le menu du site) classe les 90 Pokémon jouables de S à D à partir des 30 derniers jours de parties en Normal, Difficile et Cauchemar, avec le taux de victoire et la minute moyenne de chacun. Elle explique comment le score est calculé et ce qu’il ne dit pas : les nouveaux joueurs choisissent surtout les starters célèbres, et ça pèse sur les chiffres.', zh: '新的強度排行頁面（在網站選單中）根據最近 30 天普通、困難、惡夢難度的對局，把 90 隻可操控的寶可夢從 S 排到 D，並列出每隻的勝率和平均分鐘數。頁面也說明分數怎麼算，以及它沒告訴你的事：新玩家多半選有名的初始寶可夢，這會影響數據。',
          },
          {
            pt: 'A página de cada Pokémon mostra o tier dele e a taxa de vitória no Normal, com um link para a tier list.',
            en: 'Each Pokémon’s page shows its tier and its win rate on Normal, with a link to the tier list.',
            es: 'La página de cada Pokémon muestra su tier y su porcentaje de victorias en Normal, con un enlace a la tier list.', fr: 'La page de chaque Pokémon affiche son rang et son taux de victoire en Normal, avec un lien vers la tier list.', zh: '每隻寶可夢的頁面都會顯示牠的等級和普通難度勝率，並連到強度排行。',
          },
        ],
      },
      {
        title: { pt: 'Idioma', en: 'Language', es: 'Idioma', fr: 'Langue', zh: '語言' },
        notes: [
          {
            pt: 'Dois idiomas novos, no jogo inteiro e no site: francês (/fr/) e chinês tradicional (/zh-tw/), com uma fonte pixel própria para o chinês. Nomes de Pokémon, golpes e itens continuam em inglês, como nos outros idiomas.',
            en: 'Two new languages, across the whole game and the site: French (/fr/) and Traditional Chinese (/zh-tw/), with a pixel font of its own for Chinese. Pokémon, move and item names stay in English, as in the other languages.',
            es: 'Dos idiomas nuevos, en todo el juego y el sitio: francés (/fr/) y chino tradicional (/zh-tw/), con una fuente pixel propia para el chino. Los nombres de Pokémon, movimientos y objetos siguen en inglés, como en los demás idiomas.', fr: 'Deux nouvelles langues, dans tout le jeu et sur le site : le français (/fr/) et le chinois traditionnel (/zh-tw/), avec une police pixel dédiée au chinois. Les noms des Pokémon, des capacités et des objets restent en anglais, comme dans les autres langues.', zh: '兩種新語言，遍及整個遊戲和網站：法文（/fr/）和繁體中文（/zh-tw/），中文還有專屬的像素字型。寶可夢、招式和道具名稱和其他語言一樣維持英文。',
          },
          {
            pt: 'A tradução em espanhol foi revisada por LauKhaos (@laukhaos), moderadora do nosso Discord: centenas de textos do jogo e do site ficaram mais naturais, e termos como Horda do dia, móvil e mando agora são os mesmos em toda parte. O crédito dela está em Ajustes → Sobre e na página Legal e créditos.',
            en: 'The Spanish translation was reviewed by LauKhaos (@laukhaos), a moderator of our Discord: hundreds of game and site texts read more naturally, and terms like Horda del día, móvil and mando are now the same everywhere. Her credit is in Settings → About and on the Legal and credits page.',
            es: 'La traducción al español fue revisada por LauKhaos (@laukhaos), moderadora de nuestro Discord: cientos de textos del juego y del sitio quedaron más naturales, y términos como Horda del día, móvil y mando ahora son los mismos en todas partes. Su crédito está en Ajustes → Acerca de y en la página Legal y créditos.',
            fr: 'La traduction espagnole a été relue par LauKhaos (@laukhaos), modératrice de notre Discord : des centaines de textes du jeu et du site sont plus naturels, et des termes comme Horda del día, móvil et mando sont désormais les mêmes partout. Son crédit figure dans Réglages → Infos et sur la page Mentions légales et crédits.',
            zh: '西班牙文翻譯由我們 Discord 的管理員 LauKhaos（@laukhaos）校對：遊戲和網站的數百段文字變得更自然，Horda del día、móvil、mando 等用語也全面統一。她的名字列在「設定 → 關於」和網站的法律與致謝頁面。',
          },
          {
            pt: 'O endereço em inglês (/en/) passou a seguir o idioma do navegador na primeira visita, como o principal; o idioma que você escolhe nos Ajustes continua valendo sempre.',
            en: 'The English address (/en/) now follows your browser’s language on a first visit, like the main one; the language you pick in Settings still always wins.',
            es: 'La dirección en inglés (/en/) ahora sigue el idioma de tu navegador en la primera visita, como la principal; el idioma que eliges en Ajustes sigue valiendo siempre.', fr: 'L’adresse en anglais (/en/) suit désormais la langue de ton navigateur lors d’une première visite, comme l’adresse principale ; la langue que tu choisis dans les Réglages a toujours le dernier mot.', zh: '英文網址（/en/）在第一次造訪時，現在會和主網址一樣跟隨你瀏覽器的語言；你在設定中選擇的語言仍然永遠優先。',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones', fr: 'Corrections', zh: '修正' },
        notes: [
          {
            pt: 'O seu Pokémon parceiro não some mais do lobby depois de deixar o jogo um tempo em outra aba (e o shiny do Surto do dia também não).',
            en: 'Your partner Pokémon no longer vanishes from the lobby after the game sits in another tab for a while (nor does the Outbreak’s shiny).',
            es: 'Tu Pokémon compañero ya no desaparece del lobby después de dejar el juego un rato en otra pestaña (ni el shiny de la Horda del día).',
            fr: 'Ton Pokémon partenaire ne disparaît plus du lobby quand le jeu reste un moment dans un autre onglet (ni le shiny de l’Apparition massive du jour).',
            zh: '把遊戲放在其他分頁一段時間後，大廳裡的夥伴寶可夢不會再消失了（今日大量出現的異色寶可夢也一樣）。',
          },
          {
            pt: 'O campo do lobby fica parado de novo: o cenário não anda mais um pixel de cada vez, para os lados, para cima e para baixo.',
            en: 'The lobby’s meadow stands still again: the scenery no longer creeps a pixel at a time, sideways, up and down.',
            es: 'El prado del lobby vuelve a quedarse quieto: el escenario ya no se mueve de a un píxel, hacia los lados, arriba y abajo.',
            fr: 'La prairie du lobby reste immobile à nouveau : le décor ne bouge plus pixel par pixel, sur les côtés, en haut et en bas.',
            zh: '大廳的草原恢復靜止了：場景不會再一格一格地左右、上下移動。',
          },
          {
            pt: 'A plaquinha do Kecleon que aponta para a loja voltou ao lobby em telas grandes: com a barraca da Noite das Bruxas (ou a caravana do Meowth) na praça, um cantinho do calçamento entrava na tela e escondia a plaquinha. E o Duskull ganhou a dele, apontando para a barraca: toque nela para falar com ele.',
            en: 'Kecleon’s little sign pointing to the shop is back in the lobby on big screens: with the Halloween Night stall (or Meowth’s caravan) on the plaza, a corner of its cobblestones crept into view and hid the sign. And Duskull got one too, pointing to his stall: tap it to talk to him.',
            es: 'El cartelito de Kecleon que señala la tienda volvió al lobby en pantallas grandes: con el puesto de la Noche de Brujas (o la caravana de Meowth) en la plaza, una esquina del empedrado entraba en pantalla y ocultaba el cartelito. Y Duskull ganó el suyo, señalando su puesto: tócalo para hablar con él.',
            fr: 'Le petit panneau de Kecleon qui indique la boutique est de retour dans le lobby sur les grands écrans : avec l’échoppe de la Nuit des Sorcières (ou la caravane de Meowth) sur la place, un coin des pavés entrait à l’écran et cachait le panneau. Et Duskull a maintenant le sien, qui indique son échoppe : touche-le pour lui parler.',
            zh: '在大螢幕上，大廳裡指向商店的 Kecleon 小招牌回來了：當女巫之夜的攤位（或 Meowth 的商隊）在廣場上時，石板路的一角會進入畫面，把招牌藏起來。Duskull 也有了自己的小招牌，指向牠的攤位：點一下就能和牠說話。',
          },
        ],
      },
      {
        title: { pt: 'Golpes em dupla', en: 'Duo moves', es: 'Ataques en dúo' },
        notes: [
          {
            pt: 'O card dourado de golpe em dupla não é mais obrigatório: o Esquecer funciona nele como em qualquer golpe ou item. O espaço é sorteado de novo, os dois golpes continuam com você e aquela receita não volta mais na partida (a Fusion Flare e a Fusion Bolt saem juntas).',
            en: 'The golden duo move card is no longer forced on you: Forget works on it like on any move or item. The slot is rerolled, you keep both moves and that recipe won’t come back this run (Fusion Flare and Fusion Bolt go together).',
            es: 'La carta dorada de ataque en dúo ya no es obligatoria: Olvidar funciona en ella como en cualquier movimiento u objeto. El espacio se sortea de nuevo, te quedas con los dos ataques y esa receta no vuelve en la partida (Fusion Flare y Fusion Bolt salen juntas).',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-22',
    title: { pt: 'A economia ganhou sentido', en: 'The economy gets a purpose', es: 'La economía cobra sentido', fr: 'L’économie prend tout son sens', zh: '經濟有了意義' },
    highlights: [
      { pt: 'Ovo do Kecleon sem o limite de um por dia: até 6, e cada um custa o dobro do anterior (₽ 10.000, 20.000, 40.000…). A conta zera à meia-noite.', en: 'The Kecleon Egg is no longer one a day: up to 6, each costing double the last (₽ 10,000, 20,000, 40,000…). The count resets at midnight.', es: 'El Huevo Kecleon ya no es uno por día: hasta 6, y cada uno cuesta el doble del anterior (₽ 10.000, 20.000, 40.000…). La cuenta vuelve a cero a medianoche.', fr: 'L’Œuf de Kecleon n’est plus limité à un par jour : jusqu’à 6, chacun au double du précédent (₽ 10 000, 20 000, 40 000…). Le compteur repart à zéro à minuit.', zh: 'Kecleon蛋不再是每天一顆：最多 6 顆，每顆是前一顆的兩倍價（₽ 10,000、20,000、40,000…）。數量在午夜重置。' },
      { pt: 'Incubadora maior: a 4ª e a 5ª vaga, suas para sempre, e a Incubadora Rápida, que faz um ovo andar o dobro.', en: 'A bigger incubator: the 4th and 5th slots, yours for good, and the Quick Incubator, which makes an egg walk twice as fast.', es: 'Una incubadora más grande: el 4.º y el 5.º espacio, tuyos para siempre, y la Incubadora Rápida, que hace que un huevo avance el doble.', fr: 'Un incubateur plus grand : les 4e et 5e emplacements, à toi pour de bon, et l’Incubateur rapide, qui fait marcher un œuf deux fois plus vite.', zh: '更大的孵化器：第 4 與第 5 個欄位，永遠屬於你，還有快速孵化器，能讓一顆蛋的步數累積速度加倍。' },
      { pt: 'As partidas pagam cerca de metade do ₽, agora que a loja tem onde gastar. O que você já guardou continua valendo o mesmo.', en: 'Runs pay about half the ₽, now that the shop has somewhere to spend it. What you already saved keeps its full value.', es: 'Las partidas pagan cerca de la mitad de los ₽, ahora que la tienda tiene en qué gastarlos. Lo que ya ahorraste sigue valiendo lo mismo.', fr: 'Les parties rapportent environ moitié moins de ₽, maintenant que la boutique a de quoi les dépenser. Ce que tu as déjà économisé garde toute sa valeur.', zh: '既然商店有地方花錢了，對局給的 ₽ 大約減半。你已經存下的錢價值不變。' },
      { pt: 'Menos travamentos no celular: o começo da partida e as fendas lendárias pesam menos, e o novo Modo leve liga sozinho nos aparelhos que precisam.', en: 'Fewer crashes on phones: the start of a run and the legendary rifts weigh less, and the new Lite mode turns on by itself on devices that need it.', es: 'Menos cierres en el celular: el comienzo de la partida y las grietas legendarias pesan menos, y el nuevo Modo ligero se activa solo en los dispositivos que lo necesitan.', fr: 'Moins de plantages sur mobile : le début d’une partie et les failles légendaires sont plus légers, et le nouveau Mode léger s’active tout seul sur les appareils qui en ont besoin.', zh: '手機上更少閃退：對局開始與傳說裂縫的負擔變輕了，新的輕量模式也會在需要的裝置上自動開啟。' },
      { pt: 'Correções dos relatos de vocês: Groudon e Rayquaza não travam mais numa fase, Pokémon grandes cabem nos labirintos e ninguém mais fica preso no cenário.', en: 'Fixes from your reports: Groudon and Rayquaza no longer get stuck on a phase, big Pokémon fit through mazes and nobody gets stuck in the scenery anymore.', es: 'Correcciones de sus reportes: Groudon y Rayquaza ya no se traban en una fase, los Pokémon grandes caben en los laberintos y nadie más queda atrapado en el escenario.', fr: 'Corrections issues de vos signalements : Groudon et Rayquaza ne restent plus bloqués sur une phase, les grands Pokémon passent dans les labyrinthes et plus personne ne reste coincé dans le décor.', zh: '根據大家的回報修正：Groudon 與 Rayquaza 不會再卡在某個階段，大型寶可夢能通過迷宮，也不會再有人卡在場景裡。' },
    ],
    changes: [
      {
        title: { pt: 'Modo leve', en: 'Lite mode', es: 'Modo ligero', fr: 'Mode léger', zh: '輕量模式' },
        notes: [
          {
            pt: 'Novo Modo leve: menos partículas, chuva e neve mais ralas, menos sombras e menos memória, para o jogo rodar liso em celulares mais simples. Ele liga sozinho no aparelho que precisa e desliga quando as partidas voltam a rodar bem, e dá para ligar ou desligar em Ajustes → Jogo.',
            en: 'New Lite mode: fewer particles, lighter rain and snow, fewer shadows and less memory, so the game runs smoothly on simpler phones. It turns on by itself on a device that needs it and off once runs play well again, and you can switch it on or off in Settings → Game.',
            es: 'Nuevo Modo ligero: menos partículas, lluvia y nieve más ralas, menos sombras y menos memoria, para que el juego corra fluido en celulares más sencillos. Se activa solo en el dispositivo que lo necesita y se apaga cuando las partidas vuelven a ir bien, y puedes activarlo o desactivarlo en Ajustes → Juego.', fr: 'Nouveau Mode léger : moins de particules, une pluie et une neige plus légères, moins d’ombres et moins de mémoire, pour que le jeu tourne bien sur les téléphones plus modestes. Il s’active tout seul sur un appareil qui en a besoin et se désactive dès que les parties tournent bien à nouveau, et tu peux l’activer ou le désactiver dans Réglages → Jeu.', zh: '新的輕量模式：更少的粒子、更稀疏的雨和雪、更少的陰影、更少的記憶體用量，讓遊戲在較入門的手機上也能流暢執行。它會在需要的裝置上自動開啟，對局恢復順暢後自動關閉，你也可以在 設定 → 遊戲 中手動開關。',
          },
        ],
      },
      {
        title: { pt: 'Passear pela praça no celular', en: 'Walk around the plaza on your phone', es: 'Pasear por la plaza en el celular', fr: 'Se promener sur la place depuis ton téléphone', zh: '用手機在廣場散步' },
        notes: [
          {
            pt: 'O novo botão Passear, ao lado do seu Pokémon no lobby, guarda os cartões e deixa só o campo: toque na grama ou arraste o dedo para andar até a praça do Kecleon, e toque em Falar perto do Kecleon, do Meowth, das barracas, da fonte ou da placa. Ao fechar a loja ou o festival, você continua passeando; Voltar (ou Esc) traz o lobby de volta.',
            en: 'The new Explore button, next to your Pokémon in the lobby, puts the cards away and leaves just the meadow: tap the grass or drag your finger to walk to the Kecleon plaza, and tap Talk near Kecleon, Meowth, the stalls, the fountain or the plaque. Closing the shop or the festival keeps you walking; Back (or Esc) brings the lobby back.',
            es: 'El nuevo botón Pasear, al lado de tu Pokémon en el lobby, guarda las tarjetas y deja solo el campo: toca el pasto o arrastra el dedo para caminar hasta la plaza de Kecleon, y toca Hablar cerca de Kecleon, Meowth, los puestos, la fuente o la placa. Al cerrar la tienda o el festival, sigues paseando; Volver (o Esc) trae el lobby de vuelta.', fr: 'Le nouveau bouton Se promener, à côté de ton Pokémon à l’accueil, range les cartes et ne laisse que la prairie : touche l’herbe ou fais glisser ton doigt pour marcher jusqu’à la place de Kecleon, et touche Parler près de Kecleon, Meowth, des stands, de la fontaine ou de la plaque. Fermer la boutique ou le festival te laisse en promenade ; Retour (ou Échap) ramène l’accueil.', zh: '大廳裡你的寶可夢旁邊新增了「散步」按鈕，會把卡片收起來，只留下草地：點一下草地或拖曳手指，就能走到 Kecleon 廣場；靠近 Kecleon、Meowth、攤位、泉水或紀念牌時，點「交談」即可。關閉商店或祭典後，你會繼續散步；「返回」（或 Esc）會回到大廳。',
          },
          {
            pt: 'Corrigido: com a loja aberta, tocar na praça acima dela às vezes apertava botões invisíveis do lobby e abria o TikTok, o YouTube, o Instagram ou o Discord.',
            en: 'Fixed: with the shop open, tapping the plaza above it sometimes pressed invisible lobby buttons and opened TikTok, YouTube, Instagram or Discord.',
            es: 'Corregido: con la tienda abierta, tocar la plaza encima de ella a veces apretaba botones invisibles del lobby y abría TikTok, YouTube, Instagram o Discord.', fr: 'Corrigé : avec la boutique ouverte, toucher la place au-dessus appuyait parfois sur des boutons invisibles de l’accueil et ouvrait TikTok, YouTube, Instagram ou Discord.', zh: '修正：商店開啟時，點擊商店上方的廣場有時會按到大廳中看不見的按鈕，打開 TikTok、YouTube、Instagram 或 Discord。',
          },
        ],
      },
      {
        title: { pt: 'Ovo do Kecleon', en: 'Kecleon Egg', es: 'Huevo Kecleon', fr: 'Œuf de Kecleon', zh: 'Kecleon蛋' },
        notes: [
          {
            pt: 'O Ovo do Kecleon deixou de ser um por dia. O primeiro do dia custa ₽ 10.000, e cada um depois custa o dobro do anterior (₽ 20.000, 40.000, 80.000, 160.000 e 320.000), até 6 por dia; a conta volta a ₽ 10.000 à meia-noite de Brasília. O card mostra quantos você levou hoje e quanto custa o próximo. Ele choca em 4.000 passos, e um repetido vira ₽ 2.500.',
            en: "The Kecleon Egg is no longer one a day. The day's first costs ₽ 10,000, and each one after costs double the last (₽ 20,000, 40,000, 80,000, 160,000 and 320,000), up to 6 a day; the count goes back to ₽ 10,000 at midnight Brasília time. The card shows how many you took today and what the next one costs. It hatches in 4,000 steps, and a duplicate turns into ₽ 2,500.",
            es: 'El Huevo Kecleon ya no es uno por día. El primero del día cuesta ₽ 10.000, y cada uno después cuesta el doble del anterior (₽ 20.000, 40.000, 80.000, 160.000 y 320.000), hasta 6 por día; la cuenta vuelve a ₽ 10.000 a la medianoche de Brasilia. La carta muestra cuántos llevaste hoy y cuánto cuesta el siguiente. Eclosiona en 4.000 pasos, y uno repetido se convierte en ₽ 2.500.', fr: 'L’Œuf de Kecleon n’est plus limité à un par jour. Le premier du jour coûte ₽ 10 000, et chacun des suivants coûte le double du précédent (₽ 20 000, 40 000, 80 000, 160 000 et 320 000), jusqu’à 6 par jour ; le compteur revient à ₽ 10 000 à minuit, heure de Brasília. La carte indique combien tu en as pris aujourd’hui et le prix du suivant. Il éclot en 4 000 pas, et un doublon se transforme en ₽ 2 500.', zh: 'Kecleon蛋不再是每天一顆。當天第一顆 ₽ 10,000，之後每顆是前一顆的兩倍（₽ 20,000、40,000、80,000、160,000 與 320,000），每天最多 6 顆；巴西利亞時間午夜時，價格會回到 ₽ 10,000。卡片會顯示你今天買了幾顆，以及下一顆的價格。它需要 4,000 步孵化，重複的會變成 ₽ 2,500。',
          },
          {
            pt: 'Com a incubadora cheia, o Kecleon não vende: choque um ovo para abrir espaço e comprar o próximo, sem ver um ovo caro virar só ₽ 2.500.',
            en: "With the incubator full, Kecleon won't sell: hatch an egg to make room for the next one, instead of watching a pricey egg turn into just ₽ 2,500.",
            es: 'Con la incubadora llena, Kecleon no vende: eclosiona un huevo para hacer espacio y comprar el siguiente, sin ver un huevo caro convertirse en solo ₽ 2.500.', fr: 'Avec l’incubateur plein, Kecleon refuse de vendre : fais éclore un œuf pour faire de la place au suivant, plutôt que de voir un œuf hors de prix se transformer en simples ₽ 2 500.', zh: '孵化器滿了的時候，Kecleon 不會賣蛋給你：先孵化一顆蛋騰出空間再買下一顆，免得昂貴的蛋只變成 ₽ 2,500。',
          },
        ],
      },
      {
        title: { pt: 'Incubadora', en: 'Incubator', es: 'Incubadora', fr: 'Incubateur', zh: '孵化器' },
        notes: [
          {
            pt: 'A nova aba da loja vende mais vagas para a incubadora, suas para sempre: a 4ª por ₽ 150 mil (a partir da Tenda) e a 5ª por ₽ 500 mil (a partir do Kecleon Mart). E a Incubadora Rápida (₽ 8 mil): toque num ovo na incubadora para usar, e ele anda o dobro até chocar.',
            en: 'The shop\'s new tab sells more incubator slots, yours for good: the 4th for ₽150k (from the Tent) and the 5th for ₽500k (from the Kecleon Mart). And the Quick Incubator (₽8k): tap an egg in the incubator to use it, and that egg walks twice as fast until it hatches.',
            es: 'La nueva pestaña de la tienda vende más espacios para la incubadora, tuyos para siempre: el 4.º por ₽ 150 mil (desde la Tienda de campaña) y el 5.º por ₽ 500 mil (desde el Kecleon Mart). Y la Incubadora Rápida (₽ 8 mil): toca un huevo en la incubadora para usarla, y ese huevo avanza el doble hasta eclosionar.', fr: 'Le nouvel onglet de la boutique vend des emplacements d’incubateur en plus, à toi pour de bon : le 4e pour ₽150k (dès la Tente) et le 5e pour ₽500k (dès le Kecleon Mart). Et l’Incubateur rapide (₽8k) : touche un œuf dans l’incubateur pour l’utiliser, et cet œuf marche deux fois plus vite jusqu’à son éclosion.', zh: '商店的新分頁販售更多孵化器欄位，永遠屬於你：第 4 欄 ₽150k（從帳篷等級起），第 5 欄 ₽500k（從 Kecleon超市等級起）。還有快速孵化器（₽8k）：在孵化器中點一下蛋即可使用，該顆蛋的步數會以兩倍速累積，直到孵化。',
          },
        ],
      },
      {
        title: { pt: 'Economia', en: 'Economy', es: 'Economía', fr: 'Économie', zh: '經濟' },
        notes: [
          {
            pt: 'As partidas pagam menos ₽ agora que a Loja do Kecleon tem onde gastar: os inimigos soltam metade das moedas, chefes, Alfas, shinies e lendários das fendas incluídos, e os baús e o Meowth fujão pagam metade.',
            en: 'Runs pay fewer ₽ now that the Kecleon Shop has somewhere to spend them: foes drop half the coins, bosses, Alphas, shinies and rift legendaries included, and chests and the fleeing Meowth pay half.',
            es: 'Las partidas pagan menos ₽ ahora que la Tienda Kecleon tiene en qué gastarlos: los enemigos sueltan la mitad de las monedas, jefes, Alfas, shinies y legendarios de las grietas incluidos, y los cofres y el Meowth que huye pagan la mitad.', fr: 'Les parties rapportent moins de ₽ maintenant que la Boutique de Kecleon a de quoi les dépenser : les ennemis lâchent moitié moins de pièces, boss, Alphas, chromatiques et légendaires de faille compris, et les coffres et le Meowth en fuite paient moitié moins.', zh: '既然 Kecleon商店有地方花錢了，對局給的 ₽ 變少了：敵人掉落的硬幣減半，包括首領、頭目、異色寶可夢與裂縫傳說寶可夢，寶箱與逃跑的 Meowth 給的也減半。',
          },
          {
            pt: 'No modo infinito, os inimigos comuns soltam moedas com metade da frequência de novo, cada minuto depois de 15:00 paga ₽60 no bônus (eram ₽90), e cada Arceus derrotado paga ₽2.500 no bônus (eram ₽5.000) e solta metade dos sacos de ₽.',
            en: 'In endless mode, regular foes drop coins half as often again, every minute past 15:00 pays ₽60 in the bonus (it was ₽90), and every defeated Arceus pays ₽2,500 in the bonus (it was ₽5,000) and drops half the bags of ₽.',
            es: 'En el modo infinito, los enemigos comunes sueltan monedas con la mitad de frecuencia otra vez, cada minuto después de las 15:00 paga ₽60 en la bonificación (eran ₽90), y cada Arceus derrotado paga ₽2.500 en la bonificación (eran ₽5.000) y suelta la mitad de las bolsas de ₽.', fr: 'En mode sans fin, les ennemis normaux lâchent encore deux fois moins souvent des pièces, chaque minute au-delà de 15:00 rapporte ₽60 au bonus (au lieu de ₽90), et chaque Arceus vaincu rapporte ₽2 500 au bonus (au lieu de ₽5 000) et lâche moitié moins de sacs de ₽.', zh: '在無盡模式中，一般敵人掉落硬幣的頻率再減半，超過 15:00 後每分鐘在獎金中給 ₽60（原本是 ₽90），每擊敗一次 Arceus 在獎金中給 ₽2,500（原本是 ₽5,000），掉落的 ₽ 袋也減半。',
          },
        ],
      },
      {
        title: { pt: 'Proteções', en: 'Protections', es: 'Protecciones', fr: 'Protections', zh: '防護' },
        notes: [
          {
            pt: 'Proteções de golpes diferentes não se emendam mais, como um Protect usado duas vezes seguidas nos jogos. Enquanto Protect, Fly, Dig, Iron Head, Burning Bulwark ou Needle Arm protegem você, a proteção dos outros falha, e só volta a funcionar 0,75 s depois que essa acaba. Cada golpe sozinho continua igual. Obrigado, Armonich, por avisar da build que deixava o jogador imortal!',
            en: "Protections from different moves no longer chain, like Protect used twice in a row in the main games. While Protect, Fly, Dig, Iron Head, Burning Bulwark or Needle Arm shields you, the others' protection fails, and it only works again 0.75 s after that one ends. Each move on its own works as before. Thanks, Armonich, for reporting the build that made the player immortal!",
            es: 'Las protecciones de movimientos distintos ya no se encadenan, como un Protect usado dos veces seguidas en los juegos. Mientras Protect, Fly, Dig, Iron Head, Burning Bulwark o Needle Arm te protegen, la protección de los demás falla, y solo vuelve a funcionar 0,75 s después de que esa termina. Cada movimiento por sí solo sigue igual. ¡Gracias, Armonich, por avisar de la build que dejaba al jugador inmortal!', fr: 'Les protections de capacités différentes ne s’enchaînent plus, comme Protect utilisé deux fois de suite dans les jeux principaux. Tant que Protect, Fly, Dig, Iron Head, Burning Bulwark ou Needle Arm te protège, la protection des autres échoue, et elle ne remarche que 0,75 s après la fin de celle-ci. Chaque capacité seule fonctionne comme avant. Merci à Armonich d’avoir signalé le build qui rendait le joueur immortel !', zh: '不同招式的防護不再能連續銜接，就像正傳遊戲中連續使用兩次 Protect 一樣。當 Protect、Fly、Dig、Iron Head、Burning Bulwark 或 Needle Arm 正在保護你時，其他招式的防護會失敗，並在該防護結束 0.75 秒後才會再次生效。每個招式單獨使用時效果不變。感謝 Armonich 回報那個讓玩家無敵的配置！',
          },
        ],
      },
      {
        title: { pt: 'Correções visuais', en: 'Visual fixes', es: 'Correcciones visuales', fr: 'Corrections visuelles', zh: '畫面修正' },
        notes: [
          {
            pt: 'A fenda de Latias e Latios dá o TM lendário de Latias (Mist Ball), e o título agora diz isso: antes ele dizia "TM lendário de Latios" sobre o golpe dela.',
            en: 'The Latias and Latios rift gives Latias\'s legendary TM (Mist Ball), and the title now says so: it used to read "Latios\'s legendary TM" over her move.',
            es: 'La grieta de Latias y Latios da la MT legendaria de Latias (Mist Ball), y el título ahora lo dice: antes decía "MT legendaria de Latios" sobre su movimiento.', fr: 'La faille de Latias et Latios donne la CT légendaire de Latias (Mist Ball), et le titre le dit désormais : il affichait « CT légendaire de Latios » au-dessus de sa capacité à elle.', zh: 'Latias 與 Latios 的裂縫給的是 Latias 的傳說 TM（Mist Ball），現在標題也正確顯示了：之前她的招式上方寫的是「Latios 的傳說 TM」。',
          },
          {
            pt: 'No Modo Lendário, Moltres não fica mais menor que os outros lendários: as asas de fogo largas faziam o jogo encolher demais o sprite. Articuno, Lugia e Kyogre também ficaram um pouco maiores.',
            en: 'In Legend Mode, Moltres is no longer smaller than the other legendaries: its wide flaming wings made the game shrink its sprite too much. Articuno, Lugia and Kyogre got a little bigger too.',
            es: 'En el Modo Legendario, Moltres ya no se ve más pequeño que los otros legendarios: sus anchas alas de fuego hacían que el juego encogiera demasiado su sprite. Articuno, Lugia y Kyogre también quedaron un poco más grandes.', fr: 'En Mode Légendaire, Moltres n’est plus rapetissé par rapport aux autres légendaires : le jeu réduisait trop son sprite à cause de ses larges ailes enflammées. Articuno, Lugia et Kyogre ont aussi un peu grandi.', zh: '在傳說模式中，Moltres 不再比其他傳說寶可夢小：牠寬大的火焰翅膀讓遊戲把圖像縮得太小。Articuno、Lugia 與 Kyogre 也變大了一點。',
          },
          {
            pt: 'Na caverna, as paredes ao sul agora mostram o topo da rocha por cima do chão, onde os pés do Pokémon param: bater numa parede de baixo parece encostar nela, sem precisar se guiar pela sombra.',
            en: 'In the cave, the south walls now show the top of the rock over the floor, right where your Pokémon\'s feet stop: walking into a wall below you looks like touching it, no need to go by the shadow.',
            es: 'En la cueva, las paredes del sur ahora muestran la parte de arriba de la roca sobre el suelo, justo donde se detienen los pies del Pokémon: chocar con una pared de abajo se ve como tocarla, sin tener que guiarse por la sombra.', fr: 'Dans la grotte, les murs sud montrent maintenant le haut de la roche au-dessus du sol, pile là où s’arrêtent les pieds de ton Pokémon : marcher contre un mur en dessous de toi donne l’impression de le toucher, plus besoin de te fier à l’ombre.', zh: '在洞窟裡，南側的牆壁現在會在地面上方顯示岩石頂端，正好在你的寶可夢腳步停下的地方：往下方走進牆壁時看起來就像碰到牆，不必再靠影子判斷。',
          },
          {
            pt: 'Mega Sceptile ganhou o sprite próprio. As Megas sem sprite no PMD SpriteCollab (como Mega Venusaur, Blastoise e Garchomp) seguem com o sprite normal e o contorno de arco-íris até os artistas publicarem os delas.',
            en: 'Mega Sceptile got its own sprite. Megas with no sprite on PMD SpriteCollab yet (like Mega Venusaur, Blastoise and Garchomp) keep the regular sprite with the rainbow outline until the artists publish theirs.',
            es: 'Mega Sceptile ganó su propio sprite. Las Megas sin sprite en PMD SpriteCollab (como Mega Venusaur, Blastoise y Garchomp) siguen con el sprite normal y el contorno de arcoíris hasta que los artistas publiquen los suyos.', fr: 'Méga-Sceptile a son propre sprite. Les Méga qui n’ont pas encore de sprite sur PMD SpriteCollab (comme Méga-Venusaur, Blastoise et Garchomp) gardent le sprite normal avec le contour arc-en-ciel jusqu’à ce que les artistes publient le leur.', zh: '超級 Sceptile 有了專屬圖像。在 PMD SpriteCollab 上還沒有圖像的超級進化（例如超級 Venusaur、超級 Blastoise 與超級 Garchomp）會維持一般圖像加上彩虹外框，直到畫師們發布。',
          },
        ],
      },
      {
        title: { pt: 'Menos travamentos no celular', en: 'Fewer crashes on phones', es: 'Menos cierres en el celular', fr: 'Moins de plantages sur mobile', zh: '手機上更少閃退' },
        notes: [
          {
            pt: 'O começo da partida e a entrada nas fendas lendárias pesam bem menos no celular: o jogo solta os Pokémon do lobby antes de carregar os da partida, carrega as imagens aos poucos em vez de todas de uma vez, e só baixa uma Mega ou a forma de um lendário quando ela está para aparecer (a Mega da Latias, por exemplo, só na fase anterior à dela).',
            en: "The start of a run and stepping into a legendary rift weigh much less on phones: the game lets go of the lobby's Pokémon before loading the run's, loads pictures a few at a time instead of all at once, and only downloads a Mega or a legendary's form when it's about to show up (Latias's Mega, for one, only in the phase before it).",
            es: 'El comienzo de la partida y la entrada a las grietas legendarias pesan mucho menos en el celular: el juego suelta los Pokémon del lobby antes de cargar los de la partida, carga las imágenes de a poco en vez de todas a la vez, y solo descarga una Mega o la forma de un legendario cuando está por aparecer (la Mega de Latias, por ejemplo, solo en la fase anterior a la suya).', fr: 'Le début d’une partie et l’entrée dans une faille légendaire pèsent beaucoup moins sur les téléphones : le jeu libère les Pokémon de l’accueil avant de charger ceux de la partie, charge les images quelques-unes à la fois au lieu de toutes d’un coup, et ne télécharge une Méga ou la forme d’un légendaire que quand elle va apparaître (la Méga de Latias, par exemple, seulement à la phase d’avant).', zh: '在手機上，對局開始與進入傳說裂縫的負擔大幅減輕：遊戲會先釋放大廳的寶可夢，再載入對局的寶可夢；圖片一次只載入幾張，而不是全部一起載入；超級進化或傳說寶可夢的型態只會在快要出現時才下載（例如 Latias 的超級進化，只會在它出現的前一個階段下載）。',
          },
        ],
      },
      {
        title: { pt: 'Fendas lendárias', en: 'Legendary rifts', es: 'Grietas legendarias', fr: 'Failles légendaires', zh: '傳說裂縫' },
        notes: [
          {
            pt: 'Corrigido: Groudon e Rayquaza podiam travar no limite de uma fase para sempre quando ficavam paralisados, congelados ou dormindo sem parar. Agora o golpe final da fase (Precipice Blades, Hyper Beam, Dragon Ascent…) sai mesmo com o lendário sob efeito de status, e a luta segue.',
            en: "Fixed: Groudon and Rayquaza could get stuck at a phase's limit forever while kept paralyzed, frozen or asleep. Now the phase's signature attack (Precipice Blades, Hyper Beam, Dragon Ascent…) goes off even through a status condition, and the fight moves on.",
            es: 'Corregido: Groudon y Rayquaza podían quedarse trabados en el límite de una fase para siempre cuando los mantenían paralizados, congelados o dormidos. Ahora el ataque final de la fase (Precipice Blades, Hyper Beam, Dragon Ascent…) sale aunque el legendario tenga un estado, y la pelea sigue.', fr: 'Corrigé : Groudon et Rayquaza pouvaient rester bloqués pour toujours à la limite d’une phase s’ils étaient maintenus paralysés, gelés ou endormis. Désormais, l’attaque signature de la phase (Precipice Blades, Hyper Beam, Dragon Ascent…) part même à travers une altération de statut, et le combat avance.', zh: '修正：Groudon 與 Rayquaza 在持續被麻痺、冰凍或睡眠時，可能會永遠卡在階段的界限上。現在該階段的招牌攻擊（Precipice Blades、Hyper Beam、Dragon Ascent…）即使處於異常狀態也會發動，戰鬥會繼續進行。',
          },
          {
            pt: 'Quando você leva um deles até o limite da fase, ele solta o golpe final na hora, em vez de seguir lutando com a vida parada no limite (ou zerada, na última fase).',
            en: "When you bring one of them down to a phase's limit, it unleashes its signature attack right away, instead of fighting on with its HP stuck at the limit (or at zero, in the last phase).",
            es: 'Cuando llevas a uno de ellos hasta el límite de la fase, suelta el ataque final al instante, en vez de seguir peleando con la vida detenida en el límite (o en cero, en la última fase).', fr: 'Quand tu en amènes un à la limite d’une phase, il déchaîne aussitôt son attaque signature, au lieu de continuer à se battre avec ses PV bloqués à la limite (ou à zéro, dans la dernière phase).', zh: '當你把牠們之中的任一隻打到階段界限時，牠會立刻放出招牌攻擊，而不是 HP 卡在界限上（或最後階段卡在零）繼續戰鬥。',
          },
          {
            pt: 'Corrigido: um lendário derrotado no meio de um mergulho ou de uma passada para fora da arena (como o Rayquaza) era capturado longe e deixava a recompensa fora do alcance. Agora ele cai no seu lugar na arena.',
            en: 'Fixed: a legendary defeated mid-dive or while out on a pass off the arena (like Rayquaza) was captured far away and left its loot out of reach. Now it falls back at its spot in the arena.',
            es: 'Corregido: un legendario derrotado en medio de una zambullida o de una pasada fuera de la arena (como Rayquaza) era capturado lejos y dejaba la recompensa fuera de alcance. Ahora cae en su lugar en la arena.', fr: 'Corrigé : un légendaire vaincu en plein piqué ou pendant un passage hors de l’arène (comme Rayquaza) était capturé au loin et laissait son butin hors de portée. Désormais, il retombe à sa place dans l’arène.', zh: '修正：在俯衝途中或飛出競技場外（例如 Rayquaza）時被擊敗的傳說寶可夢，會在遠處被收服，戰利品也落在拿不到的地方。現在牠會落回競技場中的位置。',
          },
        ],
      },
      {
        title: { pt: 'Golpes que travavam ou sumiam', en: 'Moves that got stuck or vanished', es: 'Movimientos que se trababan o desaparecían', fr: 'Capacités bloquées ou invisibles', zh: '卡住或消失的招式' },
        notes: [
          {
            pt: 'Corrigido: um golpe gasto num golpe duplo e aprendido de novo por uma TM (como o Aurora Beam do Suicune depois do Freeze-Dry) ficava preso no Nv. 1, e os níveis só davam Oran Berry. Agora ele sobe de nível como qualquer outro.',
            en: "Fixed: a move spent on a duo move and learned again from a TM (like Suicune's Aurora Beam after Freeze-Dry) got stuck at Lv 1, and level-ups only gave Oran Berries. Now it levels up like any other.",
            es: 'Corregido: un movimiento gastado en un movimiento dúo y aprendido de nuevo con una MT (como el Aurora Beam de Suicune después de Freeze-Dry) se quedaba trabado en el Nv. 1, y los niveles solo daban Oran Berry. Ahora sube de nivel como cualquier otro.', fr: 'Corrigé : une capacité utilisée pour une capacité duo puis réapprise par une CT (comme l’Aurora Beam de Suicune après Freeze-Dry) restait bloquée au Nv 1, et les montées de niveau ne donnaient que des Oran Berries. Désormais, elle monte de niveau comme les autres.', zh: '修正：用來合成合體招式、之後又從 TM 重新學會的招式（例如 Suicune 在 Freeze-Dry 之後的 Aurora Beam）會卡在 Lv 1，升級時只會給 Oran Berry。現在它會像其他招式一樣升級。',
          },
          {
            pt: 'Corrigido: o Drill Peck do Piplup no ramo que persegue os inimigos (Nv. 4), o Mud Shot no ramo bumerangue e o Psybeam no ramo que gira em volta de você (Nv. 7) continuavam acertando, mas ficavam invisíveis. Agora aparecem.',
            en: "Fixed: Piplup's Drill Peck on its foe-seeking branch (Lv 4), Mud Shot on its boomerang branch and Psybeam on its ring branch (Lv 7) still hit, but were invisible. Now they show.",
            es: 'Corregido: el Drill Peck de Piplup en la rama que persigue a los enemigos (Nv. 4), el Mud Shot en la rama bumerán y el Psybeam en la rama que gira a tu alrededor (Nv. 7) seguían golpeando, pero eran invisibles. Ahora se ven.', fr: 'Corrigé : le Drill Peck de Piplup sur son embranchement à tête chercheuse (Nv 4), Mud Shot sur son embranchement boomerang et Psybeam sur son embranchement en anneau (Nv 7) touchaient toujours, mais étaient invisibles. Désormais, ils s’affichent.', zh: '修正：Piplup 的 Drill Peck 在追蹤敵人的分支（Lv 4）、Mud Shot 在迴力鏢分支，以及 Psybeam 在環狀分支（Lv 7）時仍會命中，但看不見。現在會正常顯示。',
          },
        ],
      },
      {
        title: { pt: 'Controles e portais', en: 'Controls and portals', es: 'Controles y portales', fr: 'Commandes et portails', zh: '操作與傳送門' },
        notes: [
          {
            pt: 'Corrigido: a partida recomeçava sozinha quando você apertava Espaço logo depois de desmaiar, sem mostrar o resultado. Espaço é o especial e não escolhe mais nada na tela de resultado: use Enter, o toque ou o A do controle.',
            en: 'Fixed: the run restarted on its own when you pressed Space right after fainting, without showing the results. Space is the special and no longer picks anything on the results screen: use Enter, a tap or the controller\'s A.',
            es: 'Corregido: la partida volvía a empezar sola cuando apretabas Espacio justo después de desmayarte, sin mostrar el resultado. Espacio es el especial y ya no elige nada en la pantalla de resultado: usa Enter, el toque o la A del control.', fr: 'Corrigé : la partie redémarrait toute seule quand tu appuyais sur Espace juste après avoir été K.O., sans afficher les résultats. Espace est l’attaque spéciale et ne choisit plus rien sur l’écran des résultats : utilise Entrée, un toucher ou le A de la manette.', zh: '修正：倒下後立刻按空白鍵，對局會在沒有顯示結果的情況下自行重新開始。空白鍵是必殺技，在結果畫面上不再選取任何東西：請使用 Enter、點擊或手把的 A。',
          },
          {
            pt: 'Corrigido: um controle conectado com o analógico fora do centro (ou um volante, um pedal) fazia o Pokémon andar sozinho e travava o teclado. Agora o teclado sempre manda, e um analógico só conta depois de passar pelo centro.',
            en: "Fixed: a connected controller with its stick off center (or a wheel, a pedal) made the Pokémon walk on its own and locked out the keyboard. The keyboard now always wins, and a stick only counts once it has been centered.",
            es: 'Corregido: un control conectado con el stick fuera del centro (o un volante, un pedal) hacía que el Pokémon caminara solo y bloqueaba el teclado. Ahora el teclado siempre manda, y un stick solo cuenta después de pasar por el centro.', fr: 'Corrigé : une manette branchée avec son stick décentré (ou un volant, un pédalier) faisait marcher le Pokémon tout seul et bloquait le clavier. Le clavier a désormais toujours la priorité, et un stick ne compte qu’une fois recentré.', zh: '修正：連接的手把如果搖桿沒有置中（或是方向盤、踏板），會讓寶可夢自己走動並鎖住鍵盤。現在鍵盤永遠優先，搖桿只有在置中過一次之後才會生效。',
          },
          {
            pt: 'Portais das fendas e entradas dos lugares: sair de dentro esvazia a carga bem mais devagar, então golpes que te tiram do lugar sozinhos, como o Aqua Step, não impedem mais de entrar.',
            en: 'Rift portals and place entrances: stepping out drains the charge much more slowly, so moves that hop you around on their own, like Aqua Step, no longer keep you from getting in.',
            es: 'Portales de las grietas y entradas de los lugares: salir de adentro vacía la carga mucho más despacio, así que los movimientos que te sacan del lugar solos, como Aqua Step, ya no impiden entrar.', fr: 'Portails des failles et entrées des lieux : en sortir vide la jauge beaucoup plus lentement, donc les capacités qui te font bondir toutes seules, comme Aqua Step, ne t’empêchent plus d’entrer.', zh: '裂縫傳送門與地點入口：走出範圍時充能流失的速度慢了很多，所以像 Aqua Step 這種會讓你自己跳來跳去的招式，不會再妨礙你進入。',
          },
        ],
      },
      {
        title: { pt: 'Ninguém mais fica preso no cenário', en: 'No more getting stuck in the scenery', es: 'Nadie más queda atrapado en el escenario', fr: 'Plus personne coincé dans le décor', zh: '不會再卡在場景裡' },
        notes: [
          {
            pt: 'Corrigido: Pokémon grandes, como Salamence, Milotic, Hydreigon, Dragapult e Altaria, não passavam pelos corredores dos labirintos, pela porta da casa abandonada nem por trechos da caverna do Groudon. Agora todo Pokémon passa por todos os caminhos (o tamanho para levar dano continua o mesmo).',
            en: "Fixed: big Pokémon like Salamence, Milotic, Hydreigon, Dragapult and Altaria couldn't fit through maze corridors, the abandoned cottage's door or parts of Groudon's cave. Now every Pokémon fits every path (the size that takes hits stays the same).",
            es: 'Corregido: los Pokémon grandes como Salamence, Milotic, Hydreigon, Dragapult y Altaria no pasaban por los pasillos de los laberintos, la puerta de la casa abandonada ni partes de la cueva de Groudon. Ahora todo Pokémon pasa por todos los caminos (el tamaño para recibir daño sigue igual).', fr: 'Corrigé : les grands Pokémon comme Salamence, Milotic, Hydreigon, Dragapult et Altaria ne passaient pas dans les couloirs des labyrinthes, par la porte de la maisonnette abandonnée ou dans certaines parties de la grotte de Groudon. Désormais, chaque Pokémon passe partout (la taille qui encaisse les coups reste la même).', zh: '修正：Salamence、Milotic、Hydreigon、Dragapult 與 Altaria 等大型寶可夢無法通過迷宮的走道、廢棄小屋的門，或 Groudon 洞窟的部分區域。現在每隻寶可夢都能通過每條路（受擊判定的大小維持不變）。',
          },
          {
            pt: 'Corrigido: evoluir dentro da casa, ou ser empurrado entre a barraca, a fogueira e a mochila do acampamento, entre cristais da caverna ou contra as paredes de uma fenda, podia te deixar preso sem conseguir andar. Agora quem fica entalado sai para o lugar livre mais perto.',
            en: 'Fixed: evolving inside the cottage, or getting pushed between the camp\'s tent, campfire and backpack, between cave crystals or against a rift\'s walls, could leave you stuck and unable to move. Now anyone wedged in steps out to the nearest open spot.',
            es: 'Corregido: evolucionar dentro de la casa, o ser empujado entre la carpa, la fogata y la mochila del campamento, entre cristales de la cueva o contra las paredes de una grieta, podía dejarte atrapado sin poder moverte. Ahora quien queda atascado sale al lugar libre más cercano.', fr: 'Corrigé : évoluer dans la maisonnette, ou se faire pousser entre la tente, le feu de camp et le sac à dos du campement, entre les cristaux de la grotte ou contre les murs d’une faille, pouvait te laisser coincé sans pouvoir bouger. Désormais, quiconque est coincé est replacé à l’endroit libre le plus proche.', zh: '修正：在小屋裡進化，或被擠在營地的帳篷、營火與背包之間、洞窟水晶之間，或裂縫的牆邊時，可能會卡住無法移動。現在被卡住的寶可夢會移到最近的空地。',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-21',
    title: { pt: 'Noite das Bruxas e lendários jogáveis', en: 'Halloween Night and playable legendaries', es: 'Noche de Brujas y legendarios jugables' },
    highlights: [
      { pt: 'Modo Lendário: vença os 23 lendários como chefes, no mapa ou nas novas fendas épicas, para capturá-los e jogar com eles, com ranking próprio.', en: 'Legend Mode: beat all 23 legendaries as bosses, on the map or in the new epic rifts, to catch them and play as them, with their own ranking.', es: 'Modo Legendario: vence a los 23 legendarios como jefes, en el mapa o en las nuevas grietas épicas, para capturarlos y jugar con ellos, con su propio ranking.' },
      { pt: 'Noite das Bruxas de 24/10 a 2/11: partidas assombradas, à noite, com um surto de fantasma por dia, abóboras pelo mapa e 12 chefes da noite no lugar do Onix e do Snorlax. Os doces enchem um pote de prêmios.', en: 'Halloween Night from Oct 24 to Nov 2: haunted runs, at night, with a ghost outbreak every day, jack-o\'-lanterns all over the map and 12 night bosses in Onix\'s and Snorlax\'s places. Candies fill a jar of prizes.', es: 'Noche de Brujas del 24/10 al 2/11: partidas embrujadas, de noche, con un brote de fantasma por día, calabazas por el mapa y 12 jefes de la noche en el lugar de Onix y Snorlax. Los dulces llenan un frasco de premios.' },
      { pt: 'Dois ovos que só a praça vende, um por dia, cada um com 4 famílias que nenhum outro ovo traz: o Ovo Assombrado do Duskull, na Noite das Bruxas (Litwick, Phantump, Drifloon e Sandygast), e o Ovo do Kecleon, sempre na Vitrine (Porygon, Exeggcute, Scraggy e o Smeargle, que copia golpes com o Sketch).', en: 'Two eggs only the plaza sells, one a day, each with 4 families no other egg brings: Duskull\'s Haunted Egg, on Halloween Night (Litwick, Phantump, Drifloon and Sandygast), and the Kecleon Egg, always in the Showcase (Porygon, Exeggcute, Scraggy and Smeargle, which copies moves with Sketch).', es: 'Dos huevos que solo vende la plaza, uno por día, cada uno con 4 familias que ningún otro huevo trae: el Huevo Embrujado de Duskull, en la Noche de Brujas (Litwick, Phantump, Drifloon y Sandygast), y el Huevo Kecleon, siempre en la Vitrina (Porygon, Exeggcute, Scraggy y Smeargle, que copia movimientos con Sketch).' },
      { pt: 'Loja do Kecleon: vá até a praça, pegue o brinde grátis do dia, leve consumíveis na Mochila, compre TMs (10 exclusivas, do Pay Day ao Fly, com Rain Dance e Sunny Day mudando o clima), itens de evolução (sem a Dawn Stone, nada de Gallade) e Tampinhas, e invista para a loja crescer em 5 níveis. Nos fins de semana, a caravana do Meowth; todo dia, um carimbo no cartão fidelidade.', en: 'Kecleon Shop: walk to the plaza, take the free daily gift, pack consumables in your Bag, buy TMs (10 exclusives, from Pay Day to Fly, with Rain Dance and Sunny Day changing the weather), evolution items (no Dawn Stone, no Gallade) and Bottle Caps, and invest to grow the shop through 5 levels. On weekends, Meowth\'s caravan; every day, a stamp on your loyalty card.', es: 'Tienda Kecleon: ve hasta la plaza, toma el regalo gratis del día, lleva consumibles en la Mochila, compra MTs (10 exclusivas, de Pay Day a Fly, con Rain Dance y Sunny Day cambiando el clima), objetos evolutivos (sin Dawn Stone, no hay Gallade) y Chapas, e invierte para que la tienda crezca en 5 niveles. Los fines de semana, la caravana de Meowth; cada día, un sello en tu tarjeta de cliente.' },
      { pt: 'Apoiadores até 2/11 trocam o coração por uma abóbora, para sempre, e ganham o Pumpkaboo como companheiro (shiny no Ouro).', en: 'Supporters by Nov 2 swap their heart for a jack-o\'-lantern, forever, and get Pumpkaboo as a companion (shiny for Gold).', es: 'Quien apoye hasta el 2/11 cambia el corazón por una calabaza, para siempre, y gana a Pumpkaboo como compañero (shiny en Oro).' },
    ],
    changes: [
      {
        title: { pt: 'Cenário e ícones novos', en: 'New scenery and icons', es: 'Escenario e íconos nuevos' },
        notes: [
          {
            pt: 'Os itens agora usam os ícones oficiais dos jogos: a Choice Scarf é azul, o Leftovers é a maçã mordida, a Muscle Band é dourada. Vale para itens, vitaminas do Poké Mart, consumíveis, a Bolsa e a Loja do Kecleon: Mochila, pedras e itens de evolução, Bottle Caps e as TMs, cada uma na cor do seu tipo.',
            en: 'Items now use the official icons from the games: the Choice Scarf is blue, Leftovers is the bitten apple, the Muscle Band is golden. That goes for held items, Poké Mart vitamins, consumables, the Bag and the Kecleon Shop: Bag items, stones and evolution items, Bottle Caps and TMs, each in its type\'s color.',
            es: 'Los objetos ahora usan los íconos oficiales de los juegos: la Choice Scarf es azul, Leftovers es la manzana mordida, la Muscle Band es dorada. Vale para objetos, vitaminas del Poké Mart, consumibles, la Mochila y la Tienda Kecleon: objetos de la Mochila, piedras y objetos de evolución, Bottle Caps y las MTs, cada una del color de su tipo.',
          },
          {
            pt: 'O mapa ganhou arte nova: torres maiores em cada bioma (o pagode do prado, a árvore oca da floresta, a espiral de cristal da caverna, a torre de gelo e a torre assombrada), árvores, pedras e arbustos, barracas, menires e altares das ruínas, lápides, a Odd Keystone e as pedras do vento do céu.',
            en: 'The map got new art: bigger towers in every biome (the meadow pagoda, the forest\'s hollow tree, the cave\'s crystal spire, the ice tower and the haunted tower), trees, rocks and bushes, tents, the ruins\' menhirs and altars, tombstones, the Odd Keystone and the sky\'s wind stones.',
            es: 'El mapa tiene arte nuevo: torres más grandes en cada bioma (la pagoda de la pradera, el árbol hueco del bosque, la espiral de cristal de la cueva, la torre de hielo y la torre embrujada), árboles, rocas y arbustos, tiendas, los menhires y altares de las ruinas, lápidas, la Odd Keystone y las piedras del viento del cielo.',
          },
        ],
      },
      {
        title: { pt: 'Noite das Bruxas', en: 'Halloween Night', es: 'Noche de Brujas' },
        notes: [
          {
            pt: 'De 24 de outubro a 2 de novembro (horário de Brasília), toda partida é assombrada: cai a noite, um fantasma a mais entra em cada fase (do Shedinja ao Gengar) e abóboras iluminadas aparecem entre os itens do mapa. O lobby também se veste para a noite, com abóboras, morcegos e fantasmas passeando.',
            en: 'From October 24 to November 2 (Brasília time), every run is haunted: night falls, an extra ghost joins each stage (from Shedinja to Gengar) and lit jack-o\'-lanterns stand among the breakables. The lobby dresses for the night too, with jack-o\'-lanterns, bats and ghosts wandering around.',
            es: 'Del 24 de octubre al 2 de noviembre (hora de Brasilia), cada partida está embrujada: cae la noche, un fantasma más se une a cada fase (de Shedinja a Gengar) y calabazas iluminadas aparecen entre los objetos del mapa. El lobby también se viste para la noche, con calabazas, murciélagos y fantasmas paseando.',
          },
          {
            pt: 'Surtos assombrados: cada dia do evento tem o seu fantasma (Shuppet, Phantump, Sinistea, Honedge, Dreepy, Cubone…), o Gastly no dia 31, as velas do Litwick no Día de Muertos e o Duskull no Dia de Finados. O Desafio do dia também fica assombrado.',
            en: 'Haunted outbreaks: each event day has its ghost (Shuppet, Phantump, Sinistea, Honedge, Dreepy, Cubone…), Gastly on the 31st, Litwick\'s candles for the Día de Muertos and Duskull for All Souls\' Day. The Daily Challenge gets haunted too.',
            es: 'Brotes embrujados: cada día del evento tiene su fantasma (Shuppet, Phantump, Sinistea, Honedge, Dreepy, Cubone…), Gastly el 31, las velas de Litwick en el Día de Muertos y Duskull en el Día de los Fieles Difuntos. El Desafío del día también se embruja.',
          },
          {
            pt: 'Doces: Pokémon do tipo Fantasma deixam cair doces, chefes e Alfas sempre trazem 10, e as abóboras são doces ou travessuras (às vezes uma roda de fantasmas aparece em volta de você). Os doces enchem um pote que dá prêmios no Presente do lobby: a moldura Abóbora só por participar, o fundo Noite das Bruxas, um Ovo Raro, o papel de parede Casa Assombrada, o título Rei das Abóboras e um Gastly shiny.',
            en: 'Candies: Ghost-type Pokémon drop candies, bosses and Alphas always bring 10, and jack-o\'-lanterns are trick or treat (sometimes a ring of ghosts shows up around you). Candies fill a jar that pays prizes in the lobby\'s Gift box: the Pumpkin frame just for joining in, the Halloween Night background, a Rare Egg, the Haunted House wallpaper, the Pumpkin King title and a shiny Gastly.',
            es: 'Dulces: los Pokémon de tipo Fantasma sueltan dulces, los jefes y los Alfas siempre traen 10, y las calabazas son dulce o truco (a veces aparece una ronda de fantasmas a tu alrededor). Los dulces llenan un frasco que da premios en el Regalo del lobby: el marco Calabaza solo por participar, el fondo Noche de Brujas, un Huevo Raro, el fondo de pantalla Casa Embrujada, el título Rey Calabaza y un Gastly shiny.',
          },
          {
            pt: 'Apoiadores da Noite das Bruxas: quem já apoia o jogo ou apoiar até 2 de novembro troca o coração por uma abóbora com um coração entalhado (dourada no Ouro), no ranking, no perfil e no Hall da Fama. Ela fica para sempre, e durante o evento a linha deles no ranking brilha como uma vela. E quem entrar no jogo como apoiador durante o evento ganha o Pumpkaboo, um companheiro que só apoiadores têm e que deixa um rastro de doces brilhando por onde passa. Apoiadores Ouro podem levá-lo shiny.',
            en: 'Halloween Night supporters: anyone who already supports the game or does by November 2 swaps their heart for a jack-o\'-lantern with a heart carved in (golden for Gold), on the ranking, their profile and the Hall of Fame. It stays forever, and during the event their ranking line glows like a candle. And supporters who play during the event get Pumpkaboo, a companion only supporters have, leaving a trail of sparkling candy wherever it goes. Gold supporters can take it along shiny.',
            es: 'Patrocinadores de la Noche de Brujas: quien ya apoya el juego o lo apoye hasta el 2 de noviembre cambia el corazón por una calabaza con un corazón tallado (dorada en Oro), en el ranking, su perfil y el Salón de la Fama. Se queda para siempre, y durante el evento su línea en el ranking brilla como una vela. Y quien entre al juego como patrocinador durante el evento gana a Pumpkaboo, un compañero que solo tienen los patrocinadores y que deja un rastro de dulces brillantes por donde pasa. Los patrocinadores Oro pueden llevarlo shiny.',
          },
        ],
      },
      {
        title: { pt: 'Ovo Assombrado', en: 'Haunted Egg', es: 'Huevo Embrujado' },
        notes: [
          {
            pt: 'Durante a Noite das Bruxas, a barraca do Duskull na praça vende o Ovo Assombrado por ₽ 6.000, um por dia. Fale com o Duskull (ou abra a aba Barraca da loja) para comprar. Ele choca em 3.000 passos, com um brilho roxo e fogos-fátuos em volta.',
            en: 'During Halloween Night, Duskull\'s stall at the plaza sells the Haunted Egg for ₽ 6,000, one a day. Talk to Duskull (or open the shop\'s Stall tab) to buy it. It hatches in 3,000 steps, in a violet glow with will-o\'-wisps around it.',
            es: 'Durante la Noche de Brujas, el puesto de Duskull en la plaza vende el Huevo Embrujado por ₽ 6.000, uno por día. Habla con Duskull (o abre la pestaña Puesto de la tienda) para comprarlo. Eclosiona en 3.000 pasos, con un brillo violeta y fuegos fatuos alrededor.',
          },
          {
            pt: 'Dele saem 4 famílias novas, com a mesma chance cada (25%), que nenhum outro ovo ou desafio traz: Litwick (até Chandelure), Phantump (Trevenant), Drifloon (Drifblim) e Sandygast (Palossand). O shiny sai na chance de sempre, e um repetido vira ₽ 1.500. Depois do evento o ovo some, e só volta no ano que vem.',
            en: 'Out come 4 new families, each as likely (25%), that no other egg or challenge brings: Litwick (up to Chandelure), Phantump (Trevenant), Drifloon (Drifblim) and Sandygast (Palossand). Shinies come at the usual odds, and a duplicate turns into ₽ 1,500. After the event the egg is gone until next year.',
            es: 'De él salen 4 familias nuevas, con la misma probabilidad cada una (25%), que ningún otro huevo o desafío trae: Litwick (hasta Chandelure), Phantump (Trevenant), Drifloon (Drifblim) y Sandygast (Palossand). El shiny sale con la probabilidad de siempre, y uno repetido se convierte en ₽ 1.500. Después del evento el huevo desaparece hasta el año que viene.',
          },
        ],
      },
      {
        title: { pt: 'Ovo do Kecleon', en: 'Kecleon Egg', es: 'Huevo Kecleon' },
        notes: [
          {
            pt: 'A Vitrine do dia ganhou um card fixo, fora do sorteio: o Ovo do Kecleon, por ₽ 10.000, um por dia em qualquer nível da loja. Ele choca em 4.000 passos, e um repetido vira ₽ 2.500.',
            en: "Today's Showcase has a fixed card, outside the draw: the Kecleon Egg, for ₽ 10,000, one a day at any shop level. It hatches in 4,000 steps, and a duplicate turns into ₽ 2,500.",
            es: 'La Vitrina del día tiene una carta fija, fuera del sorteo: el Huevo Kecleon, por ₽ 10.000, uno por día en cualquier nivel de la tienda. Eclosiona en 4.000 pasos, y uno repetido se convierte en ₽ 2.500.',
          },
          {
            pt: 'Dele saem 4 famílias novas, 25% cada, que nenhum outro ovo ou desafio traz: Porygon (Porygon2 pede o Up-Grade e Porygon-Z o Dubious Disc), Exeggcute (o Exeggutor pede a Leaf Stone, a mesma do Leafeon), Scraggy (Scrafty no Nv 20) e Smeargle, que não evolui: o rabo-pincel copia o golpe do inimigo mais perto (o de um chefe, mais forte) e usa ele 3 vezes antes de pintar outro. O Up-Grade e o Dubious Disc estão na prateleira de Evolução e também caem de chefes.',
            en: "Out come 4 new families, 25% each, that no other egg or challenge brings: Porygon (Porygon2 needs the Up-Grade and Porygon-Z the Dubious Disc), Exeggcute (Exeggutor needs the Leaf Stone, Leafeon's too), Scraggy (Scrafty at Lv 20) and Smeargle, which never evolves: its brush tail copies the nearest foe's move (a boss's, stronger) and casts it 3 times before painting another. The Up-Grade and the Dubious Disc are on the Evolution shelf and drop from bosses too.",
            es: 'De él salen 4 familias nuevas, 25% cada una, que ningún otro huevo o desafío trae: Porygon (Porygon2 pide el Up-Grade y Porygon-Z el Dubious Disc), Exeggcute (Exeggutor pide la Leaf Stone, la misma de Leafeon), Scraggy (Scrafty en Nv 20) y Smeargle, que no evoluciona: su cola-pincel copia el movimiento del enemigo más cercano (el de un jefe, más fuerte) y lo usa 3 veces antes de pintar otro. El Up-Grade y el Dubious Disc están en el estante de Evolución y también caen de los jefes.',
          },
          {
            pt: 'E o segredo dos 100 carimbos do cartão fidelidade é um Ovo do Kecleon com shiny garantido.',
            en: "And the loyalty card's 100-stamp secret is a Kecleon Egg sure to hatch shiny.",
            es: 'Y el secreto de los 100 sellos de la tarjeta de cliente es un Huevo Kecleon con shiny garantizado.',
          },
        ],
      },
      {
        title: { pt: 'Chefes da noite e Caça aos Fantasmas', en: 'Night bosses and the Ghost Hunt', es: 'Jefes de la noche y Cacería de Fantasmas' },
        notes: [
          {
            pt: 'Nas partidas assombradas, o Onix (2:30) e o Snorlax (5:00) dão lugar a chefes da noite, sorteados a cada partida, cada um com seus próprios golpes: Mimikyu (a Disguise aguenta o primeiro golpe forte), Banette, Sableye, Drifblim, Mismagius e Houndoom às 2:30; Gengar (some e reaparece em cima de você), Chandelure (paredes de fogo), Gourgeist, Trevenant (raízes que te puxam), Honchkrow (chama os Murkrow) e Dusknoir às 5:00. Eles batem como o chefe que substituem. Os lendários continuam onde estavam.',
            en: 'In haunted runs, Onix (2:30) and Snorlax (5:00) give way to night bosses, drawn each run, each with its own moves: Mimikyu (its Disguise takes the first big hit), Banette, Sableye, Drifblim, Mismagius and Houndoom at 2:30; Gengar (it fades and comes back on top of you), Chandelure (walls of fire), Gourgeist, Trevenant (roots that drag you in), Honchkrow (it calls its Murkrow) and Dusknoir at 5:00. They hit as hard as the boss they stand in for. The legendaries keep their slots.',
            es: 'En las partidas embrujadas, Onix (2:30) y Snorlax (5:00) dejan su lugar a jefes de la noche, sorteados en cada partida, cada uno con sus propios golpes: Mimikyu (su Disguise aguanta el primer golpe fuerte), Banette, Sableye, Drifblim, Mismagius y Houndoom a las 2:30; Gengar (se desvanece y reaparece encima de ti), Chandelure (muros de fuego), Gourgeist, Trevenant (raíces que te arrastran), Honchkrow (llama a sus Murkrow) y Dusknoir a las 5:00. Pegan como el jefe que reemplazan. Los legendarios siguen en su lugar.',
          },
          {
            pt: 'Caça aos Fantasmas: a tela da Noite das Bruxas mostra os 12 como sombras até você vencê-los. A primeira vitória sobre cada um rende 25 doces no pote, e vencer todos dá o título Exorcista e a moldura Espectral no Presente.',
            en: 'Ghost Hunt: the Halloween Night screen shows all 12 as shadows until you beat them. The first win over each one puts 25 candies in the jar, and beating them all brings the Exorcist title and the Spectral frame to your Gift box.',
            es: 'Cacería de Fantasmas: la pantalla de la Noche de Brujas muestra a los 12 como sombras hasta que los vences. La primera victoria sobre cada uno pone 25 dulces en el frasco, y vencerlos a todos trae el título Exorcista y el marco Espectral a tu Regalo.',
          },
        ],
      },
      {
        title: { pt: 'Ranking', en: 'Ranking', es: 'Ranking' },
        notes: [
          {
            pt: 'Com o jogo aberto desde antes de uma atualização, as partidas eram recusadas pelo ranking sem explicação. Agora o jogo carrega a versão nova antes da próxima partida, e uma partida que atravessou uma atualização diz o motivo de ter ficado fora.',
            en: 'With the game left open from before an update, runs were turned away from the ranking with no reason given. Now the game loads the new version before your next run, and a run that spanned an update tells you why it stayed off.',
            es: 'Con el juego abierto desde antes de una actualización, las partidas quedaban fuera del ranking sin explicación. Ahora el juego carga la versión nueva antes de tu próxima partida, y una partida que atravesó una actualización te dice por qué quedó fuera.',
          },
        ],
      },
      {
        title: { pt: 'Evoluções que pedem item', en: 'Evolutions that need an item', es: 'Evoluciones que piden un objeto' },
        notes: [
          {
            pt: 'Como nos jogos oficiais, os caminhos que pedem um item agora só abrem com ele: Gallade e Froslass (Dawn Stone), Politoed (King\'s Rock), Scizor (Metal Coat), Kleavor (Black Augurite), Armarouge e Ceruledge (as armaduras), e Espeon, Umbreon, Leafeon, Glaceon e Sylveon (as pedras). Gardevoir, Glalie e Poliwrath continuam livres: sem o item, a evolução vai direto para eles. Do Ovo do Kecleon, Porygon2 (Up-Grade), Porygon-Z (Dubious Disc) e Exeggutor (Leaf Stone) também pedem o seu.',
            en: "As in the official games, the paths that need an item now only open with it: Gallade and Froslass (Dawn Stone), Politoed (King's Rock), Scizor (Metal Coat), Kleavor (Black Augurite), Armarouge and Ceruledge (the armors), and Espeon, Umbreon, Leafeon, Glaceon and Sylveon (the stones). Gardevoir, Glalie and Poliwrath stay free: without the item, the evolution goes straight to them. From the Kecleon Egg, Porygon2 (Up-Grade), Porygon-Z (Dubious Disc) and Exeggutor (Leaf Stone) need theirs too.",
            es: 'Como en los juegos oficiales, los caminos que piden un objeto ahora solo se abren con él: Gallade y Froslass (Dawn Stone), Politoed (King\'s Rock), Scizor (Metal Coat), Kleavor (Black Augurite), Armarouge y Ceruledge (las armaduras), y Espeon, Umbreon, Leafeon, Glaceon y Sylveon (las piedras). Gardevoir, Glalie y Poliwrath siguen libres: sin el objeto, la evolución va directo a ellos. Del Huevo Kecleon, Porygon2 (Up-Grade), Porygon-Z (Dubious Disc) y Exeggutor (Leaf Stone) también piden el suyo.',
          },
          {
            pt: 'O item vale se você comprou na Loja do Kecleon (para sempre) ou achou na partida: enquanto o seu Pokémon tem um caminho fechado pela frente, cada chefe derrotado tem 30% de chance de derrubar um dos itens que faltam, que vale até o fim da partida.',
            en: "The item counts if you bought it at the Kecleon Shop (for good) or found it in the run: while your Pokémon has a closed path ahead, each boss you beat has a 30% chance to drop one of the missing items, which lasts until the run ends.",
            es: 'El objeto vale si lo compraste en la Tienda de Kecleon (para siempre) o lo encontraste en la partida: mientras tu Pokémon tenga un camino cerrado por delante, cada jefe derrotado tiene un 30% de probabilidad de soltar uno de los objetos que faltan, que vale hasta el final de la partida.',
          },
          {
            pt: 'Sem itens, o Eevee evolui em Vaporeon, Jolteon ou Flareon, sorteado (o clima e o lugar puxam um deles), sem escolha; com itens, você escolhe entre o sorteado e cada caminho que os seus itens abrem (a Water, a Thunder e a Fire Stone também colocam o seu na escolha). Scyther e Charcadet sem item não evoluem, mas ficam 15% mais fortes em tudo, como com a Everstone, até um item aparecer: aí evoluem na hora.',
            en: 'Without items, Eevee evolves into Vaporeon, Jolteon or Flareon, drawn at random (the weather and the place pull one in), with no choice; with items, you choose between the drawn one and every path your items open (the Water, Thunder and Fire Stones put theirs in the choice too). Scyther and Charcadet without an item don\'t evolve, but get 15% stronger in everything, as with the Everstone, until an item turns up: then they evolve on the spot.',
            es: 'Sin objetos, Eevee evoluciona en Vaporeon, Jolteon o Flareon, al azar (el clima y el lugar atraen a uno), sin elegir; con objetos, eliges entre el sorteado y cada camino que tus objetos abren (la Water, la Thunder y la Fire Stone también ponen el suyo en la elección). Scyther y Charcadet sin objeto no evolucionan, pero son un 15% más fuertes en todo, como con la Everstone, hasta que aparece un objeto: entonces evolucionan en el acto.',
          },
        ],
      },
      {
        title: { pt: 'Loja do Kecleon', en: 'Kecleon Shop', es: 'Tienda Kecleon' },
        notes: [
          {
            pt: 'A loja agora é um lugar: a praça do Kecleon fica a leste da casa do seu parceiro, no prado do lobby. Aperte Loja (L) e a câmera vai até lá com o parceiro pulando junto, ou vá andando e fale com o Kecleon (E, ou toque nele). Uma plaquinha na borda da tela mostra o caminho.',
            en: 'The shop is a place now: the Kecleon plaza stands east of your partner\'s home, in the lobby\'s meadow. Press Shop (L) and the camera heads there with your partner hopping along, or walk over and talk to Kecleon (E, or tap it). A little sign at the edge of the screen points the way.',
            es: 'La tienda ahora es un lugar: la plaza de Kecleon está al este de la casa de tu compañero, en la pradera del lobby. Pulsa Tienda (L) y la cámara va hasta allá con tu compañero saltando a su lado, o ve caminando y habla con Kecleon (E, o tócalo). Un letrerito en el borde de la pantalla muestra el camino.',
          },
          {
            pt: 'A Vitrine do dia substitui o Balcão: é igual para todo mundo e vira à meia-noite de Brasília. Todo dia tem um brinde grátis, uma oferta com 30% off e cards sorteados entre os consumíveis, o ovo do dia e um estilo. Nenhum item fica mais de 7 dias sem voltar, e a partir da Tenda dá para colocar um item na lista de desejos: o Kecleon avisa em que dia ele volta.',
            en: "Today's Showcase replaces the Counter: it's the same for everyone and turns over at midnight Brasília time. Every day brings a free gift, a deal at 30% off and cards drawn from the consumables, the day's egg and a style. No item stays away for more than 7 days, and from the Tent on you can pin one on your wishlist: Kecleon tells you the day it's back.",
            es: 'La Vitrina del día reemplaza al Mostrador: es igual para todos y cambia a medianoche de Brasilia. Cada día trae un regalo gratis, una oferta con 30% de descuento y cartas sorteadas entre los consumibles, el huevo del día y un estilo. Ningún objeto tarda más de 7 días en volver, y desde la Tienda de campaña puedes poner uno en tu lista de deseos: Kecleon te avisa qué día vuelve.',
          },
          {
            pt: 'A Mochila tem 8 consumíveis: Lure, Incense, Rare Candy (começa no Nv 3), Lucky Egg (+25% de EXP), Luck Incense (+50% de ₽), Honey (o surto aparece em dobro), X Attack (+10% de dano) e Max Revive (levanta uma vez com metade do HP). Leve até 2 diferentes por partida, mais com a loja maior. O ranking mostra os itens que cada partida usou, e o Desafio do dia continua sem nenhum.',
            en: 'The Bag holds 8 consumables: Lure, Incense, Rare Candy (start at Lv 3), Lucky Egg (+25% EXP), Luck Incense (+50% ₽), Honey (the outbreak shows up twice as often), X Attack (+10% damage) and Max Revive (get back up once with half your HP). Pack up to 2 different ones per run, more with a bigger shop. The ranking shows the items each run used, and the Daily Challenge still takes none.',
            es: 'La Mochila tiene 8 consumibles: Lure, Incense, Rare Candy (empiezas en Nv 3), Lucky Egg (+25% de EXP), Luck Incense (+50% de ₽), Honey (el brote aparece el doble), X Attack (+10% de daño) y Max Revive (te levanta una vez con la mitad del HP). Lleva hasta 2 distintos por partida, más con la tienda más grande. El ranking muestra los objetos que usó cada partida, y el Desafío del día sigue sin ninguno.',
          },
          {
            pt: 'Expansão: invista ₽ e a loja cresce na sua praça, de Carrinho a Tenda, Loja, Kecleon Mart e Loja de Departamento (₽ 30 mil, 100 mil, 300 mil e 800 mil). Cada nível troca o prédio, aumenta a Vitrine e a Mochila e enfeita a praça; na Tenda chega o irmão roxo do Kecleon. O Treino (as vitaminas, com reembolso) e o Estilo continuam como estavam.',
            en: 'Expansion: invest ₽ and the shop grows on your plaza, from Cart to Tent, Shop, Kecleon Mart and Department Store (₽30k, 100k, 300k and 800k). Each level swaps the building, widens the Showcase and the Bag and decorates the plaza; the Tent brings Kecleon\'s purple brother. Training (the vitamins, refundable) and Style stay as they were.',
            es: 'Expansión: invierte ₽ y la tienda crece en tu plaza, de Carrito a Tienda de campaña, Tienda, Kecleon Mart y Gran Almacén (₽ 30 mil, 100 mil, 300 mil y 800 mil). Cada nivel cambia el edificio, amplía la Vitrina y la Mochila y decora la plaza; con la Tienda de campaña llega el hermano morado de Kecleon. El Entreno (las vitaminas, con reembolso) y el Estilo siguen como estaban.',
          },
          {
            pt: 'TMs do irmão roxo (a partir da Tenda): compradas uma vez, ficam no seu estojo para sempre. Antes da partida você arma 1 (2 a partir do Kecleon Mart), e a primeira TM que cair de um chefe, ou a primeira aula do Tutor de Golpes, é ela (com duas armadas, a segunda vem logo depois). As TMs que você já aprendeu numa partida ficam sempre na prateleira; as outras rodam, 3 por dia, e voltam em até 7 dias.',
            en: "The purple brother's TMs (from the Tent): buy one once and it stays in your case for good. Before a run you arm 1 (2 from the Kecleon Mart), and the first TM a boss drops, or the Move Tutor's first lesson, is that one (with two armed, the second comes right after). TMs you've learned in a run are always on the shelf; the others rotate, 3 a day, back within 7 days.",
            es: 'MTs del hermano morado (desde la Tienda de campaña): las compras una vez y quedan en tu estuche para siempre. Antes de la partida preparas 1 (2 desde el Kecleon Mart), y la primera MT que suelte un jefe, o la primera clase del Tutor de Movimientos, es esa (con dos preparadas, la segunda viene justo después). Las MTs que ya aprendiste en una partida siempre están en el estante; las demás rotan, 3 por día, y vuelven en 7 días como mucho.',
          },
          {
            pt: '10 TMs novas, só na loja: Pay Day (moedas que soltam ₽ ao acertar), Thief (rouba o item que Alfas e chefes seguram), Protect (uma bolha onde nenhum golpe passa), Hyper Beam (um raio enorme com recarga), Rain Dance e Sunny Day (chamam chuva ou sol por 40s por cima do clima da partida, com gotas e raios caindo nos inimigos), Swords Dance (+8% de dano que acumula), Drain Punch (um soco que cura), Thunder Wave (um cone que paralisa) e Fly (você levanta voo, intocável, e cai com tudo). Todas com garfos no Nv 4 e 7.',
            en: '10 new TMs, only at the shop: Pay Day (coins that knock ₽ loose), Thief (steals the item Alphas and bosses hold), Protect (a bubble no hit gets through), Hyper Beam (a huge beam with a recharge), Rain Dance and Sunny Day (call rain or sun for 40s over the run\'s weather, with drops and beams falling on the foes), Swords Dance (+8% damage that stacks), Drain Punch (a punch that heals), Thunder Wave (a cone that paralyzes) and Fly (take off out of reach and come down hard). All with forks at Lv 4 and 7.',
            es: '10 MTs nuevas, solo en la tienda: Pay Day (monedas que sueltan ₽ al golpear), Thief (roba el objeto que llevan Alfas y jefes), Protect (una burbuja que ningún golpe atraviesa), Hyper Beam (un rayo enorme con recarga), Rain Dance y Sunny Day (llaman lluvia o sol por 40s por encima del clima de la partida, con gotas y rayos cayendo sobre los enemigos), Swords Dance (+8% de daño que se acumula), Drain Punch (un puñetazo que cura), Thunder Wave (un cono que paraliza) y Fly (alzas el vuelo, intocable, y caes con todo). Todas con bifurcaciones en Nv 4 y 7.',
          },
          {
            pt: 'Na Loja (Nv 3): itens de evolução, comprados uma vez e seus pra sempre, que abrem os caminhos que pedem um item (a Ice Stone o Glaceon, a Metal Coat o Scizor…); a Everstone na Mochila, para uma partida sem evolução com +15% em tudo; e as Tampinhas no Treino, +3% em tudo por nível (até 3) para um Pokémon. O Desafio do dia continua sem nada disso.',
            en: 'At the Shop (Lv 3): evolution items, bought once and yours for good, which open the paths that need an item (the Ice Stone Glaceon, the Metal Coat Scizor…); the Everstone in the Bag, for a run without evolving at +15% to everything; and Bottle Caps in Training, +3% to everything per level (up to 3) for one Pokémon. The Daily Challenge still takes none of them.',
            es: 'En la Tienda (Nv 3): objetos evolutivos, comprados una vez y tuyos para siempre, que abren los caminos que piden un objeto (la Ice Stone a Glaceon, el Metal Coat a Scizor…); la Everstone en la Mochila, para una partida sin evolucionar con +15% en todo; y las Chapas en el Entreno, +3% en todo por nivel (hasta 3) para un Pokémon. El Desafío del día sigue sin nada de esto.',
          },
          {
            pt: 'Caravana do Meowth: de sexta a domingo, a partir do Kecleon Mart, o Meowth estaciona a carroça na praça. Ele traz um ovo ultra, a Tampinha Dourada (um Pokémon seu direto às 3 Tampinhas), a moldura Meowth e duas TMs exclusivas, uma de cada por fim de semana. Com 7 carimbos no cartão fidelidade, ele aceita pechinchar: 20% em tudo até domingo.',
            en: "Meowth's caravan: Friday to Sunday, from the Kecleon Mart on, Meowth parks his wagon on the plaza. He brings an ultra egg, the Gold Bottle Cap (one of your Pokémon straight to 3 Bottle Caps), the Meowth frame and two exclusive TMs, one of each per weekend. With 7 stamps on your loyalty card he takes haggling: 20% off everything until Sunday.",
            es: 'Caravana de Meowth: de viernes a domingo, desde el Kecleon Mart, Meowth estaciona su carreta en la plaza. Trae un huevo ultra, la Chapa Dorada (uno de tus Pokémon directo a 3 Chapas), el marco Meowth y dos MTs exclusivas, una de cada por fin de semana. Con 7 sellos en tu tarjeta de cliente acepta regatear: 20% en todo hasta el domingo.',
          },
          {
            pt: 'Cartão fidelidade: um carimbo por dia em que você passa na loja, sem precisar comprar, e dia perdido não zera nada. Com 7 vem um ovo raro, com 14 a moldura Freguês, com 30 o título Freguês VIP, com 60 uma estátua dourada do Kecleon na sua praça e com 100 um Ovo do Kecleon com shiny garantido.',
            en: "Loyalty card: one stamp per day you come by the shop, no purchase needed, and a missed day never resets it. 7 bring a rare egg, 14 the Regular frame, 30 the VIP Customer title, 60 a golden Kecleon statue on your plaza and 100 a Kecleon Egg sure to hatch shiny.",
            es: 'Tarjeta de cliente: un sello por día que pasas por la tienda, sin comprar nada, y un día perdido no borra nada. Con 7 llega un huevo raro, con 14 el marco Cliente frecuente, con 30 el título Cliente VIP, con 60 una estatua dorada de Kecleon en tu plaza y con 100 un Huevo Kecleon con shiny garantizado.',
          },
          {
            pt: 'Loja de Departamento (Nv 5): o título Magnata, a moldura Kecleon Dourado e a estátua dourada do Kecleon na praça. E nas datas especiais aparece uma barraca na praça: na Noite das Bruxas é a do Duskull, perto do pote de doces.',
            en: 'Department Store (Lv 5): the Tycoon title, the Golden Kecleon frame and the golden Kecleon statue on the plaza. And on special dates a stall shows up on the plaza: on Halloween Night it is Duskull\'s, by the candy jar.',
            es: 'Gran Almacén (Nv 5): el título Magnate, el marco Kecleon Dorado y la estatua dorada de Kecleon en la plaza. Y en fechas especiales aparece un puesto en la plaza: en la Noche de Brujas es el de Duskull, junto al frasco de dulces.',
          },
          {
            pt: 'O Kecleon fala com você: dá boas-vindas a quem chega pela primeira vez, comemora uma vitória contra o Mewtwo, lembra dos fregueses de todo dia, comenta o seu parceiro e agradece cada compra. E de vez em quando o balcão parece vazio...',
            en: 'Kecleon talks to you: it welcomes first-timers, cheers a win against Mewtwo, remembers its daily regulars, has a word about your partner and thanks you for every purchase. And every now and then the counter looks empty...',
            es: 'Kecleon habla contigo: da la bienvenida a quien llega por primera vez, celebra una victoria contra Mewtwo, recuerda a sus clientes de todos los días, comenta sobre tu compañero y agradece cada compra. Y de vez en cuando el mostrador parece vacío...',
          },
        ],
      },
      {
        title: { pt: 'Pesquisa de dificuldade', en: 'Difficulty survey', es: 'Encuesta de dificultad' },
        notes: [
          {
            pt: 'O lobby pergunta o que você está achando das dificuldades Normal, Difícil e Pesadelo. Leva dez segundos e ajuda a ajustar o jogo. Se fechar sem responder, a prancheta com "!" no topo fica lá para quando você quiser.',
            en: 'The lobby asks how Normal, Hard and Nightmare feel to you. It takes ten seconds and helps tune the game. Close it without answering and the clipboard with a "!" up top waits for whenever you want.',
            es: 'El lobby pregunta qué te parecen las dificultades Normal, Difícil y Pesadilla. Toma diez segundos y ayuda a ajustar el juego. Si la cierras sin responder, la tablilla con "!" arriba se queda ahí para cuando quieras.',
          },
        ],
      },
      {
        title: { pt: 'Mural de ideias em colunas', en: 'Ideas board in columns', es: 'Muro de ideas en columnas' },
        notes: [
          {
            pt: 'O mural de ideias virou um quadro com quatro colunas: Backlog, A fazer, Cozinhando e Pronto. Dá para ver o que vem por aí e o que já está sendo feito, e votar em tudo que ainda não saiu.',
            en: 'The ideas board is now a board with four columns: Backlog, To do, Cooking and Done. See what\'s coming and what\'s being made right now, and vote on anything that hasn\'t shipped yet.',
            es: 'El muro de ideas ahora es un tablero con cuatro columnas: Backlog, Por hacer, Cocinando y Listo. Puedes ver lo que viene y lo que ya se está haciendo, y votar todo lo que todavía no salió.',
          },
          {
            pt: 'Cada ideia nova passa pela equipe antes de entrar no Backlog. Enquanto isso, só você a vê, marcada como Em análise.',
            en: 'Every new idea goes past the team before it lands in the Backlog. Meanwhile only you see it, marked In review.',
            es: 'Cada idea nueva pasa por el equipo antes de entrar al Backlog. Mientras tanto, solo tú la ves, marcada como En revisión.',
          },
        ],
      },
      {
        title: { pt: 'Partidas inteiras no celular', en: 'Whole runs on your phone', es: 'Partidas enteras en el celular' },
        notes: [
          {
            pt: 'O jogo não fecha mais sozinho no meio da partida em celulares. A memória que ele usa agora fica estável do começo ao fim: carrega só os Pokémon da fase atual e da próxima, solta os que já passaram e só baixa um shiny quando ele aparece.',
            en: 'The game no longer closes by itself mid-run on phones. The memory it uses now stays flat from start to finish: it loads only the Pokémon of the current and next stage, lets go of the ones already behind you and only downloads a shiny when one shows up.',
            es: 'El juego ya no se cierra solo en medio de la partida en celulares. La memoria que usa ahora se mantiene estable de principio a fin: carga solo los Pokémon de la fase actual y la siguiente, suelta los que ya pasaron y solo descarga un shiny cuando aparece.',
          },
        ],
      },
      {
        title: { pt: 'Mais leve no celular', en: 'Lighter on phones', es: 'Más liviano en el celular' },
        notes: [
          {
            pt: 'O jogo agora gasta bem menos memória numa partida longa (a do Dialga, antes de abrir a fenda, chegava a encher a memória do celular em segundos) e desenha menos coisas fora da tela, como o arco-íris do Water Pledge. Em celulares que engasgam, ele passa sozinho a desenhar menos partículas, sombras, números de dano e golpes lendários mais leves até a partida voltar a fluir.',
            en: 'The game now uses far less memory over a long run (Dialga\'s, before its rift opens, could fill a phone\'s memory in seconds) and draws less off screen, like Water Pledge\'s rainbow. On phones that stutter, it switches on its own to fewer particles, shadows and damage numbers and lighter legendary moves until the run flows again.',
            es: 'El juego ahora usa mucha menos memoria en una partida larga (la de Dialga, antes de abrir su grieta, podía llenar la memoria del celular en segundos) y dibuja menos fuera de la pantalla, como el arcoíris de Water Pledge. En celulares que se traban, pasa solo a dibujar menos partículas, sombras y números de daño y movimientos legendarios más livianos hasta que la partida vuelve a fluir.',
          },
        ],
      },
      {
        title: { pt: 'Correções', en: 'Fixes', es: 'Correcciones' },
        notes: [
          {
            pt: 'Loja do Kecleon no celular: a lista e as abas agora rolam com o dedo (dava para ver só a primeira fileira, sem chegar às Melhorias), o painel cresce em telas baixas para mostrar mais itens, e o disco das TMs não cobre mais o nome.',
            en: 'Kecleon Shop on phones: the list and the tabs now scroll with your finger (only the first row showed, with no way down to the upgrades), the panel grows on short screens to show more items, and the TM discs no longer cover their names.',
            es: 'Tienda Kecleon en el celular: la lista y las pestañas ahora se desplazan con el dedo (solo se veía la primera fila, sin llegar a las mejoras), el panel crece en pantallas bajas para mostrar más objetos, y el disco de las MTs ya no tapa su nombre.',
          },
          {
            pt: 'Entrar em tela cheia (F11) ou trocar de aba no meio do movimento não deixa mais o Pokémon andando sozinho numa direção.',
            en: 'Going fullscreen (F11) or switching tabs mid-move no longer leaves your Pokémon walking on its own in one direction.',
            es: 'Entrar en pantalla completa (F11) o cambiar de pestaña en pleno movimiento ya no deja a tu Pokémon caminando solo en una dirección.',
          },
          {
            pt: 'Achar um ovo na partida com a incubadora cheia agora avisa na hora que ele vai virar ₽, com o valor, em vez de dizer que foi para a incubadora. Ovos de missões e medalhas que não cabem também dizem quanto viraram. Ovos de Presente Misterioso continuam esperando na caixa até abrir um espaço.',
            en: 'Finding an egg in a run with a full incubator now tells you right away that it will become ₽, and how much, instead of saying it went to the incubator. Mission and medal eggs that don’t fit say what they became too. Mystery Gift eggs still wait in the box until a slot frees up.',
            es: 'Encontrar un huevo en la partida con la incubadora llena ahora avisa al momento que se convertirá en ₽, con el monto, en vez de decir que fue a la incubadora. Los huevos de misiones y medallas que no caben también dicen en cuánto se convirtieron. Los huevos de Regalo Misterioso siguen esperando en la caja hasta que se libere un espacio.',
          },
          {
            pt: 'Desistir na pausa, ou Trocar Pokémon no fim da partida, com Espaço, Enter ou o botão A do controle começava outra partida com o mesmo Pokémon em vez de abrir a seleção de parceiro. Agora abre a seleção, como com o mouse ou o toque.',
            en: 'Give up on the pause menu, or Change Pokémon at the end of a run, picked with Space, Enter or the pad’s A button started another run with the same Pokémon instead of opening the partner select. It opens the select now, as with the mouse or touch.',
            es: 'Rendirse en la pausa, o Cambiar Pokémon al final de la partida, con Espacio, Enter o el botón A del control empezaba otra partida con el mismo Pokémon en vez de abrir la selección de compañero. Ahora abre la selección, como con el mouse o el toque.',
          },
          {
            pt: 'O retrato do seu Pokémon no avatar de Treinador, no Cartão de Treinador e nas carinhas do Hall da Fama ficava preso no canto de cima, à esquerda, cortando metade do rosto. Agora fica centralizado no círculo.',
            en: 'Your Pokémon’s portrait on the Trainer avatar, the Trainer Card and the Hall of Fame faces hung from the top-left corner, cutting off half the face. It’s centered in the circle now.',
            es: 'El retrato de tu Pokémon en el avatar de Entrenador, la Tarjeta de Entrenador y las caritas del Salón de la Fama quedaba pegado a la esquina superior izquierda, cortando medio rostro. Ahora queda centrado en el círculo.',
          },
          {
            pt: 'Com conta, voltar ao jogo (outra aba, outro app, o app instalado reaberto) sincroniza sozinho, e o lobby mostra na hora os ₽, as missões e o Desafio do dia feitos no outro aparelho, sem apertar sincronizar nem recarregar. A tentativa oficial do Desafio do dia também passa entre os aparelhos: feita no notebook, o celular já mostra treino.',
            en: 'With an account, coming back to the game (another tab, another app, the installed app reopened) syncs on its own, and the lobby shows right away the ₽, missions and Daily Challenge done on your other device, without pressing sync or reloading. The Daily Challenge’s official attempt carries across devices too: made on the laptop, the phone already shows practice.',
            es: 'Con cuenta, volver al juego (otra pestaña, otra app, la app instalada reabierta) sincroniza solo, y el lobby muestra al momento los ₽, las misiones y el Desafío del día hechos en el otro dispositivo, sin tocar sincronizar ni recargar. El intento oficial del Desafío del día también pasa entre dispositivos: hecho en la laptop, el celular ya muestra práctica.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-20',
    title: { pt: 'Lendários jogáveis e um mapa para explorar', en: 'Playable legendaries and a map to explore', es: 'Legendarios jugables y un mapa para explorar' },
    highlights: [
      { pt: 'Modo Lendário: capture os 23 lendários vencendo-os como chefes e jogue com eles, com ranking próprio.', en: 'Legend Mode: catch all 23 legendaries by beating them as bosses, then play as them, with their own ranking.', es: 'Modo Legendario: captura a los 23 legendarios venciéndolos como jefes y juega con ellos, con su propio ranking.' },
      { pt: 'Fendas épicas: o céu avisa, você atravessa o domínio do lendário, vence uma batalha em 3 fases e joga a Poké Ball.', en: 'Epic rifts: the sky warns you, you cross the legendary’s domain, win a 3-phase battle and throw the Poké Ball.', es: 'Grietas épicas: el cielo avisa, cruzas el dominio del legendario, ganas una batalla en 3 fases y lanzas la Poké Ball.' },
      { pt: 'Os lendários do mapa, de Articuno a Arceus, agora lutam em 3 fases, com entrada, tema próprio e um golpe supremo.', en: 'The legendaries on the map, from Articuno to Arceus, now fight in 3 phases, with an entrance, their own theme and an ultimate.', es: 'Los legendarios del mapa, de Articuno a Arceus, ahora pelean en 3 fases, con entrada, tema propio y un golpe supremo.' },
      { pt: 'Pontos de interesse e tesouros pelo mapa, e lugares para entrar: uma Mystery Dungeon no escuro, um cemitério com Spiritomb e o céu.', en: 'Landmarks and treasures all over the map, and places to step into: a Mystery Dungeon in the dark, a graveyard with Spiritomb and the sky.', es: 'Puntos de interés y tesoros por el mapa, y lugares para entrar: un Mundo Misterioso a oscuras, un cementerio con Spiritomb y el cielo.' },
      { pt: 'Viu uma partida impossível no ranking? Toque na bandeira ao lado dela para denunciar.', en: 'Saw an impossible run on the ranking? Tap the flag next to it to report it.', es: '¿Viste una partida imposible en el ranking? Toca la bandera a su lado para denunciarla.' },
    ],
    changes: [
      {
        title: { pt: 'Modo Lendário', en: 'Legend Mode', es: 'Modo Legendario' },
        notes: [
          {
            pt: 'A ideia mais votada do mural de ideias, de @clementwong212: os lendários agora são jogáveis, num modo só deles. São 23: Articuno, Zapdos, Moltres, Raikou, Entei, Suicune, Regirock, Regice, Registeel, Mew, Celebi, Jirachi, Mewtwo, Lugia, Ho-Oh, Kyogre, Groudon, Rayquaza, Dialga, Latias, Latios, Deoxys e Arceus.',
            en: 'The most voted idea on the ideas board, from @clementwong212: legendaries are now playable, in a mode of their own. All 23 of them: Articuno, Zapdos, Moltres, Raikou, Entei, Suicune, Regirock, Regice, Registeel, Mew, Celebi, Jirachi, Mewtwo, Lugia, Ho-Oh, Kyogre, Groudon, Rayquaza, Dialga, Latias, Latios, Deoxys and Arceus.',
            es: 'La idea más votada del muro de ideas, de @clementwong212: los legendarios ahora son jugables, en un modo propio. Son 23: Articuno, Zapdos, Moltres, Raikou, Entei, Suicune, Regirock, Regice, Registeel, Mew, Celebi, Jirachi, Mewtwo, Lugia, Ho-Oh, Kyogre, Groudon, Rayquaza, Dialga, Latias, Latios, Deoxys y Arceus.',
          },
          {
            pt: 'Para capturar um lendário, vença-o como chefe, em qualquer modo: 3 vezes para os das fendas e dos trios, 5 para o Mewtwo e 1 para Mew, Celebi e Jirachi. A cada vitória ele escapa da Poké Ball e o jogo conta (Kyogre escapou… 2/3); na última, ele é seu e aparece na nova aba Lendários da seleção de parceiro. Arceus é o último troféu: só se deixa capturar no modo sem fim, depois dos outros 22.',
            en: 'To catch a legendary, beat it as a boss, in any mode: 3 times for the rift and trio legendaries, 5 for Mewtwo and once for Mew, Celebi and Jirachi. Every win before that it breaks free from the Poké Ball and the game keeps count (Kyogre broke free… 2/3); on the last one it’s yours and shows up in the new Legendaries tab of the partner select. Arceus is the final trophy: it can only be caught in endless mode, after the other 22.',
            es: 'Para capturar un legendario, véncelo como jefe, en cualquier modo: 3 veces los de las grietas y los tríos, 5 a Mewtwo y 1 a Mew, Celebi y Jirachi. En cada victoria se escapa de la Poké Ball y el juego lleva la cuenta (Kyogre se escapó… 2/3); en la última es tuyo y aparece en la nueva pestaña Legendarios de la selección de compañero. Arceus es el último trofeo: solo se deja capturar en el modo infinito, después de los otros 22.',
          },
          {
            pt: 'Lendários não evoluem: eles despertam no Nv 12 e no Nv 28, com Habilidade, mais força e uma carga de Esquecer. No segundo despertar, Kyogre e Groudon viram Primal e Rayquaza vira Mega; Latias, Latios e Mewtwo (Y) Mega Evoluem com o botão Mega, e o especial do Deoxys troca de Forma. Cada um começa com o seu golpe lendário e uma Habilidade inata sempre ativa: Drizzle traz a chuva, Drought o sol, Air Lock deixa o Rayquaza imune ao clima, Levitate faz os Latis flutuarem sobre a lava.',
            en: 'Legendaries don’t evolve: they awaken at Lv 12 and Lv 28, with an Ability, more power and a Forget charge. On the second awakening, Kyogre and Groudon turn Primal and Rayquaza turns Mega; Latias, Latios and Mewtwo (Y) Mega Evolve with the Mega button, and Deoxys’s special swaps its Forme. Each one opens with its legendary move and an innate Ability that’s always on: Drizzle brings the rain, Drought the sun, Air Lock makes Rayquaza immune to the weather, Levitate floats the Latis over lava.',
            es: 'Los legendarios no evolucionan: despiertan en el Nv 12 y en el Nv 28, con Habilidad, más fuerza y una carga de Olvidar. En el segundo despertar, Kyogre y Groudon se vuelven Primigenios y Rayquaza, Mega; Latias, Latios y Mewtwo (Y) megaevolucionan con el botón Mega, y el especial de Deoxys cambia su Forma. Cada uno empieza con su movimiento legendario y una Habilidad innata siempre activa: Drizzle trae la lluvia, Drought el sol, Air Lock vuelve a Rayquaza inmune al clima y Levitate hace flotar a los Latis sobre la lava.',
          },
          {
            pt: 'A partida dura o mesmo tempo, as três dificuldades continuam valendo e a horda vem mais forte (Pressão). O modo tem um ranking só dele, o Lendário, separado por dificuldade: no ranking, troque entre Padrão e Lendário. E ninguém enfrenta a si mesmo: um Mewtwo encara o Mewtwo Clone no final.',
            en: 'A run lasts as long as ever, all three difficulties still apply and the horde comes in stronger (Pressure). The mode has a ranking of its own, Legendary, split by difficulty: on the rankings, switch between Standard and Legendary. And no one faces themselves: a Mewtwo takes on the Mewtwo Clone at the end.',
            es: 'La partida dura lo mismo, las tres dificultades siguen valiendo y la horda viene más fuerte (Presión). El modo tiene un ranking propio, el Legendario, separado por dificultad: en el ranking, cambia entre Estándar y Legendario. Y nadie se enfrenta a sí mismo: un Mewtwo se mide con el Mewtwo Clon al final.',
          },
          {
            pt: '11 golpes lendários novos, um para cada membro dos trios, Mewtwo e Arceus: Snowscape, Electric Terrain, Overheat, Thunderclap, Burning Bulwark, Aqua Ring, Rock Wrecker, Glaciate, Metal Burst, Telekinesis e Judgment, que muda de tipo com o bioma.',
            en: '11 new legendary moves, one for each trio member, Mewtwo and Arceus: Snowscape, Electric Terrain, Overheat, Thunderclap, Burning Bulwark, Aqua Ring, Rock Wrecker, Glaciate, Metal Burst, Telekinesis and Judgment, which changes type with the biome.',
            es: '11 movimientos legendarios nuevos, uno para cada miembro de los tríos, Mewtwo y Arceus: Snowscape, Electric Terrain, Overheat, Thunderclap, Burning Bulwark, Aqua Ring, Rock Wrecker, Glaciate, Metal Burst, Telekinesis y Judgment, que cambia de tipo con el bioma.',
          },
        ],
      },
      {
        title: { pt: 'Fendas épicas', en: 'Epic rifts', es: 'Grietas épicas' },
        notes: [
          {
            pt: 'Agora são 2 fendas por partida, por volta de 4:00 e de 10:20, e o relógio da partida para lá dentro. Antes de cada uma, o lendário avisa: o clima dele toma o céu (chuva torrencial, sol abrasador, vendaval, tempestade, arco-íris, chuva de meteoros, o tempo tropeçando) e um rasgo enorme se abre no ar.',
            en: 'There are now 2 rifts per run, around 4:00 and 10:20, and the run clock stops inside. Before each one, the legendary gives a sign: its weather takes over the sky (pouring rain, harsh sun, a gale, a storm, a rainbow, a meteor shower, time stumbling) and a huge tear opens in the air.',
            es: 'Ahora hay 2 grietas por partida, alrededor de 4:00 y de 10:20, y el reloj de la partida se detiene adentro. Antes de cada una, el legendario avisa: su clima se adueña del cielo (lluvia torrencial, sol abrasador, vendaval, tormenta, arcoíris, lluvia de meteoros, el tiempo que tropieza) y se abre un desgarro enorme en el aire.',
          },
          {
            pt: 'Cada lendário tem o seu domínio, maior que a tela, para atravessar com os Pokémon que o servem e uma ameaça vindo atrás: a maré na Caverna do Fundo do Mar (Kyogre), a lava na Caverna de Magma (Groudon), os andares desabando no Pilar Celeste (Rayquaza), os redemoinhos das Ilhas Redemoinho (Lugia), a Torre do Sino em chamas (Ho-Oh), os saltos no tempo do Pilar Lança (Dialga), a névoa de sonho da Ilha do Sul (Latias e Latios, juntos) e o Meteoro à Deriva se desfazendo no vazio (Deoxys).',
            en: 'Each legendary has its own domain, bigger than the screen, to cross past the Pokémon that serve it with a threat coming up behind: the tide in the Seafloor Cavern (Kyogre), lava in the Magma Cavern (Groudon), floors crumbling on the Sky Pillar (Rayquaza), the whirlpools of the Whirl Islands (Lugia), the Bell Tower on fire (Ho-Oh), time skipping on Spear Pillar (Dialga), the dream mist of Southern Island (Latias and Latios, together) and the Drifting Meteoroid coming apart in the void (Deoxys).',
            es: 'Cada legendario tiene su dominio, más grande que la pantalla, que cruzar entre los Pokémon que lo sirven con una amenaza que viene detrás: la marea en la Cueva Fondo Marino (Kyogre), la lava en la Caverna de Magma (Groudon), los pisos que se derrumban en el Pilar Celeste (Rayquaza), los remolinos de las Islas Remolino (Lugia), la Torre Campana en llamas (Ho-Oh), los saltos en el tiempo de la Columna Lanza (Dialga), la neblina de ensueño de la Isla Sur (Latias y Latios, juntos) y el Meteoroide a la Deriva que se deshace en el vacío (Deoxys).',
          },
          {
            pt: 'No fim, o lendário chega com um card de título e o seu próprio tema, e a batalha tem 3 fases: cada uma transforma a arena e termina num golpe supremo, sempre com um lugar seguro marcado. Kyogre inunda a caverna e solta o Origin Pulse, Ho-Oh renasce das cinzas, o Roar of Time do Dialga congela os seus golpes no ar e o Deoxys troca de Forma a cada fase.',
            en: 'At the end the legendary arrives with a title card and its own theme, and the battle has 3 phases: each one transforms the arena and builds to an ultimate, always with a marked safe spot. Kyogre floods the cavern and unleashes Origin Pulse, Ho-Oh rises from its ashes, Dialga’s Roar of Time freezes your attacks in mid-air and Deoxys swaps Formes every phase.',
            es: 'Al final, el legendario llega con una tarjeta de título y su propio tema, y la batalla tiene 3 fases: cada una transforma la arena y termina en un golpe supremo, siempre con un lugar seguro marcado. Kyogre inunda la cueva y suelta el Origin Pulse, Ho-Oh renace de sus cenizas, el Roar of Time de Dialga congela tus ataques en el aire y Deoxys cambia de Forma en cada fase.',
          },
          {
            pt: 'Vencido, ele se ajoelha e a Poké Ball voa: balança três vezes e prende ou estoura, contando para a captura. Desmaiar lá dentro continua sem encerrar a partida: você volta ao mapa com 30% do HP.',
            en: 'Once beaten, it kneels and the Poké Ball flies: it shakes three times and either clicks or bursts open, counting toward the catch. Fainting inside still doesn’t end the run: you land back on the map with 30% HP.',
            es: 'Vencido, se arrodilla y vuela la Poké Ball: se sacude tres veces y lo atrapa o se abre, y cuenta para la captura. Desmayarte adentro sigue sin terminar la partida: vuelves al mapa con 30% del HP.',
          },
        ],
      },
      {
        title: { pt: 'Lendários do mapa em 3 fases', en: 'Map legendaries in 3 phases', es: 'Legendarios del mapa en 3 fases' },
        notes: [
          {
            pt: 'O trio da partida, o mítico raro, Mewtwo e Arceus chegam com uma entrada: as aves descem do céu, as feras saltam, os Regis sobem do chão, um card mostra o nome e o epíteto (ZAPDOS · Senhor do Trovão) e cada trio tem o seu tema.',
            en: 'The run’s trio, the rare mythical, Mewtwo and Arceus make an entrance: the birds swoop down from the sky, the beasts leap in, the Regis rise from the ground, a card shows the name and epithet (ZAPDOS · Lord of Thunder) and each trio has its own theme.',
            es: 'El trío de la partida, el mítico raro, Mewtwo y Arceus llegan con una entrada: las aves bajan del cielo, las bestias saltan, los Regis salen del suelo, una tarjeta muestra el nombre y el epíteto (ZAPDOS · Señor del Trueno) y cada trío tiene su tema.',
          },
          {
            pt: 'A luta tem 3 fases, marcadas na barra de HP: a segunda traz um jeito novo de se mover e a terceira, um golpe supremo com o golpe lendário de cada um (Snowscape, Electric Terrain, Psystrike, Judgment…), sempre com um lugar seguro marcado. O Judgment do Arceus muda de tipo com o bioma. Quando ele cai, uma captura rápida acontece ali mesmo, no mapa.',
            en: 'The fight has 3 phases, marked on the HP bar: the second brings a new way to move and the third an ultimate built on each one’s legendary move (Snowscape, Electric Terrain, Psystrike, Judgment…), always with a marked safe spot. Arceus’s Judgment changes type with the biome. When it falls, a quick capture plays right there on the map.',
            es: 'La pelea tiene 3 fases, marcadas en la barra de HP: la segunda trae una forma nueva de moverse y la tercera, un golpe supremo con el movimiento legendario de cada uno (Snowscape, Electric Terrain, Psystrike, Judgment…), siempre con un lugar seguro marcado. El Judgment de Arceus cambia de tipo con el bioma. Cuando cae, una captura rápida sucede ahí mismo, en el mapa.',
          },
        ],
      },
      {
        title: { pt: 'Pontos de interesse no mapa', en: 'Landmarks on the map', es: 'Puntos de interés en el mapa' },
        notes: [
          {
            pt: 'Ideia do @samael no mural de ideias, a mais votada: o mapa agora tem lugares fixos para descobrir, com a cara de cada bioma. Ao chegar perto, uma placa mostra o nome do lugar, como nos jogos.',
            en: 'An idea from @samael on the ideas board, the most voted one: the map now has fixed places to discover, dressed for each biome. As you come close, a sign shows the place’s name, like in the games.',
            es: 'Idea de @samael en el muro de ideas, la más votada: el mapa ahora tiene lugares fijos para descubrir, con el aspecto de cada bioma. Al acercarte, un cartel muestra el nombre del lugar, como en los juegos.',
          },
          {
            pt: 'Casa Abandonada: uma casa de pedra sem telhado, com janelas, lareira e um caixote esquecido lá dentro. Labirinto de Sebes: um baú no coração do labirinto. Ruínas Unown: um altar que acende os glifos e solta Exp. Candy. Acampamento Abandonado: a fogueira ainda acesa e uma mochila com Oran Berries.',
            en: 'Abandoned Cottage: a stone cottage without its roof, with windows, a fireplace and a crate left inside. Hedge Maze: a chest at its heart. Unown Ruins: an altar that lights up the glyphs and spills Exp. Candy. Abandoned Camp: the fire still burning and a backpack with Oran Berries.',
            es: 'Casa Abandonada: una casa de piedra sin techo, con ventanas, chimenea y una caja olvidada adentro. Laberinto de Setos: un cofre en su corazón. Ruinas Unown: un altar que enciende los glifos y suelta Exp. Candy. Campamento Abandonado: la fogata todavía encendida y una mochila con Oran Berries.',
          },
          {
            pt: 'Túnel da Mina: entre por uma boca e saia pela outra, do outro lado da montanha. A horda perde o seu rastro enquanto você está lá embaixo.',
            en: 'Mine Tunnel: go in one mouth and come out the other, on the far side of the ridge. The horde loses track of you while you’re down there.',
            es: 'Túnel de la Mina: entra por una boca y sal por la otra, del otro lado de la montaña. La horda te pierde el rastro mientras estás allá abajo.',
          },
          {
            pt: 'Cada tesouro abre uma vez por partida, ficando um instante perto dele. Duas conquistas novas contam os tesouros abertos.',
            en: 'Each treasure opens once per run, by standing next to it for a moment. Two new achievements count the treasures opened.',
            es: 'Cada tesoro se abre una vez por partida, quedándote un instante junto a él. Dos logros nuevos cuentan los tesoros abiertos.',
          },
        ],
      },
      {
        title: { pt: 'Lugares para entrar', en: 'Places to step into', es: 'Lugares para entrar' },
        notes: [
          {
            pt: 'Algumas vezes por partida, a entrada de um lugar aparece no mapa, com uma seta apontando para ela. Fique na porta para entrar: lá dentro o mundo espera e o lugar tem seus próprios Pokémon, um objetivo e um limite de tempo.',
            en: 'A few times a run, the entrance to a place shows up on the map, with an arrow pointing at it. Stand in the doorway to go in: inside, the world waits and the place has its own Pokémon, a goal and a time limit.',
            es: 'Algunas veces por partida, la entrada de un lugar aparece en el mapa, con una flecha que apunta hacia ella. Quédate en la entrada para pasar: adentro el mundo espera y el lugar tiene sus propios Pokémon, un objetivo y un límite de tiempo.',
          },
          {
            pt: 'Caverna Escura, uma Mystery Dungeon: andares no escuro com escadas para achar, uma Casa de Monstros e um baú no fundo. Pokémon de Fogo e Elétricos iluminam mais longe, e o vento avisa antes de soprar você para fora.',
            en: 'Dark Cave, a Mystery Dungeon: floors in the dark with stairs to find, a Monster House and a chest at the bottom. Fire and Electric types light up farther, and the wind warns before it blows you out.',
            es: 'Cueva Oscura, un Mundo Misterioso: pisos a oscuras con escaleras que encontrar, una Casa de Monstruos y un cofre al fondo. Los Pokémon de Fuego y Eléctricos iluminan más lejos, y el viento avisa antes de sacarte de la cueva.',
          },
          {
            pt: 'Cemitério Assombrado: só fantasmas, saindo das covas. Os espíritos deles despertam a Pedra Peculiar e, dela, Spiritomb, um chefe novo (que pode ser shiny). Vença antes do amanhecer.',
            en: 'Haunted Graveyard: ghosts only, rising from the graves. Their spirits stir the Odd Keystone, and out of it comes Spiritomb, a new boss (who can be shiny). Beat it before dawn.',
            es: 'Cementerio Embrujado: solo fantasmas, saliendo de las tumbas. Sus espíritus despiertan a la Piedra Espíritu y, de ella, a Spiritomb, un jefe nuevo (que puede ser shiny). Véncelo antes del amanecer.',
          },
          {
            pt: 'Acima das Nuvens, só para quem voa: com um Pokémon do tipo Voador, uma corrente de ar leva você ao céu, onde só aparecem voadores, todos batendo as asas, e asas chegam com o vento. Cada asa melhora um atributo até o fim da partida.',
            en: 'Above the Clouds, for flyers only: with a Flying-type Pokémon, an updraft takes you up to the sky, where only flying Pokémon come, all flapping their wings, and wings drift in on the wind. Each wing raises a stat for the rest of the run.',
            es: 'Sobre las Nubes, solo para quien vuela: con un Pokémon de tipo Volador, una corriente de aire te lleva al cielo, donde solo aparecen voladores, todos batiendo las alas, y el viento trae plumas. Cada pluma mejora una estadística hasta el final de la partida.',
          },
          {
            pt: 'Três conquistas novas, uma delas com o título Explorador(a), para quem concluir os três lugares.',
            en: 'Three new achievements, one with the Explorer title, for clearing all three places.',
            es: 'Tres logros nuevos, uno con el título Explorador(a), para quien complete los tres lugares.',
          },
        ],
      },
      {
        title: { pt: 'Um mapa mais vivo', en: 'A livelier map', es: 'Un mapa más vivo' },
        notes: [
          {
            pt: 'Moitas (com flores ou frutinhas), troncos caídos e pedras e árvores soltas entre os bosques e as montanhas, cada bioma com o seu jeito: cogumelos que brilham na caverna, arbustos com neve na montanha e espinheiros no cemitério.',
            en: 'Bushes (with flowers or berries), fallen logs and lone rocks and trees between the groves and the mountains, each biome in its own way: glowing mushrooms in the cave, snowy shrubs on the mountain and thorns in the graveyard.',
            es: 'Arbustos (con flores o bayas), troncos caídos y rocas y árboles sueltos entre los bosques y las montañas, cada bioma a su manera: hongos que brillan en la cueva, arbustos nevados en la montaña y espinos en el cementerio.',
          },
        ],
      },
      {
        title: { pt: 'Ranking mais confiável', en: 'A more reliable ranking', es: 'Ranking más confiable' },
        notes: [
          {
            pt: 'A conferência das partidas do ranking tirava algumas partidas honestas: as jogadas numa versão anterior do jogo, depois de uma atualização que mudou as regras, e as que terminaram com a tela de level-up aberta. As duas coisas foram corrigidas, e agora o próprio jogo avisa a equipe antes que uma atualização mude as regras sem cuidado.',
            en: 'The check of ranked runs was taking some honest runs off: the ones played on an older version of the game after an update changed the rules, and the ones that ended with the level-up screen open. Both are fixed, and the game now warns the team before an update changes the rules by accident.',
            es: 'La revisión de las partidas del ranking sacaba algunas partidas honestas: las jugadas en una versión anterior del juego, después de una actualización que cambió las reglas, y las que terminaron con la pantalla de subida de nivel abierta. Las dos cosas están corregidas, y ahora el propio juego avisa al equipo antes de que una actualización cambie las reglas sin querer.',
          },
          {
            pt: 'Com a data do aparelho errada, uma partida do ranking podia jogar o Surto de outro dia e sair do ranking. Agora o servidor diz ao jogo qual é o Surto de hoje.',
            en: "With the device's date wrong, a ranked run could play another day's Outbreak and leave the ranking. Now the server tells the game which Outbreak is today's.",
            es: 'Con la fecha del dispositivo mal, una partida del ranking podía jugar el Brote de otro día y salir del ranking. Ahora el servidor le dice al juego cuál es el Brote de hoy.',
          },
          {
            pt: 'Tentar de novo, tocado depois de abrir o ranking ou o cartão de compartilhar nos resultados, começava duas partidas de uma vez, e a que ficava saía do ranking. Agora começa uma só.',
            en: 'Try again, tapped after opening the ranking or the share card on the results, started two runs at once, and the one that stayed was off the ranking. Now it starts just one.',
            es: 'Reintentar, tocado después de abrir el ranking o la tarjeta para compartir en los resultados, empezaba dos partidas a la vez, y la que quedaba salía del ranking. Ahora empieza una sola.',
          },
          {
            pt: 'Desmaiar no mesmo instante em que um baú se abria mostrava a escolha do item amaldiçoado, e a partida, já enviada ao ranking, seguia com 0 de HP. Agora o desmaio vale: o baú não abre numa partida que acabou, e espera qualquer outra tela fechar em vez de cobri-la.',
            en: 'Fainting the very moment a chest opened showed the cursed item choice, and the run, already sent to the ranking, went on at 0 HP. Now the faint counts: the chest never opens on a run that ended, and it waits for any other screen to close instead of covering it.',
            es: 'Desmayarse en el mismo instante en que se abría un cofre mostraba la elección del objeto maldito, y la partida, ya enviada al ranking, seguía con 0 de HP. Ahora el desmayo cuenta: el cofre no se abre en una partida que terminó, y espera a que se cierre cualquier otra pantalla en vez de taparla.',
          },
        ],
      },
      {
        title: { pt: 'Denúncias', en: 'Reports', es: 'Denuncias' },
        notes: [
          {
            pt: 'Com uma conta, cada linha do ranking (e do Desafio do dia) tem uma bandeira para denunciar aquela partida, e o perfil de outro treinador tem o botão Denunciar. Escolha o motivo (trapaça, nome ofensivo ou outro), deixe um comentário se quiser e pronto: ninguém fica sabendo quem denunciou.',
            en: "With an account, every line of the ranking (and of the Daily Challenge) has a flag to report that run, and another trainer's profile has a Report button. Pick the reason (cheating, offensive name or something else), leave a comment if you like and that's it: nobody finds out who reported.",
            es: 'Con una cuenta, cada línea del ranking (y del Desafío del día) tiene una bandera para denunciar esa partida, y el perfil de otro entrenador tiene el botón Denunciar. Elige el motivo (trampa, nombre ofensivo u otro), deja un comentario si quieres y listo: nadie se entera de quién denunció.',
          },
          {
            pt: 'As partidas continuam entrando no ranking na hora. Só uma denúncia faz a equipe olhar: uma partida trapaceada sai do ranking, um save editado volta ao zero e uma conta banida não entra mais no ranking nem nos perfis (ela ainda pode jogar no aparelho, sem conta).',
            en: "Runs still join the ranking right away. Only a report gets the team to look: a cheated run leaves the ranking, an edited save goes back to zero, and a banned account no longer shows on the ranking or in profiles (it can still play on the device, without an account).",
            es: 'Las partidas siguen entrando al ranking al instante. Solo una denuncia hace que el equipo revise: una partida con trampa sale del ranking, una partida guardada editada vuelve a cero y una cuenta baneada ya no aparece en el ranking ni en los perfiles (aún puede jugar en el dispositivo, sin cuenta).',
          },
        ],
      },
      {
        title: { pt: 'Hall da Fama', en: 'Hall of Fame', es: 'Salón de la Fama' },
        notes: [
          {
            pt: 'O Hall da Fama conta todos os apoiadores, inclusive quem preferiu ficar fora do mural, então o número não cai mais quando alguém se esconde.',
            en: 'The Hall of Fame counts every supporter, including those who chose to stay off the wall, so the number no longer drops when someone hides.',
            es: 'El Salón de la Fama cuenta a todos los patrocinadores, incluso a quienes prefirieron quedar fuera del muro, así que el número ya no baja cuando alguien se oculta.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-19',
    title: { pt: 'Modo difícil e convites', en: 'Hard mode and invites', es: 'Modo difícil e invitaciones' },
    highlights: [
      { pt: 'Ficar parado não funciona mais: cuspidores de longe, Pokémon Alfa gigantes e o mapa atacando.', en: "Standing still doesn't work anymore: ranged spitters, giant Alpha Pokémon and a map that strikes back.", es: 'Quedarse quieto ya no funciona: escupidores a distancia, Pokémon Alfa gigantes y el mapa que ataca.' },
      { pt: 'Missões de campo: defenda um ovo, junte Poké Balls e leve um Togepi perdido para casa.', en: 'Field missions: defend an egg, gather Poké Balls and lead a lost Togepi home.', es: 'Misiones de campo: defiende un huevo, junta Poké Balls y lleva a casa a un Togepi perdido.' },
      { pt: 'Chefes mais espertos, que miram onde você vai e ganham um ataque novo na fúria.', en: "Smarter bosses that aim where you're going and gain a new attack when enraged.", es: 'Jefes más astutos, que apuntan adonde vas y ganan un ataque nuevo con la furia.' },
      { pt: 'Servidor no Discord: conecte sua conta para entrar direto e ganhar um Noibat shiny.', en: 'A Discord server: link your account to join right away and get a shiny Noibat.', es: 'Servidor en Discord: conecta tu cuenta para entrar directo y ganar un Noibat shiny.' },
      { pt: 'Convide amigos e ganhe ovos, um título e até um Dratini shiny.', en: 'Invite friends to earn eggs, a title and even a shiny Dratini.', es: 'Invita amigos y gana huevos, un título y hasta un Dratini shiny.' },
    ],
    changes: [
      {
        title: { pt: 'Modo difícil de verdade', en: 'Hard mode, for real', es: 'Modo difícil de verdad' },
        notes: [
          {
            pt: 'Ficar parado não funciona mais. Cada fase tem uma espécie que cospe de longe: ela brilha antes e solta um disparo lento do seu tipo (bola de fogo, bolha, lodo que deixa poça, faísca, sementes) que passa pela aura. Basta dar um passo para o lado.',
            en: "Standing still doesn't work anymore. Each stage has a species that spits from afar: it glows first and fires a slow shot of its type (fireball, bubble, sludge that leaves a puddle, spark, seeds) that passes through your aura. One step aside is enough.",
            es: 'Quedarse quieto ya no funciona. Cada fase tiene una especie que escupe de lejos: brilla antes y suelta un disparo lento de su tipo (bola de fuego, burbuja, lodo que deja un charco, chispa, semillas) que atraviesa el aura. Basta con dar un paso al costado.',
          },
          {
            pt: 'Pokémon Alfa: gigantes de brilho vermelho entram na horda, não recuam com os golpes e investem numa linha vermelha que miram antes. Derrote um para ganhar EXP, ₽ e o Prêmio do Alfa, um level-up só de cartas raras. Conquistas novas: Primeiro Alfa, Rastreador de Alfas e Caçador de Alfas, que dá título.',
            en: "Alpha Pokémon: red-glowing giants join the horde, shrug off knockback and charge along a red lane they aim first. Beat one for EXP, ₽ and the Alpha's prize, a level-up of rare cards only. New achievements: First Alpha, Alpha Tracker and Alpha Hunter, which grants a title.",
            es: 'Pokémon Alfa: gigantes de brillo rojo se unen a la horda, no retroceden con los golpes y embisten por una línea roja que apuntan antes. Derrota a uno para ganar EXP, ₽ y el Premio del Alfa, una subida de nivel solo de cartas raras. Logros nuevos: Primer Alfa, Rastreador de Alfas y Cazador de Alfas, que da título.',
          },
          {
            pt: 'O mapa ataca: mais para o fim da partida caem raios na chuva, granizo na neve, Rock Slide na tempestade de areia, chamas no sol e Stealth Rock ou Toxic Spikes no chão, sempre onde você está e sempre marcados no chão antes de cair.',
            en: 'The map strikes back: later in a run, Thunder falls in the rain, hail in the snow, Rock Slide in a sandstorm, flames in the sun, and Stealth Rock or Toxic Spikes cover the ground, always where you stand and always marked on the ground before they land.',
            es: 'El mapa ataca: más adelante en la partida caen rayos con lluvia, granizo con nieve, Rock Slide en la tormenta de arena, llamas con sol, y Stealth Rock o Toxic Spikes cubren el suelo, siempre donde estás y siempre marcados en el suelo antes de caer.',
          },
          {
            pt: 'Missões de campo: um ovo em perigo para defender no ninho, Poké Balls perdidas para juntar contra o relógio e um Togepi perdido para levar para casa. Aparecem longe de você e pagam ₽ e um level-up de cartas raras.',
            en: 'Field missions: an egg in danger to defend in its nest, lost Poké Balls to gather against the clock and a lost Togepi to lead home. They show up away from you and pay ₽ and a level-up of rare cards.',
            es: 'Misiones de campo: un huevo en peligro que defender en su nido, Poké Balls perdidas que juntar contra el reloj y un Togepi perdido que llevar a casa. Aparecen lejos de ti y pagan ₽ y una subida de nivel de cartas raras.',
          },
          {
            pt: 'Chefes mais espertos, sem ganhar HP: miram no caminho que você vai fazer, saltam em quem foge e liberam um ataque novo na fúria. No Pesadelo cada um tem um ataque a mais, e no Difícil e no Pesadelo o Mewtwo tem uma segunda fase.',
            en: "Smarter bosses, with no extra HP: they aim at the path you're taking, leap at you when you keep away and unlock a new attack when enraged. On Nightmare each gets an extra attack, and on Hard and Nightmare Mewtwo has a second phase.",
            es: 'Jefes más astutos, sin ganar PS: apuntan al camino que vas a tomar, saltan sobre quien huye y liberan un ataque nuevo con la furia. En Pesadilla cada uno tiene un ataque más, y en Difícil y Pesadilla Mewtwo tiene una segunda fase.',
          },
          {
            pt: 'A horda do fim da partida recua menos com os golpes e bate mais forte, Iron e Assault Vest tiram no máximo metade de cada golpe, e quem está dominando sem levar dano vê a horda chegar mais rápida e mais perto (no Pesadelo, bem mais). O Normal continua tranquilo para quem se mexe.',
            en: "Late hordes get knocked back less and hit harder, Iron and Assault Vest take off at most half of a hit, and a player who's dominating without getting hurt sees the horde come faster and closer (much more so on Nightmare). Normal stays relaxed for anyone who keeps moving.",
            es: 'La horda del final de la partida retrocede menos con los golpes y pega más fuerte, Iron y Assault Vest quitan como máximo la mitad de cada golpe, y quien está dominando sin recibir daño ve a la horda llegar más rápido y más cerca (en Pesadilla, mucho más). Normal sigue tranquilo para quien se mueve.',
          },
        ],
      },
      {
        title: { pt: 'Ranking na hora', en: 'Instant ranking', es: 'Ranking al instante' },
        notes: [
          {
            pt: 'A sua partida entra no ranking assim que termina, sem o "Conferindo…" que podia durar horas. O servidor ainda confere as partidas do topo e do Desafio do dia, e só tira do ranking uma partida que não chega ao resultado que mostrou.',
            en: 'Your run joins the ranking as soon as it ends, without the "Checking…" that could last hours. The server still checks the runs at the top and the Daily Challenge, and only takes a run off the ranking when it doesn\'t end where it said.',
            es: 'Tu partida entra al ranking en cuanto termina, sin el "Revisando…" que podía durar horas. El servidor todavía revisa las partidas de la cima y del Desafío del día, y solo saca del ranking una partida que no llega al resultado que mostró.',
          },
          {
            pt: 'As fitas do Desafio do dia saem para todas as tentativas oficiais, sem esperar a conferência.',
            en: 'Daily Challenge ribbons go out for every official attempt, without waiting for the check.',
            es: 'Las cintas del Desafío del día salen para todos los intentos oficiales, sin esperar la revisión.',
          },
          {
            pt: 'Num computador com o relógio atrasado, o fim da partida dizia "Sem conexão" e ela não entrava no ranking, e o save também não sincronizava. Agora funciona com qualquer relógio, e as partidas que ficaram esperando entram no ranking na próxima vez que você abrir o jogo naquele navegador.',
            en: 'On a computer whose clock runs behind, the end of a run said "Offline" and the run never made the ranking, and the save didn\'t sync either. Now it works whatever the clock says, and runs left waiting make the ranking the next time you open the game in that browser.',
            es: 'En una computadora con el reloj atrasado, el final de la partida decía "Sin conexión" y no entraba al ranking, y la partida guardada tampoco se sincronizaba. Ahora funciona con cualquier reloj, y las partidas que quedaron esperando entran al ranking la próxima vez que abras el juego en ese navegador.',
          },
        ],
      },
      {
        title: { pt: 'O jogo não fecha mais no iPhone', en: 'No more closing on iPhone', es: 'El juego ya no se cierra en iPhone' },
        notes: [
          {
            pt: 'Em alguns iPhones o jogo fechava sozinho segundos depois de começar uma partida: ele preparava de uma vez o brilho de golpe de todos os Pokémon carregados e passava do limite de memória do aparelho. Agora cada um é preparado só quando leva o primeiro golpe, com bem menos memória.',
            en: "On some iPhones the game closed by itself seconds into a run: it prepared the hit flash of every loaded Pokémon at once and went past the device's memory limit. Now each one is prepared only when it takes its first hit, with far less memory.",
            es: 'En algunos iPhones el juego se cerraba solo segundos después de empezar una partida: preparaba de una vez el destello de golpe de todos los Pokémon cargados y pasaba el límite de memoria del aparato. Ahora cada uno se prepara solo cuando recibe su primer golpe, con mucha menos memoria.',
          },
        ],
      },
      {
        title: { pt: 'Os Exp. Candy não somem mais', en: 'Exp. Candies no longer vanish', es: 'Los Exp. Candy ya no desaparecen' },
        notes: [
          {
            pt: 'Com muitos Exp. Candy esquecidos pelo mapa, os Pokémon derrotados paravam de soltar doces novos: a EXP ia para um doce antigo, longe de você. Agora todo Pokémon derrotado solta o seu doce, e o doce mais antigo do chão se junta a ele, sem perder EXP.',
            en: 'With lots of Exp. Candies left around the map, fainted Pokémon stopped dropping new ones: the EXP went into an old candy, far from you. Now every fainted Pokémon drops its candy, and the oldest candy on the ground joins it, with no EXP lost.',
            es: 'Con muchos Exp. Candy olvidados por el mapa, los Pokémon derrotados dejaban de soltar caramelos nuevos: la EXP iba a un caramelo antiguo, lejos de ti. Ahora todo Pokémon derrotado suelta su caramelo, y el caramelo más antiguo del suelo se une a él, sin perder EXP.',
          },
        ],
      },
      {
        title: { pt: 'Convide amigos', en: 'Invite friends', es: 'Invita amigos' },
        notes: [
          {
            pt: 'A tela inicial ganhou o card Convide amigos: ele mostra o seu link de convite, as recompensas (1 amigo: Ovo da Amizade; 3: título e moldura Embaixador(a); 5: Ovo ultra raro, novo; 10: Dratini shiny, no lugar do Munchlax shiny, que já sai do Ovo da Amizade) e cada amigo que entrou pelo seu link, com quantas partidas ele já jogou.',
            en: 'The home screen has a new Invite friends card: it shows your invite link, the rewards (1 friend: Friendship Egg; 3: Ambassador title and frame; 5: Ultra rare egg, new; 10: shiny Dratini, replacing the shiny Munchlax, which already hatches from the Friendship Egg) and every friend who joined through your link, with how many runs they have played.',
            es: 'La pantalla de inicio tiene la nueva tarjeta Invita amigos: muestra tu link de invitación, las recompensas (1 amigo: Huevo de la Amistad; 3: título y marco Embajador(a); 5: Huevo ultra raro, nuevo; 10: Dratini shiny, en lugar del Munchlax shiny, que ya sale del Huevo de la Amistad) y cada amigo que entró por tu link, con cuántas partidas lleva.',
          },
          {
            pt: 'Um convite agora conta assim que o seu amigo termina 3 partidas, sem esperar a verificação delas, que podia levar horas. Convites que já tinham chegado lá contam sozinhos, e quem já passou de 5 amigos recebe o novo Ovo ultra raro.',
            en: "An invite now counts as soon as your friend finishes 3 runs, without waiting for their check, which could take hours. Invites that already got there count on their own, and anyone past 5 friends gets the new Ultra rare egg.",
            es: 'Una invitación ahora cuenta en cuanto tu amigo termina 3 partidas, sin esperar su verificación, que podía tardar horas. Las invitaciones que ya habían llegado cuentan solas, y quien ya pasó de 5 amigos recibe el nuevo Huevo ultra raro.',
          },
          {
            pt: 'O link de convite continua valendo quando o seu amigo o abre dentro do X ou do Instagram e passa para o navegador para entrar com o Google.',
            en: 'The invite link keeps working when your friend opens it inside X or Instagram and moves to the browser to sign in with Google.',
            es: 'El link de invitación sigue valiendo cuando tu amigo lo abre dentro de X o Instagram y pasa al navegador para entrar con Google.',
          },
        ],
      },
      {
        title: { pt: 'Tutor de Golpes que combina com você', en: 'A Move Tutor that suits you', es: 'Un Tutor de Movimientos a tu medida' },
        notes: [
          {
            pt: 'O Tutor de Golpes agora ensina golpes que combinam com o tipo da forma em que você está, e não mais qualquer tipo que faltasse: um Grovyle ouve falar de Earthquake, Crunch, U-turn ou Sludge Bomb, mas nunca de Water Shuriken. Os golpes continuam sendo de fora do repertório da família.',
            en: "The Move Tutor now teaches moves that suit your current form's type instead of any type you lacked: a Grovyle hears about Earthquake, Crunch, U-turn or Sludge Bomb, but never Water Shuriken. The moves are still ones its family doesn't learn on its own.",
            es: 'El Tutor de Movimientos ahora enseña movimientos que van con el tipo de tu forma actual, en lugar de cualquier tipo que te faltara: un Grovyle oye hablar de Earthquake, Crunch, U-turn o Sludge Bomb, pero nunca de Water Shuriken. Siguen siendo movimientos que su familia no aprende por su cuenta.',
          },
        ],
      },
      {
        title: { pt: 'Poké Balls que perguntam', en: 'Poké Balls that ask', es: 'Poké Balls que preguntan' },
        notes: [
          {
            pt: 'Quando uma Poké Ball traz um golpe ou item novo, que ocuparia um espaço, o jogo pausa e pergunta: Pegar ou Deixar. Se deixar, ele some. Melhorias do que você já tem continuam entrando sozinhas, e abrir uma Poké Ball agora tem um estalo e um brilho.',
            en: "When a Poké Ball holds a new move or item, one that would take a slot, the game pauses and asks: Take or Leave. Leave it and it's gone. Upgrades to what you already have still go in on their own, and opening a Poké Ball now pops and sparkles.",
            es: 'Cuando una Poké Ball trae un movimiento u objeto nuevo, que ocuparía un espacio, el juego se pausa y pregunta: Tomar o Dejar. Si lo dejas, desaparece. Las mejoras de lo que ya tienes siguen entrando solas, y abrir una Poké Ball ahora hace un chasquido y brilla.',
          },
        ],
      },
      {
        title: { pt: 'Novidades no lobby', en: "What's new, in the lobby", es: 'Novedades en el lobby' },
        notes: [
          {
            pt: 'O botão Novidades, no topo do lobby, pula com um "!" quando sai uma atualização e mostra os destaques dela. Ver tudo abre esta página, que agora vem organizada por atualização, com os destaques primeiro.',
            en: 'The What\'s new button, at the top of the lobby, hops with a "!" when an update comes out and shows its highlights. See everything opens this page, now organized by update, highlights first.',
            es: 'El botón Novedades, arriba en el lobby, salta con un "!" cuando sale una actualización y muestra sus destacados. Ver todo abre esta página, que ahora viene organizada por actualización, con los destacados primero.',
          },
        ],
      },
      {
        title: { pt: 'Presentes Misteriosos na caixa', en: 'Mystery Gifts in a box', es: 'Regalos Misteriosos en una caja' },
        notes: [
          {
            pt: 'Os Presentes Misteriosos agora esperam numa caixa ao lado do seu parceiro no lobby. Toque nela para abrir um de cada vez: um shiny choca na hora e o shiny à sua escolha abre direto a escolha, sem passar pelo Hall da Fama.',
            en: 'Mystery Gifts now wait in a box beside your partner in the lobby. Tap it to open them one at a time: a shiny hatches on the spot and a shiny of your choice opens its picker right away, no trip to the Hall of Fame.',
            es: 'Los Regalos Misteriosos ahora esperan en una caja junto a tu compañero en el lobby. Tócala para abrirlos de a uno: un shiny eclosiona en el momento y el shiny a tu elección abre la elección directo, sin pasar por el Salón de la Fama.',
          },
        ],
      },
      {
        title: { pt: 'Servidor no Discord', en: 'Discord server', es: 'Servidor en Discord' },
        notes: [
          {
            pt: 'O jogo ganhou um servidor no Discord, com as novidades, o pódio do Desafio do dia, o Surto do dia e salas para cada idioma. O botão do Discord fica no topo do lobby.',
            en: 'The game has a Discord server now, with the news, the Daily Challenge podium, the daily outbreak and rooms for each language. The Discord button sits at the top of the lobby.',
            es: 'El juego tiene un servidor en Discord, con las novedades, el podio del Desafío del día, el Brote del día y salas para cada idioma. El botón de Discord está arriba en el lobby.',
          },
          {
            pt: 'Conecte seu Discord à conta, no botão do Discord ou no Cartão de Treinador, para entrar no servidor direto e ganhar o cargo de apoiador. Também dá para entrar no jogo com o Discord.',
            en: 'Link your Discord to your account, from the Discord button or the Trainer Card, to join the server right away and get your supporter role. You can also sign in to the game with Discord.',
            es: 'Conecta tu Discord a tu cuenta, desde el botón de Discord o la Tarjeta de Entrenador, para entrar al servidor directo y recibir tu rol de patrocinador. También puedes entrar al juego con Discord.',
          },
          {
            pt: 'Quem conecta o Discord e entra no servidor ganha um Noibat shiny de Presente Misterioso, uma vez por conta. Quem já tinha conectado também recebe o seu.',
            en: 'Linking your Discord and joining the server brings a shiny Noibat as a Mystery Gift, once per account. Players who linked already get theirs too.',
            es: 'Quien conecta su Discord y entra al servidor gana un Noibat shiny como Regalo Misterioso, una vez por cuenta. Quien ya lo había conectado también recibe el suyo.',
          },
        ],
      },
      {
        title: { pt: 'TikTok oficial', en: 'Official TikTok', es: 'TikTok oficial' },
        notes: [
          {
            pt: 'O jogo tem um TikTok oficial, @pokemonsurvivors. Ele fica embaixo do Discord no lobby (no topo, com o celular deitado) e em Ajustes → Sobre.',
            en: "The game has an official TikTok, @pokemonsurvivors. It sits under Discord in the lobby (at the top with your phone sideways) and in Settings → About.",
            es: 'El juego tiene un TikTok oficial, @pokemonsurvivors. Está debajo de Discord en el lobby (arriba con el celular acostado) y en Ajustes → Acerca de.',
          },
        ],
      },
      {
        title: { pt: 'YouTube oficial', en: 'Official YouTube', es: 'YouTube oficial' },
        notes: [
          {
            pt: 'O canal oficial do jogo no YouTube é o @PokemonSurvivors, com o trailer, Shorts todo dia e um vídeo para cada atualização. Ele fica ao lado do TikTok no lobby e em Ajustes → Sobre.',
            en: "The game's official YouTube channel is @PokemonSurvivors, with the trailer, daily Shorts and a video for each update. It sits beside TikTok in the lobby and in Settings → About.",
            es: 'El canal oficial del juego en YouTube es @PokemonSurvivors, con el tráiler, Shorts todos los días y un video por cada actualización. Está junto al TikTok en el lobby y en Ajustes → Acerca de.',
          },
        ],
      },
      {
        title: { pt: 'Instagram oficial', en: 'Official Instagram', es: 'Instagram oficial' },
        notes: [
          {
            pt: 'O jogo também está no Instagram, @pokemonsurvivors, com Reels e carrosséis do jogo. Ele fica ao lado do TikTok e do YouTube no lobby e em Ajustes → Sobre.',
            en: 'The game is on Instagram too, @pokemonsurvivors, with Reels and carousels of the game. It sits beside TikTok and YouTube in the lobby and in Settings → About.',
            es: 'El juego también está en Instagram, @pokemonsurvivors, con Reels y carruseles del juego. Está junto a TikTok y YouTube en el lobby y en Ajustes → Acerca de.',
          },
        ],
      },
      {
        title: { pt: 'Normal ou Shiny, você escolhe', en: 'Normal or Shiny, your call', es: 'Normal o Shiny, tú eliges' },
        notes: [
          {
            pt: 'Um Pokémon que nasceu shiny do ovo (ou que você escolheu como apoiador) agora também tem o seletor Normal/Shiny na escolha do Pokémon, como os iniciais. O shiny continua seu, na Pokédex e nas conquistas: só muda a cor com que você joga, e a escolha vale no lobby, no Cartão de Treinador e no Hall da Fama, em todos os seus aparelhos.',
            en: 'A Pokémon that hatched shiny (or that you picked as a supporter) now gets the Normal/Shiny picker on the Pokémon select too, like the starters. The shiny stays yours, in the Pokédex and the achievements: only the colors you play change, and the pick shows in the lobby, on the Trainer Card and in the Hall of Fame, on all your devices.',
            es: 'Un Pokémon que nació shiny del huevo (o que elegiste como patrocinador) ahora también tiene el selector Normal/Shiny en la elección del Pokémon, como los iniciales. El shiny sigue siendo tuyo, en la Pokédex y en los logros: solo cambian los colores con los que juegas, y la elección se ve en el lobby, en la Tarjeta de Entrenador y en el Salón de la Fama, en todos tus dispositivos.',
          },
        ],
      },
      {
        title: { pt: 'Controle mais gostoso', en: 'Smoother gamepad play', es: 'Control más cómodo' },
        notes: [
          {
            pt: 'O analógico do controle agora anda em qualquer direção, e com a velocidade que você inclina, como o joystick de toque. O direcional e o teclado continuam em 8 direções.',
            en: 'The gamepad stick now moves in any direction, at the speed you tilt it, like the touch joystick. The D-pad and the keyboard stay at 8 directions.',
            es: 'El stick del control ahora se mueve en cualquier dirección, con la velocidad con que lo inclinas, como el joystick táctil. La cruceta y el teclado siguen en 8 direcciones.',
          },
          {
            pt: 'Apertar A (ou Espaço) para o especial na hora em que a partida acaba não começa outra sem querer: a tela de resultado espera uma pausa curta nos seus toques.',
            en: "Pressing A (or Space) for the special right as a run ends no longer starts another by accident: the results screen waits for a short pause in your presses.",
            es: 'Apretar A (o Espacio) para el especial justo cuando termina la partida ya no empieza otra sin querer: la pantalla de resultados espera una breve pausa en tus pulsaciones.',
          },
        ],
      },
      {
        title: { pt: 'Level-up sem toque com tudo no máximo', en: 'No more tapping when everything is maxed', es: 'Subir de nivel sin tocar con todo al máximo' },
        notes: [
          {
            pt: 'Com todos os golpes e itens no máximo, o level-up só tinha a Oran Berry para escolher. Agora ela é pega sozinha, sem abrir a tela, e um aviso rápido mostra o nível e quantas foram (com o Exp. Share, várias de uma vez).',
            en: 'With every move and item maxed out, a level-up only had the Oran Berry to pick. Now it takes itself without opening the screen, and a quick notice shows the level and how many you got (several at once with an Exp. Share).',
            es: 'Con todos los movimientos e ítems al máximo, subir de nivel solo ofrecía la Oran Berry. Ahora se toma sola, sin abrir la pantalla, y un aviso rápido muestra el nivel y cuántas fueron (con el Exp. Share, varias a la vez).',
          },
        ],
      },
      {
        title: { pt: 'Menos clarões, disparos mais visíveis', en: 'Fewer flashes, easier-to-see shots', es: 'Menos destellos, disparos más visibles' },
        notes: [
          {
            pt: 'Nova opção em Ajustes → Jogo: Clarões Reduzidos. Some o clarão branco da tela (fúria dos chefes, fendas, Mega Evolução, evolução, ovos chocando), os Pokémon atingidos ficam com um tom vermelho escuro em vez de piscar em branco e nada pisca rápido.',
            en: 'New option in Settings → Game: Flashes Reduced. No more white screen flashes (enraged bosses, rifts, Mega Evolution, evolving, hatching eggs), Pokémon that get hit take a dark red tint instead of flashing white, and nothing flickers fast.',
            es: 'Nueva opción en Ajustes → Juego: Destellos Reducidos. Se van los destellos blancos de la pantalla (furia de los jefes, grietas, Megaevolución, evolución, huevos que eclosionan), los Pokémon golpeados toman un tono rojo oscuro en vez de parpadear en blanco y nada parpadea rápido.',
          },
          {
            pt: 'Os disparos inimigos (cuspidores, chefes e o próprio mapa) agora têm um contorno vermelho, para não se perderem no meio dos seus golpes.',
            en: 'Enemy shots (spitters, bosses and the map itself) now have a red outline, so they stand out among your own attacks.',
            es: 'Los disparos enemigos (escupidores, jefes y el propio mapa) ahora tienen un contorno rojo, para que no se pierdan entre tus ataques.',
          },
        ],
      },
      {
        title: { pt: 'Troféu de zerado', en: 'Clear trophies', es: 'Trofeo de superado' },
        notes: [
          {
            pt: 'Venceu o Mewtwo com um Pokémon? A linha evolutiva dele ganha um troféu na Pokédex e na escolha de parceiro: bronze no Normal, prata no Difícil e ouro no Pesadelo. A Pokédex conta quantos você já zerou, para tentar zerar com todos. Ideia de @havenlad no Mural de ideias.',
            en: 'Beat Mewtwo with a Pokémon? Its evolution line gets a trophy in the Pokédex and on the partner select: bronze on Normal, silver on Hard, gold on Nightmare. The Pokédex counts how many you cleared, so you can go for a clear with every one. An idea from @havenlad on the Ideas board.',
            es: '¿Venciste a Mewtwo con un Pokémon? Su línea evolutiva gana un trofeo en la Pokédex y en la elección de compañero: bronce en Normal, plata en Difícil y oro en Pesadilla. La Pokédex cuenta cuántos superaste, para intentar superarlo con todos. Idea de @havenlad en el Muro de ideas.',
          },
          {
            pt: 'Vitórias de antes dos troféus também contam. Com conta, toda vitória que está no ranking ganha o troféu na próxima vez que o jogo sincronizar. Sem conta, valem as que o seu histórico prova (por exemplo, um inicial que é o único que você jogou da região). Antes, quem tinha vencido com vários Pokémon ficava sem troféu por essas vitórias; obrigado a @justwex pelo aviso.',
            en: "Wins from before trophies existed count too. With an account, every win on the ranking gets its trophy the next time the game syncs. Without one, the ones your records prove do (for example, a starter that's the only one you played from its region). Before, if you had won with several Pokémon, those wins got no trophy; thanks to @justwex for the report.",
            es: 'Las victorias de antes de los trofeos también cuentan. Con cuenta, toda victoria que está en el ranking gana su trofeo la próxima vez que el juego sincronice. Sin cuenta, valen las que tu historial prueba (por ejemplo, un inicial que es el único que jugaste de su región). Antes, si habías ganado con varios Pokémon, esas victorias no daban trofeo; gracias a @justwex por el aviso.',
          },
        ],
      },
      {
        title: { pt: 'Tamanho da interface', en: 'UI size', es: 'Tamaño de la interfaz' },
        notes: [
          {
            pt: 'Em telas grandes, os menus e o HUD agora crescem junto com o mapa em vez de ficarem minúsculos. Em Ajustes → Jogo dá para escolher o tamanho, de 100% a 200%, ou deixar no Auto. No celular nada muda.',
            en: 'On big screens, the menus and the HUD now grow with the map instead of staying tiny. Pick the size in Settings → Game, from 100% to 200%, or leave it on Auto. Nothing changes on phones.',
            es: 'En pantallas grandes, los menús y el HUD ahora crecen junto con el mapa en vez de quedarse diminutos. En Ajustes → Juego puedes elegir el tamaño, de 100% a 200%, o dejarlo en Auto. En el celular no cambia nada.',
          },
        ],
      },
      {
        title: { pt: 'Instale o jogo como app', en: 'Install the game as an app', es: 'Instala el juego como app' },
        notes: [
          {
            pt: 'Ajustes → Sobre agora tem Instalar o app: no Android e no computador (Chrome, Edge) o jogo vira um ícone que abre em tela cheia, sem a barra do navegador. No iPhone e no iPad, o botão mostra como fazer pelo Safari: Compartilhar → Adicionar à Tela de Início.',
            en: "Settings → About now has Install the app: on Android and on computers (Chrome, Edge) the game becomes an icon that opens fullscreen, without the browser bar. On iPhone and iPad, the button shows how to do it in Safari: Share → Add to Home Screen.",
            es: 'Ajustes → Acerca de ahora tiene Instalar la app: en Android y en la computadora (Chrome, Edge) el juego se vuelve un ícono que abre en pantalla completa, sin la barra del navegador. En iPhone y iPad, el botón muestra cómo hacerlo en Safari: Compartir → Agregar a pantalla de inicio.',
          },
        ],
      },
      {
        title: { pt: 'Reportar bug', en: 'Report a bug', es: 'Reportar un error' },
        notes: [
          {
            pt: 'Achou um bug? Em Ajustes → Sobre, ou direto na pausa, conte o que aconteceu e mande, sem precisar de conta. Junto vão dados técnicos (versão, aparelho, tela e os últimos erros do jogo), que você pode desligar e ver antes de enviar.',
            en: "Found a bug? From Settings → About, or straight from the pause screen, tell us what happened and send it, no account needed. Technical info goes along (version, device, screen and the game's last errors), which you can turn off and look at before sending.",
            es: '¿Encontraste un error? En Ajustes → Acerca de, o directo en la pausa, cuenta lo que pasó y envíalo, sin necesitar cuenta. Van junto datos técnicos (versión, dispositivo, pantalla y los últimos errores del juego), que puedes apagar y ver antes de enviar.',
          },
          {
            pt: 'Se o jogo fechar sozinho no meio de uma partida, na próxima vez que você abrir ele pergunta se quer reportar, com o que deu para salvar da partida, para a gente achar o problema.',
            en: 'If the game closes by itself in the middle of a run, the next time you open it asks whether you want to report it, with what it could save about the run, so we can track the problem down.',
            es: 'Si el juego se cierra solo en medio de una partida, la próxima vez que lo abras pregunta si quieres reportarlo, con lo que pudo guardar de la partida, para que encontremos el problema.',
          },
        ],
      },
      {
        title: { pt: 'Sempre na versão nova', en: 'Always on the latest version', es: 'Siempre en la versión nueva' },
        notes: [
          {
            pt: 'Quem deixava o jogo aberto enquanto saía uma atualização podia ficar sem abrir as Novidades. Agora o jogo percebe a versão nova e recarrega sozinho no menu, ou ao fim da partida se você estiver jogando. Seu progresso fica salvo.',
            en: "If the game stayed open while an update came out, What's new could fail to open. Now the game notices the new version and reloads on its own in the menus, or at the end of the run if you're playing. Your progress stays saved.",
            es: 'Si el juego quedaba abierto mientras salía una actualización, las Novedades podían no abrir. Ahora el juego detecta la versión nueva y se recarga solo en el menú, o al final de la partida si estás jugando. Tu progreso queda guardado.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-18',
    title: { pt: 'Muito mais golpes', en: 'Many more moves', es: 'Muchos más movimientos' },
    highlights: [
      { pt: '196 golpes, e cada família tem a sua assinatura.', en: '196 moves, and every family has its own signature.', es: '196 movimientos, y cada familia tiene su firma.' },
      { pt: 'Todo golpe se divide em dois caminhos no Nv 4 e no Nv 7: cada partida joga de um jeito.', en: 'Every move splits into two paths at Lv 4 and Lv 7: no two runs play the same.', es: 'Todo movimiento se divide en dos caminos en el Nv. 4 y en el Nv. 7: cada partida se juega distinto.' },
      { pt: 'Habilidades: escolha 1 de 3 na primeira evolução, e o Eevee escolhe a sua eeveelution.', en: 'Abilities: pick 1 of 3 at your first evolution, and Eevee picks its eeveelution.', es: 'Habilidades: elige 1 de 3 en la primera evolución, y Eevee elige su eeveelución.' },
      { pt: 'TMs dos chefes, Tutor de Golpes no mapa, golpes lendários e golpes em dupla.', en: 'TMs from bosses, a Move Tutor on the map, legendary moves and duo moves.', es: 'MT de los jefes, Tutor de Movimientos en el mapa, movimientos legendarios y en dúo.' },
      { pt: 'A pausa mostra a sua ficha de status, e cada golpe tem a sua ficha.', en: 'The pause screen shows your stat sheet, and every move has its own card.', es: 'La pausa muestra tu ficha de estadísticas, y cada movimiento tiene su ficha.' },
    ],
    changes: [
      {
        title: { pt: 'Ficha de status na pausa', en: 'Stat sheet on the pause screen', es: 'Ficha de estadísticas en la pausa' },
        notes: [
          {
            pt: 'A pausa agora mostra a ficha completa da partida: vida máxima, dano, recarga, área, velocidade, regeneração, alcance de coleta e os bônus de tipo, status e dinheiro assim que você os tiver, cada um com quantas cartas de upgrade você já pegou para ele.',
            en: "The pause screen now shows the run's full stat sheet: max HP, damage, cooldown, area, speed, regen, pickup range and the type, status and money bonuses once you have them, each with how many upgrade cards you've taken for it.",
            es: 'La pausa ahora muestra la ficha completa de la partida: vida máxima, daño, recarga, área, velocidad, regeneración, alcance de recogida y los bonos de tipo, estado y dinero en cuanto los tengas, cada uno con cuántas cartas de mejora ya tomaste para él.',
          },
          {
            pt: 'Golpes e itens aparecem em listas separadas com o nível de cada um (MAX quando chegam ao topo), e no celular a ficha rola enquanto os botões ficam sempre à mão.',
            en: 'Moves and held items get their own lists with each level (MAX once they top out), and on phones the sheet scrolls while the buttons stay within reach.',
            es: 'Los movimientos y los objetos tienen listas propias con el nivel de cada uno (MAX cuando llegan al tope), y en el celular la ficha se desplaza mientras los botones quedan siempre a mano.',
          },
        ],
      },
      {
        title: { pt: 'Ficha do golpe', en: 'Move cards', es: 'Ficha del movimiento' },
        notes: [
          {
            pt: 'Passe o mouse sobre um golpe na barra do topo, na pausa ou nas cartas de subida de nível (no celular, segure o dedo) para ver a ficha dele: dano e recarga já com os seus itens e bônus, projéteis, área, duração, perfuração e chance de status quando o golpe usa, o nível e do que ele precisa para evoluir.',
            en: 'Hover a move in the top bar, the pause menu or the level-up cards (on phones, hold your finger on it) to see its card: damage and cooldown with your items and bonuses applied, projectiles, area, duration, pierce and status chance when the move uses them, its level and what it needs to evolve.',
            es: 'Pasa el ratón por un movimiento en la barra superior, en la pausa o en las cartas de subida de nivel (en el celular, mantén el dedo encima) para ver su ficha: daño y recarga con tus objetos y bonificaciones, proyectiles, área, duración, perforación y probabilidad de estado cuando el movimiento los usa, su nivel y lo que necesita para evolucionar.',
          },
          {
            pt: 'Nas cartas de subida de nível, a ficha mostra o antes e o depois de cada melhoria. Segurar a carta só abre a ficha: ela nunca escolhe a carta sem querer.',
            en: 'On level-up cards, the card shows each upgrade before and after. Holding a card only opens its details: it never picks the card by accident.',
            es: 'En las cartas de subida de nivel, la ficha muestra el antes y el después de cada mejora. Mantener pulsada la carta solo abre la ficha: nunca la elige sin querer.',
          },
        ],
      },
      {
        title: { pt: 'Mega Evolução sem travar o jogo', en: 'Mega Evolution no longer freezes the game', es: 'La Megaevolución ya no congela el juego' },
        notes: [
          {
            pt: 'Mega Evoluir enquanto o especial ainda carregava travava o jogo e a partida se perdia. Acontecia com os Megas cujo especial é uma sequência de investidas: Raichu X, Feraligatr, Scizor, Blaziken, Gallade, Banette e Greninja. Agora a carga é cancelada e o especial do Mega já vem pronto. Obrigado ao @DashtheBard pelo aviso!',
            en: 'Mega Evolving while your special was still charging froze the game and the run was lost. It happened with the Megas whose special is a chain of dashes: Raichu X, Feraligatr, Scizor, Blaziken, Gallade, Banette and Greninja. Now the charge is canceled and the Mega’s special comes ready. Thanks to @DashtheBard for the report!',
            es: 'Megaevolucionar mientras el especial aún se cargaba congelaba el juego y se perdía la partida. Pasaba con los Megas cuyo especial es una cadena de embestidas: Raichu X, Feraligatr, Scizor, Blaziken, Gallade, Banette y Greninja. Ahora la carga se cancela y el especial del Mega ya viene listo. ¡Gracias a @DashtheBard por el aviso!',
          },
        ],
      },
      {
        title: { pt: 'Golpes, golpes e mais golpes', en: 'Moves, moves and more moves', es: 'Movimientos, movimientos y más movimientos' },
        notes: [
          {
            pt: 'A ideia mais votada do mural de ideias (71 votos) dizia que os golpes eram poucos e as partidas, todas iguais. Agora são 196 golpes, e cada família tem a sua assinatura: Brave Bird, Weather Ball, Spore, Fiery Dance, Gigaton Hammer, Moonblast e dezenas de outras, cada uma com um jeito próprio de jogar.',
            en: 'The top idea on the ideas board (71 votes) said moves were too few and every run felt the same. Now there are 196 moves, and every family has its own signature: Brave Bird, Weather Ball, Spore, Fiery Dance, Gigaton Hammer, Moonblast and dozens more, each one playing its own way.',
            es: 'La idea más votada del muro de ideas (71 votos) decía que había pocos movimientos y que todas las partidas eran iguales. Ahora son 196 movimientos, y cada familia tiene su firma: Brave Bird, Weather Ball, Spore, Fiery Dance, Gigaton Hammer, Moonblast y decenas más, cada una con su propia forma de jugar.',
          },
          {
            pt: 'Os golpes que um Pokémon aprende crescem a cada evolução, e a lista final tem mais golpes do que os 6 espaços: toda partida deixa alguns de fora. A partida começa com um draft do 2º golpe.',
            en: 'The moves a Pokémon learns grow with each evolution, and the final list has more moves than the 6 slots: every run leaves some out. A run starts with a draft for your 2nd move.',
            es: 'Los movimientos que aprende un Pokémon crecen con cada evolución, y la lista final tiene más movimientos que los 6 espacios: cada partida deja algunos fuera. La partida empieza con un draft de tu 2.º movimiento.',
          },
          {
            pt: 'Todo golpe base se divide em dois caminhos no Nv 4 e no Nv 7, que mudam como ele joga (ricochetear, explodir, deixar rastro, ecoar…). Cards raros sobem 2 níveis, cards shiny são uma escolha grátis, e o botão Esquecer tira da partida o que você não quer ver.',
            en: 'Every base move splits into two paths at Lv 4 and Lv 7 that change how it plays (bouncing, exploding, leaving a trail, echoing…). Rare cards give 2 levels, shiny cards are a free pick, and the Forget button takes what you don’t want out of the run.',
            es: 'Todo movimiento base se divide en dos caminos en el Nv. 4 y en el Nv. 7, que cambian cómo juega (rebotar, explotar, dejar un rastro, hacer eco…). Las cartas raras suben 2 niveles, las shiny son una elección gratis, y el botón Olvidar saca de la partida lo que no quieres ver.',
          },
          {
            pt: '91 Habilidades: na primeira evolução você escolhe 1 de 3, a Oculta incluída. Eevee escolhe entre as 8 eeveelutions, e Kirlia, Snorunt, Poliwhirl, Scyther e Charcadet também ramificam. Chegou a Mega Gallade: 38 Megas.',
            en: '91 Abilities: at the first evolution you pick 1 of 3, the Hidden one included. Eevee picks among its 8 eeveelutions, and Kirlia, Snorunt, Poliwhirl, Scyther and Charcadet branch too. Mega Gallade is here: 38 Megas.',
            es: '91 Habilidades: en la primera evolución eliges 1 de 3, la Oculta incluida. Eevee elige entre sus 8 eeveeluciones, y Kirlia, Snorunt, Poliwhirl, Scyther y Charcadet también se ramifican. Llegó Mega Gallade: 38 Megas.',
          },
          {
            pt: 'Agora todo golpe comum evolui, com 7 itens de tipo novos (Black Belt, Metal Coat, Spell Tag, Black Glasses, Twisted Spoon, Soft Sand e Fairy Feather), e os golpes evoluídos mudam de forma e seguem subindo até o Nv 5.',
            en: 'Every regular move now evolves, with 7 new type items (Black Belt, Metal Coat, Spell Tag, Black Glasses, Twisted Spoon, Soft Sand and Fairy Feather), and evolved moves change shape and keep growing up to Lv 5.',
            es: 'Ahora todo movimiento común evoluciona, con 7 objetos de tipo nuevos (Black Belt, Metal Coat, Spell Tag, Black Glasses, Twisted Spoon, Soft Sand y Fairy Feather), y los movimientos evolucionados cambian de forma y siguen subiendo hasta el Nv. 5.',
          },
          {
            pt: 'Golpes de fora do repertório: chefes derrotados deixam um TM (Rock Slide, Ice Beam, Psystrike…), o Tutor de Golpes arma a tenda no mapa, e vencer uma fenda oferece o golpe lendário do próprio lendário (Sacred Fire, Origin Pulse, Roar of Time…). Com os espaços cheios: "1, 2 e… Puf!".',
            en: 'Moves from outside the learnset: beaten bosses drop a TM (Rock Slide, Ice Beam, Psystrike…), the Move Tutor pitches a tent on the map, and clearing a rift offers the legendary’s own move (Sacred Fire, Origin Pulse, Roar of Time…). With every slot full: "1, 2 and… Poof!".',
            es: 'Movimientos de fuera de la lista: los jefes derrotados dejan una MT (Rock Slide, Ice Beam, Psystrike…), el Tutor de Movimientos arma su carpa en el mapa, y ganar una grieta ofrece el movimiento legendario del propio legendario (Sacred Fire, Origin Pulse, Roar of Time…). Con los espacios llenos: "1, 2 y… ¡Puf!".',
          },
          {
            pt: 'Golpes em dupla: dois golpes no máximo com os tipos certos se unem em Fire Pledge, Water Pledge, Grass Pledge, Fusion Flare, Fusion Bolt, Ion Deluge, Freeze-Dry ou Nightmare (um por partida). E baús trancados podem esconder um item amaldiçoado: Life Orb, Choice Band, Flame Orb ou Iron Ball, muito fortes, com um preço.',
            en: 'Duo moves: two maxed moves of the right types fuse into Fire Pledge, Water Pledge, Grass Pledge, Fusion Flare, Fusion Bolt, Ion Deluge, Freeze-Dry or Nightmare (one per run). And locked chests may hide a cursed item: Life Orb, Choice Band, Flame Orb or Iron Ball, very strong, at a price.',
            es: 'Movimientos en dúo: dos movimientos al máximo de los tipos correctos se unen en Fire Pledge, Water Pledge, Grass Pledge, Fusion Flare, Fusion Bolt, Ion Deluge, Freeze-Dry o Nightmare (uno por partida). Y los cofres cerrados pueden esconder un objeto maldito: Life Orb, Choice Band, Flame Orb o Iron Ball, muy fuertes, con un precio.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-17',
    title: { pt: 'Um lobby novo', en: 'A brand-new lobby', es: 'Un lobby nuevo' },
    highlights: [
      { pt: 'O título virou um lobby, com o seu parceiro passeando pelo gramado.', en: 'The title screen became a lobby, with your partner strolling on the grass.', es: 'El título ahora es un lobby, con tu compañero paseando por el pasto.' },
      { pt: 'Nova escolha de parceiro, com os 27 iniciais numa grade só.', en: 'A new partner select, with all 27 starters on a single grid.', es: 'Nueva selección de compañero, con los 27 iniciales en una sola cuadrícula.' },
      { pt: 'Shinx, Roggenrola e Deino chegaram aos ovos.', en: 'Shinx, Roggenrola and Deino now hatch from eggs.', es: 'Shinx, Roggenrola y Deino ahora salen de los huevos.' },
      { pt: 'Mural de ideias: peça e vote no que você quer ver no jogo.', en: 'Ideas board: ask for and vote on what you want in the game.', es: 'Muro de ideas: pide y vota lo que quieres ver en el juego.' },
      { pt: 'Cair numa fenda não acaba mais a partida.', en: 'Falling in a rift no longer ends your run.', es: 'Caer en una grieta ya no termina la partida.' },
    ],
    changes: [
      {
        title: { pt: 'Shinx chegou aos ovos', en: 'Shinx hatches from eggs', es: 'Shinx sale de los huevos' },
        notes: [
          {
            pt: 'Shinx › Luxio › Luxray é a nova família do Ovo comum: um lince elétrico rápido que acerta em cadeia com Shock Wave, e o olhar do Luxray faz os choques paralisarem com mais frequência. São 55 famílias nos ovos e 82 Pokémon jogáveis.',
            en: 'Shinx › Luxio › Luxray is the new Common Egg family: a quick electric lynx that chains Shock Wave from foe to foe, and Luxray’s glare makes its shocks paralyze more often. That makes 55 egg families and 82 playable Pokémon.',
            es: 'Shinx › Luxio › Luxray es la nueva familia del Huevo común: un lince eléctrico rápido que encadena Shock Wave de enemigo en enemigo, y la mirada de Luxray hace que sus descargas paralicen más seguido. Son 55 familias en los huevos y 82 Pokémon jugables.',
          },
        ],
      },
      {
        title: { pt: 'Roggenrola chegou aos ovos', en: 'Roggenrola hatches from eggs', es: 'Roggenrola sale de los huevos' },
        notes: [
          {
            pt: 'Roggenrola › Boldore › Gigalith é a nova família do Ovo comum, ao lado do Geodude: uma pedra de couraça grossa que derruba Rock Tomb nos inimigos, e os cristais do Gigalith fazem cada golpe pegar uma área maior. São 54 famílias nos ovos e 81 Pokémon jogáveis. Pedido do @RedmanRubels no X!',
            en: 'Roggenrola › Boldore › Gigalith is the new Common Egg family, alongside Geodude: a thick-armored rock that drops Rock Tomb on foes, and Gigalith’s crystals make every hit cover a wider area. That makes 54 egg families and 81 playable Pokémon. Requested by @RedmanRubels on X!',
            es: 'Roggenrola › Boldore › Gigalith es la nueva familia del Huevo común, junto a Geodude: una roca de coraza gruesa que deja caer Rock Tomb sobre los enemigos, y los cristales de Gigalith hacen que cada golpe cubra más área. Son 54 familias en los huevos y 81 Pokémon jugables. ¡Pedido de @RedmanRubels en X!',
          },
        ],
      },
      {
        title: { pt: 'Cair numa fenda não acaba a partida', en: 'Falling in a rift no longer ends the run', es: 'Caer en una grieta ya no termina la partida' },
        notes: [
          {
            pt: 'Se o seu HP chegar a zero na arena de uma fenda lendária, você não perde mais a partida: o seu Pokémon desmaia, a fenda o puxa de volta e você reaparece no mapa com 30% do HP, sem a recompensa da fenda. O Revive fica guardado para depois. Ideia do @holyfield no mural de ideias!',
            en: 'If your HP hits zero in a legendary rift’s arena, the run is no longer over: your Pokémon faints, the rift pulls it back and you land on the map with 30% HP, without the rift’s reward. Your Revive stays in the Bag for later. An idea from @holyfield on the ideas board!',
            es: 'Si tu HP llega a cero en la arena de una grieta legendaria, ya no pierdes la partida: tu Pokémon se debilita, la grieta lo jala de vuelta y reapareces en el mapa con 30% de HP, sin la recompensa de la grieta. Tu Revive queda guardado para después. ¡Idea de @holyfield en el muro de ideas!',
          },
        ],
      },
      {
        title: { pt: 'Hall da Fama sem pedestais vazios', en: 'No more empty pedestals in the Hall of Fame', es: 'Salón de la Fama sin pedestales vacíos' },
        notes: [
          {
            pt: 'Aberto pelo Cartão de Treinador, o Hall da Fama deixava os pedestais das Lendas vazios. Agora os Pokémon sempre aparecem, e enquanto carregam uma Poké Ball balança no lugar deles. Se um não carregar, a Poké Ball fica lá em vez de um espaço em branco.',
            en: 'Opened from the Trainer Card, the Hall of Fame left the Legends’ pedestals empty. Now the Pokémon always show up, and a Poké Ball wobbles in their place while they load. If one doesn’t load, the Poké Ball stays instead of a blank space.',
            es: 'Abierto desde la Tarjeta de Entrenador, el Salón de la Fama dejaba vacíos los pedestales de las Leyendas. Ahora los Pokémon siempre aparecen, y mientras cargan una Poké Ball se balancea en su lugar. Si uno no carga, la Poké Ball se queda en vez de un espacio en blanco.',
          },
        ],
      },
      {
        title: { pt: 'Mural de ideias', en: 'Ideas board', es: 'Muro de ideas' },
        notes: [
          {
            pt: 'Agora você pode pedir o que quer ver no jogo! Toque em Ideias no menu principal (ou abra pokemonsurvivors.com/?ideias): dá para ler as ideias de todo mundo, votar a favor ou contra com uma conta e mandar as suas (até 3 por dia). As mais votadas entram na fila, e as que chegam ao jogo aparecem na aba Feitas.',
            en: 'Now you can ask for what you want to see in the game! Tap Ideas in the main menu (or open pokemonsurvivors.com/?ideias): read everyone’s ideas, vote them up or down with an account and send your own (up to 3 a day). The most voted go in the queue, and the ones that make it into the game show up in the Shipped tab.',
            es: '¡Ahora puedes pedir lo que quieres ver en el juego! Toca Ideas en el menú principal (o abre pokemonsurvivors.com/?ideias): lee las ideas de todos, vota a favor o en contra con una cuenta y envía las tuyas (hasta 3 por día). Las más votadas entran en la fila, y las que llegan al juego aparecen en la pestaña Hechas.',
          },
        ],
      },
      {
        title: { pt: 'O jogo reconhece o seu controle', en: 'The game recognizes your gamepad', es: 'El juego reconoce tu control' },
        notes: [
          {
            pt: 'Com mais de um controle ligado (Joy-Cons, um controle virtual), um botão segurado em um deles escondia o mesmo botão apertado no outro: o controle Xbox parecia não funcionar na tela de Controles. Agora cada controle conta sozinho.',
            en: 'With more than one gamepad on (Joy-Cons, a virtual controller), a button held on one hid the same button pressed on the other, so an Xbox controller seemed dead in the Controls screen. Now each gamepad counts on its own.',
            es: 'Con más de un control encendido (Joy-Cons, un control virtual), un botón presionado en uno escondía el mismo botón en el otro, y el control de Xbox parecía no funcionar en la pantalla de Controles. Ahora cada control cuenta por separado.',
          },
          {
            pt: 'A tela de Controles mostra o nome do controle conectado, ou o que fazer quando o navegador ainda não o vê, e os botões aparecem como no seu controle: A B X Y no Xbox, ✕ ○ □ △ no PlayStation e B A Y X no Nintendo. As setas ← → do direcional não aparecem mais como um traço.',
            en: 'The Controls screen names the gamepad connected, or says what to do while the browser doesn’t see it yet, and the buttons show as printed on your pad: A B X Y on Xbox, ✕ ○ □ △ on PlayStation and B A Y X on Nintendo. The D-pad’s ← → no longer show as a dash.',
            es: 'La pantalla de Controles muestra el nombre del control conectado, o qué hacer mientras el navegador todavía no lo ve, y los botones aparecen como en tu control: A B X Y en Xbox, ✕ ○ □ △ en PlayStation y B A Y X en Nintendo. Las flechas ← → de la cruceta ya no aparecen como un guion.',
          },
          {
            pt: 'Jogando com o controle, as dicas das telas e os botões do HUD mostram os botões do controle no lugar das teclas, e os atalhos que só existem no teclado saem da frente. Basta apertar uma tecla para voltar às dicas do teclado.',
            en: 'Playing with a gamepad, the screens’ hints and the HUD show its buttons instead of keys, and keyboard-only shortcuts step aside. Press any key to get the keyboard hints back.',
            es: 'Jugando con el control, las pistas de las pantallas y los botones del HUD muestran sus botones en lugar de las teclas, y los atajos que solo existen en el teclado se apartan. Presiona una tecla para volver a las pistas del teclado.',
          },
        ],
      },
      {
        title: { pt: 'Fim do rastro de imagens no celular', en: 'No more smeared images on phones', es: 'Adiós al rastro de imágenes en el celular' },
        notes: [
          {
            pt: 'Em partidas longas no celular, o navegador às vezes reinicia a placa de vídeo para liberar memória. Quando isso acontecia, o chão sumia e os Pokémon passavam a deixar rastros pela tela, até virar um borrão. Agora o jogo redesenha tudo na hora e a partida segue normal. Obrigado ao @franbarquero pelo vídeo!',
            en: 'In long runs on phones, the browser sometimes resets the graphics card to free memory. When that happened, the ground vanished and the Pokémon left trails across the screen until it all turned into a smear. Now the game redraws everything right away and the run goes on normally. Thanks to @franbarquero for the video!',
            es: 'En partidas largas en el celular, el navegador a veces reinicia la tarjeta gráfica para liberar memoria. Cuando pasaba, el suelo desaparecía y los Pokémon dejaban rastros por la pantalla hasta volverse un borrón. Ahora el juego vuelve a dibujar todo al instante y la partida sigue normal. ¡Gracias a @franbarquero por el video!',
          },
        ],
      },
      {
        title: { pt: 'Remapear com o controle', en: 'Remapping with a gamepad', es: 'Reasignar con el control' },
        notes: [
          {
            pt: 'Na tela de Controles, escolher uma ação com o botão A do controle ficava esperando uma tecla do teclado, e o controle parecia não ser detectado. Agora a troca aceita a tecla ou o botão que você apertar, venha do teclado ou do controle.',
            en: 'In the Controls screen, picking an action with the gamepad’s A button waited for a keyboard key, so the gamepad seemed undetected. Now it takes the key or button you press next, from the keyboard or the gamepad.',
            es: 'En la pantalla de Controles, elegir una acción con el botón A del control esperaba una tecla del teclado, y el control parecía no detectarse. Ahora acepta la tecla o el botón que presiones, del teclado o del control.',
          },
        ],
      },
      {
        title: { pt: 'Passeie com seu parceiro no menu', en: 'Take your partner for a walk in the menu', es: 'Pasea con tu compañero en el menú' },
        notes: [
          {
            pt: 'No menu principal, seu parceiro agora pula do palco e passeia pelo gramado: use WASD no computador, ou toque na grama (ou arraste, como no joystick) no celular. Os Pokémon selvagens que passam por ali respondem ao oi com o próprio grito e um balão: alguns pulam de alegria, outros rodopiam, os tímidos fogem e alguns ficam tão felizes que seguem você por um tempo. Depois de um descanso, o parceiro volta sozinho para o palco.',
            en: 'In the main menu, your partner now hops off its stage and walks around the meadow: use WASD on a computer, or tap the grass (or drag, like the joystick) on a phone. The wild Pokémon wandering by answer its hello with their cry and a speech bubble: some hop with joy, some twirl, shy ones run off, and some are so happy they follow you for a while. After a rest, your partner walks back to its stage on its own.',
            es: 'En el menú principal, tu compañero ahora salta del escenario y pasea por el prado: usa WASD en la computadora, o toca el pasto (o arrastra, como el joystick) en el celular. Los Pokémon salvajes que pasan responden al saludo con su grito y un globo: algunos saltan de alegría, otros giran, los tímidos huyen y algunos se ponen tan contentos que te siguen un rato. Después de descansar, tu compañero vuelve solo al escenario.',
          },
        ],
      },
      {
        title: { pt: 'Teclas WASD no lugar do joystick no computador', en: 'WASD keys instead of the joystick on computers', es: 'Teclas WASD en lugar del joystick en la computadora' },
        notes: [
          {
            pt: 'Com o joystick fixo ligado, o computador mostrava o joystick de toque no canto da tela. Agora, com mouse e teclado, esse canto mostra as teclas de movimento (WASD, ou as que você remapeou), meio transparentes, que acendem enquanto são apertadas. No celular, o joystick fixo continua igual.',
            en: 'With the fixed joystick on, computers showed the touch joystick in the corner of the screen. Now, with a mouse and keyboard, that corner shows the movement keys (WASD, or the ones you remapped), semi-transparent, lighting up while held. On phones, the fixed joystick stays the same.',
            es: 'Con el joystick fijo activado, la computadora mostraba el joystick táctil en la esquina de la pantalla. Ahora, con mouse y teclado, esa esquina muestra las teclas de movimiento (WASD, o las que remapeaste), semitransparentes, que se iluminan mientras las presionas. En el celular, el joystick fijo sigue igual.',
          },
        ],
      },
      {
        title: { pt: 'Deino chegou aos ovos', en: 'Deino hatches from eggs', es: 'Deino sale de los huevos' },
        notes: [
          {
            pt: 'Deino › Zweilous › Hydreigon é a nova família do Ovo ultra raro, ao lado de Dratini, Gible e Bagon: um dragão sombrio que morde com Crunch, bate forte desde o ovo e, com as três cabeças do Hydreigon, dispara um projétil a mais. São 53 famílias nos ovos e 80 Pokémon jogáveis.',
            en: 'Deino › Zweilous › Hydreigon is the new Ultra Rare Egg family, alongside Dratini, Gible and Bagon: a dark dragon that bites with Crunch, hits hard from the start and, with its three heads as Hydreigon, fires one more projectile. That makes 53 egg families and 80 playable Pokémon.',
            es: 'Deino › Zweilous › Hydreigon es la nueva familia del Huevo ultrarraro, junto a Dratini, Gible y Bagon: un dragón siniestro que muerde con Crunch, pega fuerte desde el huevo y, con las tres cabezas de Hydreigon, dispara un proyectil más. Son 53 familias en los huevos y 80 Pokémon jugables.',
          },
        ],
      },
      {
        title: { pt: 'Silhuetas na aba Ovos', en: 'Silhouettes in the Eggs tab', es: 'Siluetas en la pestaña Huevos' },
        notes: [
          {
            pt: 'Na escolha de parceiro, os Pokémon que ainda estão no ovo aparecem como uma silhueta preta no lugar do ovo, como no clássico "Quem é esse Pokémon?".',
            en: 'In the partner select, Pokémon still in their egg now show as a black silhouette instead of the egg, like the classic "Who\'s that Pokémon?".',
            es: 'En la selección de compañero, los Pokémon que siguen en su huevo aparecen como una silueta negra en lugar del huevo, como en el clásico "¿Quién es ese Pokémon?".',
          },
        ],
      },
      {
        title: { pt: 'Os apoiadores ganharam um Hall da Fama', en: 'Supporters got a Hall of Fame', es: 'Los patrocinadores tienen un Salón de la Fama' },
        notes: [
          {
            pt: 'A tela de Apoiadores virou o Hall da Fama: as Lendas (quem somou R$ 50 ou US$ 10) ficam em pedestais dourados sob um holofote, com o shiny que escolheram (ou o Pokémon que acompanham), e os outros apoiadores aparecem com seu avatar. Toque em qualquer um para ver o perfil.',
            en: 'The Supporters screen became the Hall of Fame: the Legends (R$ 50 or US$ 10 in all) stand on golden pedestals under a spotlight with the shiny they picked (or the Pokémon they walk with), and the other supporters show up with their avatar. Tap anyone to see their profile.',
            es: 'La pantalla de Patrocinadores se convirtió en el Salón de la Fama: las Leyendas (R$ 50 o US$ 10 en total) están en pedestales dorados bajo un reflector con el shiny que eligieron (o el Pokémon que los acompaña), y los demás patrocinadores aparecen con su avatar. Toca a cualquiera para ver su perfil.',
          },
          {
            pt: 'Embaixo (ou ao lado, na tela deitada) ficam as recompensas, todas cosméticas, e o botão Apoiar. Para quem já apoia, os mesmos ícones viram atalhos: escolher o shiny, o companheiro, a votação, resgatar um código e mostrar ou esconder seu nome.',
            en: 'Below (or beside it, on a wide screen) are the rewards, all cosmetic, and the Support button. If you already support the game, the same icons become shortcuts: pick your shiny, your companion, the poll, redeem a code and show or hide your name.',
            es: 'Abajo (o al lado, en pantalla horizontal) están las recompensas, todas cosméticas, y el botón Apoyar. Si ya apoyas el juego, los mismos íconos se vuelven atajos: elegir tu shiny, tu compañero, la votación, canjear un código y mostrar u ocultar tu nombre.',
          },
        ],
      },
      {
        title: { pt: 'Nova escolha de parceiro', en: 'A new partner select', es: 'Nueva selección de compañero' },
        notes: [
          {
            pt: 'Os 27 iniciais aparecem todos de uma vez, numa grade de 9 regiões por Planta, Fogo e Água, sem abas de região. Os Pokémon dos ovos ficam na aba Ovos, e os que você já chocou também aparecem embaixo da grade.',
            en: 'All 27 starters show at once, in a grid of 9 regions by Grass, Fire and Water, with no region tabs. Egg Pokémon live in the Eggs tab, and the ones you hatched also show under the grid.',
            es: 'Los 27 iniciales aparecen todos a la vez, en una cuadrícula de 9 regiones por Planta, Fuego y Agua, sin pestañas de región. Los Pokémon de los huevos están en la pestaña Huevos, y los que ya eclosionaste también aparecen debajo de la cuadrícula.',
          },
          {
            pt: 'O parceiro escolhido aparece com seu papel, os principais status e a linha evolutiva; golpes, especial e Megas ficam no botão de detalhes (no celular, uma folha que sobe de baixo). Bolsa, dificuldade e o botão Começar dividem uma barra só, e o Começar muda de cor com a dificuldade.',
            en: 'Your pick shows its role, main stats and evolution line; moves, special and Megas sit behind the details button (a sheet that slides up on phones). Bag, difficulty and the Start button share one bar, and Start changes color with the difficulty.',
            es: 'Tu elegido muestra su rol, sus stats principales y su línea evolutiva; los movimientos, el especial y las Megas están en el botón de detalles (en el celular, una hoja que sube desde abajo). Mochila, dificultad y el botón Empezar comparten una sola barra, y Empezar cambia de color con la dificultad.',
          },
          {
            pt: 'No celular, nada fica mais escondido embaixo dos botões: a lista rola acima da barra. Para abrir o Poké Mart, toque na carteira no topo.',
            en: 'On phones nothing hides under the buttons anymore: the list scrolls above the bar. To open the Poké Mart, tap the wallet at the top.',
            es: 'En el celular ya nada queda escondido debajo de los botones: la lista se desplaza arriba de la barra. Para abrir el Poké Mart, toca la cartera arriba.',
          },
        ],
      },
      {
        title: { pt: 'Um título novo: o lobby', en: 'A new title screen: the lobby', es: 'Un título nuevo: el lobby' },
        notes: [
          {
            pt: 'O menu em lista virou um lobby: seu último parceiro fica no meio do campo e o botão JOGAR abre a escolha de Pokémon com ele já selecionado (tocar no parceiro faz o mesmo). Pokédex, Ovos, Loja e Ranking ficam ao lado do JOGAR no computador e numa barra de abas embaixo no celular, com um aviso quando um ovo está pronto para chocar.',
            en: 'The list menu became a lobby: your last partner stands in the middle of the field and the PLAY button opens the Pokémon select with it already picked (tapping the partner does the same). Pokédex, Eggs, Shop and Ranking sit beside PLAY on computers and in a tab bar at the bottom on phones, with a badge when an egg is ready to hatch.',
            es: 'El menú en lista se volvió un lobby: tu último compañero queda en medio del campo y el botón JUGAR abre la elección de Pokémon con él ya seleccionado (tocar al compañero hace lo mismo). Pokédex, Huevos, Tienda y Ranking quedan junto a JUGAR en la computadora y en una barra de pestañas abajo en el celular, con un aviso cuando un huevo está listo para eclosionar.',
          },
          {
            pt: 'Os cards de Hoje mostram o dia de relance: o Surto do dia andando (normal e shiny), se você já jogou o Desafio do dia e com que tempo, e as missões de hoje com barra de progresso. O novo card dourado do Hall da Fama mostra quem apoia o jogo e quem entrou por último, e abre a tela de apoiadores.',
            en: "The Today cards show the day at a glance: the day's Outbreak walking (normal and shiny), whether you've played the Daily Challenge and your time, and today's missions with a progress bar. The new golden Hall of Fame card shows who supports the game and who joined last, and opens the supporters screen.",
            es: 'Las tarjetas de Hoy muestran el día de un vistazo: el Brote del día caminando (normal y shiny), si ya jugaste el Desafío del día y con qué tiempo, y las misiones de hoy con barra de progreso. La nueva tarjeta dorada del Salón de la Fama muestra quién apoya el juego y quién entró último, y abre la pantalla de apoyadores.',
          },
          {
            pt: 'No teclado e no controle, as setas andam por tudo do lobby e o Enter começa pelo JOGAR. Atalhos: X Pokédex, O Ovos, L Loja, R Ranking, M Missões, H Hall da Fama e C Cartão de Treinador. Como jogar agora é o ? no topo, ao lado dos Ajustes.',
            en: 'On keyboard and gamepad, the arrows move across the whole lobby and Enter starts on PLAY. Shortcuts: X Pokédex, O Eggs, L Shop, R Ranking, M Missions, H Hall of Fame and C Trainer Card. How to play is now the ? at the top, next to Settings.',
            es: 'En teclado y control, las flechas recorren todo el lobby y Enter empieza en JUGAR. Atajos: X Pokédex, O Huevos, L Tienda, R Ranking, M Misiones, H Salón de la Fama y C Tarjeta de Entrenador. Cómo jugar ahora es el ? de arriba, junto a Ajustes.',
          },
        ],
      },
      {
        title: { pt: 'Seu cartão de treinador e Ajustes em abas', en: 'Your Trainer Card and tabbed Settings', es: 'Tu tarjeta de entrenador y Ajustes en pestañas' },
        notes: [
          {
            pt: 'O título ganhou uma barra no topo: seu treinador à esquerda (com seu Pokémon, nome e título; o Poké Ball de convidado com "Entrar"), e sua carteira e a engrenagem dos Ajustes à direita. Toque no treinador para abrir o Cartão de Treinador, com partidas, vitórias, Pokédex, shinies, medalhas e fitas, e atalhos para editar o perfil, compartilhar o cartão, missões e conquistas.',
            en: 'The title got a bar on top: your trainer on the left (with your Pokémon, name and title; a guest gets a Poké Ball and "Sign in"), and your wallet and the Settings gear on the right. Tap the trainer to open your Trainer Card, with runs, wins, Pokédex, shinies, medals and ribbons, and shortcuts to edit your profile, share the card, and missions and achievements.',
            es: 'El título ganó una barra arriba: tu entrenador a la izquierda (con tu Pokémon, nombre y título; un invitado recibe una Poké Ball y "Entrar"), y tu cartera y el engranaje de Ajustes a la derecha. Toca al entrenador para abrir tu Tarjeta de Entrenador, con partidas, victorias, Pokédex, shinies, medallas y cintas, y atajos para editar el perfil, compartir la tarjeta, y misiones y logros.',
          },
          {
            pt: 'Os Ajustes agora têm abas: Som, Jogo, Controles e Sobre. A escolha de idioma (PT, EN, ES) foi para a aba Jogo, e os links de Legal e créditos e do GitHub foram para Sobre.',
            en: 'Settings now has tabs: Sound, Game, Controls and About. The language picker (PT, EN, ES) moved to the Game tab, and the Legal and credits and GitHub links moved to About.',
            es: 'Los Ajustes ahora tienen pestañas: Sonido, Juego, Controles y Acerca de. La elección de idioma (PT, EN, ES) pasó a la pestaña Juego, y los enlaces de Legal y créditos y de GitHub pasaron a Acerca de.',
          },
        ],
      },
      {
        title: { pt: 'Runs legítimas voltam ao ranking', en: 'Legit runs are back on the leaderboards', es: 'Las partidas legítimas vuelven al ranking' },
        notes: [
          {
            pt: 'Uma parte das runs era tirada do ranking na verificação mesmo sem nada de errado: quando o jogo subia de nível ou o Pokémon desmaiava num quadro em que o aparelho atrasava, o replay ganhava alguns instantes a mais e a re-simulação não chegava ao mesmo resultado. Isso acontecia mais em celulares. O jogo não grava mais esses instantes, o servidor passou a aceitar os replays antigos e as runs recusadas por isso foram verificadas de novo.',
            en: 'Some runs were dropped from the leaderboards at verification with nothing wrong: when a level-up or a faint landed on a frame where the device lagged, the replay got a few extra moments and the re-simulation didn\'t end where the run did. It happened more on phones. The game no longer records those moments, the server now accepts the older replays, and the runs turned away by it were checked again.',
            es: 'Una parte de las partidas salía del ranking en la verificación sin nada malo: cuando subías de nivel o el Pokémon se debilitaba en un cuadro en que el dispositivo se atrasaba, el replay ganaba unos instantes de más y la re-simulación no llegaba al mismo resultado. Pasaba más en celulares. El juego ya no graba esos instantes, el servidor ahora acepta los replays antiguos y las partidas rechazadas por eso se verificaron de nuevo.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-16',
    title: { pt: 'Desafio do dia e espanhol', en: 'Daily Challenge and Spanish', es: 'Desafío del día y español' },
    highlights: [
      { pt: 'Desafio do dia: a mesma partida para todo mundo, com fitas para os melhores.', en: 'Daily Challenge: the same run for everyone, with ribbons for the best.', es: 'Desafío del día: la misma partida para todos, con cintas para los mejores.' },
      { pt: 'O jogo agora fala espanhol.', en: 'The game now speaks Spanish.', es: '¡El juego ahora habla español!' },
      { pt: 'Mais 11 Megas, de Mega Pidgeot a Mega Salamence.', en: '11 more Megas, from Mega Pidgeot to Mega Salamence.', es: '11 Megas más, de Mega Pidgeot a Mega Salamence.' },
      { pt: 'Troque as teclas e os botões do controle como quiser.', en: 'Remap your keys and gamepad buttons however you like.', es: 'Cambia las teclas y los botones del control como quieras.' },
      { pt: 'Doe por Pix ou cartão e ganhe recompensas cosméticas.', en: 'Donate by card or Pix and get cosmetic rewards.', es: 'Dona con tarjeta o Pix y recibe recompensas cosméticas.' },
    ],
    changes: [
      {
        title: { pt: 'Runs longas no modo sem fim entram no ranking', en: 'Long endless runs make the leaderboards', es: 'Las partidas largas del modo sin fin entran al ranking' },
        notes: [
          {
            pt: 'Runs de mais de uma hora no modo sem fim eram recusadas pelo ranking: o replay passava do tamanho aceito e a quantidade de derrotados parecia alta demais. Agora o limite de derrotados cresce com o tempo de partida e o replay pode ser bem maior, então as runs mais longas também contam.',
            en: 'Endless runs longer than an hour were turned away by the leaderboards: the replay was over the accepted size and the number of faints looked too high. Now the faint limit grows with the run time and the replay can be much larger, so the longest runs count too.',
            es: 'Las partidas de más de una hora en el modo sin fin eran rechazadas por el ranking: el replay superaba el tamaño aceptado y la cantidad de derrotados parecía demasiado alta. Ahora el límite de derrotados crece con el tiempo de partida y el replay puede ser mucho más grande, así que las partidas más largas también cuentan.',
          },
        ],
      },
      {
        title: { pt: 'Troque as teclas e os botões do controle', en: 'Remap your keys and gamepad buttons', es: 'Cambia las teclas y los botones del control' },
        notes: [
          {
            pt: 'Em Ajustes → Controles → Teclado e controle, cada ação (andar nas quatro direções, especial, Mega, bote, pausar, confirmar e voltar) tem uma tecla e um botão do controle que você escolhe: aperte a nova tecla ou botão, e o Esc cancela. Se ela já estiver em uso, as duas ações trocam e o jogo avisa. Restaurar padrão volta tudo como era.',
            en: 'In Settings → Controls → Keyboard and gamepad, every action (moving in the four directions, special, Mega, lunge, pause, confirm and back) has a key and a gamepad button of your choice: press the new key or button, and Esc cancels. If it is already taken, the two actions swap and the game tells you. Restore defaults puts everything back.',
            es: 'En Ajustes → Controles → Teclado y control, cada acción (moverse en las cuatro direcciones, especial, Mega, embestida, pausa, confirmar y volver) tiene una tecla y un botón del control que tú eliges: presiona la nueva tecla o botón, y Esc cancela. Si ya está en uso, las dos acciones se intercambian y el juego te avisa. Restaurar valores lo deja todo como antes.',
          },
          {
            pt: 'O controle agora também move o Pokémon na partida, pelo D-pad ou pelo analógico esquerdo.',
            en: 'The gamepad now moves your Pokémon in a run too, with the D-pad or the left stick.',
            es: 'El control ahora también mueve al Pokémon durante la partida, con el D-pad o el stick izquierdo.',
          },
        ],
      },
      {
        title: { pt: 'Recompensas para quem apoia', en: 'Rewards for supporters', es: 'Recompensas para quien apoya' },
        notes: [
          {
            pt: 'Doar com uma conta agora traz um agradecimento no jogo, como Presente Misterioso: o título e a moldura Apoiador(a), um selo ♥ ao lado do seu @ no ranking e no perfil, um shiny à sua escolha (qualquer inicial ou família dos ovos, que vem junto), um companheiro que te segue nas partidas, seu nome no mural e nos agradecimentos da vitória e voto no próximo Pokémon dos ovos. Com R$ 50 ou US$ 10 somados, vira Ouro: fundo, papel de parede e selo dourados. Tudo cosmético, nada muda uma partida.',
            en: 'Donating with an account now brings a thank-you in the game, as a Mystery Gift: the Supporter title and card frame, a ♥ badge by your @ on the ranking and your profile, a shiny of your choice (any starter, or an egg family, which comes with it), a companion that follows you in runs, your name on the wall and in the victory thanks, and a vote on the next egg Pokémon. R$ 50 or US$ 10 in all makes it Gold: a golden background, wallpaper and badge. All cosmetic, nothing changes a run.',
            es: 'Donar con una cuenta ahora trae un agradecimiento en el juego, como Regalo Misterioso: el título y el marco Patrocinador(a), un sello ♥ junto a tu @ en el ranking y en tu perfil, un shiny a tu elección (cualquier inicial o familia de huevo, que viene con él), un compañero que te sigue en las partidas, tu nombre en el mural y en los agradecimientos de la victoria y voto en el próximo Pokémon de los huevos. Con R$ 50 o US$ 10 en total, pasa a Oro: fondo, fondo de la caja y sello dorados. Todo cosmético, nada cambia una partida.',
          },
          {
            pt: 'Na página Apoie o projeto, informe seu @ para as recompensas irem direto para a sua conta (ou para a de um amigo). Sem @, você recebe um código para resgatar no jogo, no ♥ do título.',
            en: 'On the Support the project page, enter your @ so the rewards go straight to your account (or a friend\'s). Without one, you get a code to redeem in the game, under the ♥ on the title.',
            es: 'En la página Apoya el proyecto, escribe tu @ para que las recompensas vayan directo a tu cuenta (o a la de un amigo). Sin @, recibes un código para canjear en el juego, en el ♥ del título.',
          },
        ],
      },
      {
        title: { pt: 'Doe por Pix', en: 'Donate from anywhere, Pix included', es: 'Dona desde cualquier país, también con Pix' },
        notes: [
          {
            pt: 'O Ko-fi não aceitava vários cartões, inclusive brasileiros. As doações agora têm uma página própria: do Brasil, por Pix ou cartão em reais (AbacatePay), com valores prontos ou o valor que você quiser; de outros países, com cartão, Apple Pay ou Google Pay em dólares (Stripe). A página sugere o jeito certo pelo fuso horário do aparelho, não pelo idioma, e você pode escolher o outro. Doar continua não dando nada dentro do jogo.',
            en: "Ko-fi turned down many cards, Brazilian ones included. Donations now have their own page: from outside Brazil, by card, Apple Pay or Google Pay in US dollars (Stripe); from Brazil, by Pix or card in reais (AbacatePay), with preset amounts or any amount you like. The page suggests the right way from your device's time zone, not its language, and you can always pick the other. Donating still gives nothing in the game.",
            es: 'Ko-fi rechazaba muchas tarjetas, incluso las brasileñas. Las donaciones ahora tienen su propia página: desde fuera de Brasil, con tarjeta, Apple Pay o Google Pay en dólares (Stripe); desde Brasil, con Pix o tarjeta en reales (AbacatePay), con montos listos o el que quieras. La página sugiere la forma correcta según la zona horaria del dispositivo, no el idioma, y siempre puedes elegir la otra. Donar sigue sin dar nada dentro del juego.',
          },
        ],
      },
      {
        title: { pt: 'O ímã não deixa mais nada orbitando', en: 'The magnet no longer leaves pickups orbiting', es: 'El imán ya no deja nada orbitando' },
        notes: [
          {
            pt: 'Exp. Candy, moedas e itens puxados pelo ímã às vezes ficavam girando em volta do seu Pokémon sem nunca chegar. Agora eles vêm direto até você, mesmo correndo em círculos. Valeu pelo aviso!',
            en: 'Exp. Candy, coins and items pulled in by the magnet could get stuck circling your Pokémon without ever landing. Now they come straight to you, even while you run in circles. Thanks for the report!',
            es: 'Los Exp. Candy, las monedas y los objetos atraídos por el imán a veces se quedaban girando alrededor de tu Pokémon sin llegar nunca. Ahora vienen directo a ti, incluso si corres en círculos. ¡Gracias por el aviso!',
          },
        ],
      },
      {
        title: { pt: 'Joystick fixo no celular', en: 'Fixed joystick on phones', es: 'Joystick fijo en el celular' },
        notes: [
          {
            pt: 'Os Ajustes ganharam uma seção Controles. Nela, o joystick de toque pode continuar seguindo o dedo (o padrão) ou ficar fixo no canto inferior esquerdo, sempre no mesmo lugar e com a base à mostra.',
            en: 'Settings have a new Controls section. There, the touch joystick can keep following your finger (the default) or stay fixed in the bottom-left corner, always in the same spot with its base showing.',
            es: 'Los Ajustes tienen una nueva sección Controles. Ahí, el joystick táctil puede seguir tu dedo (lo predeterminado) o quedarse fijo en la esquina inferior izquierda, siempre en el mismo lugar y con la base a la vista.',
          },
        ],
      },
      {
        title: { pt: 'Apoie o projeto no Ko-fi', en: 'Support the project on Ko-fi', es: 'Apoya el proyecto en Ko-fi' },
        notes: [
          {
            pt: 'O jogo continua gratuito e sem nada à venda. Quem quiser ajudar a manter os servidores agora pode doar no Ko-fi (cartão, PayPal, Apple Pay e Google Pay, de qualquer país), pelo botão no canto superior direito do título e da escolha de Pokémon, na tela de vitória e no rodapé do site. Doar não dá nada dentro do jogo.',
            en: 'The game stays free, with nothing for sale. If you want to help keep the servers running, you can now donate on Ko-fi (card, PayPal, Apple Pay and Google Pay, from any country), from the button in the top-right corner of the title and Pokémon select screens, on the victory screen and in the site footer. Donating gives nothing in the game.',
            es: 'El juego sigue siendo gratis y sin nada a la venta. Si quieres ayudar a mantener los servidores, ahora puedes donar en Ko-fi (tarjeta, PayPal, Apple Pay y Google Pay, desde cualquier país), con el botón en la esquina superior derecha del título y de la elección de Pokémon, en la pantalla de victoria y al pie del sitio. Donar no da nada dentro del juego.',
          },
        ],
      },
      {
        title: { pt: 'Sem perder a partida por engano', en: 'No more losing a run by accident', es: 'Ya no pierdes la partida por error' },
        notes: [
          {
            pt: 'Fechar ou recarregar a aba no meio de uma partida (pausada ou escolhendo um golpe também) agora pede confirmação antes. Nos menus e nos resultados, nada muda. No iPhone e no iPad, o Safari não mostra esse aviso.',
            en: 'Closing or reloading the tab in the middle of a run (paused or picking a move too) now asks first. Menus and the results screen are unchanged. On iPhone and iPad, Safari does not show this prompt.',
            es: 'Cerrar o recargar la pestaña en medio de una partida (en pausa o eligiendo un movimiento también) ahora pide confirmación antes. En los menús y en los resultados, nada cambia. En iPhone y iPad, Safari no muestra este aviso.',
          },
        ],
      },
      {
        title: { pt: 'O jogo agora fala espanhol', en: 'The game now speaks Spanish', es: '¡El juego ahora habla español!' },
        notes: [
          {
            pt: 'Espanhol (América Latina) é o terceiro idioma: o jogo inteiro, o Pokédex, o guia e estas novidades. Quem usa o navegador em espanhol já começa nele, e dá para trocar no título (PT | EN | ES, ou a tecla I) e nos Ajustes.',
            en: 'Spanish (Latin America) is the third language: the whole game, the Pokédex, the guide and this changelog. Browsers set to Spanish start in it, and you can switch on the title screen (PT | EN | ES, or the I key) and in Settings.',
            es: 'El español (Latinoamérica) es el tercer idioma: todo el juego, la Pokédex, la guía y estas novedades. Si tu navegador está en español, el juego ya empieza así, y puedes cambiarlo en el título (PT | EN | ES, o la tecla I) y en Ajustes.',
          },
          {
            pt: 'O jogo em espanhol tem o seu próprio endereço, pokemonsurvivors.com/es/, para compartilhar com os amigos.',
            en: 'The Spanish game has its own address, pokemonsurvivors.com/es/, to share with friends.',
            es: 'El juego en español tiene su propia dirección, pokemonsurvivors.com/es/, para compartir con tus amigos.',
          },
        ],
      },
      {
        title: { pt: 'Mais 11 Megas para as famílias da Gen 1 à 3', en: '11 more Megas for the Gen 1–3 families', es: '11 Megas más para las familias de la Gen 1 a la 3' },
        notes: [
          {
            pt: 'Toda família de ovo que tem Mega Evolução agora Mega Evolui: chegam Mega Pidgeot, Gyarados, Ampharos, Scizor, Houndoom, Aggron, Manectric, Altaria, Banette, Glalie e Salamence, cada uma com status, especial, habilidade e grito próprios. São 37 Megas em 33 linhagens.',
            en: 'Every egg family with a Mega Evolution can now Mega Evolve: Mega Pidgeot, Gyarados, Ampharos, Scizor, Houndoom, Aggron, Manectric, Altaria, Banette, Glalie and Salamence join, each with its own stats, special, ability and cry. That makes 37 Megas across 33 lines.',
            es: 'Toda familia de huevo que tiene Megaevolución ahora megaevoluciona: llegan Mega Pidgeot, Gyarados, Ampharos, Scizor, Houndoom, Aggron, Manectric, Altaria, Banette, Glalie y Salamence, cada una con sus propias estadísticas, especial, habilidad y grito. Son 37 Megas en 33 líneas evolutivas.',
          },
          {
            pt: 'Destaques: Mega Scizor (Technician) ganha uma investida em cadeia de aço com recarga curta, Mega Manectric (Intimidate) desacelera quem chega perto e corre deixando faíscas, e Mega Altaria, Glalie e Salamence reforçam os golpes Normal junto com os de Fada, Gelo e Voador. Houndoom, Manectric, Altaria, Banette e Glalie já aparecem com o sprite da forma Mega.',
            en: 'Highlights: Mega Scizor (Technician) gets a steel chain dash on a short cooldown, Mega Manectric (Intimidate) slows whoever comes close and runs leaving sparks behind, and Mega Altaria, Glalie and Salamence power up Normal moves along with Fairy, Ice and Flying ones. Houndoom, Manectric, Altaria, Banette and Glalie already show their Mega sprite.',
            es: 'Destacados: Mega Scizor (Technician) gana una embestida en cadena de acero con poco tiempo de recarga, Mega Manectric (Intimidate) ralentiza a quien se acerca y corre dejando chispas, y Mega Altaria, Glalie y Salamence potencian los movimientos de tipo Normal junto con los de Hada, Hielo y Volador. Houndoom, Manectric, Altaria, Banette y Glalie ya aparecen con el sprite de su forma Mega.',
          },
        ],
      },
      {
        title: { pt: 'Competir: Desafio do dia e fitas', en: 'Compete: the Daily Challenge and ribbons', es: 'Competir: Desafío del día y cintas' },
        notes: [
          {
            pt: 'Desafio do dia: uma partida por dia igual para todo mundo, com a mesma semente, o mesmo Pokémon (pode ser até uma família de ovo que você ainda não chocou) e a mesma dificuldade, sem melhorias da Poké Mart, Isca, Incenso ou Amuleto Brilhante. O surto do dia continua valendo. Fica no menu do título, com a contagem para o próximo.',
            en: "Daily Challenge: one run a day that is the same for everyone, with the same seed, the same Pokémon (even an egg family you haven't hatched yet) and the same difficulty, with no Poké Mart upgrades, Lure, Incense or Shiny Charm. Today's outbreak is still on. It's on the title menu, with a countdown to the next one.",
            es: 'Desafío del día: una partida al día igual para todo el mundo, con la misma semilla, el mismo Pokémon (puede ser hasta una familia de huevo que todavía no eclosionaste) y la misma dificultad, sin mejoras de la Poké Mart, Cebo, Incienso ni Amuleto Iris. El brote del día sigue activo. Está en el menú del título, con la cuenta regresiva para el próximo.',
          },
          {
            pt: 'Só a sua primeira partida terminada do dia é a tentativa oficial e entra no ranking do desafio, que ganhou uma aba no Ranking (hoje e ontem). As outras são treino. O fim da partida mostra a sua posição, e o cartão para compartilhar também.',
            en: 'Only your first finished run of the day is the official attempt and goes on the challenge ranking, which has its own tab in the Ranking (today and yesterday). The rest are practice. The end of the run shows your place, and so does the card you share.',
            es: 'Solo tu primera partida terminada del día es el intento oficial y entra en el ranking del desafío, que ahora tiene su propia pestaña en el Ranking (hoy y ayer). Las demás son de práctica. El final de la partida muestra tu posición, y la tarjeta para compartir también.',
          },
          {
            pt: 'Fitas: depois que o dia fecha, todo mundo no ranking do desafio ganha uma fita como Presente Misterioso, de ouro para os 10% melhores, de prata para a metade de cima e de bronze para quem participou. Elas aparecem no seu perfil e no Cartão de Treinador.',
            en: 'Ribbons: once the day closes, everyone on the challenge ranking gets a ribbon as a Mystery Gift, gold for the top 10%, silver for the top half and bronze for taking part. They show on your profile and Trainer Card.',
            es: 'Cintas: cuando cierra el día, todos los del ranking del desafío reciben una cinta como Regalo Misterioso, de oro para el 10% mejor, de plata para la mitad de arriba y de bronce para quien participó. Aparecen en tu perfil y en la Tarjeta de Entrenador.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-15',
    title: { pt: 'Megas e lendários', en: 'Megas and legendaries', es: 'Megas y legendarios' },
    highlights: [
      { pt: 'Mega Evolução: 26 Megas, ganhas vencendo os lendários das fendas.', en: 'Mega Evolution: 26 Megas, earned by beating the rift legendaries.', es: 'Megaevolución: 26 Megas, que se ganan venciendo a los legendarios de las grietas.' },
      { pt: 'Feras de Johto e Regis de Hoenn como chefes, e uma arena para cada lendário.', en: "Johto's beasts and Hoenn's Regis as bosses, and an arena for each legendary.", es: 'Las bestias de Johto y los Regis de Hoenn como jefes, y una arena para cada legendario.' },
      { pt: '26 famílias novas nos ovos, e Kanto, Johto e Hoenn completos na horda.', en: '26 new egg families, and Kanto, Johto and Hoenn complete in the horde.', es: '26 familias nuevas en los huevos, y Kanto, Johto y Hoenn completos en la horda.' },
      { pt: 'O mapa ganhou relevo: pedras, bosques, montanhas, torres e lagos.', en: 'The map got terrain: rocks, woods, mountains, towers and lakes.', es: 'El mapa ganó relieve: rocas, bosques, montañas, torres y lagos.' },
      { pt: 'Surto do dia, Poké Mart nova e um cartão para compartilhar a sua partida.', en: "Today's outbreak, a new Poké Mart and a card to share your run.", es: 'Brote del día, una Poké Mart nueva y una tarjeta para compartir tu partida.' },
    ],
    changes: [
      {
        title: {
          pt: 'Traga amigos: convites, Presente Misterioso e Munchlax',
          en: 'Bring friends: invites, Mystery Gifts and Munchlax',
          es: 'Trae amigos: invitaciones, Regalo Misterioso y Munchlax',
        },
        notes: [
          {
            pt: 'Convide amigos: todo link que você compartilha leva o seu nome. Quem chega por ele vê "Fulano te convidou!" na tela de título, e ao criar a conta ganha um Ovo da Amizade. Vocês dois passam a se seguir.',
            en: 'Invite friends: every link you share carries your name. Whoever lands through it sees "So-and-so invited you!" on the title screen, and gets a Friendship Egg on signing up. You two follow each other.',
            es: 'Invita a tus amigos: cada enlace que compartes lleva tu nombre. Quien llega por él ve "¡Fulano te invitó!" en la pantalla de título y, al crear su cuenta, recibe un Huevo de la Amistad. Ustedes dos pasan a seguirse.',
          },
          {
            pt: 'Quando o amigo joga 3 partidas verificadas no ranking, o convite conta para você e chega um Presente Misterioso: com 1 amigo, um Ovo da Amizade; com 3, o título Embaixador(a) e uma moldura exclusiva para o cartão; com 10, um Munchlax shiny. O seu perfil mostra quantos amigos você trouxe.',
            en: 'Once your friend plays 3 verified ranked runs, the invite counts for you and a Mystery Gift arrives: at 1 friend, a Friendship Egg; at 3, the Ambassador title and an exclusive card frame; at 10, a shiny Munchlax. Your profile shows how many friends you brought.',
            es: 'Cuando tu amigo juega 3 partidas verificadas en el ranking, la invitación cuenta para ti y llega un Regalo Misterioso: con 1 amigo, un Huevo de la Amistad; con 3, el título Embajador(a) y un marco exclusivo para la tarjeta; con 10, un Munchlax shiny. Tu perfil muestra cuántos amigos trajiste.',
          },
          {
            pt: 'Família nova: Munchlax, que evolui em Snorlax no Nv 20. Um tanque guloso, com muita vida, defesa e regeneração, que abre caminho com Earthquake. Só sai do Ovo da Amizade.',
            en: 'New family: Munchlax, which evolves into Snorlax at Lv 20. A hungry tank with lots of HP, defense and regen that clears the way with Earthquake. It only hatches from the Friendship Egg.',
            es: 'Familia nueva: Munchlax, que evoluciona a Snorlax en el Nv. 20. Un tanque glotón, con mucha vida, defensa y regeneración, que abre camino con Earthquake. Solo sale del Huevo de la Amistad.',
          },
        ],
      },
      {
        title: { pt: 'Hoje tem: Surto do dia e Poké Mart nova', en: "Today's outbreak and a new Poké Mart", es: 'Brote del día y una Poké Mart nueva' },
        notes: [
          {
            pt: 'Surto do dia: todo dia (no horário de Brasília) uma espécie selvagem toma conta de todas as partidas, a mesma para todo mundo. Ela é o Pokémon mais comum da partida do começo ao fim, e por isso o shiny dela aparece umas duas vezes por partida. A tela de título mostra quem é o surto de hoje, e uma missão diária nova pede para derrotar os Pokémon do surto.',
            en: "Today's outbreak: every day (Brasília time) one wild species takes over every run, the same for everyone. It's the most common Pokémon of the run from start to finish, so its shiny shows up about twice a run. The title screen shows today's outbreak, and a new daily mission asks you to defeat it.",
            es: 'Brote del día: cada día (en hora de Brasilia) una especie salvaje se adueña de todas las partidas, la misma para todo el mundo. Es el Pokémon más común de la partida de principio a fin, y por eso su shiny aparece unas dos veces por partida. La pantalla de título muestra cuál es el brote de hoy, y una misión diaria nueva pide derrotar a los Pokémon del brote.',
          },
          {
            pt: 'A Poké Mart ganhou três prateleiras. Melhorias tem o novo Amuleto Brilhante (Shiny Charm): três níveis que levam a chance de shiny selvagem de 1/450 a 1/225. O Balcão do dia muda à meia-noite, igual para todos, com estoque limitado: Isca (shinies 2× mais comuns na próxima partida), Incenso (chance de ovo 2× maior), um ovo à venda e um item em promoção. Estilo vende molduras do cartão (Poké, Great, Ultra e Master Ball), fundos dos cinco lugares do jogo e papéis de parede para a Caixa do PC.',
            en: "The Poké Mart has three shelves now. Upgrades has the new Shiny Charm: three levels that take the wild shiny odds from 1/450 to 1/225. Today's counter turns over at midnight, the same for everyone, with a daily stock: Lure (shinies twice as common next run), Incense (eggs twice as likely), an egg for sale and one item on sale. Style sells card frames (Poké, Great, Ultra and Master Ball), backgrounds from the game's five places and PC Box wallpapers.",
            es: 'La Poké Mart ahora tiene tres estantes. Mejoras tiene el nuevo Amuleto Iris (Shiny Charm): tres niveles que llevan la probabilidad de shiny salvaje de 1/450 a 1/225. El Mostrador del día cambia a medianoche, igual para todos, con existencias limitadas: Cebo (shinies 2× más comunes en la próxima partida), Incienso (probabilidad de huevo 2× mayor), un huevo a la venta y un objeto en oferta. Estilo vende marcos para la tarjeta (Poké, Great, Ultra y Master Ball), fondos de los cinco lugares del juego y fondos de pantalla para la Caja del PC.',
          },
          {
            pt: 'Isca e Incenso vão para a Bolsa. Na escolha do Pokémon, ligue o que quiser usar (teclas C e V) e ele é gasto quando a partida começa. Algumas missões agora pagam uma Isca ou um Incenso junto com os ₽.',
            en: 'Lures and Incenses go into the Bag. On the select screen, turn on what you want to use (C and V keys) and it gets used up as the run starts. Some missions now pay a Lure or an Incense on top of the ₽.',
            es: 'El Cebo y el Incienso van a la Mochila. En la selección de Pokémon, activa lo que quieras usar (teclas C y V) y se gasta cuando empieza la partida. Algunas misiones ahora pagan un Cebo o un Incienso junto con los ₽.',
          },
          {
            pt: 'No celular, os botões redondos da partida (especial, Mega e bote) não ficam mais por cima dos botões da tela de resultados e dos menus.',
            en: "On phones, the run's round buttons (special, Mega and lunge) no longer sit on top of the results screen's and the menus' buttons.",
            es: 'En el celular, los botones redondos de la partida (especial, Mega y embestida) ya no quedan encima de los botones de la pantalla de resultados ni de los menús.',
          },
        ],
      },
      {
        title: { pt: 'Mostre sua coleção', en: 'Show off your collection', es: 'Muestra tu colección' },
        notes: [
          {
            pt: 'Nova tela de resultados com o botão Compartilhar: o jogo desenha um cartão da run em pixel art, com o seu Pokémon, o tempo, o nível, os shinies que você pegou e os lendários que venceu. No celular ele abre o compartilhar do sistema; no computador, copia a imagem.',
            en: 'The results screen has a new Share button: the game draws a pixel art card of your run, with your Pokémon, time, level, the shinies you caught and the legendaries you beat. On phones it opens the share sheet; on computers it copies the image.',
            es: 'Nueva pantalla de resultados con el botón Compartir: el juego dibuja una tarjeta de la partida en pixel art, con tu Pokémon, el tiempo, el nivel, los shinies que atrapaste y los legendarios que venciste. En el celular abre el menú de compartir del sistema; en la computadora, copia la imagen.',
          },
          {
            pt: 'Caixa do PC: todo shiny que você pegou, em caixas de 30 como no PC dos jogos, com cada um se mexendo. Abra pela Pokédex. De lá (ou do seu perfil) sai o Cartão de Treinador, com suas medalhas, sua Pokédex, seu recorde e seus melhores shinies.',
            en: 'PC Box: every shiny you caught, in boxes of 30 like the PC in the games, each one moving. Open it from the Pokédex. From there (or your profile) comes your Trainer Card, with your medals, Pokédex, best time and best shinies.',
            es: 'Caja del PC: todos los shinies que atrapaste, en cajas de 30 como en el PC de los juegos, cada uno moviéndose. Ábrela desde la Pokédex. Desde ahí (o desde tu perfil) sale la Tarjeta de Entrenador, con tus medallas, tu Pokédex, tu récord y tus mejores shinies.',
          },
          {
            pt: 'Tirou o seu inicial shiny (a chance de 1 em 64)? Agora ele fica liberado para sempre: na seleção, escolha Normal ou Shiny (tecla Z).',
            en: 'Rolled your starter shiny (the 1 in 64 chance)? It now stays unlocked for good: on the select screen, pick Normal or Shiny (Z key).',
            es: '¿Te salió tu inicial shiny (la probabilidad de 1 en 64)? Ahora queda desbloqueado para siempre: en la selección, elige Normal o Shiny (tecla Z).',
          },
        ],
      },
      {
        title: {
          pt: '26 famílias de Kanto, Johto e Hoenn nos ovos',
          en: '26 Kanto, Johto and Hoenn families in eggs',
          es: '26 familias de Kanto, Johto y Hoenn en los huevos',
        },
        notes: [
          {
            pt: 'Os ovos agora podem chocar 26 famílias novas da Gen 1 à 3, 51 no total (78 Pokémon jogáveis). Comuns: Pidgey, Zubat, Poliwag, Geodude, Mareep, Azurill, Shroomish, Swinub e Snorunt. Raros: Growlithe, Vulpix, Cubone, Scyther, Magikarp, Horsea, Kabuto, Houndour, Teddiursa, Aron, Trapinch, Swablu, Electrike e Shuppet. Ultra raros: Bagon, Slakoth e Feebas.',
            en: 'Eggs can now hatch 26 new families from Gen 1 to 3, 51 in all (78 playable Pokémon). Common: Pidgey, Zubat, Poliwag, Geodude, Mareep, Azurill, Shroomish, Swinub and Snorunt. Rare: Growlithe, Vulpix, Cubone, Scyther, Magikarp, Horsea, Kabuto, Houndour, Teddiursa, Aron, Trapinch, Swablu, Electrike and Shuppet. Ultra rare: Bagon, Slakoth and Feebas.',
            es: 'De los huevos ahora pueden salir 26 familias nuevas de la Gen 1 a la 3, 51 en total (78 Pokémon jugables). Comunes: Pidgey, Zubat, Poliwag, Geodude, Mareep, Azurill, Shroomish, Swinub y Snorunt. Raros: Growlithe, Vulpix, Cubone, Scyther, Magikarp, Horsea, Kabuto, Houndour, Teddiursa, Aron, Trapinch, Swablu, Electrike y Shuppet. Ultra raros: Bagon, Slakoth y Feebas.',
          },
          {
            pt: 'Cada uma tem seus status, golpe inicial e golpes. Magikarp e Feebas começam fraquíssimos e viram Gyarados e Milotic; Slakoth é lento para agir, mas bate muito forte. Swinub vai até Mamoswine (o único da Gen 4), para a linha ficar completa.',
            en: 'Each has its own stats, starting move and moves. Magikarp and Feebas start out very weak and become Gyarados and Milotic; Slakoth is slow to act but hits very hard. Swinub goes all the way to Mamoswine (the only Gen 4 member), so the line is complete.',
            es: 'Cada una tiene sus estadísticas, movimiento inicial y movimientos. Magikarp y Feebas empiezan debilísimos y se convierten en Gyarados y Milotic; Slakoth es lento para actuar, pero pega muy fuerte. Swinub llega hasta Mamoswine (el único de la Gen 4), para que la línea quede completa.',
          },
          {
            pt: 'A caixa de ovos na escolha do Pokémon agora rola por dentro e mostra mais colunas, para caber todo mundo também no celular.',
            en: 'The egg box on the Pokémon select now scrolls on its own and shows more columns, so everyone fits on phones too.',
            es: 'La caja de huevos de la selección de Pokémon ahora se desplaza por dentro y muestra más columnas, para que quepan todos también en el celular.',
          },
        ],
      },
      {
        title: { pt: 'Golpes de Gelo, Pedra, Inseto e Dragão', en: 'Ice, Rock, Bug and Dragon moves', es: 'Movimientos de Hielo, Roca, Bicho y Dragón' },
        notes: [
          {
            pt: 'Quatro golpes novos para os tipos que não tinham um: Ice Shard (estilhaços que se cravam no chão e desaceleram quem pisa), Rock Tomb (pedregulhos que caem nos inimigos mais próximos), Pin Missile (agulhas que fazem a curva até o alvo) e Dragon Breath (um cone de fogo dracônico).',
            en: 'Four new moves for the types that had none: Ice Shard (shards that stick in the ground and slow whoever steps on them), Rock Tomb (boulders that drop on the nearest foes), Pin Missile (needles that curve into their target) and Dragon Breath (a cone of dragon fire).',
            es: 'Cuatro movimientos nuevos para los tipos que no tenían uno: Ice Shard (esquirlas que se clavan en el suelo y ralentizan a quien las pisa), Rock Tomb (rocas que caen sobre los enemigos más cercanos), Pin Missile (agujas que hacen una curva hasta el objetivo) y Dragon Breath (un cono de fuego dracónico).',
          },
          {
            pt: 'Cada um evolui com seu item: Ice Shard + Never-Melt Ice vira Blizzard, Rock Tomb + Hard Stone vira Stone Edge, Pin Missile + Silver Powder vira Megahorn e Dragon Breath + Dragon Fang vira Outrage.',
            en: 'Each one evolves with its item: Ice Shard + Never-Melt Ice becomes Blizzard, Rock Tomb + Hard Stone becomes Stone Edge, Pin Missile + Silver Powder becomes Megahorn and Dragon Breath + Dragon Fang becomes Outrage.',
            es: 'Cada uno evoluciona con su objeto: Ice Shard + Never-Melt Ice se vuelve Blizzard, Rock Tomb + Hard Stone se vuelve Stone Edge, Pin Missile + Silver Powder se vuelve Megahorn y Dragon Breath + Dragon Fang se vuelve Outrage.',
          },
          {
            pt: 'Spheal, Rockruff, Larvitar, Grubbin, Larvesta, Noibat, Dratini, Gible e Dreepy agora podem aprendê-los.',
            en: 'Spheal, Rockruff, Larvitar, Grubbin, Larvesta, Noibat, Dratini, Gible and Dreepy can now learn them.',
            es: 'Spheal, Rockruff, Larvitar, Grubbin, Larvesta, Noibat, Dratini, Gible y Dreepy ahora pueden aprenderlos.',
          },
        ],
      },
      {
        title: { pt: 'Os lendários da Gen 1 à 3', en: 'The legendaries of Gens 1 to 3', es: 'Los legendarios de la Gen 1 a la 3' },
        notes: [
          {
            pt: 'As aves de Kanto agora dividem os horários das 7:00, 9:30 e 12:00 com as feras de Johto (Raikou, Entei e Suicune) e os Regis de Hoenn (Regirock, Regice e Registeel). Cada partida sorteia um trio, e cada um tem ataques próprios: Raikou deixa estática por onde corre, Entei faz chover fogo, Suicune solta ondas lentas e densas, Regirock derruba pedras, Regice congela o chão e Registeel fecha o caminho com anéis de aço.',
            en: "The Kanto birds now share the 7:00, 9:30 and 12:00 slots with the Johto beasts (Raikou, Entei and Suicune) and the Hoenn Regis (Regirock, Regice and Registeel). Each run draws one trio, and each member has its own attacks: Raikou leaves static where it runs, Entei rains fire, Suicune sends slow, dense waves, Regirock drops rocks, Regice freezes the ground and Registeel walls you in with steel rings.",
            es: 'Las aves de Kanto ahora comparten los horarios de las 7:00, 9:30 y 12:00 con las bestias de Johto (Raikou, Entei y Suicune) y los Regis de Hoenn (Regirock, Regice y Registeel). Cada partida sortea un trío, y cada uno tiene ataques propios: Raikou deja electricidad estática por donde corre, Entei hace llover fuego, Suicune lanza olas lentas y densas, Regirock derriba rocas, Regice congela el suelo y Registeel cierra el camino con anillos de acero.',
          },
          {
            pt: 'O HP, o dano e a velocidade são do horário, não do Pokémon: nenhum trio é mais fácil que outro.',
            en: 'HP, damage and speed belong to the time slot, not the Pokémon: no trio is easier than another.',
            es: 'El HP, el daño y la velocidad dependen del horario, no del Pokémon: ningún trío es más fácil que otro.',
          },
          {
            pt: 'Novas fendas lendárias: Latias e Latios na Ilha do Sul, uma ilha de areia com palmeiras para se proteger e uma arrebentação em volta que deixa lento, e Deoxys num meteoro no espaço, com aglomerados de cristal no caminho. Agora são 9 lendários de fenda, e a conquista Domador de Lendas pede os 9 (quem já tinha continua com ela).',
            en: 'New legendary rifts: Latias and Latios on Southern Island, a sandy island with palms for cover and surf around it that slows you down, and Deoxys on a meteor in space, with crystal clusters in the way. There are 9 rift legendaries now, and the Legend Tamer achievement asks for all 9 (if you already had it, you keep it).',
            es: 'Nuevas grietas legendarias: Latias y Latios en Isla Sur, una isla de arena con palmeras para cubrirse y un oleaje alrededor que ralentiza, y Deoxys en un meteorito en el espacio, con cúmulos de cristal en el camino. Ahora son 9 legendarios de grieta, y el logro Domador de Leyendas pide los 9 (quien ya lo tenía lo conserva).',
          },
          {
            pt: 'O chefe raro do fim pode ser Mew, Celebi ou Jirachi. A chance de aparecer continua 10%.',
            en: 'The rare boss at the end can be Mew, Celebi or Jirachi. The chance it shows up is still 10%.',
            es: 'El jefe raro del final puede ser Mew, Celebi o Jirachi. La probabilidad de que aparezca sigue siendo del 10%.',
          },
        ],
      },
      {
        title: { pt: 'Kanto, Johto e Hoenn completos na horda', en: 'Kanto, Johto and Hoenn complete in the horde', es: 'Kanto, Johto y Hoenn completos en la horda' },
        notes: [
          {
            pt: '222 espécies da 1ª à 3ª geração entram na horda selvagem, de Metapod e Magikarp a Blissey, Slaking e Salamence. Agora todo Pokémon de Kanto, Johto e Hoenn que não é lendário nem mítico aparece no jogo (menos Unown e Castform, cujo visual depende da forma). A horda passa de 193 para 415 espécies e a Pokédex do jogo, de 334 para 556.',
            en: '222 species from generations 1 to 3 join the wild horde, from Metapod and Magikarp to Blissey, Slaking and Salamence. Every Kanto, Johto and Hoenn Pokémon that isn\'t legendary or mythical is now in the game (but Unown and Castform, whose look depends on their form). The horde grows from 193 to 415 species and the in-game Pokédex from 334 to 556.',
            es: '222 especies de la 1.ª a la 3.ª generación entran en la horda salvaje, de Metapod y Magikarp a Blissey, Slaking y Salamence. Ahora todos los Pokémon de Kanto, Johto y Hoenn que no son legendarios ni míticos aparecen en el juego (menos Unown y Castform, cuyo aspecto depende de la forma). La horda pasa de 193 a 415 especies y la Pokédex del juego, de 334 a 556.',
          },
          {
            pt: 'Cada partida continua sorteando o seu elenco do mesmo jeito, então rostos das três primeiras gerações vão aparecer bem mais.',
            en: 'Each run still draws its cast the same way, so faces from the first three generations show up a lot more.',
            es: 'Cada partida sigue sorteando su elenco de la misma manera, así que las caras de las tres primeras generaciones van a aparecer mucho más.',
          },
        ],
      },
      {
        title: { pt: 'Uma arena para cada lendário', en: 'An arena for each legendary', es: 'Una arena para cada legendario' },
        notes: [
          {
            pt: 'As fendas não levam mais para o mesmo círculo. Lugia espera num templo submerso, com ilhas em água rasa que deixa lento. Ho-Oh, num salão octogonal com pilares e o grande sino. Kyogre nada num poço cuja maré sobe e aperta o anel de pedra. Groudon fica numa caverna cortada por rios de lava (só se atravessa pelas pontes, a não ser que você seja do tipo Fogo). Rayquaza, num losango de jade cuja borda desaba durante a luta. E Dialga, numa nave de mármore com colunatas para se esconder do Roar of Time.',
            en: "Rifts no longer lead to the same circle. Lugia waits in a sunken temple, with islands in shallow water that slows you down. Ho-Oh, in an octagonal hall with pillars and the great bell. Kyogre swims in a pool whose tide rises and squeezes the stone ring. Groudon holds a cave split by lava rivers (cross on the bridges, unless you're a Fire type). Rayquaza, a jade diamond whose edge falls away during the fight. And Dialga, a marble nave with colonnades to hide from Roar of Time.",
            es: 'Las grietas ya no llevan al mismo círculo. Lugia espera en un templo sumergido, con islas en agua poco profunda que te ralentiza. Ho-Oh, en un salón octogonal con pilares y la gran campana. Kyogre nada en un pozo cuya marea sube y estrecha el anillo de piedra. Groudon está en una cueva cortada por ríos de lava (solo se cruza por los puentes, a menos que seas de tipo Fuego). Rayquaza, en un rombo de jade cuyo borde se derrumba durante la pelea. Y Dialga, en una nave de mármol con columnatas para esconderse del Roar of Time.',
          },
        ],
      },
      {
        title: {
          pt: 'Montanhas, árvores, torres e lagos no mapa',
          en: 'Mountains, trees, towers and lakes on the map',
          es: 'Montañas, árboles, torres y lagos en el mapa',
        },
        notes: [
          {
            pt: 'O mapa ganhou relevo: pedras, bosques, montanhas em degraus, torres e lagos, que se vestem conforme o bioma (a colina da planície vira paredão na caverna e cripta na Torre). Quem anda não atravessa os sólidos, então dá para usar uma pedra de cobertura contra tiros ou fazer a horda dar a volta na montanha. Voadores, fantasmas e chefes passam por cima.',
            en: 'The map got some relief: rocks, groves, terraced mountains, towers and lakes, dressed for each biome (the meadow hill becomes a rock wall in the cave and a crypt at the Tower). Walkers can\'t go through solids, so a rock makes cover against shots and the horde has to go around a mountain. Flyers, ghosts and bosses go over it all.',
            es: 'El mapa ahora tiene relieve: rocas, bosquecillos, montañas escalonadas, torres y lagos, que se visten según el bioma (la colina de la pradera se vuelve un paredón en la cueva y una cripta en la Torre). Quien camina no atraviesa los sólidos, así que puedes usar una roca como cobertura contra los disparos o hacer que la horda rodee la montaña. Los voladores, los fantasmas y los jefes pasan por encima.',
          },
          {
            pt: 'Água deixa mais lento (Pokémon do tipo Água nadam sem perder velocidade) e o lago congelado da neve faz escorregar. Árvores, torres e montanhas ficam transparentes quando você passa atrás.',
            en: 'Water slows you down (Water types swim at full speed) and the frozen lakes in the snow make you slide. Trees, towers and mountains turn see-through when you walk behind them.',
            es: 'El agua te ralentiza (los Pokémon de tipo Agua nadan sin perder velocidad) y el lago congelado de la nieve te hace resbalar. Los árboles, las torres y las montañas se vuelven transparentes cuando pasas por detrás.',
          },
        ],
      },
      {
        title: { pt: 'Cadastro com Google destravado', en: 'Google sign up unstuck', es: 'Registro con Google destrabado' },
        notes: [
          {
            pt: 'Quem começou a criar a conta e parou na verificação anti-robô ficava preso numa tela de "Verification didn\'t complete in time" em toda tentativa seguinte. Agora uma nova tentativa recomeça o cadastro do zero e entra normalmente.',
            en: 'If you started creating your account and stopped at the bot check, every later try got stuck on a "Verification didn\'t complete in time" screen. Now a new try starts the sign up over and gets you in.',
            es: 'Quien empezaba a crear su cuenta y se detenía en la verificación anti-bots quedaba atrapado en una pantalla de "Verification didn\'t complete in time" en cada intento siguiente. Ahora un nuevo intento empieza el registro desde cero y entra normalmente.',
          },
        ],
      },
      {
        title: { pt: 'Login com Google mais firme', en: 'Sturdier Google sign in', es: 'Inicio de sesión con Google más firme' },
        notes: [
          {
            pt: 'Quando criar a conta pede uma etapa a mais depois do Google (uma verificação anti-robô ou um dado que faltou), o jogo agora te leva para a página da conta, termina por lá e te traz de volta, em vez de falhar o login.',
            en: 'When creating your account needs one more step after Google (a bot check or a missing detail), the game now takes you to the account page, finishes there and brings you back, instead of failing the sign in.',
            es: 'Cuando crear la cuenta pide un paso más después de Google (una verificación anti-bots o un dato que faltó), el juego ahora te lleva a la página de la cuenta, termina ahí y te trae de vuelta, en lugar de fallar el inicio de sesión.',
          },
        ],
      },
      {
        title: { pt: 'Quick Attack no seu comando', en: 'Quick Attack on your command', es: 'Quick Attack a tus órdenes' },
        notes: [
          {
            pt: 'Quick Attack e Extreme Speed não disparam mais sozinhos: como movem você, agora o bote sai quando você aperta Shift, X / □ no controle ou o novo botão redondo à esquerda do especial no celular. Sem inimigo por perto, o bote avança reto para a frente, bom para escapar de um cerco.',
            en: "Quick Attack and Extreme Speed no longer fire on their own: since they move you, the lunge now goes when you press Shift, X / □ on a gamepad or the new round button left of the special on phones. With no foe in reach it hops straight ahead, handy to slip out of a crowd.",
            es: 'Quick Attack y Extreme Speed ya no se disparan solos: como te mueven, ahora la embestida sale cuando presionas Shift, X / □ en el control o el nuevo botón redondo a la izquierda del especial en el celular. Sin enemigos cerca, la embestida avanza recto hacia adelante, ideal para escapar de un cerco.',
          },
        ],
      },
      {
        title: { pt: 'Todas as Megas', en: 'Every Mega', es: 'Todas las Megas' },
        notes: [
          {
            pt: 'Agora toda linhagem do jogo que tem Mega Evolução Mega Evolui: são 26 Megas em 22 linhagens, com Venusaur, Blastoise, Charizard Y, Raichu X e Y, Dragonite, Meganium, Feraligatr, Sceptile, Blaziken, Swampert, Metagross, Staraptor, Garchomp e Garchomp Z, Lucario Z, Emboar, Chesnaught, Delphox e Greninja chegando agora, cada uma com status, especial, habilidade e grito próprios.',
            en: 'Every line in the game with a Mega Evolution can now Mega Evolve: 26 Megas across 22 lines, with Venusaur, Blastoise, Charizard Y, Raichu X and Y, Dragonite, Meganium, Feraligatr, Sceptile, Blaziken, Swampert, Metagross, Staraptor, Garchomp and Garchomp Z, Lucario Z, Emboar, Chesnaught, Delphox and Greninja joining now, each with its own stats, special, ability and cry.',
            es: 'Ahora todas las líneas del juego que tienen Megaevolución pueden megaevolucionar: son 26 Megas en 22 líneas, con Venusaur, Blastoise, Charizard Y, Raichu X e Y, Dragonite, Meganium, Feraligatr, Sceptile, Blaziken, Swampert, Metagross, Staraptor, Garchomp y Garchomp Z, Lucario Z, Emboar, Chesnaught, Delphox y Greninja llegando ahora, cada una con estadísticas, especial, habilidad y grito propios.',
          },
          {
            pt: 'Charizard, Raichu, Garchomp e Lucario têm duas Megas: o lendário da fenda deixa as duas pedras no chão e a que você pegar decide a Mega. A outra se desfaz.',
            en: 'Charizard, Raichu, Garchomp and Lucario have two Megas: the rift legendary leaves both stones on the ground and the one you pick up decides the Mega. The other crumbles.',
            es: 'Charizard, Raichu, Garchomp y Lucario tienen dos Megas: el legendario de la grieta deja las dos piedras en el suelo y la que recojas decide la Mega. La otra se deshace.',
          },
          {
            pt: 'As Megas que ainda não têm sprite no PMD SpriteCollab aparecem com o sprite da evolução final e um contorno arco-íris enquanto a forma dura.',
            en: 'Megas that don\'t have a PMD SpriteCollab sprite yet show the final evolution\'s sprite with a rainbow outline while the form lasts.',
            es: 'Las Megas que todavía no tienen sprite en PMD SpriteCollab aparecen con el sprite de la evolución final y un contorno arcoíris mientras dura la forma.',
          },
        ],
      },
      {
        title: { pt: 'Gritos das Megas', en: 'Mega cries', es: 'Gritos de las Megas' },
        notes: [
          {
            pt: 'As Megas agora têm o próprio cry: o Pokémon solta o grito da forma Mega ao terminar a transformação, ao usar o especial e se cair enquanto ela dura.',
            en: 'Megas now have their own cry: the Pokémon lets out its Mega form\'s cry as the transformation lands, when it uses its special and if it faints while the form lasts.',
            es: 'Las Megas ahora tienen su propio grito: el Pokémon suelta el grito de la forma Mega al terminar la transformación, al usar el especial y si cae mientras dura.',
          },
        ],
      },
      {
        title: { pt: 'Mega Evolução', en: 'Mega Evolution', es: 'Megaevolución' },
        notes: [
          {
            pt: 'Charmander, Abra, Gastly, Ralts, Riolu e Larvitar agora podem Mega Evoluir. Vença um lendário de fenda com um deles para ganhar a Mega Stone da linhagem e, na evolução final, aperte o botão MEGA (tecla E, ou Y no controle).',
            en: 'Charmander, Abra, Gastly, Ralts, Riolu and Larvitar can now Mega Evolve. Beat a rift legendary with one of them to get the line\'s Mega Stone, then press the MEGA button at the final evolution (E key, or Y on a gamepad).',
            es: 'Charmander, Abra, Gastly, Ralts, Riolu y Larvitar ahora pueden megaevolucionar. Vence a un legendario de grieta con uno de ellos para obtener la Mega Stone de la línea y, en la evolución final, presiona el botón MEGA (tecla E, o Y en el control).',
          },
          {
            pt: 'A forma Mega dura 20 segundos e volta depois de 60. Ela começa com uma transformação com explosão de arco-íris que empurra a horda, ganha status, troca o especial por um mais forte e ativa a habilidade: o Dragon Flare em chamas azuis do Mega Charizard X, o Trace do Mega Alakazam (cada especial dispara dois dos seus golpes), o Shadow Tag do Mega Gengar (desacelera quem chega perto), o Pixilate do Mega Gardevoir, a cadeia de 6 saltos com Aura Spheres do Mega Lucario e a tempestade de areia do Mega Tyranitar.',
            en: "The Mega form lasts 20 seconds and comes back after 60. It starts with a transformation and a rainbow burst that pushes the horde back, gains stats, swaps the special for a stronger one and turns its ability on: Mega Charizard X's blue-flame Dragon Flare, Mega Alakazam's Trace (every special fires two of your moves), Mega Gengar's Shadow Tag (slows anyone who comes close), Mega Gardevoir's Pixilate, Mega Lucario's 6-jump chain dash with Aura Spheres and Mega Tyranitar's sandstorm.",
            es: 'La forma Mega dura 20 segundos y vuelve después de 60. Empieza con una transformación y una explosión arcoíris que empuja a la horda, gana estadísticas, cambia el especial por uno más fuerte y activa la habilidad: el Dragon Flare en llamas azules de Mega Charizard X, el Trace de Mega Alakazam (cada especial dispara dos de tus movimientos), el Shadow Tag de Mega Gengar (ralentiza a quien se acerca), el Pixilate de Mega Gardevoir, la embestida en cadena de 6 saltos con Aura Spheres de Mega Lucario y la tormenta de arena de Mega Tyranitar.',
          },
          {
            pt: 'Duas conquistas novas: Laço Mega e Mestre Mega.',
            en: 'Two new achievements: Mega Bond and Mega Master.',
            es: 'Dos logros nuevos: Lazo Mega y Maestro Mega.',
          },
        ],
      },
      {
        title: { pt: 'Aegislash na Forma Lâmina', en: 'Aegislash in Blade Forme', es: 'Aegislash en Forma Filo' },
        notes: [
          {
            pt: 'Na Forma Lâmina, o Aegislash agora aparece com o sprite da Forma Lâmina (também na versão shiny), como nos jogos. O ícone sobre a cabeça saiu: o próprio sprite, o anel no chão e o botão do especial mostram a postura.',
            en: 'In Blade Forme, Aegislash now shows its Blade Forme sprite (shiny too), like in the games. The icon over its head is gone: the sprite itself, the ring at its feet and the special button show the stance.',
            es: 'En Forma Filo, Aegislash ahora aparece con el sprite de la Forma Filo (también en la versión shiny), como en los juegos. El ícono sobre su cabeza ya no está: el propio sprite, el anillo en el suelo y el botón del especial muestran la postura.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-14',
    title: { pt: 'Contas, ranking e missões', en: 'Accounts, rankings and missions', es: 'Cuentas, ranking y misiones' },
    highlights: [
      { pt: 'Entre com o Google e guarde o seu progresso na nuvem.', en: 'Sign in with Google and keep your progress in the cloud.', es: 'Inicia sesión con Google y guarda tu progreso en la nube.' },
      { pt: 'Ranking por dificuldade, perfis públicos e ranking dos amigos.', en: 'Rankings per difficulty, public profiles and a friends ranking.', es: 'Ranking por dificultad, perfiles públicos y ranking de amigos.' },
      { pt: 'Missões diárias e semanais, conquistas e títulos.', en: 'Daily and weekly missions, achievements and titles.', es: 'Misiones diarias y semanales, logros y títulos.' },
      { pt: 'Três dificuldades: Normal, Difícil e Pesadelo.', en: 'Three difficulties: Normal, Hard and Nightmare.', es: 'Tres dificultades: Normal, Difícil y Pesadilla.' },
      { pt: 'Os 18 tipos ganharam ataque especial, e os chefes ficam furiosos.', en: 'All 18 types got a special attack, and bosses get enraged.', es: 'Los 18 tipos tienen ataque especial, y los jefes se enfurecen.' },
    ],
    changes: [
      {
        title: { pt: 'Metronome e Power Herb', en: 'Metronome and Power Herb', es: 'Metronome y Power Herb' },
        notes: [
          {
            pt: 'Novo item, Metronome: ao fim de cada salto da investida em cadeia, da investida de fogo ou de uma troca de postura (e ao soltar os outros especiais), dispara um dos seus golpes dali. No nível máximo, dois (numa cadeia, o segundo só no último salto).',
            en: 'New item, Metronome: at the end of every chain dash jump, fire dash or stance swap (and when other specials go off), it fires one of your moves from there. Two at max level (in a chain, the second only on the last jump).',
            es: 'Nuevo objeto, Metronome: al final de cada salto de la embestida en cadena, de la carga de fuego o de un cambio de postura (y al soltar los demás especiales), dispara uno de tus movimientos desde ahí. En el nivel máximo, dos (en una cadena, el segundo solo en el último salto).',
          },
          {
            pt: 'Novo item, Power Herb: cada inimigo derrubado pelo especial, ou durante uma cadeia, corta 0,25 s da recarga dele (até 0,75 s no nível máximo). A recarga nunca fica abaixo do mínimo de 4 s.',
            en: 'New item, Power Herb: each foe the special defeats, or any defeated mid-chain, cuts 0.25 s off its cooldown (up to 0.75 s at max level). The cooldown never drops below the 4 s minimum.',
            es: 'Nuevo objeto, Power Herb: cada enemigo derribado por el especial, o durante una cadena, le quita 0.25 s a su recarga (hasta 0.75 s en el nivel máximo). La recarga nunca baja del mínimo de 4 s.',
          },
        ],
      },
      {
        title: { pt: 'Investida em cadeia e Mudança de Postura', en: 'Chain dash and Stance Change', es: 'Carga en cadena y Cambio Táctico' },
        notes: [
          {
            pt: 'Treecko, Sprigatito, Riolu, Gible, Starly e Honedge ganharam um especial novo: uma investida que corta até o inimigo mais próximo. Acertou? Aperte de novo em meio segundo para saltar ao próximo, até 3 saltos (4 na evolução final). A recarga só começa quando a cadeia acaba.',
            en: 'Treecko, Sprigatito, Riolu, Gible, Starly and Honedge get a new special: a dash that slashes through to the nearest foe. Landed a hit? Press again within half a second to jump to the next one, up to 3 jumps (4 at the final evolution). The cooldown only starts when the chain ends.',
            es: 'Treecko, Sprigatito, Riolu, Gible, Starly y Honedge tienen un especial nuevo: una carga que corta hasta el enemigo más cercano. ¿Acertaste? Presiona de nuevo en medio segundo para saltar al siguiente, hasta 3 saltos (4 en la evolución final). La recarga solo empieza cuando termina la cadena.',
          },
          {
            pt: 'O Aegislash troca o especial pela Mudança de Postura: alterna entre a Forma Escudo (recebe 30% menos dano, golpes ×0,7) e a Forma Lâmina (golpes ×1,3). A forma atual aparece sobre a cabeça dele e no botão do especial.',
            en: 'Aegislash trades its special for Stance Change: it swaps between Shield Forme (takes 30% less damage, moves ×0.7) and Blade Forme (moves ×1.3). The current forme shows over its head and on the special button.',
            es: 'Aegislash cambia su especial por Cambio Táctico: alterna entre la Forma Escudo (recibe 30% menos daño, movimientos ×0.7) y la Forma Filo (movimientos ×1.3). La forma actual aparece sobre su cabeza y en el botón del especial.',
          },
        ],
      },
      {
        title: {
          pt: 'Cinco golpes novos: bote, corrente, minas e torres',
          en: 'Five new moves: lunges, chains, mines and turrets',
          es: 'Cinco movimientos nuevos: embestidas, cadenas, minas y torretas',
        },
        notes: [
          {
            pt: 'Quick Attack dá um bote curto contra o inimigo à frente, acerta tudo no caminho e deixa você invulnerável por um instante. Ele só avança na direção em que você já está andando e recarrega em no mínimo 1,5 s. Com Silk Scarf, evolui para Extreme Speed.',
            en: "Quick Attack lunges a short hop at the foe ahead, hits everything on the way and makes you invulnerable for an instant. It only lunges the way you're already walking and never recharges in under 1.5 s. With Silk Scarf it evolves into Extreme Speed.",
            es: 'Quick Attack da una embestida corta contra el enemigo de enfrente, golpea todo lo que hay en el camino y te deja invulnerable por un instante. Solo avanza en la dirección en la que ya estás caminando y se recarga en 1.5 s como mínimo. Con Silk Scarf, evoluciona a Extreme Speed.',
          },
          {
            pt: 'Shock Wave salta de inimigo em inimigo, perdendo 15% de força a cada salto, e evolui para Thunderbolt com Magnet. Hex faz o mesmo e causa ×1,7 de dano em quem está com algum status (queimado, envenenado, paralisado…).',
            en: 'Shock Wave jumps from foe to foe, losing 15% power per jump, and evolves into Thunderbolt with Magnet. Hex does the same and deals ×1.7 damage to foes with a status condition (burned, poisoned, paralyzed…).',
            es: 'Shock Wave salta de enemigo en enemigo, perdiendo 15% de fuerza en cada salto, y evoluciona a Thunderbolt con Magnet. Hex hace lo mismo y causa ×1.7 de daño a quien tiene algún problema de estado (quemado, envenenado, paralizado…).',
          },
          {
            pt: 'Toxic Spikes deixa espinhos que explodem quando um inimigo pisa (ou com metade do dano quando acabam) e evolui para Barb Barrage com Poison Barb. Will-O-Wisp deixa para trás um fogo-fátuo que atira sozinho e evolui para Inferno com Charcoal.',
            en: 'Toxic Spikes leaves spikes that burst when a foe steps on them (or for half damage when they run out) and evolves into Barb Barrage with Poison Barb. Will-O-Wisp leaves a wisp behind that shoots on its own and evolves into Inferno with Charcoal.',
            es: 'Toxic Spikes deja púas que explotan cuando un enemigo las pisa (o con la mitad del daño cuando se acaban) y evoluciona a Barb Barrage con Poison Barb. Will-O-Wisp deja atrás un fuego fatuo que dispara solo y evoluciona a Inferno con Charcoal.',
          },
          {
            pt: 'Quem aprende: Pichu, Eevee, Starly, Riolu e Torchic (Quick Attack), Pichu, Toxel e Beldum (Shock Wave), Gastly, Dreepy, Honedge e Rowlet (Hex), Budew, Bulbasaur e Chespin (Toxic Spikes), Charmander, Cyndaquil, Fennekin, Litten e Charcadet (Will-O-Wisp).',
            en: 'Who learns them: Pichu, Eevee, Starly, Riolu and Torchic (Quick Attack), Pichu, Toxel and Beldum (Shock Wave), Gastly, Dreepy, Honedge and Rowlet (Hex), Budew, Bulbasaur and Chespin (Toxic Spikes), Charmander, Cyndaquil, Fennekin, Litten and Charcadet (Will-O-Wisp).',
            es: 'Quién los aprende: Pichu, Eevee, Starly, Riolu y Torchic (Quick Attack), Pichu, Toxel y Beldum (Shock Wave), Gastly, Dreepy, Honedge y Rowlet (Hex), Budew, Bulbasaur y Chespin (Toxic Spikes), Charmander, Cyndaquil, Fennekin, Litten y Charcadet (Will-O-Wisp).',
          },
        ],
      },
      {
        title: { pt: 'Chefes furiosos, elites e corredores', en: 'Enraged bosses, elites and runners', es: 'Jefes furiosos, élites y corredores' },
        notes: [
          {
            pt: 'Os chefes do mapa agora alternam entre lutar de perto, avançando e batendo em área ao redor de si, e de longe, parados mirando em você. Abaixo da metade do HP eles ficam furiosos: contorno vermelho, cry, mais velocidade, menos pausa entre ataques e às vezes dois ataques seguidos.',
            en: 'Map bosses now switch between fighting up close, rushing in and slamming the area around them, and at range, standing back and aiming at you. Under half HP they enrage: red outline, a cry, more speed, shorter pauses between attacks and sometimes two attacks in a row.',
            es: 'Los jefes del mapa ahora alternan entre pelear de cerca, avanzando y golpeando el área a su alrededor, y de lejos, quietos y apuntándote. Por debajo de la mitad del HP se enfurecen: contorno rojo, grito, más velocidad, menos pausa entre ataques y a veces dos ataques seguidos.',
          },
          {
            pt: 'No primeiro minuto de cada chefe nascem bem menos inimigos comuns, então a luta é com ele. Depois disso a horda volta, então não vale enrolar.',
            en: "For each boss's first minute far fewer regular enemies spawn, so the fight is with it. After that the horde comes back, so don't drag it out.",
            es: 'En el primer minuto de cada jefe aparecen muchos menos enemigos comunes, así que la pelea es con él. Después la horda vuelve, así que no te conviene alargarlo.',
          },
          {
            pt: 'Quando a horda quase enche, quem nasce vem como elite: contorno vermelho, mais HP, mais EXP e mais dano (menos na luta com o Mewtwo, que segue um duelo). E uma espécie nova de cada fase corre, com rastros de velocidade, e mira em onde você vai estar, então correr em círculos não despista mais.',
            en: "When the horde is nearly full, new arrivals come in as elites: red outline, more HP, more EXP and more damage (not during the Mewtwo fight, which stays a duel). And one new species each stage runs, with speed lines, aiming where you're going to be, so running in circles no longer shakes it.",
            es: 'Cuando la horda está casi llena, los que aparecen llegan como élites: contorno rojo, más HP, más EXP y más daño (menos en la pelea con Mewtwo, que sigue siendo un duelo). Y una especie nueva de cada fase corre, con estelas de velocidad, y apunta a donde vas a estar, así que correr en círculos ya no la despista.',
          },
        ],
      },
      {
        title: { pt: 'Fim de partida sem impasse', en: 'No more endgame stalemates', es: 'Fin de partida sin estancamientos' },
        notes: [
          {
            pt: 'Os inimigos comuns não viram mais esponjas no fim da partida: o HP sobe mais devagar depois dos 8:00, e o Difícil e o Pesadelo agora apertam com hordas mais rápidas, mais cheias e que batem mais forte, em vez de HP de sobra. No fim, um inimigo do Pesadelo tem cerca de 2x o HP do Normal (antes eram 4,5x).',
            en: "Regular enemies no longer turn into sponges late in the run: their HP grows slower after 8:00, and Hard and Nightmare now press with faster, denser hordes that hit harder instead of piles of HP. Late on Nightmare an enemy has about 2x Normal's HP (it was 4.5x).",
            es: 'Los enemigos comunes ya no se vuelven esponjas al final de la partida: el HP sube más despacio después de las 8:00, y Difícil y Pesadilla ahora aprietan con hordas más rápidas, más llenas y que pegan más fuerte, en lugar de HP de sobra. Al final, un enemigo de Pesadilla tiene cerca de 2x el HP de Normal (antes era 4.5x).',
          },
          {
            pt: 'Cada chefe tem até o próximo chegar: se ainda estiver de pé quando o seguinte aparecer, ele foge sem deixar recompensa, em vez de se acumular na horda.',
            en: "Each boss has until the next one arrives: if it's still standing when the next boss shows up, it flees without a reward instead of piling up in the horde.",
            es: 'Cada jefe tiene hasta que llegue el siguiente: si sigue en pie cuando aparece el próximo, huye sin dejar recompensa, en lugar de acumularse en la horda.',
          },
          {
            pt: 'O Mewtwo virou o clímax: ao chegar, ele empurra a horda para longe e, enquanto estiver de pé, quase não nascem inimigos comuns. A horda só passa a crescer sem parar depois dos 15:00 se você escolher o modo sem fim.',
            en: 'Mewtwo is now the climax: it blasts the horde away when it arrives and, while it stands, regular enemies barely spawn. The horde only keeps escalating past 15:00 once you choose endless mode.',
            es: 'Mewtwo ahora es el clímax: al llegar, empuja lejos a la horda y, mientras siga en pie, casi no aparecen enemigos comunes. La horda solo crece sin parar después de las 15:00 si eliges el modo infinito.',
          },
        ],
      },
      {
        title: {
          pt: 'Horda que se renova e menos números na tela',
          en: 'A horde that renews and fewer numbers on screen',
          es: 'Una horda que se renueva y menos números en pantalla',
        },
        notes: [
          {
            pt: 'No fim da partida, a horda não vira mais um bloco parado: quando chega no limite, cada Pokémon novo toma o lugar do mais antigo fora da tela, e quem passa de um minuto fora da tela vai embora. Chefes, shinies, revoadas e quem está na tela nunca somem assim.',
            en: "Late in a run the horde no longer freezes into a still blob: at the cap, each new Pokémon takes the place of the oldest one off-screen, and anyone off-screen for over a minute leaves. Bosses, shinies, flocks and anything on screen never vanish this way.",
            es: 'Al final de la partida, la horda ya no se vuelve un bloque inmóvil: cuando llega al límite, cada Pokémon nuevo toma el lugar del más antiguo fuera de la pantalla, y quien pasa más de un minuto fuera de la pantalla se va. Los jefes, los shinies, las bandadas y lo que está en pantalla nunca desaparecen así.',
          },
          {
            pt: 'Números de dano agora têm três opções em Ajustes: Todos, Reduzidos (o novo padrão) e OFF. Em Reduzidos, com a tela cheia aparecem só os maiores acertos, mais os do chefe, e eles somem um pouco antes.',
            en: 'Damage numbers now have three options in Settings: All, Reduced (the new default) and OFF. On Reduced, a crowded screen only shows the biggest hits, plus the boss\'s, and they fade a little sooner.',
            es: 'Los números de daño ahora tienen tres opciones en Ajustes: Todos, Reducidos (el nuevo predeterminado) y OFF. En Reducidos, con la pantalla llena solo aparecen los golpes más grandes, más los del jefe, y desaparecen un poco antes.',
          },
        ],
      },
      {
        title: { pt: 'Entrar ou jogar como convidado', en: 'Sign in or play as a guest', es: 'Iniciar sesión o jugar como invitado' },
        notes: [
          {
            pt: 'Ao tocar em Jogar sem estar conectado, o jogo pergunta se você quer entrar com o Google (a conta é criada no primeiro acesso) ou jogar como convidado. Escolhendo convidado, ele não pergunta de novo até recarregar a página.',
            en: "Tapping Play while signed out now asks whether you want to sign in with Google (the account is created the first time) or play as a guest. Pick guest and it won't ask again until the page reloads.",
            es: 'Al tocar Jugar sin haber iniciado sesión, el juego pregunta si quieres entrar con Google (la cuenta se crea en el primer acceso) o jugar como invitado. Si eliges invitado, no vuelve a preguntar hasta que recargues la página.',
          },
          {
            pt: 'Depois de entrar com o Google, o jogo volta direto para o menu, sem a tela de "Aperte qualquer tecla".',
            en: 'After signing in with Google, the game comes back straight to the menu, skipping the "Press any key" screen.',
            es: 'Después de entrar con Google, el juego vuelve directo al menú, sin la pantalla de "Presiona cualquier tecla".',
          },
        ],
      },
      {
        title: { pt: 'Ranking conferido pelo servidor', en: 'A ranking the server checks', es: 'Ranking verificado por el servidor' },
        notes: [
          {
            pt: 'Cada partida do ranking agora é jogada de novo pelo servidor, a partir do replay, e só fica no quadro se terminar igual. Enquanto isso, ela aparece como "Conferindo…".',
            en: 'Every ranked run is now played again by the server from its replay, and only stays on the board if it ends the same. Meanwhile it shows as "Checking…".',
            es: 'Cada partida del ranking ahora la vuelve a jugar el servidor a partir del replay, y solo queda en la tabla si termina igual. Mientras tanto, aparece como "Verificando…".',
          },
          {
            pt: 'O tamanho de cada Pokémon na hora de acertar e levar golpes agora vem pronto com o jogo. Antes, um inimigo que surgia antes do sprite baixar tinha um corpo diferente por alguns instantes.',
            en: 'Each Pokémon\'s hitbox now ships with the game. Before, an enemy that showed up before its sprite downloaded had a different body for a moment.',
            es: 'El tamaño de cada Pokémon a la hora de golpear y recibir golpes ahora viene listo con el juego. Antes, un enemigo que aparecía antes de que su sprite se descargara tenía un cuerpo distinto por unos instantes.',
          },
        ],
      },
      {
        title: { pt: 'Ranking, perfis e amigos', en: 'Ranking, profiles and friends', es: 'Ranking, perfiles y amigos' },
        notes: [
          {
            pt: 'Ranking por tempo sobrevivido na tela inicial, um para cada dificuldade, com as abas Hoje, Semana e Total. Dá para filtrar por Pokémon e ver só os amigos. Hoje e Semana viram à meia-noite de Brasília.',
            en: 'A ranking by time survived on the title screen, one per difficulty, with Today, Week and All time tabs. Filter it by Pokémon or show only your friends. Today and Week turn over at midnight Brasília time.',
            es: 'Ranking por tiempo sobrevivido en la pantalla de inicio, uno para cada dificultad, con las pestañas Hoy, Semana y Total. Puedes filtrar por Pokémon y ver solo a tus amigos. Hoy y Semana se reinician a medianoche, hora de Brasilia.',
          },
          {
            pt: 'Com uma conta, cada partida entra no ranking sozinha, e o resumo do fim mostra sua posição do dia, da semana e geral. Sem internet, ela entra quando a conexão voltar.',
            en: 'With an account, every run joins the ranking on its own, and the results screen shows where you stand today, this week and all time. Offline, it joins once you are back online.',
            es: 'Con una cuenta, cada partida entra sola en el ranking, y el resumen del final muestra tu posición del día, de la semana y general. Sin internet, entra cuando vuelva la conexión.',
          },
          {
            pt: 'Perfil público: escolha um nome e um nome de usuário e compartilhe o link. Ele mostra seu título, os recordes de cada dificuldade, a Pokédex e as partidas recentes. Siga outros treinadores para montar o ranking dos amigos.',
            en: 'Public profiles: pick a name and a username and share the link. It shows your title, your records on each difficulty, your Pokédex and your recent runs. Follow other trainers to build your friends ranking.',
            es: 'Perfil público: elige un nombre y un nombre de usuario y comparte el enlace. Muestra tu título, los récords de cada dificultad, la Pokédex y las partidas recientes. Sigue a otros entrenadores para armar el ranking de amigos.',
          },
        ],
      },
      {
        title: {
          pt: 'Dificuldades e um fim de partida que volta a assustar',
          en: 'Difficulty levels and an endgame that bites again',
          es: 'Dificultades y un final de partida que vuelve a asustar',
        },
        notes: [
          {
            pt: 'Três níveis na tela de seleção do Pokémon: Normal, Difícil e Pesadelo. Todos já vêm liberados e a escolha fica salva. O Difícil traz hordas bem mais duras, que batem mais forte. O Pesadelo vai além e corta toda a cura pela metade.',
            en: 'Three levels on the Pokémon select screen: Normal, Hard and Nightmare. All of them are open from the start and your pick is saved. Hard brings much tougher hordes that hit harder. Nightmare goes further and halves every heal.',
            es: 'Tres niveles en la pantalla de selección de Pokémon: Normal, Difícil y Pesadilla. Todos vienen desbloqueados y la elección queda guardada. Difícil trae hordas mucho más duras, que pegan más fuerte. Pesadilla va más allá y reduce toda la curación a la mitad.',
          },
          {
            pt: 'A dificuldade aparece na pausa e no resumo do fim da partida, e cada partida guarda a sua para o ranking que vem aí.',
            en: 'The difficulty shows in the pause menu and on the results screen, and every run keeps its own for the upcoming ranking.',
            es: 'La dificultad aparece en la pausa y en el resumen del final de la partida, y cada partida guarda la suya para el ranking que viene.',
          },
          {
            pt: 'No Normal, os últimos minutos voltaram a ser uma ameaça. A partir de 8:00 os inimigos ganham HP mais rápido e, de 10:00 em diante, aparecem mais deles. Antes, um time pronto limpava a tela antes de qualquer inimigo encostar.',
            en: 'On Normal, the last minutes are a threat again. From 8:00 enemies gain HP faster, and from 10:00 more of them show up. Before, a finished build cleared the screen before anything could touch you.',
            es: 'En Normal, los últimos minutos vuelven a ser una amenaza. A partir de las 8:00 los enemigos ganan HP más rápido y, de las 10:00 en adelante, aparecen más. Antes, un equipo armado limpiaba la pantalla antes de que cualquier enemigo te tocara.',
          },
        ],
      },
      {
        title: { pt: 'Contas: seu progresso na nuvem', en: 'Accounts: your progress in the cloud', es: 'Cuentas: tu progreso en la nube' },
        notes: [
          {
            pt: 'Entre com o Google pelo botão no canto da tela inicial para guardar o progresso na nuvem e continuar em qualquer aparelho. Jogar como convidado continua sendo o padrão, e nada muda para quem não entrar.',
            en: 'Sign in with Google from the button in the corner of the title screen to keep your progress in the cloud and pick it up on any device. Playing as a guest is still the default, and nothing changes if you don\'t sign in.',
            es: 'Entra con Google desde el botón en la esquina de la pantalla de inicio para guardar tu progreso en la nube y seguir en cualquier dispositivo. Jugar como invitado sigue siendo lo predeterminado, y nada cambia para quien no entre.',
          },
          {
            pt: 'Ao entrar, o que você conquistou como convidado vai junto: a Pokédex, os ovos, os Pokémon chocados e as conquistas se somam aos da conta, e cada melhoria, recorde e missão fica com o maior valor.',
            en: 'When you sign in, everything you got as a guest comes along: the Pokédex, eggs, hatched Pokémon and achievements join the account\'s, and every upgrade, record and mission keeps the higher value.',
            es: 'Al entrar, lo que conseguiste como invitado se va contigo: la Pokédex, los huevos, los Pokémon eclosionados y los logros se suman a los de la cuenta, y cada mejora, récord y misión se queda con el valor más alto.',
          },
          {
            pt: 'O progresso sincroniza no fim de cada partida. Sem internet, o jogo segue normal e sincroniza depois.',
            en: 'Progress syncs at the end of every run. Offline, the game plays as usual and syncs later.',
            es: 'El progreso se sincroniza al final de cada partida. Sin internet, el juego sigue normal y sincroniza después.',
          },
        ],
      },
      {
        title: {
          pt: 'Um especial para cada tipo e números de dano legíveis',
          en: 'A special for every type and readable damage numbers',
          es: 'Un especial para cada tipo y números de daño legibles',
        },
        notes: [
          {
            pt: 'Os 18 tipos agora têm o seu ataque especial, que fica mais forte na evolução final: Thunderbolt → Bolt Strike, Dragon Pulse → Draco Meteor, Shadow Ball → Astral Barrage, Bulldoze → Precipice Blades, Air Cutter → Aeroblast e mais. Raios do céu, chuvas de meteoros e de gelo, anéis de projéteis, muralhas que avançam e rastros de veneno, cada um com a cor e o efeito do tipo.',
            en: 'All 18 types now have their own special attack, which grows stronger at the final evolution: Thunderbolt → Bolt Strike, Dragon Pulse → Draco Meteor, Shadow Ball → Astral Barrage, Bulldoze → Precipice Blades, Air Cutter → Aeroblast and more. Bolts from the sky, meteor and icicle showers, rings of projectiles, sweeping walls and poison trails, each with its type\'s color and effect.',
            es: 'Los 18 tipos ahora tienen su ataque especial, que se vuelve más fuerte en la evolución final: Thunderbolt → Bolt Strike, Dragon Pulse → Draco Meteor, Shadow Ball → Astral Barrage, Bulldoze → Precipice Blades, Air Cutter → Aeroblast y más. Rayos del cielo, lluvias de meteoros y de hielo, anillos de proyectiles, murallas que avanzan y estelas de veneno, cada uno con el color y el efecto de su tipo.',
          },
          {
            pt: 'Os Pokémon dos ovos usam o especial do primeiro tipo deles. O Guia lista os 18 e quem usa cada um.',
            en: 'Egg Pokémon use their first type\'s special. The guide lists all 18 and who uses each one.',
            es: 'Los Pokémon de los huevos usan el especial de su primer tipo. La Guía lista los 18 y quién usa cada uno.',
          },
          {
            pt: 'Números de dano num mesmo alvo se somam num número que cresce, com no máximo três por alvo em posições fixas. Chefes sob muitos golpes não viram mais uma tira ilegível, e os acertos super efetivos continuam em amarelo e por cima.',
            en: 'Damage numbers on the same target add up into one growing number, at most three per target in fixed spots. Bosses under many moves no longer turn into an unreadable strip, and super-effective hits stay yellow and on top.',
            es: 'Los números de daño sobre un mismo objetivo se suman en un número que crece, con un máximo de tres por objetivo en posiciones fijas. Los jefes bajo muchos golpes ya no se vuelven una tira ilegible, y los golpes supereficaces siguen en amarillo y por encima.',
          },
        ],
      },
      {
        title: { pt: 'Aviso de captura só na primeira vez', en: 'Catch notice only the first time', es: 'Aviso de captura solo la primera vez' },
        notes: [
          {
            pt: 'Derrotar um shiny de uma espécie que já é sua não mostra mais o aviso de captura. Ele aparece só quando o shiny é novo na sua Pokédex.',
            en: 'Defeating a shiny of a species you already own no longer shows the catch notice. It only shows when the shiny is new to your Pokédex.',
            es: 'Derrotar a un shiny de una especie que ya es tuya ya no muestra el aviso de captura. Solo aparece cuando el shiny es nuevo en tu Pokédex.',
          },
        ],
      },
      {
        title: { pt: 'Ovos, Pokédex e missões juntos', en: 'Eggs, Pokédex and missions together', es: 'Huevos, Pokédex y misiones juntos' },
        notes: [
          {
            pt: 'O Pokémon que sai de um ovo entra na Pokédex como capturado, shiny se for o caso, e a linha evolutiva inteira dele conta como vista. Cada forma que você joga, inclusive as que alcança evoluindo, também conta como sua.',
            en: 'The Pokémon that comes out of an egg joins the Pokédex as caught, shiny if it is, and its whole evolution line counts as seen. Every form you play, the ones you evolve into included, counts as yours too.',
            es: 'El Pokémon que sale de un huevo entra en la Pokédex como atrapado, shiny si es el caso, y toda su línea evolutiva cuenta como vista. Cada forma que juegas, incluidas las que alcanzas evolucionando, también cuenta como tuya.',
          },
          {
            pt: 'Quatro conquistas novas: veja 100 espécies, capture todas as formas dos 27 iniciais, choque o primeiro ovo e choque um shiny. Agora são 53.',
            en: 'Four new achievements: see 100 species, catch every form of the 27 starters, hatch your first egg and hatch a shiny. There are 53 now.',
            es: 'Cuatro logros nuevos: ve 100 especies, atrapa todas las formas de los 27 iniciales, eclosiona tu primer huevo y eclosiona un shiny. Ahora son 53.',
          },
          {
            pt: 'Missões novas de andar, de ver espécies diferentes numa partida e de chocar ovos. Algumas semanais e toda medalha de ouro também dão um ovo, sem passar das 3 vagas da incubadora nem do limite de ovos por partida.',
            en: 'New missions to walk, to see different species in one run and to hatch eggs. Some weeklies and every gold medal also give an egg, within the incubator\'s 3 slots and the per-run egg limit.',
            es: 'Misiones nuevas de caminar, de ver especies distintas en una partida y de eclosionar huevos. Algunas semanales y todas las medallas de oro también dan un huevo, sin pasar de los 3 espacios de la incubadora ni del límite de huevos por partida.',
          },
          {
            pt: 'O resultado da partida ficou mais enxuto: Pokédex, ovos e missões num bloco só, que cabe no celular em pé.',
            en: 'A tidier run result: Pokédex, eggs and missions in one block that fits a phone held upright.',
            es: 'El resultado de la partida quedó más compacto: Pokédex, huevos y misiones en un solo bloque, que cabe en el celular en vertical.',
          },
          {
            pt: 'No computador, as abas de região da escolha de Pokémon quebram em duas linhas, então Paldea e a aba Ovos ficam sempre à vista.',
            en: 'On a computer, the region tabs of the Pokémon select wrap onto two lines, so Paldea and the Eggs tab are always in sight.',
            es: 'En la computadora, las pestañas de región de la selección de Pokémon se dividen en dos líneas, así que Paldea y la pestaña Huevos siempre quedan a la vista.',
          },
          {
            pt: 'O Guia agora diz certo: os lendários das fendas podem ser shiny (1 em 8). Chefes do mapa, Mewtwo e Arceus nunca são.',
            en: 'The guide now gets it right: rift legendaries can be shiny (1 in 8). Map bosses, Mewtwo and Arceus never are.',
            es: 'La Guía ahora lo dice bien: los legendarios de las grietas pueden ser shiny (1 en 8). Los jefes del mapa, Mewtwo y Arceus nunca lo son.',
          },
        ],
      },
      {
        title: { pt: 'Missões, conquistas e títulos', en: 'Missions, achievements and titles', es: 'Misiones, logros y títulos' },
        notes: [
          {
            pt: 'Missões no menu do título: três diárias e duas semanais, iguais para todo mundo no mesmo dia, com recompensa em Poké Dollars. Derrote Pokémon de um tipo ou na chuva, vença fendas, abra baús, pegue o Pay Day do Meowth e mais.',
            en: 'Missions in the title menu: three daily and two weekly ones, the same for everyone on the same day, paid in Poké Dollars. Defeat Pokémon of a type or in the rain, win rifts, open chests, grab Meowth\'s Pay Day and more.',
            es: 'Misiones en el menú del título: tres diarias y dos semanales, iguales para todo el mundo el mismo día, con recompensa en Poké Dollars. Derrota Pokémon de un tipo o bajo la lluvia, gana grietas, abre cofres, recoge el Pay Day de Meowth y más.',
          },
          {
            pt: '49 conquistas com medalhas de bronze, prata e ouro, de jogar a primeira partida a derrotar o Arceus. Cada medalha paga Poké Dollars.',
            en: '49 achievements with bronze, silver and gold medals, from playing your first run to defeating Arceus. Every medal pays Poké Dollars.',
            es: '49 logros con medallas de bronce, plata y oro, desde jugar tu primera partida hasta derrotar a Arceus. Cada medalla paga Poké Dollars.',
          },
          {
            pt: 'Algumas conquistas dão um título, como Caçador de Shinies ou Domador de Lendas, que aparece na tela de título e no resultado da partida.',
            en: 'Some achievements grant a title, like Shiny Hunter or Legend Tamer, shown on the title screen and on the run results.',
            es: 'Algunos logros dan un título, como Cazador de Shinies o Domador de Leyendas, que aparece en la pantalla de título y en el resultado de la partida.',
          },
          {
            pt: 'O resultado da partida mostra o progresso de cada missão e as medalhas novas. Durante a partida, nada de avisos extras.',
            en: 'The run results show every mission\'s progress and the new medals. No extra pop-ups during the run.',
            es: 'El resultado de la partida muestra el progreso de cada misión y las medallas nuevas. Durante la partida, nada de avisos extra.',
          },
        ],
      },
    ],
  },
  {
    date: '2026-10-13',
    title: { pt: 'Lançamento', en: 'Launch', es: 'Lanzamiento' },
    highlights: [
      { pt: 'Sobreviva 15 minutos de hordas com os 27 iniciais, de Kanto a Paldea.', en: 'Survive 15 minutes of hordes with all 27 starters, from Kanto to Paldea.', es: 'Sobrevive 15 minutos de hordas con los 27 iniciales, de Kanto a Paldea.' },
      { pt: 'Ovos com 25 Pokémon novos para jogar e uma Pokédex dentro do jogo.', en: 'Eggs with 25 new Pokémon to play and an in-game Pokédex.', es: 'Huevos con 25 Pokémon nuevos para jugar y una Pokédex dentro del juego.' },
      { pt: 'Fendas lendárias, modo sem fim e o Arceus caçando você.', en: 'Legendary rifts, endless mode and Arceus hunting you down.', es: 'Grietas legendarias, modo sin fin y Arceus cazándote.' },
      { pt: 'Cinco biomas com clima, shinies e chefes lendários.', en: 'Five biomes with weather, shinies and legendary bosses.', es: 'Cinco biomas con clima, shinies y jefes legendarios.' },
      { pt: 'Poké Mart, evolução de golpes e versão para celular.', en: 'The Poké Mart, move evolutions and a mobile version.', es: 'Poké Mart, evolución de movimientos y versión para celular.' },
    ],
    changes: [
      {
        title: { pt: 'Ovos e 25 Pokémon novos para jogar', en: 'Eggs and 25 new Pokémon to play', es: 'Huevos y 25 Pokémon nuevos para jugar' },
        notes: [
          {
            pt: 'Chefes, baús trancados e fendas às vezes deixam um ovo. Ele vai para a incubadora (3 vagas) e choca com os passos que você dá nas partidas.',
            en: 'Bosses, locked chests and rifts sometimes leave an egg. It goes to the incubator (3 slots) and hatches with the steps you take in runs.',
            es: 'Los jefes, los cofres cerrados y las grietas a veces dejan un huevo. Va a la incubadora (3 espacios) y eclosiona con los pasos que das en las partidas.',
          },
          {
            pt: '25 famílias jogáveis saem dos ovos, de todos os tipos e gerações: de Pichu, Eevee e Machop a Gastly, Riolu e Zorua, e os raros Dratini, Larvitar, Beldum, Gible e Dreepy. Cada uma com golpe, especial e evolução no meio da partida.',
            en: '25 playable families hatch from eggs, from every type and generation: from Pichu, Eevee and Machop to Gastly, Riolu and Zorua, plus the rare Dratini, Larvitar, Beldum, Gible and Dreepy. Each one with its own move, special and mid-run evolution.',
            es: '25 familias jugables salen de los huevos, de todos los tipos y generaciones: de Pichu, Eevee y Machop a Gastly, Riolu y Zorua, y los raros Dratini, Larvitar, Beldum, Gible y Dreepy. Cada una con movimiento, especial y evolución a mitad de la partida.',
          },
          {
            pt: 'Chocar é um momento: o ovo balança, racha e o Pokémon aparece com o seu grito. 1% de chance de sair shiny, e aí ele é shiny em todas as partidas.',
            en: 'Hatching is a moment: the egg wobbles, cracks and the Pokémon pops out with its cry. A 1% chance to hatch shiny, and then it stays shiny in every run.',
            es: 'Eclosionar es todo un momento: el huevo se balancea, se agrieta y el Pokémon aparece con su grito. 1% de probabilidad de salir shiny, y entonces es shiny en todas las partidas.',
          },
          {
            pt: 'A escolha de parceiro ganhou a aba Ovos, com os chocados e as silhuetas dos que faltam. Repetidos e ovos sem vaga viram Poké Dollars.',
            en: 'The Pokémon select has a new Eggs tab with your hatchlings and silhouettes of the rest. Duplicates and eggs with no room become Poké Dollars.',
            es: 'La selección de compañero ahora tiene la pestaña Huevos, con los eclosionados y las siluetas de los que faltan. Los repetidos y los huevos sin espacio se convierten en Poké Dollars.',
          },
        ],
      },
      {
        title: { pt: 'Pokédex dentro do jogo', en: 'An in-game Pokédex', es: 'Pokédex dentro del juego' },
        notes: [
          {
            pt: 'O botão Pokédex do título agora abre a Pokédex do jogo: todas as espécies, com as que você viu, quantas derrotou e quais capturou. As que faltam aparecem como "?".',
            en: 'The Pokédex button on the title now opens the in-game Pokédex: every species, with the ones you have seen, how many you defeated and which you caught. Missing ones show as "?".',
            es: 'El botón Pokédex del título ahora abre la Pokédex del juego: todas las especies, con las que viste, cuántas derrotaste y cuáles atrapaste. Las que faltan aparecen como "?".',
          },
          {
            pt: 'Shiny derrotado vira seu: ele entra na Pokédex como capturado, com o brilho.',
            en: 'A defeated shiny is yours: it joins the Pokédex as caught, sparkle and all.',
            es: 'Un shiny derrotado es tuyo: entra en la Pokédex como atrapado, con su brillo.',
          },
          {
            pt: 'O fim da partida mostra o que entrou de novo, como "+3 espécies novas · 1 shiny capturado".',
            en: 'The end of a run shows what is new, like "+3 new species · 1 shiny caught".',
            es: 'El final de la partida muestra lo que entró de nuevo, como "+3 especies nuevas · 1 shiny atrapado".',
          },
        ],
      },
      {
        title: { pt: 'Avisos em fila e 3 fendas por partida', en: 'Queued notices and 3 rifts per run', es: 'Avisos en fila y 3 grietas por partida' },
        notes: [
          {
            pt: 'Os avisos agora fazem fila numa coluna, sem cobrir um ao outro, o HUD ou o seu Pokémon. Eles esperam o menu de nível e a evolução terminarem, então nenhum se perde. No celular deitado, eles ficam no canto direito.',
            en: 'Notices now line up in a column, without covering each other, the HUD or your Pokémon. They wait for the level-up menu and evolutions to finish, so none get lost. On a phone held sideways, they sit on the right.',
            es: 'Los avisos ahora hacen fila en una columna, sin taparse entre sí ni tapar el HUD o tu Pokémon. Esperan a que terminen el menú de nivel y la evolución, así que ninguno se pierde. En el celular en horizontal, quedan en la esquina derecha.',
          },
          {
            pt: 'A fenda lendária espera um chefe vivo cair por até 45 segundos e depois abre mesmo assim. Toda partida tem 3 fendas, mesmo quando os chefes demoram.',
            en: 'A legendary rift waits up to 45 seconds for a living boss to fall, then opens anyway. Every run gets 3 rifts, even when bosses take a while.',
            es: 'La grieta legendaria espera hasta 45 segundos a que caiga un jefe vivo y después se abre de todos modos. Cada partida tiene 3 grietas, aunque los jefes tarden.',
          },
          {
            pt: 'Ao sair de uma fenda, a troca de clima espera alguns segundos, para não chegar junto com o loot.',
            en: 'When you leave a rift, the weather waits a few seconds to change, so it doesn\'t arrive along with the loot.',
            es: 'Al salir de una grieta, el cambio de clima espera unos segundos, para no llegar junto con el botín.',
          },
        ],
      },
      {
        title: { pt: 'Tudo junto: horda do bioma e Dragões', en: 'All together: biome hordes and Dragons', es: 'Todo junto: horda del bioma y Dragones' },
        notes: [
          {
            pt: 'A horda segue o bioma: as espécies novas de cada fase puxam para os tipos do lugar (Planta e Inseto na floresta, Pedra e Terra na caverna, Fantasma e Psíquico na torre).',
            en: 'The horde follows the biome: each stage\'s new species lean towards the local types (Grass and Bug in the forest, Rock and Ground in the cave, Ghost and Psychic in the tower).',
            es: 'La horda sigue al bioma: las especies nuevas de cada fase tiran hacia los tipos del lugar (Planta y Bicho en el bosque, Roca y Tierra en la cueva, Fantasma y Psíquico en la torre).',
          },
          {
            pt: 'O tipo Dragão chegou à horda com 15 espécies, de Dratini a Flygon. Dragões resistem a Fogo, Água, Planta e Elétrico e sofrem com Gelo, Dragão e Fada. A horda agora tem 193 espécies.',
            en: 'Dragon types join the horde with 15 species, from Dratini to Flygon. Dragons resist Fire, Water, Grass and Electric and fall to Ice, Dragon and Fairy. The horde now has 193 species.',
            es: 'El tipo Dragón llegó a la horda con 15 especies, de Dratini a Flygon. Los Dragones resisten Fuego, Agua, Planta y Eléctrico y sufren con Hielo, Dragón y Hada. La horda ahora tiene 193 especies.',
          },
          {
            pt: 'Pokémon com comportamento entram no sorteio da partida, no máximo um por fase a partir de 1:00. Bronzor, Drifloon, Lokix e Vikavolt também ganharam um.',
            en: 'Pokémon with a behavior join each run\'s draw, at most one per stage from 1:00. Bronzor, Drifloon, Lokix and Vikavolt got one too.',
            es: 'Los Pokémon con comportamiento entran en el sorteo de la partida, como máximo uno por fase a partir de 1:00. Bronzor, Drifloon, Lokix y Vikavolt también recibieron uno.',
          },
          {
            pt: 'Dentro de uma fenda o clima e a troca de bioma esperam lá fora, e os lendários das fendas e o Arceus carregam em segundo plano.',
            en: 'Inside a rift, the weather and the biome change wait outside, and the rift legendaries and Arceus load in the background.',
            es: 'Dentro de una grieta, el clima y el cambio de bioma esperan afuera, y los legendarios de las grietas y Arceus cargan en segundo plano.',
          },
        ],
      },
      {
        title: { pt: 'Horda de todas as gerações', en: 'A horde from every generation', es: 'Una horda de todas las generaciones' },
        notes: [
          {
            pt: '171 Pokémon selvagens das 9 gerações. Cada partida sorteia o seu elenco, com poucas espécies novas por fase.',
            en: '171 wild Pokémon from all 9 generations. Every run draws its own cast, with only a few new species per stage.',
            es: '171 Pokémon salvajes de las 9 generaciones. Cada partida sortea su elenco, con pocas especies nuevas por fase.',
          },
          {
            pt: 'Os inimigos são divididos em 5 faixas pelo total de status base: básicos no começo, evoluções no fim. Revoadas e cercos usam o elenco da partida.',
            en: 'Enemies are split into 5 tiers by base stat total: basic Pokémon early, evolved ones late. Swarms and rings use the run\'s cast.',
            es: 'Los enemigos se dividen en 5 rangos según el total de estadísticas base: básicos al principio, evoluciones al final. Las bandadas y los cercos usan el elenco de la partida.',
          },
          {
            pt: 'A partida começa mais rápido: só o primeiro elenco é baixado antes, o resto chega em segundo plano.',
            en: 'Runs start faster: only the opening cast is downloaded up front, the rest streams in the background.',
            es: 'La partida empieza más rápido: solo el primer elenco se descarga antes, el resto llega en segundo plano.',
          },
          {
            pt: 'Pokédex com filtro por faixa e o Guia com a seção da horda selvagem.',
            en: 'A tier filter in the Pokédex and a wild horde section in the guide.',
            es: 'Pokédex con filtro por rango y la Guía con la sección de la horda salvaje.',
          },
        ],
      },
      {
        title: { pt: 'Fendas lendárias e modo sem fim', en: 'Legendary rifts and endless mode', es: 'Grietas legendarias y modo infinito' },
        notes: [
          {
            pt: 'Algumas vezes por partida, uma fenda se abre no mapa. Entre nela para enfrentar Lugia, Ho-Oh, Kyogre, Groudon, Rayquaza ou Dialga numa arena fechada, com ataques próprios de cada lendário.',
            en: 'A few times per run, a rift opens on the map. Step in to face Lugia, Ho-Oh, Kyogre, Groudon, Rayquaza or Dialga in a walled arena, each with its own attacks.',
            es: 'Algunas veces por partida, una grieta se abre en el mapa. Entra en ella para enfrentar a Lugia, Ho-Oh, Kyogre, Groudon, Rayquaza o Dialga en una arena cerrada, con ataques propios de cada legendario.',
          },
          {
            pt: 'Vencer paga muita EXP, Poké Dollars, Poké Balls, itens e cura. Às vezes o lendário é shiny e paga o dobro. Se o tempo acabar, a fenda colapsa e joga você de volta.',
            en: 'Winning pays lots of EXP, Poké Dollars, Poké Balls, items and a heal. Sometimes the legendary is shiny and pays double. If time runs out, the rift collapses and throws you back.',
            es: 'Ganar paga mucha EXP, Poké Dollars, Poké Balls, objetos y curación. A veces el legendario es shiny y paga el doble. Si se acaba el tiempo, la grieta colapsa y te devuelve afuera.',
          },
          {
            pt: 'Depois de derrotar Mewtwo, continue no modo sem fim: a horda não para de crescer e Arceus vem caçar você às 20:00. Dá para derrotá-lo, se você for muito forte.',
            en: 'After beating Mewtwo, keep going in endless mode: the horde keeps growing and Arceus comes hunting at 20:00. It can be beaten, if you are strong enough.',
            es: 'Después de derrotar a Mewtwo, sigue en el modo infinito: la horda no deja de crecer y Arceus viene a cazarte a las 20:00. Se le puede derrotar, si eres muy fuerte.',
          },
          {
            pt: 'O tempo sobrevivido agora vale mais: cada minuto além de 15:00 rende Poké Dollars extras no fim da partida.',
            en: 'Time survived is worth more now: every minute past 15:00 pays extra Poké Dollars at the end of the run.',
            es: 'El tiempo sobrevivido ahora vale más: cada minuto después de las 15:00 da Poké Dollars extra al final de la partida.',
          },
        ],
      },
      {
        title: { pt: 'Biomas e clima', en: 'Biomes and weather', es: 'Biomas y clima' },
        notes: [
          {
            pt: 'A partida agora atravessa cinco biomas: Rota 1, Floresta de Viridian, Monte Moon, Monte Prateado e Torre de Lavender, cada um com visual, itens quebráveis e música próprios.',
            en: 'A run now walks through five biomes: Route 1, Viridian Forest, Mt. Moon, Mt. Silver and Lavender Tower, each with its own look, breakables and music.',
            es: 'La partida ahora atraviesa cinco biomas: Ruta 1, Bosque Verde, Monte Moon, Monte Plateado y Torre Lavanda, cada uno con aspecto, objetos rompibles y música propios.',
          },
          {
            pt: 'Clima que muda durante a partida e vale para todos: sol forte (Fogo ×1,5, Água ×0,75), chuva (o inverso), tempestade de areia, neve e névoa.',
            en: 'Weather that changes during the run and applies to everyone: harsh sunlight (Fire ×1.5, Water ×0.75), rain (the opposite), sandstorm, snow and fog.',
            es: 'Clima que cambia durante la partida y vale para todos: sol intenso (Fuego ×1.5, Agua ×0.75), lluvia (al revés), tormenta de arena, nieve y niebla.',
          },
          {
            pt: 'Quatro temas novos na trilha sonora, um por bioma.',
            en: 'Four new soundtrack themes, one per biome.',
            es: 'Cuatro temas nuevos en la banda sonora, uno por bioma.',
          },
        ],
      },
      {
        title: { pt: 'Inimigos com personalidade', en: 'Enemies with personality', es: 'Enemigos con personalidad' },
        notes: [
          {
            pt: 'Seis comportamentos novos na horda: Chansey cura os aliados, Bronzong protege com um escudo que absorve dano, Nidoqueen chama Nidoran, Voltorb e Electrode explodem, Magnemite dispara raios e Hitmonlee salta sobre a horda.',
            en: 'Six new behaviors in the horde: Chansey heals its allies, Bronzong shields them with a ward that soaks damage, Nidoqueen calls in Nidoran, Voltorb and Electrode explode, Magnemite fires beams and Hitmonlee leaps over the horde.',
            es: 'Seis comportamientos nuevos en la horda: Chansey cura a sus aliados, Bronzong los protege con un escudo que absorbe daño, Nidoqueen llama a Nidoran, Voltorb y Electrode explotan, Magnemite dispara rayos y Hitmonlee salta sobre la horda.',
          },
          {
            pt: 'Todo ataque avisa antes: círculo vermelho, linha ou sombra no chão, piscando mais rápido quando o golpe está perto. A explosão do Voltorb fere os inimigos também.',
            en: 'Every attack warns you first: a red circle, a line or a shadow on the ground, blinking faster as the hit gets close. Voltorb\'s blast hurts enemies too.',
            es: 'Todo ataque avisa antes: círculo rojo, línea o sombra en el suelo, que parpadea más rápido cuando el golpe está cerca. La explosión de Voltorb también hiere a los enemigos.',
          },
          {
            pt: 'Um cerco de Voltorb aos 4:30 e uma seção nova no guia.',
            en: 'A ring of Voltorb at 4:30 and a new guide section.',
            es: 'Un cerco de Voltorb a las 4:30 y una sección nueva en la guía.',
          },
        ],
      },
      {
        title: { pt: 'Eventos no mapa', en: 'Map events', es: 'Eventos en el mapa' },
        notes: [
          {
            pt: 'Pontos de interesse surgem durante a partida e fazem você escolher para onde ir: altares de buff, fontes que curam e baús trancados que pedem 3 segundos dentro do anel enquanto uma emboscada fecha o cerco.',
            en: 'Points of interest show up during a run and make you choose where to go: buff altars, healing fountains and locked chests that need 3 seconds inside their ring while an ambush closes in.',
            es: 'Aparecen puntos de interés durante la partida que te hacen elegir adónde ir: altares de mejora, fuentes que curan y cofres cerrados que piden 3 segundos dentro del anillo mientras una emboscada cierra el cerco.',
          },
          {
            pt: 'Armadilhas de espinhos e bombas ferem você e a horda: atraia os selvagens para cima delas.',
            en: 'Spike and bomb traps hurt you and the horde alike: lure the wild Pokémon onto them.',
            es: 'Las trampas de púas y las bombas te hieren a ti y a la horda: atrae a los salvajes hacia ellas.',
          },
          {
            pt: 'Um Meowth foge com moedas: cada golpe derruba uma, e se ele desmaiar vem o Pay Day.',
            en: 'A Meowth runs off with coins: every hit knocks one loose, and if it faints you get the Pay Day.',
            es: 'Un Meowth huye con monedas: cada golpe le hace soltar una, y si se debilita llega el Pay Day.',
          },
          {
            pt: 'Setas na borda da tela apontam para os eventos importantes.',
            en: 'Arrows on the screen edge point to the important events.',
            es: 'Flechas en el borde de la pantalla apuntan a los eventos importantes.',
          },
        ],
      },
      {
        title: {
          pt: 'Site: Pokédex, guia, novidades e página legal',
          en: 'Website: Pokédex, guide, changelog and legal page',
          es: 'Sitio: Pokédex, guía, novedades y página legal',
        },
        notes: [
          {
            pt: 'Pokédex com todos os Pokémon do jogo, sprites animados, versão shiny, filtros por região, tipo e papel, e busca.',
            en: 'A Pokédex with every Pokémon in the game, animated sprites, shiny forms, region, type and role filters, and search.',
            es: 'Pokédex con todos los Pokémon del juego, sprites animados, versión shiny, filtros por región, tipo y rol, y búsqueda.',
          },
          {
            pt: 'Guia completo de como jogar, com os números do próprio jogo.',
            en: 'A complete how-to-play guide, with the game\'s own numbers.',
            es: 'Guía completa de cómo jugar, con los números del propio juego.',
          },
          {
            pt: 'Esta página de novidades e uma página de legal, privacidade e créditos.',
            en: 'This changelog and a legal, privacy and credits page.',
            es: 'Esta página de novedades y una página legal, de privacidad y de créditos.',
          },
        ],
      },
      {
        title: { pt: 'Nova tela de título', en: 'New title screen', es: 'Nueva pantalla de título' },
        notes: [
          {
            pt: 'Tela de título com um campo vivo ao fundo, logo em pixel art e menu: Jogar, Pokédex, Como jogar e Ajustes.',
            en: 'A title screen with a living meadow behind it, a pixel-art logo and a menu: Play, Pokédex, How to play and Settings.',
            es: 'Pantalla de título con un campo vivo de fondo, logo en pixel art y menú: Jugar, Pokédex, Cómo jugar y Ajustes.',
          },
          {
            pt: 'Os menus agora funcionam no controle: D-pad ou analógico esquerdo para navegar, A confirma, B volta e Start pausa.',
            en: 'Menus now work on a gamepad: D-pad or left stick to navigate, A confirms, B goes back and Start pauses.',
            es: 'Los menús ahora funcionan con control: D-pad o stick izquierdo para navegar, A confirma, B vuelve y Start pausa.',
          },
        ],
      },
      {
        title: { pt: 'Trilha chiptune original e Ajustes', en: 'Original chiptune soundtrack and Settings', es: 'Banda sonora chiptune original y Ajustes' },
        notes: [
          {
            pt: 'Trilha sonora original composta em código e sintetizada ao vivo: tema de vila nos menus, marcha na partida e tema de chefe.',
            en: 'An original soundtrack composed in code and synthesized live: a village theme in the menus, a march for the run and a boss theme.',
            es: 'Banda sonora original compuesta en código y sintetizada en vivo: tema de pueblo en los menús, marcha en la partida y tema de jefe.',
          },
          {
            pt: 'Tela de Ajustes, no título e na pausa: volume da música e dos efeitos, som, números de dano, tremor de tela e idioma.',
            en: 'A Settings screen, on the title screen and in the pause menu: music and effects volume, sound, damage numbers, screen shake and language.',
            es: 'Pantalla de Ajustes, en el título y en la pausa: volumen de la música y de los efectos, sonido, números de daño, vibración de pantalla e idioma.',
          },
        ],
      },
      {
        title: {
          pt: 'Páginas em português e inglês para buscadores',
          en: 'Portuguese and English pages for search engines',
          es: 'Páginas en portugués e inglés para buscadores',
        },
        notes: [
          {
            pt: 'Uma URL por idioma (/ e /en/), com descrição do jogo legível por buscadores e IAs.',
            en: 'One URL per language (/ and /en/), with a game description that search engines and AI assistants can read.',
            es: 'Una URL por idioma (/ y /en/), con una descripción del juego legible por buscadores e IA.',
          },
          {
            pt: 'Sitemap, robots.txt, llms.txt e dados estruturados.',
            en: 'Sitemap, robots.txt, llms.txt and structured data.',
            es: 'Sitemap, robots.txt, llms.txt y datos estructurados.',
          },
        ],
      },
      {
        title: { pt: 'Inglês e português', en: 'English and Portuguese', es: 'Inglés y portugués' },
        notes: [
          {
            pt: 'O jogo inteiro em português e inglês: menus, HUD, golpes, itens e Poké Mart. Nomes de Pokémon, golpes e itens seguem os oficiais em inglês.',
            en: 'The whole game in English and Portuguese: menus, HUD, moves, items and the Poké Mart. Pokémon, move and item names keep their official English names.',
            es: 'Todo el juego en portugués e inglés: menús, HUD, movimientos, objetos y Poké Mart. Los nombres de Pokémon, movimientos y objetos siguen los oficiales en inglés.',
          },
          {
            pt: 'O idioma vem do navegador e pode ser trocado no título (PT | EN ou tecla I) e na pausa.',
            en: 'The language follows your browser and can be switched on the title screen (PT | EN or the I key) and in the pause menu.',
            es: 'El idioma se toma del navegador y se puede cambiar en el título (PT | EN o tecla I) y en la pausa.',
          },
        ],
      },
      {
        title: { pt: 'Código aberto', en: 'Open source', es: 'Código abierto' },
        notes: [
          {
            pt: 'O código está no GitHub sob a licença MIT, com créditos para cada artista dos sprites.',
            en: 'The code is on GitHub under the MIT license, with credit for every sprite artist.',
            es: 'El código está en GitHub bajo la licencia MIT, con créditos para cada artista de los sprites.',
          },
          { pt: 'Avisos legais de fan game não oficial.', en: 'Legal notices for an unofficial fan game.', es: 'Avisos legales de fan game no oficial.' },
        ],
      },
      {
        title: { pt: 'Poké Dollars e Poké Mart', en: 'Poké Dollars and the Poké Mart', es: 'Poké Dollars y Poké Mart' },
        notes: [
          {
            pt: 'Inimigos soltam Poké Dollars (₽), e chefes soltam uma chuva deles. No fim da partida entra um bônus por tempo, derrotados e vitória.',
            en: 'Enemies drop Poké Dollars (₽), and bosses shower them. A bonus for time, fainted foes and winning comes at the end of the run.',
            es: 'Los enemigos sueltan Poké Dollars (₽), y los jefes sueltan una lluvia de ellos. Al final de la partida entra un bono por tiempo, derrotados y victoria.',
          },
          {
            pt: 'Poké Mart com melhorias permanentes: HP Up, Protein, Iron, Carbos, Calcium, Zinc, PP Up, Exp. Charm, Amulet Coin, Ability Capsule e Escape Rope.',
            en: 'A Poké Mart with permanent upgrades: HP Up, Protein, Iron, Carbos, Calcium, Zinc, PP Up, Exp. Charm, Amulet Coin, Ability Capsule and Escape Rope.',
            es: 'Poké Mart con mejoras permanentes: HP Up, Protein, Iron, Carbos, Calcium, Zinc, PP Up, Exp. Charm, Amulet Coin, Ability Capsule y Escape Rope.',
          },
          { pt: 'Trocar e Pular ofertas ao subir de nível.', en: 'Reroll and Skip on level up.', es: 'Cambiar y Saltar ofertas al subir de nivel.' },
        ],
      },
      {
        title: { pt: 'Evolução de golpes', en: 'Move evolutions', es: 'Evolución de movimientos' },
        notes: [
          {
            pt: 'Golpe no nível máximo + o item certo = um golpe evoluído, como Ember + Charcoal → Flamethrower.',
            en: 'A maxed move plus the right item becomes an evolved move, like Ember + Charcoal → Flamethrower.',
            es: 'Movimiento en el nivel máximo + el objeto correcto = un movimiento evolucionado, como Ember + Charcoal → Flamethrower.',
          },
          {
            pt: '10 evoluções e 7 itens de tipo novos (Charcoal, Mystic Water, Miracle Seed, Silk Scarf, Magnet, Poison Barb e Sharp Beak).',
            en: '10 evolutions and 7 new type items (Charcoal, Mystic Water, Miracle Seed, Silk Scarf, Magnet, Poison Barb and Sharp Beak).',
            es: '10 evoluciones y 7 objetos de tipo nuevos (Charcoal, Mystic Water, Miracle Seed, Silk Scarf, Magnet, Poison Barb y Sharp Beak).',
          },
        ],
      },
      {
        title: { pt: 'Shinies e chefes lendários', en: 'Shinies and legendary bosses', es: 'Shinies y jefes legendarios' },
        notes: [
          {
            pt: 'Pokémon selvagens shiny (1 em 450) viram elites que soltam Poké Ball, e o seu inicial pode ser shiny (1 em 64).',
            en: 'Shiny wild Pokémon (1 in 450) become elites that drop a Poké Ball, and your starter can be shiny (1 in 64).',
            es: 'Los Pokémon salvajes shiny (1 en 450) se vuelven élites que sueltan una Poké Ball, y tu inicial puede ser shiny (1 en 64).',
          },
          {
            pt: 'Articuno, Zapdos, Moltres e Mewtwo como chefes com ataques próprios. Às vezes Mew aparece no final.',
            en: 'Articuno, Zapdos, Moltres and Mewtwo as bosses with their own attacks. Sometimes Mew shows up at the end.',
            es: 'Articuno, Zapdos, Moltres y Mewtwo como jefes con ataques propios. A veces Mew aparece al final.',
          },
        ],
      },
      {
        title: { pt: 'Os 27 iniciais', en: 'All 27 starters', es: 'Los 27 iniciales' },
        notes: [
          {
            pt: 'O trio inicial de todas as regiões, de Kanto a Paldea, com as 3 evoluções (Nv 12 e Nv 28), status e golpes próprios.',
            en: 'The starter trio of every region, Kanto to Paldea, with all 3 stages (Lv 12 and Lv 28), their own stats and moves.',
            es: 'El trío inicial de todas las regiones, de Kanto a Paldea, con las 3 evoluciones (Nv. 12 y Nv. 28), estadísticas y movimientos propios.',
          },
          {
            pt: '13 golpes novos e os tipos Aço, Sombrio e Fada.',
            en: '13 new moves and the Steel, Dark and Fairy types.',
            es: '13 movimientos nuevos y los tipos Acero, Siniestro y Hada.',
          },
          {
            pt: 'Nova escolha de inicial com abas por região e painel de inspeção.',
            en: 'A new starter select with region tabs and an inspect panel.',
            es: 'Nueva selección de inicial con pestañas por región y panel de inspección.',
          },
        ],
      },
      {
        title: { pt: 'Itens no mapa', en: 'Map items', es: 'Objetos en el mapa' },
        notes: [
          {
            pt: 'Item Balls, Berry Trees e mato alto pelo mapa. Quebre para pegar Potion, Rare Candy, Exp. Share, Poké Flute, Max Repel, Voltorb, X Attack, X Speed e Revive.',
            en: 'Item Balls, Berry Trees and tall grass around the map. Break them for Potions, Rare Candies, Exp. Share, the Poké Flute, Max Repel, Voltorb, X Attack, X Speed and Revive.',
            es: 'Item Balls, Berry Trees y hierba alta por el mapa. Rómpelos para conseguir Potion, Rare Candy, Exp. Share, Poké Flute, Max Repel, Voltorb, X Attack, X Speed y Revive.',
          },
        ],
      },
      {
        title: { pt: 'Condições de status', en: 'Status conditions', es: 'Problemas de estado' },
        notes: [
          {
            pt: 'Queimadura, veneno e paralisia, como nos jogos. Novos itens King\'s Rock e Toxic Orb.',
            en: 'Burn, poison and paralysis, like on the handhelds. New held items: King\'s Rock and Toxic Orb.',
            es: "Quemadura, veneno y parálisis, como en los juegos. Nuevos objetos King's Rock y Toxic Orb.",
          },
        ],
      },
      {
        title: { pt: 'Ataque especial', en: 'Special attack', es: 'Ataque especial' },
        notes: [
          {
            pt: 'Um ataque manual com recarga (Espaço, botão na tela ou A / ✕ do controle): Flare Blitz, Hydro Pump e Grass Knot, que viram Blast Burn, Hydro Cannon e Frenzy Plant na evolução final.',
            en: 'A manual attack on a cooldown (Space, the on-screen button or the gamepad A / ✕): Flare Blitz, Hydro Pump and Grass Knot, which become Blast Burn, Hydro Cannon and Frenzy Plant at the final evolution.',
            es: 'Un ataque manual con recarga (Espacio, botón en pantalla o A / ✕ del control): Flare Blitz, Hydro Pump y Grass Knot, que se vuelven Blast Burn, Hydro Cannon y Frenzy Plant en la evolución final.',
          },
        ],
      },
      {
        title: { pt: 'Versão para celular', en: 'Mobile version', es: 'Versión para celular' },
        notes: [
          {
            pt: 'Joystick de toque flutuante, botão de pausa na tela e layout para retrato e paisagem.',
            en: 'A floating touch joystick, an on-screen pause button and layouts for portrait and landscape.',
            es: 'Joystick táctil flotante, botón de pausa en pantalla y diseño para vertical y horizontal.',
          },
          { pt: 'Dá para instalar como app em tela cheia.', en: 'Installable as a fullscreen app.', es: 'Se puede instalar como app a pantalla completa.' },
        ],
      },
      {
        title: { pt: 'Primeira versão', en: 'First release', es: 'Primera versión' },
        notes: [
          {
            pt: 'Sobreviva 15 minutos de hordas com Charmander, Squirtle ou Bulbasaur: golpes automáticos, níveis, evolução no meio da partida e chefes.',
            en: 'Survive 15 minutes of hordes with Charmander, Squirtle or Bulbasaur: automatic moves, level ups, mid-run evolution and bosses.',
            es: 'Sobrevive 15 minutos de hordas con Charmander, Squirtle o Bulbasaur: movimientos automáticos, niveles, evolución a mitad de partida y jefes.',
          },
        ],
      },
    ],
  },
]

/**
 * The updates out by `day` (a `YYYY-MM-DD` key), newest first: one dated after it waits for its day,
 * so an update can ship ahead of what it tells (an event that opens by itself at midnight). Whoever
 * shows the changelog asks with its own day: the lobby's Novidades the Brasília day on the device, the
 * site's page and sitemap the day of the build.
 */
export const updatesBy = (day: string, updates: readonly ChangelogUpdate[] = CHANGELOG): readonly ChangelogUpdate[] => updates.filter((u) => u.date <= day)
