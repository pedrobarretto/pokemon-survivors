import type { Input } from '../engine/input'
import { h, later } from './dom'
import { openChaletWindow } from './chaletWindow'
import type { Screen } from './screens'

/**
 * The way from the lobby to the Chalé do Delibird (`openNatal` in
 * `ui/natalLobby.ts` leads here from the opening day on): an account walks
 * straight into the chalet, in the first city with room; a guest peeks
 * through its window and is invited to create the account that opens the
 * first present; an account in a build with no Realm opens its presents from
 * the window. The shell says which (`setChaletShell`, a line in `main.ts`).
 */

/**
 * What the shell lends: `access` says where this player stands (`realm`:
 * walks in; `window`: an account with no Realm to walk into; `guest`: no
 * account yet; `closed`: a build without accounts), `enter` goes into the
 * Realm landing in the chalet (through the @handle pick if there's none
 * yet), `signIn` asks a guest for an account and goes in once it's made.
 */
export type ChaletShell = { access: () => 'realm' | 'window' | 'guest' | 'closed'; enter: () => void; signIn: () => void }

let shell: ChaletShell | null = null

export const setChaletShell = (s: ChaletShell) => {
  shell = s
}

/** The way in, over the lobby: `close` goes back home. */
export const openChaletWay = (root: HTMLElement, input: Input, close: () => void): Screen => {
  const access = shell?.access() ?? 'closed'
  if (access === 'realm' && shell) {
    // Straight in: nothing to read on the way (the Realm's own screen takes over).
    const el = h('div', { class: 'screen' })
    root.append(el)
    const go = shell.enter
    later(go)
    return { el, dispose: () => el.remove() }
  }
  return openChaletWindow(root, input, access === 'window' ? { mode: 'account', close } : { mode: 'guest', close, ...(access === 'guest' && shell ? { signIn: shell.signIn } : {}) })
}
