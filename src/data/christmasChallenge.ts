import type { HatchlingId } from './hatchlings'

/**
 * Natal 2026's test drive (WAV-272): on the event's days the Desafio do dia
 * plays one of the event's families, whether the player has it or not, so
 * everyone tries each one before going after it. Where a family comes from
 * (`from`) is what the challenge's results point at: Delibird's Saco, the Ovo
 * de Natal at Delibird's stall, or the Safári de Natal.
 */
export type TestDriveSource = 'sack' | 'egg' | 'safari'

/**
 * The families in the order their days come, the first on the event's
 * opening day and round again after the last (17 days: twice round and a
 * day). A fixed order, written here: the days already played keep their
 * Pokémon, so a family joining later takes a rotation of its own from a
 * later day, never a place in this one.
 */
export const TEST_DRIVE = [
  { family: 'delibird', from: 'sack' },
  { family: 'stantler', from: 'egg' },
  { family: 'vanillite', from: 'egg' },
  { family: 'eiscue', from: 'egg' },
  { family: 'chingling', from: 'egg' },
  { family: 'cubchoo', from: 'safari' },
  { family: 'cetoddle', from: 'safari' },
  { family: 'bergmite', from: 'safari' },
] as const satisfies readonly { family: HatchlingId; from: TestDriveSource }[]

export type TestDrive = (typeof TEST_DRIVE)[number]
