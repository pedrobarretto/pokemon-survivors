import { addPresents } from '../game/christmasSave'
import { snowFightWords } from '../i18n/natal/snowFight'
import { presentIconUrl } from '../natalIcons'
import { h } from '../ui/dom'
import { updateSave } from '../ui/save'

/**
 * Natal 2026's presents a mini game paid (`GameClaimed.presents`, decided by
 * the API under the game's daily cap, `GAME_PRESENTS`): banked into the
 * save's presents like a run's (`addPresents`: what the Saco do Delibird and
 * the Meta da comunidade count) and told on the end sheet. The one place a
 * mini game's presents land on the device: null when the claim paid none.
 */
export const landGamePresents = (presents: number): HTMLElement | null => {
  if (!(presents > 0)) return null
  updateSave((save) => addPresents(save, presents))
  return h('p', { class: 'minigame-presents' }, h('img', { src: presentIconUrl(), alt: '', width: 24, height: 24 }), snowFightWords().presents(presents))
}
