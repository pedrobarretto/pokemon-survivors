import { describe, expect, it } from 'vitest'
import type { Failure } from './api'
import { SAFARI_RETRY, lostOnTheWay, withRetries } from './safariRetry'

const isFailed = (v: string | Failure): v is Failure => typeof v !== 'string'

/** A call that answers from `answers` in turn, counting its tries, and a wait that records its pauses. */
const rig = (answers: (string | Failure)[]) => {
  const waits: number[] = []
  let tries = 0
  const call = async () => answers[Math.min(tries++, answers.length - 1)]!
  const wait = async (ms: number) => void waits.push(ms)
  return { call, wait, waits, tries: () => tries }
}

const lost: Failure = { status: 0, error: 'offline' }

describe('lostOnTheWay', () => {
  it('repeats what may be only a lost answer', () => {
    expect(lostOnTheWay({ status: 0, error: 'offline' })).toBe(true)
    expect(lostOnTheWay({ status: 502, error: 'offline' })).toBe(true)
  })

  it('never repeats a refusal the API spelled out, nor a 429', () => {
    for (const error of ['stale', 'illegal', 'missing', 'cap', 'funds', 'profile', 'closed']) expect(lostOnTheWay({ status: 409, error })).toBe(false)
    expect(lostOnTheWay({ status: 429, error: 'offline' })).toBe(false)
    expect(lostOnTheWay({ status: 429, error: 'too many actions' })).toBe(false)
  })
})

describe('withRetries', () => {
  it('recovers from one lost answer after the first pause', async () => {
    const r = rig([lost, 'ok'])
    expect(await withRetries(r.call, isFailed, r.wait, () => true)).toBe('ok')
    expect(r.waits).toEqual([SAFARI_RETRY[0]])
  })

  it('gives up after every pause and hands the failure back', async () => {
    const r = rig([lost])
    expect(await withRetries(r.call, isFailed, r.wait, () => true)).toEqual(lost)
    expect(r.tries()).toBe(1 + SAFARI_RETRY.length)
    expect(r.waits).toEqual([...SAFARI_RETRY])
  })

  it('hands a real refusal back at once', async () => {
    const stale: Failure = { status: 409, error: 'stale' }
    const r = rig([stale, 'ok'])
    expect(await withRetries(r.call, isFailed, r.wait, () => true)).toEqual(stale)
    expect(r.tries()).toBe(1)
  })

  it('stops once the game is closed', async () => {
    const r = rig([lost, 'ok'])
    expect(await withRetries(r.call, isFailed, r.wait, () => false)).toEqual(lost)
    expect(r.tries()).toBe(1)
  })
})
