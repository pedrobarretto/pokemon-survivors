import { describe, expect, it } from 'vitest'
import { createRng, weightedPick, type Rng } from '../engine/rng'
import { HATCHLING_IDS, HATCHLINGS, PLAYABLE } from '../data/hatchlings'
import type { EvolutionStage } from '../data/starters'
import { POKE_TYPES } from '../data/types'
import { CHRISTMAS } from '../data/christmas'
import { MYTHICALS } from '../data/waves'
import manifest from '../data/sprites.generated.json'
import { regionOf } from '../site/pokedex'
import {
  bossEggSource,
  depositEggs,
  EGG_SOURCES,
  EGG_TIERS,
  EGGS,
  freshShinies,
  grantEgg,
  guaranteedNew,
  hatchEgg,
  hatchOdds,
  hatchPool,
  isUnlocked,
  mergeEggPity,
  parseEggPity,
  parseEggs,
  parseHatched,
  pityShown,
  rollEgg,
  type Egg,
} from './eggs'
import { previousDay } from './day'
import { dexStatus } from './dex'
import { starterStats } from './leveling'
import { EMPTY_SAVE, parseSave, type Save } from './meta'

const ready = (tier: Egg['tier']): Egg => ({ tier, steps: EGG_TIERS[tier].steps })
const withEggs = (eggs: Egg[], extra: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, eggs, ...extra })

describe('egg drops', () => {
  it('stop at the per-run cap, even for a sure source', () => {
    const rng = createRng(1)
    const found = Array.from({ length: EGGS.perRun }, () => ({ tier: 'common' as const, at: 0 }))
    expect(rollEgg(rng, 'final', { found, lucky: true, boost: 1 })).toBeNull()
    expect(rollEgg(rng, 'final', { found: [], lucky: false, boost: 1 })).not.toBeNull()
  })

  it('never miss for a player who never had an egg', () => {
    for (let seed = 0; seed < 50; seed++) expect(rollEgg(createRng(seed), 'chest', { found: [], lucky: true, boost: 1 })).not.toBeNull()
  })

  it('drop about twice as often with an Incense', () => {
    const drops = (boost: number) => {
      const rng = createRng(11)
      return Array.from({ length: 4000 }, () => rollEgg(rng, 'chest', { found: [], lucky: false, boost })).filter((e) => e !== null).length
    }
    expect(drops(2) / drops(1)).toBeGreaterThan(1.8)
    expect(drops(2) / drops(1)).toBeLessThan(2.2)
  })

  it('only give the tiers a source lists', () => {
    const rng = createRng(7)
    for (let i = 0; i < 200; i++) expect(['rare', 'ultra']).toContain(rollEgg(rng, 'rift', { found: [], lucky: true, boost: 1 }))
  })

  it('give rift legendaries, Arceus, Mewtwo and the mythicals their own rule', () => {
    expect(bossEggSource('onix')).toBe('boss')
    expect(bossEggSource('raikou')).toBe('boss')
    expect(bossEggSource('kyogre')).toBe('rift')
    expect(bossEggSource('deoxys')).toBe('rift')
    expect(bossEggSource('arceus')).toBe('reaper')
    expect(bossEggSource('mewtwo')).toBe('final')
    for (const id of MYTHICALS) expect(bossEggSource(id)).toBe('final')
  })
})

describe('incubator', () => {
  it('walks every incubating egg, capped at its hatch distance', () => {
    const { save } = depositEggs(withEggs([{ tier: 'common', steps: 1900 }, { tier: 'ultra', steps: 0 }]), 500, [])
    expect(save.eggs).toEqual([{ tier: 'common', steps: 2000 }, { tier: 'ultra', steps: 500 }])
  })

  it('fills free slots with new eggs, puts the next ones in line and pays out the ones past it in ₽', () => {
    const line = Array.from({ length: EGGS.queue - 1 }, (): Egg => ({ tier: 'common', steps: 0 }))
    const { save, converted, refund } = depositEggs(withEggs([ready('common'), ready('common')], { wallet: 10, eggQueue: [] }), 0, [
      { tier: 'rare', steps: 120 },
      ...line,
      { tier: 'fossil', steps: 0 },
      { tier: 'ultra', steps: 0 },
    ])
    expect(save.eggs).toEqual([ready('common'), ready('common'), { tier: 'rare', steps: 120 }])
    expect(save.eggQueue).toEqual([...line, { tier: 'fossil', steps: 0 }])
    expect(converted).toEqual(['ultra'])
    expect(save.wallet).toBe(10 + EGG_TIERS.ultra.refund)
    expect(refund).toBe(EGG_TIERS.ultra.refund)
  })

  it('walks only the eggs in a slot, and keeps the eggs already in line ahead of new ones', () => {
    const full = [{ tier: 'common', steps: 0 }, { tier: 'common', steps: 0 }, { tier: 'common', steps: 0 }] satisfies Egg[]
    const { save } = depositEggs(withEggs(full, { eggQueue: [{ tier: 'ultra', steps: 0 }] }), 100, [{ tier: 'rare', steps: 30 }])
    expect(save.eggs.map((e) => e.steps)).toEqual([100, 100, 100])
    expect(save.eggQueue).toEqual([{ tier: 'ultra', steps: 0 }, { tier: 'rare', steps: 30 }])
  })

  it('grants mission eggs with no steps', () => {
    expect(grantEgg(EMPTY_SAVE, 'rare').save.eggs).toEqual([{ tier: 'rare', steps: 0 }])
  })
})

describe('hatching', () => {
  it('only hatches ready eggs', () => {
    expect(hatchEgg(withEggs([{ tier: 'common', steps: 10 }]), 0, createRng(1))).toBeNull()
    expect(hatchEgg(withEggs([]), 0, createRng(1))).toBeNull()
  })

  it('unlocks a family of the egg tier and frees the slot', () => {
    const result = hatchEgg(withEggs([ready('rare'), ready('common')]), 0, createRng(3))!
    expect(HATCHLINGS[result.hatch.id].egg).toBe('rare')
    expect(result.save.eggs).toEqual([ready('common')])
    expect(isUnlocked(result.save.hatched, result.hatch.id)).toBe(true)
  })

  it('hands the slot it frees to the first egg in line', () => {
    const result = hatchEgg(withEggs([ready('rare'), ready('common'), ready('common')], { eggQueue: [{ tier: 'ultra', steps: 0 }, { tier: 'common', steps: 0 }] }), 0, createRng(3))!
    expect(result.save.eggs).toEqual([ready('common'), ready('common'), { tier: 'ultra', steps: 0 }])
    expect(result.save.eggQueue).toEqual([{ tier: 'common', steps: 0 }])
  })

  it('catches what came out in the Pokédex, shiny if it is, and sees its whole line', () => {
    for (let seed = 0; seed < 300; seed++) {
      const { save, hatch } = hatchEgg(withEggs([ready('common')]), 0, createRng(seed))!
      const [first, ...rest] = HATCHLINGS[hatch.id].line
      expect(dexStatus(save.dex, first!.dex)).toMatchObject({ caught: true, shiny: hatch.shiny })
      for (const stage of rest) expect(dexStatus(save.dex, stage.dex)).toMatchObject({ seen: true, caught: false })
    }
  })

  it('pays duplicates in ₽, but a shiny upgrades a family owned in normal colors', () => {
    const ultra = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'ultra')
    const owned = Object.fromEntries(ultra.map((id) => [id, { shiny: false }]))
    for (let seed = 0; seed < 300; seed++) {
      const { save, hatch } = hatchEgg(withEggs([ready('ultra')], { hatched: owned }), 0, createRng(seed))!
      expect(hatch.duplicate).toBe(!hatch.shiny)
      expect(save.wallet).toBe(hatch.duplicate ? EGG_TIERS.ultra.refund : 0)
      if (hatch.shiny) expect(save.hatched[hatch.id]).toEqual({ shiny: true })
    }
  })

  it('favors families not hatched yet', () => {
    const pool = hatchPool('common', { pichu: { shiny: false } })
    expect(pool.find(([id]) => id === 'pichu')?.[1]).toBe(1)
    expect(pool.find(([id]) => id === 'eevee')?.[1]).toBe(EGGS.newWeight)
  })

  describe('egg pity', () => {
    const common = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'common')
    const [last, ...rest] = common
    const allBut = Object.fromEntries(rest.map((id) => [id, { shiny: false }]))

    it('makes the egg after EGGS.pity of a kind with no new family a new one', () => {
      expect(guaranteedNew('common', allBut, { common: EGGS.pity - 1 })).toBe(false)
      expect(hatchPool('common', allBut, { common: EGGS.pity })).toEqual([[last, EGGS.newWeight]])
      for (let seed = 0; seed < 50; seed++) {
        const { save, hatch } = hatchEgg(withEggs([ready('common')], { hatched: allBut, eggPity: { common: EGGS.pity } }), 0, createRng(seed))!
        expect(hatch).toMatchObject({ id: last, duplicate: false, guaranteed: true })
        expect(save.eggPity.common).toBe(0)
      }
    })

    it('counts duplicates by pool, back to 0 on a new family, only while one is left', () => {
      const pity = new Set(
        Array.from({ length: 100 }, (_, seed) => {
          const { save, hatch } = hatchEgg(withEggs([ready('common')], { hatched: allBut, eggPity: { common: 2 } }), 0, createRng(seed))!
          return `${hatch.id === last} ${save.eggPity.common}`
        }),
      )
      expect(pity).toEqual(new Set(['true 0', 'false 3']))
      // Every common family owned: nothing new to guarantee, so no count.
      const owned = Object.fromEntries(common.map((id) => [id, { shiny: true }]))
      expect(hatchEgg(withEggs([ready('common')], { hatched: owned, eggPity: { common: 2 } }), 0, createRng(1))!.save.eggPity.common).toBe(2)
      // The Kecleon Egg's shiny twin counts in the Kecleon pool.
      const kecleon = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'kecleon')
      expect(guaranteedNew('kecleonShiny', Object.fromEntries(kecleon.slice(1).map((id) => [id, { shiny: false }])), { kecleon: EGGS.pity })).toBe(true)
    })
  })

  describe('a family that joins an egg on a later day (Bonsly’s line, the Rare Egg’s since Natal 2026 opened)', () => {
    const before = previousDay(CHRISTMAS.from)
    const rare = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'rare')
    const allBut = Object.fromEntries(rare.filter((id) => id !== 'bonsly').map((id) => [id, { shiny: false }]))
    const ids = (pool: ReturnType<typeof hatchPool>) => pool.map(([id]) => id)

    it('is in no egg before its day, and in its own from then on', () => {
      expect(rare).toContain('bonsly')
      expect(ids(hatchPool('rare', {}, {}, before))).toEqual(rare.filter((id) => id !== 'bonsly'))
      expect(ids(hatchPool('rare', {}, {}, CHRISTMAS.from))).toEqual(rare)
      expect(ids(hatchPool('rare', {}, {}, '2027-06-01'))).toEqual(rare)
      // With no day, every family of the egg.
      expect(ids(hatchPool('rare', {}))).toEqual(rare)
      expect(hatchOdds('rare', {}, {}, before).reduce((sum, [, share]) => sum + share, 0)).toBeCloseTo(1, 9)
      // Every other egg is the same on any day, an event's own before its opening too: nothing lays one then, and it never hatches empty.
      for (const tier of ['common', 'ultra', 'haunted', 'kecleon', 'friend', 'christmas'] as const) expect(hatchPool(tier, {}, {}, before)).toEqual(hatchPool(tier, {}))
      expect(hatchEgg(withEggs([ready('christmas')]), 0, createRng(1), before)?.hatch.tier).toBe('christmas')
    })

    it('never hatches before its day, even as the only family left and with the pity full', () => {
      const pity = { rare: EGGS.pity }
      expect(guaranteedNew('rare', allBut, pity, before)).toBe(false)
      expect(pityShown({ hatched: allBut, eggPity: { rare: 3 } }, before)).toEqual([])
      for (let seed = 0; seed < 200; seed++) {
        const { save, hatch } = hatchEgg(withEggs([ready('rare')], { hatched: allBut, eggPity: pity }), 0, createRng(seed), before)!
        expect(hatch.id).not.toBe('bonsly')
        expect(hatch.guaranteed).toBe(false)
        expect(save.eggPity.rare).toBe(EGGS.pity)
      }
      for (let seed = 0; seed < 200; seed++) expect(hatchEgg(withEggs([ready('rare')]), 0, createRng(seed), before)!.hatch.id).not.toBe('bonsly')
    })

    it('hatches like any family of its egg from its day on', () => {
      const pity = { rare: EGGS.pity }
      expect(guaranteedNew('rare', allBut, pity, CHRISTMAS.from)).toBe(true)
      expect(pityShown({ hatched: allBut, eggPity: { rare: 3 } }, CHRISTMAS.from)).toEqual([['rare', 3]])
      expect(hatchPool('rare', allBut, pity, CHRISTMAS.from)).toEqual([['bonsly', EGGS.newWeight]])
      expect(hatchEgg(withEggs([ready('rare')], { hatched: allBut, eggPity: pity }), 0, createRng(1), CHRISTMAS.from)!.hatch).toMatchObject({ id: 'bonsly', duplicate: false, guaranteed: true })
      const seen = new Set(Array.from({ length: 400 }, (_, seed) => hatchEgg(withEggs([ready('rare')]), 0, createRng(seed), CHRISTMAS.from)!.hatch.id))
      expect(seen.has('bonsly')).toBe(true)
    })
  })

  it('hatches the Haunted Egg’s four ghosts at even odds, owned or not, and only from it', () => {
    const haunted = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'haunted')
    expect(haunted).toEqual(['litwick', 'phantump', 'drifloon', 'sandygast'])
    for (const hatched of [{}, { litwick: { shiny: false } }]) expect(hatchOdds('haunted', hatched).map(([, share]) => share)).toEqual([0.25, 0.25, 0.25, 0.25])
    // The same seed draws the same ghost (and shininess).
    const draw = (seed: number) => hatchEgg(withEggs([ready('haunted')]), 0, createRng(seed))!.hatch
    for (let seed = 0; seed < 50; seed++) expect(draw(seed)).toEqual(draw(seed))
    const out = new Set(Array.from({ length: 200 }, (_, seed) => draw(seed).id))
    expect(out).toEqual(new Set(haunted))
    // No egg dropped in runs is haunted.
    for (const rule of Object.values(EGG_SOURCES)) expect(Object.keys(rule.odds)).not.toContain('haunted')
  })

  it('hatches the Kecleon Egg’s four at even odds, only from it (and its shiny twin, always shiny)', () => {
    const kecleon = HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'kecleon')
    expect(kecleon).toEqual(['porygon', 'exeggcute', 'scraggy', 'smeargle'])
    for (const hatched of [{}, { porygon: { shiny: false } }]) expect(hatchOdds('kecleon', hatched).map(([, share]) => share)).toEqual([0.25, 0.25, 0.25, 0.25])
    expect(hatchOdds('kecleonShiny', {})).toEqual(hatchOdds('kecleon', {}))
    const draw = (tier: 'kecleon' | 'kecleonShiny', seed: number) => hatchEgg(withEggs([ready(tier)]), 0, createRng(seed))!.hatch
    for (let seed = 0; seed < 50; seed++) expect(draw('kecleon', seed)).toEqual(draw('kecleon', seed))
    expect(new Set(Array.from({ length: 200 }, (_, seed) => draw('kecleon', seed).id))).toEqual(new Set(kecleon))
    expect(Array.from({ length: 50 }, (_, seed) => draw('kecleonShiny', seed).shiny).every(Boolean)).toBe(true)
    // No egg dropped in runs is a Kecleon Egg.
    for (const rule of Object.values(EGG_SOURCES)) expect(Object.keys(rule.odds).filter((tier) => tier.startsWith('kecleon'))).toEqual([])
  })

  describe('a shiny hatch never repeats a shiny owned (WAV-306)', () => {
    /** `createRng(seed)` with its second draw, the shiny roll, forced to a shiny. */
    const shinyRng = (seed: number): Rng => {
      const rng = createRng(seed)
      let n = 0
      return () => (++n === 2 ? 0 : rng())
    }
    const of = (tier: Egg['tier']) => HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === tier)
    /** What the egg drew before WAV-306: the first draw, over the same pool. */
    const drawnBefore = (tier: Egg['tier'], hatched: Save['hatched'], seed: number) => weightedPick(createRng(seed), hatchPool(tier, hatched))

    it('brings out only a family whose shiny the save lacks, unlocked as a shiny', () => {
      const common = of('common')
      const [a, b, ...rest] = common
      // Every shiny owned but two: one owned in normal colors, one never hatched.
      const hatched = { ...Object.fromEntries(rest.map((id) => [id, { shiny: true }])), [a!]: { shiny: false } }
      for (let seed = 0; seed < 300; seed++) {
        const { save, hatch } = hatchEgg(withEggs([ready('common')], { hatched }), 0, shinyRng(seed))!
        expect(hatch.shiny).toBe(true)
        expect([a, b]).toContain(hatch.id)
        expect(hatch.duplicate).toBe(false)
        expect(save.hatched[hatch.id]).toEqual({ shiny: true })
        expect(save.wallet).toBe(0)
      }
      const out = new Set(Array.from({ length: 300 }, (_, seed) => hatchEgg(withEggs([ready('common')], { hatched }), 0, shinyRng(seed))!.hatch.id))
      expect(out).toEqual(new Set([a, b]))
    })

    it('two Feebas shinies in a row can’t happen: the second shiny is another family', () => {
      const tier = HATCHLINGS.feebas.egg
      for (let seed = 0; seed < 200; seed++) {
        const hatch = hatchEgg(withEggs([ready(tier)], { hatched: { feebas: { shiny: true } } }), 0, shinyRng(seed))!.hatch
        expect(hatch.id).not.toBe('feebas')
      }
    })

    it('keeps the family drawn, a duplicate as before, once every shiny of the egg is owned', () => {
      const hatched = Object.fromEntries(of('rare').map((id) => [id, { shiny: true }]))
      for (let seed = 0; seed < 200; seed++) {
        const { save, hatch } = hatchEgg(withEggs([ready('rare')], { hatched }), 0, shinyRng(seed))!
        expect(hatch).toMatchObject({ id: drawnBefore('rare', hatched, seed), shiny: true, duplicate: true, refund: EGG_TIERS.rare.refund })
        expect(save.hatched).toEqual(hatched)
      }
      expect(freshShinies('rare', hatchPool('rare', hatched), hatched)).toEqual([])
    })

    it('leaves the Ovo de Natal as it was: its shiny may repeat one owned', () => {
      const [kept, ...owned] = of('christmas')
      const hatched = Object.fromEntries(owned.map((id) => [id, { shiny: true }]))
      expect(freshShinies('christmas', hatchPool('christmas', hatched), hatched)).toEqual([])
      const hatches = Array.from({ length: 200 }, (_, seed) => [seed, hatchEgg(withEggs([ready('christmas')], { hatched }), 0, shinyRng(seed))!.hatch] as const)
      for (const [seed, hatch] of hatches) expect(hatch.id).toBe(drawnBefore('christmas', hatched, seed))
      expect(hatches.some(([, hatch]) => hatch.duplicate && hatch.id !== kept)).toBe(true)
    })

    it('never changes the odds of a shiny, nor any hatch that isn’t one', () => {
      const hatched = Object.fromEntries(of('common').slice(1).map((id) => [id, { shiny: true }]))
      for (let seed = 0; seed < 3000; seed++) {
        const now = hatchEgg(withEggs([ready('common')], { hatched }), 0, createRng(seed))!.hatch
        const bare = hatchEgg(withEggs([ready('common')]), 0, createRng(seed))!.hatch
        expect(now.shiny).toBe(bare.shiny)
        if (!now.shiny) expect(now.id).toBe(drawnBefore('common', hatched, seed))
      }
    })

    it('draws the families left at their egg’s weights', () => {
      // A new family stays `EGGS.newWeight` times likelier than one owned in normal colors.
      const [owned, fresh, ...rest] = of('common')
      const hatched = { ...Object.fromEntries(rest.map((id) => [id, { shiny: true }])), [owned!]: { shiny: false } }
      expect(freshShinies('common', hatchPool('common', hatched), hatched)).toEqual([[owned, 1], [fresh, EGGS.newWeight]])
    })
  })

  it('keeps starters always playable and egg families locked until hatched', () => {
    expect(isUnlocked({}, 'charmander')).toBe(true)
    expect(isUnlocked({}, 'gible')).toBe(false)
    expect(isUnlocked({ gible: { shiny: false } }, 'gible')).toBe(true)
  })
})

describe('save fields', () => {
  it('fall back to empty, field by field', () => {
    const save = parseSave(JSON.stringify({ version: 1, wallet: 50, eggs: 'nope', hatched: [1] }))
    expect(save.wallet).toBe(50)
    expect(save.eggs).toEqual([])
    expect(save.hatched).toEqual({})
  })

  it('drop unknown tiers and families, clamp steps and cut the incubator to its slots', () => {
    const eggs = parseEggs([{ tier: 'common', steps: 99999 }, { tier: 'golden' }, { tier: 'rare', steps: -4 }, { tier: 'rare' }, { tier: 'ultra' }], EGGS.slots)
    expect(eggs).toEqual([{ tier: 'common', steps: 2000 }, { tier: 'rare', steps: 0 }, { tier: 'rare', steps: 0 }])
    expect(parseHatched({ eevee: { shiny: true }, missingno: {}, pichu: 3 })).toEqual({ eevee: { shiny: true } })
  })

  it('merge the egg pity at the longer drought and parse it to whole counts up to EGGS.pity', () => {
    expect(mergeEggPity({ common: 2, rare: 4 }, { common: 3 })).toEqual({ common: 3, rare: 4 })
    expect(parseEggPity({ common: 99, rare: -1, ultra: 2.7, golden: 3 })).toEqual({ common: EGGS.pity, ultra: 2 })
    expect(parseEggPity('nope')).toEqual({})
  })
})

describe('egg families', () => {
  it('cover every type and every generation', () => {
    const types = new Set(HATCHLING_IDS.flatMap((id) => PLAYABLE[id].line.flatMap((s) => s.types)))
    expect([...types].slice().sort()).toEqual([...POKE_TYPES].slice().sort())
    const gens = new Set(HATCHLING_IDS.flatMap((id) => PLAYABLE[id].line.map((s) => regionOf(s.dex).gen)))
    expect(gens.size).toBe(9)
  })

  it('hatch only Aerodactyl from the Fossil Egg (Old Amber), even one laid before the Escavação restored the rest', () => {
    expect(hatchPool('fossil', {}).map(([id]) => id)).toEqual(['aerodactyl'])
    expect(HATCHLING_IDS.filter((id) => HATCHLINGS[id].egg === 'dig')).toEqual(expect.arrayContaining(['kabuto', 'cranidos', 'omanyte', 'dracovish']))
  })

  it('evolve mid-run and grow stronger (Smeargle aside, and the one-stage Temporada 1, big update, Game Corner, fossil, Mega, hook and Natal families and Galarian Farfetch\'d: their mechanics take the place of evolving)', () => {
    expect(HATCHLING_IDS.filter((id) => PLAYABLE[id].line.length === 1)).toEqual(['smeargle', 'wishiwashi', 'morpeko', 'rotom', 'castform', 'mimikyu', 'tatsugiri', 'lapras', 'heracross', 'sableye', 'spiritomb', 'farfetchdGalar', 'ditto', 'absol', 'mawile', 'aerodactyl', 'dracozolt', 'arctozolt', 'dracovish', 'kangaskhan', 'pinsir', 'skarmory', 'drampa', 'phione', 'minior', 'plusle', 'minun', 'delibird', 'eiscue', 'ironBundle'])
    for (const id of HATCHLING_IDS) {
      const line: readonly EvolutionStage[] = PLAYABLE[id].line
      if (line.length === 1) continue
      // Gimmighoul evolves on its coins (`rocketEvolves`); its Lv 40 is only a floor.
      if (id !== 'gimmighoul') expect(line[0]!.evolveAt).toBeLessThanOrEqual(20)
      expect(starterStats(id, line.length - 1).maxHp).toBeGreaterThan(starterStats(id, 0).maxHp)
    }
  })

  it('have walk/idle/hurt sheets and a shiny form for every stage', () => {
    const sheets: Record<string, { anims: Record<string, unknown>; shiny?: unknown }> = manifest
    for (const id of HATCHLING_IDS)
      for (const stage of PLAYABLE[id].line) {
        expect(Object.keys(sheets[stage.dex]?.anims ?? {})).toEqual(expect.arrayContaining(['Hurt', 'Idle', 'Walk']))
        expect(sheets[stage.dex]?.shiny).toBeDefined()
      }
  })
})
