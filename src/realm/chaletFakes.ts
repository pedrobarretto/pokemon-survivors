import { chaletFaked, onChaletOpened } from '../chalet'
import { openedDeed } from '../game/chaletGifts'
import { addFakePiece, fakeGameDeeds } from './api'

/**
 * The Chalé do Delibird's presents on the Realm's faked API (`ps.realm('fake')`,
 * the in-page realm): what the API does beside sending a box's gift is done
 * here while the chalet is faked too, so a box's piece of furniture turns up
 * among the faked base's and its deed counts on the faked book (the Estampas
 * of the first present, the golden one and all fourteen).
 */

let wired = false

/** Hangs the fakes on the chalet's openings, once (the Realm's screen calls it as the trainer walks in). */
export const wireChaletFakes = () => {
  if (wired) return
  wired = true
  onChaletOpened((box, prize) => {
    if (!chaletFaked()) return
    if (prize.kind === 'furniture') addFakePiece(prize.id)
    fakeGameDeeds(new Map([[openedDeed(box), 1]]))
  })
}
