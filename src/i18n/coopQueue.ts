import type { CoopQueueRefusal } from '../net/coopQueue'

/**
 * The co-op public queue's words (`ui/coopQueue.ts`, and the room's strip in
 * `ui/coopRoom.ts`). A table per language (`pt` is the reference). They never
 * say how many are waiting nor how long it will take: nobody knows.
 */
type Words = {
  /** The hub's button, and the line under it. */
  find: string
  findNote: string
  title: string
  intro: string
  mode: string
  modes: { normal: string; legend: string }
  /** The Modo Lendário, for a player with no legend captured. */
  legendLocked: string
  any: string
  /** What picking one difficulty (or any) means. */
  anyNote: string
  oneNote: string
  search: string
  back: string
  cancel: string
  connecting: string
  searching: string
  /** Beside the clock. */
  elapsed: string
  keepOpen: string
  reconnecting: string
  /** After a while with nobody: the ways out. */
  slow: string
  slowTip: string
  takeAny: string
  takingAny: string
  invite: string
  solo: string
  found: string
  joining: string
  /** The other seat while nobody is there. */
  seat: string
  far: string
  /** Back in line after a room that didn't work. */
  retry: string
  again: string
  update: string
  problem: Record<CoopQueueRefusal | 'lost' | 'unavailable' | 'room', string>
  /** In the room the queue made. */
  room: { here: string; coming: string; back: string; missing: string; left: string; next: string; waitPartner: string }
  hintKeys: string
  hintTouch: string
}

export const COOP_QUEUE_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    find: 'Encontrar parceiro',
    findNote: 'Jogue com quem também está procurando agora.',
    title: 'ENCONTRAR PARCEIRO',
    intro: 'A fila junta você com outra pessoa que também está procurando. Vocês caem na mesma sala e jogam o co-op de sempre.',
    mode: 'Modo',
    modes: { normal: 'Normal', legend: 'Lendário' },
    legendLocked: 'Para procurar no Modo Lendário, capture um lendário no solo.',
    any: 'Qualquer',
    anyNote: 'Combina com qualquer pessoa. Se ela também aceitar todas, vale a de quem esperou mais.',
    oneNote: 'Só combina com quem aceitar esta dificuldade.',
    search: 'Procurar',
    back: 'Voltar',
    cancel: 'Cancelar',
    connecting: 'Conectando à fila…',
    searching: 'Procurando parceiro…',
    elapsed: 'Procurando há',
    keepOpen: 'Deixe o jogo aberto: ele avisa quando alguém aparecer.',
    reconnecting: 'A conexão caiu. Voltando para a fila…',
    slow: 'Ninguém apareceu ainda.',
    slowTip: 'Pode ter pouca gente procurando agora. Continue esperando ou escolha outro caminho:',
    takeAny: 'Aceitar qualquer dificuldade',
    takingAny: 'Agora vale qualquer dificuldade.',
    invite: 'Convidar por link',
    solo: 'Jogar solo',
    found: 'Parceiro encontrado!',
    joining: 'Entrando na sala…',
    seat: 'Procurando…',
    far: 'Seu parceiro está longe: a partida pode ter atraso.',
    retry: 'Não deu para entrar naquela sala. Procurando outra pessoa…',
    again: 'Procurar de novo',
    update: 'Atualizar',
    problem: {
      auth: 'Não deu para confirmar sua conta. Entre de novo e tente outra vez.',
      replaced: 'Sua conta entrou na fila em outra aba ou aparelho. A busca continua lá.',
      build: 'Saiu uma versão nova do jogo. Atualize para procurar um parceiro.',
      closed: 'A fila pública está fechada agora. Link, código e convite de amigo continuam funcionando.',
      timeout: 'Ninguém apareceu desta vez, e a busca parou para não deixar você preso na fila.',
      lost: 'A conexão com a fila caiu e não voltou.',
      unavailable: 'A fila pública não está respondendo. Link, código e convite de amigo continuam funcionando.',
      room: 'Não deu para entrar na sala com o parceiro.',
    },
    room: {
      here: 'Vocês se encontraram na fila pública.',
      coming: 'Seu parceiro está entrando na sala…',
      back: 'A conexão do seu parceiro caiu. Esperando voltar…',
      missing: 'Seu parceiro não entrou na sala.',
      left: 'Seu parceiro saiu da sala.',
      next: 'Procurar outro parceiro',
      waitPartner: 'Esperando seu parceiro…',
    },
    hintKeys: '↑ ↓ escolher · ENTER confirmar · ESC voltar',
    hintTouch: 'Toque para escolher',
  },
  en: {
    find: 'Find a partner',
    findNote: 'Play with someone who is also looking right now.',
    title: 'FIND A PARTNER',
    intro: 'The queue pairs you with someone else who is looking too. You both land in the same room and play co-op as usual.',
    mode: 'Mode',
    modes: { normal: 'Normal', legend: 'Legend' },
    legendLocked: 'To search in Legend mode, capture a legend in a solo run first.',
    any: 'Any',
    anyNote: 'Matches with anyone. If they take any too, the one who waited longer decides.',
    oneNote: 'Only matches with players who take this difficulty.',
    search: 'Search',
    back: 'Back',
    cancel: 'Cancel',
    connecting: 'Joining the queue…',
    searching: 'Looking for a partner…',
    elapsed: 'Searching for',
    keepOpen: 'Keep the game open: it lets you know when someone shows up.',
    reconnecting: 'Connection lost. Getting back in the queue…',
    slow: 'Nobody has shown up yet.',
    slowTip: 'There may be few players looking right now. Keep waiting, or go another way:',
    takeAny: 'Accept any difficulty',
    takingAny: 'Any difficulty goes now.',
    invite: 'Invite by link',
    solo: 'Play solo',
    found: 'Partner found!',
    joining: 'Joining the room…',
    seat: 'Searching…',
    far: 'Your partner is far away: the run may lag.',
    retry: 'Could not get into that room. Looking for someone else…',
    again: 'Search again',
    update: 'Update',
    problem: {
      auth: 'Could not confirm your account. Sign in again and retry.',
      replaced: 'Your account joined the queue in another tab or device. The search goes on there.',
      build: 'A new version of the game is out. Update to look for a partner.',
      closed: 'The public queue is closed right now. Links, codes and friend invites still work.',
      timeout: 'Nobody showed up this time, and the search stopped so you are not stuck in the queue.',
      lost: 'The connection to the queue dropped and did not come back.',
      unavailable: 'The public queue is not answering. Links, codes and friend invites still work.',
      room: 'Could not get into the room with your partner.',
    },
    room: {
      here: 'You two met in the public queue.',
      coming: 'Your partner is joining the room…',
      back: 'Your partner lost their connection. Waiting for them…',
      missing: 'Your partner never joined the room.',
      left: 'Your partner left the room.',
      next: 'Find another partner',
      waitPartner: 'Waiting for your partner…',
    },
    hintKeys: '↑ ↓ choose · ENTER confirm · ESC back',
    hintTouch: 'Tap to choose',
  },
  es: {
    find: 'Buscar compañero',
    findNote: 'Juega con alguien que también está buscando ahora.',
    title: 'BUSCAR COMPAÑERO',
    intro: 'La cola te une con otra persona que también está buscando. Caen en la misma sala y juegan el co-op de siempre.',
    mode: 'Modo',
    modes: { normal: 'Normal', legend: 'Legendario' },
    legendLocked: 'Para buscar en el Modo Legendario, captura antes un legendario en solitario.',
    any: 'Cualquiera',
    anyNote: 'Combina con cualquier persona. Si también acepta todas, vale la de quien esperó más.',
    oneNote: 'Solo combina con quien acepte esta dificultad.',
    search: 'Buscar',
    back: 'Volver',
    cancel: 'Cancelar',
    connecting: 'Conectando a la cola…',
    searching: 'Buscando compañero…',
    elapsed: 'Buscando desde hace',
    keepOpen: 'Deja el juego abierto: te avisa cuando aparezca alguien.',
    reconnecting: 'Se cortó la conexión. Volviendo a la cola…',
    slow: 'Todavía no apareció nadie.',
    slowTip: 'Puede que haya poca gente buscando ahora. Sigue esperando o elige otro camino:',
    takeAny: 'Aceptar cualquier dificultad',
    takingAny: 'Ahora vale cualquier dificultad.',
    invite: 'Invitar con un enlace',
    solo: 'Jugar en solitario',
    found: '¡Compañero encontrado!',
    joining: 'Entrando a la sala…',
    seat: 'Buscando…',
    far: 'Tu compañero está lejos: la partida puede tener retraso.',
    retry: 'No se pudo entrar a esa sala. Buscando a otra persona…',
    again: 'Buscar de nuevo',
    update: 'Actualizar',
    problem: {
      auth: 'No se pudo confirmar tu cuenta. Inicia sesión de nuevo e inténtalo otra vez.',
      replaced: 'Tu cuenta entró en la cola en otra pestaña o dispositivo. La búsqueda sigue allí.',
      build: 'Salió una versión nueva del juego. Actualiza para buscar compañero.',
      closed: 'La cola pública está cerrada ahora. El enlace, el código y la invitación de amigos siguen funcionando.',
      timeout: 'Esta vez no apareció nadie, y la búsqueda se detuvo para no dejarte atascado en la cola.',
      lost: 'La conexión con la cola se cortó y no volvió.',
      unavailable: 'La cola pública no responde. El enlace, el código y la invitación de amigos siguen funcionando.',
      room: 'No se pudo entrar a la sala con tu compañero.',
    },
    room: {
      here: 'Se encontraron en la cola pública.',
      coming: 'Tu compañero está entrando a la sala…',
      back: 'Tu compañero perdió la conexión. Esperando a que vuelva…',
      missing: 'Tu compañero no entró a la sala.',
      left: 'Tu compañero salió de la sala.',
      next: 'Buscar otro compañero',
      waitPartner: 'Esperando a tu compañero…',
    },
    hintKeys: '↑ ↓ elegir · ENTER confirmar · ESC volver',
    hintTouch: 'Toca para elegir',
  },
  fr: {
    find: 'Trouver un partenaire',
    findNote: 'Joue avec quelqu’un qui cherche aussi en ce moment.',
    title: 'TROUVER UN PARTENAIRE',
    intro: 'La file t’associe à une autre personne qui cherche aussi. Vous arrivez dans le même salon et jouez en coop comme d’habitude.',
    mode: 'Mode',
    modes: { normal: 'Normal', legend: 'Légendaire' },
    legendLocked: 'Pour chercher en Mode Légendaire, capture d’abord un légendaire en solo.',
    any: 'Toutes',
    anyNote: 'T’associe avec n’importe qui. Si l’autre accepte tout aussi, la difficulté est celle de qui attend depuis le plus longtemps.',
    oneNote: 'T’associe seulement avec qui accepte cette difficulté.',
    search: 'Chercher',
    back: 'Retour',
    cancel: 'Annuler',
    connecting: 'Connexion à la file…',
    searching: 'Recherche d’un partenaire…',
    elapsed: 'Recherche depuis',
    keepOpen: 'Garde le jeu ouvert : il te prévient dès que quelqu’un arrive.',
    reconnecting: 'Connexion perdue. Retour dans la file…',
    slow: 'Personne pour l’instant.',
    slowTip: 'Il y a peut-être peu de monde en ce moment. Continue d’attendre ou choisis autre chose :',
    takeAny: 'Accepter toute difficulté',
    takingAny: 'Toutes les difficultés conviennent maintenant.',
    invite: 'Inviter par lien',
    solo: 'Jouer en solo',
    found: 'Partenaire trouvé !',
    joining: 'Connexion au salon…',
    seat: 'Recherche…',
    far: 'Ton partenaire est loin : la partie peut avoir du retard.',
    retry: 'Impossible de rejoindre ce salon. Recherche de quelqu’un d’autre…',
    again: 'Chercher à nouveau',
    update: 'Mettre à jour',
    problem: {
      auth: 'Impossible de confirmer ton compte. Reconnecte-toi et réessaie.',
      replaced: 'Ton compte est entré dans la file dans un autre onglet ou sur un autre appareil. La recherche continue là-bas.',
      build: 'Une nouvelle version du jeu est sortie. Mets à jour pour chercher un partenaire.',
      closed: 'La file publique est fermée pour le moment. Le lien, le code et l’invitation d’amis marchent toujours.',
      timeout: 'Personne n’est venu cette fois, et la recherche s’est arrêtée pour ne pas te bloquer dans la file.',
      lost: 'La connexion à la file a été perdue et n’est pas revenue.',
      unavailable: 'La file publique ne répond pas. Le lien, le code et l’invitation d’amis marchent toujours.',
      room: 'Impossible de rejoindre le salon avec ton partenaire.',
    },
    room: {
      here: 'Vous vous êtes trouvés dans la file publique.',
      coming: 'Ton partenaire rejoint le salon…',
      back: 'Ton partenaire a perdu la connexion. On attend son retour…',
      missing: 'Ton partenaire n’a pas rejoint le salon.',
      left: 'Ton partenaire a quitté le salon.',
      next: 'Trouver un autre partenaire',
      waitPartner: 'En attente de ton partenaire…',
    },
    hintKeys: '↑ ↓ choisir · ENTER confirmer · ESC retour',
    hintTouch: 'Touche pour choisir',
  },
  zh: {
    find: '尋找夥伴',
    findNote: '和現在也在尋找的人一起玩。',
    title: '尋找夥伴',
    intro: '佇列會把你和另一位也在尋找的玩家配對。你們會進入同一個房間，照平常的方式玩合作模式。',
    mode: '模式',
    modes: { normal: '一般', legend: '傳說' },
    legendLocked: '想在傳說模式尋找夥伴，請先在單人模式捕捉一隻傳說寶可夢。',
    any: '不限',
    anyNote: '可以和任何人配對。如果對方也不限，就以等比較久的人為準。',
    oneNote: '只和接受這個難度的人配對。',
    search: '開始尋找',
    back: '返回',
    cancel: '取消',
    connecting: '正在連線到佇列…',
    searching: '正在尋找夥伴…',
    elapsed: '已尋找',
    keepOpen: '請保持遊戲開啟：有人出現時會通知你。',
    reconnecting: '連線中斷，正在回到佇列…',
    slow: '目前還沒有人出現。',
    slowTip: '現在尋找的人可能不多。你可以繼續等，或選擇其他方式：',
    takeAny: '接受任何難度',
    takingAny: '現在任何難度都可以。',
    invite: '用連結邀請',
    solo: '單人遊玩',
    found: '找到夥伴了！',
    joining: '加入房間中…',
    seat: '尋找中…',
    far: '你的夥伴距離很遠：遊戲可能會有延遲。',
    retry: '無法進入那個房間，正在尋找其他人…',
    again: '重新尋找',
    update: '更新',
    problem: {
      auth: '無法確認你的帳號。請重新登入後再試一次。',
      replaced: '你的帳號已在其他分頁或裝置加入佇列，搜尋會在那邊繼續。',
      build: '遊戲有新版本了。請更新後再尋找夥伴。',
      closed: '公開佇列目前關閉。連結、代碼和好友邀請仍可使用。',
      timeout: '這次沒有人出現。為了不讓你卡在佇列裡，搜尋已停止。',
      lost: '與佇列的連線中斷，無法恢復。',
      unavailable: '公開佇列沒有回應。連結、代碼和好友邀請仍可使用。',
      room: '無法和夥伴進入房間。',
    },
    room: {
      here: '你們是在公開佇列相遇的。',
      coming: '你的夥伴正在進入房間…',
      back: '你的夥伴斷線了，正在等對方回來…',
      missing: '你的夥伴沒有進入房間。',
      left: '你的夥伴離開了房間。',
      next: '尋找其他夥伴',
      waitPartner: '正在等你的夥伴…',
    },
    hintKeys: '↑ ↓ 選擇 · ENTER 確認 · ESC 返回',
    hintTouch: '點擊選擇',
  },
}
