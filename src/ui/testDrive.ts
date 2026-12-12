import type { TestDriveSource } from '../data/christmasChallenge'
import { PLAYABLE } from '../data/hatchlings'
import { testDriveOf } from '../game/christmasChallenge'
import type { DayKey } from '../game/day'
import type { DexLog } from '../game/dex'
import { isUnlocked } from '../game/eggs'
import { testDriveWords } from '../i18n/natal/testDrive'
import { presentIconUrl } from '../natalIcons'
import { h, rich } from './dom'
import type { SaveCard } from './onboarding'
import { lockedWhere } from './research'
import { loadSave } from './save'
import './testDrive.css'

/**
 * The shell's side of Natal 2026's test drive (WAV-272, `game/christmasChallenge.ts`):
 * on the event's days the Desafio do dia plays one of the event's families,
 * lent to whoever lacks it. The challenge screen's banner, the lobby card's
 * line, the results' way to where the family comes from, and what keeps a
 * family on loan out of the save. Nothing here shows on any other day.
 */

/** A day's test drive as this save sees it: the family, its name, where it comes from and whether the player has it. Null on any other day. */
export const testDriveToday = (day: DayKey) => {
  const drive = testDriveOf(day)
  return drive && { ...drive, name: PLAYABLE[drive.family].name, owned: isUnlocked(loadSave().hatched, drive.family) }
}

/** Whether a challenge run of `day` (null: not a challenge run) plays a family on loan: a test drive's, for a save that lacks it. */
export const onLoan = (day: DayKey | null) => {
  const drive = day === null ? null : testDriveToday(day)
  return drive !== null && !drive.owned
}

/**
 * A run's Pokédex log as the save takes it: the forms a family on loan was
 * played in are seen, never the player's own (`DexLog.own` marks them caught),
 * so a test drive leaves nothing that says the family is had.
 */
export const loanedLog = (day: DayKey | null, log: DexLog): DexLog => (onLoan(day) ? { ...log, own: new Map() } : log)

/** The lobby card's line on a test drive day ("Test drive: Delibird"), or null. */
export const testDriveLine = (day: DayKey) => {
  const drive = testDriveToday(day)
  return drive && testDriveWords().card(drive.name)
}

/**
 * The challenge screen's banner on a test drive day: that today's Pokémon is
 * one of the event's and, for who lacks its family, where it comes from (the
 * partner select's locked card's line). Null on any other day.
 */
export const testDriveBanner = (day: DayKey): HTMLElement | null => {
  const drive = testDriveToday(day)
  if (!drive) return null
  const w = testDriveWords()
  const where = drive.owned ? null : lockedWhere(drive.family)
  return h(
    'div',
    { class: 'test-drive' },
    h('b', { class: 'test-drive-title' }, h('img', { src: presentIconUrl(), alt: '' }), w.title),
    rich(drive.owned ? w.have(drive.name) : w.try(drive.name), { class: 'test-drive-line' }),
    where && rich(where, { class: 'test-drive-where' }),
  )
}

/** The ways the results can lead to where a family comes from; a missing one has no button (no stall today, a build with no Realm). */
export type TestDriveDoors = Partial<Record<TestDriveSource, () => void>>

/**
 * The results' card after a test drive, for who lacks the family: where it
 * comes from and a button that goes there (Delibird's Saco, his stall for
 * the Ovo de Natal, the Zona Safári). Null for who has it, and on any run
 * that isn't a test drive.
 */
export const testDriveInvite = (day: DayKey | null, doors: TestDriveDoors): SaveCard | null => {
  const drive = day === null ? null : testDriveToday(day)
  if (!drive || drive.owned) return null
  const w = testDriveWords()
  const door = doors[drive.from]
  const where = lockedWhere(drive.family)
  const button = door ? h('button', { class: 'btn confirm test-drive-go', type: 'button' }, w.go[drive.from]) : null
  const el = h(
    'div',
    { class: 'test-drive test-drive-invite' },
    h('b', { class: 'test-drive-title' }, h('img', { src: presentIconUrl(), alt: '' }), w.liked(drive.name)),
    where && rich(where, { class: 'test-drive-where' }),
    button,
  )
  return { el, buttons: button && door ? [{ button, run: door }] : [] }
}
