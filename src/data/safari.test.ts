import { describe, expect, it } from 'vitest'
import { HATCHLINGS, type HatchlingId } from './hatchlings'
import { CONTEST_POOL, HABITAT_REWARDS, SAFARI_FAMILIES, SAFARI_GATED, SAFARI_HABITAT_IDS, SAFARI_HABITATS, SAFARI_ONLY, WINTER_VISITORS, habitatDone, habitatDexDone, habitatListed, habitatOnly, habitatPool, habitatResidents, lackingFamilies, markLacking, openGated, poolAt, safariEntry, sessionPool, whenAbout, winterStay, winterVisitors } from './safari'
import { CHRISTMAS } from './christmas'
import { familyShown } from '../game/eventFamilies'
import { addDays, weekStart } from '../game/day'
import { shareOf } from '../realm/games/safari.rules'
import { regionFamilies, regionOfWeek } from '../game/travel'

const WEEK = '2026-11-16'
/** A day of that week, before Natal: the winter families aren't anywhere yet. */
const DAY = '2026-11-18'

const SEASON_ONE: readonly HatchlingId[] = ['snom', 'joltik', 'applin', 'hatenna', 'salandit', 'darumaka', 'wimpod', 'finizen', 'pawniard', 'frigibax']

describe('who the Safari holds', () => {
  it('has at least four habitats, each with its Safari-only families and a real pool', () => {
    expect(SAFARI_HABITAT_IDS.length).toBeGreaterThanOrEqual(4)
    for (const habitat of SAFARI_HABITAT_IDS) {
      const pool = habitatPool(habitat, WEEK, DAY)
      expect(pool.length).toBeGreaterThan(8)
      expect(pool.filter((e) => e.rarity === 'special').map((e) => e.family)).toEqual(habitatOnly(habitat, DAY))
    }
  })

  it('brings every Safari-only family (the gated ones once opened) and every Season 1 egg family', () => {
    const open = openGated(() => true)
    const everywhere = new Set(SAFARI_HABITAT_IDS.flatMap((h) => habitatPool(h, WEEK, DAY, open).map((e) => e.family)))
    for (const id of [...SAFARI_ONLY.filter((id) => !(WINTER_VISITORS as readonly HatchlingId[]).includes(id)), ...SEASON_ONE]) expect(everywhere).toContain(id)
  })

  it('never holds a family promised elsewhere or tied to another source', () => {
    for (const id of SAFARI_FAMILIES) {
      if ((SAFARI_ONLY as readonly string[]).includes(id)) continue
      expect(['common', 'rare', 'ultra']).toContain(HATCHLINGS[id].egg)
    }
    for (const promised of ['munchlax', 'togepi', 'gastly', 'noibat', 'dratini']) expect(SAFARI_FAMILIES).not.toContain(promised)
  })

  it("brings the week's trip into every habitat, and only that region's families", () => {
    for (const habitat of SAFARI_HABITAT_IDS) {
      const pool = habitatPool(habitat, WEEK, DAY).map((e) => e.family)
      for (const id of regionFamilies('alola')) expect(pool).toContain(id)
      for (const id of regionFamilies('galar')) expect(pool).not.toContain(id)
    }
    expect(habitatPool('meadow', '2026-11-23', '2026-11-25').map((e) => e.family)).toContain('meowthGalar')
  })

  it('leaves out what the account has hatched or has waiting as a gift', () => {
    const lacking = lackingFamilies({ snom: { shiny: false } }, ['joltik'], DAY).map((e) => e.family)
    expect(lacking).not.toContain('snom')
    expect(lacking).not.toContain('joltik')
    expect(lacking).toContain('applin')
  })
})

describe('day and night', () => {
  it('gives every habitat night owls and early birds, and dawn and dusk both', () => {
    for (const habitat of SAFARI_HABITAT_IDS) {
      const day = new Set(poolAt(habitat, 'day', WEEK, DAY).map((e) => e.family))
      const night = new Set(poolAt(habitat, 'night', WEEK, DAY).map((e) => e.family))
      expect([...night].some((f) => !day.has(f))).toBe(true)
      for (const f of day) expect(whenAbout(f)).not.toBe('night')
      for (const f of night) expect(whenAbout(f)).not.toBe('day')
      const dusk = new Set(poolAt(habitat, 'dusk', WEEK, DAY).map((e) => e.family))
      for (const f of [...day, ...night]) expect(dusk).toContain(f)
      expect(poolAt(habitat, 'night', WEEK, DAY).filter((e) => e.rarity === 'special').length).toBeGreaterThanOrEqual(1)
    }
  })

  it("lists in each Pokédex everyone met there at any hour, but the week's trip's visitors", () => {
    const trip = new Set(regionFamilies(regionOfWeek(WEEK)))
    for (const habitat of SAFARI_HABITAT_IDS) {
      const dex = new Set(habitatResidents(habitat, DAY).map((e) => e.family))
      for (const part of ['dawn', 'day', 'dusk', 'night'] as const) for (const e of poolAt(habitat, part, WEEK, DAY)) if (!trip.has(e.family)) expect(dex).toContain(e.family)
      for (const f of trip) expect(dex.has(f)).toBe(false)
      expect(dex.size).toBe(habitatResidents(habitat, DAY).length)
    }
  })

  it('fills the contest with Bug types only', () => {
    expect(CONTEST_POOL.length).toBeGreaterThanOrEqual(5)
    for (const e of CONTEST_POOL) expect(e.types).toContain('bug')
  })
})

describe('the Safari-only families behind a legend', () => {
  it('keeps Phione out of the cove, its Pokédex and the guarantee until Manaphy is owned', () => {
    expect(SAFARI_GATED.phione).toBe('manaphy')
    const shut = openGated(() => false)
    const open = openGated((legend) => legend === 'manaphy')
    expect(habitatPool('cove', WEEK, DAY, shut).map((e) => e.family)).not.toContain('phione')
    expect(habitatPool('cove', WEEK, DAY, open).map((e) => e.family)).toContain('phione')
    expect(habitatResidents('cove', DAY).map((e) => e.family)).not.toContain('phione')
    expect(lackingFamilies({}, [], DAY, shut).map((e) => e.family)).not.toContain('phione')
    expect(lackingFamilies({}, [], DAY, open).map((e) => e.family)).toContain('phione')
  })
})

describe('completing a habitat', () => {
  it('stays completed once its gifts went out, however many residents joined since', () => {
    const all = habitatResidents('meadow', DAY).map((e) => e.family)
    expect(habitatDone('meadow', all.slice(1), [], DAY)).toBe(false)
    expect(habitatDone('meadow', all.slice(1), ['meadow'], DAY)).toBe(true)
    expect(habitatDexDone('meadow', all, DAY)).toBe(true)
  })

  it('rewards every habitat with its title and a shiny of its first exclusive, and the cove with the Manaphy Egg', () => {
    for (const habitat of SAFARI_HABITAT_IDS) {
      const kinds = HABITAT_REWARDS[habitat].map((c) => c.kind)
      expect(kinds).toContain('title')
      expect(HABITAT_REWARDS[habitat]).toContainEqual({ kind: 'shinyHatch', family: SAFARI_HABITATS[habitat].only[0] })
    }
    expect(HABITAT_REWARDS.cove).toContainEqual({ kind: 'legend', legend: 'manaphy' })
  })

  it('marks only the Safari-only families the account lacks', () => {
    const marked = markLacking(habitatPool('cove', WEEK, DAY), (id) => id === 'lapras' || id === 'snom')
    expect(marked.find((e) => e.family === 'lapras')?.lacking).toBe(true)
    expect(marked.filter((e) => e.lacking).map((e) => e.family)).toEqual(['lapras'])
  })
})

describe("Natal's winter visitors", () => {
  const BEFORE = addDays(CHRISTMAS.from, -1)
  const EVENT = '2026-12-20'
  const GRACE = CHRISTMAS.grace
  const AFTER = addDays(CHRISTMAS.grace, 1)
  const LATER = '2027-06-15'
  const families = (habitat: (typeof SAFARI_HABITAT_IDS)[number], day: string) => poolAt(habitat, 'dusk', weekStart(day), day).map((e) => e.family)

  it('are away before the opening, visit from it through the grace and are home after', () => {
    expect([BEFORE, CHRISTMAS.from, EVENT, GRACE, AFTER, LATER].map(winterStay)).toEqual(['away', 'visiting', 'visiting', 'visiting', 'home', 'home'])
    expect(winterVisitors(EVENT)).toEqual(WINTER_VISITORS)
    expect(winterVisitors(AFTER)).toEqual([])
  })

  it('are nowhere before Natal opens: no pool, Pokédex, exclusives list nor guarantee holds them', () => {
    for (const habitat of SAFARI_HABITAT_IDS) {
      for (const id of WINTER_VISITORS) {
        expect(families(habitat, BEFORE)).not.toContain(id)
        expect(habitatResidents(habitat, BEFORE).map((e) => e.family)).not.toContain(id)
        expect(habitatListed(habitat, BEFORE)).not.toContain(id)
      }
    }
    for (const id of WINTER_VISITORS) expect(lackingFamilies({}, [], BEFORE).map((e) => e.family)).not.toContain(id)
  })

  it('visit every habitat on the event’s days and its grace, as rare as the trip’s visitors', () => {
    for (const day of [CHRISTMAS.from, EVENT, GRACE]) {
      for (const habitat of SAFARI_HABITAT_IDS) {
        const pool = poolAt(habitat, 'day', weekStart(day), day)
        for (const id of WINTER_VISITORS) expect(pool.filter((e) => e.family === id)).toEqual([{ ...safariEntry(id, day), rarity: 'common' }])
        // On their visit they're nobody's exclusives: the cove's own stay Lapras's.
        expect(habitatPool(habitat, weekStart(day), day).filter((e) => e.rarity === 'special').map((e) => e.family)).toEqual(habitatOnly(habitat, day))
        expect(habitatListed(habitat, day).some((id) => (WINTER_VISITORS as readonly HatchlingId[]).includes(id))).toBe(false)
      }
    }
  })

  it('live in the cove alone once the grace is over, as its exclusives', () => {
    for (const day of [AFTER, LATER]) {
      for (const habitat of SAFARI_HABITAT_IDS) {
        const here = families(habitat, day).filter((id) => (WINTER_VISITORS as readonly HatchlingId[]).includes(id))
        expect(here).toEqual(habitat === 'cove' ? [...WINTER_VISITORS] : [])
      }
      expect(habitatOnly('cove', day)).toEqual(['lapras', ...WINTER_VISITORS])
      for (const id of WINTER_VISITORS) expect(safariEntry(id, day).rarity).toBe('special')
      expect(lackingFamilies({}, [], day).map((e) => e.family)).toEqual(expect.arrayContaining([...WINTER_VISITORS]))
    }
  })

  it('count in the cove’s Pokédex from the opening on, and never where they only visit', () => {
    for (const day of [CHRISTMAS.from, EVENT, GRACE, AFTER, LATER]) {
      for (const habitat of SAFARI_HABITAT_IDS) {
        const dex = habitatResidents(habitat, day).map((e) => e.family)
        for (const id of WINTER_VISITORS) expect(dex.includes(id)).toBe(habitat === 'cove')
        expect(new Set(dex).size).toBe(dex.length)
      }
    }
    // The other habitats' Pokédex is what it was before the event (but for Bonsly's line, a Rare Egg family that came to the ridge with it).
    for (const habitat of SAFARI_HABITAT_IDS.filter((h) => h !== 'cove')) expect(habitatResidents(habitat, EVENT).filter((e) => e.family !== 'bonsly')).toEqual(habitatResidents(habitat, BEFORE))
  })

  it('leave a cove completed before them completed, and ask a cove still open for the three', () => {
    const before = habitatResidents('cove', BEFORE).map((e) => e.family)
    expect(habitatDexDone('cove', before, BEFORE)).toBe(true)
    for (const day of [EVENT, AFTER]) {
      expect(habitatDexDone('cove', before, day)).toBe(false)
      expect(habitatDone('cove', before, [], day)).toBe(false)
      expect(habitatDone('cove', before, ['cove'], day)).toBe(true)
      expect(habitatDone('cove', [...before, ...WINTER_VISITORS], [], day)).toBe(true)
    }
    // A meadow full before the event is full on it: its visitors ask nothing of its Pokédex.
    const meadow = habitatResidents('meadow', BEFORE).map((e) => e.family)
    expect(habitatDexDone('meadow', meadow, EVENT)).toBe(true)
  })

  it('keeps the contest and every pool outside the winter what they were', () => {
    for (const e of CONTEST_POOL) expect(WINTER_VISITORS as readonly HatchlingId[]).not.toContain(e.family)
    expect(sessionPool('contest', 'meadow', 'day', weekStart(EVENT), EVENT)).toEqual([...CONTEST_POOL])
    // Before the opening a pool is the residents and the trip, entry for entry as it was.
    for (const habitat of SAFARI_HABITAT_IDS) {
      const pool = habitatPool(habitat, weekStart(BEFORE), BEFORE)
      expect(pool.filter((e) => e.rarity === 'special').map((e) => e.family)).toEqual((SAFARI_HABITATS[habitat].only as readonly HatchlingId[]).filter((id) => SAFARI_GATED[id] === undefined && !(WINTER_VISITORS as readonly HatchlingId[]).includes(id)))
    }
  })

  it('shows on the board at the shares the dice use, the visitors a real share of every habitat', () => {
    for (const habitat of SAFARI_HABITAT_IDS) {
      const shares = shareOf(poolAt(habitat, 'day', weekStart(EVENT), EVENT), [])
      expect(shares.reduce((sum, e) => sum + e.share, 0)).toBeCloseTo(1, 9)
      const visit = shares.filter((e) => (WINTER_VISITORS as readonly HatchlingId[]).includes(e.family))
      expect(visit).toHaveLength(WINTER_VISITORS.length)
      // Each weighs what a common family does, twice one of the trip's visitors.
      const trip = shares.find((e) => regionFamilies(regionOfWeek(weekStart(EVENT))).includes(e.family))!
      for (const e of visit) expect(e.share).toBeCloseTo(trip.share * 2, 9)
      // Together they're met about once a session (8 encounters).
      const together = visit.reduce((sum, e) => sum + e.share, 0)
      expect(together).toBeGreaterThan(0.04)
      expect(together).toBeLessThan(0.3)
    }
  })

  it('stay listed for who lacks them after the event, unlike its own families', () => {
    for (const id of WINTER_VISITORS) {
      expect(familyShown(id, false, BEFORE)).toBe(false)
      expect(familyShown(id, false, EVENT)).toBe(true)
      expect(familyShown(id, false, LATER)).toBe(true)
    }
    expect(familyShown('chingling', false, LATER)).toBe(false)
  })
})

describe('a regular egg family that came later (Bonsly’s line, the Rare Egg’s since Natal 2026 opened)', () => {
  const BEFORE = addDays(CHRISTMAS.from, -1)
  const AFTER = addDays(CHRISTMAS.grace, 30)
  const families = (pool: readonly { family: HatchlingId }[]) => pool.map((e) => e.family)

  it('is nowhere in the Safari before its day', () => {
    for (const habitat of SAFARI_HABITAT_IDS) {
      for (const part of ['dawn', 'day', 'dusk', 'night'] as const) expect(families(poolAt(habitat, part, weekStart(BEFORE), BEFORE))).not.toContain('bonsly')
      expect(families(habitatResidents(habitat, BEFORE))).not.toContain('bonsly')
    }
    expect(families(lackingFamilies({}, [], BEFORE))).not.toContain('bonsly')
  })

  it('lives in the ridge from its day on, as rare as its egg, for good', () => {
    for (const day of [CHRISTMAS.from, CHRISTMAS.grace, AFTER]) {
      expect(poolAt('ridge', 'day', weekStart(day), day).find((e) => e.family === 'bonsly')?.rarity).toBe('rare')
      expect(families(habitatResidents('ridge', day))).toContain('bonsly')
      expect(families(lackingFamilies({}, [], day))).toContain('bonsly')
      for (const habitat of SAFARI_HABITAT_IDS.filter((h) => h !== 'ridge')) expect(families(habitatResidents(habitat, day))).not.toContain('bonsly')
    }
  })

  it('leaves a ridge Pokédex whose gift went out completed', () => {
    const ridge = families(habitatResidents('ridge', BEFORE))
    expect(habitatDexDone('ridge', ridge, BEFORE)).toBe(true)
    expect(habitatDexDone('ridge', ridge, CHRISTMAS.from)).toBe(false)
    expect(habitatDone('ridge', ridge, ['ridge'], CHRISTMAS.from)).toBe(true)
  })
})
