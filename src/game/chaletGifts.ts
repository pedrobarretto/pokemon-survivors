import { CHALET_BOXES, GOLDEN_BOX, isChaletBox, type ChaletBoxId } from '../data/chaletGifts'
import { CHRISTMAS } from '../data/christmas'
import type { Deed } from '../data/realmStamps'
import { christmasStanding } from './christmas'
import { dayNumber, isDayKey, type DayKey } from './day'
import { isRecord } from './parse'

/**
 * The Chalé do Delibird's rules (`data/chaletGifts.ts`): when a present may
 * be opened. One wrapped box a Brasília day, whichever the player picks, on
 * the event's days and through the grace after it (the boxes left over keep
 * opening one a day until the grace ends); the golden one only from Christmas
 * Day on, and it doesn't count as the day's. Pure, on day keys alone: the API
 * calls these with its own clock's day, so a device's clock opens nothing.
 */

/** A box an account opened, and the Brasília day it did. */
export type ChaletOpened = { box: ChaletBoxId; day: DayKey }

/** Whether the chalet is open on `day`: the event's days and the grace. */
export const chaletOpen = (day: DayKey) => {
  const standing = christmasStanding(day)
  return standing === 'open' || standing === 'grace'
}

/** Whether the golden present may be opened on `day`: from Christmas Day through the grace. */
export const goldenOpen = (day: DayKey) => chaletOpen(day) && day >= CHRISTMAS.chalet.golden

/**
 * Why `box` can't be opened on `day` by an account that opened `opened`:
 * `closed` the chalet isn't open that day, `opened` the box already was,
 * `locked` the golden one before its day, `today` the day's present is taken
 * (the golden one never is). Null when it can.
 */
export type ChaletBlock = 'closed' | 'opened' | 'locked' | 'today'

export const openBlock = (box: ChaletBoxId, opened: readonly ChaletOpened[], day: DayKey): ChaletBlock | null => {
  if (!chaletOpen(day)) return 'closed'
  if (opened.some((o) => o.box === box)) return 'opened'
  if (box === GOLDEN_BOX) return goldenOpen(day) ? null : 'locked'
  return opened.some((o) => o.box !== GOLDEN_BOX && o.day === day) ? 'today' : null
}

/** Where the golden present stands: `locked` until its day, `ready` to open, or `opened`. */
export type GoldenState = 'locked' | 'ready' | 'opened'

/**
 * The chalet as an account finds it on `day`: `open` (the chalet is),
 * `today` (a wrapped box may be opened now), `left` (wrapped boxes still
 * closed), `golden`, and `days` the chalet stays open, today included (0 once
 * it closed). With fewer days than boxes left, some stay wrapped for good.
 */
export type ChaletStatus = { open: boolean; today: boolean; left: number; golden: GoldenState; days: number }

export const chaletStatus = (opened: readonly ChaletOpened[], day: DayKey): ChaletStatus => {
  const open = chaletOpen(day)
  const left = CHALET_BOXES.filter((b) => !opened.some((o) => o.box === b)).length
  const taken = opened.some((o) => o.box !== GOLDEN_BOX && o.day === day)
  const golden: GoldenState = opened.some((o) => o.box === GOLDEN_BOX) ? 'opened' : goldenOpen(day) ? 'ready' : 'locked'
  return { open, today: open && left > 0 && !taken, left, golden, days: open ? dayNumber(CHRISTMAS.grace) - dayNumber(day) + 1 : 0 }
}

/** Whether anything waits to be opened now: the day's box, or the golden one on its days. The lobby's dot. */
export const chaletWaits = (s: ChaletStatus) => s.today || (s.open && s.golden === 'ready')

/**
 * `GET /christmas` and what `POST /christmas/open` answers with: the Brasília
 * `day` by the API's clock, the boxes the account opened, and how long until
 * the next day starts there (`nextMs`, by the API's clock too, so the
 * countdown never reads the device's day).
 */
export type ChaletState = { day: DayKey; opened: readonly ChaletOpened[]; nextMs: number }

/** Untrusted data into a `ChaletState` (unknown boxes dropped, each box once), or null. */
export const parseChaletState = (raw: unknown): ChaletState | null => {
  if (!isRecord(raw) || !isDayKey(raw.day) || !Array.isArray(raw.opened)) return null
  const opened: ChaletOpened[] = []
  for (const o of raw.opened) if (isRecord(o) && isChaletBox(o.box) && isDayKey(o.day) && !opened.some((p) => p.box === o.box)) opened.push({ box: o.box, day: o.day })
  const nextMs = typeof raw.nextMs === 'number' && Number.isFinite(raw.nextMs) ? Math.min(86_400_000, Math.max(0, Math.floor(raw.nextMs))) : 0
  return { day: raw.day, opened, nextMs }
}

/**
 * The Realm's deed an opened box stands for (`natal:gift`, the golden one
 * `natal:golden`; `data/realmStamps.ts` hangs Natal's Estampas on them): the
 * API reports it as a box opens (`server/src/christmasGifts.ts`).
 */
export const openedDeed = (box: ChaletBoxId): Deed => (box === GOLDEN_BOX ? 'natal:golden' : 'natal:gift')
