import { describe, expect, it } from 'vitest'
import { CHRISTMAS } from '../data/christmas'
import { GOAL_PRIZES, GOAL_STAGES, SACK, STALL_FURNITURE, XMAS_ECONOMY } from '../data/christmasEconomy'
import { isFurnitureId } from '../data/furniture'
import { HATCHLING_IDS, HATCHLINGS, isExclusiveFamily } from '../data/hatchlings'
import { STALLS } from '../data/visitors'
import { createRng } from '../engine/rng'
import { bagCount } from './bag'
import { finalPrizeOut, goalGiftId, goalGifts, goalGiftsVouched, parsePresentGoal, presentStanding, stagePays } from './christmasGoal'
import { drawXmasMissions, missionStretch, recordXmasMissions, xmasMissionStatus } from './christmasMissions'
import { nextRung, sackFill, sackGiftId, sackGifts } from './christmasSack'
import { mergeChristmas, NO_CHRISTMAS, parseChristmas, presentsLeft, type ChristmasSave } from './christmasSave'
import { buyStocking, giftTaken, stockingBlock, stockingItem, takeChristmasGift } from './christmasShop'
import { candyGoalAt, countedFor, goalStanding } from './communityGoal'
import { addDays } from './day'
import { EGGS, hatchEgg, hatchOdds, hatchPool } from './eggs'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { applyGift, keepGiven } from './gifts'
import { quickCount } from './incubator'
import { EMPTY_SAVE, recordRun, type Save } from './meta'
import { shinyChoices } from './shinyPicks'
import { buyFromStall, stallBlock, stallGoods, stallOn, stallStockLeft } from './stalls'
import { summary } from './tally.fixture'

const { stages, cap, finalFrom } = XMAS_ECONOMY.goal
const LAST = stages[stages.length - 1]!
const OPEN = '2026-12-14'
const BEFORE_FINAL = addDays(finalFrom, -1)

const withPresents = (presents: number, patch: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, christmas: { ...NO_CHRISTMAS, presents }, ...patch })

describe('a community goal’s standing', () => {
  it('counts the stages reached and how far along the next one is', () => {
    const rules = { stages: [100, 300], cap: 10 }
    expect(goalStanding(rules, 0)).toEqual({ count: 0, stage: 0, next: 100, fill: 0, reached: false })
    expect(goalStanding(rules, 200)).toEqual({ count: 200, stage: 1, next: 300, fill: 0.5, reached: false })
    expect(goalStanding(rules, 300)).toEqual({ count: 300, stage: 2, next: null, fill: 1, reached: true })
    expect(countedFor(rules, 25.7)).toBe(10)
    expect(countedFor(rules, -4)).toBe(0)
  })

  it('leaves the Noite das Bruxas’ goal as it was', () => {
    expect(candyGoalAt(14_999_999)).toEqual({ candies: 14_999_999, goal: 15_000_000, reached: false })
    expect(candyGoalAt(15_000_000).reached).toBe(true)
  })
})

describe('Natal’s Meta da comunidade', () => {
  it('has five ascending stages, a prize each, and a sack whose rungs climb', () => {
    expect(GOAL_STAGES).toBe(5)
    expect(GOAL_PRIZES).toHaveLength(GOAL_STAGES)
    expect([...stages].sort((a, b) => a - b)).toEqual([...stages])
    expect(SACK.map((r) => r.presents)).toEqual([...SACK.map((r) => r.presents)].sort((a, b) => a - b))
    // The stage before the last brings the shiny Delibird; the sack's last two rungs, Delibird and the shiny of choice.
    expect(GOAL_PRIZES[3]).toEqual({ kind: 'shinyHatch', family: 'delibird' })
    expect(SACK.at(-2)?.gifts).toEqual([{ kind: 'family', family: 'delibird' }])
    expect(SACK.at(-1)?.gifts).toEqual([{ kind: 'shinyPick' }])
    expect(presentStanding(stages[1]!).stage).toBe(2)
  })

  it('never pays the last stage before its day, whatever the count', () => {
    expect(finalFrom).toBe('2026-12-25')
    expect(stagePays(GOAL_STAGES - 1, LAST * 2, BEFORE_FINAL)).toBe(false)
    expect(stagePays(GOAL_STAGES - 1, LAST, finalFrom)).toBe(true)
    expect(stagePays(GOAL_STAGES - 1, LAST - 1, finalFrom)).toBe(false)
    expect(stagePays(3, stages[3]!, CHRISTMAS.from)).toBe(true)
    expect(finalPrizeOut(CHRISTMAS.grace)).toBe(true)
  })

  it('reads only the count and the days of the API’s answer', () => {
    expect(parsePresentGoal({ presents: 7_200_000.9, day: OPEN, reached: [CHRISTMAS.from, 'soon', 5], stages: [1, 2] })).toEqual({ presents: 7_200_000, day: OPEN, reached: [CHRISTMAS.from, null, null, null, null] })
    expect(parsePresentGoal({ presents: 'many', day: OPEN })).toBeNull()
    expect(parsePresentGoal({ presents: 5, day: 'today' })).toBeNull()
  })

  it('turns each stage reached into one gift, by the API’s day, until the grace ends', () => {
    const save = withPresents(0)
    expect(goalGifts(save, null)).toEqual([])
    expect(goalGifts(save, { presents: stages[0]! - 1, day: OPEN })).toEqual([])
    const two = goalGifts(save, { presents: stages[1]!, day: OPEN })
    expect(two.map((g) => g.id)).toEqual([goalGiftId(0), goalGiftId(1)])
    expect(two[1]).toEqual({ id: goalGiftId(1), content: { kind: 'style', style: { slot: 'frame', id: 'christmas' } }, reason: { kind: 'christmasGoal', stage: 2 } })
    expect(two.every((g) => isGameGift(g.id))).toBe(true)
    // Applied once: it's gone from the box, on any device (the id rides the save).
    const opened = applyGift(save, two[1]!)
    expect(opened.status).toBe('applied')
    if (opened.status !== 'applied') return
    expect(goalGifts(opened.save, { presents: stages[1]!, day: OPEN }).map((g) => g.id)).toEqual([goalGiftId(0)])
    expect(applyGift(opened.save, two[1]!).status).toBe('claimed')
    // The whole tree before the 25th: four gifts; from the 25th, five; after the grace, none left to open.
    expect(goalGifts(save, { presents: LAST, day: BEFORE_FINAL })).toHaveLength(GOAL_STAGES - 1)
    expect(goalGifts(save, { presents: LAST, day: finalFrom })).toHaveLength(GOAL_STAGES)
    expect(goalGifts(save, { presents: LAST, day: CHRISTMAS.grace })).toHaveLength(GOAL_STAGES)
    expect(goalGifts(save, { presents: LAST, day: addDays(CHRISTMAS.grace, 1) })).toEqual([])
    expect(goalGifts(save, { presents: LAST, day: addDays(CHRISTMAS.from, -1) })).toEqual([])
  })

  it('knows a gift by its stage, never by its count: whoever opened the first two only gets the later ones', () => {
    const opened = withPresents(0, { gifts: [goalGiftId(0), goalGiftId(1)] })
    const ids = (presents: number, day: string) => goalGifts(opened, { presents, day }).map((g) => g.id)
    expect(presentStanding(stages[2]! - 1).stage).toBe(2)
    expect(ids(stages[2]! - 1, OPEN)).toEqual([])
    expect(ids(stages[2]!, OPEN)).toEqual([goalGiftId(2)])
    expect(ids(stages[3]!, OPEN)).toEqual([goalGiftId(2), goalGiftId(3)])
    // Past the last stage before its day, its gift still waits.
    expect(ids(LAST + 1, BEFORE_FINAL)).toEqual([goalGiftId(2), goalGiftId(3)])
    expect(ids(LAST + 1, finalFrom)).toEqual([goalGiftId(2), goalGiftId(3), goalGiftId(4)])
  })

  it('is vouched for only as far as the API’s own sum and day go', () => {
    const edited = withPresents(0, { gifts: [goalGiftId(1), goalGiftId(4)], style: { ...EMPTY_SAVE.style, owned: { ...EMPTY_SAVE.style.owned, frame: [...EMPTY_SAVE.style.owned.frame, 'christmas'] } } })
    // No sum behind it: the frame goes, as any gift-only style a save gave itself.
    expect(keepGiven(edited, gameGiftsApplied(edited)).style.owned.frame).not.toContain('christmas')
    expect(keepGiven(edited, gameGiftsApplied(edited, undefined, { presents: stages[1]! - 1, day: OPEN })).style.owned.frame).not.toContain('christmas')
    const vouched = gameGiftsApplied(edited, undefined, { presents: stages[1]!, day: OPEN })
    expect(keepGiven(edited, vouched).style.owned.frame).toContain('christmas')
    // The last stage's is never vouched before its day, and stays vouched after the event.
    expect(goalGiftsVouched(edited, { presents: LAST, day: BEFORE_FINAL }).map((g) => g.id)).toEqual([goalGiftId(1)])
    expect(goalGiftsVouched(edited, { presents: LAST, day: '2027-03-01' }).map((g) => g.id)).toEqual([goalGiftId(1), goalGiftId(4)])
  })
})

describe('the Saco do Delibird', () => {
  it('pays each rung once, by the presents earned, spending or not', () => {
    expect(sackGifts(withPresents(49))).toEqual([])
    expect(sackGifts(withPresents(50)).map((g) => g.id)).toEqual([sackGiftId(0, 0)])
    // The 800 rung brings two gifts; spending everything takes none back.
    const spent: Save = { ...withPresents(800), christmas: { ...NO_CHRISTMAS, presents: 800, spent: 800 } }
    expect(sackGifts(spent).map((g) => g.id)).toEqual([sackGiftId(0, 0), sackGiftId(1, 0), sackGiftId(2, 0), sackGiftId(3, 0), sackGiftId(3, 1)])
    expect(gameGifts(spent, '2027-06-01', '2027-06-01').some((g) => g.id === sackGiftId(3, 1))).toBe(true)
    const opened = applyGift(spent, sackGifts(spent)[4]!)
    if (opened.status !== 'applied') throw new Error('the Max Revive should land')
    expect(bagCount(opened.save.bag, 'maxRevive')).toBe(1)
    expect(sackGifts(opened.save).map((g) => g.id)).not.toContain(sackGiftId(3, 1))
    expect(sackGifts(withPresents(10_000))).toHaveLength(SACK.reduce((n, r) => n + r.gifts.length, 0))
  })

  it('brings Delibird at its rung, and nowhere else', () => {
    const save = withPresents(1_500)
    const gift = sackGifts(save).find((g) => g.content.kind === 'family')!
    const opened = applyGift(save, gift)
    if (opened.status !== 'applied') throw new Error('Delibird should land')
    expect(opened.save.hatched.delibird).toEqual({ shiny: false })
    expect(HATCHLINGS.delibird.egg).toBe('found')
  })

  it('keeps the shiny ticket only with the presents that earn it', () => {
    const ticket = sackGiftId(SACK.length - 1, 0)
    const honest = applyGift(withPresents(10_000), sackGifts(withPresents(10_000)).find((g) => g.id === ticket)!)
    if (honest.status !== 'applied') throw new Error('the ticket should land')
    expect(keepGiven(honest.save, gameGiftsApplied(honest.save)).shinyPicks).toEqual([{ id: ticket, pick: null }])
    const edited: Save = { ...honest.save, christmas: { ...NO_CHRISTMAS, presents: 9_999 } }
    expect(keepGiven(edited, gameGiftsApplied(edited)).shinyPicks).toEqual([])
    // The ticket's rules are the supporters': no exclusive family, Natal's among them.
    const choices = shinyChoices(honest.save)
    for (const id of ['delibird', 'stantler', 'vanillite', 'eiscue', 'chingling'] as const) expect(choices).not.toContain(id)
  })

  it('fills toward the next rung', () => {
    expect(nextRung(0)?.presents).toBe(50)
    expect(sackFill(100)).toBe(0.5)
    expect(nextRung(10_000)).toBeNull()
    expect(sackFill(99_999)).toBe(1)
  })
})

describe('the save’s side of the economy', () => {
  const trade = (day: string, bought: Record<string, number>): ChristmasSave => ({ ...NO_CHRISTMAS, trade: { day, bought } })

  it('parses the day’s counters and the missions’ boards, dropping what isn’t well formed', () => {
    const parsed = parseChristmas({ presents: 10, trade: { day: OPEN, bought: { lurePresents: 2.9, 'bad key': 3, none: 0 } }, missions: { daily: { key: OPEN, progress: { 'presents:120': 40, x: -1 } }, weekly: 'no' } })
    expect(parsed.trade).toEqual({ day: OPEN, bought: { lurePresents: 2 } })
    expect(parsed.missions).toEqual({ daily: { key: OPEN, progress: { 'presents:120': 40 } }, weekly: { key: '', progress: {} } })
    expect(parseChristmas({ trade: { day: 'yesterday', bought: { a: 1 } } }).trade).toEqual(NO_CHRISTMAS.trade)
  })

  it('merges the day’s counters by the later day, and the same day at the larger counts', () => {
    expect(mergeChristmas(trade(OPEN, { a: 2 }), trade(addDays(OPEN, 1), { a: 1 })).trade).toEqual({ day: addDays(OPEN, 1), bought: { a: 1 } })
    expect(mergeChristmas(trade(OPEN, { a: 2, b: 1 }), trade(OPEN, { a: 1, c: 1 })).trade).toEqual({ day: OPEN, bought: { a: 2, b: 1, c: 1 } })
    const a: ChristmasSave = { ...NO_CHRISTMAS, missions: { daily: { key: OPEN, progress: { m: 3 } }, weekly: { key: CHRISTMAS.from, progress: { w: 9 } } } }
    const b: ChristmasSave = { ...NO_CHRISTMAS, missions: { daily: { key: OPEN, progress: { m: 5, n: 1 } }, weekly: { key: CHRISTMAS.phases.secondWeek, progress: {} } } }
    expect(mergeChristmas(a, b).missions).toEqual({ daily: { key: OPEN, progress: { m: 5, n: 1 } }, weekly: { key: CHRISTMAS.phases.secondWeek, progress: {} } })
  })
})

describe('Delibird’s stall', () => {
  const goods = STALLS.christmas.goods
  const rich = (patch: Partial<Save> = {}): Save => ({ ...withPresents(2_000), wallet: 50_000, ...patch })

  it('stands from the opening through the grace and sells the Ovo de Natal for ₽ or presents', () => {
    expect(stallOn(addDays(CHRISTMAS.from, -1))).toBeNull()
    expect(stallOn(CHRISTMAS.from)).toBe('christmas')
    expect(stallOn(CHRISTMAS.grace)).toBe('christmas')
    expect(stallBlock(rich(), 'christmasEgg', addDays(CHRISTMAS.grace, 1))).toBe('closed')
    expect(stallGoods('christmas').slice(0, 2)).toEqual(['christmasEgg', 'christmasEggPresents'])
    const coins = buyFromStall(rich(), 'christmasEgg', OPEN)!
    expect([coins.wallet, coins.spent, coins.eggs.map((e) => e.tier)]).toEqual([50_000 - goods.christmasEgg.price, goods.christmasEgg.price, ['christmas']])
    const presents = buyFromStall(coins, 'christmasEggPresents', OPEN)!
    // Presents are spent, never un-earned: the sack and the goal keep counting them all.
    expect([presents.christmas.presents, presentsLeft(presents.christmas), presents.eggs.length]).toEqual([2_000, 2_000 - goods.christmasEggPresents.price, 2])
  })

  it('sells eggs while the incubator has room and refuses a save that can’t pay', () => {
    let save = rich({ christmas: { ...NO_CHRISTMAS, presents: 100_000 } })
    let bought = 0
    for (let next = buyFromStall(save, 'christmasEggPresents', OPEN); next; next = buyFromStall(save, 'christmasEggPresents', OPEN)) (save = next), bought++
    expect(bought).toBe(EGGS.slots + EGGS.queue)
    expect(stallBlock(save, 'christmasEggPresents', OPEN)).toBe('full')
    expect(stallBlock(withPresents(goods.christmasEggPresents.price - 1), 'christmasEggPresents', OPEN)).toBe('poor')
  })

  it('always has something to spend on: Quick Incubators with no stock, with the incubator full too', () => {
    let save = rich({ christmas: { ...NO_CHRISTMAS, presents: 100_000 } })
    for (let next = buyFromStall(save, 'christmasEggPresents', OPEN); next; next = buyFromStall(save, 'christmasEggPresents', OPEN)) save = next
    const left = presentsLeft(save.christmas)
    for (let i = 0; i < 12; i++) save = buyFromStall(save, 'quickPresents', OPEN)!
    expect(quickCount(save.incubator)).toBe(12)
    expect(presentsLeft(save.christmas)).toBe(left - 12 * goods.quickPresents.price)
    expect(stallStockLeft(save, 'quickPresents', OPEN)).toBeNull()
  })

  it('sells its Bag items a few a Brasília day', () => {
    let save = rich()
    for (let i = 0; i < goods.lurePresents.stock; i++) save = buyFromStall(save, 'lurePresents', OPEN)!
    expect(bagCount(save.bag, 'lure')).toBe(goods.lurePresents.stock)
    expect(stallBlock(save, 'lurePresents', OPEN)).toBe('soldOut')
    expect(buyFromStall(save, 'lurePresents', OPEN)).toBeNull()
    // Another item's stock is its own, and tomorrow's starts over.
    expect(stallBlock(save, 'rareCandyPresents', OPEN)).toBeNull()
    expect(stallStockLeft(save, 'lurePresents', addDays(OPEN, 1))).toBe(goods.lurePresents.stock)
  })

  it('lists only furniture the game has on its furniture shelf', () => {
    for (const piece of STALL_FURNITURE) {
      expect(isFurnitureId(piece.id)).toBe(true)
      expect(piece.presents).toBeGreaterThan(0)
    }
  })
})

describe('the Ovo de Natal', () => {
  it('hatches Stantler, Vanillite, Eiscue and Chingling, which nothing else brings', () => {
    const families = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'christmas')
    expect([...families].sort()).toEqual(['chingling', 'eiscue', 'stantler', 'vanillite'])
    expect(hatchOdds('christmas', {}).map(([, share]) => share)).toEqual([0.25, 0.25, 0.25, 0.25])
    expect(hatchPool('christmas', {}).map(([id]) => id).sort()).toEqual([...families].sort())
    for (const id of [...families, 'delibird'] as const) expect(isExclusiveFamily(id)).toBe(true)
    // The Safári de Natal's three aren't the egg's.
    for (const id of ['cubchoo', 'cetoddle', 'bergmite'] as const) expect(HATCHLINGS[id].egg).toBe('found')
  })

  it('is sure to bring a new family after a drought, like any egg', () => {
    const owned = { stantler: { shiny: false }, vanillite: { shiny: false }, eiscue: { shiny: false } }
    expect(hatchPool('christmas', owned, { christmas: EGGS.pity }).map(([id]) => id)).toEqual(['chingling'])
    const save: Save = { ...EMPTY_SAVE, hatched: owned, eggPity: { christmas: EGGS.pity }, eggs: [{ tier: 'christmas', steps: 3000 }] }
    expect(hatchEgg(save, 0, createRng(7))?.hatch).toMatchObject({ id: 'chingling', guaranteed: true })
  })
})

describe('the Kecleon Shop’s Christmas cards', () => {
  it('gives Kecleon’s present once a Brasília day, on the event’s days only', () => {
    const save = withPresents(5)
    expect(takeChristmasGift(save, addDays(CHRISTMAS.from, -1))).toBeNull()
    expect(takeChristmasGift(save, addDays(CHRISTMAS.to, 1))).toBeNull()
    const taken = takeChristmasGift(save, OPEN)!
    expect(taken.christmas.presents).toBe(5 + XMAS_ECONOMY.vitrine.gift)
    expect(giftTaken(taken, OPEN)).toBe(true)
    expect(takeChristmasGift(taken, OPEN)).toBeNull()
    expect(takeChristmasGift(taken, addDays(OPEN, 1))?.christmas.presents).toBe(5 + 2 * XMAS_ECONOMY.vitrine.gift)
  })

  it('sells the Meia de Natal once a day: presents and the day’s Bag item for ₽', () => {
    const { price, presents } = XMAS_ECONOMY.vitrine.stocking
    const save: Save = { ...withPresents(0), wallet: price }
    expect(stockingBlock({ ...save, wallet: price - 1 }, OPEN)).toBe('poor')
    const bought = buyStocking(save, OPEN)!
    expect([bought.wallet, bought.spent, bought.christmas.presents, bagCount(bought.bag, stockingItem(OPEN))]).toEqual([0, price, presents, 1])
    expect(stockingBlock({ ...bought, wallet: price }, OPEN)).toBe('soldOut')
    expect(stockingBlock(save, addDays(CHRISTMAS.to, 1))).toBe('closed')
    expect(stockingItem(OPEN)).toBe(stockingItem(OPEN))
  })
})

describe('Natal’s missions', () => {
  /** Noon in Brasília on `day`. */
  const noon = (day: string) => new Date(`${day}T15:00:00Z`)

  it('draws a couple a day and one per stretch of the event, and none outside it', () => {
    const { daily, weekly } = XMAS_ECONOMY.missions.slots
    for (const day of [CHRISTMAS.from, OPEN, CHRISTMAS.to]) {
      expect(drawXmasMissions('daily', day)).toHaveLength(daily)
      expect(drawXmasMissions('weekly', day)).toHaveLength(weekly)
      expect(drawXmasMissions('daily', day)).toEqual(drawXmasMissions('daily', day))
    }
    for (const day of [addDays(CHRISTMAS.from, -1), addDays(CHRISTMAS.to, 1), CHRISTMAS.grace]) {
      expect(drawXmasMissions('daily', day)).toEqual([])
      expect(drawXmasMissions('weekly', day)).toEqual([])
      expect(xmasMissionStatus(NO_CHRISTMAS, day)).toEqual([])
    }
    // Two stretches: up to the second week, and from it on.
    expect(missionStretch(addDays(CHRISTMAS.phases.secondWeek, -1))).toBe(CHRISTMAS.from)
    expect(missionStretch(CHRISTMAS.phases.secondWeek)).toBe(CHRISTMAS.phases.secondWeek)
    expect(drawXmasMissions('weekly', CHRISTMAS.from)).toEqual(drawXmasMissions('weekly', addDays(CHRISTMAS.phases.secondWeek, -1)))
  })

  /** The first event day whose dailies ask for presents collected. */
  const presentsDay = () => {
    for (let day: string = CHRISTMAS.from; day <= CHRISTMAS.to; day = addDays(day, 1)) {
      const mission = drawXmasMissions('daily', day).find((m) => m.goal.kind === 'presents')
      if (mission) return { day, mission }
    }
    throw new Error('no presents mission in the event')
  }

  it('pays a completed mission in presents, once, into what the save earned', () => {
    const { day, mission } = presentsDay()
    const half = recordXmasMissions(NO_CHRISTMAS, summary({ presents: mission.target - 1 }), null, day)
    expect([half.completed, half.presents]).toEqual([[], 0])
    // The same run goes on: only the difference counts.
    const done = recordXmasMissions(half.christmas, summary({ presents: mission.target + 30 }), summary({ presents: mission.target - 1 }), day)
    expect(done.completed.map((m) => m.id)).toContain(mission.id)
    expect(done.christmas.presents).toBe(done.presents)
    expect(done.presents).toBeGreaterThanOrEqual(mission.reward)
    const again = recordXmasMissions(done.christmas, summary({ presents: 9_999 }), null, day)
    expect(again.completed.map((m) => m.id)).not.toContain(mission.id)
    expect(xmasMissionStatus(done.christmas, day).find((m) => m.id === mission.id)?.done).toBe(true)
    // Tomorrow's board starts over.
    expect(xmasMissionStatus(done.christmas, addDays(day, 1)).every((m) => m.period === 'weekly' || m.progress === 0)).toBe(true)
  })

  it('rides the run’s recording on the event’s days and leaves any other day’s save alone', () => {
    const { day, mission } = presentsDay()
    const run = summary({ presents: mission.target })
    const recorded = recordRun(EMPTY_SAVE, run, null, noon(day))
    expect(recorded.xmas.completed.map((m) => m.id)).toContain(mission.id)
    expect(recorded.save.christmas.presents).toBe(recorded.xmas.presents)
    const off = recordRun(EMPTY_SAVE, run, null, noon('2027-02-10'))
    expect(off.xmas).toEqual({ completed: [], presents: 0 })
    expect(off.save.christmas).toBe(EMPTY_SAVE.christmas)
  })
})

describe('the numbers the PR proposes', () => {
  it('keeps the cap above the sack’s last rung and the Delibird within a casual’s reach', () => {
    expect(cap).toBeGreaterThan(SACK.at(-1)!.presents)
    // Delibird: within what the event's missions alone pay a player who shows up every day.
    const days = 17
    const dailies = days * 2 * 40
    expect(SACK.at(-2)!.presents).toBeLessThanOrEqual(dailies + 2 * 300)
  })
})
