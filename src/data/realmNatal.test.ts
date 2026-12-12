import { describe, expect, it } from 'vitest'
import { isChristmasDay, isChristmasNight, isWinterDay } from '../game/christmas'
import { addDays, brasiliaDay } from '../game/day'
import { CHRISTMAS } from './christmas'
import { REALM_ROOMS } from './realmMap'
import { NATAL_SNOM, NATAL_TREE, REALM_NATAL_DAYS, realmNatalAt, realmNightAt, realmWinterAt } from './realmNatal'

describe('Natal in the Poké Realm', () => {
  it('keeps the event\'s days the relay reads to the calendar', () => {
    expect(REALM_NATAL_DAYS).toEqual({ from: CHRISTMAS.from, to: CHRISTMAS.to, grace: CHRISTMAS.grace, night: CHRISTMAS.phases.night })
  })

  it('reads the same Brasília day as the game, hour by hour', () => {
    const start = Date.parse(`${addDays(CHRISTMAS.teaser, -2)}T00:00:00Z`)
    const end = Date.parse(`${addDays(CHRISTMAS.grace, 3)}T00:00:00Z`)
    for (let now = start; now < end; now += 3_600_000) {
      const day = brasiliaDay(new Date(now))
      expect([now, realmWinterAt(now), realmNatalAt(now), realmNightAt(now)]).toEqual([now, isWinterDay(day), isChristmasDay(day), isChristmasNight(day)])
    }
  })

  it('stands the tree in the fountain\'s basin, its spot on free ground in front', () => {
    const basin = REALM_ROOMS.plaza.solid.find((s) => s.kind === 'oval' && s.x === NATAL_TREE.foot.x && s.y + s.ry === NATAL_TREE.foot.y)
    expect(basin).toBeDefined()
    const { at } = NATAL_TREE.spot
    const blocked = REALM_ROOMS.plaza.solid.some((s) => (s.kind === 'rect' ? at.x >= s.x && at.x < s.x + s.w && at.y >= s.y && at.y < s.y + s.h : ((at.x - s.x) / s.rx) ** 2 + ((at.y - s.y) / s.ry) ** 2 <= 1))
    expect(blocked).toBe(false)
    expect(NATAL_SNOM.room in REALM_ROOMS).toBe(true)
  })
})
