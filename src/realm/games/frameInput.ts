import type { Pointer } from './frame'

/**
 * What a mini game's frame holds of the keyboard and the pointers between
 * events (`frame.ts` wires the DOM to it): the keys held and pressed this
 * step, by `KeyboardEvent.code`, and the pointers pressed on the canvas. It
 * lets go wherever an end can get lost, as the shared input does
 * (`engine/input.ts`): kept, a key whose keyup never came walked the partner
 * on its own in the Zona Safári, and a finger whose pointerup never came held
 * the stick down.
 */
export type FrameInput = {
  pointer: Pointer
  /** The pointers pressed now, by id, in the order they went down, at their last spot in game px. */
  pressing: Map<number, { x: number; y: number }>
  held: Set<string>
  /** Keys that went down this step (cleared by the frame after each step). */
  pressed: Set<string>
}

export const frameInput = (): FrameInput => ({
  pointer: { x: -1, y: -1, down: false, pressed: false, released: false },
  pressing: new Map(),
  held: new Set(),
  pressed: new Set(),
})

export const keyDown = (s: FrameInput, code: string) => {
  if (!s.held.has(code)) s.pressed.add(code)
  s.held.add(code)
}

/** macOS swallows the keyups of keys pressed while ⌘ is down, so letting go of ⌘ lets go of every key. */
export const keyUp = (s: FrameInput, code: string, key: string) => {
  if (key === 'Meta') s.held.clear()
  else s.held.delete(code)
}

/** Forgets the held keys (a resize: F11 fires nothing else). One still down comes back with its next auto-repeat. */
export const releaseKeys = (s: FrameInput) => s.held.clear()

/**
 * A pointer went down on the canvas. A primary one means no other pointer of
 * its kind is down, so any press still listed lost its end (a system gesture,
 * the app switcher) and goes, rather than holding the game's pointer down.
 */
export const pointerDown = (s: FrameInput, id: number, primary: boolean) => {
  if (primary) s.pressing.clear()
  s.pressing.set(id, { x: 0, y: 0 })
  s.pointer.down = true
  s.pointer.pressed = true
}

/** A pointer ended (up, cancel): the last one to lift is a release. */
export const pointerUp = (s: FrameInput, id: number) => {
  s.pressing.delete(id)
  if (s.pointer.down && s.pressing.size === 0) s.pointer.released = true
  s.pointer.down = s.pressing.size > 0
}

/** The canvas lost a pointer it still counted as pressed (its pointerup never came): it ends as if it had. */
export const pointerLost = (s: FrameInput, id: number) => {
  if (s.pressing.has(id)) pointerUp(s, id)
}

/**
 * The page lost the keyboard or went out of view (blur, another tab, pagehide):
 * nothing stays held. Nothing counts as released either: the game didn't see a
 * finger lift, so it mustn't swing, drop or cast as on a tap.
 */
export const letGo = (s: FrameInput) => {
  s.held.clear()
  s.pressing.clear()
  s.pointer.down = false
}
