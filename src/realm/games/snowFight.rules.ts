import type { TableRules } from '../../net/realmTables'

/**
 * The Guerra de Neve's rules (`MINIGAMES.snowFight`), Natal 2026's table game:
 * a snowball fight for 4 seats where everyone picks at once, and the last one
 * standing wins.
 *
 * - Every seat starts with `SNOW.hearts` hearts and `SNOW.balls` snowball.
 * - Each round every seat still standing picks one of three, hidden until
 *   all have picked: make a snowball (up to `SNOW.maxBalls` held), throw one
 *   at a rival, or duck.
 * - The round then plays out at once: a ball thrown costs its thrower one,
 *   and a seat thrown at loses a heart unless it ducked. However many balls
 *   land on it, a seat loses one heart a round, so three rivals never knock
 *   a full seat out together.
 * - Nobody ducks two rounds running (a seat that ducked is `tired` for the
 *   next round), and nobody makes a ball with its arms full: so no seat can
 *   hide forever, and a seat with `SNOW.maxBalls` must throw or duck.
 * - A seat with no hearts is out. When every seat still standing falls in
 *   the same round, they all get back up with one heart (sudden death):
 *   nobody wins lying in the snow.
 * - Past `SNOW.maxRounds` rounds (seats that never throw at each other), the
 *   most hearts wins, then the most balls, then the state's seed picks.
 *
 * Pure, and imports only `net/realmTables.ts`: the relay and the local table
 * both run it. A seat's view never holds another seat's pick of the round
 * being played, only whether it has picked; the round shows once it's over
 * (`SnowView.last`). The seed never leaves the state.
 */

export const SNOW = {
  seats: 4,
  hearts: 3,
  /** Snowballs each seat starts with: the first round already has a throw to fear. */
  balls: 1,
  maxBalls: 3,
  /** A match past this many rounds ends on hearts, then balls, then the seed (a guard: play ends long before). */
  maxRounds: 30,
} as const

/** What a seat does in a round: make a snowball, throw one at seat `to`, or duck. */
export type SnowPick = { k: 'make' } | { k: 'throw'; to: number } | { k: 'duck' }

/** A seat: its hearts (0: out), the snowballs it holds, whether it ducked last round (so it can't now) and its pick of the round being played. */
export type SnowSeat = { hearts: number; balls: number; tired: boolean; pick: SnowPick | null }

/**
 * A round as it played out, for the screen: each seat's pick (null: it was
 * out already), who lost a heart, who fell, and who got back up (the sudden
 * death: every seat that fell, when nobody was left standing).
 */
export type SnowRound = { n: number; picks: readonly (SnowPick | null)[]; hit: readonly boolean[]; out: readonly boolean[]; back: readonly boolean[] }

export type SnowState = {
  /** The match's seed: the guard's last tiebreak. Never in a view. */
  seed: number
  /** The round being played, from 1. */
  round: number
  seats: readonly SnowSeat[]
  last: SnowRound | null
  winner: number | null
}

/** A seat as everyone sees it: `chose` says it has picked this round, never what. */
export type SnowSeatView = { hearts: number; balls: number; tired: boolean; chose: boolean }

/** What a seat (or a spectator, `you: null`) sees: every seat's hearts and snowballs, who has picked, its own pick, and the last round played out. */
export type SnowView = { you: number | null; round: number; seats: readonly SnowSeatView[]; pick: SnowPick | null; last: SnowRound | null; winner: number | null }

/* ---------------- Play ---------------- */

const standing = (seat: { hearts: number }) => seat.hearts > 0

/** Whether `seat` may pick `pick` now, from what everyone sees (the screen greys its buttons with it). */
export const allowed = (seats: readonly { hearts: number; balls: number; tired: boolean }[], seat: number, pick: SnowPick): boolean => {
  const me = seats[seat]
  if (!me || !standing(me)) return false
  if (pick.k === 'make') return me.balls < SNOW.maxBalls
  if (pick.k === 'duck') return !me.tired
  const target = seats[pick.to]
  return me.balls > 0 && pick.to !== seat && target !== undefined && standing(target)
}

/** Every pick `seat` may make now (never empty for a seat standing: with its arms full and tired, it still has a rival to throw at). */
export const options = (seats: readonly { hearts: number; balls: number; tired: boolean }[], seat: number): SnowPick[] => {
  const all: SnowPick[] = [{ k: 'make' }, { k: 'duck' }, ...seats.map((_, to): SnowPick => ({ k: 'throw', to }))]
  return all.filter((p) => allowed(seats, seat, p))
}

/** Mulberry32's next number in [0, 1) from `seed` and `k`. */
const unit = (seed: number, k: number) => {
  const s = ((seed ^ Math.imul(k + 1, 0x9e3779b9)) + 0x6d2b79f5) >>> 0
  let x = Math.imul(s ^ (s >>> 15), s | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296
}

/** The guard's winner: the most hearts, then the most snowballs, then the seed's pick among the seats still tied. */
const guardWinner = (s: SnowState): number => {
  const up = s.seats.map((seat, i) => ({ seat, i })).filter((x) => standing(x.seat))
  const hearts = Math.max(...up.map((x) => x.seat.hearts))
  const most = up.filter((x) => x.seat.hearts === hearts)
  const balls = Math.max(...most.map((x) => x.seat.balls))
  const tied = most.filter((x) => x.seat.balls === balls)
  return tied[Math.floor(unit(s.seed, s.round) * tied.length)]!.i
}

/** Plays the round out once every standing seat has picked. */
const resolve = (s: SnowState): SnowState => {
  const picks = s.seats.map((seat) => (standing(seat) ? seat.pick : null))
  const ducked = picks.map((p) => p?.k === 'duck')
  const hit = s.seats.map((_, i) => !ducked[i] && picks.some((p) => p?.k === 'throw' && p.to === i))
  const after = s.seats.map((seat, i): SnowSeat => {
    if (!standing(seat)) return seat
    const p = picks[i]
    const balls = p?.k === 'make' ? Math.min(SNOW.maxBalls, seat.balls + 1) : p?.k === 'throw' ? seat.balls - 1 : seat.balls
    return { hearts: seat.hearts - (hit[i] ? 1 : 0), balls, tired: ducked[i]!, pick: null }
  })
  const out = after.map((seat, i) => standing(s.seats[i]!) && !standing(seat))
  // Nobody left standing: everyone who fell this round gets back up with one heart.
  const nobody = !after.some(standing)
  const back = out.map((fell) => nobody && fell)
  const seats = after.map((seat, i) => (back[i] ? { ...seat, hearts: 1 } : seat))
  const up = seats.flatMap((seat, i) => (standing(seat) ? [i] : []))
  const next: SnowState = { ...s, round: s.round + 1, seats, last: { n: s.round, picks, hit, out, back }, winner: up.length === 1 ? up[0]! : null }
  return next.winner === null && next.round > SNOW.maxRounds ? { ...next, winner: guardWinner(next) } : next
}

/** `seat` locks its pick in for the round; the round plays out when the last standing seat has. */
export const pick = (s: SnowState, seat: number, p: SnowPick): SnowState | null => {
  if (s.winner !== null || s.seats[seat]?.pick !== null || !allowed(s.seats, seat, p)) return null
  const seats = s.seats.map((x, i) => (i === seat ? { ...x, pick: p } : x))
  const next = { ...s, seats }
  return seats.every((x) => !standing(x) || x.pick !== null) ? resolve(next) : next
}

export const startSnowFight = (seed: number): SnowState => ({
  seed: seed >>> 0,
  round: 1,
  seats: Array.from({ length: SNOW.seats }, () => ({ hearts: SNOW.hearts, balls: SNOW.balls, tired: false, pick: null })),
  last: null,
  winner: null,
})

/** The seats awaited: every standing seat that hasn't picked this round. */
const pending = (s: SnowState) => (s.winner !== null ? [] : s.seats.flatMap((seat, i) => (standing(seat) && seat.pick === null ? [i] : [])))

/**
 * The seats as the screen shows them after `round` played out from `seats`
 * (what `resolve` does to hearts, snowballs and tiredness), so it can play a
 * round it's still animating without waiting for the next view.
 */
export const afterRound = <S extends { hearts: number; balls: number; tired: boolean }>(seats: readonly S[], round: SnowRound): S[] =>
  seats.map((seat, i) => {
    const p = round.picks[i]
    if (!p) return seat
    const balls = p.k === 'make' ? Math.min(SNOW.maxBalls, seat.balls + 1) : p.k === 'throw' ? Math.max(0, seat.balls - 1) : seat.balls
    return { ...seat, hearts: round.back[i] ? 1 : Math.max(0, seat.hearts - (round.hit[i] ? 1 : 0)), balls, tired: p.k === 'duck' }
  })

/* ---------------- The bot ---------------- */

/** Picks one of `weighted` by its weight with `u` in [0, 1). */
const weighed = <T>(weighted: readonly (readonly [T, number])[], u: number): T => {
  const total = weighted.reduce((sum, [, w]) => sum + w, 0)
  let at = u * total
  for (const [item, w] of weighted) {
    at -= w
    if (at < 0) return item
  }
  return weighted[weighted.length - 1]![0]
}

/**
 * The bot's pick for `seat`, from its own view alone (it never sees a pick
 * of the round being played): a mix, never a fixed answer, so no one reads
 * it for sure.
 *
 * - It throws more the more snowballs it holds, and always at a rival that
 *   can be hit for sure (one that ducked last round) twice as gladly; else
 *   at whoever leads on hearts a little more than the rest. It never tells a
 *   person from a bot, so the bots never gang up on the people at the table.
 * - It ducks more the more rivals hold a ball and the fewer hearts it has
 *   left, and never when nobody could throw at it.
 * - It makes a ball when it has none, and less the more it holds.
 */
export const botPick = (v: SnowView, seat: number, seed: number): SnowPick => {
  const me = v.seats[seat]
  const can = options(v.seats, seat)
  if (!me || can.length === 0) return { k: 'make' }
  const rivals = v.seats.flatMap((s, i) => (i !== seat && standing(s) ? [{ ...s, i }] : []))
  const armed = rivals.filter((r) => r.balls > 0).length
  const lead = Math.max(0, ...rivals.map((r) => r.hearts))
  const weights = can.map((p): readonly [SnowPick, number] => {
    if (p.k === 'make') return [p, me.balls === 0 ? 5 : me.balls === 1 ? 2.2 : 0.9]
    // A duck is worth more with more arms raised and fewer hearts to lose; worthless with none.
    if (p.k === 'duck') return [p, armed === 0 ? 0 : (0.7 + armed * 0.8) * (me.hearts === 1 ? 1.5 : 1)]
    const target = v.seats[p.to]!
    const sure = target.tired ? 2 : 1
    const leader = target.hearts === lead ? 1.25 : 1
    const finish = target.hearts === 1 ? 1.2 : 1
    return [p, ((0.9 + me.balls * 1.1) * sure * leader * finish) / Math.max(1, rivals.length * 0.75)]
  })
  return weighed(weights, unit(seed, v.round * 7 + seat))
}

/* ---------------- The wire ---------------- */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isInt = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi
const isSeat = (v: unknown): v is number => isInt(v, 0, SNOW.seats - 1)

const parsePick = (v: unknown): SnowPick | null => {
  if (!isRecord(v)) return null
  if (v.k === 'make' || v.k === 'duck') return { k: v.k }
  return v.k === 'throw' && isSeat(v.to) ? { k: 'throw', to: v.to } : null
}

/** A list of exactly one entry per seat, each read with `read` (undefined: the wire is wrong, and so is the list). */
const perSeat = <T>(v: unknown, read: (x: unknown) => T | undefined): T[] | null => {
  if (!Array.isArray(v) || v.length !== SNOW.seats) return null
  const out: T[] = []
  for (const x of v) {
    const got = read(x)
    if (got === undefined) return null
    out.push(got)
  }
  return out
}

const flag = (x: unknown) => (typeof x === 'boolean' ? x : undefined)

const parseRound = (v: unknown): SnowRound | null => {
  if (!isRecord(v) || !isInt(v.n, 1, SNOW.maxRounds)) return null
  const picks = perSeat(v.picks, (x) => (x === null ? null : (parsePick(x) ?? undefined)))
  const hit = perSeat(v.hit, flag)
  const out = perSeat(v.out, flag)
  const back = perSeat(v.back, flag)
  return picks && hit && out && back ? { n: v.n, picks, hit, out, back } : null
}

const parseSeat = (v: unknown): SnowSeatView | undefined =>
  isRecord(v) && isInt(v.hearts, 0, SNOW.hearts) && isInt(v.balls, 0, SNOW.maxBalls) && typeof v.tired === 'boolean' && typeof v.chose === 'boolean'
    ? { hearts: v.hearts, balls: v.balls, tired: v.tired, chose: v.chose }
    : undefined

/** Reads a view off the wire, checking every field. */
export const parseSnowFight = (v: unknown): SnowView | null => {
  if (!isRecord(v) || !(v.you === null || isSeat(v.you)) || !isInt(v.round, 1, SNOW.maxRounds + 1) || !(v.winner === null || isSeat(v.winner))) return null
  const seats = perSeat(v.seats, parseSeat)
  const mine = v.pick === null ? null : parsePick(v.pick)
  const last = v.last === null ? null : parseRound(v.last)
  if (!seats || (v.pick !== null && !mine) || (v.last !== null && !last)) return null
  return { you: v.you, round: v.round, seats, pick: mine, last, winner: v.winner }
}

/** `seat`'s view of the state (null: a spectator's): its own pick, and of the others only that they picked. */
export const viewSnowFight = (s: SnowState, seat: number | null): SnowView => ({
  you: seat,
  round: s.round,
  seats: s.seats.map((x) => ({ hearts: x.hearts, balls: x.balls, tired: x.tired, chose: x.pick !== null })),
  pick: seat === null ? null : (s.seats[seat]?.pick ?? null),
  last: s.last,
  winner: s.winner,
})

/**
 * The Guerra de Neve's rules: an open table of 4 where every seat moves at
 * once (`together`). The turn clock covers the last round's reveal on the
 * screen too, and the bots lock in after it, one after the other.
 */
export const snowFightRules: TableRules<SnowState, SnowPick, SnowView> = {
  seats: SNOW.seats,
  open: { turnMs: 14_000, botMs: 3_000, together: { stagger: 450 } },
  start: startSnowFight,
  parseMove: parsePick,
  play: pick,
  pending,
  result: (s) => (s.winner !== null ? { winner: s.winner, forfeit: null } : null),
  view: viewSnowFight,
  parseView: parseSnowFight,
  bot: (s, seat, seed) => botPick(viewSnowFight(s, seat), seat, seed),
  live: (s, seat) => standing(s.seats[seat] ?? { hearts: 0 }),
}
