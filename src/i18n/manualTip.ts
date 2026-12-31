/**
 * The tip on a device's first manual move (`ui/manualTip.ts`): which move waits for a press and what fires it, a table per language (`pt` is the reference). `*…*` is highlighted.
 */
type Words = {
  title: (move: string) => string
  /** What fires it: the bound key or pad button, or the button on the screen. */
  key: (key: string) => string
  touch: string
}

export const MANUAL_TIP_WORDS: Record<'pt' | 'en' | 'es' | 'fr' | 'zh', Words> = {
  pt: {
    title: (move) => `*${move}* só sai quando você manda`,
    key: (key) => `Aperte ${key} para usar`,
    touch: 'Toque no botão redondo com o ícone dele',
  },
  en: {
    title: (move) => `*${move}* only fires when you say so`,
    key: (key) => `Press ${key} to use it`,
    touch: 'Tap the round button with its icon',
  },
  es: {
    title: (move) => `*${move}* solo sale cuando tú quieres`,
    key: (key) => `Presiona ${key} para usarlo`,
    touch: 'Toca el botón redondo con su icono',
  },
  fr: {
    title: (move) => `*${move}* ne part que quand tu le décides`,
    key: (key) => `Appuie sur ${key} pour l’utiliser`,
    touch: 'Touche le bouton rond avec son icône',
  },
  zh: {
    title: (move) => `*${move}* 由你決定何時施放`,
    key: (key) => `按 ${key} 施放`,
    touch: '點一下有招式圖示的圓形按鈕',
  },
}
