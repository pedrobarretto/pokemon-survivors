import { afterEach, describe, expect, it } from 'vitest'
import { bagCount } from './bag'
import { EGGS, incubatorFull, incubatorSlots, type Egg } from './eggs'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { giftedLooks } from './gems'
import { applyGift, giftToOpen, keepGiven, parseGift, parseGiftContent } from './gifts'
import { MASTERY_GIFT, MASTERY_MILESTONES, MASTERY_TOP, settleMastery } from './mastery'
import { EMPTY_SAVE, parseSaveData, type Save } from './meta'
import { dayKey } from './missions'
import { isNewYearGift, NEW_YEAR_GIFT, NEW_YEAR_GIFT_DAYS, newYearGiftOpen, newYearGifts } from './newYearGift'
import { applyPush } from './sync'

const { env } = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process
const home = env.TZ

const DAY = NEW_YEAR_GIFT_DAYS.from
const ITEMS = NEW_YEAR_GIFT.content.items

/** What the present adds up to, read from its own lines (so one can go without touching a test). */
const COINS = ITEMS.reduce((sum, c) => sum + (c.kind === 'coins' ? c.amount : 0), 0)
const LURES = ITEMS.reduce((sum, c) => sum + (c.kind === 'bag' && c.item === 'lure' ? c.count : 0), 0)

const opened = (save: Save): Save => {
  const out = applyGift(save, NEW_YEAR_GIFT)
  if (out.status !== 'applied') throw new Error(`the present didn't land: ${out.status}`)
  return out.save
}

const kecleonEggs = (save: Save) => [...save.eggs, ...save.eggQueue].filter((e) => e.tier === 'kecleon').length

/** What of the present a save holds. */
const holds = (save: Save) => ({ eggs: kecleonEggs(save), lures: save.bag.lure.got, wallet: save.wallet, ids: save.gifts.filter(isNewYearGift).length })
const ONCE = { eggs: 1, lures: LURES, wallet: COINS, ids: 1 }

/** The API's side of a push (`server/src/db.ts`); without `vouch`, an API deployed before this present, which doesn't know its id. */
const apiPush = (stored: Save | null, save: Save, base: number | null, vouch = true) => {
  const { save: next } = applyPush(stored && { save: stored, revision: 3, build: 100 }, { save, base, build: 100 })
  return keepGiven(next, vouch ? gameGiftsApplied(next) : [])
}

const egg: Egg = { tier: 'common', steps: 0 }
const FULL: Save = { ...EMPTY_SAVE, eggs: Array.from({ length: incubatorSlots(EMPTY_SAVE) }, () => egg), eggQueue: Array.from({ length: EGGS.queue }, () => egg) }

describe("New Year's present", () => {
  it('is one gift from the game: a Kecleon Egg and ₽2,027 among what it holds, and nothing the API must vouch for', () => {
    expect(isGameGift(NEW_YEAR_GIFT.id)).toBe(true)
    expect(ITEMS.filter((c) => c.kind === 'egg')).toEqual([{ kind: 'egg', tier: 'kecleon' }])
    expect(COINS).toBe(2027)
    expect(gameGifts(EMPTY_SAVE, DAY, DAY).filter((g) => isNewYearGift(g.id))).toEqual([NEW_YEAR_GIFT])
    expect(parseGift(JSON.parse(JSON.stringify(NEW_YEAR_GIFT)))).toEqual(NEW_YEAR_GIFT)
  })

  it('lands whole, on top of what the save had', () => {
    const had: Save = { ...EMPTY_SAVE, wallet: 500, eggs: [{ tier: 'kecleon', steps: 10 }], bag: { ...EMPTY_SAVE.bag, lure: { got: 9, used: 2 } } }
    const save = opened(had)
    expect(save.wallet).toBe(500 + COINS)
    expect(save.eggs).toEqual([{ tier: 'kecleon', steps: 10 }, { tier: 'kecleon', steps: 0 }])
    expect(bagCount(save.bag, 'lure')).toBe(7 + LURES)
    expect(holds(opened(EMPTY_SAVE))).toEqual(ONCE)
    // Nothing else of the save moved.
    expect({ ...save, wallet: had.wallet, eggs: had.eggs, bag: had.bag, gifts: had.gifts }).toEqual(had)
  })

  describe('once per player', () => {
    it('opened, it leaves the box and a second open only claims it', () => {
      const save = opened(EMPTY_SAVE)
      expect(newYearGifts(save, DAY)).toEqual([])
      expect(applyGift(save, NEW_YEAR_GIFT)).toEqual({ status: 'claimed' })
    })

    it('a reload keeps it opened', () => {
      const reloaded = parseSaveData(JSON.parse(JSON.stringify(opened(EMPTY_SAVE))))
      expect(holds(reloaded)).toEqual(ONCE)
      expect(newYearGifts(reloaded, DAY)).toEqual([])
    })

    it('a save from an old version, with no list of gifts, gets it once too', () => {
      const old = parseSaveData({ version: 1, wallet: 340 })
      expect(newYearGifts(old, DAY)).toEqual([NEW_YEAR_GIFT])
      const save = opened(old)
      expect(save.wallet).toBe(340 + COINS)
      expect(newYearGifts(save, DAY)).toEqual([])
    })
  })

  describe('with the incubator and its line full', () => {
    it('waits whole: no ₽, no Bag item, its id not taken, however many times it is tried', () => {
      expect(incubatorFull(FULL)).toBe(true)
      expect(applyGift(FULL, NEW_YEAR_GIFT)).toEqual({ status: 'wait' })
      expect(applyGift(FULL, NEW_YEAR_GIFT)).toEqual({ status: 'wait' })
      expect(giftToOpen(FULL, newYearGifts(FULL, DAY))).toEqual({ gift: NEW_YEAR_GIFT, blocked: true })
      expect(newYearGifts(FULL, NEW_YEAR_GIFT_DAYS.to)).toEqual([NEW_YEAR_GIFT])
    })

    it('one place in line and it lands, everything once', () => {
      const room: Save = { ...FULL, eggQueue: FULL.eggQueue.slice(1) }
      expect(giftToOpen(room, newYearGifts(room, DAY))).toEqual({ gift: NEW_YEAR_GIFT, blocked: false })
      const save = opened(room)
      expect(holds(save)).toEqual(ONCE)
      expect(save.eggQueue.at(-1)).toEqual({ tier: 'kecleon', steps: 0 })
      expect(applyGift(save, NEW_YEAR_GIFT)).toEqual({ status: 'claimed' })
    })
  })

  describe("the device's own days", () => {
    afterEach(() => {
      if (home === undefined) delete env.TZ
      else env.TZ = home
    })
    const openAt = (tz: string, at: number) => {
      env.TZ = tz
      return newYearGiftOpen(dayKey(new Date(at)))
    }

    it('January 1 to 7, both whole', () => {
      expect(['2026-12-31', '2027-01-01', '2027-01-04', '2027-01-07', '2027-01-08', '2028-01-01'].map(newYearGiftOpen)).toEqual([false, true, true, true, false, false])
    })

    // Hours from UTC in January, the southern summer time included.
    for (const [tz, hours] of [['America/Sao_Paulo', -3], ['Asia/Taipei', 8], ['America/Los_Angeles', -8], ['Pacific/Kiritimati', 14], ['Pacific/Pago_Pago', -11], ['Asia/Kolkata', 5.5], ['Pacific/Auckland', 13]] as const)
      it(`to the millisecond in ${tz}`, () => {
        const from = Date.UTC(2027, 0, 1) - hours * 3_600_000
        const to = Date.UTC(2027, 0, 8) - hours * 3_600_000
        expect([from - 1, from, to - 1, to].map((at) => openAt(tz, at))).toEqual([false, true, true, false])
      })

    it("follows the device's day, not Brasília's, and leaves the other gifts on Brasília's", () => {
      const ids = (day: string, local: string) => gameGifts(EMPTY_SAVE, day, local).map((g) => g.id)
      expect(ids('2026-12-31', '2027-01-01')).toEqual(['natal2026:late', NEW_YEAR_GIFT.id])
      expect(ids('2027-01-01', '2026-12-31')).toEqual(['natal2026:late'])
      expect(ids('2027-01-05', '2027-01-04')).toEqual([NEW_YEAR_GIFT.id])
    })

    it('opened in Kiritimati, a flight west to a place still in 2026 and into its New Year never brings it back', () => {
      const midnight = Date.UTC(2026, 11, 31, 10)
      expect(openAt('Pacific/Kiritimati', midnight)).toBe(true)
      const save = opened(EMPTY_SAVE)
      expect(openAt('America/Los_Angeles', midnight)).toBe(false)
      expect(openAt('America/Los_Angeles', midnight + 24 * 3_600_000)).toBe(true)
      expect(newYearGifts(save, dayKey(new Date(midnight + 24 * 3_600_000)))).toEqual([])
    })
  })

  describe('accounts and devices', () => {
    it('a guest who opened it signs in to an account that had not, and the other way round', () => {
      expect(holds(apiPush(EMPTY_SAVE, opened(EMPTY_SAVE), null))).toEqual(ONCE)
      expect(holds(apiPush(opened(EMPTY_SAVE), EMPTY_SAVE, null))).toEqual(ONCE)
    })

    it('two devices that each opened it before syncing end with one of everything', () => {
      const merged = apiPush(opened(EMPTY_SAVE), opened(EMPTY_SAVE), 2)
      expect(holds(merged)).toEqual(ONCE)
      expect(newYearGifts(merged, DAY)).toEqual([])
    })

    it('a device whose incubator is full still waits after a sync, and stops waiting once another opened it', () => {
      expect(newYearGifts(apiPush(EMPTY_SAVE, FULL, 3), DAY)).toEqual([NEW_YEAR_GIFT])
      expect(newYearGifts(apiPush(opened(EMPTY_SAVE), FULL, 2), DAY)).toEqual([])
    })

    it('what was used stays used: the ₽ spent and the Lure of another device never come back', () => {
      const first = opened(EMPTY_SAVE)
      const spent: Save = { ...first, wallet: first.wallet - 800, spent: 800, bag: { ...first.bag, lure: { ...first.bag.lure, used: LURES } } }
      const merged = apiPush(spent, first, 2)
      expect(merged.wallet).toBe(COINS - 800)
      expect(bagCount(merged.bag, 'lure')).toBe(0)
    })

    it('the API stores it as pushed, whether or not it knows the present', () => {
      const save = opened({ ...EMPTY_SAVE, wallet: 1200 })
      expect(gameGiftsApplied(save)).toContainEqual({ id: NEW_YEAR_GIFT.id, content: NEW_YEAR_GIFT.content })
      for (const vouch of [true, false]) {
        const stored = apiPush(null, save, null, vouch)
        expect(stored).toEqual(save)
        expect(apiPush(stored, { ...stored, wallet: 300 }, 3, vouch)).toEqual({ ...save, wallet: 300 })
      }
      expect(giftedLooks(save.gifts, gameGiftsApplied(save))).toEqual([])
    })
  })
})

describe("beside the mastery's prizes, which land the same week", () => {
  /** A day when Natal's apology egg is no longer in the box. */
  const LAST = NEW_YEAR_GIFT_DAYS.to
  /** An account whose older runs the API just counted: a Pokémon at the top, every milestone paid at once. */
  const { save: MASTERED } = settleMastery({ ...EMPTY_SAVE, mastery: { runs: { charmander: MASTERY_TOP }, paid: {} } })
  const PRIZES = {
    wallet: MASTERY_MILESTONES.reduce((sum, m) => sum + (m.prize.kind === 'coins' ? m.prize.amount : 0), 0),
    lures: MASTERY_MILESTONES.reduce((sum, m) => sum + (m.prize.kind === 'bag' && m.prize.item === 'lure' ? m.prize.count : 0), 0),
  }
  const openBoth = (save: Save, gifts: readonly (typeof NEW_YEAR_GIFT | typeof MASTERY_GIFT)[]) =>
    gifts.reduce<Save>((s, gift) => {
      const out = applyGift(s, gift)
      if (out.status !== 'applied') throw new Error(out.status)
      return out.save
    }, save)

  it('both wait in the box, and open in either order to the same save but the order of their ids', () => {
    expect(gameGifts(MASTERED, LAST, LAST).map((g) => g.id)).toEqual([MASTERY_GIFT.id, NEW_YEAR_GIFT.id])
    const one = openBoth(MASTERED, [NEW_YEAR_GIFT, MASTERY_GIFT])
    const other = openBoth(MASTERED, [MASTERY_GIFT, NEW_YEAR_GIFT])
    expect({ ...one, gifts: [...one.gifts].sort() }).toEqual({ ...other, gifts: [...other.gifts].sort() })
    expect(holds(one)).toEqual({ ...ONCE, wallet: COINS + PRIZES.wallet, lures: LURES + PRIZES.lures })
    expect(gameGifts(one, LAST, LAST)).toEqual([])
  })

  it('a full incubator holds the present, never the title', () => {
    const full: Save = { ...MASTERED, eggs: FULL.eggs, eggQueue: FULL.eggQueue }
    expect(giftToOpen(full, gameGifts(full, LAST, LAST))).toEqual({ gift: MASTERY_GIFT, blocked: false })
  })

  it('the API keeps both as pushed, and a merge with a device behind pays neither twice', () => {
    const both = openBoth(MASTERED, [NEW_YEAR_GIFT, MASTERY_GIFT])
    expect(apiPush(null, both, null)).toEqual(both)
    for (const behind of [EMPTY_SAVE, MASTERED, opened(EMPTY_SAVE)]) {
      const merged = settleMastery(apiPush(both, behind, 2)).save
      expect(holds(merged)).toEqual(holds(both))
      expect(merged.titles).toEqual(both.titles)
      expect(merged.mastery).toEqual(both.mastery)
      expect(gameGifts(merged, LAST, LAST)).toEqual([])
    }
  })
})

describe('a bundle', () => {
  it('waits until every egg in it fits', () => {
    const two = { id: 'g', content: { kind: 'bundle', items: [{ kind: 'coins', amount: 10 }, { kind: 'egg', tier: 'rare' }, { kind: 'egg', tier: 'rare' }] }, reason: null } as const
    const one: Save = { ...FULL, eggQueue: FULL.eggQueue.slice(1) }
    expect(applyGift(one, two)).toEqual({ status: 'wait' })
    const out = applyGift({ ...one, eggQueue: one.eggQueue.slice(1) }, two)
    expect(out.status === 'applied' && out.save.wallet).toBe(10)
  })

  it('with no egg, never waits for the incubator', () => {
    expect(applyGift(FULL, { id: 'g', content: { kind: 'bundle', items: [{ kind: 'coins', amount: 10 }] }, reason: null }).status).toBe('applied')
  })

  it('with anything this build cannot land, or nothing at all, is not read as a part of itself', () => {
    const coins = { kind: 'coins', amount: 10 }
    expect(parseGiftContent({ kind: 'bundle', items: [coins] })).toEqual({ kind: 'bundle', items: [coins] })
    for (const items of [[], [coins, { kind: 'title', title: 'supporter' }], [coins, { kind: 'bundle', items: [coins] }], [coins, null], 'coins', undefined]) expect(parseGiftContent({ kind: 'bundle', items })).toBeNull()
  })
})
