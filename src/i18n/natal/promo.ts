import type { PromoCopy } from '../../data/xmasPromo'
import { natalWords } from './words'

/**
 * The lobby's Christmas advertisement (`ui/xmasPromo.ts`). `field` is what the
 * site's checkout calls the place for the code: it comes as the site writes it
 * and stays in the site's language.
 */
const pt = {
  /** What Santa types in the lobby beside his video, one line at a time. */
  calls: ['Psst! A câmera da sala me pegou!', 'Quer me flagrar na SUA sala?', 'Manda uma foto: a prévia é grátis!', 'Fica pronto em minutos. Dá tempo!'],
  /** The banner's button: it opens the sheet with the video. */
  watch: 'Ver o flagra',
  /** On the camera's picture, as a security camera writes it. */
  cam: 'SALA',
  soundOn: 'Ligar o som',
  soundOff: 'Desligar o som',
  /** The sheet's copies, one an opening: what Santa says, the line under it and the link. */
  copies: {
    surprise: {
      bubble: 'Quer surpreender seu filho ou sobrinho? Flague o Papai Noel deixando presentes na sua sala!',
      body: 'Envie uma foto da sala sem pessoas. Veja a imagem grátis e só pague se quiser o vídeo de 8 segundos feito com IA.',
      go: 'Ver prévia grátis',
    },
    proof: {
      bubble: 'Prove que o Papai Noel passou na sua casa!',
      body: 'Envie uma foto da sala sem ninguém nela. A imagem com o Papai Noel é grátis. Você só paga se quiser o vídeo feito com IA.',
      go: 'Ver prévia grátis',
    },
    camera: {
      bubble: 'E se a câmera da sua sala me flagrasse de madrugada, na ponta dos pés?',
      body: 'Mande uma foto da sala sem ninguém nela. Veja a imagem grátis e só pague se quiser o vídeo de 8 segundos feito com IA.',
      go: 'Ver prévia grátis',
    },
    faces: {
      bubble: 'Imagina a cara da família toda quando me virem e alguém soltar um “Ué, essa é a nossa sala!”',
      body: 'Envie uma foto da sala sem ninguém nela. A imagem é grátis. Você só paga se quiser o vídeo de 8 segundos criado com IA.',
      go: 'Ver prévia grátis',
    },
  } satisfies Record<PromoCopy, { bubble: string; body: string; go: string }>,
  later: 'Agora não',
  close: 'Fechar',
  /** Asked when the country is unknown. */
  where: 'Onde você está?',
  inBrazil: 'Estou no Brasil',
  elsewhere: 'Estou em outro país',
  off: (percent: string) => `${percent}% de desconto com o cupom`,
  copy: 'Copiar',
  copied: 'Copiado!',
  copyFailed: 'Não deu para copiar. Selecione o código e copie.',
  paste: (field: string, code: string) => `No pagamento, toque em '${field}' e cole ${code}`,
  /** The site's language, when it isn't the game's. */
  site: { pt: 'Site em português', en: 'Site em inglês' },
  /** For screen readers: the link leaves the game. */
  newTab: 'abre em outra aba',
}

export const promoWords = natalWords(pt, {
  en: {
    calls: ['Psst! The living room cam caught me!', 'Want to catch me in YOUR living room?', 'Send a photo: the preview is free!', 'Ready in minutes. There’s still time!'],
    watch: 'See the video',
    cam: 'ROOM',
    soundOn: 'Turn the sound on',
    soundOff: 'Turn the sound off',
    copies: {
      surprise: {
        bubble: 'Want to surprise the kids in your family? Catch Santa leaving presents in your own living room!',
        body: 'Send a photo of your living room with no people in it. See the picture for free, and pay only if you want the 8-second video made with AI.',
        go: 'See a free preview',
      },
      proof: {
        bubble: 'Want proof Santa stopped by? Show the kids a picture of me in your living room!',
        body: 'Upload a photo of your living room with no one in it. The picture with Santa is free. You only pay if you want the video made with AI.',
        go: 'See a free preview',
      },
      camera: {
        bubble: 'What if your living room camera caught me tiptoeing in with presents at midnight?',
        body: 'Send a photo of your living room with nobody in it. See the picture for free. You only pay if you want the 8-second video made with AI.',
        go: 'See a free preview',
      },
      faces: {
        bubble: 'Imagine everyone’s faces when the kids spot me and yell, “Hey, that’s our couch!”',
        body: 'Upload a photo of your living room with no people in it. The picture is free. You only pay if you want the 8-second video made with AI.',
        go: 'See a free preview',
      },
    },
    later: 'Not now',
    close: 'Close',
    where: 'Where are you?',
    inBrazil: 'I’m in Brazil',
    elsewhere: 'I’m in another country',
    off: (percent) => `${percent}% off with the coupon`,
    copy: 'Copy',
    copied: 'Copied!',
    copyFailed: 'Couldn’t copy it. Select the code and copy it.',
    paste: (field, code) => `At checkout, tap '${field}' and paste ${code}`,
    site: { pt: 'Site in Portuguese', en: 'Site in English' },
    newTab: 'opens in a new tab',
  },
  es: {
    calls: ['¡Psst! ¡La cámara de la sala me pilló!', '¿Quieres pillarme en TU sala?', 'Manda una foto: ¡la muestra es gratis!', 'Listo en minutos. ¡Aún hay tiempo!'],
    watch: 'Ver el video',
    cam: 'SALA',
    soundOn: 'Activar el sonido',
    soundOff: 'Quitar el sonido',
    copies: {
      surprise: {
        bubble: '¿Quieres sorprender a tu hijo o sobrino? ¡Atrapa a Papá Noel dejando regalos en tu propia sala!',
        body: 'Envía una foto de la sala sin personas. Mira la imagen gratis y paga solo si quieres el video de 8 segundos hecho con IA.',
        go: 'Ver muestra gratis',
      },
      proof: {
        bubble: '¿Cómo demostrar que Santa pasó por tu casa? ¡Con una foto mía en tu sala!',
        body: 'Sube una foto de tu sala sin personas. La imagen con Santa es gratis. Solo pagas si quieres el video hecho con IA.',
        go: 'Vista previa gratis',
      },
      camera: {
        bubble: '¿Y si la cámara de tu sala me grabara entrando de puntitas a medianoche?',
        body: 'Envía una foto de tu sala sin nadie en ella. La imagen es gratis. Solo pagas si quieres el video de 8 segundos creado con IA.',
        go: 'Vista previa gratis',
      },
      faces: {
        bubble: '¡Imagínate las caras de todos cuando los niños me vean y griten “Esa es nuestra sala”!',
        body: 'Sube una foto de tu sala sin que salga nadie. La imagen es gratis y solo pagas si quieres el video de 8 segundos hecho con IA.',
        go: 'Vista previa gratis',
      },
    },
    later: 'Ahora no',
    close: 'Cerrar',
    where: '¿Dónde estás?',
    inBrazil: 'Estoy en Brasil',
    elsewhere: 'Estoy en otro país',
    off: (percent) => `${percent}% de descuento con el cupón`,
    copy: 'Copiar',
    copied: '¡Copiado!',
    copyFailed: 'No se pudo copiar. Selecciona el código y cópialo.',
    paste: (field, code) => `Al pagar, toca '${field}' y pega ${code}`,
    site: { pt: 'Sitio en portugués', en: 'Sitio en inglés' },
    newTab: 'se abre en otra pestaña',
  },
  // French puts a space before ? ! and %: one that never breaks the line.
  fr: {
    calls: ['Psst\u00a0! La caméra du salon m’a eu\u00a0!', 'Envie de me surprendre chez VOUS\u00a0?', 'Une photo suffit\u00a0: l’aperçu est gratuit\u00a0!', 'Prêt en quelques minutes\u00a0!'],
    watch: 'Voir la vidéo',
    cam: 'SALON',
    soundOn: 'Activer le son',
    soundOff: 'Couper le son',
    copies: {
      surprise: {
        bubble: 'Envie d’épater les enfants de la famille\u00a0? Surprenez le Père Noël en train de déposer des cadeaux dans votre salon\u00a0!',
        body: 'Envoyez une photo du salon sans personne dessus. Voyez l’image gratuitement et ne payez que si vous voulez la vidéo de 8 secondes faite avec l’IA.',
        go: 'Voir un aperçu gratuit',
      },
      proof: {
        bubble: 'Une preuve que le Père Noël est passé chez vous\u00a0? Une photo de moi dans votre salon\u00a0!',
        body: 'Envoyez une photo du salon sans personne dessus. L’image avec le Père Noël est gratuite. Seule la vidéo créée par IA est payante.',
        go: 'Voir l’aperçu gratuit',
      },
      camera: {
        bubble: 'Et si la caméra du salon me filmait en pleine nuit, sur la pointe des pieds\u00a0?',
        body: 'Envoyez une photo du salon sans personne dessus. L’image est gratuite. Seule la vidéo de 8 secondes réalisée avec l’IA est payante.',
        go: 'Voir l’aperçu gratuit',
      },
      faces: {
        bubble: 'Imaginez la tête de toute la famille en me voyant\u00a0: «\u00a0Mais c’est notre salon\u00a0!\u00a0»',
        body: 'Envoyez une photo du salon sans personne dessus. L’image est gratuite. Vous ne payez que si vous voulez la vidéo créée par IA.',
        go: 'Voir l’aperçu gratuit',
      },
    },
    later: 'Pas maintenant',
    close: 'Fermer',
    where: 'Où êtes-vous\u00a0?',
    inBrazil: 'Je suis au Brésil',
    elsewhere: 'Je suis dans un autre pays',
    off: (percent) => `${percent}\u00a0% de réduction avec le code`,
    copy: 'Copier',
    copied: 'Copié\u00a0!',
    copyFailed: 'Copie impossible. Sélectionnez le code et copiez-le.',
    paste: (field, code) => `Au paiement, touchez '${field}' et collez ${code}`,
    site: { pt: 'Site en portugais', en: 'Site en anglais' },
    newTab: 's’ouvre dans un nouvel onglet',
  },
  zh: {
    calls: ['噓！客廳的監視器拍到我了！', '想在你家客廳捕捉到我嗎？', '上傳一張照片，免費看預覽！', '幾分鐘就好，還來得及！'],
    watch: '看影片',
    cam: '客廳',
    soundOn: '開啟聲音',
    soundOff: '關閉聲音',
    copies: {
      surprise: {
        bubble: '想給家裡的孩子一個驚喜嗎？來捕捉聖誕老人在你家客廳放禮物的瞬間吧！',
        body: '上傳一張沒有人的客廳照片，就能免費看到圖片；想要用 AI 製作的 8 秒影片時才需要付費。',
        go: '免費預覽',
      },
      proof: {
        bubble: '想證明聖誕老公公來過你家？給孩子看我在你家客廳的照片吧！',
        body: '上傳一張沒有人入鏡的客廳照，就能免費看到有聖誕老公公的圖片。只有 AI 生成的影片需要付費。',
        go: '免費看預覽圖',
      },
      camera: {
        bubble: '想像一下，半夜客廳的監視器拍到我踮著腳尖送禮物！',
        body: '上傳客廳照片，記得別讓任何人入鏡。圖片免費，只有 AI 製作的 8 秒影片要付費。',
        go: '免費預覽圖片',
      },
      faces: {
        bubble: '想像全家人看到我時的表情：「咦，這不是我們家的沙發嗎？」',
        body: '上傳一張沒有人入鏡的客廳照。圖片免費，想要 AI 生成的 8 秒影片才需要付費。',
        go: '免費看預覽圖',
      },
    },
    later: '下次再說',
    close: '關閉',
    where: '你在哪裡？',
    inBrazil: '我在巴西',
    elsewhere: '我在其他國家或地區',
    off: (percent) => `使用優惠碼可享 ${percent}% 折扣`,
    copy: '複製',
    copied: '已複製！',
    copyFailed: '無法複製，請選取優惠碼後手動複製。',
    paste: (field, code) => `付款時點選「${field}」並貼上 ${code}`,
    site: { pt: '網站為葡萄牙文', en: '網站為英文' },
    newTab: '在新分頁開啟',
  },
})
