import { describe, expect, it } from 'vitest'
import { addCombo, comboCount, comboIds, combosBehind, mergeCombos, parseCombos, type Combos } from './combos'
import { DUO_MOVES } from './duoMoves'
import { EMPTY_SAVE, parseSaveData, type Save } from './meta'
import { answeredSave, applyPush, behind, mergeSaves } from './sync'

const PLEDGE = addCombo({}, 'firePledge', ['ember', 'razorLeaf'])
const BOTH = addCombo(PLEDGE, 'firePledge', ['flamethrower', 'leafStorm'])
const BOLT = addCombo({}, 'fusionBolt', ['ember', 'thunder'])

const withAlbum = (combos: Combos): Save => ({ ...EMPTY_SAVE, combos })

/** A save as JSON, `old` as a game or an API from before the album would store and send it. */
const raw = (s: Save, old = false) => {
  const data = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
  if (old) delete data.combos
  return data
}
const wire = (s: Save, old = false) => parseSaveData(raw(s, old))

describe('the combo album', () => {
  it('has a page for every duo move, each once', () => {
    expect([...comboIds()].sort()).toEqual(Object.keys(DUO_MOVES).sort())
  })

  it('adds a fusion once, and a new pair to the same duo', () => {
    expect(addCombo(PLEDGE, 'firePledge', ['ember', 'razorLeaf'])).toBe(PLEDGE)
    expect(BOTH.firePledge).toEqual([['ember', 'razorLeaf'], ['flamethrower', 'leafStorm']])
    expect(comboCount(BOTH)).toEqual({ made: 1, total: comboIds().length })
    expect(addCombo(PLEDGE, 'ember', ['ember', 'razorLeaf'])).toBe(PLEDGE)
  })

  it('merges as a union, either way round, and again changes nothing', () => {
    const merged = mergeCombos(BOTH, BOLT)
    expect(merged).toEqual({ ...BOTH, ...BOLT })
    expect(comboCount(mergeCombos(BOLT, BOTH)).made).toBe(2)
    expect(mergeCombos(merged, BOTH)).toEqual(merged)
    expect(mergeCombos(PLEDGE, addCombo({}, 'firePledge', ['flamethrower', 'leafStorm']))).toEqual(BOTH)
  })

  it('parses only duos and pairs that can make them, keeping a duo whose moves it does not know', () => {
    expect(parseCombos(JSON.parse(JSON.stringify(BOTH)))).toEqual(BOTH)
    expect(
      parseCombos({
        firePledge: [['ember', 'razorLeaf'], ['ember', 'razorLeaf'], ['razorLeaf', 'ember'], ['ember'], 'ember', ['constructor', 'razorLeaf']],
        nightmare: [['moveOfTomorrow', 'sludgeBomb']],
        ember: [],
        ionDeluge: 'yes',
      }),
    ).toEqual({ firePledge: [['ember', 'razorLeaf']], nightmare: [] })
    for (const bad of [undefined, null, 3, 'x', []]) expect(parseCombos(bad)).toEqual({})
  })
})

describe('the album in the save', () => {
  it('starts empty in a save from before it', () => {
    expect(wire(EMPTY_SAVE, true).combos).toEqual({})
    expect(wire(withAlbum(BOTH))).toEqual(withAlbum(BOTH))
  })

  it('two devices that played apart end with every combo of both', () => {
    expect(mergeSaves(withAlbum(BOTH), withAlbum(BOLT)).combos).toEqual({ ...BOTH, ...BOLT })
  })

  it('a push that lacks a combo the account has merges instead of replacing it', () => {
    const stored = { save: withAlbum(BOTH), revision: 4, build: 10 }
    expect(combosBehind(PLEDGE, BOTH)).toBe(true)
    expect(combosBehind(BOTH, PLEDGE)).toBe(false)
    expect(behind(withAlbum(BOLT), stored.save)).toBe(true)
    // On top of the latest revision, from this build or from a game too old to know the album.
    expect(applyPush(stored, { save: withAlbum(BOLT), base: 4, build: 10 }).save.combos).toEqual({ ...BOTH, ...BOLT })
    expect(applyPush(stored, { save: wire(stored.save, true), base: 4, build: 9 }).save.combos).toEqual(BOTH)
    // One that has them all is the newer save, stored as is.
    expect(applyPush(stored, { save: withAlbum(mergeCombos(BOTH, BOLT)), base: 4, build: 10 }).merged).toBe(false)
  })

  it('an API from before the album, whose answer lacks it, never wipes the one sent', () => {
    const sent = withAlbum(BOTH)
    const old = raw(sent, true)
    expect(parseSaveData(old).combos).toEqual({})
    expect(answeredSave(old, parseSaveData(old), sent).combos).toEqual(BOTH)
    // Older still: without the Dojo's several builds either.
    delete old.buildSets
    expect(answeredSave(old, parseSaveData(old), sent).combos).toEqual(BOTH)
  })

  it('an API that keeps the album answers with its save as it stands', () => {
    const answer = raw(withAlbum({ ...BOTH, ...BOLT }))
    const answered = parseSaveData(answer)
    expect(answeredSave(answer, answered, withAlbum(BOTH))).toBe(answered)
  })
})
