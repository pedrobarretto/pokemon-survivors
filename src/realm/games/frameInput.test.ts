import { describe, expect, it } from 'vitest'
import { frameInput, keyDown, keyUp, letGo, pointerDown, pointerLost, pointerUp, releaseKeys } from './frameInput'

describe('frameInput', () => {
  it('holds a key until its keyup, and presses it once', () => {
    const s = frameInput()
    keyDown(s, 'KeyD')
    keyDown(s, 'KeyD')
    expect(s.held.has('KeyD')).toBe(true)
    expect([...s.pressed]).toEqual(['KeyD'])
    keyUp(s, 'KeyD', 'd')
    expect(s.held.size).toBe(0)
  })

  it('lets go of a key whose keyup got lost when the page loses the keyboard (Alt+Tab, another tab)', () => {
    const s = frameInput()
    keyDown(s, 'KeyW')
    keyDown(s, 'ShiftLeft')
    letGo(s)
    expect(s.held.size).toBe(0)
  })

  it('lets go of every key with ⌘, whose keyups macOS swallows', () => {
    const s = frameInput()
    keyDown(s, 'KeyA')
    keyUp(s, 'MetaLeft', 'Meta')
    expect(s.held.size).toBe(0)
  })

  it('forgets held keys on a resize but keeps the fingers down', () => {
    const s = frameInput()
    keyDown(s, 'ArrowLeft')
    pointerDown(s, 1, true)
    releaseKeys(s)
    expect(s.held.size).toBe(0)
    expect(s.pointer.down).toBe(true)
  })

  it('drops the pointers on letGo without counting a release', () => {
    const s = frameInput()
    pointerDown(s, 1, true)
    letGo(s)
    expect(s.pointer.down).toBe(false)
    expect(s.pointer.released).toBe(false)
    expect(s.pressing.size).toBe(0)
  })

  it('a primary press drops a stale one whose end got lost', () => {
    const s = frameInput()
    pointerDown(s, 1, true)
    pointerDown(s, 2, true)
    pointerUp(s, 2)
    expect(s.pressing.size).toBe(0)
    expect(s.pointer.down).toBe(false)
  })

  it('a second finger keeps the first one pressed', () => {
    const s = frameInput()
    pointerDown(s, 1, true)
    pointerDown(s, 2, false)
    pointerUp(s, 2)
    expect([...s.pressing.keys()]).toEqual([1])
    expect(s.pointer.down).toBe(true)
  })

  it('a lost pointer capture ends a press whose pointerup never came, once', () => {
    const s = frameInput()
    pointerDown(s, 1, true)
    pointerLost(s, 1)
    expect(s.pointer.down).toBe(false)
    expect(s.pointer.released).toBe(true)
    s.pointer.released = false
    pointerLost(s, 1)
    expect(s.pointer.released).toBe(false)
  })
})
