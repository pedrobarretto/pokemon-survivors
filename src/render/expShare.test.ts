import { describe, expect, it } from 'vitest'
import type { Game, Pickup } from '../game/types'
import { shareToFind } from './expShare'

const base = { id: 1, x: 0, y: 0, vx: 0, vy: 0, attracted: false, age: 0 }
const share: Pickup = { ...base, kind: 'consumable', item: 'expShare' }
/** Only what `localPlayer` reads: the seat this screen plays. */
const as = (slot: number) => ({ players: [{ slot }] }) as unknown as Game

describe('shareToFind', () => {
  it('marks an Exp. Share on the ground, and only that', () => {
    expect(shareToFind(as(0), share)).toBe(true)
    expect(shareToFind(as(0), { ...base, kind: 'consumable', item: 'potion' })).toBe(false)
    expect(shareToFind(as(0), { ...base, kind: 'pokeball' })).toBe(false)
  })

  it('drops the mark once it is taken (pulled in)', () => {
    expect(shareToFind(as(0), { ...share, attracted: true })).toBe(false)
  })

  it('shows to every player who can take it in co-op', () => {
    expect(shareToFind(as(2), share)).toBe(true)
    expect(shareToFind(as(2), { ...share, owner: 2 })).toBe(true)
    expect(shareToFind(as(1), { ...share, owner: 2 })).toBe(false)
  })
})
