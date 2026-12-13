import { describe, expect, it } from 'vitest'
import { branchesOf } from '../data/branches'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { branchEnded, formAt } from './branch'
import { advancePhase, chooseOffer, EVOLUTION_TIME, updateEvolution } from './game'
import { pendingEvolution } from './leveling'
import { NO_RANKS } from './meta'
import { startGame, type ReplayStart } from './replay'

/** WAV-292: Paldean Tauros keeps dex 10250 through its line and its Combat Breed, which the old same-dex check read as "nowhere to go". */
const start = (seed: number): ReplayStart => ({
  seed, starter: 'taurosPaldea', difficulty: 'normal', ranks: NO_RANKS, shiny: false, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { w: 480, h: 270 },
})

/** Each breed's Abilities (the Combat Breed keeps the family's). */
const ABILITIES = {
  taurosCombat: ['intimidate', 'reckless', 'angerPoint'],
  taurosBlaze: ['intimidate', 'flashFire', 'angerPoint'],
  taurosAqua: ['intimidate', 'waterAbsorb', 'angerPoint'],
} as const

/** A Tauros run at Lv 20, past the opening draft, its evolution asked for. */
const atTwenty = (seed: number, everstone = false) => {
  const g = startGame(start(seed))
  if (g.phase === 'levelup') chooseOffer(g, g.player.offers[0]!)
  g.player.everstone = everstone
  g.player.level = 20
  advancePhase(g)
  return g
}

describe('Paldean Tauros at Lv 20', () => {
  it('evolves into a breed drawn from the seed, the same for the same seed, and picks its Ability', () => {
    const breeds = new Set<string>()
    for (let seed = 1; seed <= 40; seed++) {
      const g = atTwenty(seed)
      expect(g.phase, `seed ${seed}`).toBe('evolving')
      const breed = g.player.branch as keyof typeof ABILITIES | null
      expect(Object.keys(ABILITIES)).toContain(breed)
      expect(atTwenty(seed).player.branch).toBe(breed)
      breeds.add(breed!)
      updateEvolution(g, EVOLUTION_TIME)
      expect(g.player.stage).toBe(1)
      expect(g.phase).toBe('ability')
      expect(g.player.offers.map((o) => o.kind === 'ability' && o.id)).toEqual([...ABILITIES[breed!]])
      // Evolved, it has nowhere further to go.
      expect(pendingEvolution(g)).toBeNull()
    }
    expect([...breeds].sort()).toEqual(['taurosAqua', 'taurosBlaze', 'taurosCombat'])
  })

  it('evolves into each breed, the Combat one keeping its number', () => {
    const g = startGame(start(1))
    g.player.level = 20
    for (const [breed, dex] of [['taurosCombat', 10250], ['taurosBlaze', 10251], ['taurosAqua', 10252]] as const) {
      g.player.branch = breed
      expect(pendingEvolution(g)).toEqual({ from: 10250, to: dex })
    }
  })

  it('stays put with an Everstone, and still picks its Ability', () => {
    const g = atTwenty(3, true)
    expect(pendingEvolution(g)).toBeNull()
    expect(g.player.branch).toBeNull()
    expect(g.phase).toBe('ability')
  })
})

describe('the branch that ends its line', () => {
  /** What the old check read: the next form had the same dex as this one. */
  const sameDex = (id: PlayableId, branch: Parameters<typeof formAt>[1], stage: number) => formAt(id, branch, stage).dex === formAt(id, branch, stage + 1).dex

  it('answers as the old dex check for every other family, and differs only on Paldean Tauros', () => {
    const differ: string[] = []
    let ended = 0
    for (const id of Object.keys(PLAYABLE) as PlayableId[]) {
      const line = PLAYABLE[id].line
      for (const branch of [null, ...branchesOf(id)]) {
        for (let stage = 0; stage + 1 < line.length; stage++) {
          if (branchEnded(id, branch, stage) !== sameDex(id, branch, stage)) differ.push(`${id}/${branch}/${stage}`)
          if (branchEnded(id, branch, stage)) ended++
        }
      }
    }
    expect(differ.sort()).toEqual(['taurosPaldea/null/0', 'taurosPaldea/taurosCombat/0'])
    // Flapple and Appletun among them.
    expect(branchEnded('applin', 'flapple', 1)).toBe(true)
    expect(branchEnded('applin', 'dipplin', 1)).toBe(false)
    expect(ended).toBeGreaterThan(0)
  })
})
