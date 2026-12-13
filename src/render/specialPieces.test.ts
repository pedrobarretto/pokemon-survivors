import { describe, expect, it } from 'vitest'
import { SPECIALS, type SpecialId } from '../game/special'
import { pieceSpecial } from './specialFx'

/** The kinds that fly as a shared form's piece (`drawWave`, `drawOrb`, `drawMeteor`). */
const PIECE_KINDS = new Set(['wave', 'ring', 'rain'])

describe('special pieces', () => {
  it('gives every wave, ring and rain special a piece of its own type (WAV-170)', () => {
    for (const id of Object.keys(SPECIALS) as SpecialId[]) {
      const def = SPECIALS[id]
      if (!PIECE_KINDS.has(def.kind)) continue
      const piece = pieceSpecial(def.type, def.kind)
      expect(piece, id).not.toBeNull()
      expect(SPECIALS[piece as SpecialId].type, id).toBe(def.type)
    }
  })

  it("draws Mega Gyarados' Waterfall with its own waterfall piece", () => {
    expect(pieceSpecial('water', 'wave')).toBe('waterfall')
    expect(pieceSpecial('water', 'ring')).toBe('chillingWater')
  })

  it("keeps the type's own piece where it has one", () => {
    expect(pieceSpecial('ground', 'wave')).toBe('precipiceBlades')
    expect(pieceSpecial('flying', 'wave')).toBe('aeroblast')
  })
})
