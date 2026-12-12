import { describe, expect, it } from 'vitest'
import { skinFor } from '../data/cosmetics'
import { PLAYABLE_IDS, PLAYABLE } from '../data/hatchlings'
import manifest from '../data/sprites.generated.json'
import { EMPTY_DEX, markCaught, markHatch } from './dex'
import { EMPTY_SAVE, parseSaveData } from './meta'
import { chosenForm, firstForm, formName, lineForms, MAX_FORMS, mergeRealmForms, parseRealmForms, pickRealmForm, shownForm, unlockedForms } from './realmForms'
import { mergeSaves } from './sync'

/** A save whose Pokédex caught `caught`, partnered with `partner`. */
const saveWith = (partner: (typeof PLAYABLE_IDS)[number], caught: readonly number[]) => ({
  ...EMPTY_SAVE,
  partner,
  dex: caught.reduce((d, n) => markCaught(d, n), EMPTY_DEX),
})

describe('the forms a trainer may walk the Poké Realm as', () => {
  it('are the line’s first form and the ones the Pokédex caught, never one it didn’t', () => {
    expect(unlockedForms(EMPTY_DEX, 'charmander')).toEqual([4])
    expect(unlockedForms(markHatch(EMPTY_DEX, [4, 5, 6], false), 'charmander')).toEqual([4])
    expect(unlockedForms(saveWith('charmander', [4, 5]).dex, 'charmander')).toEqual([4, 5])
    // Charizard caught but not Charmeleon: what was caught, in the line's order.
    expect(unlockedForms(saveWith('charmander', [6]).dex, 'charmander')).toEqual([4, 6])
    // A branch counts as any form of the line: Alolan Raichu after Pikachu.
    expect(unlockedForms(saveWith('pichu', [25, 10100]).dex, 'pichu')).toEqual([172, 25, 10100])
    // Another line's forms never leak in.
    expect(unlockedForms(saveWith('charmander', [7, 8, 9]).dex, 'charmander')).toEqual([4])
    expect(unlockedForms(EMPTY_DEX, 'missingno')).toEqual([])
  })

  it('fit on the wire, and every one of them has sheets to walk in', () => {
    const sheets = manifest as Record<string, { anims?: unknown }>
    for (const id of PLAYABLE_IDS) {
      const forms = lineForms(id)
      expect(forms.length, id).toBeLessThanOrEqual(MAX_FORMS)
      expect(forms[0], id).toBe(PLAYABLE[id].line[0].dex)
      for (const n of forms) expect(sheets[String(n)]?.anims, `${id} #${n}`).toBeTruthy()
      for (const n of forms) expect(formName(id, n), `${id} #${n}`).not.toMatch(/^#/)
    }
  })
})

describe('the pick, in the save', () => {
  it('walks the picked form while the Pokédex holds it, else the first (null)', () => {
    const save = pickRealmForm(saveWith('charmander', [4, 5, 6]), 'charmander', 6)
    expect(save.realmForms).toEqual({ charmander: 6 })
    expect(chosenForm(save, 'charmander')).toBe(6)
    // A pick of the first form is kept (so it wins a merge) and walks as null, the first.
    expect(chosenForm(pickRealmForm(save, 'charmander', 4), 'charmander')).toBeNull()
    // Each line keeps its own: another partner walks its own pick, or its first.
    expect(chosenForm(save, 'squirtle')).toBeNull()
  })

  it('never takes a form the Pokédex didn’t unlock', () => {
    const save = saveWith('charmander', [4, 5])
    expect(pickRealmForm(save, 'charmander', 6)).toBe(save)
    expect(pickRealmForm(save, 'charmander', 25)).toBe(save)
    // A pick written by hand for a form not caught walks as the first.
    expect(chosenForm({ ...save, realmForms: { charmander: 6 } }, 'charmander')).toBeNull()
  })

  it('reloads with the save, and a save from before the field has none', () => {
    const save = pickRealmForm(saveWith('charmander', [4, 5, 6]), 'charmander', 5)
    const reloaded = parseSaveData(JSON.parse(JSON.stringify(save)))
    expect(reloaded.realmForms).toEqual({ charmander: 5 })
    expect(chosenForm(reloaded, 'charmander')).toBe(5)
    const { realmForms: _gone, ...older } = save
    expect(parseSaveData(JSON.parse(JSON.stringify(older))).realmForms).toEqual({})
  })

  it('parses only a known line’s own forms', () => {
    expect(parseRealmForms({ charmander: 6, squirtle: 6, missingno: 4, pichu: '25', eevee: 136 })).toEqual({ charmander: 6, eevee: 136 })
    expect(parseRealmForms('charizard')).toEqual({})
  })

  it('merges line by line, the incoming side’s pick winning', () => {
    expect(mergeRealmForms({ charmander: 6, squirtle: 8 }, { charmander: 4 })).toEqual({ charmander: 4, squirtle: 8 })
    const a = { ...saveWith('charmander', [4, 5, 6]), realmForms: { charmander: 6 } }
    const b = { ...saveWith('charmander', [4, 5, 6]), realmForms: { squirtle: 8 } }
    expect(mergeSaves(a, b).realmForms).toEqual({ charmander: 6, squirtle: 8 })
  })
})

describe('what another trainer shows as', () => {
  it('is the relay’s form when it’s of the line, else the first form', () => {
    expect(shownForm('charmander', 6)).toBe(6)
    expect(shownForm('charmander', null)).toBe(4)
    expect(shownForm('charmander', undefined)).toBe(4)
    expect(shownForm('charmander', 25)).toBe(4)
    expect(shownForm('charmander', '6')).toBe(4)
    expect(shownForm('missingno', 6)).toBe(25)
    expect(firstForm('pichu')).toBe(172)
  })

  it('wears a skin on a form the skin covers, and goes bare on one it doesn’t, as in a run', () => {
    // Shiny is the trainer's, whatever the form (`sprites(dex, shiny)`): every form here has its shiny sheets.
    const sheets = manifest as Record<string, { shiny?: unknown }>
    for (const n of [172, 25, 26, 10100]) expect(sheets[String(n)]?.shiny, `#${n}`).toBeTruthy()
    const look = { skins: ['pikachuXmas'] as const }
    expect(skinFor(look, shownForm('pichu', 26))).toBe('pikachuXmas')
    expect(skinFor(look, shownForm('pichu', null))).toBe('pikachuXmas')
    expect(skinFor(look, shownForm('pichu', 10100))).toBeNull()
  })
})
