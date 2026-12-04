import { describe, expect, it } from 'vitest'
import { hourAt, hourPay, nextHour, REALM_EVENTS, REALM_HOUR_MS, REALM_ROTATION } from './realmEvents'

const at = (iso: string) => Date.parse(iso)

describe('the Hora do Realm', () => {
  it('runs for its window and not outside it', () => {
    expect(hourAt(at('2026-11-10T12:00:00Z'))).not.toBeNull()
    expect(hourAt(at('2026-11-10T12:14:59Z'))).not.toBeNull()
    expect(hourAt(at('2026-11-10T12:15:00Z'))).toBeNull()
    expect(hourAt(at('2026-11-10T11:59:59Z'))).toBeNull()
  })

  it('says the next window, crossing midnight', () => {
    const late = nextHour(at('2026-11-10T22:00:00Z'))
    expect(late.start).toBe(at('2026-11-11T00:00:00Z'))
    expect(late.end - late.start).toBe(REALM_HOUR_MS)
    const running = nextHour(at('2026-11-10T20:05:00Z'))
    expect(running.start).toBe(at('2026-11-10T20:00:00Z'))
  })

  it('rotates the kinds, so the same hour changes from day to day', () => {
    const kinds = ['10', '11', '12'].map((d) => hourAt(at(`2026-11-${d}T12:00:00Z`))!.kind)
    expect(new Set(kinds).size).toBe(REALM_ROTATION.length)
  })

  it('pays double only for the running hour’s games', () => {
    const now = at('2026-11-10T12:05:00Z')
    const { kind } = hourAt(now)!
    const game = REALM_EVENTS[kind].games[0]!
    expect(hourPay(game, now)).toBe(2)
    expect(hourPay('fishing', at('2026-11-10T13:00:00Z'))).toBe(1)
  })

  it('adds the Nevasca on Natal\'s days only, beside the usual three', () => {
    expect(hourAt(at('2026-12-12T15:05:00Z'))?.kind).toBe('blizzard')
    expect(hourAt(at('2026-12-28T23:05:00Z'))?.kind).toBe('blizzard')
    // The opening day starts at 03:00 UTC (midnight in Brasília), and the last one ends there.
    expect(hourAt(at('2026-12-11T23:05:00Z'))).toBeNull()
    expect(hourAt(at('2026-12-29T15:05:00Z'))).toBeNull()
    expect(hourAt(at('2026-11-10T15:05:00Z'))).toBeNull()
    // The three keep their kinds whether the event is on or not.
    for (const hour of ['00', '12', '20']) expect(REALM_ROTATION).toContain(hourAt(at(`2026-12-20T${hour}:05:00Z`))!.kind)
    expect(nextHour(at('2026-12-20T13:00:00Z'))).toMatchObject({ kind: 'blizzard', start: at('2026-12-20T15:00:00Z') })
    expect(nextHour(at('2026-11-20T13:00:00Z')).start).toBe(at('2026-11-20T20:00:00Z'))
  })
})
