import { BRANCHES, branchesOf, familyDex } from '../data/branches'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { isLegend, LEGENDS, type LegendDef } from '../data/legends'
import { dexStatus, type Pokedex } from './dex'
import { isRecord } from './parse'
import { isPlayable } from './ranking'

/**
 * The form a trainer walks the Poké Realm as (WAV-13): any form of its
 * partner's line (the line's stages, a legend's evolution and the line's
 * branches, `familyDex`) that the Pokédex holds as caught, which every form
 * the player played in a run is (`DexLog.own`), as is a hatched egg's first
 * form and a species beaten shiny. The line's first form is always there.
 * Looks only: nothing here reaches a run, so no `RULES_VERSION`.
 *
 * The pick is kept per line in the save (`Save.realmForms`, merged key by key)
 * and sent in the realm's hello; the API vouches for the forms a trainer may
 * walk as (`RealmIdentity.forms`, from the stored save) and the relay holds
 * the pick to them. Megas and a legend's awakened looks are left out: the
 * save records neither per species.
 */

/** The picks kept: a line's id to the dex number of the form it walks as (the first form kept too, so a later pick of it wins a merge). */
export type RealmForms = Partial<Record<PlayableId, number>>

/** Forms a line may list on the wire at most (Eevee's line is the longest: 9). */
export const MAX_FORMS = 12

/** Every form `partner`'s line can show, its first form first; none for an id the game doesn't have. */
export const lineForms = (partner: string): readonly number[] => (isPlayable(partner) ? familyDex(partner) : [])

/** The line's first form (as the realm drew every trainer before WAV-13), or null for an unknown id. */
export const firstForm = (partner: string): number | null => (isPlayable(partner) ? PLAYABLE[partner].line[0].dex : null)

/** The forms of `partner`'s line the Pokédex has unlocked: the first always, then every other one caught, in the line's order. */
export const unlockedForms = (dex: Pokedex, partner: string): readonly number[] =>
  lineForms(partner).filter((n, i) => i === 0 || dexStatus(dex, n).caught)

/** The saved picks, keeping only a known line's own forms. */
export const parseRealmForms = (raw: unknown): RealmForms =>
  isRecord(raw)
    ? Object.fromEntries(Object.entries(raw).filter(([id, form]) => typeof form === 'number' && lineForms(id).includes(form)))
    : {}

/** Two devices' picks: a line picked on both keeps `b`'s (the newer side, as `branches`). */
export const mergeRealmForms = (a: RealmForms, b: RealmForms): RealmForms => ({ ...a, ...b })

/** The form the save walks `partner` as: its pick while the Pokédex still holds it, else null (the first form). */
export const chosenForm = (save: { dex: Pokedex; realmForms: RealmForms }, partner: string): number | null => {
  if (!isPlayable(partner)) return null
  const pick = save.realmForms[partner]
  return pick !== undefined && pick !== firstForm(partner) && unlockedForms(save.dex, partner).includes(pick) ? pick : null
}

/** The save with `form` picked for `partner`'s line (unchanged if the form isn't one it unlocked). */
export const pickRealmForm = <S extends { dex: Pokedex; realmForms: RealmForms }>(save: S, partner: string, form: number): S =>
  isPlayable(partner) && unlockedForms(save.dex, partner).includes(form) ? { ...save, realmForms: { ...save.realmForms, [partner]: form } } : save

/**
 * The dex number a trainer's partner shows as: `form` when it's one of the
 * line's (what the relay sent), else the line's first form, Pikachu for a
 * partner this build doesn't know.
 */
export const shownForm = (partner: string, form: unknown): number =>
  typeof form === 'number' && lineForms(partner).includes(form) ? form : (firstForm(partner) ?? 25)

/** A form's name (official, English): a stage of the line, a legend's evolution or one of its branches; the dex number for anything else. */
export const formName = (partner: string, form: number): string => {
  if (!isPlayable(partner)) return `#${form}`
  const stage = PLAYABLE[partner].line.find((s) => s.dex === form)
  if (stage) return stage.name
  const legend: LegendDef | null = isLegend(partner) ? LEGENDS[partner] : null
  const evolve = legend?.evolve
  if (evolve?.dex === form) return evolve.name
  const branch = branchesOf(partner).find((b) => BRANCHES[b].dex === form)
  return branch ? BRANCHES[branch].name : `#${form}`
}
