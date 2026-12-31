import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NO_RANKS } from '../../src/game/meta'
import { RULES_VERSION, startRecording, type Replay, type ReplayStart, type Resimulated } from '../../src/game/replay'
import { FROZEN_RULES, FROZEN_URL, isSim, judge, played } from './sims'

/**
 * The guard for a missed `npm run rules:freeze`: the API must ship the
 * simulator of the rules right before its own, and only that one, or a bump
 * would refuse every run that straddles its deploy again.
 */
describe('the frozen simulator', () => {
  const FIX = `RULES_VERSION is ${RULES_VERSION}: run \`npm run rules:freeze\` to bundle the rules ${RULES_VERSION - 1} simulator into server/sims`

  it('is the previous rules, alone in server/sims', () => {
    const shipped = readdirSync(new URL('.', FROZEN_URL)).filter((f) => f.endsWith('.mjs'))
    expect(shipped, FIX).toEqual([`rules-${RULES_VERSION - 1}.mjs`])
  })

  it('plays by the rules its name says', async () => {
    const mod: unknown = await import(FROZEN_URL.href)
    expect(isSim(mod, FROZEN_RULES), FIX).toBe(true)
  })
})

/** Natal 2026: a Christmas run is a run input the API holds to the day the run started (`christmasFits`). */
describe('a Christmas run judged', () => {
  const start: ReplayStart = { seed: 3, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, christmas: '2026-12-24', bag: [], view: { w: 480, h: 270 } }
  const replay: unknown = JSON.parse(JSON.stringify(startRecording(start).replay))
  const judgedAt = async (iso: string) => (await judge({ id: 'x', replay, rules: RULES_VERSION, startedAt: Date.parse(iso) })).judged

  it('is refused outside its day and outside the event', async () => {
    expect(await judgedAt('2026-12-10T15:00:00Z')).toEqual({ kind: 'unfit', why: 'christmas' })
    expect(await judgedAt('2026-12-20T15:00:00Z')).toEqual({ kind: 'unfit', why: 'christmas' })
    expect(await judgedAt('2027-01-02T15:00:00Z')).toEqual({ kind: 'unfit', why: 'christmas' })
    expect(await judgedAt('2026-07-01T15:00:00Z')).toEqual({ kind: 'unfit', why: 'christmas' })
  })

  it('is played again on its day (or right after midnight), ending with the presents it collected', async () => {
    for (const at of ['2026-12-24T15:00:00Z', '2026-12-25T04:00:00Z']) {
      const judged = await judgedAt(at)
      expect(judged.kind).toBe('played')
      if (judged.kind === 'played') expect(judged.result.presents).toBe(0)
    }
  })

  it('leaves any other run as it was judged before', async () => {
    const { christmas: _day, ...plain } = start
    const judged = (await judge({ id: 'y', replay: JSON.parse(JSON.stringify(startRecording(plain).replay)), rules: RULES_VERSION, startedAt: Date.parse('2026-12-24T15:00:00Z') })).judged
    expect(judged.kind).toBe('played')
    if (judged.kind === 'played') expect('presents' in judged.result).toBe(false)
  })
})

/** The Move Deleter (`eraseMove`): an `erase` event the API reads with this build's simulator, which refuses one the run can't make. */
describe('a replay with the Move Deleter judged', () => {
  const start: ReplayStart = { seed: 7, starter: 'charmander', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }
  const at = Date.parse('2026-12-14T15:00:00Z')
  const replayWith = (events: unknown[]) => ({ ...JSON.parse(JSON.stringify(startRecording(start).replay)), moves: [0, 60], events })
  const judged = async (events: unknown[], rules = RULES_VERSION) => (await judge({ id: 'z', replay: replayWith(events), rules, startedAt: at })).judged

  it('plays one the run can’t make (the opening draft, before 10:00) as if it never came', async () => {
    const pick = [0, 'offer', 0]
    expect(await judged([[0, 'erase', 0], pick])).toEqual(await judged([pick]))
    expect((await judged([[0, 'erase', 0], pick])).kind).toBe('played')
  })

  it('refuses a malformed one', async () => {
    expect(await judged([[0, 'erase', 9]])).toEqual({ kind: 'unjudged' })
    expect(await judged([[0, 'erase']])).toEqual({ kind: 'unjudged' })
  })
})

/** A simulator frozen before it said when Mewtwo fell (`Resimulated.won`) still times the win for the fastest win boards. */
describe('when a run beat Mewtwo, by a simulator that doesn’t say', () => {
  const start: ReplayStart = { seed: 5, starter: 'squirtle', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 } }
  const replay = (ticks: number, events: Replay['events'] = []): Replay => ({ rules: RULES_VERSION - 1, start, moves: [0, ticks], events })
  const WIN = 55_000
  /** Mewtwo falls at tick `WIN` in it, and only an `endless` event plays on. */
  const old = {
    resimulate: (r: Replay): Resimulated => {
      const ticks = r.moves[1]!
      const on = r.events.some((e) => e[1] === 'endless')
      return { time: (on ? ticks : Math.min(ticks, WIN)) / 60, kills: 1, level: 1, branch: null, phase: on ? 'gameover' : ticks >= WIN ? 'victory' : 'gameover', stuck: false }
    },
  }

  it('reads it off the victory screen, or off the replay up to where endless mode began', () => {
    expect(played(old, replay(WIN)).won).toBe(WIN / 60)
    const endless = played(old, replay(WIN + 9000, [[WIN, 'endless']]))
    expect([endless.won, endless.time]).toEqual([WIN / 60, (WIN + 9000) / 60])
  })

  it('reads none on a defeat', () => {
    expect(played(old, replay(20_000))).not.toHaveProperty('won')
  })
})
