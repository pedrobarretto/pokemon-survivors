import { natalWords } from './words'

/**
 * The lobby's Christmas advertisement (`ui/xmasPromo.ts`). `field` is what the
 * site's checkout calls the place for the code: it comes as the site writes it
 * and stays in the site's language.
 */
const pt = {
  /** The sheet's label: it's an advertisement, and who for. */
  label: 'Publicidade · para adultos',
  /** The label on the lobby's button. */
  tag: 'Publicidade',
  /** What Santa says. */
  bubble: 'Quer surpreender seu filho ou sobrinho? Flague o Papai Noel deixando presentes na sua sala!',
  body: 'Envie uma foto da sala sem pessoas. Veja a imagem grátis e só pague se quiser o vídeo de 8 segundos feito com IA.',
  go: 'Ver prévia grátis',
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
    label: 'Advertisement · for grown-ups',
    tag: 'Ad',
    bubble: 'Want to surprise the kids in your family? Catch Santa leaving presents in your own living room!',
    body: 'Send a photo of your living room with no people in it. See the picture for free, and pay only if you want the 8-second video made with AI.',
    go: 'See a free preview',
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
    label: 'Publicidad · para adultos',
    tag: 'Publicidad',
    bubble: '¿Quieres sorprender a tu hijo o sobrino? ¡Atrapa a Papá Noel dejando regalos en tu propia sala!',
    body: 'Envía una foto de la sala sin personas. Mira la imagen gratis y paga solo si quieres el video de 8 segundos hecho con IA.',
    go: 'Ver muestra gratis',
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
    label: 'Publicité · pour les adultes',
    tag: 'Publicité',
    bubble: 'Envie d’épater les enfants de la famille\u00a0? Surprenez le Père Noël en train de déposer des cadeaux dans votre salon\u00a0!',
    body: 'Envoyez une photo du salon sans personne dessus. Voyez l’image gratuitement et ne payez que si vous voulez la vidéo de 8 secondes faite avec l’IA.',
    go: 'Voir un aperçu gratuit',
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
    label: '廣告 · 給大人看的',
    tag: '廣告',
    bubble: '想給家裡的孩子一個驚喜嗎？來捕捉聖誕老人在你家客廳放禮物的瞬間吧！',
    body: '上傳一張沒有人的客廳照片，就能免費看到圖片；想要用 AI 製作的 8 秒影片時才需要付費。',
    go: '免費預覽',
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
