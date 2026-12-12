import { describe, expect, it } from 'vitest'
import type { PlayableId } from '../data/hatchlings'
import { drawRandom, randomPool } from './partnerRandom'

const shown: PlayableId[] = ['charmander', 'squirtle', 'bulbasaur', 'pichu']
const owned = new Set<PlayableId>(['charmander', 'squirtle', 'pichu'])

describe('randomPool', () => {
  it('keeps only what the mode lets the player pick, never the one selected', () => {
    expect(randomPool(shown, 'charmander', (id) => owned.has(id))).toEqual(['squirtle', 'pichu'])
  })

  it('is empty with nothing else to pick', () => {
    expect(randomPool(shown, 'charmander', (id) => id === 'charmander')).toEqual([])
  })
})

describe('drawRandom', () => {
  it('maps the roll across the pool, the top of the range included', () => {
    const pool = ['a', 'b', 'c']
    expect(drawRandom(pool, 0)).toBe('a')
    expect(drawRandom(pool, 0.5)).toBe('b')
    expect(drawRandom(pool, 0.9999)).toBe('c')
    expect(drawRandom(pool, 1)).toBe('c')
  })

  it('draws nothing from an empty pool', () => {
    expect(drawRandom([], 0.3)).toBeNull()
  })
})
