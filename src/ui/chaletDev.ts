import { CHALET_STAGES, asChaletBox, chaletEggsFound, chaletFaked, chaletNow, chaletStanding, forgetChaletEggs, stageChalet, type ChaletStage } from '../chalet'
import { CHALET_BOX_IDS } from '../data/chaletGifts'
import { CHALET_EGGS, isChaletEgg } from '../data/chaletRoom'
import type { Input } from '../engine/input'
import { openChaletGift } from './chaletOpen'
import { devChaletEgg } from './chaletRoom'
import { openChaletWindow, type ChaletWindowMode } from './chaletWindow'
import type { Screen } from './screens'

/**
 * `ps.chalet` (dev builds), with `ps.natal('2026-12-12')` setting the day:
 * no argument prints what's known (the day, the opened boxes, the standing,
 * the eggs found); `('fake')` answers from the in-memory chalet (on by itself
 * with `ps.realm('local')`), `('off')` asks the API again; a stage sets the
 * fake chalet: `('none')` nothing opened, `('some')` five boxes opened on
 * earlier days, `('today')` those and today's, `('all')` the fourteen,
 * `('golden')` the golden one too (its lock follows the day: before
 * 2026-12-25 it's locked, from then on ready; `ps.natal('2027-01-02')` is the
 * grace); `('go')` walks into the chalet through the Realm, `('window')`
 * opens its window as a guest sees it (`('window', 'account')` as an account
 * without a Realm), `('open', 'b03')` plays a box's opening scene over
 * whatever is up (`'golden'` the golden one), `('egg', 'snorlax')` plays an
 * easter egg in the chalet the trainer is in, as using its spot would
 * (Snorlax wakes on the fourth), and `('eggs')` forgets the easter eggs found.
 */
export const chaletDev =
  (deps: { ui: HTMLElement; input: Input; enter: () => void; show: (make: (close: () => void) => Screen) => void; signIn: () => void }) =>
  (cmd?: string, arg?: string) => {
    const state = () => ({ faked: chaletFaked(), ...chaletNow(), standing: chaletStanding(), eggs: chaletEggsFound() })
    if (cmd === undefined) return state()
    if (cmd === 'fake') return (stageChalet(true), state())
    if (cmd === 'off') return (stageChalet(null), state())
    if ((CHALET_STAGES as readonly string[]).includes(cmd)) return (stageChalet(true, cmd as ChaletStage), state())
    if (cmd === 'eggs') return (forgetChaletEggs(), state())
    if (cmd === 'egg') return isChaletEgg(arg) ? (devChaletEgg(arg) ? state() : 'ps.chalet: walk into the chalet first') : `ps.chalet('egg', id): ${CHALET_EGGS.join(', ')}`
    if (cmd === 'go') return (stageChalet(chaletFaked() ? true : null), deps.enter(), 'ps.chalet: on the way')
    if (cmd === 'window') {
      const mode: ChaletWindowMode = arg === 'account' ? 'account' : 'guest'
      if (mode === 'account') stageChalet(true)
      deps.show((close) => openChaletWindow(deps.ui, deps.input, { mode, close, ...(mode === 'guest' ? { signIn: deps.signIn } : {}) }))
      return state()
    }
    if (cmd === 'open') {
      const box = asChaletBox(arg ?? 'b01')
      if (!box) return `ps.chalet('open', box): ${CHALET_BOX_IDS.join(', ')}`
      stageChalet(true)
      let scene: Screen | null = null
      scene = openChaletGift(document.body, deps.input, { box, close: () => scene?.dispose() })
      return state()
    }
    return `ps.chalet: fake, off, ${CHALET_STAGES.join(', ')}, go, window, open, egg, eggs`
  }
