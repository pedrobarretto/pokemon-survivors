import type { WearableSlot } from './cosmetics'
import type { WearableId } from './wearables'

/**
 * Hand fitting for the wearables, by dex (a form by `'<dex>:<form>'`: its own,
 * a Mega's sprite is drawn anew; a shiny whose sheets differ by `'<dex>s'` or
 * `'<dex>:<form>s'`, its own too, else it wears its normal colors'): what the
 * head rig of `npm run rig` (`data/wearRig/`, `render/wearRig.ts`) gets wrong
 * for a species. The rig reads each direction's head once, on a Walk frame,
 * and tracks it into every frame of Walk, Idle and Hurt, so a fix of a
 * direction holds for all of them. The dev console's `ps.rig(dex)` shows a
 * frame's rig, takes fixes by mouse and keys and prints them back in this shape.
 *
 * - `rig`: fixes to the measures (`FixScope`): for every direction (`all`), an
 *   art direction (`ART_DIRS`; the west-facing rows take the east-facing
 *   ones', mirrored), an anim (`Idle`) or an anim facing one way (`'E:Idle'`,
 *   where an anim isn't the same drawing as Walk's: a flying Walk, a curled
 *   Hurt), applied in that order, in px (right, down), on every frame of
 *   their scope: `seat` moves the hat's seat (a third number widens its
 *   opening, which sizes the hat in that direction), `eyes` moves the eyes
 *   found (`'none'`: there are none to see), `eyesAt` puts them (from the
 *   seat) in place of those found, `left` and `right` move one eye of a pair
 *   (the left and right one facing east) or drop it (`'none'`: a false eye),
 *   `neck` and `back` move those points, and `over` lists pixels (from the
 *   seat) of the sprite drawn over any hat, a horn or a crest in front of it.
 *   Moves add up across scopes; the eyes take the narrowest scope's.
 * - `size`: px to add to a slot's measured size (its width) where the rig's is off.
 * - `no`: slots or items the species can't wear well (a flame where the hat
 *   goes, a shell or a tree where a balloon's string would tie), or can't facing one way
 *   (`'head:S'`, its mirror too): left off, never drawn badly. The last
 *   resort: each says why.
 */
export const ART_DIRS = ['S', 'SE', 'E', 'NE', 'N'] as const

export type ArtDirName = (typeof ART_DIRS)[number]

export type Nudge = readonly [number, number]

/** A `WEAR_FITS` key: a species' dex, a form's `'<dex>:<form>'`, either with an `s` for a shiny whose sheets differ (`rigKey` in `render/wearFit.ts`). */
export type FitKey = number | `${number}:${string}` | `${number}s`

/** The anims a rig fix may single out. */
export const FIX_ANIMS = ['Walk', 'Idle', 'Hurt'] as const

/** What a `rig` fix applies to, broadest first: every frame, a direction, an anim, an anim facing one way. */
export type FixScope = 'all' | ArtDirName | (typeof FIX_ANIMS)[number] | `${ArtDirName}:${(typeof FIX_ANIMS)[number]}`

export type RigFix = {
  seat?: Nudge | readonly [number, number, number]
  eyes?: Nudge | 'none'
  eyesAt?: readonly Nudge[]
  left?: Nudge | 'none'
  right?: Nudge | 'none'
  neck?: Nudge
  back?: Nudge
  over?: readonly Nudge[]
}

/** What `no` leaves off: a slot or an item, everywhere or facing one way (`'head:S'`). */
export type NoKey = WearableSlot | WearableId | `${WearableSlot | WearableId}:${ArtDirName}`

export type SpeciesFit = {
  rig?: Partial<Record<FixScope, RigFix>>
  size?: Partial<Record<WearableSlot, number>>
  no?: readonly NoKey[]
}

/** No back to hang anything from: a ball, a shell, a fish, a sword, a floating head. */
const NO_BODY = ['back'] as const satisfies readonly WearableSlot[]

/** Drawn from above, not from the side the wearables are drawn from: a hat lands on the body, a balloon's string off the head. */
const SEEN_FROM_ABOVE = ['head', 'back'] as const satisfies readonly WearableSlot[]

export const WEAR_FITS: Partial<Record<FitKey, SpeciesFit>> = {
  1: { rig: { SE: { eyesAt: [[2, 10]] }, E: { eyesAt: [[6, 4]] } }, no: ['back'] }, // Bulbasaur: the bulb rises over its head and fills its back; turned, its forehead's spots read as the eyes, and the hat came down onto them
  2: { rig: { S: { seat: [0, 10, 9], eyesAt: [[-4, 5], [4, 5]], neck: [0, 12] }, SE: { seat: [4, 10, 6], eyesAt: [[1, 5]], neck: [4, 17] }, E: { seat: [6, 7, 5], eyesAt: [[3, 6]], neck: [7, 13] }, NE: { seat: [5, 6] }, Hurt: { eyes: 'none' }, 'SE:Hurt': { seat: [-3, -8, -4] }, 'E:Hurt': { seat: [-5, -2, -3] }, 'N:Hurt': { seat: [0, 6] } }, no: ['back'] }, // Ivysaur: the bud; its sheets' mouth marker sits on the bud, so the rig is measured there, not on the head under it; hurt, it shows its back from every side, so the hat goes on the bud and no glasses show
  3: { rig: { NE: { neck: [-2, 6] }, N: { neck: [0, 5] } }, no: ['head', 'back'] }, // Venusaur: the flower is where a hat or a cape would go; facing away, the neck under it, and facing south its face is the sprite's bottom edge, with no neck under it
  5: { rig: { SE: { seat: [-1, -4], eyesAt: [[-3, 5], [2, 4]] }, E: { seat: [-3, -3], eyesAt: [[0, 5]] }, 'SE:Idle': { seat: [0, 4], eyesAt: [[0, 4]] }, 'E:Idle': { seat: [1, 3], eyesAt: [[1, 5]] }, 'E:Hurt': { neck: [-3, 1] } } }, // Charmeleon: turned, its blue eyes aren't found and the seat drops to their line walking; idle, it hops and looks up, its head drawn lower under the seat
  6: { rig: { 'S:Hurt': { seat: [0, 2, -6], eyes: 'none' }, 'SE:Hurt': { seat: [4, 0, -4], eyes: 'none' } }, no: ['back'] }, // Charizard: its own wings; hurt, it throws its head back (its face out of sight) and the rig took the tail's flame over it for the head
  '6:megaX': { rig: { S: { seat: [0, -2, -7], eyes: [0, -3] }, SE: { eyesAt: [[0, 5]] }, E: { eyesAt: [[6, 4]] }, NE: { seat: [-1, 3, -4] }, 'S:Hurt': { seat: [0, -2, 1], eyes: 'none' } }, no: ['back'] }, // Mega Charizard X: its own wings; facing south its seat, face and neck span the wings, and its blue cheeks read as eyes
  7: { rig: { 'SE:Hurt': { seat: [0, 6] }, 'E:Hurt': { eyes: [0, -1] } } }, // Squirtle: hurt, the seat stays where the head was walking turned a little, and in profile its squint is found a row low
  9: { rig: { S: { seat: [-2, 1, -2], eyesAt: [[-4, 6], [3, 6]] }, 'S:Idle': { seat: [1, -2] } }, no: ['back'] }, // Blastoise: the cannons; facing south the seat took the shell's rim behind the head and the eyes a cannon's edge
  16: { rig: { SE: { seat: [0, 0, -3], eyesAt: [[1, 6]] } } }, // Pidgey: a bird's back is its wings; turned a little, its one eye was read as a pair either side of it, and the seat spanned a wing's edge
  17: { rig: { E: { eyesAt: [[2, 5]] }, 'S:Hurt': { seat: [0, 6, -6], eyes: 'none' }, 'SE:Hurt': { seat: [-2, 7, -4], eyesAt: [[1, 5]] }, 'E:Hurt': { seat: [5, 5, -6], eyes: 'none' } } }, // Pidgeotto: in profile its eye isn't found; hurt, it throws its head back under the seat
  25: { rig: { SE: { seat: [0, 0, -2] } } }, // Pikachu: turned a little, the seat spanned an ear's root and sized the hat up
  37: { rig: { 'E:Hurt': { seat: [-4, -4, -2], eyes: 'none' } } }, // Vulpix: hurt in profile, it throws its head back and the seat slid to its snout
  38: { rig: { S: { seat: [1, 7, -6], eyesAt: [[-3, 4], [1, 4]] }, SE: { seat: [2, 6, -8], eyesAt: [[3, 5]] }, E: { seat: [4, 2, -8], eyesAt: [[3, 4]] }, 'E:Idle': { seat: [-4, 0, 8] } }, no: ['back'] }, // Ninetales: the tails fill its back; the seat found is its crest's tip and the eyes its fur's marks
  41: { rig: { S: { seat: [0, 0, -3] }, SE: { seat: [2, 0, -3] }, NE: { seat: [2, 0, -4] } }, no: ['back'] }, // Zubat: no eyes, and it's all wings, which the seat spans, and a head with legs: a scarf lands on its mouth
  42: { rig: { SE: { seat: [-1, -4, -2], eyesAt: [[-1, 4]] }, E: { seat: [2, -2, -8], eyesAt: [[4, 1]] }, NE: { seat: [0, 0, -3] }, N: { seat: [0, 0, -13] } }, no: ['back'] }, // Golbat: its own wings; turned, the seat dropped into its mouth, under the eyes, and spanned a wing (facing away, both)
  62: { rig: { S: { seat: [0, 0, -6] }, SE: { seat: [0, 0, -4] }, E: { eyesAt: [[1, 8]] }, NE: { seat: [0, 0, -4] }, N: { seat: [0, 0, -4] } } }, // Poliwrath: its seat spanned its whole round body, which sized the hats up to it; in profile the top of its head read as the eye
  63: { rig: { 'SE:Hurt': { seat: [-3, 0, -2] }, 'E:Hurt': { seat: [-2, -3, -3], eyesAt: [[1, 4]] } } }, // Abra: hurt, its head tips back and the seat slid down to its shut eye in profile
  64: { rig: { Hurt: { eyes: 'none' }, 'S:Hurt': { seat: [0, 8, -5] }, 'SE:Hurt': { seat: [2, -4, -4] }, 'E:Hurt': { seat: [1, 7, -3] } } }, // Kadabra: hurt, it throws its head back out of sight and the rig took the stars over it for the head
  65: { rig: { 'SE:Hurt': { seat: [-2, -4] } } }, // Alakazam: hurt and turned a little, its head tips back over the seat
  '65:mega': { rig: { S: { seat: [0, -7, -23], eyesAt: [[-2, 5], [2, 5]] }, SE: { seat: [0, 1] }, E: { seat: [0, 1] }, 'S:Hurt': { seat: [0, 4] } }, size: { back: -10 } }, // Mega Alakazam: facing south the seat, face and neck span its five spoons and its eyes aren't found; turned, the seat is its crest's tip
  67: { rig: { S: { seat: [0, 0, -6], eyesAt: [[-2, 6], [2, 6]] }, NE: { seat: [2, 1, -6] }, 'S:Idle': { seat: [-2, 0] }, 'E:Idle': { eyesAt: [[-1, 6]] }, 'S:Hurt': { seat: [0, 2], eyes: 'none' } } }, // Machoke: facing south and away its seat spanned its shoulders, and its eyes were read on their line, wide of them (idle in profile, not at all); hurt, its eyes shut
  68: { rig: { SE: { seat: [4, -1, -9], eyesAt: [[-2, 5], [3, 4]] }, E: { seat: [4, 0, -8] }, NE: { seat: [0, 0, -13] }, N: { seat: [0, 0, -19] } } }, // Machamp: turned or away, the seat spanned its shoulders and arms, and turned a little a shoulder read as an eye
  74: { rig: { S: { seat: [0, 0, -3] }, SE: { seat: [3, 0, -8], eyesAt: [[-1, 5], [2, 5]] }, NE: { seat: [0, 1, -6] }, N: { seat: [0, 0, -14] } }, no: NO_BODY }, // Geodude: a rock with arms, which the seat spans; turned a little, a fist reads as an eye
  75: { rig: { SE: { seat: [5, -2, -8], left: 'none' }, E: { seat: [4, -1, -9] }, NE: { seat: [0, 0, -5] }, N: { seat: [0, 0, -9] }, 'SE:Walk': { seat: [-4, 4, 6], eyesAt: [[4, 7]] } } }, // Graveler: turned, the seat spanned a raised arm with the head, and the arm's edge read as an eye (walking turned a little, the arm rises over the rock's top and its face sits lower)
  76: { rig: { S: { seat: [0, 7, -4] }, SE: { seat: [4, 6, -4], eyesAt: [[-1, 5], [4, 4]] }, NE: { seat: [0, 0, -9] }, N: { seat: [0, 0, -6] }, Hurt: { eyes: 'none' }, 'S:Hurt': { seat: [0, 2, -2] }, 'SE:Hurt': { seat: [1, 6, -3] } }, no: ['back'] }, // Golem: the shell; facing south and turned a little the seat took the shell's top over its head; hurt, it curls up with its head out of sight
  92: { rig: { S: { seat: [0, -5], eyes: [0, -4] }, SE: { seat: [1, -3], eyesAt: [[-1, 5], [6, 3]] }, E: { seat: [0, -3], eyesAt: [[0, 5]] }, NE: { seat: [-5, -1] }, N: { seat: [0, 3, 6] } }, no: NO_BODY }, // Gastly: a ball of gas; the seat drops into its face between the eyes, which are found by their lower edge, and not at all turned
  93: { rig: { 'S:Hurt': { seat: [-1, 9, -5] }, 'SE:Hurt': { seat: [-2, 7, -6] }, 'E:Hurt': { seat: [-7, 8, -3], eyes: 'none' } }, no: NO_BODY }, // Haunter: a floating head and hands; hurt, the seat stays up with the stars over its head
  94: { rig: { S: { seat: [0, 0, -4], eyes: [0, 1], neck: [0, 4] }, SE: { seat: [0, 0, -2], neck: [-1, 3] }, E: { seat: [0, 0, -3] }, NE: { seat: [0, 0, -4] }, N: { seat: [0, 0, -4] }, 'SE:Idle': { neck: [-2, -1] } } }, // Gengar: its seat spans its ears' roots, which sized the hats up; no neck, its grin fills its front: a scarf goes round under it, on the belly (idle, its tongue hangs over it)
  '94:mega': { rig: { SE: { eyes: [0, -2] }, E: { eyes: [0, -2] }, NE: { seat: [-2, -5] }, 'S:Idle': { seat: [0, -7, 11], eyesAt: [[-3, 9], [3, 9]] }, 'SE:Idle': { seat: [-4, -7, 4], eyesAt: [[1, 10], [4, 11]] }, 'E:Idle': { seat: [-3, -7, 11], eyesAt: [[3, 11]] } } }, // Mega Gengar: turned, its grin's top reads as the eyes, and turned away the seat sank under its spikes; idle, the rig follows its tongue, not its head: fitted to the first frame, the one held (the tongue's frames are a flick)
  102: { rig: { S: { seat: [0, 0, -4] }, SE: { seat: [0, 2, -5] }, E: { seat: [3, 3, -4] }, NE: { seat: [0, 0, -2] } }, no: [...NO_BODY] }, // Exeggcute: six eggs; a hat sized to one egg, not to the clutch
  103: { no: ['head'] }, // Exeggutor: its leaves crown its three heads where a hat would go (and reach the frame's top)
  117: { rig: { S: { eyesAt: [[-3, 7], [3, 7]] }, SE: { eyesAt: [[1, 4]] }, NE: { seat: [-4, 1, 4] } } }, // Seadra: facing south only its pupils are found, not the whites; turned a little, its snout's tip read as a second eye; turned away the seat lands on its snout's tip walking (and on its skull idle: halfway serves both)
  123: { no: ['back'] }, // Scyther: its own wings
  129: { rig: { E: { eyesAt: [[1, 5]] } }, no: NO_BODY }, // Magikarp: in profile its eye isn't found
  130: { rig: { E: { seat: [0, 0, -13] }, NE: { seat: [0, 0, -13] }, N: { seat: [0, 0, -9] } }, no: ['back'] }, // Gyarados: a serpent; in profile and away the seat spanned its fins
  134: { rig: { S: { eyesAt: [[-4, 6], [4, 6]] } } }, // Vaporeon: facing south its cheeks' line read as its eyes, two rows under its shut ones, and the hat came down over them
  135: { rig: { SE: { seat: [0, 0, -4] } } }, // Jolteon: turned a little, the seat spanned its spikes
  136: { rig: { NE: { seat: [0, 0, -6] } } }, // Flareon: turned away, the seat spanned its mane
  137: { rig: { E: { eyesAt: [[0, 4]] } } }, // Porygon: in profile its eye isn't found
  140: { rig: { E: { seat: [2, 0], eyesAt: [[4, 4]] }, 'E:Idle': { eyesAt: [[1, 4]] }, 'SE:Walk': { eyesAt: [[1, 4], [5, 2]] }, Hurt: { eyes: 'none' } }, no: NO_BODY }, // Kabuto: a shell; turned, its eyes aren't found and the hat came down over them; hurt, it lies on its back, eyes out of sight
  141: { rig: { SE: { left: 'none' }, E: { eyesAt: [[1, 4]] }, 'E:Idle': { eyesAt: [[1, 5]] } } }, // Kabutops: turned a little, the back of its head read as a second eye; in profile its eye is found a row high, a pixel small
  143: { rig: { S: { seat: [0, -3] }, SE: { seat: [1, 2, 1], eyes: [0, -1] }, E: { eyesAt: [[4, 5]] }, N: { seat: [0, -4] }, 'E:Idle': { eyesAt: [[4, 7]] } } }, // Snorlax: facing south the seat drops to its face's top (and facing away, as far down its back), turned a little it's an ear's tip, and in profile an ear's inside reads as the eye (idle, its held first frame sits lower under the seat)
  144: { rig: { SE: { seat: [15, -1, -26], eyesAt: [[-2, 2]] }, E: { seat: [0, 2, -3], eyesAt: [[1, 4]] }, 'E:Hurt': { seat: [0, -6] }, NE: { seat: [6, 0, -3] } }, no: ['back'] }, // Articuno: its own wings; turned, the seat and eyes slide down its near wing and neck
  145: { rig: { N: { seat: [0, 0, -8] } }, no: ['back'] }, // Zapdos: its own wings; facing away, the seat spanned its crest's spikes
  146: { rig: { SE: { seat: [11, 0, -22], eyesAt: [[2, 1]] }, E: { seat: [3, 9, 1], neck: [-7, -1] }, NE: { seat: [4, -1, -15] } }, no: ['back'] }, // Moltres: its own wings; turned a little, the seat and eyes slide down to its chest, and in profile the seat tops its flames and the neck was read under its beak, off the sprite
  147: { no: ['back'] }, // Dratini: a serpent
  148: { no: ['back'] }, // Dragonair: a serpent
  149: { rig: { E: { seat: [0, 0, -5] } } }, // Dragonite: in profile the seat spanned an antenna
  150: { rig: { 'E:Hurt': { seat: [0, -2], eyesAt: [[2, 2]] } } }, // Mewtwo: hurt in profile its head is thrown back, the seat found on its eye's row and the eye on the back of its head
  '150:megaY': { rig: { S: { eyesAt: [[-3, 6], [3, 6]], neck: [0, 2] }, 'S:Hurt': { seat: [0, -3, -4], eyesAt: [[-3, 4], [2, 4]] }, SE: { eyesAt: [[1, 12], [6, 11]], neck: [0, 2] }, 'SE:Hurt': { eyes: 'none' }, E: { seat: [0, -2, -6], eyesAt: [[4, 9]] }, 'E:Hurt': { seat: [0, -2], eyes: 'none' } } }, // Mega Mewtwo Y: the hat rides the loop of its crest; its red eyes, low on the face, aren't found (the loop's inside is), the neck was read at their row, and hurt turned it shows no face
  151: { rig: { 'E:Hurt': { seat: [-2, -1], eyesAt: [[-1, 1]] } } }, // Mew: hurt in profile it curls, its head lower and further back than walking
  152: { rig: { S: { seat: [0, -4] }, E: { seat: [-1, -1] } } }, // Chikorita: on four legs; the hat sits on its leaf, as it does turned (standing it looks up, its eyes rising to the leaf's base)
  154: { rig: { E: { seat: [-2, -2] }, 'E:Hurt': { seat: [0, -2] } } }, // Meganium: the petals around its neck; in profile the seat sat over its eye, under the antennae (hurt, it looks up)
  155: { rig: { all: { seat: [0, -2] }, S: { seat: [0, 0, 2] } }, no: ['back'] }, // Cyndaquil: the flames on its back; its closed eyes sit 3 px under the crown, so hats sit higher
  156: { rig: { SE: { seat: [3, 0, -5], left: 'none' }, E: { seat: [2, 0, -4] }, 'E:Hurt': { seat: [0, -5] } }, no: ['back'] }, // Quilava: flames at the neck and the back; turned, the seat spanned the whole back and a mark on its throat read as a second eye
  157: { rig: { S: { eyesAt: [[-2, 7], [2, 7]] }, 'S:Idle': { seat: [2, 0, -5], eyesAt: [[-2, 7], [2, 7]] }, 'S:Hurt': { eyes: 'none' }, 'SE:Idle': { seat: [-1, 0] }, E: { eyesAt: [[5, 6]] }, 'E:Idle': { seat: [-3, 1] }, 'E:Hurt': { seat: [0, -1], eyesAt: [[4, 1]] }, 'NE:Idle': { seat: [-1, -1] }, 'N:Idle': { seat: [-2, 0] } } }, // Typhlosion: the flame collar; its red eyes, where the blue meets the cream, aren't found (facing south its fur's dark spots are), standing the seat sat left of its head, and hurt facing south it shows its open mouth, not its eyes
  158: { rig: { 'S:Idle': { seat: [-1, -5, 7], eyesAt: [[-3, 5], [2, 5]] }, SE: { eyesAt: [[-2, 4]] }, 'SE:Idle': { seat: [-2, -4, 4] }, 'SE:Hurt': { eyesAt: [[-2, 3]] }, E: { eyesAt: [[0, 3]] }, 'E:Hurt': { eyesAt: [[2, 2]] }, 'N:Idle': { seat: [-1, 0] } } }, // Totodile: its red eyes aren't found turned (its teeth are); standing it crouches with its jaws open, the seat found on its eyes (for the short snap where it throws its head back, the hat stands off it)
  159: { rig: { S: { eyes: [0, -3] }, E: { seat: [0, 0, -5], eyesAt: [[1, 2]] }, 'E:Hurt': { seat: [1, -2] } }, size: { head: 1 } }, // Croconaw: facing south the jaw's corners read as its eyes, and the seat spans the cheeks
  160: { rig: { 'S:Hurt': { seat: [-1, 8, -11], eyes: 'none' }, SE: { seat: [4, 0, -5] }, 'SE:Hurt': { seat: [2, 4, -6], eyes: 'none' }, 'E:Hurt': { seat: [7, -1, -10], eyes: 'none' } }, size: { head: -3 } }, // Feraligatr: the seat spanned its shoulders; hurt, it throws its head back, jaws up, its eyes out of sight, and the hat rides its snout
  169: { rig: { SE: { eyesAt: [[0, 6], [5, 6]] }, E: { seat: [3, 0, -4] } }, size: { head: -11 }, no: ['back'] }, // Crobat: its own wings, which facing south the seat spanned; turned a little, a wing's shade read as its near eye, and in profile the seat spanned its ears
  172: { rig: { S: { seat: [0, -4] }, 'S:Idle': { seat: [0, 5] }, 'SE:Idle': { seat: [0, 1] }, E: { seat: [0, -2] } }, size: { head: -3 } }, // Pichu: the seat spanned the ears' roots, at its eyes' row facing south (standing, it was found on the head); in profile its far ear's black reads as the face's details
  175: { rig: { S: { eyesAt: [[-1, 5], [1, 5]] }, 'S:Idle': { seat: [-1, 1] }, SE: { eyesAt: [[1, 6], [3, 6]] }, E: { eyesAt: [[5, 5]] } }, no: ['back'] }, // Togepi: the shell; its small eyes, close together over the shell's rim, aren't found (the rim's dark band is); standing facing south, the seat sat a pixel off
  176: { rig: { E: { eyes: [6, 3] } } }, // Togetic: in profile a shade on its crown read as the eye
  179: { rig: { S: { eyesAt: [[-2, 12], [2, 12]] }, 'S:Idle': { seat: [0, 1] }, SE: { seat: [3, 0, -8] }, E: { seat: [7, 0, -12] } }, size: { head: -3 } }, // Mareep: its head is the wool ball, the hat on top of it (facing south its small face, under the wool, has no room for one); turned, the seat spanned the whole ball, and facing south its ears' stripes read as eyes
  180: { rig: { E: { eyesAt: [[3, 8]] } } }, // Flaaffy: in profile its eye, under the wool, isn't found
  181: { rig: { 'S:Idle': { seat: [0, -2], eyesAt: [[-2, 7], [2, 7]] }, 'E:Idle': { seat: [0, -4], eyesAt: [[3, 4]] } } }, // Ampharos: standing, its head rises over the seat walking found (and for a beat it looks up, out of the rig's reach)
  183: { rig: { 'S:Hurt': { seat: [0, -4] } }, size: { head: -4 } }, // Marill: the seat spanned its ears; hurt, facing south, it fell to its squeezed eyes
  184: { rig: { E: { seat: [2, -1, -2] }, 'N:Idle': { seat: [1, 1] } } }, // Azumarill: in profile the seat sat back on its ears' roots, over its far ear's stripes; standing facing away, a pixel off
  186: { rig: { S: { seat: [0, -2, -2], eyesAt: [[-5, 7], [5, 7]] }, SE: { seat: [0, -1], eyesAt: [[-1, 6], [6, 5]] } }, size: { head: -1 } }, // Politoed: facing south the seat dropped to its eyes, under its curl; turned a little, only its far eye was found
  196: { rig: { S: { eyes: [7, 5] }, SE: { eyesAt: [[0, 6], [6, 6]] }, E: { seat: [0, -1], eyesAt: [[3, 7]] } }, size: { head: 4 } }, // Espeon: facing south the seat spanned its ears and an ear's inside read as its one eye, as it does turned
  197: { rig: { SE: { eyes: [1, 0] }, E: { seat: [1, -4, -1], eyesAt: [[2, 4]] }, 'E:Idle': { seat: [4, 9, -9] }, 'E:Hurt': { seat: [0, -3] }, 'N:Idle': { seat: [0, -1] }, 'NE:Idle': { seat: [5, 1] }, 'S:Idle': { seat: [0, 2] } }, size: { head: -2 } }, // Umbreon: in profile the seat spanned its back at the eyes' height; standing, the seat stayed over its head as it crouched
  212: { rig: { 'SE:Idle': { seat: [1, -5] } }, no: ['back'] }, // Scizor: its own wings; standing turned a little, the seat sat low on its face
  216: { rig: { E: { seat: [1, -1, -2] } }, size: { head: -6 } }, // Teddiursa: facing south the seat spanned its ears; in profile it sat low, over its eyes
  217: { rig: { 'S:Idle': { seat: [0, -2, 4], eyesAt: [[-2, 5], [2, 5]] }, 'SE:Idle': { seat: [-2, -2] }, 'SE:Hurt': { neck: [0, 2] }, 'E:Idle': { seat: [0, 1] } } }, // Ursaring: standing, the seat sat a little lower on its head than walking (facing south on its brow, between its ears, where its eyes weren't found); hurt turned, the neck was read at its chin
  220: { no: [...NO_BODY] }, // Swinub: a ball of fur, its eyes hidden under it
  221: { no: [...NO_BODY] }, // Piloswine: a mound of fur, its eyes hidden under it
  228: { rig: { 'S:Idle': { seat: [0, -2], eyesAt: [[-3, 5], [2, 5]] }, 'S:Hurt': { eyes: 'none' }, 'SE:Idle': { seat: [-2, -2, 5], eyesAt: [[-3, 5], [1, 5]] }, 'E:Idle': { seat: [-1, -1, 2], eyesAt: [[1, 5]] } } }, // Houndour: standing, the seat sat low on its face and its eyes weren't found; hurt facing south it shows its throat
  229: { rig: { 'S:Idle': { seat: [0, -2], eyesAt: [[-2, 4], [2, 4]] }, SE: { seat: [4, -3], eyesAt: [[2, 4]] }, 'SE:Idle': { seat: [-6, 4] }, 'E:Idle': { seat: [-4, 1], eyesAt: [[2, 3]] }, 'NE:Idle': { seat: [-1, 0] } } }, // Houndoom: turned a little, a horn's dark inside reads as a second eye and the seat drops to it, on the real eye over its muzzle; standing, the seat strayed off its head (and for its howl, which throws its head back, the rig can't follow)
  '229:mega': { rig: { 'S:Idle': { eyesAt: [[-2, 3], [2, 3]] }, 'E:Idle': { seat: [-1, 2], eyesAt: [[0, 3]] }, 'NE:Idle': { seat: [-2, 4] }, 'N:Idle': { seat: [0, 6] } } }, // Mega Houndoom: standing, the seat strayed off its head and its eyes weren't found
  230: { rig: { S: { seat: [0, -1, 2] }, SE: { seat: [3, -1, 1], eyesAt: [[-1, 4]] }, E: { seat: [2, -1, -4], eyesAt: [[1, 4]] }, 'E:Idle': { seat: [0, 0, -3] }, 'E:Hurt': { seat: [0, 1] }, 'S:Hurt': { eyes: 'none' } }, size: { head: -2 } }, // Kingdra: the seat spanned its spines, and turned it slid back onto its body; turned, its red eye isn't found (its spines' shade is), and hurt facing south it throws its snout up
  233: { rig: { 'S:Hurt': { eyes: 'none' }, E: { seat: [4, -1, -3], eyesAt: [[1, 5]] }, 'E:Idle': { seat: [-5, 2] } } }, // Porygon2: in profile the seat spans its whole body (standing, its head sits further back and lower); hurt facing south it tumbles snout up, its eyes out of sight
  243: { rig: { S: { seat: [0, 2] }, SE: { eyesAt: [[0, 6], [4, 5]], neck: [0, 3] }, E: { eyesAt: [[3, 7]] }, 'NE:Idle': { seat: [-8, 1] }, 'N:Idle': { seat: [0, 1] } }, size: { head: -8 } }, // Raikou: facing south the seat spanned its mane; turned, the eyes found are its fangs and its jaw (and the neck its mouth), and standing facing away the seat strayed off its head
  244: { rig: { S: { seat: [0, -6] }, SE: { seat: [2, -1, 1], eyesAt: [[-2, 11], [3, 11]] }, E: { seat: [7, -2, -8] }, 'E:Idle': { seat: [-3, 0] }, 'N:Idle': { seat: [0, -1] } }, size: { head: -4 } }, // Entei: the hat goes over the crest, not on the face; in profile the seat slid back onto its mane (standing, further back still), and turned a little the eyes found were the crest's
  245: { rig: { S: { seat: [0, 4, 5], eyesAt: [[-2, 8], [2, 8]] }, 'S:Idle': { seat: [0, -1] }, SE: { seat: [7, 6, -1], eyesAt: [[1, 2]] }, 'SE:Idle': { seat: [-6, 0] }, E: { seat: [8, 4, -13], eyesAt: [[2, 5]] }, 'E:Idle': { seat: [-8, -3] }, 'NE:Idle': { seat: [-5, 4] }, 'N:Idle': { seat: [0, 7] } }, size: { head: -1 } }, // Suicune: the seat sat on the mane, not the head, and walking and standing disagree by up to 12 px; its red eyes aren't found (its muzzle and its ribbons are)
  246: { rig: { SE: { eyesAt: [[0, 6]] }, 'SE:Hurt': { seat: [0, -3], eyesAt: [[0, 3]] }, E: { eyesAt: [[1, 6]] }, 'E:Hurt': { eyesAt: [[0, 3]] } } }, // Larvitar: turned, the eyes found sat on its cheek, not on its red eye
  247: { rig: { all: { seat: [0, -2, -3] }, S: { seat: [0, 0, 1] }, SE: { seat: [0, 0, 3], eyesAt: [[0, 8], [5, 6]] }, E: { eyesAt: [[2, 9]] } }, no: NO_BODY }, // Pupitar: a cocoon; its eyes sit right under the shell's top, and the seat spanned its spikes; turned, the shell's holes read as its eyes
  '248:mega': { rig: { S: { eyesAt: [[-3, 10], [3, 10]], neck: [0, 3] }, SE: { eyesAt: [[0, 11], [4, 11]], neck: [0, 3] }, E: { eyesAt: [[0, 12]], neck: [0, 3] } } }, // Mega Tyranitar: the eyes found are the white spots on its forehead plate, over its red eyes, and the neck was read at their row
  249: { rig: { 'SE:Walk': { seat: [20, -9, -28], eyesAt: [[1, 10]] }, 'SE:Hurt': { seat: [19, -13, -28], eyesAt: [[-1, 3]] } }, no: ['back'] }, // Lugia: its own wings; flying turned a little, the seat spanned a wing and its head wasn't found
  250: { no: ['head', 'back'] }, // Ho-Oh: its head hangs low between its wings, under a crest
  251: { no: ['back'] }, // Celebi: its own wings
  252: { rig: { 'E:Walk': { seat: [-1, -2, -4], eyesAt: [[0, 3]] }, 'E:Idle': { seat: [0, -1], eyesAt: [[0, 6]] }, 'E:Hurt': { seat: [-2, -3, -4], eyesAt: [[2, 5]] } } }, // Treecko: running in profile the seat spans its whole body and tail, and its eye isn't found
  253: { rig: { E: { eyesAt: [[-1, 3]] } } }, // Grovyle: its eye in profile isn't found
  254: { rig: { 'S:Hurt': { seat: [0, 5] }, SE: { eyesAt: [[-1, 4]] }, 'SE:Hurt': { seat: [0, 5] }, E: { eyesAt: [[0, 6]] } } }, // Sceptile: its eye turned and in profile isn't found (hurt, it crouches under the seat)
  '254:mega': { rig: { SE: { eyesAt: [[-1, 5]] }, E: { eyesAt: [[0, 6]] } } }, // Mega Sceptile: its eye turned and in profile isn't found
  255: { rig: { S: { seat: [0, -2] }, SE: { seat: [0, -1], eyesAt: [[-1, 7], [6, 5]] }, 'SE:Hurt': { eyesAt: [[0, 4], [6, 4]] }, E: { seat: [0, -1] } } }, // Torchic: all head, its eyes right under the crest; turned a little, only its far eye was found
  256: { rig: { 'SE:Idle': { seat: [1, 1] }, E: { eyesAt: [[1, 4]] }, 'NE:Idle': { seat: [1, 1] } } }, // Combusken: its eye in profile isn't found; standing turned, the seat sat a pixel off
  257: { rig: { S: { seat: [0, -2] }, SE: { seat: [2, 0, -1] }, E: { seat: [3, 0, -7], eyesAt: [[2, 5]] } } }, // Blaziken: the seat sat on its brow, and turned it spanned the hair
  258: { rig: { S: { seat: [0, -1, 1] }, SE: { seat: [0, -1, -3] } }, size: { head: -4 } }, // Mudkip: the seat spanned the gills
  259: { rig: { 'SE:Hurt': { seat: [3, 8] } } }, // Marshtomp: hurt turned a little, it ducks under the seat
  260: { rig: { SE: { seat: [-1, 1, -3] }, E: { seat: [1, 4, -1], eyesAt: [[3, 4]] } }, size: { head: -4 } }, // Swampert: the seat spanned the gills, and turned it sat on the fin; in profile its eye isn't found
  280: { rig: { E: { seat: [0, 0, -2] } } }, // Ralts: in profile the seat spanned its horns; its eyes are hidden under its hair
  281: { rig: { S: { seat: [0, -1] }, 'SE:Idle': { seat: [-5, 1], eyesAt: [[-1, 7], [5, 7]] }, 'SE:Hurt': { seat: [1, 8], eyes: 'none' }, 'E:Idle': { seat: [0, -2], eyesAt: [[-1, 9]] }, 'E:Hurt': { seat: [-1, 8], eyes: 'none' } } }, // Kirlia: standing, the seat strayed off its head and its eyes weren't found; hurt, it falls face down under the seat
  282: { rig: { E: { eyesAt: [[1, 8]] } } }, // Gardevoir: in profile the eye found sat on its hair, behind its red eye
  '282:mega': { rig: { E: { eyesAt: [[1, 8]] } } }, // Mega Gardevoir: in profile its red eye isn't found
  285: { rig: { S: { eyesAt: [[-3, 6], [3, 6]] }, E: { eyesAt: [[4, 6]] }, 'E:Idle': { seat: [0, -1] }, 'E:Hurt': { eyesAt: [[3, 4]] } }, size: { head: -5 }, no: NO_BODY }, // Shroomish: a mushroom cap; its closed eyes aren't found (in profile a fleck on the cap is)
  286: { rig: { NE: { seat: [0, -2] }, N: { seat: [0, -2] }, 'SE:Hurt': { seat: [0, -3], eyesAt: [[-4, 4], [4, 4]] } } }, // Breloom: facing away the seat drops down its cap, and its Hurt, turned a little, drops it to its eyes
  287: { rig: { S: { seat: [0, 1, -1] }, SE: { seat: [4, 1, -8], eyesAt: [[0, 7], [5, 8]] }, E: { seat: [4, 0, -15] } } }, // Slakoth: lying flat, the seat spans its arms facing south and its whole back turned and in profile, where the head is the front end; its chin rests on the ground, so a necklace has nowhere to hang facing it or turned a little
  288: { rig: { 'E:Idle': { seat: [3, -3, -4], eyesAt: [[5, 6]] } } }, // Vigoroth: in profile its Idle (the Walk's drawing, lower) is tracked behind its head
  289: { rig: { S: { seat: [0, -2] }, SE: { seat: [0, -1] }, E: { seat: [-1, -3, -6] }, 'SE:Hurt': { seat: [0, 4] }, 'E:Hurt': { seat: [-3, -1] } } }, // Slaking: the seat is the mane's top, right over the face's ring; in profile it spans the whole mane (the hat sits back on it, off the face), and its Hurt throws the head about
  298: { rig: { 'S:Idle': { seat: [0, -4, -5], eyesAt: [[-2, 4], [2, 4]], neck: [0, 2] }, 'S:Hurt': { seat: [0, -5, -5], eyesAt: [[-2, 2], [2, 2]] } } }, // Azurill: its Idle and Hurt, facing south, tilt its head between its ears, away from the rig tracked
  305: { rig: { SE: { back: [4, -9] }, E: { back: [8, -9] } } }, // Lairon: on four legs the back point falls under the body, so the wings hung from its rump
  306: { rig: { S: { seat: [0, 0, 2], eyesAt: [[-2, 4], [2, 4]] }, SE: { eyesAt: [[-1, 6]] }, E: { eyesAt: [[3, 6]] } } }, // Aggron: the seat and the neck span its shoulder plates facing south, and the armor's dark holes read as eyes where its blue eyes are
  309: { rig: { SE: { neck: [-4, 0], back: [3, -9] }, E: { seat: [2, 0, -6], back: [5, -8] } } }, // Electrike: on four legs the back point falls under the body, so the wings hung from its rump; in profile the seat spans its crest down its back, and turned a little its chin hides its neck (a scarf ties under it, a necklace would hang out of sight)
  310: { rig: { SE: { back: [3, -6] }, E: { back: [3, -4] } } }, // Manectric: on four legs the back point falls under the body
  '310:mega': { rig: { E: { seat: [7, 2, -16] } } }, // Mega Manectric: in profile the seat spans its whole mane, behind the head
  315: { rig: { S: { seat: [0, -3] }, SE: { seat: [0, -3], eyesAt: [[0, 6], [4, 5]] }, E: { eyesAt: [[2, 6]] }, 'S:Idle': { seat: [-3, 0, -2], eyesAt: [[-2, 5], [1, 5]] }, 'E:Idle': { seat: [-3, -5, -1], eyesAt: [[2, 6]] } } }, // Roselia: the eyes found are the leaves' edge turned a little, and the blue rose in profile; Idle (the Walk's drawing) is tracked off its head, without eyes
  328: { rig: { SE: { eyesAt: [[-5, 6]] }, E: { seat: [1, -2, -2] } }, no: NO_BODY }, // Trapinch: a head on legs; turned a little, one eye shows, read as two, and in profile the brims came down to its eye
  329: { rig: { S: { eyesAt: [[-4, 7], [4, 7]] }, SE: { seat: [5, 1, -4], eyesAt: [[1, 6]] }, E: { seat: [4, 1, -9] }, 'SE:Idle': { seat: [-4, 8] } }, no: ['back'] }, // Vibrava: its own wings; the seat spans them, behind its small head, facing south the eyes found sit between its green ones and turned a little on its head's top, and Idle turned a little is drawn lower than the rig tracked
  330: { no: ['back'] }, // Flygon: its own wings
  333: { rig: { S: { seat: [0, -2, -3] }, SE: { seat: [3, -1, -1] }, E: { seat: [0, -2, 0] }, NE: { seat: [2, 1] }, 'SE:Hurt': { seat: [-1, 6] } }, no: ['back'] }, // Swablu: cotton wings, which the seat found spans facing south; its head is the small blue ball between them, under two tufts, and its Hurt drops it under the seat
  334: { rig: { S: { seat: [0, -3], eyesAt: [[-2, 4], [2, 4]] } }, size: { head: -29 }, no: ['back'] }, // Altaria: cloud wings; facing south the seat, the face and the neck span the cloud, around its small head, whose eyes (two dark lines) aren't found
  '334:mega': { rig: { S: { seat: [0, 22, -23], eyesAt: [[-2, 6], [3, 6]] }, SE: { seat: [-1, 9, -6], eyesAt: [[-3, 6], [2, 6]] }, E: { seat: [0, -1], eyesAt: [[3, 4]] }, NE: { seat: [17, 3, -32] } }, no: ['back'] }, // Mega Altaria: a small face in a big cloud that hides its neck; the seat found is the cloud's top (facing away too, where only the head's back peeks out at its side), the eyes found its folds
  349: { no: NO_BODY }, // Feebas
  350: { rig: { Hurt: { eyes: 'none' }, 'S:Hurt': { seat: [-1, 11, -8] }, 'SE:Hurt': { seat: [4, 11, -5] }, 'E:Hurt': { seat: [6, 9, -6] } }, no: ['back'] }, // Milotic: a serpent; its Hurt throws its head back out of sight, the neck's tip up where the rig floats over it
  353: { no: ['back'] }, // Shuppet: no shoulders
  354: { rig: { E: { seat: [3, -1, -8] } }, no: ['back'] }, // Banette: no shoulders; in profile the seat spans its swept-back horn, behind its head
  '354:mega': { rig: { S: { seat: [0, -4, -4] }, SE: { seat: [0, -2], eyesAt: [[2, 11], [8, 9]] }, E: { seat: [0, -2] }, NE: { seat: [0, -4, -4] }, N: { seat: [-1, -3, -2] }, 'S:Idle': { seat: [-3, 9], eyesAt: [[-4, 12], [3, 12]] }, 'SE:Idle': { seat: [-5, -6] }, 'E:Idle': { seat: [-2, -3], eyesAt: [[7, 10]] }, 'S:Hurt': { seat: [0, 3] }, 'SE:Hurt': { neck: [0, 2] }, 'E:Hurt': { seat: [2, 3] } } }, // Mega Banette: the seat is on the hood, over the face's opening (facing south, up its narrower top); on Idle the rig is tracked off its head and its eyes aren't found: fitted to its first frame, the Walk's drawing (its shiver, frames 1 to 8, see the PR)
  361: { rig: { S: { seat: [0, -4, -8], eyesAt: [[-3, 5], [3, 5]] }, SE: { seat: [2, -5, -5], eyesAt: [[0, 6], [5, 5]] }, E: { seat: [-3, -5, -3], eyesAt: [[5, 5]] }, 'E:Hurt': { seat: [0, -1] }, NE: { seat: [0, -4, -4] }, N: { seat: [0, -3, -4] } } }, // Snorunt: the hood is its head; the seat found is the face's opening, the eyes found its mouth and chin, and the face spans the whole hood
  362: { rig: { S: { seat: [0, -13, 7], eyesAt: [[-5, 11], [5, 11]] }, SE: { eyesAt: [[2, 11], [8, 9]] }, E: { seat: [-4, 0, 6] } }, no: NO_BODY }, // Glalie: a floating head; facing south its teeth read as eyes and the seat drops onto them
  '362:mega': { rig: { S: { seat: [0, 0, 8], eyesAt: [[-4, 11], [3, 11]] }, SE: { eyesAt: [[1, 13], [8, 11]] }, E: { seat: [0, 1, -8], eyesAt: [[7, 10]] }, 'SE:Hurt': { seat: [0, -2], eyesAt: [[1, 15], [8, 13]] }, 'E:Hurt': { seat: [-5, -1], eyesAt: [[-3, 8], [6, 7]] } }, no: [...NO_BODY] }, // Mega Glalie: the eyes found are the blue crest and the jaw's folds, far from its red eyes; facing south the seat is only the crest, in profile it spans the jaw's side, and its Hurt turns its face to the camera. Turned, a headband runs across its eyes (no brow under the crest)
  363: { no: NO_BODY }, // Spheal
  364: { rig: { SE: { seat: [-1, 0], eyesAt: [[0, 4]] }, 'SE:Hurt': { seat: [0, 3], eyes: 'none' } } }, // Sealeo: turned a little, the head's outline reads as a second eye, and its Hurt throws its head back, eyes out of sight; the face found spans its whiskers
  365: { rig: { E: { eyesAt: [[3, 5]] }, 'E:Idle': { seat: [-1, -1] } } }, // Walrein: in profile its small eye in the mane isn't found, and on Idle the seat slides onto its brow
  371: { rig: { SE: { seat: [0, -3, 1] }, E: { seat: [-4, -6] }, 'E:Hurt': { seat: [1, -2] } } }, // Bagon: turned, the seat drops under its helmet, onto its face
  372: { rig: { S: { seat: [0, 0, 7] }, E: { seat: [0, 0, -5], eyes: 'none' } }, no: NO_BODY }, // Shelgon: a shell, its face peeking out of the opening (a hat as wide as the whole shell swallowed it); in profile only the shell shows, no eye
  373: { rig: { S: { seat: [0, -4, 4] }, SE: { seat: [1, -3, -4], eyesAt: [[-1, 8]] }, 'S:Hurt': { seat: [0, 4], eyes: 'none' }, 'SE:Idle': { seat: [10, 6, 3], eyesAt: [[1, 6]] }, 'SE:Hurt': { seat: [3, -3, 0], eyesAt: [[2, 3]] }, 'E:Hurt': { seat: [3, -3], eyesAt: [[5, 3]] } }, no: ['back'] }, // Salamence: its own wings; the seat sits on its brow facing south, turned a little it slides down to its eye, and Idle (wings up, its first frame) and Hurt (thrown back, the eyes out of sight facing south) move the head away from the rig tracked
  374: { rig: { S: { eyesAt: [[0, 4]] }, E: { eyes: 'none' }, 'S:Hurt': { seat: [0, -4], eyesAt: [[1, 2]] }, 'SE:Hurt': { seat: [1, -4] } }, no: [...NO_BODY] }, // Beldum: one eye (a monocle or a patch, never a pair of lenses), and no neck or back; facing south its eye at the front end isn't found, in profile it's out of sight, and its Hurt stands it up
  375: { rig: { S: { eyesAt: [[-4, 7], [4, 7]] }, SE: { eyesAt: [[2, 8], [8, 6]] }, E: { seat: [-7, 0, 7], eyesAt: [[1, 9]] } }, no: NO_BODY }, // Metang: the white spikes at its edges read as eyes where its red ones are, and in profile the seat is its front spike
  376: { rig: { S: { eyesAt: [[-4, 9], [4, 9]] }, SE: { seat: [1, -7, -2], eyesAt: [[-1, 8], [5, 6]] } }, no: NO_BODY }, // Metagross: the X's arms read as eyes where its red ones are, and turned a little the seat drops onto the X
  377: { rig: { S: { seat: [0, -4, -3], eyesAt: [[-2, 3], [2, 3]] }, SE: { seat: [-2, 2, -2], eyesAt: [[-1, 5], [3, 6]] }, E: { seat: [1, 2, 3], eyesAt: [[1, 5]] } } }, // Regirock: its eyes are the dots; facing south the seat cuts through them and spans the shoulder rocks, turned it sits on a shoulder; no brow over the dots to tie a headband round
  378: { rig: { SE: { seat: [4, 1, 4], eyesAt: [[-1, 9], [4, 9]] }, E: { eyesAt: [[3, 9]] } } }, // Regice: its eyes are the dots; turned, the eyes found are dents over them and the seat sits on an ear spike, and in profile they aren't found
  379: { rig: { S: { eyesAt: [[-2, 9], [2, 9]] }, SE: { eyesAt: [[2, 9], [6, 9]] }, E: { eyesAt: [[10, 9]] }, 'S:Hurt': { eyesAt: [[-2, 4], [2, 4]] }, 'SE:Hurt': { eyesAt: [[1, 5], [5, 5]] }, 'E:Hurt': { eyesAt: [[8, 5]] } } }, // Registeel: its eyes are the dots, the eyes found the dark band's top corners; its Hurt draws them higher up the band
  380: { no: SEEN_FROM_ABOVE }, // Latias: a jet seen from above, its head pointing down the screen facing south (and its own wings)
  '380:mega': { no: SEEN_FROM_ABOVE }, // Mega Latias
  381: { no: SEEN_FROM_ABOVE }, // Latios
  '381:mega': { no: SEEN_FROM_ABOVE }, // Mega Latios
  382: { no: ['head', ...NO_BODY] }, // Kyogre: a whale seen from above, its head the front of its back (a hat lands mid-body, glasses on its mouth)
  '382:primal': { no: ['head', ...NO_BODY] }, // Primal Kyogre
  383: { rig: { SE: { eyesAt: [[-2, 9]] }, E: { seat: [3, -2, 4], eyesAt: [[1, 7]] } } }, // Groudon: turned, the crest's stripes read as eyes over its yellow one, and in profile the seat sinks behind the crest
  384: { rig: { S: { eyesAt: [[-5, 10], [4, 10]] }, E: { seat: [4, 1, -12] }, 'SE:Hurt': { seat: [0, 9, -11], eyesAt: [[-2, 3]] }, 'E:Hurt': { seat: [1, -8, -7], eyesAt: [[0, 4]] } }, no: ['back'] }, // Rayquaza: a serpent; facing south its nostrils read as eyes under its yellow ones, in profile the seat spans its horns, and its Hurt throws its head back, its jaws up
  '384:mega': { rig: { E: { seat: [-2, 0, -14], eyesAt: [[13, 8]] }, NE: { neck: [-8, 6] } }, no: ['back'] }, // Mega Rayquaza: a serpent; the face found spans its whiskers, in profile the seat spans its horns and its eye isn't found, and turned away the neck found is its snout
  385: { rig: { SE: { eyesAt: [[-2, 8], [3, 7]] } }, no: ['head'] }, // Jirachi: the star is its head; turned a little, the star's point reads as an eye
  '386:speed': { rig: { SE: { eyesAt: [[0, 8]] }, E: { eyesAt: [[3, 6]] } } }, // Deoxys (Speed Forme): turned, the head's dark plates read as eyes beside its white one, and in profile it isn't found
  '386:attack': { rig: { S: { seat: [1, 0, -5], eyesAt: [[-2, 4], [2, 4]] }, SE: { seat: [2, 1], eyesAt: [[2, 6]] }, E: { seat: [2, 0], eyesAt: [[2, 5]] }, 'E:Hurt': { seat: [-10, -1, -4], eyesAt: [[3, 4]] } } }, // Deoxys (Attack Forme): the seat spans its head's side spikes, turned the eyes found are the spikes' dark edges, or none, and its Hurt curls it forward, the head well behind the rig
  388: { no: ['head', 'back'] }, // Grotle: its shell overhangs its head (a hat on it swallows the shell, under it the shell buries it), the shrubs fill its back, and the shell hides its neck facing away, and facing south hides where a long necklace would hang; the face found spans the shell's front
  389: { no: ['head', 'back'] }, // Torterra: the tree; the shell hides its neck facing away, and facing south hides where a long necklace would hang
  390: { rig: { S: { seat: [0, -2, -1], neck: [0, 1] }, SE: { seat: [0, -2] }, E: { seat: [1, -1, -2] } } }, // Chimchar: the seat sinks into its forehead, so the brims came down to its eyes, and facing it the neck rides up onto its mouth
  391: { rig: { S: { seat: [0, -4, -1] }, SE: { seat: [0, -4, -2] }, E: { seat: [2, -3, -2] } } }, // Monferno: the seat drops to the top of its blue mask, under its pointed crown, so the brims came down to its eyes, and in profile it sits back over its ear
  392: { rig: { S: { eyesAt: [[-2, 11], [3, 11]] }, SE: { seat: [4, 1, 3], eyesAt: [[0, 8]] }, E: { seat: [6, 2, 1], eyesAt: [[2, 8]] }, 'E:Idle': { seat: [1, -2], eyesAt: [[1, 10]] } } }, // Infernape: the eyes found are its face's edges or its arm, turned the seat follows its flame off its head, and on Idle, hunched, it sinks onto its brow
  393: { rig: { SE: { eyesAt: [[0, 8]] }, E: { seat: [0, -1], eyesAt: [[2, 7]] } } }, // Piplup: turned a little the eye found is the beak's edge, and in profile its eye isn't found
  394: { rig: { all: { eyes: [0, -1] } } }, // Prinplup: its eyes are found by their lower row, so hats came down onto them
  397: { rig: { S: { eyes: [0, -1] }, SE: { eyesAt: [[3, 4]] }, E: { eyesAt: [[1, 5]] }, 'E:Hurt': { seat: [0, -3] } } }, // Staravia: turned, no eye is found
  403: { rig: { S: { eyesAt: [[-4, 4], [4, 4]] }, SE: { seat: [0, 3, -4], eyesAt: [[1, 8]] }, E: { seat: [0, 2, -3], eyesAt: [[2, 6]] }, 'SE:Idle': { seat: [0, -8], eyesAt: [[2, 7]] }, 'E:Idle': { seat: [0, -2], eyesAt: [[2, 5]] }, NE: { seat: [0, 0, -3] }, N: { seat: [0, 0, -8] } }, size: { head: -4 } }, // Shinx: the seat spans the ears (facing south, on the first frame, its tail's star: the frames it tracks into are right), and turned its eyes sit low, by its nose
  404: { rig: { S: { eyesAt: [[-4, 7], [3, 7]] }, SE: { seat: [0, 0, -5] }, NE: { seat: [0, 0, -3] }, N: { seat: [0, 0, -10] } }, size: { head: -4 } }, // Luxio: the seat spans the ears
  405: { rig: { S: { eyes: [-1, 4] }, SE: { eyesAt: [[-3, 9]] }, E: { seat: [0, -2], eyesAt: [[0, 9]] }, 'SE:Hurt': { seat: [0, -3] }, N: { seat: [0, 0, -4] } }, size: { head: -5 } }, // Luxray: the seat spans the ears, the eyes are read on the brow
  406: { rig: { 'SE:Hurt': { seat: [0, -4] } } }, // Budew: hurt, turned a little, the seat is tracked down to its eyes
  407: { rig: { E: { eyesAt: [[2, 4]] } } }, // Roserade: in profile the eye found is its hair's shading, behind its face
  425: { rig: { SE: { eyesAt: [[-1, 6], [4, 5]] }, E: { eyesAt: [[2, 5]] } }, no: NO_BODY }, // Drifloon: a balloon; turned, its eyes aren't found (or are read on its top, under the puff)
  426: { rig: { S: { eyesAt: [[-5, 5], [4, 5]] }, SE: { eyesAt: [[-1, 6], [7, 4]] }, E: { eyesAt: [[1, 5]] }, 'E:Hurt': { seat: [0, -2], eyesAt: [[-1, 4]] } }, no: NO_BODY }, // Drifblim: a balloon; its small red eyes aren't found, and hats came down over them
  443: { rig: { E: { eyes: [0, -1] } } }, // Gible: in profile its eye is found by its lower half
  444: { rig: { N: { seat: [0, 0, -8] } } }, // Gabite: from behind the seat spans its head's fins
  446: { rig: { Hurt: { eyes: [0, -1] } } }, // Munchlax: hurt, its squeezed eyes are found by their lower row
  447: { rig: { S: { eyesAt: [[-3, 6], [2, 6]] } }, size: { head: -5 } }, // Riolu: the seat spans the ears hanging at its sides
  468: { size: { head: -15 }, no: ['back'] }, // Togekiss: its own wings (the seat spans them), and its head is its body: no neck to tie anything round
  470: { rig: { SE: { seat: [0, 0, -3] }, NE: { seat: [0, 0, -3] } } }, // Leafeon: turned, the seat spans its ears' leaves
  473: { rig: { SE: { seat: [0, 0, -8] }, E: { seat: [0, 0, -8] }, NE: { seat: [0, 0, -7] }, N: { seat: [0, 0, -5] }, 'SE:Hurt': { eyes: [-1, -2] } }, size: { head: -7 } }, // Mamoswine: a mound of fur; hurt, turned a little, its eyes are tracked low
  474: { rig: { S: { eyesAt: [[-2, 6], [3, 6]] }, SE: { eyesAt: [[-1, 6]] }, E: { eyesAt: [[1, 5]] }, 'S:Hurt': { eyesAt: [[-3, 3], [3, 3]], neck: [0, 8], back: [0, 8] }, 'SE:Hurt': { seat: [3, 5], eyesAt: [[-2, 2]], back: [0, 7] }, 'E:Hurt': { seat: [4, 6], eyesAt: [[1, 3]], back: [0, 5] }, N: { seat: [0, 1, 5] } } }, // Porygon-Z: the eyes found are its face's glint, and from behind the seat is its crest's tip; hurt, its head flips loose of its body
  475: { rig: { 'E:Idle': { seat: [0, -2], eyesAt: [[2, 5]] } } }, // Gallade: standing in profile it raises its arm and its head with it (the first frame doesn't, and wears it 5 px high), and its eye isn't found
  '475:mega': { rig: { 'E:Idle': { seat: [0, -2], eyesAt: [[2, 5]] } } }, // Mega Gallade: as Gallade
  488: { no: ['back'] }, // Cresselia: its own wings
  '491:mega': { rig: { SE: { left: 'none', right: [1, 1] }, E: { eyesAt: [[0, 23]] } }, no: ['head', 'back'] }, // Mega Darkrai: the plume over its head, the shadows on its back; its one eye under the plume isn't found in profile, and turned a little the shadow beside it reads as a second
  493: { rig: { S: { seat: [0, -2, -1], eyesAt: [[-3, 3], [3, 3]] }, SE: { seat: [0, -3], eyes: [0, -1] }, E: { seat: [-1, -6] } } }, // Arceus: facing south the seat and the eyes are read on its face mask, under the eyes; the hat goes on the crest's base
  495: { rig: { S: { eyesAt: [[-3, 6], [3, 6]], neck: [0, 2] }, SE: { eyesAt: [[-2, 5]] }, E: { eyesAt: [[0, 6]] }, 'E:Hurt': { seat: [0, -2], eyesAt: [[1, 6]] } } }, // Snivy: facing south its yellow collar reads as the eyes and the neck sits on the face; turned, its eye isn't found
  496: { rig: { S: { eyesAt: [[-3, 5], [3, 5]], neck: [0, 1] }, SE: { eyesAt: [[-1, 5]], neck: [-1, 3] }, E: { eyesAt: [[1, 5]], neck: [-2, 4] } } }, // Servine: its eyes aren't found; turned, the neck is read on its snout
  497: { rig: { S: { seat: [0, 1], eyes: [0, 4], neck: [0, 2] }, SE: { eyesAt: [[0, 5]], neck: [-3, 4] }, E: { eyesAt: [[0, 4]] }, 'SE:Hurt': { seat: [0, -3] }, 'E:Hurt': { seat: [0, -2] } }, size: { head: 2 }, no: ['back'] }, // Serperior: no shoulders to hang anything from; the eyes are read on its brow, the neck on its chin
  498: { rig: { 'E:Hurt': { seat: [0, -1], eyes: [3, -2] } } }, // Tepig: hurt, in profile its eye is tracked behind and under where it is
  499: { rig: { E: { eyes: [0, -1] }, N: { seat: [0, 0, -4] }, 'S:Idle': { eyesAt: [[-4, 4], [4, 4]] } } }, // Pignite: in profile its eye is found by its lower half; standing, facing south, the eyes found span its snout's band; from behind the seat spans its ears
  500: { rig: { NE: { seat: [0, 0, -3] }, N: { seat: [0, 0, -5] } } }, // Emboar: from behind the seat spans its flaming beard
  502: { rig: { all: { seat: [0, -2], eyes: [0, -1] } } }, // Dewott: a small head, its brows right under its crown, so the hat sits on its tuft's base
  503: { rig: { SE: { eyes: [0, -1] } } }, // Samurott: turned a little, its eyes are found by their lower row
  524: { rig: { all: { seat: [0, -2] } }, no: [...NO_BODY] }, // Roggenrola: a rock; the yellow hexagon is an ear, it has no eyes to wear glasses on, and the hat sits on its top's tuft, clear of the ear
  525: { rig: { all: { eyes: 'none' }, E: { seat: [1, -2] } }, no: [...NO_BODY] }, // Boldore: a rock with no eyes (the dark gaps beside its crest read as eyes and cut the hats)
  559: { rig: { S: { eyesAt: [[-4, 6], [4, 6]] }, SE: { eyesAt: [[-2, 6], [5, 6]] }, E: { eyesAt: [[2, 6]] }, 'E:Hurt': { eyesAt: [[1, 5]] } } }, // Scraggy: its eyes at the sides of its head aren't found
  560: { rig: { S: { eyes: [0, 2], neck: [0, 2] }, 'S:Idle': { seat: [0, -3], eyes: [0, 3] }, 'S:Hurt': { seat: [0, -3], eyes: [0, 3] } } }, // Scrafty: facing south its hood's spots read as its eyes, which sit lower, at its sides, right over its neck; standing and hurt, the seat is tracked into its hood
  570: { rig: { S: { eyesAt: [[-3, 7], [3, 7]] }, SE: { seat: [0, -4], eyesAt: [[-1, 7], [4, 7]] }, E: { eyesAt: [[0, 6]] } } }, // Zorua: the eyes found are its brow's red fur, or none; turned a little, the seat drops to them
  571: { rig: { SE: { seat: [0, -3] }, N: { seat: [0, 0, -8] }, 'S:Hurt': { eyes: [0, 3] }, 'SE:Hurt': { eyes: [0, 2] } } }, // Zoroark: turned a little, the hat sits on its mane's base, clear of its brow; hurt, it squeezes its eyes shut lower than they're tracked; from behind the seat spans its mane
  607: { rig: { S: { eyesAt: [[1, 10], [5, 10]] }, SE: { eyesAt: [[-1, 10], [3, 10]] }, E: { eyes: 'none' } }, no: ['head', 'back'] }, // Litwick: the flame is where a hat would go; the wax's shading reads as eyes (one shows, the other is under the wax)
  608: { rig: { all: { seat: [0, -6] }, S: { seat: [0, 0, 2], eyesAt: [[-4, 7], [3, 7]] }, SE: { seat: [-1, 3, 4], eyesAt: [[0, 7], [5, 7]] }, E: { seat: [0, 0, 4], eyesAt: [[2, 7]] }, NE: { seat: [0, 4, 3] }, N: { seat: [0, 3, 4] } }, size: { head: -2 }, no: NO_BODY }, // Lampent: a lamp; the hat goes on its cap, not round its brim over the eyes
  609: { no: ['head', 'back'] }, // Chandelure: a flame on top of its head
  634: { rig: { S: { seat: [10, -1, -5], eyesAt: [[-2, 4], [2, 4]], neck: [7, 1] }, SE: { seat: [11, -5], eyesAt: [[-1, 5], [3, 5]], neck: [6, -3] }, E: { seat: [8, -8], eyesAt: [[2, 4]], neck: [5, -3] }, N: { seat: [-13, 6], neck: [-7, -4] } } }, // Zweilous: two heads, the rig reads both as one; everything goes on its left head
  635: { rig: { S: { eyesAt: [[-3, 4], [3, 4]] }, SE: { eyesAt: [[-1, 4], [3, 4]] }, E: { seat: [2, -3, -7], eyesAt: [[-1, 4]] }, 'E:Hurt': { seat: [0, 1], eyesAt: [[-1, 3]] }, 'SE:Hurt': { seat: [1, -3] } }, size: { head: 3 }, no: ['back'] }, // Hydreigon: its own wings; the seat is read narrower than the crest the hat must cover, the eyes found are its face's top corners, and in profile the seat spans its wings and its other heads
  636: { rig: { SE: { seat: [0, 0, -6], left: 'none', right: [1, -1] }, E: { seat: [0, 0, -6], eyesAt: [[2, 7]] }, NE: { seat: [0, 0, -4] }, N: { seat: [0, 0, -5] }, 'E:Hurt': { seat: [0, -3], eyesAt: [[4, 6]] } }, size: { head: -5 } }, // Larvesta: turned a little, a leg reads as a second eye, and in profile its eye isn't found; the seat spans its horns
  637: { rig: { S: { eyesAt: [[-2, 5], [2, 5]] }, SE: { seat: [7, -2, -3], eyesAt: [[0, 5], [3, 4]] }, N: { seat: [0, 0, -19] }, E: { seat: [2, -2], eyesAt: [[2, 5]] } }, size: { head: 1 }, no: ['back'] }, // Volcarona: its own wings (the seat spans them)
  650: { rig: { SE: { eyesAt: [[2, 8]] }, 'SE:Idle': { eyesAt: [[2, 7]] } } }, // Chespin: turned a little, the eyes found are its hood's dark seams
  651: { rig: { SE: { seat: [0, 0, -6], eyesAt: [[0, 4], [6, 4]] } } }, // Quilladin: turned a little, its eyes under the shell aren't found, and the seat spans the shell's spikes
  652: { rig: { NE: { seat: [2, -5, -10] }, N: { seat: [0, 0, -9] } }, no: ['back'] }, // Chesnaught: the shell, which the seat spans from behind (turned away, at its middle)
  653: { rig: { E: { seat: [0, 0, -3] }, 'E:Idle': { eyesAt: [[5, 7]] } } }, // Fennekin: standing in profile its eye isn't found, and the seat spans its ears
  654: { rig: { 'SE:Hurt': { seat: [0, 4] } } }, // Braixen: hurt, turned a little, the seat climbs to its ears' tips
  655: { rig: { 'S:Idle': { seat: [0, -1] }, 'SE:Hurt': { neck: [0, 1] } } }, // Delphox: idle, its blink's corners sit right under the brim; hurt, its bowed chin hangs over the neck
  656: { rig: { S: { seat: [0, -2] }, SE: { seat: [0, -2] } } }, // Froakie: its eyes bulge from the top of its head, so the hat rests on them, and facing us a band has no brow over them to wrap
  657: { rig: { 'S:Walk': { seat: [0, -7, 2], eyesAt: [[-4, 5], [5, 5]] }, 'S:Hurt': { seat: [0, -5, 2], eyesAt: [[-5, 5], [5, 5]] } } }, // Frogadier: the bubbles at its neck; facing us walking or hurt, its chin reads as the eyes, which sit on its head's sides, and the seat drops into its face
  658: { rig: { 'S:Hurt': { seat: [0, 1] }, 'E:Hurt': { seat: [0, 2] } } }, // Greninja: its tongue is already a scarf; hurt, the seat lifts off its head toward the sparks
  679: { rig: { S: { eyesAt: [[0, 5]] }, SE: { eyesAt: [[0, 5]] }, E: { seat: [0, -2], eyes: 'none' } }, no: [...NO_BODY] }, // Honedge: a sword, a band round its brow has none to wrap (the eye is right under the pommel); its one eye in the guard isn't found, and in profile the guard is edge-on: no eye shows, and the seat sinks to the grip's dark wrap
  680: { rig: { 'E:Hurt': { seat: [-1, 6] } }, no: [...NO_BODY] }, // Doublade: two swords; a band has no brow to wrap on a guard whose eye is at its top, and hurt in profile the seat floats beside the cloth's arch
  '681:blade': { rig: { E: { seat: [0, -2], eyes: 'none' }, 'E:Hurt': { seat: [-2, -3] }, 'SE:Idle': { eyesAt: [[3, 4]] } }, no: [...NO_BODY] }, // Aegislash (Blade Forme): no brow for a band; in profile the eye on the hilt is edge-on; idle, turned a little, it isn't found
  681: { rig: { S: { seat: [0, 3], eyesAt: [[0, 3]] }, SE: { left: 'none' }, E: { seat: [0, -2], eyes: 'none' } }, no: [...NO_BODY] }, // Aegislash: a sword and a shield, no brow for a band; facing us its eye in the guard blinks shut, and without it the seat climbs the pommel's spike; turned a little the guard's arm reads as a second eye, and in profile the eye is edge-on
  700: { rig: { S: { eyesAt: [[-3, 9], [3, 9]] }, SE: { eyesAt: [[5, 7], [9, 7]] }, E: { seat: [1, 4, -3], eyesAt: [[1, 7]] }, NE: { seat: [0, 0, -4] }, N: { seat: [0, 0, -3] }, 'NE:Hurt': { seat: [-3, 5] } } }, // Sylveon: on four legs; its big blue eyes are read off its mouth, and the seat spans its ears (in profile it perches on their tips; hurt, turned away, it floats over the far one)
  708: { rig: { E: { eyesAt: [[1, 4]], neck: [-3, 0] } }, no: ['back'] }, // Phantump: a stump; in profile its pink eye in the dark hollow isn't found, and the neck is read at its chin's tip, in front of the stalk
  709: { no: ['back'] }, // Trevenant: a tree
  714: { rig: { E: { eyesAt: [[4, 10]] } }, no: ['back'] }, // Noibat: its own wings; in profile its small eye under the ear isn't found
  715: { rig: { S: { seat: [0, -2, 1] }, SE: { seat: [0, -1] }, 'S:Hurt': { seat: [0, 4] } }, no: ['back'] }, // Noivern: its own wings; facing us the seat sits between its ears' speakers (hurt, it floats onto the sparks), and turned a little its brim rests on its eyes' line
  722: { rig: { SE: { seat: [2, 0, -8], eyesAt: [[-1, 6], [3, 6]], neck: [0, 2] }, Hurt: { seat: [0, 4] }, 'SE:Hurt': { seat: [0, 1], eyesAt: [[0, 5], [4, 5]] }, 'E:Hurt': { seat: [0, -2] } } }, // Rowlet: a ball; turned a little the seat spans all of it, its eyes in the face's disc aren't found and the neck is read up on the disc; hurt, the seat climbs onto the sparks over its head (turned a little, the eyes too)
  723: { rig: { SE: { neck: [0, 2] }, E: { seat: [0, -2], neck: [0, 1] }, 'E:Hurt': { seat: [0, 3] }, 'NE:Hurt': { seat: [0, 4] } } }, // Dartrix: turned, the neck is read at its face's lower edge and in profile the brim rests on its eye; hurt, the seat lifts off its head toward the sparks
  724: { rig: { E: { eyes: 'none' }, 'E:Walk': { seat: [-8, -5], neck: [-6, -2] }, 'E:Idle': { seat: [-2, 0, -11], neck: [-5, 0] }, 'E:Hurt': { seat: [-4, -2], neck: [-3, -1] } }, no: ['back'] }, // Decidueye: the cloak is its own; in profile its hood hides the eyes (a fold of it reads as one idle), and its mouth marker floats off its face, so the seat and the neck float with it (idle, the seat spans the hood's leaves)
  725: { rig: { 'SE:Hurt': { seat: [0, 5] }, 'E:Hurt': { seat: [0, 3] } } }, // Litten: hurt, turned, the seat lifts off its head toward the sparks
  726: { rig: { E: { seat: [0, -1] }, 'S:Hurt': { seat: [0, -2] } } }, // Torracat: in profile the brim sits on its eye's line; hurt, facing us, the seat sinks into its crest
  727: { rig: { S: { eyesAt: [[-3, 4], [3, 4]] }, SE: { eyesAt: [[-1, 4], [3, 4]] }, E: { seat: [1, 0, -4], eyesAt: [[2, 4]] }, 'E:Hurt': { seat: [0, -3], eyesAt: [[4, 2]] } } }, // Incineroar: facing us and turned a little its yellow eyes are read off the black stripes beside them; in profile the seat spans its head's stripes and its eye isn't found; hurt, its head ducks and the seat sinks into it
  '727s': { rig: { S: { eyesAt: [[-3, 4], [3, 4]] }, SE: { seat: [0, 0, -2], eyesAt: [[-1, 4], [3, 4]] }, E: { seat: [1, 0, -4], eyesAt: [[2, 4]] }, N: { seat: [0, 0, -6] }, 'SE:Idle': { seat: [0, 0, 2] }, 'N:Idle': { seat: [0, 0, 6] }, 'E:Hurt': { seat: [0, -3], eyesAt: [[4, 2]] } } }, // Incineroar's shiny: as its normal colors, but walking, from behind and turned a little, its seat spans more of its mane
  728: { rig: { SE: { eyesAt: [[0, 5], [3, 5]] }, E: { eyesAt: [[2, 6]] }, 'SE:Hurt': { eyesAt: [[-1, 3], [3, 3]] }, 'E:Hurt': { eyesAt: [[3, 2]] } } }, // Popplio: in profile a highlight on its head reads as the eye, which is further forward; turned a little its eyes aren't found (hurt, squeezed shut higher up)
  729: { rig: { E: { eyes: [0, -2] }, 'E:Hurt': { seat: [0, -3] }, 'NE:Hurt': { seat: [0, 6] } } }, // Brionne: in profile its eye is read off its lower edge; hurt, the seat sinks into its ducked head in profile and floats over the sparks turned away
  730: { rig: { SE: { seat: [6, -6, -13], eyesAt: [[-1, 7]] }, E: { seat: [-2, -5], eyesAt: [[1, 9]] }, NE: { seat: [-8, -5] }, 'S:Hurt': { seat: [0, 6, -3], eyesAt: [[-4, 10], [3, 10]] }, 'SE:Idle': { seat: [1, -3], eyesAt: [[2, 6]] } } }, // Primarina: on flippers; turned, the seat slips down its hair onto the brow (a little, the hair's whole span) and its eye isn't found; turned away, the seat slips forward off its hair onto the brow
  736: { rig: { SE: { seat: [3, -2, -8], eyesAt: [[0, 5]] }, E: { seat: [4, -2, -5], eyesAt: [[-3, 5]], neck: [-5, 0] }, 'E:Hurt': { seat: [0, -1] } } }, // Grubbin: turned, the seat spans its whole body (in profile at its jaws), and its white eyes in its head's dark band aren't found; in profile the neck is read at its eye, ahead of where the head meets the body
  737: { rig: { E: { seat: [4, -3, -12], eyes: [-2, 1] }, 'S:Hurt': { seat: [0, 6] } }, no: [...NO_BODY] }, // Charjabug: a battery, no brow for a band to wrap; in profile the seat spans the whole of it (a hat on its front segment, the head) and its front's corner reads as the eye; hurt, facing us, the seat floats onto the sparks
  738: { rig: { S: { seat: [0, -2] }, E: { eyesAt: [[3, 3]] }, 'N:Hurt': { seat: [0, 6] } }, no: NO_BODY }, // Vikavolt: its own wings, and its jaws are where a neck would be; facing us the brim rests on its eyes' rims, in profile its eye isn't found, and hurt, from behind, the seat floats onto the sparks
  744: { rig: { SE: { seat: [3, 0, -5], eyes: [5, -1] }, E: { seat: [0, -1], eyes: [7, -1] }, NE: { seat: [0, 0, -4] }, 'SE:Hurt': { seat: [0, 4] }, 'E:Hurt': { seat: [0, 4] }, 'N:Hurt': { seat: [0, 4] } } }, // Rockruff: turned, the eyes are read off the dark of its ruff, behind the real ones, and the seat spans the ruff too; hurt, the seat lifts off its head toward the sparks
  745: { rig: { SE: { seat: [6, 0, -1], eyesAt: [[0, 6]] }, 'S:Walk': { eyesAt: [[-3, 11], [3, 11]] }, 'S:Idle': { eyesAt: [[-3, 4], [3, 4]] }, 'E:Walk': { seat: [3, -2, -8], eyesAt: [[1, 5]] }, 'E:Idle': { eyesAt: [[0, 4]], neck: [-2, 5] }, 'E:Hurt': { seat: [3, -2, -8], eyesAt: [[1, 5]] } } }, // Lycanroc: facing us its eyes are read off its mane's edges; turned, the seat and the eyes are read off its white mane, behind the head (in profile the seat spans the mane too and sits on its eye's line, and idle its mouth marker sits up on its brow)
  '745s': { rig: { S: { seat: [0, 0, -2], neck: [0, 4] }, SE: { seat: [6, 0, -1], eyesAt: [[0, 6]], neck: [1, 2] }, N: { seat: [0, 0, 4], neck: [0, 1] }, 'S:Walk': { eyesAt: [[-3, 11], [3, 11]] }, 'S:Idle': { seat: [0, 4, 4], eyesAt: [[-3, 4], [3, 4]], neck: [0, -4] }, 'S:Hurt': { eyesAt: [[-4, 14], [4, 14]] }, 'SE:Idle': { seat: [0, -2, -3] }, 'N:Idle': { seat: [0, 0, -4] }, 'E:Walk': { seat: [9, -1, 5], eyesAt: [[1, 5]], neck: [4, 4] }, 'E:Idle': { eyesAt: [[0, 4]], neck: [-2, 5] }, 'E:Hurt': { seat: [8, -3, 5], eyesAt: [[1, 5]], neck: [3, 2] } } }, // Lycanroc's shiny: as its normal colors, but its rig drifts off theirs (in profile the seat and the eye slide back onto its mane, the necks rise onto its face)
  770: { rig: { S: { seat: [0, -3, -16], eyesAt: [[-3, 5], [2, 5]] }, SE: { eyesAt: [[-1, 4], [4, 3]] } }, no: NO_BODY }, // Palossand: a sand castle; the hat goes on its middle tower, not over its walls, and its eyes are the tower's windows
  // The Ultra Beasts (`data/ultraBeasts.ts`): built nothing like a head with a hat on it, so most go bare up top.
  793: { no: ['head'] }, // Nihilego: its bell is its whole head, the eyes glowing in its crown; a hat sits over them
  794: { no: ['head'] }, // Buzzwole: a tiny head between swollen arms; a hat sinks into its proboscis and is cut by its shoulders
  795: { no: ['head:E'] }, // Pheromosa: in profile its antennae sweep back over where a brim would go
  796: { no: ['head:SE'] }, // Xurkitree: its head is a star of wires; turned a little, a hat lands on its eyes
  797: { no: ['head', 'back'] }, // Celesteela: its head is a rocket's nose cone, too narrow and too high for a hat, and its back its boosters
  798: { no: ['head'] }, // Kartana: its head is a paper blade, its face a fold of it; a hat covers the face
  799: { no: ['head:S'] }, // Guzzlord: facing us its head is its maw, and a hat sits on its teeth
  804: { no: ['head'] }, // Naganadel: its head's crest and needle fill the seat; a hat covers its eyes
  805: { no: ['head'] }, // Stakataka: a wall of stones with its eye in the middle and no head over it: the block that reads as its head is one of its stones, and every hat lands in the wall
  806: { no: ['head'] }, // Blacephalon: its head is the bomb it throws, its hair a flame
  810: { rig: { NE: { seat: [0, -4] }, N: { seat: [0, -4] } } }, // Grookey: from behind the seat drops onto the back of its head
  811: { rig: { S: { seat: [0, -3], eyesAt: [[-3, 5], [3, 5]] }, SE: { seat: [0, -3] }, E: { seat: [0, -4] } } }, // Thwackey: the seat drops past its forehead to its eyes' line (facing us, its ears' tufts read as the eyes)
  812: { rig: { S: { seat: [0, 0, 4] }, SE: { seat: [0, 0, -5], left: 'none' }, E: { seat: [0, 0, -8] }, NE: { seat: [0, 0, -8] }, N: { seat: [0, 0, -3] } } }, // Rillaboom: the seat spans its mane, wider turned than facing us (a hat sized to all of it swallowed the head); turned a little, a dark tuft reads as an eye
  813: { rig: { SE: { eyesAt: [[-2, 7], [3, 7]] }, E: { eyesAt: [[1, 7]] }, 'S:Hurt': { seat: [0, 5] }, 'SE:Hurt': { seat: [0, -1] } } }, // Scorbunny: turned, its red eyes melt into the red of its face and aren't found; hurt, facing us, the seat climbs to its ears' tips
  814: { rig: { S: { eyesAt: [[-4, 8], [3, 8]] }, SE: { eyesAt: [[-1, 8], [3, 8]] }, E: { eyesAt: [[2, 8]] }, 'S:Hurt': { eyesAt: [[-3, 7], [3, 7]] }, 'N:Hurt': { seat: [0, 5] } } }, // Raboot: the eyes are read off its hood's tufts (facing us, its cheeks), not the red ones under it; hurt, from behind, the seat lifts off its head toward the sparks
  816: { rig: { S: { seat: [0, -2] }, SE: { seat: [0, -2] }, E: { seat: [1, 1, -4], eyesAt: [[1, 4]] } } }, // Sobble: a short head with its eyes high, so the hat sits on its crown; in profile the seat spans the tail too (hurt, its eye's line too)
  817: { rig: { S: { eyes: [0, -3] }, SE: { seat: [3, 0], eyesAt: [[-1, 6], [3, 6]] }, E: { seat: [3, 2, -6], eyesAt: [[1, 4]] } } }, // Drizzile: its fringe hides an eye; turned, the seat spans its curled tail and the eyes are read off it
  818: { rig: { 'S:Hurt': { eyesAt: [[-2, 4], [4, 4]] }, 'N:Idle': { seat: [-6, 0] } } }, // Inteleon: hurt, facing us, its eyes under the yellow lids aren't found; idle, from behind, the seat slides off its swaying head
  848: { rig: { SE: { seat: [0, -1] } } }, // Toxel: turned a little, the brim rests on its eyes' line
  849: { rig: { E: { seat: [1, 0, -5] }, NE: { seat: [0, 0, -2] }, N: { seat: [0, 0, -3] }, 'E:Hurt': { seat: [-2, -4], eyesAt: [[4, 7]] } } }, // Toxtricity: at its measured face width the nose glasses rasterize to nothing (a pixel narrower they draw); turned away and in profile the seat spans its hair's spikes (a hat that wide dwarfed its head), and hurt in profile it drops to its eye, at its tilted face's tip
  885: { rig: { S: { seat: [0, -1, -6] }, SE: { left: 'none' }, E: { seat: [1, 0, -5], eyesAt: [[1, 4]] } }, no: ['back'] }, // Dreepy: a head and a tail; facing us the seat spans its fins; turned a little, the fin's red mark reads as an eye; in profile the seat spans the fin behind too, and its yellow eye isn't found
  886: { rig: { S: { seat: [0, 0, -8] }, SE: { seat: [0, 0, -3] }, E: { seat: [0, 0, -6], eyesAt: [[4, 5]] } } }, // Drakloak: the seat spans its horns, a hat that wide hid them; in profile its yellow eye isn't found
  887: { rig: { E: { eyesAt: [[1, 5]] }, 'SE:Hurt': { seat: [0, 2] }, 'E:Hurt': { seat: [0, -2], eyesAt: [[2, 2]] }, 'NE:Hurt': { seat: [0, 3] } } }, // Dragapult: in profile its yellow eye isn't found, and hurt its head drops flat under the seat (turned, the seat floats over it)
  906: { rig: { E: { seat: [0, -1] }, 'E:Hurt': { seat: [0, -1] } } }, // Sprigatito: in profile the brim rests on its eye's line
  907: { rig: { E: { eyes: [5, -2] }, 'SE:Hurt': { seat: [0, 3] }, 'E:Hurt': { seat: [0, 4] }, 'N:Hurt': { seat: [0, 4] } } }, // Floragato: in profile a dark leaf on its cheek reads as the eye, which is further forward; hurt, the seat lifts off its head toward the sparks
  908: { rig: { S: { seat: [0, 1, 4] }, SE: { seat: [0, -1, 2] }, E: { seat: [0, 0, 3] }, NE: { seat: [0, 0, -2] }, N: { seat: [0, 0, -4] } }, no: ['back'] }, // Meowscarada: its cloak's collar hides its neck, and the cloak is its own (what hangs on the back stands off its far hem); the seat sits in the notch between its ears, a hat that narrow was a thimble (from behind it spans the ears), and facing us its mask starts right under the notch, no brow for a band
  909: { rig: { 'S:Hurt': { seat: [0, 4] } } }, // Fuecoco: hurt, facing us, the seat lifts off its head onto the sparks
  '909s': { rig: { S: { seat: [0, -1], neck: [0, 4] }, SE: { seat: [0, -2], neck: [-1, 4] }, E: { seat: [0, -2], eyesAt: [[2, 5]], neck: [1, 5] }, NE: { seat: [0, 3, 3], neck: [0, 3] }, N: { seat: [0, 4, 6], neck: [0, 4] }, 'S:Hurt': { seat: [0, -1] }, 'SE:Hurt': { eyesAt: [[1, 5], [4, 5]], neck: [1, 2] } } }, // Fuecoco's shiny: the same drawing, but its rig drifts off its normal colors' (the seat a few px off, and from behind narrowed to the flame; the neck up on its face; in profile no eye found): put back where its normal colors' fixed rig is
  910: { rig: { SE: { seat: [0, -2], right: [2, -1] } } }, // Crocalor: turned a little, its far eye is read off its inner corner and the seat sits right on their line
  911: { no: ['head'] }, // Skeledirge: on four legs, its fire bird perches where a hat would go, its eyes hide in its skull mask and its neck under its head
  912: { rig: { SE: { eyesAt: [[-1, 9], [3, 8]] }, E: { eyesAt: [[2, 8]] } } }, // Quaxly: turned, its eyes aren't found under its crest
  '912s': { rig: { SE: { seat: [0, 0, -2], eyesAt: [[-1, 9], [3, 8]] }, E: { eyesAt: [[2, 8]] }, NE: { seat: [0, -4] }, N: { seat: [0, -4] } } }, // Quaxly's shiny: as its normal colors (its eyes, turned, aren't found under its crest), but from behind the seat drops 4 px into its crest and turned a little it's wider
  913: { rig: { 'S:Hurt': { seat: [0, 7] }, 'SE:Hurt': { seat: [-4, 0] } } }, // Quaxwell: hurt, the seat floats off its head onto the sparks (turned a little, off its crest's tip)
  914: { rig: { E: { eyesAt: [[1, 4]] } } }, // Quaquaval: in profile its dark eye in the dark of its head isn't found walking or hurt
  935: { no: ['head'] }, // Charcadet: its head is a flame
  936: { rig: { S: { eyesAt: [[-2, 3], [2, 3]] }, E: { seat: [0, -1], eyesAt: [[0, 3]] } } }, // Armarouge: its eyes glint in its helm's visor, right under the seat; facing us the shoulders' plates read as the eyes, and in profile none is found
  937: { rig: { S: { seat: [0, -3, 2] }, SE: { seat: [1, -3, 2] } } }, // Ceruledge: the seat drops past its helm's crown, where the plume rises, to its eyes' slits
  957: { rig: { S: { eyesAt: [[-2, 5], [2, 5]], neck: [0, 3] }, SE: { eyesAt: [[0, 5], [4, 5]], neck: [-1, 3] }, E: { eyesAt: [[2, 5]], neck: [0, 3] }, N: { seat: [-2, 4, 4] } } }, // Tinkatink: its small dark eyes, under the hair's tuft, aren't found, and its mouth marker sits between them, so the neck is read at their line; from behind the seat perches on the tuft's tip
  958: { rig: { S: { eyesAt: [[-2, 7], [2, 7]] }, E: { eyesAt: [[6, 6]] }, 'S:Hurt': { neck: [0, 1] } } }, // Tinkatuff: facing us and in profile the eyes are read off its hood's rim, over the small dark ones; hurt, facing us, the neck is read at its mouth
  959: { rig: { 'S:Hurt': { seat: [-2, 4] }, 'SE:Hurt': { seat: [3, 5] } }, no: ['back'] }, // Tinkaton: the hammer on its back; hurt, the seat lands on the hammer's head over its own
  // Temporada 1: the new species the fit check failed most (140+ failing checks each); no hats until they're fitted by hand.
  856: { no: ['head'] }, // Hatenna
  857: { no: ['head'] }, // Hattrem
  925: { no: ['head'] }, // Maushold
  567: { no: ['head'] }, // Archeops
  758: { no: ['head'] }, // Salazzle
  595: { no: ['head'] }, // Joltik
  998: { no: ['head'] }, // Baxcalibur
  757: { no: ['head'] }, // Salandit
  696: { no: ['head'] }, // Tyrunt
  746: { no: ['head'] }, // Wishiwashi
  997: { no: ['head'] }, // Arctibax
  351: { no: ['head'] }, // Castform
  // The big update's first families (data/gaFamiliesA.ts), the same rule: 140+ failing checks, no hats until fitted by hand.
  859: { no: ['head'] }, // Impidimp
  860: { no: ['head'] }, // Morgrem
  292: { no: ['head'] }, // Shedinja: its halo floats where a hat would sit
  922: { no: ['head'] }, // Pawmo
  240: { no: ['head'] }, // Magby
  215: { no: ['head'] }, // Sneasel
  '302:mega': { no: ['head'] }, // Mega Sableye: the gem covers its face
  823: { no: ['head'] }, // Corviknight
  // The regional forms the fit check failed most (140+ failing checks each, `npm run fit-check -- --only` on REGIONAL_LINES): no hats until they're fitted by hand.
  10168: { no: ['head'] }, // Galarian Mr. Mime
  10166: { no: ['head'] }, // Galarian Farfetch'd: the leek's leaves read as its head
  10176: { no: ['head'] }, // Galarian Darumaka
  10100: { no: ['head'] }, // Alolan Raichu
  10253: { no: ['head'] }, // Paldean Wooper
  10103: { no: ['head'] }, // Alolan Vulpix
  // The Rocket Game Corner's families (`data/rocketFamilies.ts`) and Shadow Mewtwo's sheets (`fit-check` 11-11):
  132: { no: ['head:E'] }, // Ditto: turned, its one eye sits on its top edge, right where a hat's brim comes down
  303: { no: ['head'] }, // Mawile: its great jaw grows out of the back of its head, where a hat sits, and the rig reads the jaw as the skull
  '303:mega': { no: ['head'] }, // Mega Mawile: two jaws for a crown, and its face under them
  10263: { no: ['head:E'] }, // Gimmighoul (Roaming): turned, its eye is its head's whole side
  '150:shadow': { no: ['head:E'] }, // Shadow Mewtwo: turned, its sheets' crest reads as its eyes
  // The Mega families (data/megaFamiliesB.ts), `fit-check` 11-12: off where a quarter or more of the checks failed in a direction.
  669: { no: ['head'] }, // Flabébé: a head no bigger than the flower's heart, and the hat sat down on its eyes
  '10061:mega': { no: ['head:SE'] }, // Mega Floette: turned half away, its crown of petals reads as its head
  '428:mega': { no: ['head'] }, // Mega Lopunny: its ears' tufts frame the face, and the brim came down over its eyes
  308: { no: ['head:E'] }, // Medicham: turned, its round head is mostly face and the brim reached its eye
  691: { no: ['head:E'] }, // Dragalge: turned, its fin-crest reads as the skull and the hat sat on its eye
  // The legend paths (data/legendPaths.ts)
  '718:ten': { rig: { 'S:Idle': { seat: [0, 6] } } }, // Zygarde 10%: idle, it sits up and its head drops under the seat the Walk frame measured
  718: { rig: { E: { seat: [-2, 0] } } }, // Zygarde 50%: turned, the hat's brim reached its eye
  '718:complete': { rig: { E: { seat: [-2, -1] } } }, // Zygarde Complete: turned, the brim reached its eye
  '718:mega': { no: ['pirateHat:E'] }, // Mega Zygarde: its head rises to its sheet's top edge, so turned the pirate hat's tall crown is cut off there; every other hat fits
  809: { rig: { E: { seat: [-5, -4, 5] } } }, // Melmetal: turned, its little head's seat sat down on its face
  486: { rig: { E: { seat: [-2, -3] }, SE: { seat: [-1, -2] } } }, // Regigigas: turned, the brim came down onto its lights
  892: { rig: { 'SE:Idle': { seat: [0, -2] } } }, // Urshifu: idle, the brim came down to its eyes
  // The fossil families (data/gaFossils.ts)
  142: { no: ['bunnyEars:E'] }, // Aerodactyl: turned, its swept-back crest pokes through the ears' gap
  '142:mega': { no: ['head'] }, // Mega Aerodactyl: its jagged rock crest and jaw fill where a hat sits, and the brim lands on its face
  138: { no: ['strawHat:S', 'cap:S', 'cowboyHat:S', 'santaHat:S', 'vikingHelmet:S'] }, // Omanyte: facing us it's all shell over two eyes, and a wide brim comes down onto them
  345: { no: ['head'] }, // Lileep: its head is a ring of tentacles round a mouth, with no eyes the rig can find, and a hat covers the ring
  346: { no: ['head:S', 'head:SE'] }, // Cradily: facing us its tentacle crown is where a hat would sit, and the hat sinks into it
  347: { no: ['head'] }, // Anorith: its eyes ride on stalks at the head's sides, never found, and a hat lands between them on its face
  348: { no: ['bunnyEars'] }, // Armaldo: the ears stand right in its two-pronged head crest
  880: { no: ['head'] }, // Dracozolt: a small bird's head on a big body, its crest of feathers where a hat sits, and the brim reaches its beak
  881: { no: ['head'] }, // Arctozolt: its head peeks out of its icy top half, turned its eye isn't found, and a hat sits on the ice over its face
  // The Mega families (src/data/gaMegaFamiliesA.ts)
  115: { rig: { E: { seat: [-2, -3] }, 'S:Idle': { seat: [0, -3] } } }, // Kangaskhan: turned, the brim came down onto its eye; idle facing south, its fists rise round its head and clipped the hat
  '115:mega': { rig: { E: { seat: [-2, -3] }, 'S:Idle': { seat: [0, -3] } } }, // Mega Kangaskhan: the same as Kangaskhan's
  227: { no: ['head'] }, // Skarmory: a slim beak of a head, the eye at its crown: every hat sat on the eye
  '227:mega': { no: ['head'] }, // Mega Skarmory: the same slim head under its crest
  529: { no: ['head'] }, // Drilbur: its eyes sit right under the steel band a hat would cover
  '530:mega': { no: ['head'] }, // Mega Excadrill: all drill, its tip where a hat would go
  '780:mega': { no: ['cap', 'vikingHelmet'] }, // Mega Drampa: facing south the mane's spikes cut a cap's brim and the helmet's horns
  33: { no: ['head:S'] }, // Nidorino: facing south, its big ears stand over the skull and cut every hat in half between them
  35: { no: ['cap:S'] }, // Clefairy: facing south, the cap's peak runs into its ear and is cut off
  // The hook families (src/data/gaFamiliesHook.ts)
  665: { rig: { E: { seat: [-1, -2] } } }, // Spewpa: turned, the brim came down onto its eye
  311: { rig: { SE: { seat: [0, -3] }, E: { seat: [0, -3] } } }, // Plusle: turned, the seat sat between its ears, down on its eyes
  // The Ruínas da Decisão's Regis and the Forces of Nature.
  894: { no: ['head:SE'] }, // Regieleki: its body is its head, the Regi dots its face; turned a little, a hat sits over the dots
  895: { no: ['head'] }, // Regidrago: no head between its dragon-head arms, only its core with the Regi dots on it, where any hat lands
  642: { no: ['head:E'] }, // Thundurus: in profile its head reaches out over its arm and the hat landed on its chest
  645: { no: ['head:E', 'head:SE'] }, // Landorus: turned, its mane and horns sweep back over its face, where a brim would sit
  '645:therian': { no: ['head:S', 'head:SE'] }, // Landorus (Therian): its head is a small mask under a crest of horns; facing south a hat lands on its eyes
  '905:therian': { no: ['head:E'] }, // Enamorus (Therian): in profile its horned mask juts forward and a brim covers its eyes
  // The mythicals (src/data/mythicals.ts)
  '483:origin': { rig: { 'S:Hurt': { seat: [0, 12] }, 'SE:Hurt': { seat: [0, 4] } }, no: ['head:E'] }, // Origin Dialga: the same in profile, the hat sits among its crest's spikes, against the eye
  '483:primal': { no: ['head:E'] }, // Primal Dialga: in profile a hat wedges down among its crest's spikes, over the face
  // Ogerpon: its mask is its face (the Teal Mask on its own sheets, each other mask a form, Terastallized ones too), and a hat
  // sits on the mask's horns and down over it, so no mask wears one.
  1017: { no: ['head'] },
  '1017:wellspring': { no: ['head'] },
  '1017:hearthflame': { no: ['head'] },
  '1017:cornerstone': { no: ['head'] },
  '1017:tealTera': { no: ['head'] },
  '1017:wellspringTera': { no: ['head'] },
  '1017:hearthflameTera': { no: ['head'] },
  '1017:cornerstoneTera': { no: ['head'] },
  // Natal 2026's families (data/winterFamiliesA.ts), `fit-check` 12-04.
  // Natal 2026's families (data/winterFamiliesA.ts), `fit-check` 12-04: off where a quarter or more of the checks failed in a direction.
  // Delibird's hats stay on in profile: the check counts the tufts of its brow as its face, and by eye the hats sit right over them.
  582: { no: ['head:E'] }, // Vanillite: turned, its head is no taller than a hat's brim, which came down on its eye
  584: { rig: { 'E:Hurt': { seat: [-4, 4] } }, no: ['head:SE'] }, // Vanilluxe: turned a little, one hat lies across both heads and down on their faces; hurt in profile it tips back, and the seat stayed in the air where the heads were
  875: { no: ['head:SE'] }, // Eiscue: turned a little, the brim comes down the Ice Face's front, over its eyes
  899: { no: ['head:E'] }, // Wyrdeer: turned, the hat lands among its antlers and over its face
  // The hats' fitting review (WAV-58): where the seat spanned the whole body or sat on the face.
  95: { rig: { S: { seat: [0, -11, -2], eyesAt: [[-6, 9], [5, 9]] }, SE: { seat: [2, -13, -11] }, E: { seat: [-3, -12, -9], eyesAt: [[3, 10]] } } }, // Onix: facing us its mouth's corners read as the eyes and the seat sat between its real ones; turned, no eye is found and the seat dropped onto its face: it goes on the head's top, under the horn
  484: { rig: { S: { seat: [0, 9, -21], eyesAt: [[-3, 8], [3, 8]] }, SE: { seat: [19, 4, -35], eyesAt: [[0, 8]] }, E: { seat: [13, 0, -24], eyesAt: [[4, 6]] }, NE: { seat: [7, -1, -13] }, N: { seat: [0, 3, -4] } }, no: ['back'] }, // Palkia: its own wings; a small head between its shoulder pearls and wings, which the seat spanned (a hat as wide as the whole body), and the pearls read as its eyes
  977: { rig: { SE: { seat: [8, -6, -25], eyesAt: [[-4, 7], [5, 8]] } } }, // Dondozo: turned a little, the seat spanned its whole back and its mouth's edge read as the eye: the hat goes on the head's top, over its real eyes
  // Natal 2026's second batch of families (data/winterFamiliesB.ts), `fit-check` 12-04: looked at frame by frame.
  358: { no: ['head'] }, // Chimecho: its head is the whole little bell, face and all, and a hat covers it
  614: { no: ['head:E'] }, // Beartic: turned, its narrow head is all muzzle and the hat came down over its eye
  713: { no: ['head:E'] }, // Avalugg: turned, its flat-topped head has no eye the rig can find, and the hat sat on its face
  613: { rig: { E: { seat: [-2, -3] } } }, // Cubchoo: turned, the brim reached its eye
  974: { rig: { E: { seat: [-2, -2] } } }, // Cetoddle: turned, it is all head, and the brim came down onto its eye
  // The event's hurt frames (QA, 12-05): where the head leaves the seat the walk measured.
  234: { rig: { 'E:Hurt': { seat: [1, -5], eyes: 'none' } } }, // Stantler: hurt in profile, it throws its head back (its eye shut, the rig's on an antler) and the seat stayed down on its neck
  646: { rig: { 'S:Hurt': { seat: [2, -5], eyes: 'none' }, 'E:Hurt': { seat: [12, 6], eyes: 'none' } } }, // Kyurem: hurt, it rears and throws its head back: facing us its face is out of sight and the seat stayed on its neck; in profile the seat stayed in the air where its head was
  // Natal 2026's Bonsly line (data/winterFamiliesD.ts), `fit-check` 12-05: looked at in every direction.
  438: { rig: { all: { seat: [0, -7] }, NE: { seat: [0, 2] } }, no: ['back'] }, // Bonsly: its head is its whole body, so the seat fell among the green sprouts on top and a hat sank into them: it perches on the sprouts; and a ball of a body has no back to tie a balloon to
  185: { rig: { E: { seat: [0, -2] } } }, // Sudowoodo: in profile its eye is a dot of the outline's black at the top of the trunk, which the rig can't tell, and the brim came down onto it
  991: { rig: { 'S:Hurt': { seat: [0, -4] } } }, // Iron Bundle: hurt, facing us, its head lifts and the seat stayed down on its face, under the eyes the rig keeps clear
}
