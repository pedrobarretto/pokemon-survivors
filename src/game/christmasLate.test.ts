import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { isLateGift, LATE_GIFT, lateGiftOpen, lateGifts } from './christmasLate'
import { brasiliaDay } from './day'
import { EGGS, incubatorFull, incubatorSlots, type Egg } from './eggs'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { applyGift, giftToOpen, keepGiven } from './gifts'
import { isBlizzardGift } from './blizzardHunt'
import { isGoalGift } from './christmasGoal'
import { isSackGift } from './christmasSack'
import { EMPTY_SAVE, parseSaveData, type Save } from './meta'
import { applyPush } from './sync'

const OPEN = CHRISTMAS.from

/** `save` with the apology opened (it must land). */
const opened = (save: Save): Save => {
  const out = applyGift(save, LATE_GIFT)
  if (out.status !== 'applied') throw new Error(`the apology didn't land: ${out.status}`)
  return out.save
}

const christmasEggs = (save: Save) => [...save.eggs, ...save.eggQueue].filter((e) => e.tier === 'christmas').length

/** The API's side of a push: `applyPush`, then only the gift-only rewards something vouches for (`server/src/db.ts`). */
const apiPush = (stored: Save | null, save: Save, base: number | null, vouch = true) => {
  const applied = applyPush(stored && { save: stored, revision: 3, build: 100 }, { save, base, build: 100 })
  return keepGiven(applied.save, vouch ? gameGiftsApplied(applied.save) : [])
}

describe('the apology egg (WAV-298)', () => {
  it('is one Christmas Egg, from the game, with its own reason', () => {
    expect(LATE_GIFT.content).toEqual({ kind: 'egg', tier: 'christmas' })
    expect(LATE_GIFT.reason).toEqual({ kind: 'christmasLate' })
    expect(isGameGift(LATE_GIFT.id)).toBe(true)
    expect(gameGifts(EMPTY_SAVE, OPEN, OPEN).filter((g) => g.id === LATE_GIFT.id)).toEqual([LATE_GIFT])
  })

  it("never answers to the event's other game-made ids, nor they to it", () => {
    expect([isBlizzardGift, isGoalGift, isSackGift].some((is) => is(LATE_GIFT.id))).toBe(false)
    for (const other of ['natal2026:sack:0:0', 'natal2026:goal:0', 'natal2026:blizzard0', 'natal2026:blizzardNightmare0', 'natal2026:snom', 'chalet:b01', 'natal2026:lateX', 'natal2026:late:0'])
      expect(isLateGift(other)).toBe(false)
  })

  describe('lands once', () => {
    it('opens into the incubator and leaves the box', () => {
      const save = opened(EMPTY_SAVE)
      expect(christmasEggs(save)).toBe(1)
      expect(save.gifts).toEqual([LATE_GIFT.id])
      expect(lateGifts(save, OPEN)).toEqual([])
      expect(gameGifts(save, OPEN, OPEN).some((g) => g.id === LATE_GIFT.id)).toBe(false)
    })

    it('a second open (a reload, a stale box) only claims it', () => {
      expect(applyGift(opened(EMPTY_SAVE), LATE_GIFT)).toEqual({ status: 'claimed' })
    })

    it('survives a reload: the id comes back from storage', () => {
      const reloaded = parseSaveData(JSON.parse(JSON.stringify(opened(EMPTY_SAVE))))
      expect(reloaded.gifts).toContain(LATE_GIFT.id)
      expect(christmasEggs(reloaded)).toBe(1)
      expect(lateGifts(reloaded, OPEN)).toEqual([])
    })
  })

  describe('with the incubator full', () => {
    const egg: Egg = { tier: 'common', steps: 0 }
    const full: Save = { ...EMPTY_SAVE, eggs: Array.from({ length: incubatorSlots(EMPTY_SAVE) }, () => egg), eggQueue: Array.from({ length: EGGS.queue }, () => egg) }

    it('waits in the box, its id not taken', () => {
      expect(incubatorFull(full)).toBe(true)
      expect(applyGift(full, LATE_GIFT)).toEqual({ status: 'wait' })
      expect(giftToOpen(full, lateGifts(full, OPEN))).toEqual({ gift: LATE_GIFT, blocked: true })
      expect(lateGifts(full, CHRISTMAS.grace)).toEqual([LATE_GIFT])
    })

    it('lands once a slot frees', () => {
      const room: Save = { ...full, eggQueue: full.eggQueue.slice(1) }
      expect(giftToOpen(room, lateGifts(room, OPEN))).toEqual({ gift: LATE_GIFT, blocked: false })
      expect(christmasEggs(opened(room))).toBe(1)
    })

    it('slots taken but the waiting line has room: it lands, in line', () => {
      const line: Save = { ...full, eggQueue: [] }
      const save = opened(line)
      expect(save.eggQueue).toEqual([{ tier: 'christmas', steps: 0 }])
    })
  })

  describe('the days it waits (Brasília days, `CHRISTMAS.from` through `CHRISTMAS.grace`)', () => {
    it('not before the opening', () => {
      expect(CHRISTMAS.from).toBe('2026-12-12')
      expect(lateGifts(EMPTY_SAVE, '2026-12-11')).toEqual([])
      expect(lateGifts(EMPTY_SAVE, CHRISTMAS.teaser)).toEqual([])
    })

    it('every day from the opening to the last of the grace', () => {
      expect(CHRISTMAS.grace).toBe('2027-01-04')
      for (const day of [OPEN, '2026-12-25', CHRISTMAS.to, '2026-12-31', CHRISTMAS.grace]) expect(lateGifts(EMPTY_SAVE, day)).toEqual([LATE_GIFT])
    })

    it('not after the grace', () => {
      expect(lateGifts(EMPTY_SAVE, '2027-01-05')).toEqual([])
      expect(lateGifts(EMPTY_SAVE, '2027-06-01')).toEqual([])
    })

    it('to the millisecond: 12/12 00:00 to 04/01 23:59:59.999 in Brasília (UTC−3)', () => {
      const at = (iso: string) => lateGiftOpen(brasiliaDay(new Date(iso)))
      expect(at('2026-12-12T02:59:59.999Z')).toBe(false)
      expect(at('2026-12-12T03:00:00.000Z')).toBe(true)
      expect(at('2027-01-05T02:59:59.999Z')).toBe(true)
      expect(at('2027-01-05T03:00:00.000Z')).toBe(false)
    })

    it('once opened, a later day never brings it back', () => {
      expect(lateGifts(opened(EMPTY_SAVE), CHRISTMAS.grace)).toEqual([])
    })
  })

  describe('across devices and accounts', () => {
    it('a guest who opened it signs in to an account that had not: the egg and the id go up, and the box stays empty', () => {
      const account: Save = { ...EMPTY_SAVE, wallet: 500 }
      const merged = apiPush(account, opened(EMPTY_SAVE), null)
      expect(christmasEggs(merged)).toBe(1)
      expect(merged.gifts).toContain(LATE_GIFT.id)
      expect(lateGifts(merged, OPEN)).toEqual([])
    })

    it('an account that opened it joins a guest save that had not: no second egg', () => {
      const merged = apiPush(opened(EMPTY_SAVE), EMPTY_SAVE, null)
      expect(christmasEggs(merged)).toBe(1)
      expect(lateGifts(merged, OPEN)).toEqual([])
    })

    it('two devices that each opened it before syncing merge into one egg and one id', () => {
      const merged = apiPush(opened(EMPTY_SAVE), opened(EMPTY_SAVE), 2)
      expect(christmasEggs(merged)).toBe(1)
      expect(merged.gifts.filter((id) => id === LATE_GIFT.id)).toHaveLength(1)
    })

    it('a device that hatched it while another still walks its egg: the id stays, the box stays empty', () => {
      const hatched: Save = { ...opened(EMPTY_SAVE), eggs: [] }
      const merged = apiPush(hatched, EMPTY_SAVE, 2)
      expect(merged.gifts).toContain(LATE_GIFT.id)
      expect(lateGifts(merged, OPEN)).toEqual([])
    })
  })

  describe('the API', () => {
    it('stores it as pushed, and vouches for it among the game-made gifts', () => {
      const save = opened(EMPTY_SAVE)
      const stored = apiPush(null, save, null)
      expect(stored).toEqual(save)
      expect(gameGiftsApplied(save)).toContainEqual({ id: LATE_GIFT.id, content: LATE_GIFT.content })
    })

    it('an API that does not know the id yet (deployed after the site) still keeps the egg and the id', () => {
      const save = opened({ ...EMPTY_SAVE, wallet: 1200 })
      const stored = apiPush(null, save, null, false)
      expect(christmasEggs(stored)).toBe(1)
      expect(stored.gifts).toEqual([LATE_GIFT.id])
      expect(stored).toEqual(save)
    })

    it('a push on top of a stored save that has it keeps both', () => {
      const first = apiPush(null, opened(EMPTY_SAVE), null)
      const next = apiPush(first, { ...first, wallet: 300 }, 3)
      expect(christmasEggs(next)).toBe(1)
      expect(next.gifts).toContain(LATE_GIFT.id)
    })
  })
})
