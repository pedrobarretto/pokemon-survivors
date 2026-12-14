import { ACTION_IDS, inScope, type Action, type Context, type Table } from './bindings'
import type { Vec } from './math'

/** Left stick deflection that counts as a D-pad press. */
const STICK_PRESS = 0.6

/** The left stick read as the four directions. It always means movement, whatever the D-pad is bound to. */
export const stickActions = (axes: readonly number[]) => {
  const [x = 0, y = 0] = axes
  const held = new Set<Action>()
  if (x < -STICK_PRESS) held.add('left')
  if (x > STICK_PRESS) held.add('right')
  if (y < -STICK_PRESS) held.add('up')
  if (y > STICK_PRESS) held.add('down')
  return held
}

/** Stick travel (0..1) the player's thumb rests in without moving: worn sticks drift a little. Microsoft's recommended radius for Xbox pads (~0.24). */
const STICK_DEAD_ZONE = 0.24
/** Travel that already means full speed, so the rim (and a square gate's corners) isn't a precision target. */
const STICK_FULL_AT = 0.9

/**
 * The left stick as a move vector (length ≤ 1), any direction: still inside a
 * radial dead zone, then speed ramps up to 1 at `STICK_FULL_AT`. This is how
 * a run reads the stick; menus read it as directions (`stickActions`).
 */
export const stickVector = (axes: readonly number[]): Vec => {
  const [x = 0, y = 0] = axes
  const travel = Math.hypot(x, y)
  const speed = Math.min(1, Math.max(0, (travel - STICK_DEAD_ZONE) / (STICK_FULL_AT - STICK_DEAD_ZONE)))
  return speed > 0 ? { x: (x / travel) * speed, y: (y / travel) * speed } : { x: 0, y: 0 }
}

/**
 * Actions a pad state triggers in this context: the bound buttons in
 * `buttons` plus the stick directions in `stick`.
 */
export const padActions = (pad: Table<number>, buttons: ReadonlySet<number>, stick: ReadonlySet<Action>, context: Context) =>
  ACTION_IDS.filter((a) => inScope(a, context) && (stick.has(a) || (pad[a] !== null && buttons.has(pad[a]))))

const NO_STICK: ReadonlySet<Action> = new Set()

/**
 * What the pads hold while playing (a run, an Arena match), as actions read
 * like held keys: the bound buttons (the D-pad's directions among them), never
 * the left stick's directions. The stick walks analog (`stickVector`); read as
 * arrows past `STICK_PRESS` too, it outranked its own vector, so a stick held
 * near a diagonal walked along one axis and flipped between the two (WAV-282).
 */
export const heldWhilePlaying = (pad: Table<number>, changes: { buttons: ReadonlySet<number> }, context: Context) =>
  padActions(pad, changes.buttons, NO_STICK, context)

/**
 * One connected pad: its `Gamepad.index` and `id`, the standard-mapping
 * buttons it holds and its left stick, as directions (`stick`) and as a
 * move vector (`move`). `rested`: the stick has sat inside its dead zone at
 * least once since the pad showed up (`padChanges` carries it frame to frame).
 */
export type PadState = { index: number; id: string; buttons: ReadonlySet<number>; stick: ReadonlySet<Action>; move: Vec; aim: Vec; rested: boolean; hat?: number }

/** Set once the browser refused the gamepad API, so the frame loop stops asking. */
let padsBlocked = false

/**
 * The pads the browser lists, as an array. A page embedded in an iframe
 * whose permissions policy leaves out `gamepad` throws a SecurityError on
 * every ask (no pads there, then), and older Chromes answer a `GamepadList`, not an array.
 */
const browserPads = (): readonly (Gamepad | null)[] => {
  if (padsBlocked) return []
  try {
    return Array.from(navigator.getGamepads?.() ?? [])
  } catch {
    padsBlocked = true
    return []
  }
}

/** What `padStates` reads of a `Gamepad`. */
export type PadRead = Pick<Gamepad, 'index' | 'id' | 'connected' | 'axes'> & Partial<Pick<Gamepad, 'mapping'>> & { buttons: readonly { pressed: boolean }[] }

/** A hat switch's value at rest (9/7): past any stick's ±1, so an axis that reads it is a hat. */
const HAT_REST = 1.1
/** How far a hat's value may sit from one of its eight steps and still count. */
const HAT_SLACK = 0.1
/** The standard mapping's D-pad buttons (up, down, left, right): what a hat's eight directions press. */
const DPAD = { up: 12, down: 13, left: 14, right: 15 } as const
/** The hat's eight steps, from -1 by 2/7 (up, then clockwise), as the D-pad buttons each holds. */
const HAT_STEPS: readonly (readonly number[])[] = [
  [DPAD.up],
  [DPAD.up, DPAD.right],
  [DPAD.right],
  [DPAD.down, DPAD.right],
  [DPAD.down],
  [DPAD.down, DPAD.left],
  [DPAD.left],
  [DPAD.up, DPAD.left],
]

/**
 * The D-pad buttons a hat switch's axis holds: generic pads with an empty
 * `mapping` (Chrome lists them in HID order) put the whole cross on one axis,
 * -1 up, then 2/7 a step clockwise, ~1.29 at rest (WAV-303). Nothing at rest
 * or off its steps.
 */
export const hatButtons = (value: number): readonly number[] => {
  const step = Math.round(((value + 1) * 7) / 2)
  if (step < 0 || step > 7 || Math.abs(value - ((2 * step) / 7 - 1)) > HAT_SLACK) return []
  return HAT_STEPS[step] ?? []
}

/**
 * The axis a pad's hat switch is on: the one `before` already found for this
 * pad, or one reading the hat's rest now. A pressed hat reads like a stick,
 * so it's found at rest and remembered (`PadState.hat`); a standard pad has
 * its D-pad on buttons and never has one.
 */
const hatAxis = (pad: PadRead, before: readonly PadState[]) => {
  if (pad.mapping === 'standard') return undefined
  const known = before.find((p) => p.index === pad.index && p.id === pad.id)?.hat
  if (known !== undefined) return known
  const found = pad.axes.findIndex((v, i) => i >= 2 && v > HAT_REST)
  return found < 0 ? undefined : found
}

/**
 * The pads of a `navigator.getGamepads()` list as `PadState`s. A pad still
 * listed after unplugging it (`connected: false`) is gone. `before` is last
 * frame's states, which remember where a pad's hat switch is (`hatAxis`):
 * its directions hold the standard D-pad buttons, so bindings and menus read
 * it as a D-pad.
 */
export const padStates = (list: readonly (PadRead | null)[], before: readonly PadState[] = []): PadState[] =>
  list.flatMap((pad) => {
    if (!pad?.connected) return []
    const move = stickVector(pad.axes)
    // The right stick (axes 2 and 3 in the standard mapping), read like the left.
    const aim = stickVector(pad.axes.slice(2, 4))
    const buttons = new Set(pad.buttons.flatMap((b, i) => (b.pressed ? [i] : [])))
    const hat = hatAxis(pad, before)
    if (hat !== undefined) for (const b of hatButtons(pad.axes[hat] ?? HAT_REST + 1)) buttons.add(b)
    const state: PadState = { index: pad.index, id: pad.id, buttons, stick: stickActions(pad.axes), move, aim, rested: move.x === 0 && move.y === 0 }
    return [hat === undefined ? state : { ...state, hat }]
  })

/** Every connected pad, read now; `before` as in `padStates`. */
export const readPads = (before: readonly PadState[] = []): PadState[] => padStates(browserPads(), before)

/**
 * What the pads did since the last frame: the buttons and stick directions
 * held on any pad, the ones just pressed, the id of a pad that pressed
 * something (null if none did), the first tilted left stick as a move
 * vector (`move`, zero when every stick rests) and the first tilted right
 * stick (`aim`, the same way). Presses are edge-detected pad by pad, so a
 * pad that keeps a button down (a second controller, a virtual one) doesn't
 * swallow the same button on the pad the player is using.
 * A stick counts only once it has rested (`PadState.rested`): a device whose
 * axis never sits at the center (a wheel's pedal, a throttle, a broken stick)
 * would otherwise walk the player on its own. `pads` is `now` with that
 * memory, to pass back as the next frame's `before`.
 */
export const padChanges = (before: readonly PadState[], now: readonly PadState[]) => {
  const buttons = new Set<number>()
  const stick = new Set<Action>()
  const fresh = new Set<number>()
  const freshStick = new Set<Action>()
  let pressed: string | null = null
  let move: Vec = { x: 0, y: 0 }
  let aim: Vec = { x: 0, y: 0 }
  const pads: PadState[] = []
  for (const read of now) {
    const last = before.find((p) => p.index === read.index && p.id === read.id)
    const pad = last?.rested && !read.rested ? { ...read, rested: true } : read
    pads.push(pad)
    for (const b of pad.buttons) {
      buttons.add(b)
      if (last?.buttons.has(b)) continue
      fresh.add(b)
      pressed = pad.id
    }
    if (!pad.rested) continue
    if (move.x === 0 && move.y === 0) move = pad.move
    if (aim.x === 0 && aim.y === 0) aim = pad.aim
    for (const a of pad.stick) {
      stick.add(a)
      if (last?.stick.has(a)) continue
      freshStick.add(a)
      pressed = pad.id
    }
  }
  return { buttons, stick, fresh, freshStick, pressed, move, aim, pads }
}

/** Controller layouts, by the names printed on their buttons. Anything unknown reads as Xbox, the most common layout on PC. */
export type PadFamily = 'xbox' | 'playstation' | 'nintendo'

/** The layout of a pad from its `Gamepad.id`: the name the browser gives it, which carries the USB vendor (Sony 054c, Nintendo 057e). */
export const padFamily = (id: string): PadFamily => {
  if (/054c|playstation|dualsense|dualshock/i.test(id)) return 'playstation'
  if (/057e|nintendo|joy-con/i.test(id)) return 'nintendo'
  return 'xbox'
}

/** What a pad is called when its id says nothing readable. */
const BRANDS: Readonly<Record<PadFamily, string>> = { xbox: 'Xbox', playstation: 'PlayStation', nintendo: 'Nintendo' }

/**
 * A pad's name for people: `Gamepad.id` without the browser's extras
 * (Chrome's "(STANDARD GAMEPAD Vendor: …)", Firefox's "045e-02ea-" prefix),
 * or its layout's brand when nothing readable is left (Firefox calls every
 * XInput pad "xinput").
 */
export const padName = (id: string) => {
  const name = id
    .replace(/\s*\(.*$/, '')
    .replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, '')
    .trim()
  return name === '' || /^xinput$/i.test(name) ? BRANDS[padFamily(id)] : name
}
