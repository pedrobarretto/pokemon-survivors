import { describe, expect, it, vi } from 'vitest'
import { sharedRead } from './sharedRead'

/** A read whose answers the test hands out one at a time. */
const pending = () => {
  const calls: { resolve: (n: number) => void; reject: (e: Error) => void }[] = []
  const read = () => new Promise<number>((resolve, reject) => calls.push({ resolve, reject }))
  return { read, calls }
}

const tick = () => new Promise((r) => setTimeout(r, 0))

describe('sharedRead', () => {
  it('runs one read for 50 asks at once', async () => {
    const { read, calls } = pending()
    const get = sharedRead(read, 1000, () => 0, 'test')
    const asks = Array.from({ length: 50 }, () => get())
    await tick()
    expect(calls).toHaveLength(1)
    calls[0]!.resolve(7)
    expect(await Promise.all(asks)).toEqual(Array.from({ length: 50 }, () => 7))
    expect(await get()).toBe(7)
    expect(calls).toHaveLength(1)
  })

  it('serves the last value while one read runs behind it, once it ran out', async () => {
    const { read, calls } = pending()
    let now = 0
    const get = sharedRead(read, 1000, () => now, 'test')
    const first = get()
    await tick()
    calls[0]!.resolve(1)
    expect(await first).toBe(1)
    now = 1000
    const stale = await Promise.all(Array.from({ length: 50 }, () => get()))
    expect(stale.every((v) => v === 1)).toBe(true)
    await tick()
    expect(calls).toHaveLength(2)
    calls[1]!.resolve(2)
    await tick()
    expect(await get()).toBe(2)
    expect(calls).toHaveLength(2)
  })

  it('keeps no failure: the asks get the error, and the next ask reads again', async () => {
    const { read, calls } = pending()
    const get = sharedRead(read, 1000, () => 0, 'test')
    const asks = Array.from({ length: 5 }, () => get())
    await tick()
    calls[0]!.reject(new Error('timeout'))
    for (const ask of asks) await expect(ask).rejects.toThrow('timeout')
    const again = get()
    await tick()
    expect(calls).toHaveLength(2)
    calls[1]!.resolve(3)
    expect(await again).toBe(3)
  })

  it('keeps the last value through a failed refresh, and tries again on the next ask', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { read, calls } = pending()
    let now = 0
    const get = sharedRead(read, 1000, () => now, 'test')
    const first = get()
    await tick()
    calls[0]!.resolve(1)
    await first
    now = 2000
    expect(await get()).toBe(1)
    await tick()
    calls[1]!.reject(new Error('timeout'))
    await tick()
    expect(error).toHaveBeenCalledOnce()
    expect(await get()).toBe(1)
    await tick()
    expect(calls).toHaveLength(3)
    calls[2]!.resolve(4)
    await tick()
    expect(await get()).toBe(4)
    error.mockRestore()
  })

  it('takes a read that throws before it starts as a failed one', async () => {
    let n = 0
    const get = sharedRead(
      () => {
        if (n++ === 0) throw new Error('sync')
        return Promise.resolve(5)
      },
      1000,
      () => 0,
      'test',
    )
    await expect(get()).rejects.toThrow('sync')
    expect(await get()).toBe(5)
  })
})
