import { describe, expect, it } from 'vitest'
import { REALM_PROTOCOL, type RealmClientMessage, type RealmServerMessage } from '../../src/net/realm'
import { TABLE, type TableView } from '../../src/net/realmTables'
import { snowFightRules } from '../../src/realm/games/snowFight.rules'
import { connect, createRealm, disconnect, hello, identified, message, tick, type RealmEffect, type RealmState } from '../src/realm'

const T0 = 1_000_000

const sent = (effects: readonly RealmEffect[], to: string): RealmServerMessage[] => effects.flatMap((e) => (e.k === 'send' && e.to === to ? [e.msg] : []))

/** The last table `to` heard of in these effects (`table`), or undefined. */
const tableTo = (effects: readonly RealmEffect[], to: string): TableView | undefined =>
  sent(effects, to)
    .flatMap((m) => (m.t === 'table' ? [m.table] : []))
    .at(-1)

/** Seats account `user` on `conn` in Pallet's `room`, standing at (`x`, `y`); returns its avatar id. */
const join = (state: RealmState, conn: string, user: string, room = 'cafe', at = { x: 110, y: 280 }, now = T0) => {
  connect(state, conn, 'pallet', now)
  const ask = hello(state, conn, { t: 'hello', v: REALM_PROTOCOL, city: 'pallet', token: 'tok', room }, user, now).find((e) => e.k === 'identify')
  if (ask?.k !== 'identify') throw new Error('no identify ask')
  const out = identified(state, ask.ask, { identities: { [user]: { userId: user, handle: user, partner: 'charmander', shiny: false, forms: [], look: {}, supporter: null, stamps: 0, creator: null } }, banned: [] }, now)
  const welcome = sent(out, conn).find((m) => m.t === 'welcome')
  if (welcome?.t !== 'welcome') throw new Error('not seated')
  const t = state.cities.get('pallet')!.trainers.get(welcome.you)!
  t.x = at.x
  t.y = at.y
  return welcome.you
}

const say = (state: RealmState, conn: string, msg: RealmClientMessage, now = T0) => message(state, conn, msg, now)

const sit = (state: RealmState, conn: string, table = 'cafe-1', game = 'fourInRow', now = T0) => say(state, conn, { t: 'sit', table, game }, now)

/** Two trainers at cafe-1 with a match of Four in a Row on; the seat to drop first and its conn. */
const match = () => {
  const state = createRealm('sa', T0)
  const a = join(state, 'a', 'u1')
  const b = join(state, 'b', 'u2')
  sit(state, 'a')
  const v = tableTo(sit(state, 'b'), 'a')!
  const turn = v.pending[0]!
  return { state, a, b, v, turn, mover: turn === 0 ? 'a' : 'b', other: turn === 0 ? 'b' : 'a' }
}

describe('the realm’s tables', () => {
  it('opens a table at a café game spot, for its games only, from within reach', () => {
    const state = createRealm('sa', T0)
    join(state, 'a', 'u1')
    expect(sit(state, 'a', 'cafe-9')).toEqual([])
    expect(sit(state, 'a', 'cafe-1', 'fishing')).toEqual([])
    join(state, 'far', 'u9', 'cafe', { x: 300, y: 100 })
    expect(sit(state, 'far')).toEqual([])
    const v = tableTo(sit(state, 'a'), 'a')!
    expect(v).toMatchObject({ id: 'cafe-1', game: 'fourInRow', phase: 'waiting', seats: [1, null], view: null, pending: [] })
  })

  it('shows the room every change, starts a match when the seats fill, and lets a third watch', () => {
    const state = createRealm('sa', T0)
    const a = join(state, 'a', 'u1')
    const b = join(state, 'b', 'u2')
    const c = join(state, 'c', 'u3')
    expect(tableTo(sit(state, 'a'), 'c')).toMatchObject({ seats: [a, null], phase: 'waiting' })
    const started = sit(state, 'b')
    for (const conn of ['a', 'b', 'c']) expect(tableTo(started, conn)).toMatchObject({ seats: [a, b], phase: 'playing', leftMs: TABLE.turnMs })
    expect(tableTo(started, 'a')!.view).not.toBeNull()
    const watching = sit(state, 'c')
    expect(tableTo(watching, 'c')).toMatchObject({ seats: [a, b] })
    expect(tableTo(watching, 'a')).toBeUndefined()
    expect(c).toBeGreaterThan(b)
  })

  it('takes the awaited seat’s moves through the rules and refuses the rest', () => {
    const { state, mover, other } = match()
    const wrong = say(state, other, { t: 'play', move: 3 })
    expect(tableTo(wrong, mover)).toBeUndefined()
    expect(tableTo(wrong, other)).toBeDefined()
    expect(tableTo(say(state, mover, { t: 'play', move: 9 }), other)).toBeUndefined()
    const ok = say(state, mover, { t: 'play', move: 3 }, T0 + 500)
    expect(tableTo(ok, other)!.view).toMatchObject({ moves: 1 })
  })

  it('forfeits a seat that keeps the match waiting past the turn clock', () => {
    const { state, turn, other } = match()
    expect(tick(state, T0 + TABLE.turnMs - 1).some((e) => e.k === 'send' && e.msg.t === 'table')).toBe(false)
    const late = tableTo(tick(state, T0 + TABLE.turnMs), other)!
    expect(late).toMatchObject({ phase: 'over', result: { winner: 1 - turn, forfeit: turn }, pending: [] })
  })

  it('restarts the clock for each seat as its turn comes', () => {
    const { state, mover, other } = match()
    say(state, mover, { t: 'play', move: 3 }, T0 + 20_000)
    expect(tableTo(tick(state, T0 + TABLE.turnMs + 1000), other)).toBeUndefined()
    expect(tableTo(tick(state, T0 + 20_000 + TABLE.turnMs), mover)).toMatchObject({ phase: 'over' })
  })

  it('forfeits a seat that stands, leaves the room or drops mid-match', () => {
    const stood = match()
    expect(tableTo(say(stood.state, 'a', { t: 'stand' }), 'b')).toMatchObject({ phase: 'over', result: { winner: 1, forfeit: 0 }, seats: [null, stood.b] })
    const left = match()
    Object.assign(left.state.cities.get('pallet')!.trainers.get(left.b)!, { x: 200, y: 288 })
    const door = say(left.state, 'b', { t: 'go', room: 'plaza', x: 320, y: 136 })
    expect(tableTo(door, 'a')).toMatchObject({ phase: 'over', result: { winner: 0, forfeit: 1 } })
    expect(sent(door, 'b').some((m) => m.t === 'tables')).toBe(true)
    const dropped = match()
    expect(tableTo(disconnect(dropped.state, 'a', T0), 'b')).toMatchObject({ result: { winner: 1, forfeit: 0 } })
  })

  it('starts the next match once both are ready, and a trainer sitting down after counts as ready', () => {
    const { state, a, b, mover, other } = match()
    for (const col of [0, 1, 0, 1, 0, 1, 0]) say(state, col === 0 ? mover : other, { t: 'play', move: col })
    expect(tableTo(say(state, 'a', { t: 'ready' }), 'b')).toMatchObject({ phase: 'over', ready: [a] })
    expect(tableTo(say(state, 'b', { t: 'ready' }), 'a')).toMatchObject({ phase: 'playing', ready: [], result: null })
    // b leaves after the next match; c sits down in its place.
    say(state, 'b', { t: 'stand' })
    const c = join(state, 'c', 'u3')
    say(state, 'a', { t: 'ready' })
    expect(tableTo(sit(state, 'c'), 'a')).toMatchObject({ phase: 'playing', seats: [a, c] })
    expect(b).not.toBe(c)
  })

  it('goes once its last seat stands, and is listed for whoever lands in the room', () => {
    const state = createRealm('sa', T0)
    const a = join(state, 'a', 'u1')
    sit(state, 'a')
    const landing = join(state, 'z', 'u7')
    expect(landing).toBeGreaterThan(a)
    const late = createRealm('sa', T0)
    join(late, 'a', 'u1')
    sit(late, 'a')
    connect(late, 'n', 'pallet', T0)
    const ask = hello(late, 'n', { t: 'hello', v: REALM_PROTOCOL, city: 'pallet', token: 't', room: 'cafe' }, 'u5', T0).find((e) => e.k === 'identify')
    if (ask?.k !== 'identify') throw new Error('no ask')
    const seated = identified(late, ask.ask, { identities: { u5: { userId: 'u5', handle: 'u5', partner: 'eevee', shiny: false, forms: [], look: {}, supporter: null, stamps: 0, creator: null } }, banned: [] }, T0)
    const listed = sent(seated, 'n').find((m) => m.t === 'tables')
    expect(listed?.t === 'tables' && listed.tables.map((t) => t.id)).toEqual(['cafe-1'])
    const gone = tableTo(say(late, 'a', { t: 'stand' }), 'n')
    expect(gone?.seats).toEqual([null, null])
    expect(late.cities.get('pallet')!.tables.size).toBe(0)
  })

  it('takes one table per trainer: sitting at another stands it up first', () => {
    const state = createRealm('sa', T0)
    const a = join(state, 'a', 'u1')
    sit(state, 'a')
    state.cities.get('pallet')!.trainers.get(a)!.x = 290
    const moved = sit(state, 'a', 'cafe-2')
    expect(sent(moved, 'a').flatMap((m) => (m.t === 'table' ? [m.table.id] : []))).toEqual(['cafe-1', 'cafe-2'])
    expect([...state.cities.get('pallet')!.tables.values()].map((t) => t.id)).toEqual(['cafe-2'])
  })

  it('hosts a base’s furniture tables in that base only', () => {
    const state = createRealm('sa', T0)
    join(state, 'a', 'ash', 'base:ash', { x: 100, y: 100 })
    expect(sit(state, 'a', 'cafe-1')).toEqual([])
    expect(tableTo(sit(state, 'a', 'f3-2', 'typeDuel'), 'a')).toMatchObject({ id: 'f3-2', game: 'typeDuel' })
  })

  describe('an open table (Ludo, Unown)', () => {
    const at = { x: 150, y: 228 }
    const LUDO_OPEN = { turnMs: 15_000, botMs: 900 }
    /** Two trainers at cafe-3's Ludo, both ready: the match on with two bots. */
    const gathered = () => {
      const state = createRealm('sa', T0)
      const a = join(state, 'a', 'u1', 'cafe', at)
      const b = join(state, 'b', 'u2', 'cafe', at)
      sit(state, 'a', 'cafe-3', 'ludo')
      sit(state, 'b', 'cafe-3', 'ludo')
      return { state, a, b }
    }

    it('starts once two or more sit and all are ready, the empty seats the bots’', () => {
      const { state, a, b } = gathered()
      const waiting = tableTo(say(state, 'a', { t: 'ready' }), 'b')!
      expect(waiting).toMatchObject({ seats: [a, b, null, null], phase: 'waiting', ready: [a] })
      const on = tableTo(say(state, 'b', { t: 'ready' }), 'a')!
      expect(on).toMatchObject({ seats: [a, b, null, null], phase: 'playing', leftMs: LUDO_OPEN.turnMs })
      const alone = createRealm('sa', T0)
      join(alone, 'a', 'u1', 'cafe', at)
      sit(alone, 'a', 'cafe-3', 'ludo')
      expect(tableTo(say(alone, 'a', { t: 'ready' }), 'a')).toMatchObject({ phase: 'waiting' })
    })

    it('plays the bots’ seats after their think, and the late seat’s turn for it', () => {
      const { state } = gathered()
      say(state, 'a', { t: 'ready' })
      const v = tableTo(say(state, 'b', { t: 'ready' }), 'a')!
      const first = v.pending[0]!
      const tb = [...state.cities.get('pallet')!.tables.values()][0]!
      const moves = () => (tb.match!.view(null) as { moves: number }).moves
      if (v.seats[first] === null) {
        expect(tick(state, T0 + LUDO_OPEN.botMs - 1)).toEqual([])
        tick(state, T0 + LUDO_OPEN.botMs)
        expect(moves()).toBe(1)
      } else {
        tick(state, T0 + LUDO_OPEN.botMs)
        expect(moves()).toBe(0)
        tick(state, T0 + LUDO_OPEN.turnMs)
        expect(moves()).toBe(1)
        expect(tb.phase).toBe('playing')
      }
    })

    it('hands a seat that stands mid-match to the bot, and lets someone sit in a bot’s seat', () => {
      const { state, a, b } = gathered()
      say(state, 'a', { t: 'ready' })
      say(state, 'b', { t: 'ready' })
      const stood = tableTo(say(state, 'b', { t: 'stand' }), 'a')!
      expect(stood).toMatchObject({ phase: 'playing', seats: [a, null, null, null], result: null })
      const c = join(state, 'c', 'u3', 'cafe', at)
      expect(tableTo(sit(state, 'c', 'cafe-3', 'ludo'), 'a')).toMatchObject({ phase: 'playing', seats: [a, c, null, null] })
      expect(b).not.toBe(c)
    })

    it('stands up a seat whose clock runs out twice running, the bot playing on', () => {
      const { state, a } = gathered()
      const tb = [...state.cities.get('pallet')!.tables.values()][0]!
      say(state, 'a', { t: 'ready' })
      say(state, 'b', { t: 'ready' })
      // Only a: b plays its turns at once, the bots after their think.
      let now = T0
      for (let i = 0; i < 400 && tb.seats[0] === a && tb.phase === 'playing'; i++) {
        now += 1000
        const seat = tb.awaited[0]
        if (seat === 1) say(state, 'b', { t: 'play', move: tb.match!.bot(1, i) }, now)
        else if (seat === 0) now += LUDO_OPEN.turnMs
        tick(state, now)
      }
      expect(tb.seats[0]).toBeNull()
      expect(state.cities.get('pallet')!.trainers.get(a)!.table).toBeNull()
    })
  })

  describe('an open table where every seat moves at once (the Guerra de Neve)', () => {
    const at = { x: 150, y: 228 }
    /** A moment of Natal 2026's opening day (the game's first day, `MINIGAMES.snowFight.days`): 15:00 in Brasília on December 12. */
    const N0 = Date.UTC(2026, 11, 12, 18)
    const SNOW_OPEN = snowFightRules.open!
    const STAGGER = SNOW_OPEN.together!.stagger
    type Seen = { round: number; seats: { hearts: number; chose: boolean }[]; pick: unknown; last: unknown }
    /** Two trainers at cafe-3's Guerra de Neve, both ready: the match on, the bots in seats 2 and 3. */
    const fight = () => {
      const state = createRealm('sa', N0)
      const a = join(state, 'a', 'u1', 'cafe', at, N0)
      const b = join(state, 'b', 'u2', 'cafe', at, N0)
      sit(state, 'a', 'cafe-3', 'snowFight', N0)
      sit(state, 'b', 'cafe-3', 'snowFight', N0)
      say(state, 'a', { t: 'ready' }, N0)
      const on = tableTo(say(state, 'b', { t: 'ready' }, N0), 'a')!
      const tb = [...state.cities.get('pallet')!.tables.values()][0]!
      return { state, a, b, on, tb, seen: (seat: number | null) => tb.match!.view(seat) as Seen }
    }

    it('is nowhere outside its days: no table takes it before the event opens or after its grace', () => {
      // The day turns at midnight in Brasília (03:00 UTC): the last hour of December 11 there is still closed.
      for (const day of [T0, Date.UTC(2026, 11, 12, 2, 59), Date.UTC(2027, 0, 5, 12)]) {
        const state = createRealm('sa', day)
        join(state, 'a', 'u1', 'cafe', at, day)
        expect(sit(state, 'a', 'cafe-3', 'snowFight', day)).toEqual([])
        expect(tableTo(sit(state, 'a', 'cafe-3', 'ludo', day), 'a')).toMatchObject({ game: 'ludo' })
      }
      const state = createRealm('sa', N0)
      join(state, 'a', 'u1', 'cafe', at, N0)
      expect(tableTo(sit(state, 'a', 'cafe-3', 'snowFight', N0), 'a')).toMatchObject({ game: 'snowFight', phase: 'waiting' })
      // Only the round tables of four play it.
      join(state, 'c', 'u3', 'cafe', { x: 110, y: 280 }, N0)
      expect(sit(state, 'c', 'cafe-1', 'snowFight', N0)).toEqual([])
    })

    it('awaits every seat at once, on one clock for the round', () => {
      const { on, a, b } = fight()
      expect(on).toMatchObject({ seats: [a, b, null, null], phase: 'playing', pending: [0, 1, 2, 3], leftMs: SNOW_OPEN.turnMs })
    })

    it('locks the bots in one after the other once they’ve thought, the round’s clock running on', () => {
      const { state, seen } = fight()
      expect(tick(state, N0 + SNOW_OPEN.botMs - 1)).toEqual([])
      const first = tableTo(tick(state, N0 + SNOW_OPEN.botMs), 'a')!
      expect(first.pending).toEqual([0, 1, 3])
      expect(first.leftMs).toBe(SNOW_OPEN.turnMs - SNOW_OPEN.botMs)
      expect(tick(state, N0 + SNOW_OPEN.botMs + STAGGER - 1)).toEqual([])
      expect(tableTo(tick(state, N0 + SNOW_OPEN.botMs + STAGGER), 'a')!.pending).toEqual([0, 1])
      // A seat sees that the bots picked, never what.
      expect(seen(0).seats.map((s) => s.chose)).toEqual([false, false, true, true])
      expect(JSON.stringify(seen(0))).not.toMatch(/throw|duck|make/)
    })

    it('plays the round out when the last seat picks, and starts the next round’s clock', () => {
      const { state, seen } = fight()
      tick(state, N0 + SNOW_OPEN.botMs + STAGGER)
      const mid = tableTo(say(state, 'a', { t: 'play', move: { k: 'make' } }, N0 + 5000), 'b')!
      expect(mid.pending).toEqual([1])
      expect(mid.leftMs).toBe(SNOW_OPEN.turnMs - 5000)
      // A pick already made isn't taken twice.
      expect(tableTo(say(state, 'a', { t: 'play', move: { k: 'duck' } }, N0 + 5500), 'b')).toBeUndefined()
      const next = tableTo(say(state, 'b', { t: 'play', move: { k: 'make' } }, N0 + 6000), 'a')!
      expect(seen(null)).toMatchObject({ round: 2 })
      expect(seen(null).last).not.toBeNull()
      expect(next.pending).toEqual([0, 1, 2, 3])
      expect(next.leftMs).toBe(SNOW_OPEN.turnMs)
    })

    it('picks for the people still awaited when the round’s clock runs out, and stands them up after two', () => {
      const { state, a, b, tb, seen } = fight()
      tick(state, N0 + SNOW_OPEN.botMs + STAGGER)
      // b picks; a lets the clock run out.
      say(state, 'b', { t: 'play', move: { k: 'make' } }, N0 + 4000)
      tick(state, N0 + SNOW_OPEN.turnMs)
      expect(seen(null).round).toBe(2)
      expect(tb.seats).toEqual([a, b, null, null])
      const r2 = N0 + SNOW_OPEN.turnMs
      tick(state, r2 + SNOW_OPEN.botMs + STAGGER)
      say(state, 'b', { t: 'play', move: tb.match!.bot(1, 5) }, r2 + 4000)
      const out = tick(state, r2 + SNOW_OPEN.turnMs)
      expect(tb.seats[0]).toBeNull()
      expect(state.cities.get('pallet')!.trainers.get(a)!.table).toBeNull()
      expect(tableTo(out, 'b')).toMatchObject({ phase: 'playing', seats: [null, b, null, null] })
    })

    it('seats someone who arrives mid-match in a bot’s seat that’s still in the match', () => {
      const { state, a, b, tb } = fight()
      const match = tb.match!
      // The bot in seat 2 has fallen: the seat to take is seat 3's.
      tb.match = { ...match, live: (seat) => seat !== 2 }
      const c = join(state, 'c', 'u3', 'cafe', at, N0)
      expect(tableTo(sit(state, 'c', 'cafe-3', 'snowFight', N0 + 1000), 'a')).toMatchObject({ phase: 'playing', seats: [a, b, null, c] })
      // With every bot's seat out of it, any free seat (to watch from, and for the next match).
      const d = join(state, 'd', 'u4', 'cafe', at, N0)
      expect(tableTo(sit(state, 'd', 'cafe-3', 'snowFight', N0 + 2000), 'a')).toMatchObject({ seats: [a, b, d, c] })
    })
  })
})

