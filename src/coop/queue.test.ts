import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COOP_QUEUE } from '../net/coopQueue'
import type { Member, RoomView } from '../net/protocol'
import type { SocketHandlers } from './client'
import { coopQueueUrl, followQueueRoom, joinCoopQueue, parseCoopQueueMessage, parseSearch, partnerState, PARTNER_WAIT, RETRY, type CoopQueueEvent, type QueueRoom } from './queue'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** A relay in memory: every socket opened, what it was sent, and a hand on its events. */
const lab = (auth = async () => ({ kind: 'guest' as const, id: 'guest-aaaaaaaaaaaaaaaa' })) => {
  const sockets: { on: SocketHandlers; sent: { t: string; [k: string]: unknown }[]; closed: boolean }[] = []
  const heard: CoopQueueEvent[] = []
  const queue = joinCoopQueue(
    {
      relay: 'https://relay.test',
      build: 'b1',
      auth,
      socket: (_url, on) => {
        const s = { on, sent: [] as { t: string }[], closed: false }
        sockets.push(s)
        return { send: (d) => void s.sent.push(JSON.parse(d)), close: () => void (s.closed = true), isOpen: () => !s.closed, buffered: () => 0 }
      },
    },
    { difficulty: 'hard', any: false, legend: false },
    ['BCDFG'],
    (e) => heard.push(e),
  )
  const last = () => sockets.at(-1)!
  const say = (m: object) => last().on.message(JSON.stringify(m))
  const settle = () => vi.advanceTimersByTimeAsync(0)
  return { queue, sockets, heard, last, say, settle }
}

describe('joinCoopQueue', () => {
  it('queues with what the player looks for and ends on a match', async () => {
    const q = lab()
    await q.settle()
    q.last().on.open()
    expect(q.last().sent[0]).toMatchObject({ t: 'queue', difficulty: 'hard', any: false, legend: false, avoid: ['BCDFG'], build: 'b1' })
    q.say({ t: 'queued', waited: 0 })
    q.say({ t: 'queued', waited: 1 })
    q.say({ t: 'matched', room: 'BCDFG', far: true })
    expect(q.last().closed).toBe(true)
    // The socket's own close, and a second match, are past the end.
    q.last().on.close(1000)
    q.say({ t: 'matched', room: 'BCDFH', far: false })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(q.heard).toEqual([{ t: 'searching' }, { t: 'matched', room: 'BCDFG', far: true }])
    expect(q.sockets).toHaveLength(1)
  })

  it('hears nothing after a cancel, whenever it comes', async () => {
    const early = lab()
    early.queue.cancel()
    await early.settle()
    expect(early.sockets).toHaveLength(0)

    const q = lab()
    await q.settle()
    q.last().on.open()
    q.say({ t: 'queued', waited: 0 })
    q.queue.cancel()
    expect(q.last().sent.at(-1)).toEqual({ t: 'cancel' })
    expect(q.last().closed).toBe(true)
    q.say({ t: 'matched', room: 'BCDFG', far: false })
    q.last().on.close(1000)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(q.heard).toEqual([{ t: 'searching' }])
    expect(q.sockets).toHaveLength(1)
  })

  it('queues again on its own when the connection drops, keeping what the player opened up to', async () => {
    const q = lab()
    await q.settle()
    q.last().on.open()
    q.say({ t: 'queued', waited: 0 })
    q.queue.takeAny()
    q.last().on.close(1006)
    await vi.advanceTimersByTimeAsync(RETRY.waits[0])
    expect(q.sockets).toHaveLength(2)
    q.last().on.open()
    expect(q.last().sent[0]).toMatchObject({ t: 'queue', any: true })
    // The old socket's late words are nobody's.
    q.sockets[0]!.on.message(JSON.stringify({ t: 'matched', room: 'BCDFG', far: false }))
    q.say({ t: 'queued', waited: 0 })
    expect(q.heard).toEqual([{ t: 'searching' }, { t: 'reconnecting' }, { t: 'searching' }])
  })

  it('takes a silent socket for a dead one, and gives up after a few tries in a row', async () => {
    const q = lab()
    await q.settle()
    q.last().on.open()
    q.say({ t: 'queued', waited: 0 })
    await vi.advanceTimersByTimeAsync(RETRY.silent)
    expect(q.heard.at(-1)).toEqual({ t: 'reconnecting' })
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(q.heard.at(-1)).toEqual({ t: 'gone', why: 'lost' })
    expect(q.sockets).toHaveLength(1 + RETRY.tries.in)
    expect(q.sockets.every((s) => s.closed)).toBe(true)
  })

  it('says the queue is unavailable when the relay never lets it in (one from before the queue)', async () => {
    const q = lab()
    for (let i = 0; i <= RETRY.tries.never; i++) {
      await q.settle()
      q.last().on.close(1006)
      await vi.advanceTimersByTimeAsync(10_000)
    }
    expect(q.heard.at(-1)).toEqual({ t: 'gone', why: 'unavailable' })
    expect(q.sockets).toHaveLength(1 + RETRY.tries.never)
  })

  it('answers the matchmaker while it waits, so a tab left open keeps its place', async () => {
    const q = lab()
    await q.settle()
    q.last().on.open()
    for (let s = 0; s <= 12; s++) {
      q.say({ t: 'queued', waited: s })
      await vi.advanceTimersByTimeAsync(1000)
    }
    expect(q.last().sent.filter((m) => m.t === 'hb')).toHaveLength(1 + Math.floor(12_000 / COOP_QUEUE.heartbeat))
  })

  it('stops on a refusal without trying again', async () => {
    const q = lab()
    await q.settle()
    q.last().on.open()
    q.say({ t: 'refused', why: 'replaced' })
    q.last().on.close(4004)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(q.heard).toEqual([{ t: 'refused', why: 'replaced' }])
    expect(q.sockets).toHaveLength(1)
  })
})

describe('the wire', () => {
  it('reads the matchmaker’s messages and refuses the rest', () => {
    expect(coopQueueUrl('https://relay.test/')).toBe('wss://relay.test/coop/queue')
    expect(parseCoopQueueMessage('{"t":"queued","waited":3}')).toEqual({ t: 'queued', waited: 3 })
    expect(parseCoopQueueMessage('{"t":"matched","room":"<img>"}')).toBeNull()
    expect(parseCoopQueueMessage('{"t":"refused","why":"nope"}')).toBeNull()
    expect(parseCoopQueueMessage('nope')).toBeNull()
  })
})

describe('the partner in the room', () => {
  const member = (seat: number, online = true): Member => ({ seat, name: `@p${seat}`, account: true, host: seat === 0, online, away: false, ready: false, loadout: null })
  const room = (...members: Member[]): RoomView => ({ code: 'BCDFG', phase: 'lobby', members, settings: {}, run: 0 })
  const fresh: QueueRoom = { code: 'BCDFG', far: false, seen: false, aloneSince: 1000 }

  it('waits for a partner on the way in, then says they never came', () => {
    const alone = room(member(0))
    expect(followQueueRoom(fresh, alone, 0, 5000)).toBe(fresh)
    expect(partnerState(fresh, alone, 0, 1000 + PARTNER_WAIT.join - 1)).toBe('coming')
    expect(partnerState(fresh, alone, 0, 1000 + PARTNER_WAIT.join)).toBe('missing')
  })

  it('says a partner left at once, and gives a dropped one a moment to come back', () => {
    const met = followQueueRoom(fresh, room(member(0), member(1)), 0, 9000)
    expect(partnerState(met, room(member(0), member(1)), 0, 90_000)).toBe('here')
    expect(partnerState(met, room(member(0)), 0, 9001)).toBe('left')
    const dropped = room(member(0), member(1, false))
    expect(partnerState(met, dropped, 0, 9000 + PARTNER_WAIT.back - 1)).toBe('back')
    expect(partnerState(met, dropped, 0, 9000 + PARTNER_WAIT.back)).toBe('left')
  })
})

describe('parseSearch', () => {
  it('starts open to any difficulty and keeps the last search', () => {
    expect(parseSearch(null, 'hard')).toEqual({ difficulty: 'hard', any: true, legend: false })
    expect(parseSearch('{"difficulty":"nightmare","any":false,"legend":true}', 'normal')).toEqual({ difficulty: 'nightmare', any: false, legend: true })
    expect(parseSearch('{"difficulty":"?"}', 'normal')).toEqual({ difficulty: 'normal', any: true, legend: false })
    expect(parseSearch('{', 'normal')).toEqual({ difficulty: 'normal', any: true, legend: false })
  })
})
