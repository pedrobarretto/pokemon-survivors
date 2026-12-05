import { DIG_HALVES, DIG_TREASURE_IDS, DIG_TREASURES, GALAR_PAIRS, type DigPrize } from '../data/digTreasures'
import { HATCHLINGS, PLAYABLE, type HatchlingId } from '../data/hatchlings'
import { RESEARCH, RESEARCH_IDS, type ResearchId } from '../data/seasonOneUnlocks'
import { COSMOG, COSMOG_DEX } from '../data/legendPaths'
import { researchStatus } from '../game/seasonOneUnlocks'
import { formatNumber, t, inLanguage } from '../i18n'
import { MEGA_FAMILIES_B_WORDS } from '../i18n/megaFamiliesB'
import { WINTER_FAMILIES_B_WORDS, winterWhereB as whereB } from '../i18n/winterFamiliesB'
import { isWinterDay } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { WINTER_FAMILIES_A_WORDS } from '../i18n/winterFamiliesA'
import { WINTER_FAMILIES_C_WORDS } from '../i18n/winterFamiliesC'
import { WINTER_FAMILIES_D_WORDS } from '../i18n/winterFamiliesD'
import { portraitUrl } from '../render/sprites'
import { h } from './dom'
import { loadSave, today } from './save'

/**
 * The research chains' screen (the Missions dialog's third tab) and the words
 * the partner select's locked card shows for Temporada 1's families.
 */

/** The fossil that restores a family at the Escavação: its whole fossil, or its two Galar halves. */
const fossilName = (id: HatchlingId) => {
  const pair = GALAR_PAIRS.find((p) => p.family === id)
  if (pair) return `${DIG_TREASURES[DIG_HALVES[pair.top]].name} + ${DIG_TREASURES[DIG_HALVES[pair.bottom]].name}`
  const whole = DIG_TREASURE_IDS.find((t) => {
    const prize: DigPrize = DIG_TREASURES[t].prize
    return prize.kind === 'fossil' && prize.family === id
  })
  return whole ? DIG_TREASURES[whole].name : ''
}

/** Where a locked family is found, for the families with a way of their own; null for the rest, whose egg's line says it. */
export const lockedWhere = (id: HatchlingId): string | null => {
  const words = t().seasonUnlocks
  const egg = HATCHLINGS[id].egg
  if (egg === 'dig') return words.fossilBlurb(fossilName(id))
  if (egg === 'fossil') return words.amberBlurb
  // The Mega families and the Safári and Game Corner wave's families say where they come from too.
  const where: Partial<Record<HatchlingId, string>> = { ...words.where, ...t().megaFamiliesWhere, ...t().scWave.where }
  const megaWhere: Partial<Record<HatchlingId, string>> = inLanguage(MEGA_FAMILIES_B_WORDS).where
  const winterA: Partial<Record<HatchlingId, string>> = inLanguage(WINTER_FAMILIES_A_WORDS).where
  // The Safári de Natal's three say the cove once the winter is over (`winterWhereB`).
  const winterWhereB: Partial<Record<HatchlingId, string>> = whereB(inLanguage(WINTER_FAMILIES_B_WORDS), isWinterDay(brasiliaDay(today())))
  const winterC: Partial<Record<HatchlingId, string>> = inLanguage(WINTER_FAMILIES_C_WORDS).where
  const winterD: Partial<Record<HatchlingId, string>> = inLanguage(WINTER_FAMILIES_D_WORDS).where
  return where[id] ?? megaWhere[id] ?? winterWhereB[id] ?? winterA[id] ?? winterC[id] ?? winterD[id] ?? null
}

/** A step's line. */
const stepLine = (id: ResearchId, need: number) => {
  const r = t().seasonUnlocks.research
  const goal = RESEARCH[id].goal
  return goal === 'hits' ? r.hits(formatNumber(need)) : goal === 'wet' ? r.wet(need) : r.partners(need)
}

/** Every chain: its family's head with the steps done, its three steps and, for Tatsugiri, the partners that won so far. */
export const researchRows = (): HTMLElement[] => {
  const r = t().seasonUnlocks.research
  const { research } = loadSave()
  const chains = RESEARCH_IDS.flatMap((id) => {
    const status = researchStatus(research, id)
    const names = id === 'tatsugiri' ? research.partners.map((p) => PLAYABLE[p].name) : []
    return [
      h('div', { class: 'missions-head research-head' }, h('b', {}, h('img', { src: portraitUrl(HATCHLINGS[id].line[0].dex), alt: '' }), HATCHLINGS[id].name), h('span', {}, status.complete ? r.complete : `${status.done}/${status.steps.length}`)),
      ...status.steps.map((step) =>
        h('div', { class: `mission-row${step.done ? ' done' : ''}${step.current ? '' : ' research-later'}` }, h('span', { class: 'mission-text' }, stepLine(id, step.need)), h('span', { class: 'mission-reward' }, step.done ? '✓' : '')),
      ),
      ...(names.length > 0 ? [h('p', { class: 'research-note' }, r.have(names.join(', ')))] : []),
    ]
  })
  return [h('p', { class: 'research-note' }, r.intro), ...chains, ...cosmogRows()]
}

/** Cosmog's research (the legend paths, `game/legendPaths.ts`): its three steps, done in any order; then where to find it. */
const cosmogRows = (): HTMLElement[] => {
  const r = t().seasonUnlocks.research
  const m = t().paths.cosmog
  const c = loadSave().paths.cosmog
  const done = COSMOG.research.filter((step) => c.research.includes(step)).length
  return [
    h('div', { class: 'missions-head research-head' }, h('b', {}, h('img', { src: portraitUrl(COSMOG_DEX.cosmog), alt: '' }), m.researchHead), h('span', {}, done >= COSMOG.research.length ? r.complete : `${done}/${COSMOG.research.length}`)),
    ...COSMOG.research.map((step) =>
      h('div', { class: `mission-row${c.research.includes(step) ? ' done' : ''}` }, h('span', { class: 'mission-text' }, m.steps[step]), h('span', { class: 'mission-reward' }, c.research.includes(step) ? '✓' : '')),
    ),
    h('p', { class: 'research-note' }, done >= COSMOG.research.length ? t().paths.intro.cosmog[2]!.replace(/[*_]/g, '') : m.researchNote),
  ]
}
