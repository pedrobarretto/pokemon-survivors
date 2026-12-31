import { describe, expect, it } from 'vitest'
import { isManual, MOVES, type MoveId } from '../game/moves'
import { en } from '../i18n/en'
import { es } from '../i18n/es'
import { fr } from '../i18n/fr'
import { pt } from '../i18n/pt'
import { zh } from '../i18n/zh'
import { withoutLead } from './moveText'

describe('a manual move’s description', () => {
  it('opens by saying it waits for the player, in every language, and reads on without that in the Arena', () => {
    const manual = (Object.keys(MOVES) as MoveId[]).filter(isManual)
    expect(manual).toEqual(expect.arrayContaining(['flameCharge', 'uTurn', 'quickAttack', 'selfDestruct']))
    for (const [lang, m] of Object.entries({ pt, en, es, fr, zh })) {
      for (const id of manual) {
        const text = m.moves[id].description
        expect([lang, id, /^[^.。]{2,60}[:：]/.test(text)]).toEqual([lang, id, true])
        expect([lang, id, withoutLead(text).length > 5]).toEqual([lang, id, true])
      }
    }
    expect(withoutLead('Manual: dashes: twice.')).toBe('Dashes: twice.')
  })
})
