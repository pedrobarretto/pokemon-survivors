import { describe, expect, it } from 'vitest'
import { COOP_QUEUE } from '../../src/net/coopQueue'
import { formPairs, isFar, parseCoopQueueMessage, parseMatches, remembered, spent, type CoopTicket } from '../src/coopQueue'

const T0 = 1_000_000

let n = 0
const ticket = (over: Partial<CoopTicket> = {}): CoopTicket => {
  n++
  return { conn: `c${n}`, user: `u:user_${n}`, build: 'b1', difficulty: 'normal', any: false, legend: false, avoid: [], since: T0, heard: T0, hint: 'enam', ...over }
}
const conns = (pairs: ReturnType<typeof formPairs>) => pairs.map((p) => p.tickets.map((t) => t.conn))

describe('pairing', () => {
  it('pairs two who can play together, on the settings both asked for', () => {
    const [a, b] = [ticket({ difficulty: 'hard' }), ticket({ difficulty: 'hard', since: T0 + 10 })]
    expect(formPairs([b, a], [], T0 + 1000)).toEqual([{ tickets: [a, b], settings: { difficulty: 'hard' }, hint: 'enam', far: false }])
    expect(formPairs([a], [], T0 + 600_000)).toEqual([])
  })

  it('gives a contested partner to whoever waited longest, and to nobody else', () => {
    const [late, first, second] = [ticket({ since: T0 + 200 }), ticket({ since: T0 }), ticket({ since: T0 + 100 })]
    const pairs = formPairs([late, first, second], [], T0 + 1000)
    expect(conns(pairs)).toEqual([[first.conn, second.conn]])
    // Five in line: two pairs, nobody twice, the newest still waiting.
    const five = Array.from({ length: 5 }, (_, i) => ticket({ since: T0 + i }))
    const paired = conns(formPairs(five, [], T0 + 1000)).flat()
    expect(new Set(paired).size).toBe(4)
    expect(paired).not.toContain(five[4]!.conn)
  })

  it('never pairs another build (so another rules version), another mode, another difficulty or the same account', () => {
    const a = ticket()
    for (const other of [ticket({ build: 'b2' }), ticket({ legend: true }), ticket({ difficulty: 'nightmare' }), ticket({ user: a.user })]) {
      expect(formPairs([a, other], [], T0 + COOP_QUEUE.maxWait)).toEqual([])
    }
    expect(formPairs([ticket({ legend: true }), ticket({ legend: true })], [], T0)[0]?.settings).toEqual({ difficulty: 'normal', legend: true })
  })

  it('plays the pickier one’s difficulty when the other takes any, and the older one’s when both do', () => {
    const settings = (a: Partial<CoopTicket>, b: Partial<CoopTicket>) => formPairs([ticket(a), ticket({ since: T0 + 5, ...b })], [], T0 + 10)[0]?.settings.difficulty
    expect(settings({ difficulty: 'hard', any: true }, { difficulty: 'nightmare' })).toBe('nightmare')
    expect(settings({ difficulty: 'hard' }, { difficulty: 'nightmare', any: true })).toBe('hard')
    expect(settings({ difficulty: 'hard', any: true }, { difficulty: 'normal', any: true })).toBe('hard')
  })

  it('prefers a partner nearby, and takes a far one only after the wait', () => {
    const br = ticket({ hint: 'enam' })
    const jp = ticket({ hint: 'apac', since: T0 + 10 })
    expect(formPairs([br, jp], [], T0 + COOP_QUEUE.farAfter - 1)).toEqual([])
    expect(formPairs([br, jp], [], T0 + COOP_QUEUE.farAfter)[0]).toMatchObject({ far: true, hint: 'enam' })
    // Someone near who queued later still goes first.
    const us = ticket({ hint: 'wnam', since: T0 + 9000 })
    expect(conns(formPairs([br, jp, us], [], T0 + COOP_QUEUE.farAfter))).toEqual([[br.conn, us.conn]])
    // A place the relay doesn't know is never called far.
    expect(isFar({ hint: null }, { hint: 'apac' })).toBe(false)
  })

  it('lets two who just parted meet somebody new first, and never meet again after a kick', () => {
    const [a, b] = [ticket(), ticket()]
    const met = [{ room: 'BCDFG', users: [a.user, b.user] as const, at: T0 - 60_000 }]
    expect(formPairs([a, b], met, T0 + COOP_QUEUE.partedAfter - 1)).toEqual([])
    expect(formPairs([a, b], met, T0 + COOP_QUEUE.partedAfter)).toHaveLength(1)
    const c = ticket({ since: T0 + 1 })
    expect(conns(formPairs([a, b, c], met, T0 + 10))).toEqual([[a.conn, c.conn]])
    const kicker = { ...a, avoid: ['BCDFG'] }
    expect(formPairs([kicker, b], met, T0 + COOP_QUEUE.maxWait)).toEqual([])
    // Asking to avoid a room one was never in does nothing to anyone.
    expect(formPairs([{ ...c, avoid: ['BCDFG'] }, b], met, T0 + 10)).toHaveLength(1)
  })
})

describe('what leaves the queue', () => {
  it('drops a ticket gone quiet and one that waited the longest it may', () => {
    const now = T0 + COOP_QUEUE.maxWait
    const quiet = ticket({ since: now - 60_000, heard: now - COOP_QUEUE.silent })
    const tired = ticket({ heard: now })
    const fine = ticket({ since: now - 60_000, heard: now - COOP_QUEUE.heartbeat })
    expect(spent([quiet, tired, fine], now)).toEqual({ silent: [quiet], tired: [tired] })
  })

  it('forgets old matches and reads back only well-formed ones', () => {
    const m = { room: 'BCDFG', users: ['u:a', 'u:b'] as const, at: T0 }
    expect(remembered([m], T0 + 3_600_000)).toEqual([m])
    expect(remembered([m], T0 + 7 * 3_600_000)).toEqual([])
    expect(parseMatches([m, { room: 'X' }, null, { ...m, users: ['u:a'] }])).toEqual([m])
    expect(parseMatches(undefined)).toEqual([])
  })
})

describe('the wire', () => {
  const queue = { t: 'queue', difficulty: 'hard', any: false, legend: false, avoid: [], build: 'sim-1', auth: { kind: 'guest', id: 'guest-aaaaaaaaaaaaaaaa' } }
  it('reads a ticket and refuses a malformed one', () => {
    expect(parseCoopQueueMessage(JSON.stringify(queue))).toEqual(queue)
    expect(parseCoopQueueMessage('{"t":"hb"}')).toEqual({ t: 'hb' })
    for (const bad of [{ ...queue, difficulty: 'x"y' }, { ...queue, any: 1 }, { ...queue, build: '' }, { ...queue, auth: null }, { t: 'nope' }]) expect(parseCoopQueueMessage(JSON.stringify(bad))).toBeNull()
    expect(parseCoopQueueMessage('nope')).toBeNull()
    // Anything in `avoid` that isn't a room code is left out.
    expect(parseCoopQueueMessage(JSON.stringify({ ...queue, avoid: [1, '<b>'] }))).toMatchObject({ avoid: [] })
  })
})
