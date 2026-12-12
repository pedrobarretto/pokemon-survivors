import { describe, expect, it } from 'vitest'
import { HINT_DELAY, hintDue, markHintShown, noteFlash, type FlashHint } from './flashHint'

const fresh = (): FlashHint => ({ seen: false, flashedAt: null })

describe('the Flashes hint', () => {
  it('waits for a flash, then a calm moment at least HINT_DELAY later', () => {
    const s = fresh()
    expect(hintDue(s, 'normal', true, 100)).toBe(false)
    noteFlash(s, 'normal', 100)
    expect(hintDue(s, 'normal', true, 100 + HINT_DELAY / 2)).toBe(false)
    // In the middle of a boss (not calm) it keeps waiting.
    expect(hintDue(s, 'normal', false, 100 + HINT_DELAY)).toBe(false)
    expect(hintDue(s, 'normal', true, 100 + HINT_DELAY)).toBe(true)
  })

  it('later flashes never push the wait back', () => {
    const s = fresh()
    noteFlash(s, 'normal', 10)
    noteFlash(s, 'normal', 50)
    expect(s.flashedAt).toBe(10)
  })

  it('never shows to a player whose flashes are reduced', () => {
    const s = fresh()
    noteFlash(s, 'reduced', 10)
    expect(s.flashedAt).toBeNull()
    noteFlash(s, 'normal', 10)
    expect(hintDue(s, 'reduced', true, 20)).toBe(false)
  })

  it('shows once: marked, no flash brings it back, even when storage throws', () => {
    const s = fresh()
    noteFlash(s, 'normal', 0)
    const storage = globalThis.localStorage
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => {
        throw new Error('blocked')
      },
    })
    try {
      expect(() => markHintShown(s)).not.toThrow()
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage, writable: true })
    }
    noteFlash(s, 'normal', 30)
    expect(hintDue(s, 'normal', true, 60)).toBe(false)
  })
})
