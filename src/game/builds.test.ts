import { describe, expect, it } from 'vitest'
import {
  BUILDS,
  buildsBehind,
  cleanName,
  deleteBuild,
  legacyBuilds,
  mergeBuildSets,
  parseBuildSets,
  pickBuild,
  pickedBuild,
  renameBuild,
  saveBuild,
  withBuildSets,
  type Build,
  type BuildSets,
} from './builds'
import { EMPTY_SAVE, parseSaveData, type Save } from './meta'
import { answeredSave, applyPush, mergeSaves } from './sync'

const A: Build = { moves: [{ id: 'fireSpin', level: 7, path: 0b100000 }, { id: 'flamethrower', level: 1, path: 0 }], items: [{ id: 'charcoal', level: 2 }], ability: 'blaze', stage: 2, branch: null, awakened: 0 }
const B: Build = { ...A, items: [{ id: 'leftovers', level: 3 }], ability: null }
const C: Build = { ...A, moves: [{ id: 'ember', level: 5, path: 0 }] }

/** `sets` with each build saved in turn, ids `a`, `b`, `c`… at times 100, 200, 300… */
const saved = (...builds: Build[]) =>
  builds.reduce<BuildSets>((sets, b, i) => saveBuild(sets, 'charmander', b, 'abcdefghij'[i]!, (i + 1) * 100)!, {})

/** A save through JSON, as storage or the network hands it over. */
const wire = (s: Save) => parseSaveData(JSON.parse(JSON.stringify(s)))

/** What a game from before several builds keeps of a save: everything but `buildSets`, which its parse drops. */
const oldGame = (s: Save) => {
  const raw = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
  delete raw.buildSets
  return parseSaveData(raw)
}

const listOf = (s: Save) => s.buildSets.charmander?.list.map((b) => b.id) ?? []

describe('several builds per family', () => {
  it('saves up to the cap, over a build by its id, and picks only the first', () => {
    let sets = saved(A, B)
    expect(sets.charmander?.list.map((b) => b.id)).toEqual(['a', 'b'])
    expect(sets.charmander?.picked).toBe('a')
    sets = saveBuild(sets, 'charmander', C, 'b', 300)!
    expect(sets.charmander?.list.map((b) => b.moves[0]!.id)).toEqual(['fireSpin', 'ember'])
    for (let i = 2; i < BUILDS.cap; i++) sets = saveBuild(sets, 'charmander', A, `n${i}`, 400 + i)!
    expect(sets.charmander?.list).toHaveLength(BUILDS.cap)
    expect(saveBuild(sets, 'charmander', A, 'more', 999)).toBeNull()
    // Over a build it has still works at the cap.
    expect(saveBuild(sets, 'charmander', B, 'a', 999)?.charmander?.list).toHaveLength(BUILDS.cap)
  })

  it('picks, renames and deletes, the old shape following the pick', () => {
    let sets = pickBuild(saved(A, B), 'charmander', 'b')
    expect(pickedBuild(sets, 'charmander')).toEqual(B)
    expect(legacyBuilds(sets)).toEqual({ charmander: B })
    sets = renameBuild(sets, 'charmander', 'b', '  Defensiva\u0000 co-op  ', 300)
    expect(sets.charmander?.list[1]?.name).toBe('Defensiva co-op')
    sets = deleteBuild(sets, 'charmander', 'b')
    expect(sets.charmander?.picked).toBe('a')
    expect(sets.charmander?.gone).toEqual(['b'])
    expect(legacyBuilds(sets)).toEqual({ charmander: A })
    sets = deleteBuild(sets, 'charmander', 'a')
    expect(pickedBuild(sets, 'charmander')).toBeUndefined()
    expect(legacyBuilds(sets)).toEqual({})
  })

  it('cleans names: no control characters, trimmed, up to the limit', () => {
    expect(cleanName('x'.repeat(40))).toHaveLength(BUILDS.name)
    expect(cleanName(42)).toBe('')
    expect(cleanName('​ Boss \n')).toBe('Boss')
  })

  it('parses saved sets, dropping bad ids, deleted ones, repeats and other families’ branches', () => {
    const sets = parseBuildSets({
      charmander: {
        list: [
          { ...A, id: 'a', name: 'Ofensiva', at: 10 },
          { ...B, id: 'a', name: 'repeat', at: 11 },
          { ...B, id: 'BAD ID', name: '', at: 12 },
          { ...C, id: 'c', name: '', at: 13 },
          { ...C, id: 'g', branch: 'vaporeon', name: '', at: 14 },
        ],
        picked: 'zzz',
        gone: ['c'],
      },
      notAPokemon: { list: [{ ...A, id: 'a' }] },
    })
    expect(Object.keys(sets)).toEqual(['charmander'])
    expect(sets.charmander?.list.map((b) => [b.id, b.name, b.branch])).toEqual([['a', 'Ofensiva', null], ['g', '', null]])
    expect(sets.charmander?.picked).toBe('a')
  })
})

describe('the save migration', () => {
  const oldSave = { ...JSON.parse(JSON.stringify(EMPTY_SAVE)), buildSets: undefined, builds: { charmander: A } }

  it('turns an old save’s one build into the family’s only build, picked, the same on every device', () => {
    const s = parseSaveData(oldSave)
    expect(s.buildSets.charmander?.list).toHaveLength(1)
    expect(pickedBuild(s.buildSets, 'charmander')).toEqual(A)
    expect(s.builds).toEqual({ charmander: A })
    expect(parseSaveData(oldSave).buildSets).toEqual(s.buildSets)
    // Read again as the new shape, it stays as it is.
    expect(wire(s)).toEqual(s)
  })

  it('keeps several builds through storage, the old shape mirroring the pick', () => {
    const s = withBuildSets(EMPTY_SAVE, pickBuild(saved(A, B), 'charmander', 'b'))
    const back = wire(s)
    expect(back.buildSets).toEqual(s.buildSets)
    expect(back.builds).toEqual({ charmander: B })
  })
})

describe('syncing builds', () => {
  const two = withBuildSets(EMPTY_SAVE, saved(A, B))

  it('an older game pushing the save back loses none of the builds it can’t read', () => {
    const stored = { save: two, revision: 4, build: 200 }
    const pushed = oldGame(two)
    expect(listOf(pushed)).toHaveLength(1)
    const r = applyPush(stored, { save: pushed, base: 4, build: 100 })
    expect(r.merged).toBe(true)
    expect(listOf(r.save)).toEqual(['a', 'b'])
    expect(r.save.buildSets.charmander?.picked).toBe('a')
    expect(r.save.builds).toEqual({ charmander: A })
  })

  it('an older game’s new build joins the others and becomes the pick', () => {
    const stored = { save: two, revision: 4, build: 200 }
    const pushed = oldGame({ ...two, builds: { charmander: C } })
    const r = applyPush(stored, { save: pushed, base: 4, build: 100 })
    expect(r.save.buildSets.charmander?.list.map((b) => b.moves[0]!.id)).toEqual(['fireSpin', 'fireSpin', 'ember'])
    expect(pickedBuild(r.save.buildSets, 'charmander')).toEqual(C)
  })

  it('a device updated from an older game, with only the picked build, merges instead of replacing', () => {
    const stored = { save: two, revision: 5, build: 200 }
    const device = wire(oldGame(two))
    expect(buildsBehind(device.buildSets, two.buildSets)).toBe(true)
    const r = applyPush(stored, { save: device, base: 5, build: 200 })
    expect(r.merged).toBe(true)
    expect(listOf(r.save)).toEqual(['a', 'b'])
  })

  it('a build deleted on an up-to-date device stays deleted', () => {
    const stored = { save: two, revision: 5, build: 200 }
    const device = withBuildSets(two, deleteBuild(two.buildSets, 'charmander', 'b'))
    expect(buildsBehind(device.buildSets, two.buildSets)).toBe(false)
    const r = applyPush(stored, { save: device, base: 5, build: 200 })
    expect(r.merged).toBe(false)
    expect(listOf(r.save)).toEqual(['a'])
  })

  it('two devices that changed builds apart: deletions, renames and new builds all land', () => {
    const one = withBuildSets(two, deleteBuild(two.buildSets, 'charmander', 'b'))
    let other = renameBuild(two.buildSets, 'charmander', 'a', 'Solo', 500)
    other = pickBuild(saveBuild(other, 'charmander', C, 'c', 600)!, 'charmander', 'c')
    const merged = mergeSaves(one, withBuildSets(two, other))
    expect(merged.buildSets.charmander?.list.map((b) => [b.id, b.name])).toEqual([['a', 'Solo'], ['c', '']])
    expect(merged.buildSets.charmander?.picked).toBe('c')
    expect(merged.builds).toEqual({ charmander: C })
    // Merging again with either side brings nothing back (the pick is the incoming side's, a setting).
    expect(mergeSaves(merged, one).buildSets.charmander?.list).toEqual(merged.buildSets.charmander?.list)
    expect(mergeSaves(merged, withBuildSets(two, other)).buildSets).toEqual(merged.buildSets)
  })

  it('keeps every build of two full devices up to the hard limit, the newest when past it', () => {
    const build = (n: number): Build => ({ ...A, moves: [{ id: 'fireSpin', level: n, path: 0 }] })
    const fill = (from: number) => {
      let sets: BuildSets = {}
      for (let i = 0; i < BUILDS.cap; i++) sets = saveBuild(sets, 'charmander', build(from + i), `x${from + i}`, from + i)!
      return sets
    }
    const merged = mergeBuildSets(fill(1), fill(1 + BUILDS.cap))
    expect(merged.charmander?.list).toHaveLength(BUILDS.keep)
    const more = mergeBuildSets(merged, saveBuild({}, 'charmander', build(99), 'late', 99)!)
    expect(more.charmander?.list).toHaveLength(BUILDS.keep)
    expect(more.charmander?.list.map((b) => b.id)).not.toContain('x1')
    expect(more.charmander?.list.map((b) => b.id)).toContain('late')
  })
})

describe('a push answered by an API from before several builds', () => {
  /** An API's answer to a push of `s`, as JSON: an old one drops `buildSets` (its parse doesn't know it) and keeps the old shape. */
  const answer = (s: Save, old: boolean) => {
    const raw = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
    if (old) delete raw.buildSets
    return raw
  }
  const kept = (raw: Record<string, unknown>, sent: Save) => answeredSave(raw, parseSaveData(raw), sent)
  const names = (s: Save) => s.buildSets.charmander?.list.map((b) => b.name) ?? []

  it('keeps the builds the device sent, names, pick and deletions included', () => {
    let sets = renameBuild(saved(A, B, C), 'charmander', 'b', 'Ofensiva', 400)
    sets = pickBuild(deleteBuild(sets, 'charmander', 'c'), 'charmander', 'b')
    const sent = withBuildSets(EMPTY_SAVE, sets)
    const raw = answer(sent, true)
    expect(listOf(parseSaveData(raw))).toHaveLength(1)
    const back = kept(raw, sent)
    expect(listOf(back)).toEqual(['a', 'b'])
    expect(names(back)).toEqual(['', 'Ofensiva'])
    expect(back.buildSets.charmander?.picked).toBe('b')
    expect(back.buildSets.charmander?.gone).toContain('c')
    expect(back.builds).toEqual(legacyBuilds(back.buildSets))
  })

  it('takes a build another device of an older game picked, beside the ones sent', () => {
    const sent = withBuildSets(EMPTY_SAVE, saved(A, B))
    const raw = answer(withBuildSets(EMPTY_SAVE, saved(C)), true)
    const back = kept(raw, sent)
    expect(back.buildSets.charmander?.list.map((b) => b.moves[0]?.id)).toEqual(['fireSpin', 'fireSpin', 'ember'])
    expect(pickedBuild(back.buildSets, 'charmander')?.moves[0]?.id).toBe('ember')
  })

  it('an API that keeps builds answers as before: its save as it stands', () => {
    const sent = withBuildSets(EMPTY_SAVE, saved(A, B))
    const raw = answer(withBuildSets(EMPTY_SAVE, saved(C)), false)
    const answered = parseSaveData(raw)
    expect(answeredSave(raw, answered, sent)).toBe(answered)
  })
})
