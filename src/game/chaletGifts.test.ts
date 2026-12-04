import { describe, expect, it } from 'vitest'
import { CHALET_BOXES, CHALET_BOX_IDS, CHALET_PRIZES, GOLDEN_BOX, type ChaletPrize } from '../data/chaletGifts'
import { CHRISTMAS } from '../data/christmas'
import { FURNITURE, isFurnitureId } from '../data/furniture'
import { plushPiece } from '../data/plushes'
import { chaletOpen, chaletStatus, chaletWaits, goldenOpen, openBlock, openedDeed, parseChaletState, type ChaletOpened } from './chaletGifts'
import { addDays } from './day'
import { parseGiftContent } from './gifts'

const on = (box: ChaletOpened['box'], day: string): ChaletOpened => ({ box, day })

describe("the chalet's days", () => {
  it('is open from the opening day through the grace, and never around them', () => {
    expect(chaletOpen(addDays(CHRISTMAS.from, -1))).toBe(false)
    expect(chaletOpen(CHRISTMAS.from)).toBe(true)
    expect(chaletOpen(CHRISTMAS.to)).toBe(true)
    expect(chaletOpen(CHRISTMAS.grace)).toBe(true)
    expect(chaletOpen(addDays(CHRISTMAS.grace, 1))).toBe(false)
  })

  it('unlocks the golden present on Christmas Day, through the grace', () => {
    expect(goldenOpen('2026-12-24')).toBe(false)
    expect(goldenOpen('2026-12-25')).toBe(true)
    expect(goldenOpen(CHRISTMAS.grace)).toBe(true)
    expect(goldenOpen(addDays(CHRISTMAS.grace, 1))).toBe(false)
  })

  it('has more days than boxes, so missing a few still opens them all', () => {
    expect(chaletStatus([], CHRISTMAS.from).days).toBeGreaterThan(CHALET_BOXES.length)
  })
})

describe('opening a box', () => {
  it('takes one wrapped box a day, whichever', () => {
    const day = '2026-12-14'
    expect(openBlock('b07', [], day)).toBeNull()
    expect(openBlock('b03', [on('b07', day)], day)).toBe('today')
    expect(openBlock('b03', [on('b07', day)], addDays(day, 1))).toBeNull()
  })

  it('never opens the same box twice, nor anything outside the days', () => {
    expect(openBlock('b07', [on('b07', '2026-12-13')], '2026-12-14')).toBe('opened')
    expect(openBlock('b01', [], addDays(CHRISTMAS.from, -1))).toBe('closed')
    expect(openBlock('b01', [], addDays(CHRISTMAS.grace, 1))).toBe('closed')
    expect(openBlock(GOLDEN_BOX, [], addDays(CHRISTMAS.grace, 1))).toBe('closed')
  })

  it('keeps the golden one locked until its day, and free of the daily turn', () => {
    expect(openBlock(GOLDEN_BOX, [], '2026-12-24')).toBe('locked')
    // On the 25th, with the day's box already opened: the golden one still opens, and so would a box after it.
    expect(openBlock(GOLDEN_BOX, [on('b01', '2026-12-25')], '2026-12-25')).toBeNull()
    expect(openBlock('b02', [on(GOLDEN_BOX, '2026-12-25')], '2026-12-25')).toBeNull()
    expect(openBlock(GOLDEN_BOX, [on(GOLDEN_BOX, '2026-12-25')], '2026-12-26')).toBe('opened')
  })

  it('keeps opening the boxes left over, one a day, through the grace', () => {
    const late = addDays(CHRISTMAS.to, 2)
    expect(openBlock('b09', [on('b01', CHRISTMAS.from)], late)).toBeNull()
    expect(openBlock('b10', [on('b09', late)], late)).toBe('today')
  })
})

describe("the chalet's standing", () => {
  it("says whether today's box waits, how many are left and where the golden one stands", () => {
    const day = '2026-12-20'
    expect(chaletStatus([], day)).toMatchObject({ open: true, today: true, left: 14, golden: 'locked' })
    expect(chaletStatus([on('b01', day)], day)).toMatchObject({ today: false, left: 13 })
    expect(chaletStatus([on('b01', day)], '2026-12-25')).toMatchObject({ today: true, golden: 'ready' })
    expect(chaletStatus([on(GOLDEN_BOX, '2026-12-25')], '2026-12-26').golden).toBe('opened')
  })

  it('has nothing waiting once every box is open, nor after the grace', () => {
    const all = CHALET_BOXES.map((box, i) => on(box, addDays(CHRISTMAS.from, i)))
    expect(chaletWaits(chaletStatus(all, '2026-12-27'))).toBe(true)
    expect(chaletWaits(chaletStatus([...all, on(GOLDEN_BOX, '2026-12-26')], '2026-12-27'))).toBe(false)
    expect(chaletWaits(chaletStatus([], addDays(CHRISTMAS.grace, 1)))).toBe(false)
  })
})

describe('what the API says', () => {
  it('parses a state, dropping unknown boxes and repeats', () => {
    const state = parseChaletState({ day: '2026-12-14', nextMs: 1000, opened: [{ box: 'b01', day: '2026-12-12' }, { box: 'b01', day: '2026-12-13' }, { box: 'b99', day: '2026-12-13' }, { box: 'golden', day: 'soon' }] })
    expect(state).toEqual({ day: '2026-12-14', nextMs: 1000, opened: [{ box: 'b01', day: '2026-12-12' }] })
    expect(parseChaletState({ day: 'today', opened: [] })).toBeNull()
    expect(parseChaletState(null)).toBeNull()
  })
})

describe('what the boxes hold', () => {
  it('is a prize the game can land for every box: a gift that parses, gems, or a piece of the catalog', () => {
    for (const box of CHALET_BOX_IDS) {
      const prize: ChaletPrize = CHALET_PRIZES[box].prize
      if (prize.kind === 'gems') expect(prize.amount, box).toBeGreaterThan(0)
      else if (prize.kind === 'furniture') expect(isFurnitureId(prize.id), box).toBe(true)
      else expect(parseGiftContent(JSON.parse(JSON.stringify(prize.content))), box).toEqual(prize.content)
    }
  })

  it("gives the Realm's pieces made for the chalet: the pile of presents nothing sells, and Delibird's plush", () => {
    expect(CHALET_PRIZES.b12.prize).toEqual({ kind: 'furniture', id: 'xmasGifts' })
    expect(FURNITURE.xmasGifts.price).toBeNull()
    expect(CHALET_PRIZES.b13.prize).toEqual({ kind: 'furniture', id: plushPiece('xmasDelibird') })
  })

  it("names the Realm's deed of an opened box", () => {
    expect(openedDeed('b05')).toBe('natal:gift')
    expect(openedDeed(GOLDEN_BOX)).toBe('natal:golden')
  })
})
