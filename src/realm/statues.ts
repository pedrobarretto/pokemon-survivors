import { STATUE_FINISHES, type StatueFinish } from '../data/statues'
import type { FurnitureId } from '../data/furniture'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { branchesAt } from '../data/branches'
import type { PlayableDef } from '../data/starters'

/** The Pokémon and finish a furniture id is the mastery statue of (`statue:<finish>:<id>`), or null for any other piece. */
export const statuePiece = (id: FurnitureId): { id: PlayableId; finish: StatueFinish } | null => {
  if (!id.startsWith('statue:')) return null
  const [, finish, line] = id.split(':')
  const found = STATUE_FINISHES.find((f) => f === finish)
  return found && line !== undefined && Object.hasOwn(PLAYABLE, line) ? { id: line as PlayableId, finish: found } : null
}

/** The form a statue shows: the line's first one in stone, its last one in gold (the last before a branch, for a line that ends in several). */
export const statueForm = (id: PlayableId, finish: StatueFinish): { name: string; dex: number } => {
  const { line }: PlayableDef = PLAYABLE[id]
  const single = line.filter((_, i) => branchesAt(id, i).length === 0)
  return finish === 'stone' ? line[0] : (single.at(-1) ?? line[0])
}
