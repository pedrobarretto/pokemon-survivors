import { runInDurableObject } from 'cloudflare:test'
import { env, exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it } from 'vitest'
import type { CoopQueueClientMessage, CoopQueueServerMessage } from '../../src/net/coopQueue'
import { PROTOCOL, type ClientMessage, type RoomView, type RunStart, type ServerMessage } from '../../src/net/protocol'

/** The queue as its clients meet it: real sockets, the Durable Object and the rooms it reserves. */

type Seeker = { guest: string; ws: WebSocket; inbox: CoopQueueServerMessage[]; closedWith: number | null }

const seekers: Seeker[] = []
let n = 0
const seek = async (over: Partial<Extract<CoopQueueClientMessage, { t: 'queue' }>> = {}, guest = `guest-coop-${++n}-aaaaaaaaaaaa`): Promise<Seeker> => {
  const res = await exports.default.fetch('https://relay.test/coop/queue', { headers: { Upgrade: 'websocket' } })
  const ws = res.webSocket
  if (!ws) throw new Error(`no socket: ${res.status}`)
  ws.accept()
  const s: Seeker = { guest, ws, inbox: [], closedWith: null }
  ws.addEventListener('message', (e) => void s.inbox.push(JSON.parse(String(e.data)) as CoopQueueServerMessage))
  ws.addEventListener('close', (e) => void (s.closedWith = e.code))
  tell(s, { t: 'queue', difficulty: 'normal', any: false, legend: false, avoid: [], build: 'b1', auth: { kind: 'guest', id: guest }, ...over })
  seekers.push(s)
  await until(() => s.inbox.length > 0)
  return s
}
const tell = (s: Seeker, m: CoopQueueClientMessage) => s.ws.send(JSON.stringify(m))

const until = async (ok: () => boolean | Promise<boolean>, ms = 8000) => {
  const end = Date.now() + ms
  while (Date.now() < end) {
    if (await ok()) return
    await new Promise((r) => setTimeout(r, 15))
  }
  throw new Error('timed out')
}
const match = (s: Seeker) => s.inbox.find((m) => m.t === 'matched')
const refusal = (s: Seeker) => s.inbox.find((m) => m.t === 'refused')?.why
const waiting = () => runInDurableObject(env.COOP_MATCHMAKER.getByName('coop'), (o) => Reflect.get(o, 'tickets').size as number)

/** Joins a room as the game does: `hello`, a loadout, ready unless it's the host. */
const sit = async (room: string, guest: string) => {
  const res = await exports.default.fetch(`https://relay.test/rooms/${room}/ws`, { headers: { Upgrade: 'websocket' } })
  const ws = res.webSocket!
  ws.accept()
  const seen: { room: RoomView | null; run: RunStart | null; seat: number; refused: string | null } = { room: null, run: null, seat: -1, refused: null }
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(String(e.data)) as ServerMessage
    if (m.t === 'welcome') seen.seat = m.seat
    if (m.t === 'welcome' || m.t === 'room') seen.room = m.room
    if (m.t === 'start') seen.run = m.run
    if (m.t === 'refused') seen.refused = m.code
  })
  const say = (m: ClientMessage) => ws.send(JSON.stringify(m))
  say({ t: 'hello', v: PROTOCOL, build: 'b1', room, auth: { kind: 'guest', id: guest }, secret: null, name: guest.slice(0, 8), resume: null })
  await until(() => seen.room !== null || seen.refused !== null)
  if (!seen.refused) say({ t: 'loadout', loadout: { starter: 'pikachu' } })
  return { ws, say, seen }
}

afterEach(async () => {
  for (const s of seekers.splice(0)) if (s.closedWith === null) s.ws.close()
  await until(async () => (await waiting()) === 0)
})

describe('the co-op queue', () => {
  it('pairs two players into an ordinary co-op room, where they start a run together', async () => {
    const [a, b] = [await seek({ difficulty: 'hard' }), await seek({ any: true })]
    await until(() => !!match(a) && !!match(b))
    expect(match(a)).toEqual(match(b))
    await until(() => a.closedWith === 1000 && b.closedWith === 1000)
    const room = match(a)?.room ?? ''
    const [host, guest] = [await sit(room, a.guest), await sit(room, b.guest)]
    expect(host.seen.room?.settings).toEqual({ difficulty: 'hard' })
    guest.say({ t: 'ready', ready: true })
    await until(() => host.seen.room?.members.length === 2 && host.seen.room.members.every((m) => m.loadout && (m.host || m.ready)))
    host.say({ t: 'start' })
    await until(() => host.seen.run !== null && guest.seen.run !== null)
    expect(guest.seen.run?.players).toHaveLength(2)
    expect(guest.seen.run?.seed).toBe(host.seen.run?.seed)
    // An ordinary room: nobody new gets in while its run is on.
    expect((await sit(room, 'guest-friend-aaaaaaaaaaaa')).seen.refused).toBe('unavailable')
  })

  it('gives a contested seat to one player only: the third keeps waiting and gets the next one', async () => {
    const three = [await seek(), await seek(), await seek()]
    await until(() => three.filter(match).length === 2)
    expect(match(three[2]!)).toBeUndefined()
    expect(await waiting()).toBe(1)
    const fourth = await seek()
    await until(() => !!match(three[2]!) && !!match(fourth))
    expect(match(fourth)).toEqual(match(three[2]!))
    expect(match(fourth)?.room).not.toBe(match(three[0]!)?.room)
  })

  it('takes a player out at once when they cancel or their tab closes', async () => {
    const [a, b] = [await seek(), await seek({ difficulty: 'nightmare' })]
    expect(await waiting()).toBe(2)
    tell(a, { t: 'cancel' })
    b.ws.close()
    await until(async () => (await waiting()) === 0)
    const c = await seek({ any: true })
    await new Promise((r) => setTimeout(r, 1300))
    expect(match(c)).toBeUndefined()
    expect(match(a)).toBeUndefined()
  })

  it('never sends a player to a room alone: a partner who leaves while it is made leaves the other in line', async () => {
    const a = await seek()
    const b = await seek({ difficulty: 'hard' })
    await runInDurableObject(env.COOP_MATCHMAKER.getByName('coop'), async (o) => {
      const tickets = Reflect.get(o, 'tickets') as Map<string, { difficulty: string; user: string }>
      const [ta, tb] = [...tickets.values()]
      const placed = (Reflect.get(o, 'place') as (p: unknown) => Promise<void>).call(o, { tickets: [ta, tb], settings: { difficulty: 'normal' }, hint: null, far: false })
      // B's tab closes while the shard is still making the room.
      for (const [conn, t] of tickets) if (t === tb) tickets.delete(conn)
      await placed
    })
    expect(match(a)).toBeUndefined()
    expect(match(b)).toBeUndefined()
    const c = await seek()
    await until(() => !!match(a) && !!match(c))
  })

  it('keeps one ticket per account: a second tab takes the search over, and never pairs with the first', async () => {
    const first = await seek()
    const second = await seek({}, first.guest)
    await until(() => refusal(first) === 'replaced' && first.closedWith === 4004)
    await new Promise((r) => setTimeout(r, 1300))
    expect(match(second)).toBeUndefined()
    expect(await waiting()).toBe(1)
  })

  it('opens a waiting ticket to any difficulty when its player says so', async () => {
    const [a, b] = [await seek({ difficulty: 'normal' }), await seek({ difficulty: 'nightmare' })]
    await new Promise((r) => setTimeout(r, 1300))
    expect(match(a)).toBeUndefined()
    tell(a, { t: 'any' })
    await until(() => !!match(a) && !!match(b))
    expect((await sit(match(a)?.room ?? '', a.guest)).seen.room?.settings).toEqual({ difficulty: 'nightmare' })
  })

  it('tells who waits only how long they waited', async () => {
    const a = await seek({ build: 'other' })
    await until(() => a.inbox.length > 1)
    expect(a.inbox.every((m) => m.t === 'queued' && Object.keys(m).sort().join() === 't,waited')).toBe(true)
  })
})
