import { describe, expect, it } from 'vitest'
import { GAME_SPECIES } from '../data/species'
import { gameDex, secretSpecies } from '../site/pokedex'
import { markCaught, markDefeated, markSeen, type Pokedex } from './dex'
import { DEX_MILESTONE_TOTAL, DEX_MILESTONES, milestoneGiftId, milestoneGifts, milestoneNeed, milestoneProgress } from './dexMilestones'
import { EVENT_DEX } from './dexRegions'
import { gameGifts, gameGiftsApplied, isGameGift } from './gameGifts'
import { applyGift, keepGiven } from './gifts'
import { EMPTY_SAVE, parseSaveData, type Save } from './meta'
import { answeredSave, applyPush, mergeSaves, type Stored } from './sync'

const REGULAR = [...GAME_SPECIES].filter((n) => !EVENT_DEX.has(n)).sort((a, b) => a - b)

/** A Pokédex with the first `n` entries caught. */
const catching = (n: number): Pokedex => REGULAR.slice(0, n).reduce<Pokedex>((dex, s) => markCaught(markDefeated(dex, s), s), {})

const withCaught = (n: number, patch: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, dex: catching(n), ...patch })

const [ten, quarter, half, most, all] = DEX_MILESTONES

/** Opens every milestone gift waiting. */
const openAll = (save: Save): Save =>
  milestoneGifts(save).reduce((s, g) => {
    const out = applyGift(s, g)
    if (out.status !== 'applied') throw new Error(out.status)
    return out.save
  }, save)

/** What the gifts gave, counted: ₽, Lures, Quick Incubators and the title. */
const paid = (s: Save) => ({ wallet: s.wallet, lures: s.bag.lure.got, quick: s.incubator.quick.got, titles: s.titles.filter((t) => t === 'dexMaster').length })

const PAID_ONCE = { wallet: 60_000, lures: 3, quick: 3, titles: 1 }

const overNetwork = (s: Save): Record<string, unknown> => JSON.parse(JSON.stringify(s))

/** The API's answer to a push, as `server/src/app.ts` and `db.ts` do: parse, apply, keep what gifts brought. */
const api = (stored: Stored | null, save: Save, base: number | null, build: number | null = null): Stored & { merged: boolean } => {
  const out = applyPush(stored, { save: parseSaveData(overNetwork(save)), base, build })
  return { ...out, save: keepGiven(out.save, gameGiftsApplied(out.save)) }
}

/** What a build from before the milestones makes of a save: the title isn't one it knows. */
const before = (s: Save): Save => ({ ...s, titles: s.titles.filter((t) => t !== 'dexMaster'), title: s.title === 'dexMaster' ? null : s.title })

describe('the National Dex’s catch milestones', () => {
  it('ask for 10, 25, 50, 75 and 100% of every entry but the event Pokémon', () => {
    expect(DEX_MILESTONE_TOTAL).toBe(REGULAR.length)
    expect(DEX_MILESTONES.map((m) => m.percent)).toEqual([10, 25, 50, 75, 100])
    expect(milestoneNeed(all)).toBe(DEX_MILESTONE_TOTAL)
    for (const m of DEX_MILESTONES) {
      expect(milestoneNeed(m) / DEX_MILESTONE_TOTAL).toBeGreaterThanOrEqual(m.percent / 100)
      expect((milestoneNeed(m) - 1) / DEX_MILESTONE_TOTAL).toBeLessThan(m.percent / 100)
    }
  })

  it('count species caught, never only seen', () => {
    const seen: Save = { ...EMPTY_SAVE, dex: REGULAR.reduce(markSeen, {}) }
    expect(milestoneGifts(seen)).toEqual([])
    expect(milestoneGifts(withCaught(milestoneNeed(ten) - 1))).toEqual([])
    expect(milestoneGifts(withCaught(milestoneNeed(ten))).map((g) => g.id)).toEqual(['dex:caught:10'])
  })

  it('give who is already past some of them every late gift, once', () => {
    const late = withCaught(milestoneNeed(half) + 5)
    expect(milestoneGifts(late).map((g) => g.id)).toEqual([ten, quarter, half].map(milestoneGiftId))
    expect(gameGifts(late, '2026-12-28', '2026-12-28').filter((g) => g.reason?.kind === 'dexCaught')).toHaveLength(3)
    const opened = openAll(late)
    expect(paid(opened)).toEqual({ wallet: 10_000, lures: 3, quick: 3, titles: 0 })
    expect(milestoneGifts(opened)).toEqual([])
    expect(applyGift(opened, milestoneGifts(late)[1]!).status).toBe('claimed')
  })

  it('are the game’s own gifts, and the API keeps the title', () => {
    const save = openAll(withCaught(DEX_MILESTONE_TOTAL))
    expect(DEX_MILESTONES.every((m) => isGameGift(milestoneGiftId(m)))).toBe(true)
    expect(save.title).toBe('dexMaster')
    expect(keepGiven(save, gameGiftsApplied(save)).titles).toEqual(['dexMaster'])
    // The title without its gift came from an edited save.
    const edited: Save = { ...EMPTY_SAVE, titles: ['dexMaster'] }
    expect(keepGiven(edited, gameGiftsApplied(edited)).titles).toEqual([])
  })

  it('never pay again when the Pokédex grows past a milestone already paid', () => {
    // As if the total had grown: the gifts are applied, and the count is now short of every one but the first two.
    const paidBefore = { dex: catching(milestoneNeed(quarter) + 1), gifts: [ten, quarter, half].map(milestoneGiftId) }
    expect(milestoneGifts(paidBefore)).toEqual([])
    expect(milestoneProgress(paidBefore).next).toBe(most)
    const full = { dex: catching(DEX_MILESTONE_TOTAL - 1), gifts: DEX_MILESTONES.map(milestoneGiftId) }
    expect(milestoneProgress(full)).toEqual({ caught: DEX_MILESTONE_TOTAL - 1, next: null, waiting: 0 })
  })

  it('ask for the same on both sides of 22/12, when the Pokédex goes from 952 to 954 entries, so nobody is paid twice or skipped', () => {
    const [eve, after] = ['2026-12-21', '2026-12-22'] as const
    // The entries as the screen lists them those days: Kyurem's is out already, the Christmas Night's comes on the 22nd.
    expect(gameDex(secretSpecies('2026-12-17'))).toHaveLength(952)
    expect(gameDex(secretSpecies(after))).toHaveLength(954)
    const ids = (s: Save, day: string) => gameGifts(s, day, day).filter((g) => g.reason?.kind === 'dexCaught').map((g) => g.id)
    for (const m of DEX_MILESTONES) {
      const at = withCaught(milestoneNeed(m))
      // Reached before and not opened: still waiting after.
      expect(ids(at, eve)).toContain(milestoneGiftId(m))
      expect(ids(at, after)).toEqual(ids(at, eve))
      // Opened before: never again, the new entries caught or not.
      const opened = openAll(at)
      expect(ids(opened, after)).toEqual([])
      const more = [...EVENT_DEX].reduce((dex, n) => markCaught(markDefeated(dex, n), n), opened.dex)
      expect(ids({ ...opened, dex: more }, after).filter((id) => opened.gifts.includes(id))).toEqual([])
      // One short before, reached after: paid then.
      const short = withCaught(milestoneNeed(m) - 1)
      expect(ids(short, eve)).not.toContain(milestoneGiftId(m))
      expect(ids(withCaught(milestoneNeed(m)), after)).toContain(milestoneGiftId(m))
    }
  })

  it('tell the screen the next one and the gifts waiting', () => {
    expect(milestoneProgress(EMPTY_SAVE)).toEqual({ caught: 0, next: ten, waiting: 0 })
    expect(milestoneProgress(withCaught(milestoneNeed(ten)))).toEqual({ caught: milestoneNeed(ten), next: quarter, waiting: 1 })
  })
})

describe('a milestone’s gift across devices and versions', () => {
  const full = withCaught(DEX_MILESTONE_TOTAL)

  it('lands once when two devices of the account open it apart', () => {
    const start = api(null, full, null)
    const a = openAll(start.save)
    const b = openAll(start.save)
    const first = api(start, a, start.revision)
    const second = api(first, b, start.revision)
    expect(second.merged).toBe(true)
    expect(paid(second.save)).toEqual(PAID_ONCE)
    expect(milestoneGifts(second.save)).toEqual([])
    // Device A, back on line, takes the same.
    expect(paid(api(second, first.save, first.revision).save)).toEqual(PAID_ONCE)
  })

  it('lands once when one device already spent it', () => {
    const start = api(null, full, null)
    const opened = openAll(start.save)
    const used: Save = {
      ...opened,
      wallet: opened.wallet - 8_000,
      spent: opened.spent + 8_000,
      bag: { ...opened.bag, lure: { got: 3, used: 2 } },
      incubator: { ...opened.incubator, quick: { got: 3, used: 3 } },
    }
    const merged = api(api(start, used, start.revision), openAll(start.save), start.revision).save
    expect(merged.wallet + merged.spent).toBe(60_000)
    expect(merged.bag.lure).toEqual({ got: 3, used: 2 })
    expect(merged.incubator.quick).toEqual({ got: 3, used: 3 })
  })

  it('lands once when a push is sent again', () => {
    const start = api(null, full, null)
    const opened = openAll(start.save)
    const once = api(start, opened, start.revision)
    // The answer was lost: the same push, from the same old revision.
    const twice = api(once, opened, start.revision)
    expect(paid(twice.save)).toEqual(PAID_ONCE)
    expect(milestoneGifts(twice.save)).toEqual([])
  })

  it('opens offline and lands once when the device syncs later', () => {
    const start = api(null, full, null)
    const offline = openAll(start.save)
    // Meanwhile another device pushed without opening anything.
    const other = api(start, { ...start.save, partner: 'squirtle' }, start.revision)
    const synced = api(other, offline, start.revision)
    expect(paid(synced.save)).toEqual(PAID_ONCE)
    expect(milestoneGifts(synced.save)).toEqual([])
  })

  it('lands once when a guest’s save joins an account, whoever opened it', () => {
    const opened = openAll(full)
    // A new account takes the guest's save as it is.
    expect(paid(api(null, opened, null).save)).toEqual(PAID_ONCE)
    for (const [account, guest] of [[opened, full], [full, opened], [opened, opened]] as const) {
      const joined = api(api(null, account, null), guest, null)
      expect(paid(joined.save)).toEqual(PAID_ONCE)
      expect(milestoneGifts(joined.save)).toEqual([])
    }
    // Two halves of a Pokédex that only together reach a milestone: its gift waits, once.
    const [left, right] = [catching(60), REGULAR.slice(60, 120).reduce<Pokedex>((dex, s) => markCaught(markDefeated(dex, s), s), {})]
    expect(milestoneGifts(mergeSaves({ ...EMPTY_SAVE, dex: left }, { ...EMPTY_SAVE, dex: right })).map((g) => g.id)).toEqual([milestoneGiftId(ten)])
  })

  it('keeps the title with an API from before the milestones, and never pays again', () => {
    const opened = openAll(full)
    const old = applyPush(null, { save: before(opened), base: null, build: null })
    // What the old API stores and answers: the gift's id without its title.
    const raw = overNetwork(old.save)
    expect(raw.titles).toEqual([])
    const device = answeredSave(raw, parseSaveData(raw), opened)
    expect(paid(device)).toEqual(PAID_ONCE)
    expect(milestoneGifts(device)).toEqual([])
    // The new API reads the stored save: the title is back and kept.
    const updated = api({ save: parseSaveData(raw), revision: old.revision, build: null }, device, old.revision)
    expect(updated.merged).toBe(false)
    expect(paid(updated.save)).toEqual(PAID_ONCE)
  })

  it('keeps what the account has when a site from before the milestones pushes', () => {
    const stored = api(null, openAll(full), null, 2000)
    const pushed = api(stored, before(stored.save), stored.revision, 1000)
    expect(paid(pushed.save)).toEqual(PAID_ONCE)
    expect(milestoneGifts(pushed.save)).toEqual([])
  })
})
