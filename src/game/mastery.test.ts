import { describe, expect, it } from 'vitest'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { BAG_ITEMS, INCUBATOR } from '../data/shop'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { applyGift, keepGiven } from './gifts'
import { MASTERY, MASTERY_GIFT, MASTERY_MILESTONES, masteryProgress, NO_MASTERY, parseMastery, raiseMastery, settleMastery, statuesOf, type MasterySave } from './mastery'
import { EMPTY_SAVE, parseSaveData, recordRun, type Save } from './meta'
import { answeredSave, applyPush, mergeSaves, type Push, type Stored } from './sync'
import { summary } from './tally.fixture'

const NOW = new Date('2026-12-29T15:00:00Z')

const DAY = '2026-12-29'

const run = (starter: PlayableId = 'gastly', time: number = MASTERY.minTime) => summary({ starter, time })

/** `n` runs played with a Pokémon, one after the other. */
const play = (save: Save, n: number, starter: PlayableId = 'gastly'): Save => Array.from({ length: n }).reduce<Save>((s) => recordRun(s, run(starter), null, NOW).save, save)

const withRuns = (runs: MasterySave['runs'], patch: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, mastery: { runs, paid: {} }, ...patch })

/** What the milestones hand over, counted (₽ apart: runs bring medals' too). */
const goods = (s: Save) => ({ lures: s.bag.lure.got, quick: s.incubator.quick.got })
const all = (s: Save) => ({ wallet: s.wallet, ...goods(s) })
const FULL = { wallet: 3_000, lures: 3, quick: 2 }

const push = (save: Save, base: number | null, build = 2): Push => ({ save, base, build })

describe('what counts', () => {
  it('counts a run from five minutes on, won or not', () => {
    expect(recordRun(EMPTY_SAVE, run('gastly', MASTERY.minTime - 1), null, NOW).save.mastery).toEqual(NO_MASTERY)
    expect(recordRun(EMPTY_SAVE, run(), null, NOW).mastery).toMatchObject({ id: 'gastly', runs: 1, counted: true, paid: [] })
    expect(recordRun(EMPTY_SAVE, summary({ starter: 'gastly', time: 900, victory: true }), null, NOW).save.mastery.runs).toEqual({ gastly: 1 })
  })

  it('counts a run once when it goes on into endless, or only grows long enough there', () => {
    const won = summary({ starter: 'gastly', time: 900, victory: true })
    const first = recordRun(EMPTY_SAVE, won, null, NOW).save
    const again = recordRun(first, { ...won, time: 1500 }, won, NOW)
    expect(again.save.mastery.runs).toEqual({ gastly: 1 })
    expect(again.mastery.counted).toBe(false)
    const short = run('gastly', 100)
    expect(recordRun(recordRun(EMPTY_SAVE, short, null, NOW).save, run('gastly', 400), short, NOW).save.mastery.runs).toEqual({ gastly: 1 })
  })

  it('keeps each Pokémon apart, a legend and a regional family as entries of their own', () => {
    const s = [run('vulpix'), run('vulpixAlola'), run('kyogre'), run('vulpix')].reduce<Save>((save, r) => recordRun(save, r, null, NOW).save, EMPTY_SAVE)
    expect(s.mastery.runs).toEqual({ vulpix: 2, vulpixAlola: 1, kyogre: 1 })
  })
})

describe('the milestones', () => {
  it('pay at 5, 10 and 20 runs, each once', () => {
    const seen = Array.from({ length: 60 }).reduce<{ save: Save; paid: [number, number][] }>(
      ({ save, paid }, _, i) => {
        const r = recordRun(save, run(), null, NOW)
        return { save: r.save, paid: [...paid, ...r.mastery.paid.map((p): [number, number] => [i + 1, p.milestone.at])] }
      },
      { save: EMPTY_SAVE, paid: [] },
    )
    expect(seen.paid).toEqual([5, 10, 20, 40, 50].map((at) => [at, at]))
    expect(goods(seen.save)).toEqual({ lures: 3, quick: 2 })
    expect(settleMastery(seen.save).save).toBe(seen.save)
  })

  it('pay everything reached at once, for each Pokémon', () => {
    const { save, paid } = settleMastery(withRuns({ gastly: 50, squirtle: 12 }))
    expect(all(save)).toEqual({ wallet: 6_000, lures: 6, quick: 2 })
    expect(paid.map((p) => `${p.id}:${p.milestone.at}`)).toEqual(['gastly:5', 'gastly:10', 'gastly:20', 'gastly:40', 'gastly:50', 'squirtle:5', 'squirtle:10'])
    expect(save.mastery.paid).toEqual({ gastly: 50, squirtle: 10 })
  })

  it('tell where a Pokémon stands and what comes next', () => {
    expect(masteryProgress(NO_MASTERY, 'gastly')).toMatchObject({ runs: 0, level: 0, next: { at: 5 } })
    expect(masteryProgress({ runs: { gastly: 20 }, paid: {} }, 'gastly')).toMatchObject({ runs: 20, level: 3, next: { at: 40 } })
    expect(masteryProgress({ runs: { gastly: 51 }, paid: {} }, 'gastly')).toMatchObject({ level: 5, next: null })
  })

  it('bring a statue of each finish from the count alone', () => {
    expect(statuesOf({ runs: { gastly: 40, squirtle: 50, pichu: 39 }, paid: {} })).toEqual([
      { id: 'gastly', finish: 'stone' },
      { id: 'squirtle', finish: 'stone' },
      { id: 'squirtle', finish: 'gold' },
    ])
  })

  it('stay a small share of what the runs themselves bring', () => {
    const worth = MASTERY_MILESTONES.reduce((sum, { prize }) => sum + (prize.kind === 'coins' ? prize.amount : prize.kind === 'bag' ? prize.count * BAG_ITEMS[prize.item].price : prize.kind === 'quick' ? prize.count * INCUBATOR.quick.price : 0), 0)
    // Spread over the 50 runs of a full mastery: a few hundred ₽ each, for one Pokémon as for every one there is.
    expect(worth / 50).toBeLessThanOrEqual(450)
  })
})

describe('the title', () => {
  it('comes once, with the first Pokémon at the top, and the API vouches for it only then', () => {
    expect(gameGifts(withRuns({ gastly: 49 }), DAY, DAY).map((g) => g.id)).not.toContain(MASTERY_GIFT.id)
    const top = withRuns({ gastly: 50 })
    expect(gameGifts(top, DAY, DAY).map((g) => g.id)).toContain(MASTERY_GIFT.id)
    expect(isGameGift(MASTERY_GIFT.id)).toBe(true)
    const opened = applyGift(top, MASTERY_GIFT)
    if (opened.status !== 'applied') throw new Error(opened.status)
    expect(opened.save.titles).toContain('truePartner')
    expect(gameGifts({ ...opened.save, mastery: { runs: { gastly: 50, squirtle: 50 }, paid: {} } }, DAY, DAY).map((g) => g.id)).not.toContain(MASTERY_GIFT.id)
    expect(keepGiven(opened.save, gameGiftsApplied(opened.save)).titles).toContain('truePartner')
    const edited: Save = { ...EMPTY_SAVE, titles: ['truePartner'], gifts: [MASTERY_GIFT.id] }
    expect(keepGiven(edited, gameGiftsApplied(edited)).titles).not.toContain('truePartner')
  })
})

describe('parseMastery', () => {
  it('starts an older save at zero, never from a made-up count', () => {
    const { mastery: _, ...old } = { ...EMPTY_SAVE, achievements: { ...EMPTY_SAVE.achievements, lifetime: { ...EMPTY_SAVE.achievements.lifetime, runs: 300 } } }
    expect(parseSaveData(JSON.parse(JSON.stringify(old))).mastery).toEqual(NO_MASTERY)
  })

  it('drops what is no Pokémon or no count', () => {
    expect(parseMastery({ runs: { gastly: 7, nobody: 9, squirtle: -2, pichu: 'x', __proto__: 3 }, paid: { gastly: 5 } })).toEqual({ runs: { gastly: 7 }, paid: { gastly: 5 } })
    expect(parseMastery(null)).toEqual(NO_MASTERY)
  })

  it('round-trips through the stored save', () => {
    const save = settleMastery(withRuns({ gastly: 50 })).save
    expect(parseSaveData(JSON.parse(JSON.stringify(save))).mastery).toEqual(save.mastery)
  })
})

describe('the runs from before', () => {
  it('raise a count to the history, never lower it nor add to it', () => {
    const m: MasterySave = { runs: { gastly: 12, squirtle: 3 }, paid: { gastly: 10 } }
    expect(raiseMastery(m, { gastly: 9, squirtle: 21, nobody: 40 })).toEqual({ runs: { gastly: 12, squirtle: 21 }, paid: { gastly: 10 } })
    expect(raiseMastery(m, { gastly: 12 })).toBe(m)
  })

  it('are paid once, however many times the history comes back', () => {
    const history = { gastly: 50 }
    const once = settleMastery({ ...EMPTY_SAVE, mastery: raiseMastery(EMPTY_SAVE.mastery, history) }).save
    const twice = settleMastery({ ...once, mastery: raiseMastery(once.mastery, history) })
    expect(all(once)).toEqual(FULL)
    expect(twice.paid).toEqual([])
    expect(twice.save).toEqual(once)
  })
})

describe('one delivery per account', () => {
  const owed: Stored = { save: withRuns({ gastly: 50 }), revision: 4, build: 2 }
  const paid = settleMastery(owed.save).save

  it('two devices that pay the same milestones apart end up with them once', () => {
    const first = applyPush(owed, push(paid, 4))
    const second = applyPush(first, push(settleMastery(owed.save).save, 4))
    expect(all(first.save)).toEqual(FULL)
    expect(all(second.save)).toEqual(FULL)
    expect(settleMastery(second.save).paid).toEqual([])
  })

  it('two devices that reach a milestone offline, with runs of their own, keep one count and one prize', () => {
    const at4 = play(EMPTY_SAVE, 4)
    const merged = mergeSaves(play(at4, 1), play(at4, 2))
    expect(merged.mastery).toEqual({ runs: { gastly: 6 }, paid: { gastly: 5 } })
    expect(settleMastery(merged).paid).toEqual([])
  })

  it('a push sent again, or from a tab left open since before, pays nothing more', () => {
    const first = applyPush(owed, push(paid, 4))
    const resent = applyPush(first, push(paid, 4))
    expect(all(resent.save)).toEqual(FULL)
    const stale = applyPush(resent, push(EMPTY_SAVE, 1))
    expect(all(stale.save)).toEqual(FULL)
    expect(stale.save.mastery).toEqual(paid.mastery)
    expect(settleMastery(stale.save).paid).toEqual([])
  })

  it('a game too old to know the mastery never wipes it, even on the current revision', () => {
    const old = applyPush({ save: paid, revision: 5, build: 2 }, push({ ...paid, mastery: NO_MASTERY }, 5, 1))
    expect(old.save.mastery).toEqual(paid.mastery)
    expect(settleMastery(old.save).paid).toEqual([])
  })

  it('an API too old to store it leaves the counts sent in place', () => {
    const { mastery: _, ...raw } = paid
    expect(answeredSave(raw, parseSaveData(raw), paid).mastery).toEqual(paid.mastery)
    expect(answeredSave({ ...paid }, paid, EMPTY_SAVE).mastery).toEqual(paid.mastery)
  })

  it('a guest that signs in keeps the larger count of each Pokémon and is paid only what neither side had', () => {
    const guest = settleMastery(withRuns({ gastly: 11, pichu: 5 })).save
    const joined = settleMastery(mergeSaves(paid, guest))
    expect(joined.save.mastery.runs).toEqual({ gastly: 50, pichu: 5 })
    expect(joined.paid).toEqual([])
    expect(goods(joined.save)).toEqual({ lures: 3, quick: 2 })
  })
})

it('every playable Pokémon can be mastered', () => {
  for (const id of Object.keys(PLAYABLE)) expect(parseMastery({ runs: { [id]: 50 } }).runs).toEqual({ [id]: 50 })
})
